import { BufferJSON, initAuthCreds, proto } from '@whiskeysockets/baileys';

const FLUSH_DEBOUNCE_MS = 10000;
const FLUSH_MAX_RETRY_MS = 15 * 60 * 1000;
const QUOTA_RETRY_MS = 10 * 60 * 1000;
const MAX_CHUNK_CHARS = 500000; // Seguro por debajo del límite de 1 MiB de Firestore
const MAX_BATCH_OPS = 400;
const BUNDLE_FORMAT = 'bundle_v1';

export function esErrorCuotaFirestore(err) {
  if (!err) return false;
  if (err.code === 8 || err.code === 'resource-exhausted' || err.code === 'RESOURCE_EXHAUSTED') {
    return true;
  }
  const texto = `${err.message || ''} ${err.details || ''}`;
  return /RESOURCE_EXHAUSTED|Quota exceeded|quota/i.test(texto);
}

function cacheKey(type, id) {
  return `${type}::${id}`;
}

function splitChunks(str, maxLen = MAX_CHUNK_CHARS) {
  if (!str) return [''];
  const chunks = [];
  for (let i = 0; i < str.length; i += maxLen) {
    chunks.push(str.slice(i, i + maxLen));
  }
  return chunks;
}

/**
 * Adaptador de sesión de Baileys sobre Firestore ultra-ahorrador de cuota:
 * - Guarda TODO el estado (creds + Signal keys) en 1 solo documento bundle_0
 *   (o pocos chunks si excede 500 KB) en vez de cientos de documentos sueltos.
 * - Reduce lecturas/escrituras de ~400-1.000 ops a ~1-2 ops (~99% menos cuota).
 * - Mantiene caché completa en memoria y se reutiliza entre reconexiones.
 * - Migra automáticamente sesiones antiguas (formato 1 doc por clave).
 * - Ante RESOURCE_EXHAUSTED aplica backoff largo (10-15 min) y avisa al BotManager.
 */
export async function useFirestoreAuthState(db, businessId, options = {}) {
  const { onQuotaError } = options;
  const authCol = db.collection('wa_sessions').doc(businessId).collection('auth');
  const bundle0Ref = authCol.doc('bundle_0');

  let creds = initAuthCreds();
  const memoriaKeys = new Map();
  let ultimoChunkCount = 0;
  let ultimoSnapshot = '';
  let dirty = false;
  let legacyDocIds = [];

  // 1) Intentar cargar el formato compacto (1 sola lectura en el 99% de los casos)
  const bundle0Snap = await bundle0Ref.get();
  if (bundle0Snap.exists && bundle0Snap.data()?.format === BUNDLE_FORMAT) {
    const b0 = bundle0Snap.data();
    const chunkCount = Math.max(1, Number(b0.chunkCount) || 1);
    const partes = [b0.data || ''];

    if (chunkCount > 1) {
      const snaps = await Promise.all(
        Array.from({ length: chunkCount - 1 }, (_, idx) => authCol.doc(`bundle_${idx + 1}`).get())
      );
      for (const s of snaps) {
        partes.push(s.exists ? (s.data()?.data || '') : '');
      }
    }

    const raw = partes.join('');
    try {
      const parsed = JSON.parse(raw, BufferJSON.reviver);
      if (parsed?.creds) creds = parsed.creds;
      if (parsed?.keys && typeof parsed.keys === 'object') {
        for (const [k, v] of Object.entries(parsed.keys)) {
          if (v !== null && v !== undefined) memoriaKeys.set(k, v);
        }
      }
      ultimoChunkCount = chunkCount;
      ultimoSnapshot = raw;
    } catch (err) {
      console.warn(`⚠️ [${businessId}] Bundle de sesión corrupto, se reiniciará estado:`, err.message);
      creds = initAuthCreds();
      memoriaKeys.clear();
      dirty = true;
    }
  } else {
    // 2) Fallback de migración única desde el formato anterior (1 doc por clave)
    const snap = await authCol.get();
    if (!snap.empty) {
      let importados = 0;
      snap.forEach((docSnap) => {
        if (docSnap.id.startsWith('bundle_')) return;
        const data = docSnap.data();
        legacyDocIds.push(docSnap.id);
        if (!data?.json) return;
        try {
          const parsed = JSON.parse(data.json, BufferJSON.reviver);
          if (docSnap.id === 'creds') {
            creds = parsed;
            importados++;
          } else if (data.type && data.keyId) {
            memoriaKeys.set(cacheKey(data.type, data.keyId), parsed);
            importados++;
          }
        } catch {
          // Ignorar entradas corruptas sin bloquear el arranque
        }
      });
      if (importados > 0) {
        dirty = true;
        console.log(`📦 [${businessId}] Sesión migrada en memoria (${importados} claves) → bundle compacto.`);
      }
    }
  }

  let flushTimer = null;
  let flushing = false;
  let cerrado = false;
  let fallosFlush = 0;
  let ultimoErrorCuotaMs = 0;

  async function limpiarLegacyDocs() {
    if (legacyDocIds.length === 0) return;
    const ids = legacyDocIds.splice(0, legacyDocIds.length);
    try {
      let batch = db.batch();
      let count = 0;
      for (const id of ids) {
        batch.delete(authCol.doc(id));
        count++;
        if (count >= MAX_BATCH_OPS) {
          await batch.commit();
          batch = db.batch();
          count = 0;
        }
      }
      if (count > 0) await batch.commit();
      console.log(`🧹 [${businessId}] Limpieza post-migración: ${ids.length} docs legacy eliminados.`);
    } catch (err) {
      // No es crítico: el bundle_0 ya es la fuente de verdad en el próximo arranque
      if (esErrorCuotaFirestore(err)) {
        ultimoErrorCuotaMs = Date.now();
        onQuotaError?.(err);
      }
    }
  }

  function serializarEstado() {
    return JSON.stringify(
      {
        creds,
        keys: Object.fromEntries(memoriaKeys.entries())
      },
      BufferJSON.replacer
    );
  }

  async function flush({ forzar = false } = {}) {
    if (flushing || !dirty) return;
    if (!forzar && ultimoErrorCuotaMs > 0 && Date.now() - ultimoErrorCuotaMs < QUOTA_RETRY_MS) {
      agendarFlush(QUOTA_RETRY_MS - (Date.now() - ultimoErrorCuotaMs));
      return;
    }

    flushing = true;
    dirty = false;

    let raw = '';
    try {
      raw = serializarEstado();
      if (raw === ultimoSnapshot && legacyDocIds.length === 0) {
        fallosFlush = 0;
        return;
      }

      const chunks = splitChunks(raw, MAX_CHUNK_CHARS);
      const now = Date.now();
      let batch = db.batch();
      let ops = 0;

      const commitIfFull = async () => {
        if (ops >= MAX_BATCH_OPS) {
          await batch.commit();
          batch = db.batch();
          ops = 0;
        }
      };

      for (let i = 0; i < chunks.length; i++) {
        const ref = authCol.doc(`bundle_${i}`);
        if (i === 0) {
          batch.set(ref, {
            format: BUNDLE_FORMAT,
            chunkCount: chunks.length,
            updatedAt: now,
            data: chunks[0]
          });
        } else {
          batch.set(ref, {
            format: BUNDLE_FORMAT,
            index: i,
            updatedAt: now,
            data: chunks[i]
          });
        }
        ops++;
        await commitIfFull();
      }

      for (let i = chunks.length; i < ultimoChunkCount; i++) {
        batch.delete(authCol.doc(`bundle_${i}`));
        ops++;
        await commitIfFull();
      }

      if (ops > 0) {
        await batch.commit();
      }

      ultimoChunkCount = chunks.length;
      ultimoSnapshot = raw;
      fallosFlush = 0;
      ultimoErrorCuotaMs = 0;

      if (legacyDocIds.length > 0 && !cerrado) {
        await limpiarLegacyDocs();
      }
    } catch (err) {
      dirty = true;
      fallosFlush++;
      const esCuota = esErrorCuotaFirestore(err);
      if (esCuota) {
        ultimoErrorCuotaMs = Date.now();
        onQuotaError?.(err);
      }
      console.error(
        `⚠️ [${businessId}] Error guardando sesión en Firestore (${esCuota ? 'CUOTA' : 'red'}):`,
        err.message
      );
    } finally {
      flushing = false;
      if (!cerrado && dirty) {
        agendarFlush();
      }
    }
  }

  function agendarFlush(delayForzado = null) {
    if (flushTimer || cerrado) return;
    let delay;
    if (typeof delayForzado === 'number' && delayForzado >= 0) {
      delay = delayForzado;
    } else if (ultimoErrorCuotaMs > 0) {
      delay = QUOTA_RETRY_MS;
    } else {
      delay = Math.min(FLUSH_DEBOUNCE_MS * Math.pow(2, Math.min(fallosFlush, 7)), FLUSH_MAX_RETRY_MS);
    }
    flushTimer = setTimeout(() => {
      flushTimer = null;
      flush();
    }, delay);
  }

  const state = {
    creds,
    keys: {
      get: async (type, ids) => {
        const data = {};
        for (const id of ids) {
          let value = memoriaKeys.get(cacheKey(type, id)) ?? null;
          if (type === 'app-state-sync-key' && value) {
            value = proto.Message.AppStateSyncKeyData.fromObject(value);
          }
          data[id] = value;
        }
        return data;
      },
      set: async (data) => {
        let cambio = false;
        for (const category in data) {
          for (const id in data[category]) {
            const value = data[category][id];
            const ck = cacheKey(category, id);
            if (value) {
              memoriaKeys.set(ck, value);
              cambio = true;
            } else if (memoriaKeys.has(ck)) {
              memoriaKeys.delete(ck);
              cambio = true;
            }
          }
        }
        if (cambio && !cerrado) {
          dirty = true;
          agendarFlush();
        }
      }
    }
  };

  return {
    state,
    saveCreds: async () => {
      dirty = true;
      if (!cerrado) agendarFlush();
    },
    flushNow: async () => {
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      if (ultimoErrorCuotaMs > 0 && Date.now() - ultimoErrorCuotaMs < QUOTA_RETRY_MS) {
        return;
      }
      await flush();
    },
    close: async () => {
      cerrado = true;
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      if (ultimoErrorCuotaMs > 0 && Date.now() - ultimoErrorCuotaMs < QUOTA_RETRY_MS) {
        return;
      }
      await flush();
    },
    reemplazarCreds: (nuevasCreds) => {
      creds = nuevasCreds;
      state.creds = nuevasCreds;
      dirty = true;
    },
    resetEnMemoria: () => {
      creds = initAuthCreds();
      state.creds = creds;
      memoriaKeys.clear();
      ultimoSnapshot = '';
      dirty = false;
    }
  };
}

export async function clearFirestoreAuthState(db, businessId) {
  const authCol = db.collection('wa_sessions').doc(businessId).collection('auth');
  const snap = await authCol.get();
  if (snap.empty) return;

  let batch = db.batch();
  let count = 0;
  for (const docSnap of snap.docs) {
    batch.delete(docSnap.ref);
    count++;
    if (count >= MAX_BATCH_OPS) {
      await batch.commit();
      batch = db.batch();
      count = 0;
    }
  }
  if (count > 0) await batch.commit();
}

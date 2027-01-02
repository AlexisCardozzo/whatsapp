import { BufferJSON, initAuthCreds, proto } from '@whiskeysockets/baileys';

const FLUSH_DEBOUNCE_MS = 2500;
const FLUSH_MAX_RETRY_MS = 5 * 60 * 1000;
const MAX_BATCH_OPS = 400;

function docIdSeguro(type, id) {
  const raw = `${type}__${id}`;
  return raw.replace(/[/\\.#$[\]]/g, '_').slice(0, 450);
}

function cacheKey(type, id) {
  return `${type}::${id}`;
}

/**
 * Adaptador de sesión de Baileys sobre Firestore con caché en memoria y escritura
 * debounced en lotes para sobrevivir reinicios de Render y cuidar la cuota gratis
 * de Firestore (20.000 escrituras/día).
 */
export async function useFirestoreAuthState(db, businessId) {
  const authCol = db.collection('wa_sessions').doc(businessId).collection('auth');
  const credsRef = authCol.doc('creds');

  // Cargar todo el estado una sola vez al iniciar la sesión
  const snap = await authCol.get();
  let creds = initAuthCreds();
  const memoriaKeys = new Map();

  snap.forEach((docSnap) => {
    const data = docSnap.data();
    if (!data?.json) return;
    try {
      const parsed = JSON.parse(data.json, BufferJSON.reviver);
      if (docSnap.id === 'creds') {
        creds = parsed;
      } else if (data.type && data.keyId) {
        memoriaKeys.set(cacheKey(data.type, data.keyId), parsed);
      }
    } catch {
      // Ignorar entradas corruptas sin bloquear el arranque
    }
  });

  let pendingCreds = false;
  const pendingWrites = new Map(); // docId -> { type, keyId, value | null }
  let flushTimer = null;
  let flushing = false;
  let cerrado = false;
  let fallosFlush = 0;

  async function flush() {
    if (flushing) return;
    if (!pendingCreds && pendingWrites.size === 0) return;

    flushing = true;
    const guardarCreds = pendingCreds;
    pendingCreds = false;

    const ops = [...pendingWrites.entries()];
    pendingWrites.clear();

    try {
      let batch = db.batch();
      let count = 0;

      const commitIfFull = async () => {
        if (count >= MAX_BATCH_OPS) {
          await batch.commit();
          batch = db.batch();
          count = 0;
        }
      };

      if (guardarCreds) {
        batch.set(credsRef, {
          json: JSON.stringify(creds, BufferJSON.replacer),
          updatedAt: Date.now()
        });
        count++;
      }

      for (const [docId, entry] of ops) {
        const ref = authCol.doc(docId);
        if (entry.value === null || entry.value === undefined) {
          batch.delete(ref);
        } else {
          batch.set(ref, {
            type: entry.type,
            keyId: entry.keyId,
            json: JSON.stringify(entry.value, BufferJSON.replacer),
            updatedAt: Date.now()
          });
        }
        count++;
        await commitIfFull();
      }

      if (count > 0) {
        await batch.commit();
      }
      fallosFlush = 0;
    } catch (err) {
      // Reencolar para reintentar con backoff exponencial (evita martillar
      // Firestore en loop cuando se agota la cuota o hay un error de red)
      fallosFlush++;
      if (guardarCreds) pendingCreds = true;
      for (const [docId, entry] of ops) {
        if (!pendingWrites.has(docId)) pendingWrites.set(docId, entry);
      }
      console.error(`⚠️ [${businessId}] Error guardando sesión en Firestore:`, err.message);
    } finally {
      flushing = false;
      if (!cerrado && (pendingCreds || pendingWrites.size > 0)) {
        agendarFlush();
      }
    }
  }

  function agendarFlush() {
    if (flushTimer) return;
    const delay = Math.min(FLUSH_DEBOUNCE_MS * Math.pow(2, Math.min(fallosFlush, 8)), FLUSH_MAX_RETRY_MS);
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
        for (const category in data) {
          for (const id in data[category]) {
            const value = data[category][id];
            const ck = cacheKey(category, id);
            const docId = docIdSeguro(category, id);
            if (value) {
              memoriaKeys.set(ck, value);
              pendingWrites.set(docId, { type: category, keyId: id, value });
            } else {
              memoriaKeys.delete(ck);
              pendingWrites.set(docId, { type: category, keyId: id, value: null });
            }
          }
        }
        if (!cerrado) agendarFlush();
      }
    }
  };

  return {
    state,
    saveCreds: async () => {
      pendingCreds = true;
      if (!cerrado) agendarFlush();
    },
    flushNow: async () => {
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      await flush();
    },
    close: async () => {
      cerrado = true;
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      await flush();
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

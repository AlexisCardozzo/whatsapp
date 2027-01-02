import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys';
import pino from 'pino';
import QRCode from 'qrcode';
import { FieldValue } from 'firebase-admin/firestore';
import {
  clearFirestoreAuthState,
  useFirestoreAuthState
} from './firestoreAuthState.js';
import { normalizarTexto, responderPorNegocio } from './motorGenerico.js';

const MAX_SESIONES_ACTIVAS = Math.max(1, Number(process.env.MAX_SESIONES_ACTIVAS) || 6);
const PAUSA_HUMANO_MS = Math.max(1, Number(process.env.PAUSA_HUMANO_MIN) || 15) * 60 * 1000;
const DEBOUNCE_MENSAJE_MS = 2500;
const STATS_FLUSH_MS = 20000;
const CONTEXTO_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_ANTIGUEDAD_SEG = 120;
const CUOTA_COOLDOWN_MS = 10 * 60 * 1000;

function esErrorCuotaFirestore(err) {
  if (!err) return false;
  if (err.code === 8 || err.code === 'resource-exhausted') return true;
  return /RESOURCE_EXHAUSTED|Quota exceeded/i.test(String(err.message || err));
}

function extraerMensajeEntrante(msg) {
  const m = msg.message;
  if (!m) return { texto: '', tipoMensaje: '' };
  const texto = (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.documentMessage?.caption ||
    ''
  ).trim();
  if (texto) return { texto, tipoMensaje: '' };
  if (m.audioMessage) return { texto: '', tipoMensaje: 'audio' };
  if (m.imageMessage) return { texto: '', tipoMensaje: 'imagen' };
  if (m.documentMessage || m.documentWithCaptionMessage) return { texto: '', tipoMensaje: 'documento' };
  if (m.locationMessage || m.liveLocationMessage) return { texto: '', tipoMensaje: 'ubicacion_pin' };
  if (m.stickerMessage) return { texto: '', tipoMensaje: 'sticker' };
  return { texto: '', tipoMensaje: '' };
}

function idPendienteSeguro(textoNorm) {
  const slug = (textoNorm || '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
  return slug || `msg_${Date.now()}`;
}

function extraerTelefono(jid) {
  return (jid || '').split('@')[0].split(':')[0];
}

function toMillis(val) {
  if (!val) return 0;
  if (typeof val.toMillis === 'function') return val.toMillis();
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

export function esPruebaExpirada(data) {
  if (!data || data.plan !== 'prueba') return false;
  const expMs = toMillis(data.pruebaExpiraAt);
  return expMs > 0 && Date.now() >= expMs;
}

export class BotManager {
  constructor(db) {
    this.db = db;
    this.negocios = new Map(); // businessId -> data
    this.sesiones = new Map(); // businessId -> sessionObj
    this.unsubNegocios = null;
    this.baileysVersion = null;
    this.statsTimer = null;
    this.limpiezaTimer = null;
    this.trialTimer = null;
    this.expirandoIds = new Set();
    this.qrEnVivo = new Map(); // qrToken -> { businessId, nombreNegocio, estado, qrDataUrl, actualizadoMs, terminal }
    this.ultimoErrorConexion = null; // { businessId, statusCode, mensaje, ts }
    this.cuotaCooldownHasta = 0; // timestamp hasta el que se espacia la reconexión por cuota de Firestore
  }

  async start() {
    try {
      const { version } = await fetchLatestBaileysVersion();
      this.baileysVersion = version;
    } catch {
      this.baileysVersion = undefined;
    }

    this.unsubNegocios = this.db.collection('businesses').onSnapshot(
      (snap) => {
        snap.docChanges().forEach((change) => {
          const id = change.doc.id;
          if (change.type === 'removed') {
            this.negocios.delete(id);
            this.detenerSesion(id, 'eliminado');
            return;
          }
          const data = change.doc.data();
          this.negocios.set(id, data);
          this.reconciliarSesion(id, data);
        });
      },
      (err) => {
        console.error('❌ Error escuchando negocios en Firestore:', err.message);
      }
    );

    this.statsTimer = setInterval(() => this.flushStats(), STATS_FLUSH_MS);
    this.limpiezaTimer = setInterval(() => this.limpiarMemoria(), 10 * 60 * 1000);
    this.trialTimer = setInterval(() => this.verificarPruebasExpiradas(), 15 * 1000);
    console.log(`🤖 BotManager multi-tenant iniciado (máx. ${MAX_SESIONES_ACTIVAS} sesiones simultáneas).`);
  }

  obtenerResumen() {
    const lista = [];
    for (const [id, data] of this.negocios.entries()) {
      const s = this.sesiones.get(id);
      lista.push({
        id,
        nombre: data.nombre || 'Sin nombre',
        activo: Boolean(data.activo),
        qrHabilitado: Boolean(data.qrHabilitado),
        estado: s?.estado || data.whatsappEstado || 'desconectado',
        socketVivo: Boolean(s?.sock),
        ultimoError: s?.ultimoErrorSesion || null
      });
    }
    return {
      totalNegocios: this.negocios.size,
      sesionesActivas: this.sesiones.size,
      maxSesiones: MAX_SESIONES_ACTIVAS,
      memoriaMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
      ultimoErrorConexion: this.ultimoErrorConexion,
      negocios: lista
    };
  }

  reconciliarSesion(businessId, data) {
    if (esPruebaExpirada(data)) {
      this.expirarPrueba(businessId, data).catch(() => {});
      return;
    }

    const quiereQR = Boolean(data.qrHabilitado && data.qrToken);
    const debeCorrer = Boolean(data.activo) || quiereQR;
    const existente = this.sesiones.get(businessId);

    if (!debeCorrer) {
      if (existente) {
        this.detenerSesion(businessId, 'apagado');
      }
      return;
    }

    if (existente) {
      // Si se cambió el token QR mientras el socket está esperando escaneo, guardar el nuevo
      if (quiereQR && existente.qrToken !== data.qrToken) {
        const tokenAnterior = existente.qrToken;
        existente.qrToken = data.qrToken;
        this.marcarQRTerminal(tokenAnterior, 'deshabilitado');
        if (existente.ultimoQRDataUrl) {
          this.publicarQR(data.qrToken, data.nombre, existente.ultimoQRDataUrl, businessId);
        }
      }
      return;
    }

    if (this.sesiones.size >= MAX_SESIONES_ACTIVAS) {
      console.warn(
        `⚠️ Límite de RAM/sesiones (${MAX_SESIONES_ACTIVAS}) alcanzado. No se inició "${data.nombre || businessId}".`
      );
      return;
    }

    this.iniciarSesion(businessId).catch((err) => {
      console.error(`❌ [${businessId}] Error al iniciar sesión:`, err.message);
    });
  }

  // El QR vive solo en memoria del servidor (Render): las páginas lo consultan
  // por GET /api/qr sin gastar cuota de Firestore en cada refresco (~20s).
  publicarQR(token, nombreNegocio, qrDataUrl, businessId = '') {
    if (!token) return;
    const prev = this.qrEnVivo.get(token);
    this.qrEnVivo.set(token, {
      businessId: businessId || prev?.businessId || '',
      nombreNegocio: nombreNegocio || prev?.nombreNegocio || 'Negocio',
      estado: 'esperando_qr',
      qrDataUrl: qrDataUrl || '',
      actualizadoMs: Date.now(),
      terminal: false
    });
  }

  marcarQRTerminal(token, estado) {
    if (!token) return;
    const prev = this.qrEnVivo.get(token);
    if (prev?.terminal) return;
    this.qrEnVivo.set(token, {
      businessId: prev?.businessId || '',
      nombreNegocio: prev?.nombreNegocio || 'Negocio',
      estado,
      qrDataUrl: '',
      actualizadoMs: Date.now(),
      terminal: true
    });
  }

  obtenerQRVivo(token) {
    if (!token) return null;
    const e = this.qrEnVivo.get(token);
    if (!e) return null;
    const ahora = Date.now();
    // Limpiar estados terminales viejos para no acumular tokens
    if (e.terminal && ahora - e.actualizadoMs > 24 * 60 * 60 * 1000) {
      this.qrEnVivo.delete(token);
      return null;
    }
    if (e.terminal) {
      return { ok: true, estado: e.estado, nombreNegocio: e.nombreNegocio, qrDataUrl: '' };
    }
    // Si el QR dejó de actualizarse hace >2 min, el socket probablemente cayó:
    // devolvemos "esperando" sin imagen para que la página siga intentando.
    const qrVivo = ahora - e.actualizadoMs <= 120000 ? e.qrDataUrl : '';
    return { ok: true, estado: 'esperando_qr', nombreNegocio: e.nombreNegocio, qrDataUrl: qrVivo };
  }

  async iniciarSesion(businessId) {
    if (this.sesiones.has(businessId)) return;
    const dataInicial = this.negocios.get(businessId) || {};

    const session = {
      businessId,
      sock: null,
      authStore: null,
      estado: 'iniciando',
      qrToken: dataInicial.qrToken || '',
      ultimoQRDataUrl: '',
      ultimoErrorSesion: null,
      detenidaManualmente: false,
      reintentos: 0,
      reconnectTimer: null,
      botSentIds: new Set(),
      mensajesProcesados: new Set(),
      leadsVistos: new Set(),
      pausaHumano: new Map(), // jid -> expiresAtMs
      contextos: new Map(), // jid -> { ultimoTema, ultimaRespuesta, categoria, ultimaActividad }
      colas: new Map(), // jid -> { textos[], nombre, timer, procesando }
      statsPendientes: { recibidos: 0, respondidos: 0 }
    };

    this.sesiones.set(businessId, session);
    try {
      await this.conectarSocket(session);
    } catch (err) {
      session.ultimoErrorSesion = String(err?.message || err).slice(0, 300);
      console.error(`❌ [${businessId}] Error al iniciar sesión:`, err);
      this.programarReconexion(session, err);
    }
  }

  programarReconexion(session, err = null) {
    if (session.detenidaManualmente || this.sesiones.get(session.businessId) !== session) return;
    if (esErrorCuotaFirestore(err)) {
      this.cuotaCooldownHasta = Date.now() + CUOTA_COOLDOWN_MS;
      console.warn(`⚠️ Cuota de Firestore agotada. Se espacian las reconexiones por ${Math.round(CUOTA_COOLDOWN_MS / 60000)} min.`);
    }
    session.reintentos++;
    const esperaBase = Math.min(30000, 3000 * Math.pow(2, Math.min(session.reintentos - 1, 4)));
    const esperaCuota = Math.max(0, this.cuotaCooldownHasta - Date.now());
    const esperaMs = Math.max(esperaBase, Math.min(esperaCuota, CUOTA_COOLDOWN_MS));
    session.estado = 'reconectando';
    console.log(`🔄 [${session.businessId}] Reconectando en ${Math.round(esperaMs / 1000)}s...`);
    session.reconnectTimer = setTimeout(() => {
      session.reconnectTimer = null;
      this.conectarSocket(session).catch((err) => {
        session.ultimoErrorSesion = String(err?.message || err).slice(0, 300);
        console.error(`❌ [${session.businessId}] Fallo al reconectar:`, err.message);
        this.programarReconexion(session, err);
      });
    }, esperaMs);
  }

  async conectarSocket(session) {
    const { businessId } = session;
    if (session.detenidaManualmente) return;
    session.ultimoErrorSesion = null;

    // Timeout por si Firestore se cuelga y la sesión quedaría en 'iniciando' para siempre
    const authStore = await Promise.race([
      useFirestoreAuthState(this.db, businessId),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout cargando estado de sesión (Firestore)')), 15000)
      )
    ]);
    session.authStore = authStore;

    const sock = makeWASocket({
      version: this.baileysVersion,
      auth: authStore.state,
      logger: pino({ level: 'silent' }),
      markOnlineOnConnect: false,
      syncFullHistory: false
    });
    session.sock = sock;

    sock.ev.on('creds.update', authStore.saveCreds);

    sock.ev.on('connection.update', async (update) => {
      if (session.detenidaManualmente || session.sock !== sock) return;
      const { connection, lastDisconnect, qr } = update;
      const negocio = this.negocios.get(businessId) || {};

      if (qr) {
        const estadoPrevio = session.estado;
        session.estado = 'esperando_qr';
        const token = negocio.qrToken || session.qrToken;
        if (negocio.qrHabilitado && token) {
          try {
            const qrDataUrl = await QRCode.toDataURL(qr, { width: 360, margin: 2 });
            session.ultimoQRDataUrl = qrDataUrl;
            session.qrToken = token;
            this.publicarQR(token, negocio.nombre, qrDataUrl, businessId);
            // Escribir en Firestore solo una vez por transición de estado,
            // no en cada refresco de QR (~cada 20s) para cuidar la cuota.
            if (estadoPrevio !== 'esperando_qr') {
              await this.db.collection('businesses').doc(businessId).set(
                {
                  whatsappEstado: 'esperando_qr',
                  updatedAt: FieldValue.serverTimestamp()
                },
                { merge: true }
              );
            }
          } catch (err) {
            console.error(`⚠️ [${businessId}] No se pudo generar QR:`, err.message);
          }
        } else {
          // No hay enlace QR habilitado por el admin: esperar sin generar sesión huérfana
          console.log(`ℹ️ [${businessId}] Se recibió QR pero admin no habilitó enlace QR.`);
        }
      }

      if (connection === 'open') {
        session.estado = 'conectado';
        session.reintentos = 0;
        session.ultimoQRDataUrl = '';
        const numero = extraerTelefono(sock.user?.id || '');
        const token = negocio.qrToken || session.qrToken;

        console.log(`✅ [${negocio.nombre || businessId}] WhatsApp conectado (${numero || 'sin número'}).`);

        await this.db.collection('businesses').doc(businessId).set(
          {
            whatsappEstado: 'conectado',
            whatsappNumero: numero,
            qrHabilitado: false,
            updatedAt: FieldValue.serverTimestamp()
          },
          { merge: true }
        ).catch(() => {});

        if (token) {
          this.marcarQRTerminal(token, 'conectado');
          await this.db.collection('qr_links').doc(token).set(
            {
              habilitado: false,
              estado: 'conectado',
              qrDataUrl: '',
              updatedAt: FieldValue.serverTimestamp()
            },
            { merge: true }
          ).catch(() => {});
        }
      }

      if (connection === 'close') {
        await authStore.flushNow().catch(() => {});
        if (session.detenidaManualmente) return;

        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const boomData = lastDisconnect?.error?.output?.payload || {};
        const mensajeError =
          lastDisconnect?.error?.message ||
          boomData.message ||
          boomData.tag ||
          '';
        this.ultimoErrorConexion = {
          businessId,
          statusCode: statusCode ?? null,
          mensaje: String(mensajeError).slice(0, 300),
          ts: Date.now()
        };
        console.log(
          `🔌 [${negocio.nombre || businessId}] Conexión cerrada. code=${statusCode ?? '?'} msg=${mensajeError || '(sin detalle)'}`
        );
        const loggedOut = statusCode === DisconnectReason.loggedOut;

        if (loggedOut) {
          session.estado = 'cerrado';
          this.marcarQRTerminal(negocio.qrToken || session.qrToken, 'deshabilitado');
          console.log(`⚠️ [${negocio.nombre || businessId}] Sesión cerrada desde el teléfono.`);
          await clearFirestoreAuthState(this.db, businessId).catch(() => {});
          await this.db.collection('businesses').doc(businessId).set(
            {
              whatsappEstado: 'cerrado',
              whatsappNumero: '',
              updatedAt: FieldValue.serverTimestamp()
            },
            { merge: true }
          ).catch(() => {});
          this.sesiones.delete(businessId);
          return;
        }

        // Reconexión con backoff exponencial (3s -> 6s -> 12s -> 24s -> máx 30s)
        this.programarReconexion(session);
      }
    });

    sock.ev.on('messages.upsert', ({ messages, type }) => {
      if (type !== 'notify' || session.detenidaManualmente) return;
      const negocio = this.negocios.get(businessId);
      if (!negocio?.activo || esPruebaExpirada(negocio)) return;

      for (const msg of messages) {
        if (!msg.message) continue;
        const jid = msg.key?.remoteJid;
        if (!jid || jid === 'status@broadcast' || jid.endsWith('@g.us')) continue;

        const msgId = msg.key?.id;
        if (msgId) {
          if (session.mensajesProcesados.has(msgId)) continue;
          session.mensajesProcesados.add(msgId);
          if (session.mensajesProcesados.size > 300) {
            const first = session.mensajesProcesados.values().next().value;
            session.mensajesProcesados.delete(first);
          }
        }

        // Si el dueño respondió manualmente desde su celular, pausar el bot en ese chat
        if (msg.key?.fromMe) {
          if (!msgId || !session.botSentIds.has(msgId)) {
            session.pausaHumano.set(jid, Date.now() + PAUSA_HUMANO_MS);
          }
          continue;
        }

        const tsSeg = Number(msg.messageTimestamp || 0);
        if (tsSeg > 0 && Date.now() / 1000 - tsSeg > MAX_ANTIGUEDAD_SEG) continue;

        const pausaHasta = session.pausaHumano.get(jid) || 0;
        if (Date.now() < pausaHasta) continue;

        const { texto, tipoMensaje } = extraerMensajeEntrante(msg);
        if (!texto && !tipoMensaje) continue;

        session.statsPendientes.recibidos++;
        sock.readMessages([msg.key]).catch(() => {});
        this.encolarMensaje(session, jid, msg.pushName || '', texto, tipoMensaje);
      }
    });
  }

  encolarMensaje(session, jid, nombreContacto, texto, tipoMensaje = '') {
    let cola = session.colas.get(jid);
    if (!cola) {
      cola = { textos: [], tipoMensaje: '', nombre: nombreContacto, timer: null, procesando: false };
      session.colas.set(jid, cola);
    }
    if (nombreContacto) cola.nombre = nombreContacto;
    if (texto) cola.textos.push(texto);
    if (tipoMensaje) cola.tipoMensaje = tipoMensaje;

    if (cola.timer) clearTimeout(cola.timer);
    session.sock?.sendPresenceUpdate('composing', jid).catch(() => {});

    cola.timer = setTimeout(() => {
      this.procesarCola(session, jid);
    }, DEBOUNCE_MENSAJE_MS);
  }

  async procesarCola(session, jid) {
    const cola = session.colas.get(jid);
    if (!cola || cola.procesando || session.detenidaManualmente) return;
    cola.procesando = true;
    cola.timer = null;

    const textos = [...cola.textos];
    const tipoMensaje = cola.tipoMensaje || '';
    const nombre = cola.nombre;
    cola.textos = [];
    cola.tipoMensaje = '';

    try {
      const negocio = this.negocios.get(session.businessId);
      if (!negocio?.activo || esPruebaExpirada(negocio)) return;

      const textoCombinado = textos.join('\n');
      const prevCtx = session.contextos.get(jid) || {};
      const resultado = responderPorNegocio(negocio, textoCombinado, {
        ...prevCtx,
        tipoMensaje,
        nombreCliente: prevCtx.nombreCliente || nombre
      });

      if (!resultado?.texto) return;

      const nombreGuardar = resultado.nombreExtraido || prevCtx.nombreCliente || '';
      session.contextos.set(jid, {
        ultimoTema: resultado.tema,
        ultimaRespuesta: resultado.texto,
        historialRespuestas: Array.isArray(resultado.historialRespuestas)
          ? resultado.historialRespuestas.slice(-8)
          : [resultado.texto],
        categoria: resultado.categoria,
        nombreCliente: nombreGuardar,
        esperandoNombre: Boolean(resultado.esperandoNombre),
        pasoFlujo: resultado.pasoFlujo || '',
        ultimoProducto: resultado.ultimoProducto || prevCtx.ultimoProducto || '',
        mensajesDesdeNombre: Number(resultado.mensajesDesdeNombre || 0),
        ultimaActividad: Date.now()
      });

      const esperaTipeo = Math.min(2800, Math.max(900, resultado.texto.length * 12));
      await new Promise((r) => setTimeout(r, esperaTipeo));

      const enviado = await session.sock?.sendMessage(jid, { text: resultado.texto });
      if (enviado?.key?.id) {
        session.botSentIds.add(enviado.key.id);
        if (session.botSentIds.size > 200) {
          const first = session.botSentIds.values().next().value;
          session.botSentIds.delete(first);
        }
      }

      session.sock?.sendPresenceUpdate('paused', jid).catch(() => {});
      session.statsPendientes.respondidos++;

      const etiquetaUltimo = textoCombinado || (tipoMensaje ? `[${tipoMensaje}]` : '');

      // Capturar preguntas sin responder o correcciones para que el dueño mejore la IA
      if (resultado.guardarParaAprendizaje && textoCombinado.trim().length >= 3) {
        const textoNorm = normalizarTexto(textoCombinado);
        const pId = idPendienteSeguro(textoNorm);
        const pendRef = this.db.collection('businesses').doc(session.businessId).collection('pendientes_ia').doc(pId);
        await pendRef.set(
          {
            texto: textoCombinado.slice(0, 220),
            textoNorm: textoNorm.slice(0, 220),
            motivo: resultado.tema || 'fallback',
            respuestaBot: resultado.texto.slice(0, 260),
            telefono: extraerTelefono(jid),
            estado: 'pendiente',
            veces: FieldValue.increment(1),
            ultimaVez: FieldValue.serverTimestamp()
          },
          { merge: true }
        ).catch(() => {});
      }

      // Guardar/actualizar lead sin saturar escrituras (solo al responder)
      const leadId = extraerTelefono(jid).replace(/[^a-zA-Z0-9_-]/g, '_');
      if (leadId) {
        const leadRef = this.db.collection('businesses').doc(session.businessId).collection('leads').doc(leadId);
        let esNuevoLead = false;
        if (!session.leadsVistos.has(leadId)) {
          const existing = await leadRef.get().catch(() => null);
          esNuevoLead = Boolean(existing && !existing.exists);
          session.leadsVistos.add(leadId);
        }
        await leadRef.set(
          {
            jid,
            nombre: nombreGuardar || nombre || 'Sin nombre',
            telefono: extraerTelefono(jid),
            categoria: resultado.categoria || 'Interesado',
            ultimoMensaje: etiquetaUltimo.slice(0, 160),
            ultimaActividad: FieldValue.serverTimestamp()
          },
          { merge: true }
        ).catch(() => {});
        if (esNuevoLead) {
          await this.db.collection('businesses').doc(session.businessId).set(
            { stats: { leadsTotales: FieldValue.increment(1) } },
            { merge: true }
          ).catch(() => {});
        }
      }
    } catch (err) {
      console.error(`⚠️ [${session.businessId}] Error respondiendo mensaje:`, err.message);
    } finally {
      cola.procesando = false;
      if ((cola.textos.length > 0 || cola.tipoMensaje) && !session.detenidaManualmente) {
        cola.timer = setTimeout(() => this.procesarCola(session, jid), DEBOUNCE_MENSAJE_MS);
      } else {
        session.colas.delete(jid);
      }
    }
  }

  async detenerSesion(businessId, motivo = 'apagado') {
    const session = this.sesiones.get(businessId);
    if (!session) return;
    session.detenidaManualmente = true;
    this.sesiones.delete(businessId);

    if (session.reconnectTimer) {
      clearTimeout(session.reconnectTimer);
      session.reconnectTimer = null;
    }

    for (const cola of session.colas.values()) {
      if (cola.timer) clearTimeout(cola.timer);
    }
    session.colas.clear();
    this.marcarQRTerminal(session.qrToken, 'deshabilitado');

    try {
      session.sock?.end(undefined);
    } catch {}

    await session.authStore?.close().catch(() => {});
    console.log(`🛑 [${businessId}] Sesión detenida (${motivo}). RAM liberada.`);
  }

  async flushStats() {
    for (const [businessId, session] of this.sesiones.entries()) {
      const { recibidos, respondidos } = session.statsPendientes;
      if (recibidos === 0 && respondidos === 0) continue;

      session.statsPendientes = { recibidos: 0, respondidos: 0 };
      try {
        await this.db.collection('businesses').doc(businessId).set(
          {
            stats: {
              mensajesRecibidos: FieldValue.increment(recibidos),
              mensajesRespondidos: FieldValue.increment(respondidos),
              ultimaActividad: FieldValue.serverTimestamp()
            }
          },
          { merge: true }
        );
      } catch {
        session.statsPendientes.recibidos += recibidos;
        session.statsPendientes.respondidos += respondidos;
      }
    }
  }

  limpiarMemoria() {
    const ahora = Date.now();
    for (const session of this.sesiones.values()) {
      for (const [jid, ctx] of session.contextos.entries()) {
        if (ahora - (ctx.ultimaActividad || 0) > CONTEXTO_TTL_MS) {
          session.contextos.delete(jid);
        }
      }
      for (const [jid, expira] of session.pausaHumano.entries()) {
        if (ahora >= expira) {
          session.pausaHumano.delete(jid);
        }
      }
    }
  }

  async expirarPrueba(businessId, data = {}) {
    if (this.expirandoIds.has(businessId)) return;
    this.expirandoIds.add(businessId);
    try {
      const token = data.qrToken || '';
      this.marcarQRTerminal(token, 'deshabilitado');
      const nuevoEstadoWA = data.whatsappEstado === 'conectado' ? 'pausado_prueba' : 'desconectado';

      this.negocios.set(businessId, {
        ...data,
        activo: false,
        qrHabilitado: false,
        plan: 'prueba_vencida',
        whatsappEstado: nuevoEstadoWA
      });

      await this.detenerSesion(businessId, 'prueba_expirada');

      if (token) {
        await this.db.collection('qr_links').doc(token).set(
          {
            habilitado: false,
            estado: 'deshabilitado',
            qrDataUrl: '',
            updatedAt: FieldValue.serverTimestamp()
          },
          { merge: true }
        ).catch(() => {});
      }

      await this.db.collection('businesses').doc(businessId).set(
        {
          activo: false,
          qrHabilitado: false,
          plan: 'prueba_vencida',
          whatsappEstado: nuevoEstadoWA,
          updatedAt: FieldValue.serverTimestamp()
        },
        { merge: true }
      ).catch(() => {});

      console.log(`⏱ [${data.nombre || businessId}] Prueba gratis de 30 min finalizada. Bot apagado automáticamente.`);
    } finally {
      this.expirandoIds.delete(businessId);
    }
  }

  verificarPruebasExpiradas() {
    for (const [id, data] of this.negocios.entries()) {
      if (esPruebaExpirada(data) && (data.activo || data.qrHabilitado || this.sesiones.has(id))) {
        this.expirarPrueba(id, data).catch(() => {});
      }
    }
  }

  async shutdown() {
    if (this.unsubNegocios) this.unsubNegocios();
    if (this.statsTimer) clearInterval(this.statsTimer);
    if (this.limpiezaTimer) clearInterval(this.limpiezaTimer);
    if (this.trialTimer) clearInterval(this.trialTimer);
    await this.flushStats();
    const ids = [...this.sesiones.keys()];
    await Promise.all(ids.map((id) => this.detenerSesion(id, 'shutdown')));
  }
}

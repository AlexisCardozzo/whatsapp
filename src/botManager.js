import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  generateMessageIDV2
} from '@whiskeysockets/baileys';
import pino from 'pino';
import QRCode from 'qrcode';
import { FieldValue } from 'firebase-admin/firestore';
import {
  clearFirestoreAuthState,
  esErrorCuotaFirestore,
  useFirestoreAuthState
} from './firestoreAuthState.js';
import { normalizarTexto, responderPorNegocio } from './motorGenerico.js';

const MAX_SESIONES_ACTIVAS = Math.max(1, Number(process.env.MAX_SESIONES_ACTIVAS) || 20);
const PAUSA_HUMANO_MS = Math.max(1, Number(process.env.PAUSA_HUMANO_MIN) || 15) * 60 * 1000;
const DEBOUNCE_MENSAJE_MS = 2500;
const STATS_FLUSH_MS = 60 * 1000;
const CONTEXTO_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_ANTIGUEDAD_SEG = 120;
const CUOTA_COOLDOWN_MS = 10 * 60 * 1000;
const MAX_REINTENTOS_SEGUIDOS = 6;
const MAX_QR_INTENTOS = 10;
const MAX_REPLIES_POR_MIN_JID = 12;
const MAX_REPLIES_IDENTICAS = 3;
const PAUSA_ANTILOOP_MS = 5 * 60 * 1000;
const LEAD_WRITE_THROTTLE_MS = 2 * 60 * 1000;
const PENDIENTE_WRITE_THROTTLE_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 1000;
const MAX_MSG_DEDUPE = 500;

function unwrapMessage(msgContent) {
  let m = msgContent;
  for (let i = 0; i < 6 && m; i++) {
    if (m.ephemeralMessage?.message) {
      m = m.ephemeralMessage.message;
    } else if (m.viewOnceMessage?.message) {
      m = m.viewOnceMessage.message;
    } else if (m.viewOnceMessageV2?.message) {
      m = m.viewOnceMessageV2.message;
    } else if (m.viewOnceMessageV2Extension?.message) {
      m = m.viewOnceMessageV2Extension.message;
    } else if (m.documentWithCaptionMessage?.message) {
      m = m.documentWithCaptionMessage.message;
    } else if (m.editedMessage?.message?.protocolMessage?.editedMessage) {
      m = m.editedMessage.message.protocolMessage.editedMessage;
    } else {
      break;
    }
  }
  return m || null;
}

function extraerMensajeEntrante(msg) {
  const m = unwrapMessage(msg?.message);
  if (!m) return { texto: '', tipoMensaje: '' };
  const texto = (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.documentMessage?.caption ||
    m.buttonsResponseMessage?.selectedDisplayText ||
    m.listResponseMessage?.title ||
    m.templateButtonReplyMessage?.selectedDisplayText ||
    ''
  ).trim();
  if (texto) return { texto, tipoMensaje: '' };
  if (m.audioMessage) return { texto: '', tipoMensaje: 'audio' };
  if (m.imageMessage) return { texto: '', tipoMensaje: 'imagen' };
  if (m.documentMessage) return { texto: '', tipoMensaje: 'documento' };
  if (m.locationMessage || m.liveLocationMessage) return { texto: '', tipoMensaje: 'ubicacion_pin' };
  if (m.stickerMessage) return { texto: '', tipoMensaje: 'sticker' };
  return { texto: '', tipoMensaje: '' };
}

function esJidIgnorable(jid) {
  if (!jid || typeof jid !== 'string') return true;
  if (jid === 'status@broadcast') return true;
  return (
    jid.endsWith('@g.us') ||
    jid.endsWith('@broadcast') ||
    jid.endsWith('@newsletter')
  );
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

function recortarMap(map, maxSize = MAX_CACHE_ENTRIES) {
  while (map.size > maxSize) {
    const firstKey = map.keys().next().value;
    map.delete(firstKey);
  }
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
    this.estadosBloqueados = new Map(); // businessId -> { motivo, tokenQR, ts }
    this.unsubNegocios = null;
    this.snapshotRetryTimer = null;
    this.baileysVersion = null;
    this.statsTimer = null;
    this.limpiezaTimer = null;
    this.trialTimer = null;
    this.expirandoIds = new Set();
    this.qrEnVivo = new Map(); // qrToken -> { businessId, nombreNegocio, estado, qrDataUrl, actualizadoMs, terminal }
    this.ultimoErrorConexion = null; // { businessId, statusCode, mensaje, ts }
    this.cuotaCooldownHasta = 0; // timestamp hasta el que se pausan escrituras/lecturas no críticas
    this.cerrando = false;
  }

  enCooldownCuota() {
    return Date.now() < this.cuotaCooldownHasta;
  }

  activarCooldownCuota(err, origen = '') {
    const nuevoHasta = Date.now() + CUOTA_COOLDOWN_MS;
    if (nuevoHasta > this.cuotaCooldownHasta) {
      this.cuotaCooldownHasta = nuevoHasta;
      console.warn(
        `⚠️ Cuota de Firestore agotada${origen ? ` (${origen})` : ''}. Pausa de protección por ${Math.round(CUOTA_COOLDOWN_MS / 60000)} min. (${err?.message || err || ''})`
      );
    }
  }

  async start() {
    try {
      const result = await Promise.race([
        fetchLatestBaileysVersion(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000))
      ]);
      this.baileysVersion = result?.version;
    } catch {
      this.baileysVersion = undefined;
    }

    this.suscribirNegocios();

    this.statsTimer = setInterval(() => this.flushStats(), STATS_FLUSH_MS);
    this.limpiezaTimer = setInterval(() => this.limpiarMemoria(), 5 * 60 * 1000);
    this.trialTimer = setInterval(() => this.verificarPruebasExpiradas(), 30 * 1000);
    console.log(`🤖 BotManager multi-tenant iniciado (máx. ${MAX_SESIONES_ACTIVAS} sesiones simultáneas).`);
  }

  suscribirNegocios() {
    if (this.cerrando) return;
    if (this.unsubNegocios) {
      try { this.unsubNegocios(); } catch {}
      this.unsubNegocios = null;
    }

    this.unsubNegocios = this.db.collection('businesses').onSnapshot(
      (snap) => {
        snap.docChanges().forEach((change) => {
          const id = change.doc.id;
          if (change.type === 'removed') {
            this.negocios.delete(id);
            this.estadosBloqueados.delete(id);
            this.detenerSesion(id, 'eliminado');
            return;
          }
          const previo = this.negocios.get(id);
          const data = change.doc.data();
          this.negocios.set(id, data);
          this.reconciliarSesion(id, data, previo);
        });
      },
      (err) => {
        console.error('❌ Error escuchando negocios en Firestore:', err.message);
        if (esErrorCuotaFirestore(err)) {
          this.activarCooldownCuota(err, 'onSnapshot');
        }
        const espera = esErrorCuotaFirestore(err) ? CUOTA_COOLDOWN_MS : 30 * 1000;
        if (!this.snapshotRetryTimer && !this.cerrando) {
          this.snapshotRetryTimer = setTimeout(() => {
            this.snapshotRetryTimer = null;
            this.suscribirNegocios();
          }, espera);
        }
      }
    );
  }

  obtenerResumen() {
    const lista = [];
    for (const [id, data] of this.negocios.entries()) {
      const s = this.sesiones.get(id);
      const blq = this.estadosBloqueados.get(id);
      lista.push({
        id,
        nombre: data.nombre || 'Sin nombre',
        activo: Boolean(data.activo),
        qrHabilitado: Boolean(data.qrHabilitado),
        estado: s?.estado || blq?.motivo || data.whatsappEstado || 'desconectado',
        socketVivo: Boolean(s?.sock),
        reintentos: s?.reintentos || 0,
        ultimoError: s?.ultimoErrorSesion || blq?.detalle || null
      });
    }
    return {
      totalNegocios: this.negocios.size,
      sesionesActivas: this.sesiones.size,
      maxSesiones: MAX_SESIONES_ACTIVAS,
      memoriaMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
      enCooldownCuota: this.enCooldownCuota(),
      cooldownRestanteSeg: Math.max(0, Math.round((this.cuotaCooldownHasta - Date.now()) / 1000)),
      ultimoErrorConexion: this.ultimoErrorConexion,
      negocios: lista
    };
  }

  reconciliarSesion(businessId, data, previo = null) {
    if (esPruebaExpirada(data)) {
      this.expirarPrueba(businessId, data).catch(() => {});
      return;
    }

    const quiereQR = Boolean(data.qrHabilitado && data.qrToken);
    const debeCorrer = Boolean(data.activo) || quiereQR;
    const existente = this.sesiones.get(businessId);

    // Si el negocio se apagó, limpiar bloqueo para que pueda encenderse después
    if (!debeCorrer) {
      this.estadosBloqueados.delete(businessId);
      if (existente) {
        this.detenerSesion(businessId, 'apagado');
      }
      return;
    }

    // Si el dueño/admin activó un NUEVO token QR o reactivó manualmente `activo` (false -> true),
    // desbloquear cualquier error previo para permitir reintentar.
    const cambioTokenQR = quiereQR && data.qrToken !== (previo?.qrToken || '');
    const reactivadoManual = previo && !previo.activo && Boolean(data.activo);
    if (cambioTokenQR || reactivadoManual) {
      this.estadosBloqueados.delete(businessId);
    }

    if (existente) {
      if (quiereQR && existente.qrToken !== data.qrToken) {
        const tokenAnterior = existente.qrToken;
        existente.qrToken = data.qrToken;
        existente.qrIntentos = 0;
        this.marcarQRTerminal(tokenAnterior, 'deshabilitado');
        if (existente.ultimoQRDataUrl) {
          this.publicarQR(data.qrToken, data.nombre, existente.ultimoQRDataUrl, businessId);
        }
      }
      return;
    }

    // Evitar reiniciar sesiones bloqueadas por logout/reemplazo/límite de reintentos
    // solo porque el dueño editó el nombre, precios o FAQs del negocio.
    const bloqueo = this.estadosBloqueados.get(businessId);
    if (bloqueo) {
      const nuevoTokenDistinto = quiereQR && data.qrToken !== bloqueo.tokenQR;
      if (!nuevoTokenDistinto) {
        return;
      }
      this.estadosBloqueados.delete(businessId);
    }

    // Si está en estado cerrado/reemplazado y no se habilitó un QR nuevo, no crear sesión fantasma
    if (!quiereQR && (data.whatsappEstado === 'cerrado' || data.whatsappEstado === 'reemplazado')) {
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
    if (e.terminal && ahora - e.actualizadoMs > 2 * 60 * 1000) {
      this.qrEnVivo.delete(token);
      return null;
    }
    if (e.terminal) {
      return { ok: true, estado: e.estado, nombreNegocio: e.nombreNegocio, qrDataUrl: '' };
    }
    const qrVivo = ahora - e.actualizadoMs <= 120000 ? e.qrDataUrl : '';
    return { ok: true, estado: 'esperando_qr', nombreNegocio: e.nombreNegocio, qrDataUrl: qrVivo };
  }

  cerrarSocketActual(session) {
    const oldSock = session.sock;
    session.sock = null;
    if (!oldSock) return;
    try {
      oldSock.ev?.removeAllListeners();
    } catch {}
    try {
      oldSock.end(undefined);
    } catch {}
  }

  async iniciarSesion(businessId) {
    if (this.sesiones.has(businessId)) return;
    const dataInicial = this.negocios.get(businessId) || {};

    const session = {
      businessId,
      sock: null,
      authStore: null,
      authLoadPromise: null,
      conectando: false,
      estado: 'iniciando',
      qrToken: dataInicial.qrToken || '',
      qrIntentos: 0,
      ultimoQRDataUrl: '',
      ultimoErrorSesion: null,
      detenidaManualmente: false,
      reintentos: 0,
      badSessionCount: 0,
      reconnectTimer: null,
      botSentIds: new Set(),
      mensajesProcesados: new Set(),
      leadsVistos: new Map(), // leadId -> { lastWriteMs, categoria }
      pendientesThrottle: new Map(), // pId -> lastWriteMs
      pausaHumano: new Map(), // jid -> expiresAtMs
      antiLoop: new Map(), // jid -> { ts[], lastText, sameCount }
      contextos: new Map(), // jid -> ctx
      colas: new Map(), // jid -> { textos[], tipoMensaje, nombre, timer, procesando }
      statsPendientes: { recibidos: 0, respondidos: 0 }
    };

    this.sesiones.set(businessId, session);
    try {
      await this.conectarSocket(session);
    } catch (err) {
      session.ultimoErrorSesion = String(err?.message || err).slice(0, 300);
      console.error(`❌ [${businessId}] Error al iniciar sesión:`, err.message);
      this.programarReconexion(session, err);
    }
  }

  programarReconexion(session, err = null, { delayForzado = null, contarReintento = true } = {}) {
    if (session.detenidaManualmente || this.sesiones.get(session.businessId) !== session) return;
    if (session.reconnectTimer) {
      clearTimeout(session.reconnectTimer);
      session.reconnectTimer = null;
    }

    if (esErrorCuotaFirestore(err)) {
      this.activarCooldownCuota(err, session.businessId);
    }

    if (contarReintento) {
      session.reintentos++;
      if (session.reintentos > MAX_REINTENTOS_SEGUIDOS) {
        const detalle = session.ultimoErrorSesion || `Demasiados fallos de reconexión (${MAX_REINTENTOS_SEGUIDOS}).`;
        console.warn(`⛔ [${session.businessId}] Se detienen reconexiones automáticas para evitar bucles: ${detalle}`);
        this.estadosBloqueados.set(session.businessId, {
          motivo: 'error_conexion',
          tokenQR: session.qrToken || '',
          detalle,
          ts: Date.now()
        });
        this.marcarQRTerminal(session.qrToken, 'expirado');
        this.detenerSesion(session.businessId, 'max_reintentos');
        return;
      }
    }

    let esperaMs;
    if (typeof delayForzado === 'number' && delayForzado >= 0) {
      esperaMs = delayForzado;
    } else {
      const esperaBase = Math.min(60000, 3000 * Math.pow(2, Math.min(Math.max(session.reintentos - 1, 0), 5)));
      // Si aún no cargó authStore y estamos en cooldown de Firestore, esperar el cooldown
      const esperaCuota = !session.authStore ? Math.max(0, this.cuotaCooldownHasta - Date.now()) : 0;
      esperaMs = Math.max(esperaBase, Math.min(esperaCuota, CUOTA_COOLDOWN_MS));
    }

    session.estado = 'reconectando';
    console.log(
      `🔄 [${session.businessId}] Reconectando en ${Math.round(esperaMs / 1000)}s (intento ${session.reintentos}/${MAX_REINTENTOS_SEGUIDOS})...`
    );
    session.reconnectTimer = setTimeout(() => {
      session.reconnectTimer = null;
      this.conectarSocket(session).catch((e) => {
        session.ultimoErrorSesion = String(e?.message || e).slice(0, 300);
        console.error(`❌ [${session.businessId}] Fallo al reconectar:`, e.message);
        this.programarReconexion(session, e);
      });
    }, esperaMs);
  }

  async obtenerAuthStore(session) {
    // Reutilizar siempre la caché en memoria para que las reconexiones cuesten 0 lecturas en Firestore
    if (session.authStore) return session.authStore;

    if (!session.authLoadPromise) {
      session.authLoadPromise = useFirestoreAuthState(this.db, session.businessId, {
        onQuotaError: (err) => this.activarCooldownCuota(err, `auth:${session.businessId}`)
      })
        .then((store) => {
          session.authStore = store;
          return store;
        })
        .finally(() => {
          session.authLoadPromise = null;
        });
    }

    return Promise.race([
      session.authLoadPromise,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout cargando estado de sesión (Firestore)')), 15000)
      )
    ]);
  }

  async conectarSocket(session) {
    const { businessId } = session;
    if (session.detenidaManualmente || session.conectando) return;
    if (this.sesiones.get(businessId) !== session) return;

    session.conectando = true;
    session.ultimoErrorSesion = null;

    try {
      // Asegurar que no quede un socket viejo compitiendo con el nuevo (evita error 440 en bucle)
      this.cerrarSocketActual(session);

      if (!session.authStore && this.enCooldownCuota()) {
        throw new Error('RESOURCE_EXHAUSTED: esperando fin de cooldown de cuota de Firestore');
      }

      const authStore = await this.obtenerAuthStore(session);
      if (session.detenidaManualmente || this.sesiones.get(businessId) !== session) return;

      const sock = makeWASocket({
        version: this.baileysVersion,
        auth: authStore.state,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        markOnlineOnConnect: false,
        syncFullHistory: false,
        shouldSyncHistoryMessage: () => false,
        generateHighQualityLinkPreview: false,
        connectTimeoutMs: 30000,
        defaultQueryTimeoutMs: 30000,
        keepAliveIntervalMs: 25000,
        getMessage: async () => undefined
      });
      session.sock = sock;

      sock.ev.on('creds.update', authStore.saveCreds);

      sock.ev.on('connection.update', async (update) => {
        if (session.detenidaManualmente || session.sock !== sock) return;
        const { connection, lastDisconnect, qr } = update;
        const negocio = this.negocios.get(businessId) || {};

        if (qr) {
          const estadoPrevio = session.estado;
          const token = negocio.qrToken || session.qrToken;
          if (!negocio.qrHabilitado || !token) {
            console.log(`ℹ️ [${businessId}] Se recibió QR sin enlace habilitado. Se detiene socket para ahorrar recursos.`);
            this.estadosBloqueados.set(businessId, {
              motivo: 'cerrado',
              tokenQR: token || '',
              detalle: 'Sesión sin vincular y sin enlace QR habilitado.',
              ts: Date.now()
            });
            await this.detenerSesion(businessId, 'sin_qr_habilitado');
            return;
          }

          session.qrIntentos++;
          if (session.qrIntentos > MAX_QR_INTENTOS) {
            console.log(`⌛ [${businessId}] Código QR expirado tras ${MAX_QR_INTENTOS} intentos sin escanear.`);
            this.marcarQRTerminal(token, 'expirado');
            this.estadosBloqueados.set(businessId, {
              motivo: 'qr_expirado',
              tokenQR: token,
              detalle: 'El QR expiró sin ser escaneado.',
              ts: Date.now()
            });
            await this.detenerSesion(businessId, 'qr_expirado');
            return;
          }

          session.estado = 'esperando_qr';
          try {
            const qrDataUrl = await QRCode.toDataURL(qr, { width: 240, margin: 1 });
            session.ultimoQRDataUrl = qrDataUrl;
            session.qrToken = token;
            this.publicarQR(token, negocio.nombre, qrDataUrl, businessId);
            if (estadoPrevio !== 'esperando_qr' && !this.enCooldownCuota()) {
              await this.db.collection('businesses').doc(businessId).set(
                {
                  whatsappEstado: 'esperando_qr',
                  updatedAt: FieldValue.serverTimestamp()
                },
                { merge: true }
              ).catch((err) => {
                if (esErrorCuotaFirestore(err)) this.activarCooldownCuota(err, 'qr_estado');
              });
            }
          } catch (err) {
            console.error(`⚠️ [${businessId}] No se pudo generar QR:`, err.message);
          }
        }

        if (connection === 'open') {
          session.estado = 'conectado';
          session.reintentos = 0;
          session.badSessionCount = 0;
          session.qrIntentos = 0;
          session.ultimoQRDataUrl = '';
          this.estadosBloqueados.delete(businessId);
          const numero = extraerTelefono(sock.user?.id || '');
          const token = negocio.qrToken || session.qrToken;

          console.log(`✅ [${negocio.nombre || businessId}] WhatsApp conectado (${numero || 'sin número'}).`);

          if (!this.enCooldownCuota()) {
            await this.db.collection('businesses').doc(businessId).set(
              {
                whatsappEstado: 'conectado',
                whatsappNumero: numero,
                qrHabilitado: false,
                updatedAt: FieldValue.serverTimestamp()
              },
              { merge: true }
            ).catch((err) => {
              if (esErrorCuotaFirestore(err)) this.activarCooldownCuota(err, 'open');
            });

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
              ).catch((err) => {
                if (esErrorCuotaFirestore(err)) this.activarCooldownCuota(err, 'qr_open');
              });
            }
          } else if (token) {
            this.marcarQRTerminal(token, 'conectado');
          }
        }

        if (connection === 'close') {
          await authStore.flushNow().catch(() => {});
          if (session.detenidaManualmente || session.sock !== sock) return;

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
          session.ultimoErrorSesion = `code=${statusCode ?? '?'} ${String(mensajeError).slice(0, 200)}`;
          console.log(
            `🔌 [${negocio.nombre || businessId}] Conexión cerrada. code=${statusCode ?? '?'} msg=${mensajeError || '(sin detalle)'}`
          );

          // 1) Sesión cerrada desde el celular (401): limpiar y apagar para no entrar en bucle
          if (statusCode === DisconnectReason.loggedOut) {
            const token = negocio.qrToken || session.qrToken;
            this.marcarQRTerminal(token, 'deshabilitado');
            this.estadosBloqueados.set(businessId, {
              motivo: 'cerrado',
              tokenQR: token || '',
              detalle: 'Sesión cerrada desde el teléfono.',
              ts: Date.now()
            });
            this.negocios.set(businessId, {
              ...negocio,
              activo: false,
              qrHabilitado: false,
              whatsappEstado: 'cerrado',
              whatsappNumero: ''
            });
            console.log(`⚠️ [${negocio.nombre || businessId}] Sesión cerrada desde el teléfono.`);
            await this.detenerSesion(businessId, 'logged_out');
            if (!this.enCooldownCuota()) {
              await clearFirestoreAuthState(this.db, businessId).catch((err) => {
                if (esErrorCuotaFirestore(err)) this.activarCooldownCuota(err, 'clearAuth');
              });
              await this.db.collection('businesses').doc(businessId).set(
                {
                  activo: false,
                  qrHabilitado: false,
                  whatsappEstado: 'cerrado',
                  whatsappNumero: '',
                  updatedAt: FieldValue.serverTimestamp()
                },
                { merge: true }
              ).catch((err) => {
                if (esErrorCuotaFirestore(err)) this.activarCooldownCuota(err, 'logged_out');
              });
            }
            return;
          }

          // 2) Reemplazado por otra conexión (440), prohibido (403) o mismatch (411): NO reconectar en bucle
          if (
            statusCode === DisconnectReason.connectionReplaced ||
            statusCode === DisconnectReason.forbidden ||
            statusCode === DisconnectReason.multideviceMismatch
          ) {
            const motivo = statusCode === DisconnectReason.connectionReplaced ? 'reemplazado' : 'error_conexion';
            console.warn(`⛔ [${negocio.nombre || businessId}] Detenido sin reconectar (code=${statusCode}).`);
            this.estadosBloqueados.set(businessId, {
              motivo,
              tokenQR: negocio.qrToken || session.qrToken || '',
              detalle: session.ultimoErrorSesion,
              ts: Date.now()
            });
            this.marcarQRTerminal(negocio.qrToken || session.qrToken, 'deshabilitado');
            await this.detenerSesion(businessId, motivo);
            if (!this.enCooldownCuota()) {
              await this.db.collection('businesses').doc(businessId).set(
                {
                  whatsappEstado: motivo,
                  updatedAt: FieldValue.serverTimestamp()
                },
                { merge: true }
              ).catch(() => {});
            }
            return;
          }

          // 3) Restart normal post-QR (515): reconectar rápido SIN contar como fallo y SIN releer Firestore
          if (statusCode === DisconnectReason.restartRequired) {
            this.programarReconexion(session, null, { delayForzado: 1500, contarReintento: false });
            return;
          }

          // 4) Sesión corrupta (500): máximo 2 reintentos
          if (statusCode === DisconnectReason.badSession) {
            session.badSessionCount++;
            if (session.badSessionCount >= 2) {
              console.warn(`⛔ [${negocio.nombre || businessId}] Sesión inválida persistente (code=500). Se detiene para evitar bucle.`);
              this.estadosBloqueados.set(businessId, {
                motivo: 'error_conexion',
                tokenQR: negocio.qrToken || session.qrToken || '',
                detalle: 'Sesión de WhatsApp corrupta. Genera un nuevo código QR.',
                ts: Date.now()
              });
              await this.detenerSesion(businessId, 'bad_session');
              return;
            }
          }

          // 5) Resto de desconexiones transitorias: backoff limitado hasta MAX_REINTENTOS_SEGUIDOS
          this.programarReconexion(session);
        }
      });

      sock.ev.on('messages.upsert', ({ messages, type }) => {
        if (type !== 'notify' || session.detenidaManualmente || session.sock !== sock) return;
        const negocio = this.negocios.get(businessId);
        if (!negocio?.activo || esPruebaExpirada(negocio)) return;

        for (const msg of messages) {
          if (!msg?.message) continue;
          const jid = msg.key?.remoteJid;
          if (esJidIgnorable(jid)) continue;

          const msgId = msg.key?.id;
          if (msgId) {
            if (session.mensajesProcesados.has(msgId)) continue;
            session.mensajesProcesados.add(msgId);
            if (session.mensajesProcesados.size > MAX_MSG_DEDUPE) {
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
    } finally {
      session.conectando = false;
    }
  }

  verificarAntiLoop(session, jid, textoRespuesta) {
    const ahora = Date.now();
    let info = session.antiLoop.get(jid);
    if (!info) {
      info = { ts: [], lastText: '', sameCount: 0 };
      session.antiLoop.set(jid, info);
      recortarMap(session.antiLoop);
    }

    info.ts = info.ts.filter((t) => ahora - t < 60 * 1000);
    if (info.ts.length >= MAX_REPLIES_POR_MIN_JID) {
      session.pausaHumano.set(jid, ahora + PAUSA_ANTILOOP_MS);
      console.warn(`🛡️ [${session.businessId}] Anti-loop activado para ${extraerTelefono(jid)} (> ${MAX_REPLIES_POR_MIN_JID} resp/min). Pausa 5 min.`);
      return false;
    }

    const normResp = normalizarTexto(textoRespuesta).slice(0, 140);
    if (normResp && normResp === info.lastText) {
      info.sameCount++;
      if (info.sameCount >= MAX_REPLIES_IDENTICAS) {
        session.pausaHumano.set(jid, ahora + PAUSA_ANTILOOP_MS);
        console.warn(`🛡️ [${session.businessId}] Anti-loop por respuesta repetida para ${extraerTelefono(jid)}. Pausa 5 min.`);
        return false;
      }
    } else {
      info.lastText = normResp;
      info.sameCount = 1;
    }

    info.ts.push(ahora);
    return true;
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
      if (!session.sock) return;

      const textoCombinado = textos.join('\n');
      const prevCtx = session.contextos.get(jid) || {};
      const resultado = responderPorNegocio(negocio, textoCombinado, {
        ...prevCtx,
        tipoMensaje,
        nombreCliente: prevCtx.nombreCliente || nombre
      });

      if (!resultado?.texto) return;

      if (!this.verificarAntiLoop(session, jid, resultado.texto)) return;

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
      recortarMap(session.contextos);

      const esperaTipeo = Math.min(2500, Math.max(700, resultado.texto.length * 10));
      await new Promise((r) => setTimeout(r, esperaTipeo));
      if (session.detenidaManualmente || !session.sock) return;

      // Registrar el messageId ANTES de enviar para evitar la race condition
      // donde el eco `fromMe` llega antes de que sendMessage resuelva y pausa el bot!
      let msgIdPre = '';
      try {
        msgIdPre = generateMessageIDV2(session.sock.user?.id);
      } catch {}
      if (msgIdPre) {
        session.botSentIds.add(msgIdPre);
        if (session.botSentIds.size > 500) {
          const first = session.botSentIds.values().next().value;
          session.botSentIds.delete(first);
        }
      }

      const enviado = await session.sock.sendMessage(
        jid,
        { text: resultado.texto },
        msgIdPre ? { messageId: msgIdPre } : undefined
      );
      if (enviado?.key?.id && enviado.key.id !== msgIdPre) {
        session.botSentIds.add(enviado.key.id);
        if (session.botSentIds.size > 500) {
          const first = session.botSentIds.values().next().value;
          session.botSentIds.delete(first);
        }
      }

      session.sock?.sendPresenceUpdate('paused', jid).catch(() => {});
      session.statsPendientes.respondidos++;

      // Si Firestore está en cooldown de cuota, no escribir leads ni pendientes todavía
      if (this.enCooldownCuota()) return;

      const etiquetaUltimo = textoCombinado || (tipoMensaje ? `[${tipoMensaje}]` : '');
      const ahora = Date.now();

      // Capturar preguntas sin responder con throttle por texto para no quemar escrituras en pruebas de estrés
      if (resultado.guardarParaAprendizaje && textoCombinado.trim().length >= 3) {
        const textoNorm = normalizarTexto(textoCombinado);
        const pId = idPendienteSeguro(textoNorm);
        const ultPend = session.pendientesThrottle.get(pId) || 0;
        if (ahora - ultPend >= PENDIENTE_WRITE_THROTTLE_MS) {
          session.pendientesThrottle.set(pId, ahora);
          recortarMap(session.pendientesThrottle, 1000);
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
          ).catch((err) => {
            if (esErrorCuotaFirestore(err)) this.activarCooldownCuota(err, 'pendientes_ia');
          });
        }
      }

      // Guardar/actualizar lead con throttle (máx 1 escritura cada 2 min por usuario o si cambia categoría)
      const leadId = extraerTelefono(jid).replace(/[^a-zA-Z0-9_-]/g, '_');
      if (leadId) {
        const cacheLead = session.leadsVistos.get(leadId);
        const categoriaNueva = resultado.categoria || 'Interesado';
        const debeEscribirLead =
          !cacheLead ||
          cacheLead.categoria !== categoriaNueva ||
          ahora - cacheLead.lastWriteMs >= LEAD_WRITE_THROTTLE_MS;

        if (debeEscribirLead) {
          const leadRef = this.db.collection('businesses').doc(session.businessId).collection('leads').doc(leadId);
          let esNuevoLead = false;
          if (!cacheLead) {
            const existing = await leadRef.get().catch((err) => {
              if (esErrorCuotaFirestore(err)) this.activarCooldownCuota(err, 'lead_get');
              return null;
            });
            esNuevoLead = Boolean(existing && !existing.exists);
          }

          session.leadsVistos.set(leadId, { lastWriteMs: ahora, categoria: categoriaNueva });
          recortarMap(session.leadsVistos);

          if (!this.enCooldownCuota()) {
            await leadRef.set(
              {
                jid,
                nombre: nombreGuardar || nombre || 'Sin nombre',
                telefono: extraerTelefono(jid),
                categoria: categoriaNueva,
                ultimoMensaje: etiquetaUltimo.slice(0, 160),
                ultimaActividad: FieldValue.serverTimestamp()
              },
              { merge: true }
            ).catch((err) => {
              if (esErrorCuotaFirestore(err)) this.activarCooldownCuota(err, 'lead_set');
            });

            if (esNuevoLead && !this.enCooldownCuota()) {
              await this.db.collection('businesses').doc(session.businessId).set(
                { stats: { leadsTotales: FieldValue.increment(1) } },
                { merge: true }
              ).catch((err) => {
                if (esErrorCuotaFirestore(err)) this.activarCooldownCuota(err, 'lead_count');
              });
            }
          }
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
    if (motivo === 'apagado' || motivo === 'eliminado' || motivo === 'prueba_expirada') {
      this.marcarQRTerminal(session.qrToken, 'deshabilitado');
    }

    this.cerrarSocketActual(session);
    await session.authStore?.close().catch(() => {});
    console.log(`🛑 [${businessId}] Sesión detenida (${motivo}). RAM liberada.`);
  }

  async flushStats() {
    if (this.enCooldownCuota()) return;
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
      } catch (err) {
        session.statsPendientes.recibidos += recibidos;
        session.statsPendientes.respondidos += respondidos;
        if (esErrorCuotaFirestore(err)) {
          this.activarCooldownCuota(err, 'flushStats');
          return;
        }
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
      for (const [jid, info] of session.antiLoop.entries()) {
        info.ts = info.ts.filter((t) => ahora - t < 60 * 1000);
        if (info.ts.length === 0) session.antiLoop.delete(jid);
      }
      for (const [pId, ts] of session.pendientesThrottle.entries()) {
        if (ahora - ts > PENDIENTE_WRITE_THROTTLE_MS * 2) {
          session.pendientesThrottle.delete(pId);
        }
      }
    }
    for (const [token, entry] of this.qrEnVivo.entries()) {
      if (entry.terminal && ahora - entry.actualizadoMs > 2 * 60 * 1000) {
        this.qrEnVivo.delete(token);
      } else if (!entry.terminal && ahora - entry.actualizadoMs > 10 * 60 * 1000) {
        this.qrEnVivo.delete(token);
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

      if (!this.enCooldownCuota()) {
        if (token) {
          await this.db.collection('qr_links').doc(token).set(
            {
              habilitado: false,
              estado: 'deshabilitado',
              qrDataUrl: '',
              updatedAt: FieldValue.serverTimestamp()
            },
            { merge: true }
          ).catch((err) => {
            if (esErrorCuotaFirestore(err)) this.activarCooldownCuota(err, 'expirar_qr');
          });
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
        ).catch((err) => {
          if (esErrorCuotaFirestore(err)) this.activarCooldownCuota(err, 'expirar_biz');
        });
      }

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
    this.cerrando = true;
    if (this.unsubNegocios) this.unsubNegocios();
    if (this.snapshotRetryTimer) clearTimeout(this.snapshotRetryTimer);
    if (this.statsTimer) clearInterval(this.statsTimer);
    if (this.limpiezaTimer) clearInterval(this.limpiezaTimer);
    if (this.trialTimer) clearInterval(this.trialTimer);
    await this.flushStats();
    const ids = [...this.sesiones.keys()];
    await Promise.all(ids.map((id) => this.detenerSesion(id, 'shutdown')));
  }
}

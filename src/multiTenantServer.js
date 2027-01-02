import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import {
  asegurarUsuarioAdmin,
  inicializarFirebaseAdmin
} from './firebaseAdmin.js';
import { BotManager } from './botManager.js';

const DURACION_PRUEBA_MS = 30 * 60 * 1000;
const MAX_SESIONES_ACTIVAS = Math.max(1, Number(process.env.MAX_SESIONES_ACTIVAS) || 20);

function enviarJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(payload));
}

function leerJsonBody(req, maxBytes = 8192) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Body demasiado grande'));
        req.destroy();
        return;
      }
      raw += chunk.toString('utf8');
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

const ROUTE_ALIASES = {
  '/': '/index.html',
  '/panel': '/panel.html',
  '/admin': '/admin.html',
  '/conectar': '/conectar.html',
  '/neggo': '/neggo.html'
};

function servirArchivoEstatico(pathname, res) {
  const rutaSolicitada = ROUTE_ALIASES[pathname] || pathname;
  const rutaSegura = path.normalize(rutaSolicitada).replace(/^(\.\.[/\\])+/, '');
  const archivo = path.resolve(PUBLIC_DIR, `.${rutaSegura}`);

  if (!archivo.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Acceso denegado');
    return true;
  }

  if (!fs.existsSync(archivo) || !fs.statSync(archivo).isFile()) {
    return false;
  }

  const ext = path.extname(archivo).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  });
  fs.createReadStream(archivo).pipe(res);
  return true;
}

export async function iniciarModoMultiTenant() {
  console.log('🚀 Iniciando backend Multi-Tenant con Firebase...');

  const { db, auth } = inicializarFirebaseAdmin();
  const adminEmail = process.env.ADMIN_EMAIL || 'casaresr193@gmail.com';
  await asegurarUsuarioAdmin(auth, db, adminEmail);

  // Reintentar cada 5 minutos si el admin aún no inició sesión por primera vez en Auth
  const adminRetryTimer = setInterval(async () => {
    const ok = await asegurarUsuarioAdmin(auth, db, adminEmail);
    if (ok) clearInterval(adminRetryTimer);
  }, 5 * 60 * 1000);

  const manager = new BotManager(db);
  await manager.start();

  const port = Number(process.env.PORT) || 3030;
  const server = http.createServer((req, res) => {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;

    // Endpoint liviano para monitor keep-alive (cada 10-12 min en Render gratis)
    if (pathname === '/health') {
      const resumen = manager.obtenerResumen();
      enviarJson(res, 200, {
        ok: true,
        modo: 'multi-tenant',
        uptimeSeg: Math.round(process.uptime()),
        sesionesActivas: resumen.sesionesActivas,
        maxSesiones: resumen.maxSesiones,
        totalNegocios: resumen.totalNegocios,
        memoriaMB: resumen.memoriaMB,
        enCooldownCuota: resumen.enCooldownCuota,
        cooldownRestanteSeg: resumen.cooldownRestanteSeg,
        ultimoErrorConexion: resumen.ultimoErrorConexion || null,
        negocios: resumen.negocios
      });
      return;
    }

    // QR en vivo servido desde la memoria del servidor (sin gastar cuota de Firestore)
    if (req.method === 'GET' && pathname === '/api/qr') {
      const token = (urlObj.searchParams.get('t') || '').trim();
      const info = manager.obtenerQRVivo(token);
      if (!info) {
        enviarJson(res, 404, { ok: false, estado: 'no_encontrado' });
        return;
      }
      enviarJson(res, 200, info);
      return;
    }

    // Preflight CORS para API
    if (req.method === 'OPTIONS' && pathname.startsWith('/api/')) {
      enviarJson(res, 204, {});
      return;
    }

    // Activar prueba gratis de 30 minutos y habilitar QR en vivo (autenticado)
    if (req.method === 'POST' && pathname === '/api/iniciar-prueba') {
      (async () => {
        try {
          const authHeader = req.headers.authorization || '';
          const match = authHeader.match(/^Bearer\s+(.+)$/i);
          if (!match) {
            enviarJson(res, 401, { ok: false, error: 'Sesión no válida. Inicia sesión nuevamente.' });
            return;
          }

          const decoded = await auth.verifyIdToken(match[1]);
          const body = await leerJsonBody(req);
          const businessId = String(body?.businessId || '').trim();
          if (!businessId) {
            enviarJson(res, 400, { ok: false, error: 'Falta el identificador del negocio.' });
            return;
          }

          const bizRef = db.collection('businesses').doc(businessId);
          const bizSnap = await bizRef.get();
          if (!bizSnap.exists) {
            enviarJson(res, 404, { ok: false, error: 'No encontramos tu negocio. Guarda el formulario primero.' });
            return;
          }

          const data = bizSnap.data() || {};
          const esAdmin =
            decoded.admin === true ||
            (decoded.email || '').toLowerCase() === adminEmail.toLowerCase();

          if (!esAdmin && data.ownerUid !== decoded.uid) {
            enviarJson(res, 403, { ok: false, error: 'No tienes permisos para activar este negocio.' });
            return;
          }

          if (['mensual', 'pago_unico', 'activo'].includes(data.plan)) {
            enviarJson(res, 400, { ok: false, error: 'Este negocio ya cuenta con un plan activo.' });
            return;
          }

          if (data.pruebaUsada && !esAdmin) {
            enviarJson(res, 409, {
              ok: false,
              error: 'Ya utilizaste tu prueba gratuita de 30 minutos. Elige un plan para reactivar: pago único de 1.000.000 Gs + soporte técnico de 150.000 Gs/mes.'
            });
            return;
          }

          if (!(data.nombre || '').trim()) {
            enviarJson(res, 400, {
              ok: false,
              error: 'Primero completa el nombre y los datos de tu negocio en el formulario.'
            });
            return;
          }

          if (!manager.sesiones.has(businessId) && manager.sesiones.size >= MAX_SESIONES_ACTIVAS) {
            enviarJson(res, 503, {
              ok: false,
              error: 'En este momento hay muchos asistentes activos simultáneamente. Intenta de nuevo en unos minutos.'
            });
            return;
          }

          if (data.qrToken) {
            await db.collection('qr_links').doc(data.qrToken).set(
              {
                habilitado: false,
                estado: 'deshabilitado',
                qrDataUrl: '',
                updatedAt: FieldValue.serverTimestamp()
              },
              { merge: true }
            ).catch(() => {});
          }

          const ahoraMs = Date.now();
          const pruebaExpiraMs = ahoraMs + DURACION_PRUEBA_MS;
          const qrExpiraMs = ahoraMs + 35 * 60 * 1000;
          const qrToken = crypto.randomBytes(24).toString('hex');

          await db.collection('qr_links').doc(qrToken).set({
            businessId,
            nombreNegocio: data.nombre || 'Negocio',
            habilitado: true,
            estado: 'esperando_qr',
            qrDataUrl: '',
            expiresAt: Timestamp.fromMillis(qrExpiraMs),
            updatedAt: FieldValue.serverTimestamp()
          });

          await bizRef.set(
            {
              activo: true,
              plan: 'prueba',
              pruebaUsada: true,
              pruebaIniciadaAt: Timestamp.fromMillis(ahoraMs),
              pruebaExpiraAt: Timestamp.fromMillis(pruebaExpiraMs),
              qrHabilitado: true,
              qrToken,
              whatsappEstado: 'esperando_qr',
              updatedAt: FieldValue.serverTimestamp()
            },
            { merge: true }
          );

          enviarJson(res, 200, {
            ok: true,
            qrToken,
            qrUrl: `/conectar.html?t=${qrToken}`,
            pruebaExpiraAt: pruebaExpiraMs
          });
        } catch (err) {
          console.error('Error en /api/iniciar-prueba:', err.message);
          const esCuota = err?.code === 8 || err?.code === 'resource-exhausted' || /RESOURCE_EXHAUSTED|Quota exceeded/i.test(String(err?.message || err));
          if (esCuota) manager.activarCooldownCuota(err, 'iniciar-prueba');
          enviarJson(res, esCuota ? 503 : 500, {
            ok: false,
            error: esCuota
              ? 'El servicio está temporalmente saturado. Intenta nuevamente en unos minutos.'
              : 'No se pudo activar la prueba en este momento. Intenta nuevamente.'
          });
        }
      })();
      return;
    }

    // Servir panel web directamente desde Render (login, cuestionario, admin, QR en vivo)
    if (req.method === 'GET' && servirArchivoEstatico(pathname, res)) {
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('No encontrado');
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(`🌐 Panel web y backend multi-tenant escuchando en puerto ${port}`);
    console.log(`💓 Endpoint keep-alive disponible en: /health`);
  });

  const cerrarOrdenado = async () => {
    console.log('\n🛑 Cerrando sesiones y guardando estado en Firestore...');
    clearInterval(adminRetryTimer);
    await manager.shutdown();
    server.close(() => process.exit(0));
  };

  process.once('SIGTERM', cerrarOrdenado);
  process.once('SIGINT', cerrarOrdenado);
}

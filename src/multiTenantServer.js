import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  asegurarUsuarioAdmin,
  inicializarFirebaseAdmin
} from './firebaseAdmin.js';
import { BotManager } from './botManager.js';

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
  '.ico': 'image/x-icon'
};

const ROUTE_ALIASES = {
  '/': '/index.html',
  '/panel': '/panel.html',
  '/admin': '/admin.html',
  '/conectar': '/conectar.html'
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
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          ok: true,
          modo: 'multi-tenant',
          uptimeSeg: Math.round(process.uptime()),
          sesionesActivas: resumen.sesionesActivas,
          maxSesiones: resumen.maxSesiones,
          totalNegocios: resumen.totalNegocios,
          memoriaMB: resumen.memoriaMB
        })
      );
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

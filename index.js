import fs from 'fs';
import http from 'http';
import path from 'path';
import { exec } from 'child_process';
import { fileURLToPath } from 'url';
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState
} from '@whiskeysockets/baileys';
import pino from 'pino';
import QRCode from 'qrcode';
import qrcodeTerminal from 'qrcode-terminal';
import config from './config.js';
import { CONOCIMIENTO_NSL as C, construirResumenOficialParaIA } from './conocimiento.js';
import {
  buscarReglaEspecifica,
  contienePalabraAproximada,
  descripcionNivel,
  detectarNivel,
  elegirVariante,
  esAfirmativa,
  esNegativa,
  esSoloEmojis,
  normalizarTexto,
  obtenerNombreOcasional,
  obtenerRespuestaBanco
} from './respuestas.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RUTA_INFO = path.join(__dirname, 'informacion.txt');
const RUTA_CITAS = path.join(__dirname, 'citas.txt');
const RUTA_REPORTES = path.join(__dirname, 'reportes_destino.txt');
const RUTA_REPORTE_NOMBRE = path.join(__dirname, 'reportes_nombre.txt');
const RUTA_CLIENTES = path.join(__dirname, 'clientes_conocidos.json');

// Contactos guardados en el teléfono (jid -> primerNombre y nombre completo) y clientes ya atendidos
const contactosGuardados = new Map();
const contactosCompletos = new Map();
let clientesConocidos = cargarClientesConocidos();

// Memoria de conversación por usuario:
// jid -> { mensajes, nombreConfirmado, esperandoNombre, ultimoTema, ultimoNivel, esperandoDatosCita, temasInformados, ultimaRespuesta, ultimaActividad }
const historialPorUsuario = new Map();
const colaMensajes = new Map();
const mensajesProcesados = new Set();

let ultimoQRDataUrl = '';
let estadoConexion = 'esperando_config'; // 'esperando_config' | 'esperando_qr' | 'conectado'
let navegadorAbierto = false;
let puertoWeb = Number(process.env.PORT) || 3030;
let sockActivo = null;
let botIniciado = false;

function obtenerNombreReportePendiente() {
  try {
    if (fs.existsSync(RUTA_REPORTE_NOMBRE)) {
      return fs.readFileSync(RUTA_REPORTE_NOMBRE, 'utf8').trim();
    }
  } catch {}
  return '';
}

function guardarConfigReporteDesdeUI(valor) {
  const limpio = valor.trim();
  if (!limpio) return { ok: false };

  const soloDigitos = limpio.replace(/[\s+\-()]/g, '');
  if (/^\d{7,15}$/.test(soloDigitos)) {
    const jid = `${soloDigitos}@s.whatsapp.net`;
    guardarDestinoReportes(jid);
    if (fs.existsSync(RUTA_REPORTE_NOMBRE)) fs.unlinkSync(RUTA_REPORTE_NOMBRE);
    return { ok: true, tipo: 'numero', valor: limpio };
  }

  fs.writeFileSync(RUTA_REPORTE_NOMBRE, limpio, 'utf8');
  // Si ya hay contactos sincronizados, intenta resolverlo al instante
  resolverContactoReportePorNombre(limpio);
  return { ok: true, tipo: 'nombre', valor: limpio };
}

function resolverContactoReportePorNombre(nombreBuscado) {
  if (!nombreBuscado) return false;
  const objetivo = normalizarTexto(nombreBuscado);
  for (const [jid, nombreCompleto] of contactosCompletos.entries()) {
    if (normalizarTexto(nombreCompleto).includes(objetivo)) {
      guardarDestinoReportes(jid);
      console.log(`📌 Contacto de informes resuelto por nombre: "${nombreCompleto}" (${jid})`);
      return true;
    }
  }
  return false;
}

// ============================================================
// SERVIDOR WEB (LOCAL Y RENDER) PARA CONFIGURACIÓN Y QR
// ============================================================
function renderizarPaginaHTML() {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Asistente WhatsApp — Panel</title>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #0f172a; color: #f8fafc; padding: 20px; }
    .card { width: 100%; max-width: 440px; background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 28px; box-shadow: 0 20px 40px rgba(0,0,0,0.4); text-align: center; }
    .badge { display: inline-block; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; margin-bottom: 14px; background: #0f766e; color: #ccfbf1; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { font-size: 14px; color: #cbd5e1; line-height: 1.5; margin: 0 0 18px; }
    label { display: block; text-align: left; font-size: 13px; font-weight: 600; color: #e2e8f0; margin-bottom: 6px; }
    input { width: 100%; padding: 12px 14px; border-radius: 10px; border: 1px solid #475569; background: #0f172a; color: #fff; font-size: 15px; margin-bottom: 14px; outline: none; }
    input:focus { border-color: #10b981; }
    button { width: 100%; padding: 12px 16px; border: none; border-radius: 10px; background: #10b981; color: #022c22; font-size: 15px; font-weight: 700; cursor: pointer; transition: opacity .15s; }
    button:hover { opacity: 0.92; }
    .btn-sec { background: #334155; color: #f8fafc; margin-top: 10px; font-weight: 600; }
    .qr-box { background: #fff; padding: 14px; border-radius: 14px; display: inline-block; margin: 10px 0 14px; }
    .qr-box img { width: 260px; height: 260px; display: block; }
    .info-box { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 12px; font-size: 13px; color: #94a3b8; margin-bottom: 14px; text-align: left; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge" id="badge">Configuración inicial</div>
    <h1 id="titulo">Contacto para Informes</h1>
    <p id="subtitulo">Antes de vincular tu WhatsApp, indica el nombre o número del contacto que recibirá las reservas, citas y pagos.</p>

    <div id="vista-config">
      <label for="contactoInput">Nombre del contacto o número (ej. Dirección o 595981123456)</label>
      <input id="contactoInput" type="text" placeholder="Ej: Dirección Colegio o 595981123456" />
      <button onclick="guardarContacto()">Continuar al Código QR</button>
    </div>

    <div id="vista-qr" class="hidden">
      <div class="info-box" id="resumen-reporte"></div>
      <div class="qr-box" id="qr-container"><p style="color:#334155;margin:40px 20px;">Generando código QR...</p></div>
      <p style="font-size:13px;">Abre WhatsApp → Dispositivos vinculados → Vincular un dispositivo</p>
      <button class="btn-sec" onclick="editarContacto()">Cambiar contacto de informes</button>
    </div>

    <div id="vista-conectado" class="hidden">
      <div class="info-box" id="resumen-conectado"></div>
      <button class="btn-sec" onclick="editarContacto()">Cambiar contacto de informes</button>
      <button class="btn-sec" onclick="cambiarWhatsApp()">Vincular otro WhatsApp (Nuevo QR)</button>
    </div>
  </div>

  <script>
    let editando = false;
    function mostrar(id) {
      ['vista-config', 'vista-qr', 'vista-conectado'].forEach(v => {
        document.getElementById(v).classList.toggle('hidden', v !== id);
      });
    }
    async function guardarContacto() {
      const val = document.getElementById('contactoInput').value.trim();
      if (!val) return alert('Por favor escribe un nombre o número de contacto.');
      editando = false;
      await fetch('/api/configurar-reporte', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contacto: val })
      });
      actualizarEstado();
    }
    function editarContacto() {
      editando = true;
      document.getElementById('badge').textContent = 'Editar contacto';
      document.getElementById('titulo').textContent = 'Contacto para Informes';
      document.getElementById('subtitulo').textContent = 'Ingresa el nuevo nombre o número para recibir los informes.';
      mostrar('vista-config');
    }
    async function cambiarWhatsApp() {
      if (!confirm('¿Desvincular el WhatsApp actual y generar un nuevo QR?')) return;
      editando = false;
      await fetch('/api/nuevo-qr', { method: 'POST' });
      actualizarEstado();
    }
    async function actualizarEstado() {
      if (editando) return;
      try {
        const res = await fetch('/api/estado');
        const data = await res.json();
        if (data.contactoReporte) {
          document.getElementById('contactoInput').value = data.contactoReporte;
        }
        if (data.estado === 'esperando_config') {
          document.getElementById('badge').textContent = 'Paso 1 de 2';
          document.getElementById('titulo').textContent = 'Contacto para Informes';
          document.getElementById('subtitulo').textContent = 'Antes de vincular tu WhatsApp, indica el nombre o número del contacto que recibirá los informes.';
          mostrar('vista-config');
        } else if (data.estado === 'conectado') {
          document.getElementById('badge').textContent = 'En línea ✅';
          document.getElementById('titulo').textContent = '¡Asistente Conectado!';
          document.getElementById('subtitulo').textContent = 'El bot está respondiendo y enviando informes automáticamente.';
          document.getElementById('resumen-conectado').innerHTML = '📩 <b>Informes hacia:</b> ' + (data.contactoReporte || 'No definido');
          mostrar('vista-conectado');
        } else {
          document.getElementById('badge').textContent = 'Paso 2 de 2';
          document.getElementById('titulo').textContent = 'Escanea el Código QR';
          document.getElementById('subtitulo').textContent = 'Vincula tu WhatsApp para empezar a atender.';
          document.getElementById('resumen-reporte').innerHTML = '📩 <b>Informes hacia:</b> ' + (data.contactoReporte || 'Pendiente');
          document.getElementById('qr-container').innerHTML = data.qr
            ? '<img src="' + data.qr + '" alt="QR WhatsApp" />'
            : '<p style="color:#334155;margin:40px 20px;">Generando código QR...</p>';
          mostrar('vista-qr');
        }
      } catch {}
    }
    actualizarEstado();
    setInterval(actualizarEstado, 2500);
  </script>
</body>
</html>`;
}

const server = http.createServer((req, res) => {
  if (req.url === '/api/estado' && req.method === 'GET') {
    const contactoReporte = obtenerDestinoReportes() || obtenerNombreReportePendiente();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ estado: estadoConexion, qr: ultimoQRDataUrl, contactoReporte }));
    return;
  }

  if (req.url === '/api/configurar-reporte' && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      try {
        const { contacto } = JSON.parse(body || '{}');
        const resultado = guardarConfigReporteDesdeUI(contacto || '');
        if (resultado.ok && !botIniciado) {
          estadoConexion = 'esperando_qr';
          iniciarConexionWhatsApp();
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(resultado));
      } catch {
        res.writeHead(400);
        res.end('{"ok":false}');
      }
    });
    return;
  }

  if (req.url === '/api/nuevo-qr' && req.method === 'POST') {
    try {
      if (sockActivo) {
        sockActivo.end(undefined);
        sockActivo = null;
      }
      const authDir = path.join(__dirname, 'auth_info');
      if (fs.existsSync(authDir)) fs.rmSync(authDir, { recursive: true, force: true });
      fs.mkdirSync(authDir, { recursive: true });
      ultimoQRDataUrl = '';
      estadoConexion = 'esperando_qr';
      botIniciado = false;
      iniciarConexionWhatsApp();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"ok":true}');
    } catch {
      res.writeHead(500);
      res.end('{"ok":false}');
    }
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(renderizarPaginaHTML());
});

// ============================================================
// UTILIDADES DE CONTEXTO, HISTORIAL Y REGISTRO DE CITAS
// ============================================================
function cargarInformacionInstitucion() {
  try {
    if (fs.existsSync(RUTA_INFO)) {
      return fs.readFileSync(RUTA_INFO, 'utf8').trim();
    }
  } catch (err) {
    console.error('⚠️ No se pudo leer informacion.txt:', err.message);
  }
  return 'Institución Educativa en Paraguay (Nivel Inicial y EEB 1° al 6° grado).';
}

function cargarClientesConocidos() {
  try {
    if (fs.existsSync(RUTA_CLIENTES)) {
      return JSON.parse(fs.readFileSync(RUTA_CLIENTES, 'utf8'));
    }
  } catch (err) {
    console.error('⚠️ No se pudo leer clientes_conocidos.json:', err.message);
  }
  return {};
}

function guardarClienteConocido(jid, nombre) {
  if (!jid || !nombre) return;
  clientesConocidos[jid] = nombre;
  try {
    fs.writeFileSync(RUTA_CLIENTES, JSON.stringify(clientesConocidos, null, 2), 'utf8');
  } catch (err) {
    console.error('⚠️ No se pudo guardar clientes_conocidos.json:', err.message);
  }
}

function obtenerNombreConocido(jid) {
  return contactosGuardados.get(jid) || clientesConocidos[jid] || '';
}

function obtenerDatosContactoParaReporte(jid, nombreConfirmado = '', nombrePush = '') {
  const telefono = `+${jid.split('@')[0]}`;
  const agregadoComo = contactosCompletos.get(jid) || 'No agendado';
  const nombreChat = nombreConfirmado || nombrePush || 'Sin nombre';
  return `• *Agregado como:* ${agregadoComo}\n• *Nombre:* ${nombreChat}\n• *Teléfono:* ${telefono}`;
}

function registrarCitaEnArchivo(jid, nombre, mensajeCita) {
  try {
    const fecha = new Date().toLocaleString('es-PY');
    const telefono = jid.split('@')[0];
    const linea = `[${fecha}] Tel: ${telefono} | Nombre: ${nombre || 'Sin nombre'} | Datos: ${mensajeCita.replace(/\r?\n/g, ' ')}\n`;
    fs.appendFileSync(RUTA_CITAS, linea, 'utf8');
  } catch (err) {
    console.error('⚠️ No se pudo guardar la cita en citas.txt:', err.message);
  }
}

function obtenerDestinoReportes() {
  const configurado = config.reportes?.numero?.trim();
  if (configurado) {
    return configurado.includes('@') ? configurado : `${configurado.replace(/\D/g, '')}@s.whatsapp.net`;
  }
  try {
    if (fs.existsSync(RUTA_REPORTES)) {
      return fs.readFileSync(RUTA_REPORTES, 'utf8').trim();
    }
  } catch (err) {
    console.error('⚠️ No se pudo leer reportes_destino.txt:', err.message);
  }
  return '';
}

function guardarDestinoReportes(jid) {
  try {
    fs.writeFileSync(RUTA_REPORTES, jid, 'utf8');
  } catch (err) {
    console.error('⚠️ No se pudo guardar reportes_destino.txt:', err.message);
  }
}

async function enviarReporte(sock, titulo, detalles) {
  if (!sock || config.reportes?.activo === false) return;
  const destino = obtenerDestinoReportes();
  if (!destino) return;

  const hora = new Date().toLocaleString('es-PY');
  const mensaje = `${titulo}\n🕒 *Hora:* ${hora}\n${detalles}`;
  try {
    await sock.sendMessage(destino, { text: mensaje });
  } catch (err) {
    console.error('⚠️ No se pudo enviar el reporte:', err.message);
  }
}

function obtenerEstadoUsuario(jid) {
  const registro = historialPorUsuario.get(jid);
  const nombreConocido = obtenerNombreConocido(jid);
  if (!registro) {
    return {
      mensajes: [],
      nombreConfirmado: nombreConocido,
      esperandoNombre: false,
      ultimoTema: '',
      ultimoNivel: '',
      esperandoDatosCita: false,
      temasInformados: [],
      categoriaCliente: '',
      edadAlumno: '',
      modalidadElegida: '',
      diaVisita: '',
      turnoVisita: '',
      pasoVisita: '',
      esperandoRespuestaIngles: false,
      accionPendiente: '',
      ultimaRespuesta: '',
      ultimaActividad: Date.now()
    };
  }

  const minutosInactivo = (Date.now() - registro.ultimaActividad) / 60000;
  if (minutosInactivo > config.expiracionHistorialMin) {
    historialPorUsuario.delete(jid);
    return {
      mensajes: [],
      nombreConfirmado: nombreConocido,
      esperandoNombre: false,
      ultimoTema: '',
      ultimoNivel: '',
      esperandoDatosCita: false,
      temasInformados: [],
      categoriaCliente: '',
      edadAlumno: '',
      modalidadElegida: '',
      diaVisita: '',
      turnoVisita: '',
      pasoVisita: '',
      esperandoRespuestaIngles: false,
      accionPendiente: '',
      ultimaRespuesta: '',
      ultimaActividad: Date.now()
    };
  }
  if (!registro.nombreConfirmado && nombreConocido) {
    registro.nombreConfirmado = nombreConocido;
  }
  return registro;
}

function guardarEnHistorial(jid, textoUsuario, respuestaBot, extras = {}) {
  const estado = obtenerEstadoUsuario(jid);
  const nuevoHistorial = [
    ...estado.mensajes,
    { role: 'user', content: textoUsuario },
    { role: 'assistant', content: respuestaBot }
  ].slice(-config.maxHistorialMensajes);

  historialPorUsuario.set(jid, {
    mensajes: nuevoHistorial,
    nombreConfirmado: extras.nombreConfirmado ?? estado.nombreConfirmado,
    esperandoNombre: extras.esperandoNombre ?? estado.esperandoNombre,
    ultimoTema: extras.ultimoTema ?? estado.ultimoTema,
    ultimoNivel: extras.ultimoNivel ?? estado.ultimoNivel,
    esperandoDatosCita: extras.esperandoDatosCita ?? estado.esperandoDatosCita,
    temasInformados: extras.temasInformados ?? estado.temasInformados ?? [],
    categoriaCliente: extras.categoriaCliente ?? estado.categoriaCliente ?? '',
    edadAlumno: extras.edadAlumno ?? estado.edadAlumno ?? '',
    modalidadElegida: extras.modalidadElegida ?? estado.modalidadElegida ?? '',
    diaVisita: extras.diaVisita ?? estado.diaVisita ?? '',
    turnoVisita: extras.turnoVisita ?? estado.turnoVisita ?? '',
    pasoVisita: extras.pasoVisita ?? estado.pasoVisita ?? '',
    esperandoRespuestaIngles: extras.esperandoRespuestaIngles ?? false,
    accionPendiente: extras.accionPendiente ?? '',
    ultimaRespuesta: respuestaBot,
    ultimaActividad: Date.now()
  });
}

function construirDetalleCostosPorNivel(nivelActual) {
  if (nivelActual === 'inicial') {
    return `Matrícula: ${C.precios.matricula} | Cuota mensual: ${C.precios.inicialMensual} (referencia promocional: ${C.precios.inicialDiarioRef}/día, no adicional). Horario: ${C.horarios.dias}, ${C.horarios.inicial}.`;
  }
  if (nivelActual === 'eeb1' || nivelActual === 'eeb2' || nivelActual === 'eeb') {
    const h = nivelActual === 'eeb1' ? C.horarios.eeb1 : nivelActual === 'eeb2' ? C.horarios.eeb2 : `1°-2° ${C.horarios.eeb1} | 3°-6° ${C.horarios.eeb2}`;
    return `Matrícula: ${C.precios.matricula} | Tradicional: ${C.precios.eebTradicional}/mes | Nuevo Sistema (Inglés y Nuevas Tecnologías): ${C.precios.eebNuevoSistema}/mes. Horario: ${h}.`;
  }
  return `Matrícula: ${C.precios.matricula} | Nivel Inicial: ${C.precios.inicialMensual}/mes (ref. ${C.precios.inicialDiarioRef}/día) | EEB (1° a 6°): ${C.precios.eebTradicional}/mes (Tradicional) o ${C.precios.eebNuevoSistema}/mes (Nuevo Sistema).`;
}

function interpretarRespuestaCortaEnContexto(t, estado, { conNombre, nivelActual, edadAlumno, modalidadElegida, categoriaCliente, temasInformados }) {
  const tLimpio = (t || '').replace(/^[¿¡\s]+/, '').trim();
  const esPreguntaCortaCuanto = /^(y\s+)?(cuanto|cuanto\s+es|cuanto\s+sale|cuanto\s+cuesta|precio|precios|los\s+precios|costo|costos)[?!.,\s]*$/.test(tLimpio);
  const esPreguntaCortaDonde = /^(y\s+)?(donde|donde\s+es|donde\s+queda|ubicacion|ubi)[?!.,\s]*$/.test(tLimpio);
  const esPreguntaCortaCuando = /^(y\s+)?(cuando|cuando\s+es|cuando\s+empieza|cuando\s+inicia|fecha|fechas)[?!.,\s]*$/.test(tLimpio);
  const esPreguntaComoFunciona = /^(y\s+)?(como\s+funciona|como\s+seria|como\s+hacemos|me\s+explicas|como\s+es)[?!.,\s]*$/.test(tLimpio);

  if (esPreguntaCortaCuanto) {
    const detalleCostos = construirDetalleCostosPorNivel(nivelActual);
    return {
      texto: obtenerRespuestaBanco('contextoMostrarCostosYPagos', { conNombre, nivelTxt: descripcionNivel(nivelActual), detalleCostos }, estado.ultimaRespuesta),
      esperandoNombre: false,
      ultimoTema: 'costos',
      ultimoNivel: nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente: subirCategoria(categoriaCliente, 'interesado'),
      accionPendiente: 'ofrecer_visita',
      temasInformados: [...temasInformados]
    };
  }

  if (esPreguntaCortaDonde) {
    return {
      texto: obtenerRespuestaBanco('ubicacionDireccion', { conNombre }, estado.ultimaRespuesta),
      esperandoNombre: false,
      esperandoDatosCita: true,
      pasoVisita: 'pidiendo_dia',
      ultimoTema: 'ubicacion',
      ultimoNivel: nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente: subirCategoria(categoriaCliente, 'interesado'),
      accionPendiente: 'ofrecer_visita',
      temasInformados: [...temasInformados]
    };
  }

  if (esPreguntaCortaCuando) {
    if (estado.ultimoTema === 'cita' || estado.esperandoDatosCita) {
      return {
        texto: obtenerRespuestaBanco('queDiaPuedoIr', { conNombre }, estado.ultimaRespuesta),
        esperandoNombre: false,
        esperandoDatosCita: true,
        pasoVisita: 'pidiendo_dia',
        ultimoTema: 'cita',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'muy_interesado'),
        temasInformados: [...temasInformados]
      };
    }
    return {
      texto: obtenerRespuestaBanco('fechasAmbas', { conNombre }, estado.ultimaRespuesta),
      esperandoNombre: false,
      ultimoTema: 'fechas',
      ultimoNivel: nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente: subirCategoria(categoriaCliente, 'interesado'),
      accionPendiente: 'ofrecer_visita',
      temasInformados: [...temasInformados]
    };
  }

  if (esPreguntaComoFunciona) {
    if (['requisitos', 'inscripcion_virtual', 'inscripcion_virtual_confirmada', 'pagos'].includes(estado.ultimoTema)) {
      return {
        texto: obtenerRespuestaBanco('comoFuncionaInscripcion', { conNombre }, estado.ultimaRespuesta),
        esperandoNombre: false,
        ultimoTema: 'requisitos',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'muy_interesado'),
        accionPendiente: 'ofrecer_inscripcion',
        temasInformados: [...temasInformados]
      };
    }
    if (estado.ultimoTema === 'cita') {
      return {
        texto: obtenerRespuestaBanco('queDiaPuedoIr', { conNombre }, estado.ultimaRespuesta),
        esperandoNombre: false,
        esperandoDatosCita: true,
        pasoVisita: 'pidiendo_dia',
        ultimoTema: 'cita',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'muy_interesado'),
        temasInformados: [...temasInformados]
      };
    }
    const sitBenef = nivelActual === 'inicial' ? 'nuevoSistemaInicialBeneficios' : 'nuevoSistemaEEBBeneficios';
    const textoBeneficios = obtenerRespuestaBanco(sitBenef, { conNombre }, estado.ultimaRespuesta);
    return {
      texto: obtenerRespuestaBanco('contextoExplicarMetodologia', { conNombre, textoBeneficios }, estado.ultimaRespuesta),
      esperandoNombre: false,
      ultimoTema: 'nuevo_sistema',
      ultimoNivel: nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente: subirCategoria(categoriaCliente, 'interesado'),
      accionPendiente: 'ofrecer_costos_horarios',
      temasInformados: [...temasInformados]
    };
  }

  if (!esAfirmativa(t)) return null;

  // Interpretación según la acción que el asistente acaba de ofrecer (Casos A–E)
  switch (estado.accionPendiente) {
    case 'ofrecer_niveles':
      return {
        texto: obtenerRespuestaBanco('contextoMostrarNiveles', { conNombre }, estado.ultimaRespuesta),
        esperandoNombre: false,
        ultimoTema: 'niveles',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'interesado'),
        accionPendiente: 'aclarar_interes',
        temasInformados: [...temasInformados]
      };
    case 'ofrecer_costos_horarios':
    case 'ofrecer_costos': {
      const detalleCostos = construirDetalleCostosPorNivel(nivelActual);
      return {
        texto: obtenerRespuestaBanco('contextoMostrarCostosYPagos', { conNombre, nivelTxt: descripcionNivel(nivelActual), detalleCostos }, estado.ultimaRespuesta),
        esperandoNombre: false,
        ultimoTema: 'costos',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'interesado'),
        accionPendiente: 'ofrecer_visita',
        temasInformados: [...temasInformados]
      };
    }
    case 'ofrecer_alias':
      return {
        texto: obtenerRespuestaBanco('datosTransferenciaAlias', { conNombre }, estado.ultimaRespuesta),
        esperandoNombre: false,
        ultimoTema: 'pagos',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'muy_interesado'),
        temasInformados: [...temasInformados]
      };
    case 'ofrecer_inscripcion':
      return {
        texto: obtenerRespuestaBanco('contextoIniciarInscripcion', { conNombre }, estado.ultimaRespuesta),
        esperandoNombre: false,
        ultimoTema: 'inscripcion',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'muy_interesado'),
        temasInformados: [...temasInformados]
      };
    case 'explicar_metodologia': {
      const sitBenef = nivelActual === 'inicial' ? 'nuevoSistemaInicialBeneficios' : 'nuevoSistemaEEBBeneficios';
      const textoBeneficios = obtenerRespuestaBanco(sitBenef, { conNombre }, estado.ultimaRespuesta);
      return {
        texto: obtenerRespuestaBanco('contextoExplicarMetodologia', { conNombre, textoBeneficios }, estado.ultimaRespuesta),
        esperandoNombre: false,
        ultimoTema: 'nuevo_sistema',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'interesado'),
        accionPendiente: 'ofrecer_costos_horarios',
        temasInformados: [...temasInformados]
      };
    }
    case 'ofrecer_visita':
      return {
        texto: obtenerRespuestaBanco('contextoCoordinarVisita', { conNombre }, estado.ultimaRespuesta),
        esperandoNombre: false,
        esperandoDatosCita: true,
        pasoVisita: 'pidiendo_dia',
        ultimoTema: 'cita',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'muy_interesado'),
        temasInformados: [...temasInformados]
      };
    case 'aclarar_interes':
      return {
        texto: obtenerRespuestaBanco('aclararInteresAmbiguo', { conNombre }, estado.ultimaRespuesta),
        esperandoNombre: false,
        ultimoTema: 'aclaracion',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente,
        accionPendiente: 'aclarar_interes',
        temasInformados: [...temasInformados]
      };
    default:
      if (/^(me interesa|quiero saber mas)[!.,\s]*$/.test(tLimpio) && estado.mensajes.length > 0 && !nivelActual) {
        return {
          texto: obtenerRespuestaBanco('aclararInteresAmbiguo', { conNombre }, estado.ultimaRespuesta),
          esperandoNombre: false,
          ultimoTema: 'aclaracion',
          ultimoNivel: nivelActual,
          edadAlumno,
          modalidadElegida,
          categoriaCliente: subirCategoria(categoriaCliente, 'interesado'),
          accionPendiente: 'aclarar_interes',
          temasInformados: [...temasInformados]
        };
      }
      return null;
  }
}

function etiquetaCategoria(categoria) {
  const mapa = {
    interesado: 'Interesado (consulta general/costos/horarios)',
    muy_interesado: 'Muy interesado (requisitos/matrícula/inscripción)',
    visita_agendada: 'Visita agendada (pendiente de confirmación)',
    inscripcion_pendiente: 'Inscripción pendiente (pago/comprobante/preinscripción)'
  };
  return mapa[categoria] || 'Interesado';
}

function extraerEdadAlumno(t) {
  const m = t.match(/(?:tiene|de|para|con|edad)\s*(\d{1,2})\s*anos|\b(\d{1,2})\s*anos\b/);
  if (!m) return '';
  const edad = Number(m[1] || m[2]);
  if (edad >= 2 && edad <= 13) return String(edad);
  return '';
}

function extraerDiaVisita(t) {
  const m = t.match(/\b(lunes|martes|miercoles|jueves|viernes|sabado|hoy|manana|pasado\s+manana)\b/);
  return m ? m[1] : '';
}

function extraerTurnoVisita(textoSinSaludos) {
  if (/\b(de la\s+manana|por la\s+manana|a la\s+manana|turno\s+manana|temprano|\bmanana\b)\b/.test(textoSinSaludos)) return 'mañana';
  if (/\b(de la\s+tarde|por la\s+tarde|a la\s+tarde|turno\s+tarde|\btarde\b)\b/.test(textoSinSaludos)) return 'tarde';
  const mHora = textoSinSaludos.match(/\b(\d{1,2})\s*(?:hs|h|:00|:30)\b/);
  if (mHora) return `${mHora[0]}`;
  return '';
}

function subirCategoria(actual, nueva) {
  const orden = { '': 0, interesado: 1, muy_interesado: 2, visita_agendada: 3, inscripcion_pendiente: 4 };
  return (orden[nueva] || 0) >= (orden[actual] || 0) ? nueva : actual;
}

function saludoSegunHora() {
  const hora = new Date().getHours();
  if (hora >= 5 && hora < 12) return '¡Buenos días';
  if (hora >= 12 && hora < 19) return '¡Buenas tardes';
  return '¡Buenas noches';
}

function extraerNombreDeRespuesta(textoOriginal) {
  const limpio = textoOriginal
    .replace(/^(hola|buenas|buenos dias|buenas tardes|buenas noches)[,!\s]*/i, '')
    .replace(/^(soy|me llamo|mi nombre es|habla|con|te habla)\s+/i, '')
    .replace(/[.,!?]/g, '')
    .trim();

  if (!limpio || limpio.length > 40) return '';
  const palabras = limpio.split(/\s+/);
  const primerNombre = palabras[0];
  const noSonNombres = /^(el|la|los|las|un|una|lunes|martes|miercoles|miércoles|jueves|viernes|sabado|sábado|domingo|hoy|manana|mañana|tarde|noche|si|sí|no|ok|dale|bueno|claro|por|para|en|de|tiene)$/i;
  if (noSonNombres.test(normalizarTexto(primerNombre))) return '';
  return primerNombre.charAt(0).toUpperCase() + primerNombre.slice(1).toLowerCase();
}

// ============================================================
// MOTOR CONVERSACIONAL OBJETIVO Y DE CIERRE DE VENTAS
// ============================================================
function responderComoPersona(jid, textoOriginal, nombrePush = '') {
  const t = normalizarTexto(textoOriginal);
  const estado = obtenerEstadoUsuario(jid);
  const nombre = estado.nombreConfirmado;
  const conNombre = obtenerNombreOcasional(nombre, estado.mensajes, config.usarNombreOcasional !== false);
  const temasInformados = new Set(estado.temasInformados || []);

  if (config.responderSoloEmojis !== false && esSoloEmojis(textoOriginal)) {
    return {
      texto: obtenerRespuestaBanco('despedida', { conNombre }, estado.ultimaRespuesta),
      ultimoTema: 'despedida',
      ultimoNivel: estado.ultimoNivel,
      temasInformados: [...temasInformados]
    };
  }

  // Detección de nivel específico (con tolerancia a errores de tipeo como "prscolar")
  let { nivelActual, mencionoNivel: mencionoNivelEnEsteMensaje } = detectarNivel(t, estado.ultimoNivel);
  const edadDetectada = extraerEdadAlumno(t);
  const edadAlumno = edadDetectada || estado.edadAlumno || '';
  if (!mencionoNivelEnEsteMensaje && edadDetectada && !estado.ultimoNivel) {
    const nEdad = Number(edadDetectada);
    if (nEdad <= 5) nivelActual = 'inicial';
    else if (nEdad <= 12) nivelActual = 'eeb';
  }
  const modalidadElegida =
    /nuevo sistema/.test(t) ? 'Nuevo Sistema (Inglés y Nuevas Tecnologías)'
      : /tradicional/.test(t) ? 'Sistema Tradicional'
      : estado.modalidadElegida || '';
  const esInicial = nivelActual === 'inicial';
  const esEEB1 = nivelActual === 'eeb1';
  const esEEB2 = nivelActual === 'eeb2';
  const esEEB = esEEB1 || esEEB2 || nivelActual === 'eeb';
  let categoriaCliente = estado.categoriaCliente || '';

  // Detección de intenciones (amplia y tolerante a errores)
  const esSaludo = /^(hola+|holi|buenas|buen dia|buenos dias|buenas tardes|buenas noches|que tal|como estas|saludos)\b/.test(t);
  const esDespedidaOGracias = /^(gracias|muchas gracias|mil gracias|ok|okay|dale|genial|perfecto|listo|entendido|excelente|buenisimo|chau|hasta luego|nos vemos)\b/.test(t);
  const esPausaEspera = /^(espera|esperame|un momento|un segundo|aguanta|ya te digo|ya te confirmo|deja que vea|dejame ver)\b/.test(t);
  const esFrustracionRepeticion = /(ya te dije|te acabo de decir|ya dije|otra vez|ya me dijiste|lo mismo|no lees|ya te pase|no me entendes)/.test(t);
  const esObjecionODuda = /(caro|muy alto|no se|voy a pensar|despues te aviso|lo veo|consultar con|presupuesto|no me alcanza|mas adelante|me queda lejos)/.test(t);
  const esInteresPositivo = /(me interesa|quiero inscribir|quiero anotar|como hago para inscribir|quiero el lugar|quiero asegurar|me parece bien|perfecto quiero|si quiero|dale agendar|pasame el alias|quiero transferir|quiero visitar|me gustaria visitar|me gustaria conocer)/.test(t);

  const textoSinSaludos = t.replace(/\b(buenas?\s+tardes?|buenos?\s+dias?|buenas?\s+noches?)\b/g, '');
  const preguntaVacantes = /(hay lugar|tienen lugar|vacante|cupo|disponibilidad|queda lugar)/.test(t);
  const preguntaFechas =
    /(inscrip|fecha|cuando inicia|cuando empieza|empiezan las clases|inicio de clases|enero|marzo|matricular)/.test(t) ||
    contienePalabraAproximada(t, ['inscripcion', 'inscribir'], 1);
  const preguntaRequisitos =
    /(requisit|papel|document|cedula|nacimiento|formulario|que necesito|que piden|que hay que llevar)/.test(t) ||
    contienePalabraAproximada(t, ['requisitos', 'documentos'], 1);
  const preguntaSoloMatricula = /matric/.test(t) && !/(cuota|mensual|por dia|arancel)/.test(t);
  const preguntaCostos =
    /(matric|cuota|precio|costo|cuanto sale|cuanto cuesta|cuanto vale|cuanto es|mensual|por dia|arancel|monto|gs|guarani|plata)/.test(t) ||
    contienePalabraAproximada(t, ['matricula', 'mensualidad'], 1);
  const preguntaPago =
    /(transfer|alias|banco|financiera|familiar|cuenta|donde pago|como pago|pagar|efectivo|tarjeta)/.test(t) ||
    contienePalabraAproximada(t, ['transferencia'], 2);
  const preguntaHorarios =
    /(hora|horario|turno|a que hora|manana|tarde|entrada|salida)/.test(textoSinSaludos) ||
    contienePalabraAproximada(textoSinSaludos, ['horario', 'horarios'], 1);
  const preguntaCualEsNivel = /(cual es|que es|que incluye|donde entra|que niveles)/.test(t) && !preguntaCostos && !preguntaRequisitos && !preguntaPago;
  const preguntaEdadNivel = /(edad|anos tiene|cuantos anos|para \d+ anos)/.test(t);
  const preguntaNuevoSistema = /(ingles|tecnolog|nuevo sistema|sistema tradicional|diferencia|beneficio|beca)/.test(t);
  const preguntaUniforme =
    /(uniforme|remera|pantalon|ropa|medida|vestimenta)/.test(t) ||
    contienePalabraAproximada(t, ['uniforme', 'uniformes'], 1);
  const preguntaCita = /(cita|agendar|reservar|acercar|ir a inscribir|visitar|hablar con direccion|pasar a ver|conocer el colegio)/.test(t);
  const preguntaDesconocida =
    /(direccion|donde quedan|ubicacion|mapa|telefono|numero de telefono|foto|imagen|descuento|hermano|atienden|abren|sabado)/.test(t) ||
    contienePalabraAproximada(t, ['ubicacion', 'direccion'], 1);

  const reglaEspecifica = buscarReglaEspecifica(t, textoSinSaludos, nivelActual);

  const tieneConsulta =
    esFrustracionRepeticion ||
    esObjecionODuda ||
    esInteresPositivo ||
    esPausaEspera ||
    Boolean(reglaEspecifica) ||
    preguntaVacantes ||
    preguntaFechas ||
    preguntaRequisitos ||
    preguntaCostos ||
    preguntaPago ||
    preguntaHorarios ||
    preguntaCualEsNivel ||
    preguntaEdadNivel ||
    preguntaNuevoSistema ||
    preguntaUniforme ||
    preguntaCita ||
    preguntaDesconocida;

  // 0. Si la persona expresa molestia porque repetimos algo
  if (esFrustracionRepeticion) {
    const nivelTxt = descripcionNivel(nivelActual);
    const resp = nivelTxt
      ? obtenerRespuestaBanco('frustracionConNivel', { conNombre, nivelTxt }, estado.ultimaRespuesta)
      : obtenerRespuestaBanco('frustracionSinNivel', { conNombre }, estado.ultimaRespuesta);
    return {
      texto: resp,
      esperandoDatosCita: false,
      esperandoNombre: false,
      ultimoTema: 'disculpa_contexto',
      ultimoNivel: nivelActual,
      temasInformados: [...temasInformados]
    };
  }

  // 0b. Pausa o espera ("esperame", "un momento")
  if (esPausaEspera) {
    return {
      texto: obtenerRespuestaBanco('pausaEspera', { conNombre }, estado.ultimaRespuesta),
      ultimoTema: 'pausa',
      ultimoNivel: nivelActual,
      temasInformados: [...temasInformados]
    };
  }

  // 0c. Respuesta a "¿sería su primera experiencia aprendiendo inglés?"
  if (estado.esperandoRespuestaIngles && !tieneConsulta) {
    if (esAfirmativa(t)) {
      return {
        texto: obtenerRespuestaBanco('primeraExperienciaInglesSi', { conNombre }, estado.ultimaRespuesta),
        ultimoTema: 'ingles_primera_vez',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'interesado'),
        esperandoRespuestaIngles: false,
        accionPendiente: 'ofrecer_costos_horarios',
        temasInformados: [...temasInformados]
      };
    }
    if (esNegativa(t)) {
      return {
        texto: obtenerRespuestaBanco('primeraExperienciaInglesNo', { conNombre }, estado.ultimaRespuesta),
        ultimoTema: 'ingles_experiencia',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'interesado'),
        esperandoRespuestaIngles: false,
        accionPendiente: 'ofrecer_costos_horarios',
        temasInformados: [...temasInformados]
      };
    }
  }

  // 0c2. Interpretación contextual de respuestas cortas ("sí, me gustaría", "¿cuánto?", "¿dónde?", "¿cuándo?", "¿cómo funciona?", "me interesa")
  if (!estado.esperandoRespuestaIngles && estado.pasoVisita !== 'pidiendo_nombre' && estado.pasoVisita !== 'pidiendo_turno') {
    const respContexto = interpretarRespuestaCortaEnContexto(t, estado, {
      conNombre,
      nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente,
      temasInformados
    });
    if (respContexto && (
      !/^[¿¡\s]*(y\s+)?(cuanto|donde|cuando|como\s+funciona)/.test(t) ||
      !reglaEspecifica
    ) && !(estado.esperandoDatosCita && estado.accionPendiente === '' && esAfirmativa(t))) {
      return respContexto;
    }
  }

  // 0d. Si el cliente insiste en inscripción virtual tras haberle ofrecido visita
  if (estado.ultimoTema === 'inscripcion_virtual' && /(virtual|whatsapp|online|por aca|sin ir|a distancia)/.test(t)) {
    const nuevaCat = subirCategoria(categoriaCliente, 'muy_interesado');
    return {
      texto: obtenerRespuestaBanco('inscripcionVirtualInsiste', { conNombre }, estado.ultimaRespuesta),
      ultimoTema: 'inscripcion_virtual_confirmada',
      ultimoNivel: nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente: nuevaCat,
      esperandoDatosCita: false,
      pasoVisita: '',
      temasInformados: [...temasInformados],
      eventoReporte: {
        titulo: '💻 *SOLICITUD DE INSCRIPCIÓN VIRTUAL*',
        detalles: `${obtenerDatosContactoParaReporte(jid, nombre, nombrePush)}\n• *Categoría:* ${etiquetaCategoria(nuevaCat)}\n• *Mensaje:* ${textoOriginal}`
      }
    };
  }

  // 0e. Mensaje predeterminado enviado desde la web (NSL School)
  const esMensajeWeb = /(confirmar una inscripcion en nsl school|lei y acepto los requisitos)/.test(t);
  if (esMensajeWeb) {
    const matchGrado = textoOriginal.match(/Grado:\s*([^\n\r]+?)(?=\s+Turno\b|\s+Le[ií]\b|$)/i);
    const gradoWeb = (matchGrado?.[1]?.trim() || descripcionNivel(nivelActual) || 'el grado seleccionado').replace(/\s+/g, ' ');
    const pidioManana = /turno\s+manana/.test(t);
    const pidioTarde = /turno\s+tarde/.test(t);

    let avisoTurno = '';
    if ((esInicial || esEEB1) && pidioManana) {
      const horarioReal = esInicial ? '13:00 a 16:30 hs' : '13:00 a 17:00 hs';
      avisoTurno = ` Tené en cuenta que ${gradoWeb} funciona únicamente en el turno tarde (${horarioReal}).`;
    } else if (esEEB2 && pidioTarde) {
      avisoTurno = ` Tené en cuenta que ${gradoWeb} funciona únicamente en el turno mañana (07:00 a 11:00 hs).`;
    }

    const respWeb = nombre
      ? obtenerRespuestaBanco('confirmacionWebConNombre', { conNombre, gradoWeb, avisoTurno }, estado.ultimaRespuesta)
      : obtenerRespuestaBanco('confirmacionWebSinNombre', { gradoWeb, avisoTurno }, estado.ultimaRespuesta);

    const nuevaCat = subirCategoria(categoriaCliente, 'inscripcion_pendiente');
    return {
      texto: respWeb,
      esperandoDatosCita: true,
      esperandoNombre: !nombre,
      pasoVisita: 'pidiendo_dia',
      ultimoTema: 'preinscripcion_web',
      ultimoNivel: nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente: nuevaCat,
      temasInformados: [...temasInformados],
      eventoReporte: {
        titulo: '🌐 *PREINSCRIPCIÓN DESDE LA WEB*',
        detalles: `${obtenerDatosContactoParaReporte(jid, nombre, nombrePush)}\n• *Categoría:* ${etiquetaCategoria(nuevaCat)}\n• *Mensaje:* ${textoOriginal}`
      }
    };
  }

  // 0f. Si el padre menciona la edad del hijo (ej: "tiene 4 años") sin otra consulta específica
  if (
    edadDetectada &&
    !mencionoNivelEnEsteMensaje &&
    !preguntaCostos &&
    !preguntaHorarios &&
    !preguntaRequisitos &&
    !preguntaPago &&
    !preguntaCita &&
    !preguntaFechas &&
    !preguntaUniforme &&
    !preguntaDesconocida
  ) {
    const nEdad = Number(edadDetectada);
    const nuevaCat = subirCategoria(categoriaCliente, 'interesado');
    if (nEdad <= 5) {
      return {
        texto: obtenerRespuestaBanco('edadNivelInicialOrientacion', { conNombre, edad: edadDetectada }, estado.ultimaRespuesta),
        esperandoNombre: false,
        ultimoTema: 'edad_orientacion',
        ultimoNivel: 'inicial',
        edadAlumno: edadDetectada,
        modalidadElegida,
        categoriaCliente: nuevaCat,
        esperandoRespuestaIngles: true,
        temasInformados: [...temasInformados]
      };
    }
    return {
      texto: obtenerRespuestaBanco('edadEEBOrientacion', { conNombre, edad: edadDetectada }, estado.ultimaRespuesta),
      esperandoNombre: false,
      ultimoTema: 'edad_orientacion',
      ultimoNivel: 'eeb',
      edadAlumno: edadDetectada,
      modalidadElegida,
      categoriaCliente: nuevaCat,
      temasInformados: [...temasInformados]
    };
  }

  const contieneDiaOHora = /(lunes|martes|miercoles|jueves|viernes|sabado|domingo|hoy|manana|pasado|\d{1,2}\s*(hs|h|:00|:30|de la tarde|de la manana))/.test(t);
  const diaDetectado = extraerDiaVisita(t);
  const turnoDetectado = extraerTurnoVisita(textoSinSaludos);

  // 1. Flujo guiado de visita: si estamos pidiendo nombre tras haber elegido día y turno
  if (estado.pasoVisita === 'pidiendo_nombre' && !tieneConsulta && !esDespedidaOGracias && !mencionoNivelEnEsteMensaje) {
    const nombreExtraido = extraerNombreDeRespuesta(textoOriginal);
    if (nombreExtraido) {
      guardarClienteConocido(jid, nombreExtraido);
      const resumenDatos = [estado.diaVisita, estado.turnoVisita].filter(Boolean).join(' - ') || textoOriginal;
      if (!nivelActual && !edadAlumno) {
        return {
          texto: obtenerRespuestaBanco('pedirNivelVisita', { conNombre: `, ${nombreExtraido}` }, estado.ultimaRespuesta),
          nombreConfirmado: nombreExtraido,
          esperandoNombre: false,
          esperandoDatosCita: true,
          pasoVisita: 'pidiendo_nivel',
          ultimoTema: 'pidiendo_nivel_visita',
          ultimoNivel: nivelActual,
          edadAlumno,
          modalidadElegida,
          categoriaCliente: subirCategoria(categoriaCliente, 'muy_interesado'),
          temasInformados: [...temasInformados]
        };
      }
      registrarCitaEnArchivo(jid, nombreExtraido, `${resumenDatos} | ${descripcionNivel(nivelActual) || `${edadAlumno} años`}`);
      const nuevaCat = subirCategoria(categoriaCliente, 'visita_agendada');
      const nivelDetalle = descripcionNivel(nivelActual) ? `\n• *Nivel:* ${descripcionNivel(nivelActual)}` : '';
      const edadDetalle = edadAlumno ? `\n• *Edad alumno:* ${edadAlumno} años` : '';
      return {
        texto: obtenerRespuestaBanco('visitaRegistradaPendiente', { conNombre: `, ${nombreExtraido}` }, estado.ultimaRespuesta),
        nombreConfirmado: nombreExtraido,
        esperandoNombre: false,
        esperandoDatosCita: false,
        pasoVisita: '',
        ultimoTema: 'cita_recibida',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: nuevaCat,
        temasInformados: [...temasInformados],
        eventoReporte: {
          titulo: '📅 *SOLICITUD DE VISITA (PENDIENTE DE VALIDACIÓN)*',
          detalles: `${obtenerDatosContactoParaReporte(jid, nombreExtraido, nombrePush)}\n• *Categoría:* ${etiquetaCategoria(nuevaCat)}${nivelDetalle}${edadDetalle}\n• *Preferencia:* ${resumenDatos}\n• *Estado:* Validar disponibilidad y confirmar horario`
        }
      };
    }
  }

  // 1b. Si estábamos pidiendo nivel/grado tras ya tener día, turno y nombre
  if (estado.pasoVisita === 'pidiendo_nivel' && (mencionoNivelEnEsteMensaje || edadDetectada) && !preguntaCostos && !preguntaHorarios && !preguntaRequisitos && !preguntaPago) {
    const resumenDatos = [estado.diaVisita, estado.turnoVisita].filter(Boolean).join(' - ') || 'Por confirmar';
    const detalleNivel = descripcionNivel(nivelActual) || (edadAlumno ? `${edadAlumno} años` : textoOriginal);
    registrarCitaEnArchivo(jid, nombre || nombrePush || 'Cliente', `${resumenDatos} | ${detalleNivel}`);
    const nuevaCat = subirCategoria(categoriaCliente, 'visita_agendada');
    return {
      texto: obtenerRespuestaBanco('citaConfirmada', { conNombre }, estado.ultimaRespuesta),
      esperandoDatosCita: false,
      pasoVisita: '',
      ultimoTema: 'cita_recibida',
      ultimoNivel: nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente: nuevaCat,
      temasInformados: [...temasInformados],
      eventoReporte: {
        titulo: '📅 *SOLICITUD DE VISITA (PENDIENTE DE VALIDACIÓN)*',
        detalles: `${obtenerDatosContactoParaReporte(jid, nombre, nombrePush)}\n• *Categoría:* ${etiquetaCategoria(nuevaCat)}\n• *Nivel:* ${detalleNivel}\n• *Preferencia:* ${resumenDatos}\n• *Estado:* Validar disponibilidad y confirmar horario`
      }
    };
  }

  // 1c. Si estábamos esperando su nombre y responde con su nombre (sin otra consulta ni día/turno de visita)
  if (estado.esperandoNombre && !tieneConsulta && !esDespedidaOGracias && !mencionoNivelEnEsteMensaje && !(estado.pasoVisita === 'pidiendo_dia' && diaDetectado) && !(estado.pasoVisita === 'pidiendo_turno' && turnoDetectado)) {
    const nombreExtraido = extraerNombreDeRespuesta(textoOriginal);
    if (nombreExtraido && !(estado.esperandoDatosCita && contieneDiaOHora)) {
      guardarClienteConocido(jid, nombreExtraido);
      const resp = estado.ultimoTema && estado.ultimoTema !== 'saludo'
        ? obtenerRespuestaBanco('nombreConTemaPrevio', { nombreExtraido }, estado.ultimaRespuesta)
        : obtenerRespuestaBanco('pedirGradoTrasNombre', { nombreExtraido }, estado.ultimaRespuesta);
      return {
        texto: resp,
        nombreConfirmado: nombreExtraido,
        esperandoNombre: false,
        ultimoTema: estado.ultimoTema || 'nombre_confirmado',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente,
        temasInformados: [...temasInformados]
      };
    }
    if (nombreExtraido && estado.esperandoDatosCita && contieneDiaOHora) {
      guardarClienteConocido(jid, nombreExtraido);
      registrarCitaEnArchivo(jid, nombreExtraido, textoOriginal);
      const nuevaCat = subirCategoria(categoriaCliente, 'visita_agendada');
      const nivelDetalle = descripcionNivel(nivelActual) ? `\n• *Nivel:* ${descripcionNivel(nivelActual)}` : '';
      const edadDetalle = edadAlumno ? `\n• *Edad alumno:* ${edadAlumno} años` : '';
      const resp = obtenerRespuestaBanco('visitaRegistradaPendiente', { conNombre: `, ${nombreExtraido}` }, estado.ultimaRespuesta);
      return {
        texto: resp,
        nombreConfirmado: nombreExtraido,
        esperandoNombre: false,
        esperandoDatosCita: false,
        pasoVisita: '',
        ultimoTema: 'cita_recibida',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: nuevaCat,
        temasInformados: [...temasInformados],
        eventoReporte: {
          titulo: '📅 *SOLICITUD DE VISITA (PENDIENTE DE VALIDACIÓN)*',
          detalles: `${obtenerDatosContactoParaReporte(jid, nombreExtraido, nombrePush)}\n• *Categoría:* ${etiquetaCategoria(nuevaCat)}${nivelDetalle}${edadDetalle}\n• *Datos:* ${textoOriginal}\n• *Estado:* Validar disponibilidad y confirmar horario`
        }
      };
    }
  }

  // 2. Saludos (tanto al inicio como si vuelve a saludar más adelante)
  if (esSaludo && !tieneConsulta && !mencionoNivelEnEsteMensaje) {
    if (estado.mensajes.length === 0) {
      if (nombre) {
        return {
          texto: obtenerRespuestaBanco('saludoInicialConNombre', { saludoHora: saludoSegunHora(), nombre }, estado.ultimaRespuesta),
          esperandoNombre: false,
          ultimoTema: 'saludo',
          ultimoNivel: nivelActual,
          temasInformados: [...temasInformados]
        };
      }
      return {
        texto: obtenerRespuestaBanco('saludoInicialSinNombre', { saludoHora: saludoSegunHora() }, estado.ultimaRespuesta),
        esperandoNombre: true,
        ultimoTema: 'saludo',
        ultimoNivel: nivelActual,
        temasInformados: [...temasInformados]
      };
    }

    const sitSaludo = estado.esperandoDatosCita ? 'saludoPosteriorCita' : 'saludoPosteriorNormal';
    return {
      texto: obtenerRespuestaBanco(sitSaludo, { conNombre }, estado.ultimaRespuesta),
      esperandoNombre: false,
      ultimoTema: 'saludo',
      ultimoNivel: nivelActual,
      temasInformados: [...temasInformados]
    };
  }

  // 3. Si estábamos esperando confirmación o datos de la cita/visita (flujo guiado paso a paso)
  const esPregunta = /\?/.test(textoOriginal) || /^(pero|y |o |cual|que|como|cuando|donde|tienen|hay)\b/.test(t);
  const soloTurno = Boolean(turnoDetectado) && !diaDetectado && estado.pasoVisita === 'pidiendo_turno' && !esPregunta && !esObjecionODuda;

  if (soloTurno) {
    if (!nombre) {
      return {
        texto: obtenerRespuestaBanco('pedirNombreVisita', { conNombre }, estado.ultimaRespuesta),
        esperandoDatosCita: true,
        esperandoNombre: true,
        diaVisita: estado.diaVisita,
        turnoVisita: turnoDetectado,
        pasoVisita: 'pidiendo_nombre',
        ultimoTema: 'pidiendo_nombre_visita',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'muy_interesado'),
        temasInformados: [...temasInformados]
      };
    }
    if (!nivelActual && !edadAlumno) {
      return {
        texto: obtenerRespuestaBanco('pedirNivelVisita', { conNombre }, estado.ultimaRespuesta),
        esperandoDatosCita: true,
        diaVisita: estado.diaVisita,
        turnoVisita: turnoDetectado,
        pasoVisita: 'pidiendo_nivel',
        ultimoTema: 'pidiendo_nivel_visita',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'muy_interesado'),
        temasInformados: [...temasInformados]
      };
    }
    const resumenDatos = [estado.diaVisita, turnoDetectado].filter(Boolean).join(' - ');
    registrarCitaEnArchivo(jid, nombre, `${resumenDatos} | ${descripcionNivel(nivelActual) || `${edadAlumno} años`}`);
    const nuevaCat = subirCategoria(categoriaCliente, 'visita_agendada');
    const nivelDetalle = descripcionNivel(nivelActual) ? `\n• *Nivel:* ${descripcionNivel(nivelActual)}` : '';
    const edadDetalle = edadAlumno ? `\n• *Edad alumno:* ${edadAlumno} años` : '';
    return {
      texto: obtenerRespuestaBanco('citaConfirmada', { conNombre }, estado.ultimaRespuesta),
      esperandoDatosCita: false,
      diaVisita: estado.diaVisita,
      turnoVisita: turnoDetectado,
      pasoVisita: '',
      ultimoTema: 'cita_recibida',
      ultimoNivel: nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente: nuevaCat,
      temasInformados: [...temasInformados],
      eventoReporte: {
        titulo: '📅 *SOLICITUD DE VISITA (PENDIENTE DE VALIDACIÓN)*',
        detalles: `${obtenerDatosContactoParaReporte(jid, nombre, nombrePush)}\n• *Categoría:* ${etiquetaCategoria(nuevaCat)}${nivelDetalle}${edadDetalle}\n• *Preferencia:* ${resumenDatos}\n• *Estado:* Validar disponibilidad y confirmar horario`
      }
    };
  }

  if (estado.esperandoDatosCita && !tieneConsulta && !mencionoNivelEnEsteMensaje) {
    if (esAfirmativa(t)) {
      return {
        texto: obtenerRespuestaBanco('pedirDiaCita', { conNombre, faltaNivel: !nivelActual }, estado.ultimaRespuesta),
        esperandoDatosCita: true,
        pasoVisita: 'pidiendo_dia',
        ultimoTema: 'pidiendo_dia_cita',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'muy_interesado'),
        temasInformados: [...temasInformados]
      };
    }

    if (esNegativa(t)) {
      return {
        texto: obtenerRespuestaBanco('postergacion', { conNombre }, estado.ultimaRespuesta),
        esperandoDatosCita: false,
        pasoVisita: '',
        ultimoTema: 'cita_postergada',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente,
        temasInformados: [...temasInformados]
      };
    }
  }

  if (
    estado.esperandoDatosCita &&
    contieneDiaOHora &&
    !esPregunta &&
    !esObjecionODuda &&
    !esDespedidaOGracias &&
    !/(cuanto|precio|costo|horario|a que hora|disponible|uniforme|requisito|transfer|alias)/.test(t)
  ) {
    // Si solo dio el día (sin turno ni hora), pedimos mañana/tarde de forma natural
    if (diaDetectado && !turnoDetectado && diaDetectado !== 'manana') {
      return {
        texto: obtenerRespuestaBanco('pedirTurnoVisita', { conNombre, diaTxt: diaDetectado }, estado.ultimaRespuesta),
        esperandoDatosCita: true,
        diaVisita: diaDetectado,
        pasoVisita: 'pidiendo_turno',
        ultimoTema: 'pidiendo_turno_visita',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'muy_interesado'),
        temasInformados: [...temasInformados]
      };
    }
    if (diaDetectado === 'manana' && !/\b(de la\s+manana|por la\s+manana|a la\s+manana|tarde|\d{1,2}\s*(hs|h|:00|:30))\b/.test(textoSinSaludos)) {
      return {
        texto: obtenerRespuestaBanco('pedirTurnoVisita', { conNombre, diaTxt: 'día de mañana' }, estado.ultimaRespuesta),
        esperandoDatosCita: true,
        diaVisita: 'mañana',
        pasoVisita: 'pidiendo_turno',
        ultimoTema: 'pidiendo_turno_visita',
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: subirCategoria(categoriaCliente, 'muy_interesado'),
        temasInformados: [...temasInformados]
      };
    }
    registrarCitaEnArchivo(jid, nombre || nombrePush || 'Cliente', textoOriginal);
    const nuevaCat = subirCategoria(categoriaCliente, 'visita_agendada');
    const nivelDetalle = descripcionNivel(nivelActual) ? `\n• *Nivel:* ${descripcionNivel(nivelActual)}` : '';
    const edadDetalle = edadAlumno ? `\n• *Edad alumno:* ${edadAlumno} años` : '';
    const resp = obtenerRespuestaBanco('citaConfirmada', { conNombre }, estado.ultimaRespuesta);
    return {
      texto: resp,
      esperandoDatosCita: false,
      diaVisita: diaDetectado || estado.diaVisita,
      turnoVisita: turnoDetectado || estado.turnoVisita,
      pasoVisita: '',
      ultimoTema: 'cita_recibida',
      ultimoNivel: nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente: nuevaCat,
      temasInformados: [...temasInformados],
      eventoReporte: {
        titulo: '📅 *SOLICITUD DE VISITA (PENDIENTE DE VALIDACIÓN)*',
        detalles: `${obtenerDatosContactoParaReporte(jid, nombre, nombrePush)}\n• *Categoría:* ${etiquetaCategoria(nuevaCat)}${nivelDetalle}${edadDetalle}\n• *Datos:* ${textoOriginal}\n• *Estado:* Validar disponibilidad y confirmar horario`
      }
    };
  }

  // 3b. Aviso explícito de pago / transferencia realizada
  if (/(ya transferi|ya pague|acabo de transferir|ahi te paso el comprobante|te mando el comprobante|comprobante de pago|ya hice la transferencia)/.test(t)) {
    const nuevaCat = subirCategoria(categoriaCliente, 'inscripcion_pendiente');
    const resp = `¡Excelente${conNombre}, muchas gracias! Ya recibimos tu aviso de pago; enseguida administración verifica la transferencia y te confirma la inscripción.`;
    return {
      texto: resp,
      ultimoTema: 'pago_avisado',
      ultimoNivel: nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente: nuevaCat,
      temasInformados: [...temasInformados],
      eventoReporte: {
        titulo: '💰 *AVISO DE PAGO / TRANSFERENCIA*',
        detalles: `${obtenerDatosContactoParaReporte(jid, nombre, nombrePush)}\n• *Categoría:* ${etiquetaCategoria(nuevaCat)}\n• *Mensaje:* ${textoOriginal}\n• *Estado:* Verificar acreditación`
      }
    };
  }

  // 4. Objeción genérica de duda (las específicas como caro/lejos/pareja/pensarlo pasan a REGLAS_ESPECIFICAS)
  if (esObjecionODuda && !preguntaCostos && !reglaEspecifica) {
    const resp = obtenerRespuestaBanco('objecionPensarlo', { conNombre }, estado.ultimaRespuesta);
    return {
      texto: resp,
      esperandoDatosCita: true,
      pasoVisita: 'pidiendo_turno',
      ultimoTema: 'objecion',
      ultimoNivel: nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente: subirCategoria(categoriaCliente, 'interesado'),
      temasInformados: [...temasInformados]
    };
  }

  // 5. Interés directo -> invitar a visita guiada en NSL School
  if (esInteresPositivo && !preguntaCostos && !preguntaRequisitos && !preguntaCita && !preguntaPago && !reglaEspecifica) {
    const resp = nivelActual
      ? obtenerRespuestaBanco('citaConNivel', { conNombre, nivelTxt: descripcionNivel(nivelActual) }, estado.ultimaRespuesta)
      : obtenerRespuestaBanco('citaSinNivel', { conNombre, tieneNombre: Boolean(nombre) }, estado.ultimaRespuesta);
    return {
      texto: resp,
      esperandoDatosCita: true,
      pasoVisita: 'pidiendo_dia',
      ultimoTema: 'interes_cierre',
      ultimoNivel: nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente: subirCategoria(categoriaCliente, 'muy_interesado'),
      temasInformados: [...temasInformados]
    };
  }

  // 6. Despedida o agradecimiento
  if (esDespedidaOGracias && !tieneConsulta && !mencionoNivelEnEsteMensaje) {
    return {
      texto: obtenerRespuestaBanco('despedida', { conNombre }, estado.ultimaRespuesta),
      ultimoTema: 'despedida',
      ultimoNivel: nivelActual,
      temasInformados: [...temasInformados]
    };
  }

  // 6b. La persona SOLO indicó el nivel/grado (ej: "para prescolar", "1er grado") SIN pedir horarios ni precios
  if (mencionoNivelEnEsteMensaje && !tieneConsulta) {
    const claveResumen = `nivel_${nivelActual}`;
    const nivelTxt = descripcionNivel(nivelActual) || 'ese nivel';

    if (temasInformados.has(claveResumen)) {
      return {
        texto: obtenerRespuestaBanco('nivelYaAnotado', { conNombre, nivelTxt }, estado.ultimaRespuesta),
        esperandoNombre: false,
        esperandoDatosCita: false,
        ultimoTema: 'nivel_confirmado',
        ultimoNivel: nivelActual,
        temasInformados: [...temasInformados]
      };
    }

    temasInformados.add(claveResumen);
    let situacionNivel = 'nivelSoloConfirmacion';
    if (/pre\s*-?\s*jardin/.test(t)) situacionNivel = 'nivelPrejardinSolo';
    else if (/\bjardin\b/.test(t)) situacionNivel = 'nivelJardinSolo';
    else if (/(pre\s*-?\s*e?scolar|prscolar|prescolr|precolar)/.test(t)) situacionNivel = 'nivelPreescolarSolo';
    else if (/(1er|1°|1ro|primer)/.test(t)) situacionNivel = 'nivelPrimerGradoSolo';
    else if (/(2do|2°|segundo)/.test(t)) situacionNivel = 'nivelSegundoGradoSolo';
    else if (/(3er|3°|3ro|tercer)/.test(t)) situacionNivel = 'nivelTercerGradoSolo';
    else if (/(4to|4°|cuarto)/.test(t)) situacionNivel = 'nivelCuartoGradoSolo';
    else if (/(5to|5°|quinto)/.test(t)) situacionNivel = 'nivelQuintoGradoSolo';
    else if (/(6to|6°|sexto)/.test(t)) situacionNivel = 'nivelSextoGradoSolo';

    return {
      texto: obtenerRespuestaBanco(situacionNivel, { conNombre, nivelTxt }, estado.ultimaRespuesta),
      esperandoNombre: false,
      esperandoDatosCita: false,
      ultimoTema: 'nivel_confirmado',
      ultimoNivel: nivelActual,
      temasInformados: [...temasInformados]
    };
  }

  // 6c. Regla específica puntual (reglas dedicadas en REGLAS_ESPECIFICAS)
  if (reglaEspecifica) {
    const cuerpo = obtenerRespuestaBanco(
      reglaEspecifica.situacion,
      {
        conNombre,
        nivelTxt: descripcionNivel(nivelActual),
        nivelActual,
        tieneNombre: Boolean(nombre)
      },
      estado.ultimaRespuesta
    );

    if (cuerpo) {
      let eventoReporte = null;
      let nuevaCat = categoriaCliente;
      if (['costos', 'horarios', 'nuevo_sistema', 'fechas', 'info_institucion', 'ubicacion', 'objecion'].includes(reglaEspecifica.tema)) {
        nuevaCat = subirCategoria(nuevaCat, 'interesado');
      } else if (['requisitos', 'pagos', 'cita', 'inscripcion_virtual'].includes(reglaEspecifica.tema)) {
        nuevaCat = subirCategoria(nuevaCat, 'muy_interesado');
      }

      if (reglaEspecifica.reportarPago) {
        eventoReporte = {
          titulo: '🏦 *PIDIÓ DATOS PARA TRANSFERIR (ALIAS)*',
          detalles: `${obtenerDatosContactoParaReporte(jid, nombre, nombrePush)}\n• *Categoría:* ${etiquetaCategoria(nuevaCat)}\n• *Consulta:* ${textoOriginal}`
        };
      } else if (reglaEspecifica.reportarHumano) {
        eventoReporte = {
          titulo: '🙋 *SOLICITUD DE ATENCIÓN CON UN ASESOR HUMANO*',
          detalles: `${obtenerDatosContactoParaReporte(jid, nombre, nombrePush)}\n• *Categoría:* ${etiquetaCategoria(nuevaCat)}\n• *Mensaje:* ${textoOriginal}`
        };
      }

      const cierre = reglaEspecifica.cierre
        ? `\n\n${obtenerRespuestaBanco('cierrePreguntaCita', { conNombre }, estado.ultimaRespuesta)}`
        : '';

      const accionPendiente =
        reglaEspecifica.id === 'ubicacion' || reglaEspecifica.esperandoCita || reglaEspecifica.cierre ? 'ofrecer_visita'
          : reglaEspecifica.id === 'info_institucion' ? 'aclarar_interes'
          : reglaEspecifica.tema === 'nuevo_sistema' ? 'ofrecer_costos_horarios'
          : '';

      return {
        texto: `${cuerpo}${cierre}`,
        esperandoNombre: false,
        esperandoDatosCita: Boolean(reglaEspecifica.esperandoCita || reglaEspecifica.cierre),
        pasoVisita: reglaEspecifica.esperandoCita ? 'pidiendo_dia' : '',
        ultimoTema: reglaEspecifica.tema,
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente: nuevaCat,
        accionPendiente,
        temasInformados: [...temasInformados],
        eventoReporte
      };
    }
  }

  // 7. Respuestas objetivas: SOLO lo que la persona preguntó + cierre directo
  const partes = [];
  let esperandoCita = false;
  let tema = estado.ultimoTema;
  let incluyeCierre = false;

  if (preguntaVacantes) {
    tema = 'vacantes';
    categoriaCliente = subirCategoria(categoriaCliente, 'muy_interesado');
    const nivelTxt = descripcionNivel(nivelActual);
    partes.push(
      nivelTxt
        ? `Ofrecemos ${nivelTxt}${conNombre} según oferta y disponibilidad de cada grado habilitado. Las inscripciones estarán disponibles desde el ${C.fechas.inicioInscripciones} y las clases comienzan el ${C.fechas.inicioClases}.`
        : `Ofrecemos Nivel Inicial (Prejardín, Jardín y Preescolar) y EEB (1° a 6° grado)${conNombre}, según disponibilidad de cada grado. Las inscripciones arrancan el ${C.fechas.inicioInscripciones} y las clases el ${C.fechas.inicioClases}.`
    );
  }

  if (preguntaFechas && !preguntaVacantes) {
    tema = 'fechas';
    categoriaCliente = subirCategoria(categoriaCliente, 'interesado');
    partes.push(
      `¡Las clases comienzan el ${C.fechas.inicioClases}${conNombre}! Las inscripciones estarán disponibles desde el ${C.fechas.inicioInscripciones}. Te recomendamos acercarte a conocer ${C.nombre} con anticipación.`
    );
  }

  if (preguntaCostos) {
    tema = 'costos';
    categoriaCliente = subirCategoria(categoriaCliente, 'interesado');
    if (preguntaSoloMatricula) {
      partes.push(`La matrícula es de *${C.precios.matricula}* para todos los niveles.`);
    } else if (esInicial) {
      partes.push(
        `Para *Nivel Inicial* (Prejardín, Jardín y Preescolar):\n• *Matrícula:* ${C.precios.matricula}\n• *Cuota mensual:* ${C.precios.inicialMensual}\n• *Referencia promocional por día:* ${C.precios.inicialDiarioRef} (no es un cargo adicional; administración confirma sus condiciones).`
      );
    } else if (esEEB) {
      partes.push(
        `Para *EEB (1° a 6° grado, según disponibilidad)*, la matrícula es de *${C.precios.matricula}* y tenemos dos propuestas:\n• *Sistema Tradicional:* ${C.precios.eebTradicional}/mes\n• *Nuevo Sistema (Inglés + Nuevas Tecnologías):* ${C.precios.eebNuevoSistema}/mes.`
      );
    } else {
      partes.push(
        `La matrícula es de *${C.precios.matricula}* para todos los niveles. Cuotas oficiales:\n• *Nivel Inicial:* ${C.precios.inicialMensual}/mes (referencia promocional ${C.precios.inicialDiarioRef}/día)\n• *EEB (1° a 6°):* ${C.precios.eebTradicional}/mes (Tradicional) o ${C.precios.eebNuevoSistema}/mes (Nuevo Sistema con Inglés y Nuevas Tecnologías).`
      );
    }
    if (!preguntaCita && !preguntaPago && !preguntaHorarios && !preguntaRequisitos) {
      partes.push(`¿Te gustaría conocer personalmente ${C.nombre} y ver cómo funciona el programa?`);
      esperandoCita = true;
      incluyeCierre = true;
    }
  }

  if (preguntaRequisitos) {
    tema = 'requisitos';
    categoriaCliente = subirCategoria(categoriaCliente, 'muy_interesado');
    partes.push(
      `Para inscribir necesitás:\n• Fotocopia de cédula y partida de nacimiento del alumno/a\n• Fotocopia de cédula de los tutores\n• Firma del formulario y matrícula (*${C.precios.matricula}*).`
    );
  }

  if (preguntaPago) {
    tema = 'pagos';
    categoriaCliente = subirCategoria(categoriaCliente, 'muy_interesado');
    partes.push(
      `Datos oficiales para transferir (Titular: *${C.pagos.titular}*):\n• *${C.pagos.tuFinanciera.banco} (Alias ${C.pagos.tuFinanciera.tipoAlias}):* ${C.pagos.tuFinanciera.alias}\n• *${C.pagos.bancoFamiliar.banco} (Alias ${C.pagos.bancoFamiliar.tipoAlias}):* ${C.pagos.bancoFamiliar.alias}\n\nSi realizás una transferencia, podés enviarnos el comprobante por acá para que administración verifique el pago.`
    );
    incluyeCierre = true;
  }

  if (preguntaHorarios || preguntaCualEsNivel) {
    tema = 'horarios';
    temasInformados.add(`horarios_${nivelActual}`);
    if (esInicial) {
      if (/\bmanana\b/.test(textoSinSaludos)) {
        partes.push(
          `Nivel Inicial (Prejardín, Jardín y Preescolar) funciona únicamente en el turno tarde, de lunes a viernes de *13:00 a 16:30 hs* (no tenemos turno mañana para ese nivel).`
        );
      } else {
        partes.push(
          `El horario de *Nivel Inicial* (Prejardín, Jardín y Preescolar) es de lunes a viernes de *13:00 a 16:30 hs* (turno tarde).`
        );
      }
    } else if (esEEB1) {
      partes.push(`El horario de *1° y 2° grado* es turno tarde, de lunes a viernes de *13:00 a 17:00 hs*.`);
    } else if (esEEB2) {
      partes.push(`El horario de *3° a 6° grado* es turno mañana, de lunes a viernes de *07:00 a 11:00 hs*.`);
    } else {
      partes.push(
        `Horarios (lunes a viernes):\n• *Nivel Inicial (Prejardín, Jardín y Preescolar):* 13:00 a 16:30 hs\n• *EEB 1° y 2°:* 13:00 a 17:00 hs\n• *EEB 3° a 6°:* 07:00 a 11:00 hs.`
      );
    }
  }

  if (preguntaEdadNivel) {
    tema = 'edad_nivel';
    partes.push(
      `Manejamos Nivel Inicial (Prejardín, Jardín y Preescolar) y Educación Escolar Básica (1° a 6° grado). Si tenés dudas sobre qué grado exacto le corresponde por edad, Dirección te lo confirma enseguida por acá.`
    );
  }

  if (preguntaNuevoSistema) {
    tema = 'nuevo_sistema';
    categoriaCliente = subirCategoria(categoriaCliente, 'interesado');
    partes.push(
      `El *Nuevo Sistema* incorpora *inglés como idioma universal* y *nuevas tecnologías*, buscando preparar mejor a los alumnos para futuras oportunidades académicas, laborales e incluso becas internacionales (según los requisitos de cada programa).`
    );
  }

  if (preguntaUniforme) {
    tema = 'uniformes';
    if (esInicial) {
      partes.push(
        `En *Nivel Inicial*, la primera semana van con remera blanca y pantalón gris/negro (o ropa particular) y ahí se levanta el pedido en Dirección.`
      );
    } else if (esEEB) {
      partes.push(
        `En *EEB (1° a 6°)*, el pedido del uniforme se levanta en Dirección durante la primera semana para tomar las medidas.`
      );
    } else {
      partes.push(
        `Uniformes: en *Inicial* la primera semana van con remera blanca y pantalón gris/negro (o ropa particular); en *EEB* se toman medidas y pedido en Dirección la primera semana.`
      );
    }
  }

  if (preguntaCita) {
    tema = 'cita';
    categoriaCliente = subirCategoria(categoriaCliente, 'muy_interesado');
    esperandoCita = true;
    incluyeCierre = true;
    partes.push(
      nivelActual
        ? obtenerRespuestaBanco('citaConNivel', { conNombre, nivelTxt: descripcionNivel(nivelActual) }, estado.ultimaRespuesta)
        : obtenerRespuestaBanco('citaSinNivel', { conNombre, tieneNombre: Boolean(nombre) }, estado.ultimaRespuesta)
    );
  }

  if (preguntaDesconocida && partes.length === 0) {
    return {
      texto: `Enseguida Dirección te confirma ese dato exacto por acá${conNombre}. ¿Querés que mientras tanto te ayude con alguna otra consulta?`,
      ultimoTema: 'derivado_direccion',
      ultimoNivel: nivelActual,
      temasInformados: [...temasInformados]
    };
  }

  if (partes.length > 0) {
    let eventoReporte = null;
    if (preguntaPago) {
      eventoReporte = {
        titulo: '🏦 *PIDIÓ DATOS PARA TRANSFERIR (ALIAS)*',
        detalles: `${obtenerDatosContactoParaReporte(jid, nombre, nombrePush)}\n• *Categoría:* ${etiquetaCategoria(categoriaCliente)}\n• *Consulta:* ${textoOriginal}`
      };
    } else if (esInteresPositivo) {
      categoriaCliente = subirCategoria(categoriaCliente, 'muy_interesado');
      eventoReporte = {
        titulo: '🔥 *INTERESADO LISTO PARA INSCRIBIR*',
        detalles: `${obtenerDatosContactoParaReporte(jid, nombre, nombrePush)}\n• *Categoría:* ${etiquetaCategoria(categoriaCliente)}\n• *Mensaje:* ${textoOriginal}`
      };
    }

    if (!nombre && !incluyeCierre) {
      partes.push(`¿Con quién tengo el gusto así te atiendo mejor?`);
      return {
        texto: partes.join('\n\n'),
        esperandoNombre: true,
        ultimoTema: tema,
        ultimoNivel: nivelActual,
        edadAlumno,
        modalidadElegida,
        categoriaCliente,
        temasInformados: [...temasInformados],
        eventoReporte
      };
    }
    if (!incluyeCierre) {
      partes.push(
        elegirVariante([
          `¡Me encantaría que puedan conocernos personalmente! ¿Te gustaría que coordinemos una visita a NSL School${conNombre}?`,
          `¿Preferís venir a conocer NSL School por la mañana o por la tarde${conNombre}?`
        ], estado.ultimaRespuesta)
      );
      esperandoCita = true;
    }
    return {
      texto: partes.join('\n\n'),
      esperandoNombre: false,
      esperandoDatosCita: esperandoCita,
      pasoVisita: esperandoCita ? 'pidiendo_dia' : '',
      ultimoTema: tema,
      ultimoNivel: nivelActual,
      edadAlumno,
      modalidadElegida,
      categoriaCliente,
      accionPendiente: esperandoCita ? 'ofrecer_visita' : '',
      temasInformados: [...temasInformados],
      eventoReporte
    };
  }

  return null;
}

// ============================================================
// MOTORES DE IA PARA CONSULTAS GENERALES O MODO GEMINI
// ============================================================
function resolverMotorIA() {
  const tieneGemini = Boolean(config.gemini?.apiKey?.trim());
  if (config.modo === 'gemini') return 'gemini';
  if (config.modo === 'ollama') return 'ollama';
  return tieneGemini ? 'gemini' : 'ollama';
}

async function preguntarGemini(systemPrompt, historial, textoUsuario) {
  const apiKey = config.gemini.apiKey.trim();
  if (!apiKey) throw new Error('Falta configurar gemini.apiKey');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  const contents = [
    ...historial.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    })),
    { role: 'user', parts: [{ text: textoUsuario }] }
  ];

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.gemini.modelo}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: config.gemini.temperatura ?? 0.65,
          maxOutputTokens: config.gemini.maxTokens ?? 450
        }
      })
    });

    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    const texto = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
    if (!texto) throw new Error('Gemini devolvió respuesta vacía');
    return texto;
  } finally {
    clearTimeout(timeout);
  }
}

async function preguntarOllama(historial, textoUsuario, nombre, contexto = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  const infoContexto = [
    nombre ? `Nombre del padre/madre: ${nombre}.` : '',
    contexto.edadAlumno ? `Edad del alumno: ${contexto.edadAlumno} años.` : '',
    contexto.ultimoNivel ? `Nivel de interés: ${descripcionNivel(contexto.ultimoNivel)}.` : ''
  ].filter(Boolean).join(' ');

  const systemPrompt = `Eres asesor comercial de ${C.nombre} (${C.institucionOficial}, ${C.ciudad}).
Antes de responder, analiza internamente qué preguntó antes el asistente, qué significa el mensaje actual en ese contexto y cuál es el siguiente paso lógico (NO muestres ese análisis).
Responde en español muy breve (2 a 4 líneas), cálido y natural, sin emojis ni emoticones. Haz COMO MÁXIMO una sola pregunta por mensaje.
Datos oficiales (NO inventes otros):
${construirResumenOficialParaIA()}
- Nunca garantices trabajo, sueldo, beca ni vacantes confirmadas; invita a visitar ${C.nombre} y si falta un dato, deriva a Dirección.
${infoContexto}`.trim();

  try {
    const res = await fetch(config.ollama.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: config.ollama.modelo,
        stream: false,
        keep_alive: '60m',
        options: {
          temperature: config.ollama.temperatura ?? 0.25,
          num_ctx: config.ollama.numCtx ?? 1536,
          num_predict: config.ollama.maxTokens ?? 160
        },
        messages: [
          { role: 'system', content: systemPrompt },
          ...historial.slice(-4),
          { role: 'user', content: textoUsuario }
        ]
      })
    });

    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
    const data = await res.json();
    const texto = data?.message?.content?.trim();
    if (!texto) throw new Error('Ollama devolvió respuesta vacía');
    return texto;
  } finally {
    clearTimeout(timeout);
  }
}

export async function generarRespuestaIA(jid, textoUsuario, sock = null, nombrePush = '') {
  const estado = obtenerEstadoUsuario(jid);
  const motor = resolverMotorIA();

  if (motor === 'gemini' && config.gemini?.apiKey?.trim()) {
    try {
      const infoOficial = cargarInformacionInstitucion();
      const systemPrompt = `${config.instruccionesPersonalidad}\n\n--- INFORMACIÓN OFICIAL ---\n${infoOficial}`;
      const respuesta = await preguntarGemini(systemPrompt, estado.mensajes, textoUsuario);
      guardarEnHistorial(jid, textoUsuario, respuesta);
      return respuesta;
    } catch (err) {
      console.error('❌ Error en Gemini, usando motor conversacional local:', err.message);
    }
  }

  const respuestaLocal = responderComoPersona(jid, textoUsuario, nombrePush);
  if (respuestaLocal) {
    guardarEnHistorial(jid, textoUsuario, respuestaLocal.texto, {
      nombreConfirmado: respuestaLocal.nombreConfirmado,
      esperandoNombre: respuestaLocal.esperandoNombre,
      ultimoTema: respuestaLocal.ultimoTema,
      ultimoNivel: respuestaLocal.ultimoNivel,
      esperandoDatosCita: respuestaLocal.esperandoDatosCita,
      temasInformados: respuestaLocal.temasInformados,
      categoriaCliente: respuestaLocal.categoriaCliente,
      edadAlumno: respuestaLocal.edadAlumno,
      modalidadElegida: respuestaLocal.modalidadElegida,
      diaVisita: respuestaLocal.diaVisita,
      turnoVisita: respuestaLocal.turnoVisita,
      pasoVisita: respuestaLocal.pasoVisita,
      esperandoRespuestaIngles: respuestaLocal.esperandoRespuestaIngles,
      accionPendiente: respuestaLocal.accionPendiente
    });
    if (respuestaLocal.eventoReporte) {
      await enviarReporte(sock, respuestaLocal.eventoReporte.titulo, respuestaLocal.eventoReporte.detalles);
    }
    return respuestaLocal.texto;
  }

  try {
    const respuestaOllama = await preguntarOllama(estado.mensajes, textoUsuario, estado.nombreConfirmado, {
      edadAlumno: estado.edadAlumno,
      ultimoNivel: estado.ultimoNivel
    });
    guardarEnHistorial(jid, textoUsuario, respuestaOllama);
    return respuestaOllama;
  } catch (err) {
    console.log('ℹ️ Ollama demoró o no estuvo disponible, respondiendo con cortesía:', err.message);
    const conNombre = estado.nombreConfirmado ? `, ${estado.nombreConfirmado}` : '';
    let respaldoAmable;
    if (estado.esperandoDatosCita) {
      respaldoAmable = `Disculpame${conNombre}, no te terminé de entender 😅. ¿Qué día y horario te queda bien para acercarte a Dirección?`;
    } else if (estado.esperandoNombre) {
      respaldoAmable = `Disculpame${conNombre}, ¿me recordás tu nombre así te atiendo mejor? 😊`;
    } else if (estado.ultimoNivel) {
      respaldoAmable = `Disculpame${conNombre}, no llegué a captar bien esa consulta 😅. ¿Querés saber sobre costos, requisitos o coordinar una cita con Dirección? (Si es algo puntual, enseguida Dirección te responde por acá).`;
    } else {
      respaldoAmable = `Enseguida Dirección te confirma ese punto por acá${conNombre}. ¿Para qué grado o nivel estabas buscando lugar?`;
    }
    guardarEnHistorial(jid, textoUsuario, respaldoAmable);
    return respaldoAmable;
  }
}

// ============================================================
// CLASIFICACIÓN Y AGRUPACIÓN DE MENSAJES DE WHATSAPP
// ============================================================
function analizarMensaje(msg) {
  const m = msg.message;
  if (!m) return { tipo: 'ignorar' };

  const texto = (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.documentMessage?.caption ||
    ''
  ).trim();

  if (texto) return { tipo: 'texto', texto };
  if (m.audioMessage) return { tipo: 'audio' };
  if (m.imageMessage || m.documentMessage || m.videoMessage) return { tipo: 'media_sin_texto' };

  return { tipo: 'ignorar' };
}

function encolarMensaje(sock, jid, nombreContacto, analisis) {
  let entrada = colaMensajes.get(jid);
  if (!entrada) {
    entrada = {
      textos: [],
      tieneAudio: false,
      tieneMediaSinTexto: false,
      nombreContacto,
      timer: null,
      procesando: false
    };
    colaMensajes.set(jid, entrada);
  }

  if (nombreContacto) entrada.nombreContacto = nombreContacto;
  if (analisis.tipo === 'texto') entrada.textos.push(analisis.texto);
  if (analisis.tipo === 'audio') entrada.tieneAudio = true;
  if (analisis.tipo === 'media_sin_texto') entrada.tieneMediaSinTexto = true;

  if (entrada.timer) clearTimeout(entrada.timer);

  sock.sendPresenceUpdate('composing', jid).catch(() => {});

  entrada.timer = setTimeout(() => {
    procesarColaUsuario(sock, jid);
  }, config.tiempoEsperaMensajesMs ?? 2800);
}

async function procesarColaUsuario(sock, jid) {
  const entrada = colaMensajes.get(jid);
  if (!entrada || entrada.procesando) return;

  entrada.procesando = true;
  entrada.timer = null;

  const textos = [...entrada.textos];
  const tieneAudio = entrada.tieneAudio;
  const tieneMediaSinTexto = entrada.tieneMediaSinTexto;
  const nombreContacto = entrada.nombreContacto;

  entrada.textos = [];
  entrada.tieneAudio = false;
  entrada.tieneMediaSinTexto = false;

  try {
    await sock.sendPresenceUpdate('composing', jid);

    let respuesta = '';
    if (textos.length > 0) {
      const textoCombinado = textos.join('\n');
      respuesta = await generarRespuestaIA(jid, textoCombinado, sock, nombreContacto);
    } else if (tieneAudio) {
      respuesta = config.mensajeAudioNoSoportado;
    } else if (tieneMediaSinTexto) {
      respuesta = config.mensajeMediaSinTexto;
      const estado = obtenerEstadoUsuario(jid);
      await enviarReporte(
        sock,
        '📎 *IMAGEN / DOCUMENTO RECIBIDO (POSIBLE COMPROBANTE)*',
        `${obtenerDatosContactoParaReporte(jid, estado.nombreConfirmado, nombreContacto)}\n• *Estado:* Revisar en el chat`
      );
    }

    if (respuesta) {
      const minTipeo = config.tiempoTipeoMinMs ?? 1100;
      const maxTipeo = config.tiempoTipeoMaxMs ?? 3200;
      const msPorChar = config.msPorCaracterTipeo ?? 14;
      const esperaTipeo = Math.min(maxTipeo, Math.max(minTipeo, respuesta.length * msPorChar));
      await new Promise((r) => setTimeout(r, esperaTipeo));
      await sock.sendMessage(jid, { text: respuesta });
      console.log(`📤 Respuesta enviada a ${nombreContacto || jid}`);
    }

    await sock.sendPresenceUpdate('paused', jid);
  } catch (err) {
    console.error('❌ Error al responder:', err.message);
  } finally {
    entrada.procesando = false;
    if (entrada.textos.length > 0 || entrada.tieneAudio || entrada.tieneMediaSinTexto) {
      entrada.timer = setTimeout(() => {
        procesarColaUsuario(sock, jid);
      }, config.tiempoEsperaMensajesMs ?? 2800);
    } else {
      colaMensajes.delete(jid);
    }
  }
}

async function iniciarServidorQR() {
  if (server.listening) return;
  const puertoInicial = Number(process.env.PORT) || 3030;
  return new Promise((resolve) => {
    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        server.listen(0, '0.0.0.0', () => {
          puertoWeb = server.address().port;
          resolve();
        });
      } else {
        resolve();
      }
    });
    server.listen(puertoInicial, '0.0.0.0', () => {
      puertoWeb = server.address().port;
      resolve();
    });
  });
}

// ============================================================
// CONEXIÓN PRINCIPAL DE WHATSAPP
// ============================================================
async function iniciarConexionWhatsApp() {
  if (botIniciado) return;
  botIniciado = true;

  const { state, saveCreds } = await useMultiFileAuthState(path.join(__dirname, 'auth_info'));
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' })
  });
  sockActivo = sock;

  sock.ev.on('creds.update', saveCreds);

  const registrarContactos = (lista) => {
    for (const c of lista) {
      if (c?.id && c?.name) {
        const nombreCompleto = c.name.trim();
        const primerNombre = nombreCompleto.split(/\s+/)[0];
        if (nombreCompleto) contactosCompletos.set(c.id, nombreCompleto);
        if (primerNombre) contactosGuardados.set(c.id, primerNombre);
      }
    }
    const pendiente = obtenerNombreReportePendiente();
    if (pendiente && !obtenerDestinoReportes()) {
      resolverContactoReportePorNombre(pendiente);
    }
  };
  sock.ev.on('contacts.upsert', registrarContactos);
  sock.ev.on('contacts.update', registrarContactos);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      estadoConexion = 'esperando_qr';
      ultimoQRDataUrl = await QRCode.toDataURL(qr, { width: 360, margin: 2 });
      console.clear();
      console.log('====================================================');
      console.log('  ESCANEA EL CÓDIGO QR EN LA WEB');
      console.log(`  http://localhost:${puertoWeb}`);
      console.log('====================================================\n');
      qrcodeTerminal.generate(qr, { small: true });
    }

    if (connection === 'open') {
      estadoConexion = 'conectado';
      console.log('\n✅ ¡Asistente conectado a WhatsApp correctamente!');
      console.log('💼 Misión activa: Cierre objetivo de inscripciones (sin menú, sin API Key)');
      console.log('📩 Esperando mensajes entrantes... (No cierres esta ventana)\n');
    }

    if (connection === 'close') {
      botIniciado = false;
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const debeReconectar = statusCode !== DisconnectReason.loggedOut;

      console.log('⚠️ Conexión cerrada.', debeReconectar ? 'Reconectando...' : 'Sesión cerrada.');
      if (debeReconectar) {
        iniciarConexionWhatsApp();
      } else {
        console.log('❌ Se cerró la sesión en el teléfono. Usa la web o CAMBIAR_WHATSAPP.bat para vincular otro.');
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      if (!msg.message) continue;

      const msgId = msg.key?.id;
      if (msgId) {
        if (mensajesProcesados.has(msgId)) continue;
        mensajesProcesados.add(msgId);
        if (mensajesProcesados.size > 500) {
          const primero = mensajesProcesados.values().next().value;
          mensajesProcesados.delete(primero);
        }
      }

      const maxAntiguedad = config.maxAntiguedadMensajeSeg ?? 120;
      const timestampSeg = Number(msg.messageTimestamp || 0);
      if (timestampSeg > 0 && Date.now() / 1000 - timestampSeg > maxAntiguedad) {
        continue;
      }

      const jid = msg.key.remoteJid;
      if (!jid || jid === 'status@broadcast') continue;

      const analisis = analizarMensaje(msg);

      if (analisis.tipo === 'texto' && analisis.texto.toLowerCase().trim() === '!reportes aqui') {
        guardarDestinoReportes(jid);
        await sock.sendMessage(jid, {
          text: '✅ ¡Listo! Este chat quedó fijado para recibir todos los informes de reservas, confirmaciones y pagos.'
        });
        console.log(`📌 Chat de informes fijado en: ${jid}`);
        continue;
      }

      if (config.ignorarPropios && msg.key.fromMe) continue;

      const esGrupo = jid.endsWith('@g.us');
      if (config.soloChatsPrivados && esGrupo) continue;

      if (analisis.tipo === 'ignorar') continue;

      const nombreContacto = msg.pushName || '';
      const resumenLog = analisis.tipo === 'texto' ? analisis.texto : `[${analisis.tipo}]`;
      console.log(`📩 Mensaje de ${nombreContacto || jid}: ${resumenLog}`);

      if (config.marcarLeidoAntesDeResponder !== false) {
        sock.readMessages([msg.key]).catch(() => {});
      }
      encolarMensaje(sock, jid, nombreContacto, analisis);
    }
  });
}

async function iniciarBot() {
  await iniciarServidorQR();
  const yaTieneContacto = Boolean(obtenerDestinoReportes() || obtenerNombreReportePendiente());
  const tieneSesion = fs.existsSync(path.join(__dirname, 'auth_info', 'creds.json'));

  if (!navegadorAbierto && process.platform === 'win32' && !process.env.RENDER) {
    navegadorAbierto = true;
    exec(`start http://localhost:${puertoWeb}`);
  }

  console.log(`🌐 Panel web disponible en: http://localhost:${puertoWeb}`);

  if (yaTieneContacto || tieneSesion) {
    estadoConexion = 'esperando_qr';
    await iniciarConexionWhatsApp();
  } else {
    estadoConexion = 'esperando_config';
    console.log('📝 Esperando que ingreses el contacto de informes en la web antes de generar el QR...');
  }
}

const esEjecucionDirecta = path.resolve(process.argv[1] || '') === fileURLToPath(import.meta.url);
if (esEjecucionDirecta) {
  console.log('🚀 Iniciando Asistente Conversacional de WhatsApp...');
  iniciarBot().catch((err) => {
    console.error('❌ Error fatal al iniciar el bot:', err);
  });
}

import {
  TURNOS_HORARIO,
  TURNOS_PRINCIPALES,
  formatearGs,
  formatearListaTurnos,
  formatearResumenTurnos,
  formatearTurnoHorario,
  obtenerRubro,
  obtenerTurnosActivos,
  obtenerTurnosConfig
} from './rubros.js';
import { elegirRespuesta, elegirSinRepetir } from './respuestasGenericas.js';

// ============================================================
// UTILIDADES PURAS (COMPATIBLE CON NODE Y NAVEGADOR)
// ============================================================

export function normalizarTexto(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function distanciaLevenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + costo);
    }
  }
  return dp[m][n];
}

const STOPWORDS_FUZZY = new Set([
  'para', 'tienen', 'tiene', 'tener', 'como', 'donde', 'cuando', 'cuanto',
  'quiero', 'quiere', 'necesito', 'puede', 'puedo', 'hacer', 'hacen',
  'sobre', 'este', 'esta', 'esto', 'esos', 'esas', 'todo', 'todos', 'nada',
  'algo', 'pero', 'solo', 'porque', 'desde', 'hasta', 'entre', 'antes',
  'despues', 'ahora', 'bueno', 'buena', 'hola', 'gracias', 'favor', 'llamar',
  'numero', 'mensaje', 'estoy', 'estan', 'estas'
]);

function contienePalabraAproximada(textoNormalizado, objetivos, maxDist = 1) {
  const palabras = textoNormalizado.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  for (const p of palabras) {
    if (p.length < 5 || STOPWORDS_FUZZY.has(p)) continue;
    for (const obj of objetivos) {
      if (p === obj) return true;
      if (obj.length < 6) continue;
      // Solo permitir distancia 2 en palabras muy largas (>= 9 letras) y entradas >= 6
      const limite = obj.length >= 9 && p.length >= 6 ? Math.min(Math.max(maxDist, 1), 2) : 1;
      if (Math.abs(p.length - obj.length) <= limite && distanciaLevenshtein(p, obj) <= limite) {
        return true;
      }
    }
  }
  return false;
}

function limpiarEmoticones(texto) {
  return String(texto || '')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]+/gu, '')
    .replace(/(^|\s)(?:[:;=8][\-^']?[)D(\[\]pP\/\\]|<3)(?=\s|$|[.,!?])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .trim();
}

function esSoloEmojis(texto) {
  return /^[\s👍👌🙏❤️💙😊🙌✨👋🤝🎉👏]+$/.test(texto || '');
}

function saludoPorHora() {
  const hora = new Date().getHours();
  if (hora >= 5 && hora < 12) return 'Buenos días';
  if (hora >= 12 && hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function espejarSaludo(t, formal = false) {
  if (/buenos dias|buen dia/.test(t)) return 'Buenos días';
  if (/buenas tardes/.test(t)) return 'Buenas tardes';
  if (/buenas noches/.test(t)) return 'Buenas noches';
  if (formal) return saludoPorHora();
  if (/que tal/.test(t)) return 'Hola, todo bien';
  if (/^hola|^holis|^hey/.test(t)) return 'Hola';
  if (/^buenas/.test(t)) return 'Buenas';
  return saludoPorHora();
}

function aplicarPlantilla(texto, vars) {
  return String(texto || '')
    .replace(/\{saludo\}/g, vars.saludo || '')
    .replace(/\{negocio\}/g, vars.negocio || '')
    .replace(/\{nombre\}/g, vars.nombre || '')
    .replace(/\{conNombre\}/g, vars.conNombre || '')
    .replace(/\{turnos\}/g, vars.turnos || 'horario disponible');
}

function obtenerTono(negocio) {
  if (negocio?.tono === 'formal') return 'formal';
  if (negocio?.tono === 'breve') return 'breve';
  return 'cercano';
}

function esEscuela(negocio) {
  return negocio?.rubroId === 'escuela' || negocio?.rubroId === 'educacion';
}

function capitalizar(palabra) {
  if (!palabra) return '';
  return palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase();
}

function botPidioNombre(textoBot) {
  const t = normalizarTexto(textoBot || '');
  return /(con quien tengo el gusto|tu nombre|su nombre|como te llamas|como se llama|como te llamo|me decis tu nombre|decime tu nombre|indiqueme su nombre)/.test(t);
}

const NO_SON_NOMBRES = new Set([
  'hola', 'holis', 'hey', 'buenas', 'buen', 'buenos', 'dia', 'dias', 'tarde', 'tardes',
  'noche', 'noches', 'manana', 'matutino', 'vespertino', 'nocturno',
  'si', 'sip', 'no', 'nop', 'ok', 'okey', 'okay', 'dale', 'gracias', 'chau', 'adios', 'hasta', 'luego', 'nada',
  'precio', 'precios', 'costo', 'costos', 'cuanto', 'cuesta', 'sale', 'valor', 'arancel', 'aranceles',
  'horario', 'horarios', 'hora', 'horas', 'entrada', 'salida',
  'ubicacion', 'direccion', 'donde', 'quedan', 'mapa', 'maps', 'local', 'zona', 'barrio',
  'consulta', 'consutla', 'cosulta', 'pregunta', 'duda', 'info', 'informacion', 'ayuda',
  'pago', 'pagos', 'pagar', 'abonar', 'transferencia', 'alias', 'efectivo', 'tarjeta', 'banco', 'giro', 'factura',
  'turno', 'turnos', 'cita', 'reserva', 'reservar', 'agendar', 'visita', 'pedido', 'delivery', 'envio', 'envios', 'stock', 'menu', 'carta', 'reclamo', 'queja',
  'grado', 'grados', 'nivel', 'ciclo', 'inicial', 'prejardin', 'jardin', 'preescolar', 'prescolar', 'eeb', 'basica', 'primaria', 'secundaria', 'media',
  'primer', 'primero', 'segundo', 'tercer', 'tercero', 'cuarto', 'quinto', 'sexto', 'septimo', 'octavo', 'noveno',
  'escuela', 'colegio', 'instituto', 'universidad', 'curso', 'cursos', 'carrera', 'carreras', 'taller', 'semestre',
  'inscripcion', 'inscripciones', 'matricula', 'matriculacion', 'cuota', 'cuotas', 'mensualidad', 'uniforme', 'uniformes', 'vacante', 'vacantes', 'cupo', 'cupos', 'requisito', 'requisitos',
  'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo', 'hoy', 'ayer',
  'quiero', 'necesito', 'busco', 'quisiera', 'podria', 'pueden', 'tienen', 'hacen', 'hay', 'queda', 'tengo', 'ver', 'saber', 'averiguar',
  'para', 'como', 'cuando', 'cual', 'cuales', 'que', 'una', 'un', 'uno', 'dos', 'tres', 'por', 'con', 'sin', 'del', 'las', 'los', 'este', 'esta', 'ese', 'esa', 'muy', 'bien', 'mal', 'muchas', 'favor', 'porfa', 'porfavor', 'todo', 'todos', 'otro', 'otra', 'sobre', 'mi', 'tu', 'su',
  'ano', 'anos', 'anito', 'anitos', 'mes', 'meses', 'hija', 'hijo', 'nena', 'nene', 'bebe', 'tiene', 'cumple'
]);

function extraerNombreDeMensaje(textoOriginal, esperandoNombre = false) {
  const limpio = (textoOriginal || '').trim().replace(/[.,!?¿¡:;°º]+/g, ' ').replace(/\s+/g, ' ');
  if (!limpio) return '';

  const matchExplicito = limpio.match(/(?:me llamo|mi nombre es|soy|habla|le saluda|te saluda)\s+([a-zA-ZáéíóúÁÉÍÓÚñÑ]{2,20})/i);
  if (matchExplicito) {
    const candidato = normalizarTexto(matchExplicito[1]);
    if (!NO_SON_NOMBRES.has(candidato) && candidato.length >= 2) {
      return capitalizar(matchExplicito[1]);
    }
  }

  if (esperandoNombre) {
    if (/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]{2,42}$/.test(limpio)) {
      const palabras = limpio.split(/\s+/).filter(Boolean);
      if (palabras.length >= 1 && palabras.length <= 4) {
        const todasValidas = palabras.every((p) => {
          const pn = normalizarTexto(p);
          return pn.length >= 2 && !NO_SON_NOMBRES.has(pn);
        });
        if (todasValidas) {
          return capitalizar(palabras[0]);
        }
      }
    }
  }

  return '';
}

function normalizarOrdinales(texto) {
  return (texto || '')
    .replace(/\b(?:primer|primero|1er|1ro)\b|\b1\s*[°º]/g, '1')
    .replace(/\b(?:segundo|2do)\b|\b2\s*[°º]/g, '2')
    .replace(/\b(?:tercer|tercero|3er|3ro)\b|\b3\s*[°º]/g, '3')
    .replace(/\b(?:cuarto|4to)\b|\b4\s*[°º]/g, '4')
    .replace(/\b(?:quinto|5to)\b|\b5\s*[°º]/g, '5')
    .replace(/\b(?:sexto|6to)\b|\b6\s*[°º]/g, '6')
    .replace(/\b(?:septimo|7mo)\b|\b7\s*[°º]/g, '7')
    .replace(/\b(?:octavo|8vo)\b|\b8\s*[°º]/g, '8')
    .replace(/\b(?:noveno|9no)\b|\b9\s*[°º]/g, '9');
}

function limpiarNumerosNoGrado(textoNorm) {
  return (textoNorm || '').replace(
    /\b\d+\s*(?:anos?|anitos?|mes(?:es)?|dias?|semanas?|horas?|hs?|min(?:utos?)?|hijos?|hijas?|ninos?|ninas?|nenes?|nenas?|chicos?|chicas?|personas?|alumnos?|alumnas?|estudiantes?|veces|cuotas?|pagos?|gs|guaranies|mil|millones?)\b/g,
    ' '
  );
}

function extraerNumerosYConfigRangos(textoNorm) {
  const nums = new Set();
  const rangeRegex = /\b([1-9])\s*(?:a|al|-|hasta)\s*([1-9])\b/g;
  let m;
  while ((m = rangeRegex.exec(textoNorm)) !== null) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const ini = Math.min(a, b);
    const fin = Math.max(a, b);
    for (let i = ini; i <= fin; i++) nums.add(String(i));
  }
  const singleRegex = /\b([1-9])\b/g;
  while ((m = singleRegex.exec(textoNorm)) !== null) {
    nums.add(m[1]);
  }
  return [...nums];
}

const EDAD_A_NIVEL_ESCUELA = {
  3: { nombre: 'Prejardín', nivel: 'Nivel Inicial', query: 'prejardin' },
  4: { nombre: 'Jardín', nivel: 'Nivel Inicial', query: 'jardin' },
  5: { nombre: 'Preescolar', nivel: 'Nivel Inicial', query: 'preescolar' },
  6: { nombre: '1° grado', nivel: 'EEB 1° ciclo', query: '1 grado' },
  7: { nombre: '2° grado', nivel: 'EEB 1° ciclo', query: '2 grado' },
  8: { nombre: '3° grado', nivel: 'EEB 1° ciclo', query: '3 grado' },
  9: { nombre: '4° grado', nivel: 'EEB 2° ciclo', query: '4 grado' },
  10: { nombre: '5° grado', nivel: 'EEB 2° ciclo', query: '5 grado' },
  11: { nombre: '6° grado', nivel: 'EEB 2° ciclo', query: '6 grado' },
  12: { nombre: '7° grado', nivel: 'EEB 3° ciclo', query: '7 grado' },
  13: { nombre: '8° grado', nivel: 'EEB 3° ciclo', query: '8 grado' },
  14: { nombre: '9° grado', nivel: 'EEB 3° ciclo', query: '9 grado' },
  15: { nombre: '1° Media', nivel: 'Educación Media', query: '1 media' },
  16: { nombre: '2° Media', nivel: 'Educación Media', query: '2 media' },
  17: { nombre: '3° Media', nivel: 'Educación Media', query: '3 media' }
};

function detectarEdadEscuela(t) {
  let m = t.match(/\b(\d{1,2})\s*(?:anos?|anitos?)\b/);
  if (!m) {
    m = t.match(/(?:tiene|cumple|edad(?:\s+de)?|nena de|nene de|hija de|hijo de|bebe de|chico de|chica de)\s+(\d{1,2})\b/);
  }
  if (!m) return null;
  const edad = Number(m[1]);
  if (edad >= 0 && edad <= 17) return edad;
  return null;
}

const PALABRAS_GENERICAS_CATALOGO = new Set([
  'del', 'los', 'las', 'por', 'con', 'para', 'turno', 'pago', 'unico', 'mensual',
  'cuota', 'cuotas', 'plan', 'planes', 'servicio', 'servicios', 'producto', 'productos',
  'consulta', 'curso', 'cursos', 'grado', 'grados', 'nivel', 'ciclo', 'anual', 'desde',
  'basico', 'basica', 'general', 'todo', 'dia', 'media', 'inicial', 'eeb',
  'grande', 'chica', 'chico', 'mediana', 'mediano', 'porcion', 'porciones',
  'completa', 'completo', 'clasico', 'clasica', 'especial', 'tipo', 'pack', 'combo',
  'nuevo', 'nueva', 'hogar', 'familia', 'empresa', 'local', 'zona', 'costo', 'envio'
]);

function deduplicarProductos(productos = []) {
  const vistos = new Set();
  const out = [];
  for (const p of Array.isArray(productos) ? productos : []) {
    if (!p?.nombre && !p?.precio) continue;
    const key = [
      normalizarTexto(p?.nombre || ''),
      p?.turno || '',
      p?.horaInicio || '',
      p?.horaFin || '',
      formatearGs(p?.precio)
    ].join('||');
    if (vistos.has(key)) continue;
    vistos.add(key);
    out.push(p);
  }
  return out;
}

function buscarProductosEspecificos(t, productos = []) {
  const tLimpio = limpiarNumerosNoGrado(normalizarOrdinales(t));
  const usuarioPideMedia = /\bmedia\b|\bbachiller|\bsecundaria/.test(tLimpio);
  const usuarioPideGrado = /\bgrado\b|\beeb\b|\bprimaria|\bbasica/.test(tLimpio);
  const numsUsuario = extraerNumerosYConfigRangos(tLimpio);
  const encontrados = [];

  for (const p of Array.isArray(productos) ? productos : []) {
    const nombreNorm = normalizarOrdinales(normalizarTexto(p?.nombre || ''));
    if (!nombreNorm) continue;

    const descNorm = normalizarOrdinales(normalizarTexto(p?.descripcion || ''));
    const prodEsMedia = /\bmedia\b|\bbachiller|\bsecundaria/.test(nombreNorm + ' ' + descNorm);
    const prodEsGrado = /\bgrado\b|\beeb\b|\bprimaria/.test(nombreNorm + ' ' + descNorm);

    if (usuarioPideMedia && prodEsGrado && !prodEsMedia) continue;
    if (usuarioPideGrado && prodEsMedia && !prodEsGrado) continue;

    const numerosProd = extraerNumerosYConfigRangos(nombreNorm);
    const esNivelEscolarNumerado =
      prodEsGrado ||
      prodEsMedia ||
      /\b(semestre|ciclo|nivel|ano|anio|curso)\b/.test(nombreNorm);
    if (esNivelEscolarNumerado && numerosProd.length > 0) {
      if (numsUsuario.length === 0) continue;
      const coincideNum = numerosProd.some((n) => numsUsuario.includes(n));
      if (!coincideNum) continue;
      encontrados.push({ item: p, score: 2 });
      continue;
    }

    const esMatricula = /matricul|inscripc/.test(nombreNorm);
    if (numsUsuario.length > 0 && (usuarioPideGrado || usuarioPideMedia) && !esMatricula) {
      continue;
    }

    if (nombreNorm.includes('prejardin') || nombreNorm.includes('pre jardin')) {
      if (/pre\s*-?\s*jardin/.test(tLimpio) || contienePalabraAproximada(tLimpio, ['prejardin'], 2)) {
        encontrados.push({ item: p, score: 2 });
      }
      continue;
    }
    if (/\bjardin\b/.test(nombreNorm)) {
      if (/\bjardin\b/.test(tLimpio.replace(/pre\s*-?\s*jardin/g, ''))) {
        encontrados.push({ item: p, score: 2 });
      }
      continue;
    }
    if (nombreNorm.includes('preescolar') || nombreNorm.includes('prescolar')) {
      if (/pre\s*-?\s*e?scolar|prscolar|prescolr|precolar/.test(tLimpio) || contienePalabraAproximada(tLimpio, ['preescolar', 'prescolar'], 2)) {
        encontrados.push({ item: p, score: 2 });
      }
      continue;
    }

    const palabrasExactas = nombreNorm
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !PALABRAS_GENERICAS_CATALOGO.has(w));

    if (palabrasExactas.length === 0) {
      if (tLimpio.includes(nombreNorm)) encontrados.push({ item: p, score: 1.5 });
      continue;
    }

    let hits = 0;
    let hitsDistintivos = 0;
    for (const w of palabrasExactas) {
      const raizW = w.length >= 5 ? w.replace(/(es|s)$/, '') : w;
      const matchExacto = tLimpio.includes(w) || (raizW.length >= 4 && tLimpio.includes(raizW));
      const matchAprox = w.length >= 6 && contienePalabraAproximada(tLimpio, [w], 1);
      if (matchExacto || matchAprox) {
        hits++;
        if (w.length >= 4) hitsDistintivos++;
      }
    }

    const score = hits / palabrasExactas.length;
    if (
      hits >= 1 &&
      (tLimpio.includes(nombreNorm) || hits >= 2 || score >= 0.6 || hitsDistintivos >= 1)
    ) {
      encontrados.push({ item: p, score: tLimpio.includes(nombreNorm) ? 2 : score });
    }
  }

  encontrados.sort((a, b) => b.score - a.score);
  if (encontrados.length === 0) return [];
  const topScore = encontrados[0].score;
  const pideMatriculaYGrado = /matricul/.test(tLimpio) && numsUsuario.length > 0;
  if (pideMatriculaYGrado) {
    return deduplicarProductos(encontrados.filter((e) => e.score >= 1).map((e) => e.item));
  }
  return deduplicarProductos(encontrados.filter((e) => e.score >= topScore - 0.15).map((e) => e.item));
}

function detectarTurnoMencionado(t) {
  if (/(turno\s*noche|nocturno|nocturna|a la noche|en la noche|por la noche|de noche|horario noche|\bnoche\b)/.test(t) && !/buenas noches|buena noche/.test(t)) {
    return 'noche';
  }
  if (/(turno\s*tarde|vespertino|vespertina|a la tarde|en la tarde|por la tarde|de tarde|horario tarde|\btarde\b)/.test(t) && !/buenas tardes|buena tarde|mas tarde|llegar tarde|llego tarde/.test(t)) {
    return 'tarde';
  }
  if (/(turno\s*manana|matutino|matutina|a la manana|en la manana|por la manana|de manana|horario manana|\bmanana\b)/.test(t) && !/buenos dias|hasta manana|desde manana|manana paso|manana te aviso|manana confirmo|manana voy/.test(t)) {
    return 'manana';
  }
  return '';
}

function productoPerteneceATurno(prod, turnoId) {
  if (!prod) return false;
  if (prod.turno === turnoId) return true;
  if (prod.turno === 'completo' && TURNOS_PRINCIPALES.includes(turnoId)) return true;
  return false;
}

function formatearLineaProducto(p, turnosConfig, esRubroEscuela = false) {
  const precioFmt = formatearGs(p.precio);
  const turnoHor = formatearTurnoHorario(p, turnosConfig);
  const esUnico = /matricul|inscripc|pago unico/.test(normalizarTexto(`${p.nombre || ''} ${p.descripcion || ''}`));
  const precioTexto = precioFmt
    ? (esRubroEscuela && !esUnico ? `${precioFmt}/mes` : precioFmt)
    : 'a consultar';
  const partes = [];
  if (turnoHor) partes.push(turnoHor);
  else if (p.descripcion && esUnico) partes.push(p.descripcion);
  const extra = partes.length > 0 ? ` — ${partes.join(', ')}` : '';
  return `• ${p.nombre}: ${precioTexto}${extra}`;
}

function formatearProductos(productos = [], turnosConfig = null, esRubroEscuela = false) {
  const dedup = deduplicarProductos(productos);
  if (dedup.length === 0) return '';

  const visibles = dedup.filter((p) => {
    if (turnosConfig && TURNOS_PRINCIPALES.includes(p?.turno)) {
      return Boolean(turnosConfig[p.turno]?.activo);
    }
    return true;
  });
  const lista = visibles.length > 0 ? visibles : dedup;
  return lista.map((p) => formatearLineaProducto(p, turnosConfig, esRubroEscuela)).join('\n');
}

function formatearCoincidenciasProducto(items = [], turnosConfig = null, soloHorario = false, negocio = null) {
  const dedup = deduplicarProductos(items);
  if (dedup.length === 0) return '';
  const formal = negocio?.tono === 'formal';
  const escuela = esEscuela(negocio);

  if (dedup.length === 1) {
    const p = dedup[0];
    const th = formatearTurnoHorario(p, turnosConfig);
    if (soloHorario && th) return `${p.nombre} funciona en ${th}.`;
    const precioFmt = formatearGs(p.precio) || 'a consultar';
    const esMatricula = /matricul/.test(normalizarTexto(p.nombre || ''));
    if (esMatricula && escuela) {
      return formal
        ? `La matrícula anual tiene un costo de ${precioFmt}.`
        : `La matrícula es de ${precioFmt} (pago único anual).`;
    }
    const precioLabel = escuela && !/pago unico/.test(normalizarTexto(p.descripcion || '')) ? `${precioFmt}/mes` : precioFmt;
    if (th) {
      return formal
        ? `${p.nombre} tiene una cuota de ${precioLabel} y se cursa en ${th}.`
        : `${p.nombre} sale ${precioLabel} (${th}).`;
    }
    return `${p.nombre}: ${precioLabel}.`;
  }

  const mismoNombre = new Set(dedup.map((p) => normalizarTexto(p.nombre))).size === 1;
  if (mismoNombre) {
    const titulo = dedup[0].nombre;
    const lineas = dedup.map((p) => {
      const th = formatearTurnoHorario(p, turnosConfig) || 'Horario a confirmar';
      if (soloHorario) return `• ${th}`;
      const precioFmt = formatearGs(p.precio) || 'a consultar';
      const suf = escuela && !/matricul|pago unico/.test(normalizarTexto(`${p.nombre} ${p.descripcion}`)) ? '/mes' : '';
      return `• ${th}: ${precioFmt}${suf}`;
    });
    return formal
      ? `${titulo} está disponible en los siguientes turnos:\n${lineas.join('\n')}`
      : `${titulo} está disponible en estos turnos:\n${lineas.join('\n')}`;
  }

  return dedup.map((p) => {
    const th = formatearTurnoHorario(p, turnosConfig);
    if (soloHorario && th) return `• ${p.nombre}: ${th}`;
    return formatearLineaProducto(p, turnosConfig, escuela);
  }).join('\n');
}

function formatearHorarios(negocio) {
  const dias = Array.isArray(negocio?.diasHabiles) && negocio.diasHabiles.length > 0
    ? (negocio.diasHabiles.length < 5
        ? negocio.diasHabiles.join(', ')
        : `De ${negocio.diasHabiles[0]} a ${negocio.diasHabiles[negocio.diasHabiles.length - 1]}`)
    : '';
  const resumenTurnos = formatearResumenTurnos(negocio);
  const detalle = (negocio?.horarios || '').trim();
  const bloqueHora = resumenTurnos || detalle;
  if (dias && bloqueHora) return `${dias}. ${bloqueHora}.`;
  return bloqueHora || dias;
}

function moduloActivo(negocio, modId) {
  const mods = negocio?.modulosActivos;
  if (!Array.isArray(mods) || mods.length === 0) return true;
  return mods.includes(modId);
}

function buscarFaqPersonalizada(t, faqs = []) {
  let mejor = null;
  let mejorPuntos = 0;

  for (const faq of Array.isArray(faqs) ? faqs : []) {
    if (!faq?.respuesta) continue;
    let puntos = 0;

    const keywords = (faq.keywords || '')
      .split(',')
      .map((k) => normalizarTexto(k))
      .filter((k) => k.length >= 3);

    for (const kw of keywords) {
      const raizKw = kw.length >= 5 ? kw.replace(/(es|s)$/, '') : kw;
      if (t.includes(kw) || (raizKw.length >= 4 && t.includes(raizKw))) {
        puntos += 3;
      } else if (kw.length >= 6 && contienePalabraAproximada(t, [kw], 1)) {
        puntos += 2;
      }
    }

    const stopwords = new Set([
      'como', 'cual', 'cuando', 'donde', 'para', 'tiene', 'tienen', 'hacen',
      'puede', 'puedo', 'sobre', 'esta', 'este', 'cuales', 'cuanto', 'necesito',
      'atienden', 'abren', 'trabajan', 'aceptan', 'reciben', 'piden', 'dan'
    ]);
    const palabrasPreg = normalizarTexto(faq.pregunta || '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !stopwords.has(w));

    for (const w of palabrasPreg) {
      const raizW = w.length >= 5 ? w.replace(/(es|s)$/, '') : w;
      if (t.includes(w) || (raizW.length >= 4 && t.includes(raizW))) {
        puntos += w.length >= 6 ? 2 : 1;
      } else if (w.length >= 6 && contienePalabraAproximada(t, [w], 1)) {
        puntos += 1.5;
      }
    }

    if (puntos > mejorPuntos && puntos >= 2) {
      mejor = faq;
      mejorPuntos = puntos;
    }
  }

  return mejor;
}

function debeDerivar(t, palabrasDerivarStr = '') {
  const lista = palabrasDerivarStr
    .split(',')
    .map((p) => normalizarTexto(p))
    .filter((p) => p.length >= 3);

  return lista.some((p) => t.includes(p));
}

function esQuejaFuerte(t) {
  return /(estafadores|ladrones|pesimo servicio|horrible|basura|porqueria|imbecil|idiota|pelotudo|carajo|mierda|que mala atencion|inutiles)/.test(t);
}

function esFrustracionOCorreccion(t) {
  return /(que tiene que ver|nada que ver|eso no pregunte|no te pregunte eso|no me entendiste|no entendiste|respondiste mal|me estas respondiendo mal|no es eso|otra cosa te pregunte|otra cosa|no tiene sentido|cualquier cosa|no me respondiste|te equivocaste)/.test(t);
}

function esConfirmacionRequisitos(t) {
  return /(ese seria|esos serian|ese es|esos son|eso nomas|solo eso|nada mas|todo eso|esos requisitos|ese requisito)/.test(t);
}

function esAperturaConsulta(t) {
  return (
    /^(una|tengo una|queria hacer una|quisiera hacer una|te hago una|le hago una|quiero hacer una|disculpa|perdon|buenas|hola)?\s*(consulta|pregunta|duda|consutla|cosulta|pregutna|pregunata)\b/.test(t) ||
    (contienePalabraAproximada(t, ['consulta', 'pregunta', 'averiguar'], 2) && t.split(/\s+/).length <= 4) ||
    /^(quisiera saber|quiero saber|queria saber|necesito ayuda|me ayudas|me puede ayudar|puedes ayudarme|podrias ayudarme|quisiera averiguar|una consultita|consultita)[!.,?\s]*$/.test(t)
  );
}

function esConsultaInformativa(t) {
  if (t.includes('?')) return true;
  return /(precio|precios|cuanto|costo|cuesta|costaria|sale|valor|cuota|mensualidad|arancel|matricula|horario|horarios|que hora|a que hora|turno\s*(manana|tarde|noche)|ubicacion|donde quedan|donde estan|direccion|maps|pago|pagar|transferencia|alias|envio|delivery|requisito|inscrib|documento|uniforme|vacante|cupo|grado|menu|carta|stock|hablar con|asesor|humano|anos?|jardin|prejardin|preescolar)/.test(t);
}

function construirSugerenciaTemas(negocio) {
  const rubroInfo = obtenerRubro(negocio?.rubroId || '');
  if (rubroInfo?.respuestas?.temas) {
    return rubroInfo.respuestas.temas;
  }
  const temas = [];
  if (Array.isArray(negocio?.productos) && negocio.productos.length > 0) temas.push('precios');
  if (negocio?.horarios || negocio?.diasHabiles?.length > 0 || obtenerTurnosActivos(negocio).length > 0) temas.push('horarios y turnos');
  if (negocio?.direccion || negocio?.mapsUrl || negocio?.ciudad) temas.push('ubicación');
  if (negocio?.mediosPago) temas.push('formas de pago');
  if (negocio?.requisitos) temas.push('requisitos');
  if (temas.length === 0) return '';
  if (temas.length === 1) return temas[0];
  return `${temas.slice(0, -1).join(', ')} o ${temas[temas.length - 1]}`;
}

function responderSegunRubro(negocio, t, formal, conNombre, turnosConfig) {
  const rubroId = negocio?.rubroId || '';

  if (rubroId === 'servicios_tecnicos') {
    if (/(sin internet|no tengo internet|no hay internet|se fue (el )?internet|sin wifi|no tengo wifi|sin senal|no tengo senal|no hay senal|lento|cortado|se corta|no funciona|no anda|falla|reclamo|router|wifi|modem|soporte)/.test(t)) {
      return {
        texto: formal
          ? `Lamentamos el inconveniente${conNombre}. Por favor reinicie su equipo unos 30 segundos. Si persiste, indíquenos el nombre del titular y dirección para registrar la visita técnica.`
          : `Qué macana${conNombre}, probá reiniciar tu equipo 30 segundos. Si sigue igual, pasanos el nombre del titular y dirección/barrio para registrar el reclamo o visita técnica.`,
        tema: 'reclamo',
        categoria: 'Reclamo / Soporte',
        pasoFlujo: 'esperando_datos_reclamo'
      };
    }
    if (/(reconexion|reconectar|ya pague|reactive|reactivar)/.test(t)) {
      return {
        texto: formal
          ? `Gracias por su pago${conNombre}. Por favor envíe el comprobante y el nombre del titular para verificar y reactivar su servicio.`
          : `Gracias por tu pago${conNombre}. Mandanos el comprobante y el nombre del titular para verificar y reactivar tu servicio.`,
        tema: 'pagos',
        categoria: 'Muy interesado'
      };
    }
  }

  if (rubroId === 'clinica') {
    if (/(ayuno|ayunas|preparacion|analisis|estudio|laboratorio|resultado|resultados)/.test(t)) {
      return {
        texto: formal
          ? `Para la mayoría de los análisis de sangre se requiere de 8 a 12 horas de ayuno${conNombre}. Indíquenos qué estudio necesita y le confirmamos la preparación exacta.`
          : `Para análisis de sangre en general se pide 8 a 12 horas de ayuno${conNombre}. Decinos qué estudio te indicaron y te confirmamos la preparación exacta.`,
        tema: 'estudios',
        categoria: 'Interesado'
      };
    }
    if (/(seguro|prepaga|obra social|cobertura|ips)/.test(t)) {
      return {
        texto: formal
          ? `Indíquenos qué seguro médico posee y la especialidad que busca${conNombre} para confirmar cobertura.`
          : `Decinos qué seguro médico tenés y qué especialidad buscás${conNombre} para confirmarte cobertura.`,
        tema: 'seguros',
        categoria: 'Interesado'
      };
    }
  }

  if (rubroId === 'restaurante') {
    if (/(estado|donde esta|ya salio|demora|cuanto tarda|tarda|llego|mi pedido)/.test(t)) {
      return {
        texto: formal
          ? `Nuestro tiempo estimado es de 30 a 45 minutos según la zona${conNombre}. Si ya realizó un pedido, indíquenos su nombre para verificar el estado.`
          : `El envío suele tardar 30 a 45 minutos según la zona${conNombre}. Si ya pediste, decinos tu nombre y te confirmamos cómo va.`,
        tema: 'estado_pedido',
        categoria: 'Seguimiento pedido'
      };
    }
    if (/(menu|carta|que hay|que tienen para comer|platos|comida|combo|promo)/.test(t)) {
      const lista = formatearProductos(negocio?.productos || [], turnosConfig, false);
      if (lista) {
        return {
          texto: formal ? `Con gusto, le comparto nuestro menú:\n${lista}` : `Te paso nuestro menú:\n${lista}`,
          tema: 'precios',
          categoria: 'Interesado'
        };
      }
    }
  }

  if (rubroId === 'comercio') {
    if (/(stock|disponible|hay|queda|talle|color|medida|tenes|tienen)/.test(t) && !detectarTurnoMencionado(t)) {
      const matchComercio = buscarProductosEspecificos(t, negocio?.productos || []);
      if (matchComercio.length > 0) {
        return {
          texto: `Sí, tenemos disponible:\n${formatearCoincidenciasProducto(matchComercio, turnosConfig, false, negocio)}`,
          tema: 'producto',
          categoria: 'Muy interesado',
          ultimoProducto: matchComercio[0].nombre
        };
      }
      return {
        texto: formal
          ? `Indíquenos el producto (y talle/color si corresponde)${conNombre} para confirmar stock disponible.`
          : `Decime qué producto buscás (y talle/color si aplica)${conNombre} y te confirmo stock enseguida.`,
        tema: 'stock',
        categoria: 'Muy interesado'
      };
    }
    if (/(seguimiento|rastreo|guia|encomienda|donde esta mi pedido)/.test(t)) {
      return {
        texto: formal
          ? `Indíquenos su nombre completo${conNombre} para verificar el estado de su envío.`
          : `Pasame tu nombre completo${conNombre} y te confirmamos el estado de tu envío.`,
        tema: 'seguimiento_envio',
        categoria: 'Seguimiento pedido'
      };
    }
  }

  if (rubroId === 'automotor') {
    if (/(repuesto|pieza|filtro|pastilla|bateria|cubierta|aceite|freno|moto|auto)/.test(t) && !/(service|turno|mantenimiento)/.test(t)) {
      return {
        texto: formal
          ? `Para cotizar el repuesto exacto${conNombre}, indíquenos marca, modelo y año del vehículo o moto.`
          : `Para pasarte el precio exacto${conNombre}, decime marca, modelo y año del vehículo o moto.`,
        tema: 'repuestos',
        categoria: 'Muy interesado'
      };
    }
  }

  if (rubroId === 'financiera') {
    if (/(vencimiento|vence|saldo|deuda|estado de cuenta|cobranza|atraso|mi cuota)/.test(t)) {
      return {
        texto: formal
          ? `Por seguridad, un asesor verificará su cuenta${conNombre}. Indíquenos su nombre completo y en breve le confirmamos su saldo o vencimiento.`
          : `Por seguridad, un asesor verifica tu cuenta${conNombre}. Pasame tu nombre completo y enseguida te confirmamos tu vencimiento o saldo.`,
        tema: 'vencimiento',
        categoria: 'Requiere atención humana'
      };
    }
  }

  if (rubroId === 'belleza_fitness') {
    if (/(renovar|renovacion|membresia|vencio|vencer|mensualidad)/.test(t)) {
      return {
        texto: formal
          ? `Puede renovar su membresía por transferencia o en el local${conNombre}. Si ya abonó, envíe el comprobante para actualizar su fecha.`
          : `Podés renovar por transferencia o en el local${conNombre}. Si ya pagaste, mandanos el comprobante y actualizamos tu fecha.`,
        tema: 'renovacion',
        categoria: 'Muy interesado'
      };
    }
  }

  if (esEscuela(negocio)) {
    if (/(uniforme|remera|pantalon|ropa|medidas)/.test(t) && moduloActivo(negocio, 'uniformes')) {
      return {
        texto: formal
          ? `El pedido y las medidas del uniforme se gestionan directamente en Secretaría o Dirección${conNombre}.`
          : `El pedido y las medidas del uniforme se coordinan en Secretaría o Dirección${conNombre}.`,
        tema: 'uniforme',
        categoria: 'Interesado'
      };
    }
  }

  return null;
}

function esInicioReservaOTurno(t) {
  return (
    /(agendar|sacar|pedir|reservar|quiero|necesito).*(turno|cita|visita|mesa|lugar|pedido|service)/.test(t) ||
    /^(turno|cita|reserva|reservar|agendar|hacer pedido|quiero pedir)[!.,?\s]*$/.test(t)
  );
}

function obtenerPlantillasRubro(rubroInfo, clave, formal) {
  if (formal && rubroInfo?.respuestasFormal?.[clave]?.length) {
    return rubroInfo.respuestasFormal[clave];
  }
  return rubroInfo?.respuestas?.[clave] || null;
}

/**
 * Motor conversacional genérico con selector anti-repetición,
 * manejo multimedia, tono consistente y captura para auto-aprendizaje.
 */
export function responderPorNegocio(negocio, textoOriginal, contexto = {}) {
  const nombreNegocio = negocio?.nombre || 'nuestro negocio';
  const tono = obtenerTono(negocio);
  const formal = tono === 'formal';
  const breve = tono === 'breve';
  const escuela = esEscuela(negocio);
  const historialPrevio = Array.isArray(contexto.historialRespuestas)
    ? contexto.historialRespuestas
    : (contexto.ultimaRespuesta ? [contexto.ultimaRespuesta] : []);
  const ultimaRespuesta = historialPrevio[historialPrevio.length - 1] || contexto.ultimaRespuesta || '';
  const esperandoNombre = Boolean(contexto.esperandoNombre || botPidioNombre(ultimaRespuesta));
  const rubroInfo = obtenerRubro(negocio?.rubroId || '');
  const turnosConfig = obtenerTurnosConfig(negocio);
  const turnosActivos = obtenerTurnosActivos(negocio);
  const turnosTexto = formatearListaTurnos(turnosActivos, ' o ');
  const resumenTurnos = formatearResumenTurnos(negocio);
  const msgsDesdeNombre = Number(contexto.mensajesDesdeNombre || 0);

  const armar = (obj) => {
    const textoLimpio = obj.texto ? limpiarEmoticones(obj.texto) : '';
    const nuevoHistorial = textoLimpio
      ? [...historialPrevio, textoLimpio].slice(-8)
      : historialPrevio;
    const nombreCheck = (obj.nombreExtraido || (contexto.nombreCliente || '').split(/\s+/)[0] || '');
    const usoN = Boolean(obj.usoNombre || (nombreCheck && textoLimpio && textoLimpio.includes(nombreCheck)));
    return {
      ...obj,
      texto: textoLimpio,
      nombreExtraido: obj.nombreExtraido !== undefined ? obj.nombreExtraido : '',
      usoNombre: usoN,
      mensajesDesdeNombre: usoN ? 0 : msgsDesdeNombre + 1,
      ultimoProducto: obj.ultimoProducto !== undefined ? obj.ultimoProducto : (contexto.ultimoProducto || ''),
      historialRespuestas: nuevoHistorial,
      guardarParaAprendizaje: Boolean(
        obj.guardarParaAprendizaje ||
        ['fallback', 'correccion', 'humano', 'queja_fuerte'].includes(obj.tema)
      )
    };
  };

  // 0. Mensajes multimedia sin texto (audio, imagen/comprobante, documento, ubicación, sticker)
  const tipoMensaje = contexto.tipoMensaje || '';
  const t = normalizarTexto(textoOriginal);
  if (!t && tipoMensaje) {
    const mapaMedia = {
      audio: { clave: 'audioRecibido', tema: 'audio', cat: 'Interesado' },
      imagen: { clave: 'imagenRecibida', tema: 'imagen', cat: 'Muy interesado' },
      documento: { clave: 'documentoRecibido', tema: 'documento', cat: 'Muy interesado' },
      ubicacion_pin: { clave: 'ubicacionRecibida', tema: 'ubicacion_pin', cat: 'Muy interesado' },
      sticker: { clave: 'stickerRecibido', tema: 'sticker', cat: contexto.categoria || 'Interesado' }
    };
    const info = mapaMedia[tipoMensaje];
    if (info) {
      return armar({
        texto: elegirRespuesta(info.clave, tono, { negocio: nombreNegocio }, historialPrevio),
        tema: info.tema,
        categoria: info.cat
      });
    }
  }

  if (!t) return null;

  // 1. Nombre del cliente (usado con naturalidad, sin repetir en cada mensaje)
  const nombreExtraido = extraerNombreDeMensaje(textoOriginal, esperandoNombre);
  const nombreActivo = nombreExtraido || (contexto.nombreCliente || '').split(/\s+/)[0] || '';
  const ultimoYaTeniaNombre = Boolean(nombreActivo && ultimaRespuesta.includes(nombreActivo));
  const usarNombreAhora = Boolean(nombreActivo && (nombreExtraido || (!ultimoYaTeniaNombre && msgsDesdeNombre >= 3)));
  const conNombre = usarNombreAhora ? `, ${nombreActivo}` : '';
  const conNombreSaludo = nombreActivo ? `, ${nombreActivo}` : '';

  const armarConNombre = (obj) => armar({
    ...obj,
    nombreExtraido: obj.nombreExtraido !== undefined ? obj.nombreExtraido : nombreExtraido
  });

  if (nombreExtraido && (esperandoNombre || /^(me llamo|mi nombre es|soy)\b/i.test(textoOriginal.trim()))) {
    const vars = { negocio: nombreNegocio, nombre: nombreExtraido, conNombre: `, ${nombreExtraido}`, turnos: turnosTexto };
    const plantillasRubro = obtenerPlantillasRubro(rubroInfo, 'trasNombre', formal);
    const opciones = Array.isArray(plantillasRubro) && plantillasRubro.length > 0
      ? plantillasRubro.map((p) => aplicarPlantilla(p, vars))
      : (formal
          ? [
              `Mucho gusto, ${nombreExtraido}. ¿En qué puedo ayudarle hoy en ${nombreNegocio}?`,
              `Encantado/a, ${nombreExtraido}. ¿Qué consulta tiene?`
            ]
          : [
              `¡Mucho gusto, ${nombreExtraido}! Contame en qué te puedo ayudar.`,
              `¡Un gusto, ${nombreExtraido}! ¿Qué necesitás saber de ${nombreNegocio}?`
            ]);
    return armarConNombre({
      texto: elegirSinRepetir(opciones, historialPrevio),
      tema: 'nombre_recibido',
      categoria: contexto.categoria || 'Interesado',
      esperandoNombre: false,
      pasoFlujo: '',
      usoNombre: true
    });
  }

  // 2. Solo emojis
  if (esSoloEmojis(textoOriginal)) {
    return armarConNombre({
      texto: elegirRespuesta('emojiSolo', tono, { conNombre }, historialPrevio),
      tema: 'emoji',
      categoria: contexto.categoria || 'Interesado'
    });
  }

  // 3. Queja fuerte / enojo (desescalar + derivar a humano)
  if (esQuejaFuerte(t)) {
    return armarConNombre({
      texto: elegirRespuesta('quejaFuerte', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'queja_fuerte',
      categoria: 'Requiere atención humana',
      esperandoNombre: false,
      pasoFlujo: ''
    });
  }

  // 4. Corrección / frustración ("qué tiene que ver eso")
  if (esFrustracionOCorreccion(t)) {
    return armarConNombre({
      texto: elegirRespuesta('correccionFrustracion', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'correccion',
      categoria: 'Requiere atención humana',
      esperandoNombre: false,
      pasoFlujo: ''
    });
  }

  // 5. Confirmación tras requisitos ("ese sería el requisito")
  if (contexto.ultimoTema === 'requisitos' && esConfirmacionRequisitos(t)) {
    return armarConNombre({
      texto: formal
        ? `Sí, exactamente, esos son los requisitos. ¿Desea consultar el costo de la matrícula, los aranceles o los horarios de algún grado?`
        : `Sí, exactamente, esos serían los requisitos. ¿Querés que te pase el costo de la matrícula, las cuotas o los horarios de algún grado?`,
      tema: 'requisitos_confirmados',
      categoria: 'Interesado',
      esperandoNombre: false
    });
  }

  // 6. Captura de flujo activo (solo si no es nueva pregunta)
  if (contexto.pasoFlujo && !esConsultaInformativa(t)) {
    const esReclamo = contexto.pasoFlujo === 'esperando_datos_reclamo';
    const esPedido = contexto.pasoFlujo === 'esperando_datos_pedido';
    const etiqueta = esReclamo ? 'reclamo' : esPedido ? 'pedido' : 'solicitud';
    return armarConNombre({
      texto: formal
        ? `Perfecto, ya registramos los datos de su ${etiqueta}. En breve una persona de ${nombreNegocio} le confirmará por este mismo chat.`
        : `Perfecto, ya anotamos los datos de tu ${etiqueta}. Enseguida alguien de ${nombreNegocio} te confirma por acá.`,
      tema: `${etiqueta}_registrado`,
      categoria: esReclamo ? 'Reclamo / Soporte' : esPedido ? 'Pedido registrado' : 'Turno / Visita solicitada',
      esperandoNombre: false,
      pasoFlujo: ''
    });
  }

  // 7. Palabras de derivación directa configuradas por el negocio
  if (debeDerivar(t, negocio?.palabrasDerivar || '')) {
    return armarConNombre({
      texto: elegirRespuesta('pedirHumano', tono, { negocio: nombreNegocio, tel: '' }, historialPrevio),
      tema: 'derivacion',
      categoria: 'Requiere atención humana'
    });
  }

  // 8. Situaciones cotidianas naturales (alta variedad, sin disco rayado)
  if (/(^|\s)(perdon|disculpa|disculpe|disculpen)\s+(la hora|la molestia|por molestar|molestar|el atraso|la demora)/.test(t)) {
    return armarConNombre({
      texto: elegirRespuesta('disculpaCliente', tono, { conNombre }, historialPrevio),
      tema: 'disculpa_cliente',
      categoria: contexto.categoria || 'Interesado'
    });
  }

  if (/(como estas|como anda|como te va|todo bien\??|que tal estas)/.test(t) && t.split(/\s+/).length <= 5) {
    return armarConNombre({
      texto: elegirRespuesta('comoEstas', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'como_estas',
      categoria: contexto.categoria || 'Interesado'
    });
  }

  if (/(ya pague|ya abone|ya transferi|hice la transferencia|ahi te paso el comprobante|envio el comprobante|te paso el comprobante|comprobante de pago|ya realice el pago)/.test(t)) {
    return armarConNombre({
      texto: elegirRespuesta('confirmacionComprobante', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'comprobante',
      categoria: 'Muy interesado'
    });
  }

  if (/(consulto con|voy a consultar|consultar con|hablar con|hablo con|pregunto a|ver con)\s*(?:mi\s+)?(esposo|esposa|marido|mujer|pareja|mama|papa|familia|jefe|socio|socia)/.test(t)) {
    return armarConNombre({
      texto: elegirRespuesta('esperaOConsultaTercero', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'consulta_tercero',
      categoria: 'Interesado'
    });
  }

  if (/(esta caro|muy caro|un poco caro|carisimo|no me alcanza|mucho dinero|muy alto el precio|muy elevado)/.test(t)) {
    return armarConNombre({
      texto: elegirRespuesta('estaCaro', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'objecion_precio',
      categoria: 'Interesado'
    });
  }

  if (/(hacen descuento|hay descuento|algun descuento|rebaja|precio especial|descuento por hermano|descuento por cantidad)/.test(t)) {
    return armarConNombre({
      texto: elegirRespuesta('pideDescuento', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'descuento',
      categoria: 'Requiere atención humana'
    });
  }

  if (/(despues paso|mas tarde paso|voy a pasar|manana paso|el lunes paso|esta semana paso|te aviso cuando paso|paso por ahi)/.test(t)) {
    return armarConNombre({
      texto: elegirRespuesta('despuesPaso', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'despues_paso',
      categoria: 'Muy interesado'
    });
  }

  if (/(ya voy|estoy en camino|estoy llegando|salgo para alla|yendo|estoy cerca)/.test(t) && t.length < 45) {
    return armarConNombre({
      texto: elegirRespuesta('enCamino', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'en_camino',
      categoria: 'Muy interesado'
    });
  }

  if (/(esperame|espera un|un segundo|un minuto|bancame|ya te digo|dame un minuto|ahora te digo)/.test(t) && t.length < 45) {
    return armarConNombre({
      texto: elegirRespuesta('esperaUnMomento', tono, { conNombre }, historialPrevio),
      tema: 'espera',
      categoria: contexto.categoria || 'Interesado'
    });
  }

  if (/(es confiable|es seguro|son reales|no es estafa|estafa|miedo de transferir|confiar)/.test(t)) {
    return armarConNombre({
      texto: elegirRespuesta('confianzaYSeguridad', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'confianza',
      categoria: 'Interesado'
    });
  }

  if (/(no puedo ir|estoy lejos|no tengo tiempo|no llego a ir|sin tiempo para ir)/.test(t)) {
    return armarConNombre({
      texto: elegirRespuesta('noPuedeIr', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'no_puede_ir',
      categoria: 'Interesado'
    });
  }

  if (/(excelente atencion|muy buena atencion|muy amable|sos un genio|que amable|gracias por la paciencia|buenisima atencion|genia total|genio total)/.test(t)) {
    return armarConNombre({
      texto: elegirRespuesta('elogio', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'elogio',
      categoria: contexto.categoria || 'Interesado'
    });
  }

  if (/(dan factura|hacen factura|emiten factura|factura legal|con ruc|necesito factura)/.test(t)) {
    return armarConNombre({
      texto: elegirRespuesta('pideFactura', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'factura',
      categoria: 'Requiere atención humana'
    });
  }

  // 9. Despedidas y agradecimientos
  if (
    /\b(chau|chao|adios|hasta luego|nos vemos|hasta pronto)\b/.test(t) &&
    t.length < 50 &&
    !/(precio|cuanto|horario|donde|ubicacion|pago|turno)/.test(t)
  ) {
    return armarConNombre({
      texto: elegirRespuesta('despedida', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'despedida',
      categoria: contexto.categoria || 'Interesado',
      esperandoNombre: false
    });
  }

  if (
    /\b(gracias|muchas gracias|mil gracias|te agradezco|le agradezco|genial gracias|okey gracias|ok gracias)\b/.test(t) &&
    t.length < 55 &&
    !/(precio|cuanto|horario|donde|ubicacion|pago|turno|consulta|pregunta)/.test(t)
  ) {
    return armarConNombre({
      texto: elegirRespuesta('agradecimiento', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'agradecimiento',
      categoria: contexto.categoria || 'Interesado',
      esperandoNombre: false
    });
  }

  // 10. Saludos puros
  if (/^(hola+|buenas|buen dia|buenos dias|buenas tardes|buenas noches|holis|hey|que tal|todo bien|saludos|hola que tal|buenas que tal|hola buen dia|hola buenas tardes|hola buenas noches)[!.,?\s]*$/.test(t)) {
    if (negocio?.mensajeBienvenida?.trim() && contexto.ultimoTema !== 'saludo') {
      const bienvenida = negocio.mensajeBienvenida.trim();
      return armarConNombre({
        texto: bienvenida,
        tema: 'saludo',
        categoria: 'Interesado',
        esperandoNombre: botPidioNombre(bienvenida),
        usoNombre: Boolean(nombreActivo && bienvenida.includes(nombreActivo))
      });
    }
    const saludo = espejarSaludo(t, formal);
    const vars = { saludo, negocio: nombreNegocio, nombre: nombreActivo, conNombre: conNombreSaludo, turnos: turnosTexto };
    const plantillas = nombreActivo
      ? obtenerPlantillasRubro(rubroInfo, 'saludoConNombre', formal)
      : obtenerPlantillasRubro(rubroInfo, 'saludoSinNombre', formal);

    const opciones = Array.isArray(plantillas) && plantillas.length > 0
      ? plantillas.map((p) => aplicarPlantilla(p, vars))
      : [
          !nombreActivo && !breve
            ? `${saludo}. Bienvenido/a a ${nombreNegocio}. ¿Con quién tengo el gusto?`
            : `${saludo}${conNombreSaludo}. ¿En qué ${formal ? 'puedo ayudarle' : 'te puedo ayudar'} hoy?`
        ];

    const respuestaSaludo = elegirSinRepetir(opciones, historialPrevio);
    return armarConNombre({
      texto: respuestaSaludo,
      tema: 'saludo',
      categoria: 'Interesado',
      esperandoNombre: botPidioNombre(respuestaSaludo),
      usoNombre: Boolean(nombreActivo && respuestaSaludo.includes(nombreActivo))
    });
  }

  // 11. Apertura de consulta
  if (esAperturaConsulta(t)) {
    const vars = { negocio: nombreNegocio, nombre: nombreActivo, conNombre, turnos: turnosTexto };
    const plantillas = obtenerPlantillasRubro(rubroInfo, 'aperturaConsulta', formal);
    const opciones = Array.isArray(plantillas) && plantillas.length > 0
      ? plantillas.map((p) => aplicarPlantilla(p, vars))
      : (formal
          ? [`Con mucho gusto${conNombre}. Dígame su consulta.`, `Por supuesto${conNombre}. ¿En qué puedo ayudarle?`]
          : [`¡Claro${conNombre}! Decime tu consulta.`, `¡Con gusto${conNombre}! Contame qué necesitás saber.`]);
    return armarConNombre({
      texto: elegirSinRepetir(opciones, historialPrevio),
      tema: 'apertura_consulta',
      categoria: contexto.categoria || 'Interesado',
      esperandoNombre: false
    });
  }

  // 12. Quién habla / ¿sos un bot?
  if (/(quien habla|con quien hablo|sos un bot|eres un bot|es un bot|sos ia|persona o bot|automatico)/.test(t)) {
    return armarConNombre({
      texto: elegirRespuesta('quienHabla', tono, { negocio: nombreNegocio }, historialPrevio),
      tema: 'identidad',
      categoria: contexto.categoria || 'Interesado'
    });
  }

  // 13. Solicitud explícita de humano / dueño
  if (/(hablar con (alguien|una persona|un asesor|el dueno|la duena|direccion|encargado|secretaria)|persona real|atencion personal|asesor humano)/.test(t)) {
    const tel = negocio?.telefonoContacto ? ` También puede comunicarse al ${negocio.telefonoContacto}.` : '';
    return armarConNombre({
      texto: elegirRespuesta('pedirHumano', tono, { negocio: nombreNegocio, tel }, historialPrevio),
      tema: 'humano',
      categoria: 'Requiere atención humana'
    });
  }

  // 14. Preguntas frecuentes personalizadas del negocio (incluye las aprendidas!)
  const faq = buscarFaqPersonalizada(t, negocio?.faqs || []);
  if (faq) {
    return armarConNombre({
      texto: faq.respuesta.trim(),
      tema: 'faq',
      categoria: 'Interesado'
    });
  }

  // 15. Reglas específicas por rubro
  const respRubro = responderSegunRubro(negocio, t, formal, conNombre, turnosConfig);
  if (respRubro) {
    return armarConNombre(respRubro);
  }

  // 15.5. Contacto / teléfono cargado por el negocio
  if (
    /\b(telefono|numero|contacto|celular|cel|llamar|llamada|linea|whatsapp)\b/.test(t) &&
    negocio?.telefonoContacto?.trim()
  ) {
    const tel = negocio.telefonoContacto.trim();
    return armarConNombre({
      texto: formal
        ? `Puede comunicarse directamente con ${nombreNegocio} al ${tel}.`
        : `Podés llamar o escribir al encargado de ${nombreNegocio} al ${tel}.`,
      tema: 'contacto',
      categoria: 'Interesado'
    });
  }

  // 15.6. Descripción general del negocio ("¿qué hacen?", "¿a qué se dedican?")
  if (
    /(que hacen|a que se dedican|quienes son|de que trata|que es |sobre ustedes|contame sobre)/.test(t) &&
    negocio?.descripcion?.trim()
  ) {
    return armarConNombre({
      texto: negocio.descripcion.trim(),
      tema: 'descripcion',
      categoria: 'Interesado'
    });
  }

  // 16. Ubicación / dirección / Maps
  if (
    /\b(ubicacion|donde quedan|donde estan|direccion|como llegar|mapa|maps|zona|ciudad|barrio|local)\b/.test(t) ||
    contienePalabraAproximada(t, ['ubicacion', 'direccion'], 1)
  ) {
    const partes = [];
    const introUb = elegirRespuesta('ubicacionIntro', tono, {}, historialPrevio);
    if (negocio?.direccion) partes.push(`${introUb} ${negocio.direccion}.`);
    else if (negocio?.ciudad) partes.push(`${introUb} ${negocio.ciudad}.`);
    if (negocio?.mapsUrl) partes.push(`Google Maps: ${negocio.mapsUrl}`);
    if (partes.length > 0) {
      return armarConNombre({
        texto: partes.join('\n'),
        tema: 'ubicacion',
        categoria: 'Interesado'
      });
    }
  }

  // Pre-calcular productos activos y turno mencionado
  const turnoMencionado = detectarTurnoMencionado(t);
  const productosTodos = deduplicarProductos(negocio?.productos || []);
  const productosActivos = productosTodos.filter((p) => {
    if (TURNOS_PRINCIPALES.includes(p?.turno)) return Boolean(turnosConfig[p.turno]?.activo);
    return true;
  });

  // 17. Detección inteligente de EDAD en escuelas ("mi hija tiene 4 años" -> Jardín, NO 4° grado!)
  if (escuela) {
    const edad = detectarEdadEscuela(t);
    if (edad !== null) {
      if (edad < 3) {
        return armarConNombre({
          texto: formal
            ? `Para ${edad} año(s), con gusto Dirección le confirmará si contamos con grupo disponible este año.`
            : `Para ${edad} añito(s), enseguida Dirección te confirma si tenemos grupo disponible.`,
          tema: 'edad_no_disponible',
          categoria: 'Interesado'
        });
      }
      const mapeo = EDAD_A_NIVEL_ESCUELA[edad];
      if (mapeo) {
        const coincidencias = buscarProductosEspecificos(mapeo.query, productosActivos);
        if (coincidencias.length > 0) {
          const infoNivel = formatearCoincidenciasProducto(coincidencias, turnosConfig, false, negocio);
          const cierre = formal
            ? ' ¿Desea conocer el costo de la matrícula o los requisitos de inscripción?'
            : ' ¿Querés que te pase la matrícula o los requisitos?';
          return armarConNombre({
            texto: `Para ${edad} años corresponde ${mapeo.nombre} (${mapeo.nivel}). ${infoNivel}${cierre}`,
            tema: 'producto',
            categoria: 'Muy interesado',
            ultimoProducto: coincidencias[0].nombre
          });
        }
        return armarConNombre({
          texto: formal
            ? `Para ${edad} años corresponde ${mapeo.nombre} (${mapeo.nivel}). En este momento no figura en nuestra lista cargada; enseguida Dirección le confirma disponibilidad y arancel.`
            : `Para ${edad} años corresponde ${mapeo.nombre} (${mapeo.nivel}). No lo tenemos cargado acá; enseguida Dirección te confirma lugar y cuota.`,
          tema: 'producto_edad',
          categoria: 'Interesado',
          ultimoProducto: mapeo.nombre
        });
      }
    }
  }

  const prodsMatch = buscarProductosEspecificos(t, productosActivos);
  const turnoEnSeguimiento = Boolean(turnoMencionado && prodsMatch.length === 0 && contexto.ultimoProducto);
  const prodsSeguimiento = turnoEnSeguimiento
    ? buscarProductosEspecificos(normalizarTexto(contexto.ultimoProducto), productosActivos)
    : [];

  const pideHorario = /\b(horario|horarios|hora|horas|abren|cierran|atienden|dias habiles|que dias|de que hora|hasta que hora|a que hora|hora de entrada|hora de salida|entra|fin de semana|sabado|domingo|feriado)\b/.test(t) ||
    contienePalabraAproximada(t, ['horario', 'horarios', 'atienden'], 1);
  const pidePrecio = /(cuanto sale|cuanto cuesta|costaria|precio|costo|valor|cuota|mensualidad|arancel)/.test(t);
  const pideRequisitos = /(requisito|requisitos|inscrib|documentos|que necesito|como hago para|pasos)/.test(t) ||
    contienePalabraAproximada(t, ['requisito', 'requisitos', 'inscripcion'], 2);

  // 18. Consulta que menciona explícitamente un TURNO (Mañana / Tarde / Noche)
  if (turnoMencionado && TURNOS_HORARIO[turnoMencionado]) {
    const infoTurno = turnosConfig[turnoMencionado];
    const labelTurno = TURNOS_HORARIO[turnoMencionado].label;
    const targetProds = prodsMatch.length > 0 ? prodsMatch : prodsSeguimiento;

    if (!infoTurno?.activo) {
      const activosText = resumenTurnos || turnosTexto;
      const baseNo = formal
        ? `No contamos con ${labelTurno}.`
        : `No trabajamos con ${labelTurno}.`;
      const extraActivos = activosText
        ? (formal ? ` Trabajamos en: ${activosText}.` : ` Contamos con: ${activosText}.`)
        : '';
      const extraProd = targetProds.length > 0
        ? `\n${formatearCoincidenciasProducto(targetProds, turnosConfig, pideHorario && !pidePrecio, negocio)}`
        : '';
      return armarConNombre({
        texto: `${baseNo}${extraActivos}${extraProd}`,
        tema: 'turno_no_disponible',
        categoria: 'Interesado',
        ultimoProducto: targetProds[0]?.nombre || ''
      });
    }

    if (targetProds.length > 0) {
      const enEseTurno = targetProds.filter((p) => productoPerteneceATurno(p, turnoMencionado));
      if (enEseTurno.length > 0) {
        const prefijo = /(no tienen|no hay|no cuentan)/.test(t) ? 'Sí, ' : '';
        const info = formatearCoincidenciasProducto(enEseTurno, turnosConfig, pideHorario && !pidePrecio, negocio);
        return armarConNombre({
          texto: prefijo ? `${prefijo}${info}` : info,
          tema: pideHorario && !pidePrecio ? 'horarios' : 'producto',
          categoria: 'Muy interesado',
          ultimoProducto: enEseTurno[0].nombre
        });
      }
      const horarioTurno = infoTurno.horaInicio && infoTurno.horaFin ? ` (${infoTurno.horaInicio} a ${infoTurno.horaFin} hs)` : '';
      return armarConNombre({
        texto: `${targetProds[0].nombre} no figura en ${labelTurno}${horarioTurno}. Está disponible en:\n${formatearCoincidenciasProducto(targetProds, turnosConfig, pideHorario && !pidePrecio, negocio)}`,
        tema: 'turno_alternativo',
        categoria: 'Interesado',
        ultimoProducto: targetProds[0].nombre
      });
    }

    const delTurno = productosActivos.filter((p) => productoPerteneceATurno(p, turnoMencionado));
    const hTxt = infoTurno.horaInicio && infoTurno.horaFin ? ` (${infoTurno.horaInicio} a ${infoTurno.horaFin} hs)` : '';
    if (delTurno.length > 0) {
      const lista = delTurno.map((p) => formatearLineaProducto(p, turnosConfig, escuela)).join('\n');
      return armarConNombre({
        texto: `Sí, contamos con ${labelTurno}${hTxt}:\n${lista}`,
        tema: 'turnos',
        categoria: 'Interesado'
      });
    }
    return armarConNombre({
      texto: `Sí, contamos con ${labelTurno}${hTxt}.`,
      tema: 'turnos',
      categoria: 'Interesado'
    });
  }

  // 19. Pregunta general por turnos disponibles
  if (/(que turnos|cuales turnos|turnos tienen|turnos manejan|turnos disponibles|tienen turnos)/.test(t)) {
    if (resumenTurnos) {
      const dias = Array.isArray(negocio?.diasHabiles) && negocio.diasHabiles.length > 0
        ? ` (${negocio.diasHabiles[0]} a ${negocio.diasHabiles[negocio.diasHabiles.length - 1]})`
        : '';
      return armarConNombre({
        texto: formal
          ? `Trabajamos en los siguientes turnos${dias}: ${resumenTurnos}.`
          : `Trabajamos en estos turnos${dias}: ${resumenTurnos}.`,
        tema: 'turnos',
        categoria: 'Interesado'
      });
    }
  }

  // 20. Horarios y días hábiles
  if (!pidePrecio && pideHorario) {
    if (prodsMatch.length > 0) {
      const conHorario = prodsMatch.filter((p) => Boolean(formatearTurnoHorario(p, turnosConfig)));
      if (conHorario.length > 0) {
        return armarConNombre({
          texto: formatearCoincidenciasProducto(conHorario, turnosConfig, true, negocio),
          tema: 'horarios',
          categoria: 'Interesado',
          ultimoProducto: conHorario[0].nombre
        });
      }
    }
    // Pregunta puntual por sábado/domingo/feriado
    const diasNorm = (Array.isArray(negocio?.diasHabiles) ? negocio.diasHabiles : []).map((d) => normalizarTexto(d));
    if (/(sabado|domingo|fin de semana)/.test(t) && diasNorm.length > 0) {
      const abreSab = diasNorm.includes('sabado');
      const abreDom = diasNorm.includes('domingo');
      if (/sabado/.test(t) && !abreSab) {
        return armarConNombre({
          texto: `No atendemos los sábados. ${formatearHorarios(negocio)}`,
          tema: 'horarios',
          categoria: 'Interesado'
        });
      }
      if (/domingo/.test(t) && !abreDom) {
        return armarConNombre({
          texto: `No atendemos los domingos. ${formatearHorarios(negocio)}`,
          tema: 'horarios',
          categoria: 'Interesado'
        });
      }
    }
    const infoHorarios = formatearHorarios(negocio);
    if (infoHorarios) {
      const introH = elegirRespuesta('horariosIntro', tono, {}, historialPrevio);
      return armarConNombre({
        texto: `${introH} ${infoHorarios}`,
        tema: 'horarios',
        categoria: 'Interesado'
      });
    }
  }

  // 21. Formas de pago / transferencia / alias
  if (
    /(pago|pagar|transferencia|alias|banco|cuenta|efectivo|tarjeta|giro|abonar|como pago)/.test(t) ||
    contienePalabraAproximada(t, ['transferencia', 'efectivo', 'tarjeta'], 2)
  ) {
    if (negocio?.mediosPago?.trim() && moduloActivo(negocio, 'pagos')) {
      const introP = elegirRespuesta('pagosIntro', tono, {}, historialPrevio);
      return armarConNombre({
        texto: `${introP}\n${negocio.mediosPago.trim()}`,
        tema: 'pagos',
        categoria: 'Muy interesado'
      });
    }
  }

  // 22. Envíos / delivery / modalidad
  if (
    /(envio|envian|delivery|domicilio|entrega|entregan|retiro|retirar|hacen envios|modalidad|presencial|online)/.test(t) ||
    contienePalabraAproximada(t, ['delivery', 'envios'], 2)
  ) {
    if (negocio?.envios?.trim()) {
      return armarConNombre({
        texto: negocio.envios.trim(),
        tema: 'envios',
        categoria: 'Muy interesado'
      });
    }
  }

  // 23. Inicio de turno / reserva / pedido / visita
  if (esInicioReservaOTurno(t)) {
    const flujo = rubroInfo?.flujoReserva || 'turno';
    if (flujo === 'pedido') {
      return armarConNombre({
        texto: formal
          ? `Con gusto tomamos su pedido. Indíquenos qué producto desea, su dirección y medio de pago.`
          : `¡Genial! Decime qué querés pedir, tu dirección y cómo vas a abonar.`,
        tema: 'iniciar_pedido',
        categoria: 'Muy interesado',
        pasoFlujo: 'esperando_datos_pedido'
      });
    }
    if (flujo === 'visita') {
      const hintTurnos = turnosActivos.length > 0 ? ` (${turnosTexto})` : '';
      return armarConNombre({
        texto: formal
          ? `Con mucho gusto coordinamos su visita. ¿Qué día y en qué turno${hintTurnos} le resultaría más cómodo?`
          : `¡Qué bueno! ¿Qué día y turno${hintTurnos} te queda cómodo pasar?`,
        tema: 'iniciar_visita',
        categoria: 'Muy interesado',
        pasoFlujo: 'esperando_datos_visita'
      });
    }
    return armarConNombre({
      texto: formal
        ? `Con gusto reservamos su turno. Indíquenos el servicio, día y horario de preferencia.`
        : `¡Dale! Decime para qué servicio, día y hora te gustaría reservar.`,
      tema: 'iniciar_turno',
      categoria: 'Muy interesado',
      pasoFlujo: 'esperando_datos_turno'
    });
  }

  // 24. Requisitos / inscripción / documentos
  if (pideRequisitos && negocio?.requisitos?.trim() && moduloActivo(negocio, 'requisitos')) {
    const introR = elegirRespuesta('requisitosIntro', tono, {}, historialPrevio);
    const cierre = formal
      ? '\n¿Desea consultar el costo de la matrícula o algún grado en particular?'
      : '\n¿Querés que te pase la matrícula o la cuota de algún grado?';
    return armarConNombre({
      texto: `${introR}\n${negocio.requisitos.trim()}${escuela ? cierre : ''}`,
      tema: 'requisitos',
      categoria: 'Muy interesado'
    });
  }

  // 25. Producto(s) / grado(s) específico(s)
  if (prodsMatch.length > 0) {
    const respuestaProd = formatearCoincidenciasProducto(prodsMatch, turnosConfig, false, negocio);
    const esSoloMatricula = prodsMatch.length === 1 && /matricul/.test(normalizarTexto(prodsMatch[0].nombre || ''));
    const cierreMatricula = esSoloMatricula && escuela
      ? (formal
          ? ' ¿Para qué edad o grado está buscando lugar, o desea conocer los requisitos de inscripción?'
          : ' ¿Para qué edad o grado estás buscando lugar, o querés ver los requisitos?')
      : '';
    return armarConNombre({
      texto: `${respuestaProd}${cierreMatricula}`,
      tema: 'producto',
      categoria: 'Muy interesado',
      ultimoProducto: prodsMatch[0].nombre
    });
  }

  // 26. Precios / catálogo / cuotas
  if (
    /(precio|precios|cuanto|costo|costos|cuesta|costaria|sale|valor|tarifa|presupuesto|catalogo|lista|productos|servicios|que venden|que ofrecen|cuota|cuotas|mensualidad|arancel|aranceles|info|informacion|grados|cursos|carreras)/.test(t) ||
    contienePalabraAproximada(t, ['precio', 'precios', 'catalogo', 'servicio', 'producto', 'cuota'], 1)
  ) {
    const lista = formatearProductos(productosActivos, turnosConfig, escuela);
    if (lista) {
      const intro = elegirRespuesta(escuela ? 'preciosIntroEscuela' : 'preciosIntroGeneral', tono, {}, historialPrevio);
      return armarConNombre({
        texto: `${intro}\n${lista}`,
        tema: 'precios',
        categoria: 'Interesado'
      });
    }
    if (negocio?.descripcion?.trim()) {
      return armarConNombre({
        texto: negocio.descripcion.trim(),
        tema: 'descripcion',
        categoria: 'Interesado'
      });
    }
  }

  // 27. Objeciones y respuestas cortas
  if (/(lo voy a pensar|despues te aviso|mas adelante|por ahora no|todavia no|solo averiguo|solo queria saber|no gracias)/.test(t)) {
    return armarConNombre({
      texto: elegirRespuesta('soloAveriguo', tono, { conNombre, negocio: nombreNegocio }, historialPrevio),
      tema: 'objecion',
      categoria: 'Interesado'
    });
  }

  if (/^(si+|sip|dale|ok|okey|okay|bueno|perfecto|claro|me interesa|quiero|genial|excelente|buenisimo|listo|entendido|esta bien)[!.,\s]*$/.test(t)) {
    return armarConNombre({
      texto: elegirRespuesta('seguimientoGenerico', tono, { escuela }, historialPrevio),
      tema: 'seguimiento',
      categoria: 'Interesado'
    });
  }

  // 28. Fallback humano (se guarda automáticamente en pendientes_ia para aprender!)
  const sugerencia = construirSugerenciaTemas(negocio);
  const textoFallback = negocio?.mensajeFallback?.trim() && !historialPrevio.includes(negocio.mensajeFallback.trim())
    ? negocio.mensajeFallback.trim()
    : elegirRespuesta('fallback', tono, { negocio: nombreNegocio, sugerencia }, historialPrevio);

  return armarConNombre({
    texto: textoFallback,
    tema: 'fallback',
    categoria: contexto.categoria || 'Interesado',
    guardarParaAprendizaje: true
  });
}

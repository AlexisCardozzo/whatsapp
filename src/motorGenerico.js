import {
  contienePalabraAproximada,
  elegirVariante,
  esSoloEmojis,
  normalizarTexto
} from '../respuestas.js';
import { formatearGs, formatearTurnoHorario, obtenerRubro } from '../public/rubros.js';

function saludoPorHora() {
  const hora = new Date().getHours();
  if (hora >= 5 && hora < 12) return 'Buenos días';
  if (hora >= 12 && hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function espejarSaludo(t) {
  if (/buenos dias|buen dia/.test(t)) return 'Buenos días';
  if (/buenas tardes/.test(t)) return 'Buenas tardes';
  if (/buenas noches/.test(t)) return 'Buenas noches';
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
    .replace(/\{conNombre\}/g, vars.conNombre || '');
}

function esFormal(negocio) {
  return negocio?.tono === 'formal';
}

function esBreve(negocio) {
  return negocio?.tono === 'breve';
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
  'hola', 'buenas', 'buen', 'buenos', 'buenas', 'dia', 'dias', 'tarde', 'tardes',
  'noche', 'noches', 'si', 'sip', 'no', 'nop', 'ok', 'okey', 'okay', 'dale', 'gracias',
  'precio', 'precios', 'costo', 'costos', 'cuanto', 'cuesta', 'sale', 'horario',
  'horarios', 'ubicacion', 'donde', 'quedan', 'consulta', 'consutla', 'pregunta',
  'info', 'informacion', 'ayuda', 'pago', 'pagos', 'transferencia', 'alias', 'turno',
  'cita', 'reserva', 'pedido', 'delivery', 'envio', 'stock', 'menu', 'carta', 'reclamo',
  'quiero', 'necesito', 'busco', 'quisiera', 'podria', 'pueden', 'tienen', 'hacen',
  'para', 'como', 'cuando', 'cual', 'que', 'una', 'un', 'uno', 'dos', 'tres', 'por',
  'con', 'sin', 'del', 'las', 'los', 'este', 'esta', 'ese', 'esa', 'muy', 'bien', 'mal',
  'muchas', 'favor', 'porfa', 'porfavor', 'chau', 'adios', 'hasta', 'luego', 'nada'
]);

function extraerNombreDeMensaje(textoOriginal, esperandoNombre = false) {
  const limpio = (textoOriginal || '').trim().replace(/[.,!?¿¡:;]+/g, ' ').replace(/\s+/g, ' ');
  if (!limpio) return '';

  // Patrones explícitos ("me llamo Juan", "soy María", "mi nombre es Carlos")
  const matchExplicito = limpio.match(/(?:me llamo|mi nombre es|soy|habla|le saluda|te saluda)\s+([a-zA-ZáéíóúÁÉÍÓÚñÑ]{2,20})/i);
  if (matchExplicito) {
    const candidato = normalizarTexto(matchExplicito[1]);
    if (!NO_SON_NOMBRES.has(candidato) && candidato.length >= 2) {
      return capitalizar(matchExplicito[1]);
    }
  }

  // Si el bot acaba de pedir el nombre y el usuario respondió 1 a 4 palabras de solo letras
  if (esperandoNombre) {
    if (/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]{2,42}$/.test(limpio)) {
      const palabras = limpio.split(/\s+/).filter(Boolean);
      if (palabras.length >= 1 && palabras.length <= 4) {
        const primeraNorm = normalizarTexto(palabras[0]);
        if (!NO_SON_NOMBRES.has(primeraNorm) && primeraNorm.length >= 2) {
          // Evitar que preguntas o frases cortas se tomen como nombre
          const todasNoSonPreguntas = palabras.every((p) => !NO_SON_NOMBRES.has(normalizarTexto(p)));
          if (todasNoSonPreguntas) {
            return capitalizar(palabras[0]);
          }
        }
      }
    }
  }

  return '';
}

function formatearProductos(productos = []) {
  const validos = (Array.isArray(productos) ? productos : []).filter((p) => p?.nombre || p?.precio);
  if (validos.length === 0) return '';
  return validos
    .map((p) => {
      const precioFmt = formatearGs(p.precio);
      const turnoHor = formatearTurnoHorario(p);
      const meta = [turnoHor, p.descripcion].filter(Boolean).join(' • ');
      const base = [p.nombre, precioFmt].filter(Boolean).join(': ');
      return meta ? `- ${base} (${meta})` : `- ${base}`;
    })
    .join('\n');
}

function formatearHorarios(negocio) {
  const dias = Array.isArray(negocio?.diasHabiles) && negocio.diasHabiles.length > 0
    ? `Días: ${negocio.diasHabiles.join(', ')}.`
    : '';
  const detalle = (negocio?.horarios || '').trim();
  return [dias, detalle].filter(Boolean).join(' ');
}

function moduloActivo(negocio, modId) {
  const mods = negocio?.modulosActivos;
  if (!Array.isArray(mods) || mods.length === 0) return true;
  return mods.includes(modId);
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

function buscarProductoEspecifico(t, productos = []) {
  const tNorm = normalizarOrdinales(t);
  let mejor = null;
  let mejorScore = 0;

  for (const p of productos) {
    const nombreNorm = normalizarOrdinales(normalizarTexto(p?.nombre || ''));
    if (!nombreNorm) continue;
    const palabras = nombreNorm
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => (w.length >= 3 || /^\d+$/.test(w)) && !['del', 'los', 'las', 'por', 'con', 'para', 'turno'].includes(w));

    if (palabras.length === 0) continue;

    // Si el producto tiene número de grado/curso, exigir que coincida el número
    const numerosProd = palabras.filter((w) => /^\d+$/.test(w));
    if (numerosProd.length > 0) {
      const coincideNum = numerosProd.some((n) => new RegExp(`\\b${n}\\b`).test(tNorm));
      if (!coincideNum) continue;
    }

    let hits = 0;
    for (const w of palabras) {
      if (/^\d+$/.test(w)) {
        if (new RegExp(`\\b${w}\\b`).test(tNorm)) hits += 2;
      } else if (tNorm.includes(w) || (w.length >= 5 && contienePalabraAproximada(tNorm, [w], 1))) {
        hits++;
      }
    }

    const score = hits / (palabras.length + numerosProd.length);
    if (hits >= 1 && score > mejorScore && (hits >= 2 || score >= 0.5 || tNorm.includes(nombreNorm))) {
      mejor = p;
      mejorScore = score;
    }
  }

  return mejor;
}

function buscarFaqPersonalizada(t, faqs = []) {
  let mejor = null;
  let mejorPuntos = 0;

  for (const faq of faqs) {
    if (!faq?.respuesta) continue;
    let puntos = 0;

    const keywords = (faq.keywords || '')
      .split(',')
      .map((k) => normalizarTexto(k))
      .filter((k) => k.length >= 3);

    for (const kw of keywords) {
      if (t.includes(kw)) {
        puntos += 3;
      } else if (kw.length >= 5 && contienePalabraAproximada(t, [kw], 1)) {
        puntos += 2;
      }
    }

    const stopwords = new Set([
      'como', 'cual', 'cuando', 'donde', 'para', 'tiene', 'tienen', 'hacen',
      'puede', 'puedo', 'sobre', 'esta', 'este', 'cuales', 'cuanto', 'necesito'
    ]);
    const palabrasPreg = normalizarTexto(faq.pregunta || '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !stopwords.has(w));

    for (const w of palabrasPreg) {
      if (t.includes(w)) puntos += 1;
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

function esAperturaConsulta(t) {
  return (
    /^(una|tengo una|queria hacer una|quisiera hacer una|te hago una|le hago una|quiero hacer una|disculpa|perdon|buenas|hola)?\s*(consulta|pregunta|duda|consutla|cosulta|pregutna|pregunata)\b/.test(t) ||
    contienePalabraAproximada(t, ['consulta', 'pregunta', 'averiguar'], 2) && t.split(/\s+/).length <= 4 ||
    /^(quisiera saber|quiero saber|queria saber|necesito ayuda|me ayudas|me puede ayudar|puedes ayudarme|podrias ayudarme|quisiera averiguar|una consultita|consultita)[!.,?\s]*$/.test(t)
  );
}

function construirSugerenciaTemas(negocio) {
  const rubroInfo = obtenerRubro(negocio?.rubroId || '');
  if (rubroInfo?.respuestas?.temas) {
    return rubroInfo.respuestas.temas;
  }
  const temas = [];
  if (Array.isArray(negocio?.productos) && negocio.productos.length > 0) temas.push('precios');
  if (negocio?.horarios || (negocio?.diasHabiles?.length > 0)) temas.push('horarios');
  if (negocio?.direccion || negocio?.mapsUrl || negocio?.ciudad) temas.push('ubicación');
  if (negocio?.mediosPago) temas.push('formas de pago');
  if (negocio?.requisitos) temas.push('requisitos');
  if (temas.length === 0) return '';
  if (temas.length === 1) return temas[0];
  return `${temas.slice(0, -1).join(', ')} o ${temas[temas.length - 1]}`;
}

function responderSegunRubro(negocio, t, formal, conNombre) {
  const rubroId = negocio?.rubroId || '';

  if (rubroId === 'servicios_tecnicos') {
    if (/(sin internet|no tengo internet|no hay internet|se fue (el )?internet|sin wifi|no tengo wifi|sin senal|no tengo senal|no hay senal|lento|cortado|se corta|no funciona|no anda|falla|reclamo|router|wifi|modem|soporte)/.test(t)) {
      return {
        texto: formal
          ? `Lamentamos el inconveniente${conNombre}. Por favor reinicie su equipo unos 30 segundos. Si persiste, indíquenos su nombre de titular y dirección para registrar la visita técnica.`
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
      const lista = formatearProductos(negocio?.productos || []);
      if (lista) {
        return {
          texto: formal ? `Este es nuestro menú disponible:\n${lista}` : `Te paso nuestro menú:\n${lista}`,
          tema: 'precios',
          categoria: 'Interesado'
        };
      }
    }
  }

  if (rubroId === 'comercio') {
    if (/(stock|disponible|hay|queda|talle|color|medida|tenes|tienen)/.test(t)) {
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

  if (rubroId === 'escuela' || rubroId === 'educacion') {
    if (/(uniforme|remera|pantalon|ropa|medidas)/.test(t) && moduloActivo(negocio, 'uniformes')) {
      return {
        texto: formal
          ? `El pedido y las medidas del uniforme se gestionan directamente en Secretaría/Dirección${conNombre}.`
          : `El tema del uniforme y las medidas se coordina en Secretaría/Dirección${conNombre}.`,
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
    /^(turno|cita|reserva|reservar|agendar|hacer pedido|quiero pedir)[!.,?\s]*$/.test(t) ||
    contienePalabraAproximada(t, ['reservar', 'reserva', 'agendar'], 1)
  );
}

/**
 * Motor conversacional genérico mejorado, 100% parametrizado y sin APIs de IA paga.
 * Soporta captura de nombre en contexto, aperturas naturales, tolerancia a errores
 * y flujos adaptados a los 9 rubros de negocio.
 */
export function responderPorNegocio(negocio, textoOriginal, contexto = {}) {
  const t = normalizarTexto(textoOriginal);
  const nombreNegocio = negocio?.nombre || 'nuestro negocio';
  const formal = esFormal(negocio);
  const breve = esBreve(negocio);
  const ultimaRespuesta = contexto.ultimaRespuesta || '';
  const esperandoNombre = Boolean(contexto.esperandoNombre || botPidioNombre(ultimaRespuesta));
  const rubroInfo = obtenerRubro(negocio?.rubroId || '');

  if (!t) return null;

  // 1. Detectar si el cliente nos acaba de decir su nombre (arregla "alexis ortiz" tras "con quien tengo el gusto")
  const nombreExtraido = extraerNombreDeMensaje(textoOriginal, esperandoNombre);
  const nombreActivo = nombreExtraido || (contexto.nombreCliente || '').split(/\s+/)[0] || '';
  const conNombre = nombreActivo ? `, ${nombreActivo}` : '';

  if (nombreExtraido && (esperandoNombre || /^(me llamo|mi nombre es|soy)\b/i.test(textoOriginal.trim()))) {
    const vars = { negocio: nombreNegocio, nombre: nombreExtraido, conNombre: `, ${nombreExtraido}` };
    const plantillasRubro = rubroInfo?.respuestas?.trasNombre;
    const opciones = Array.isArray(plantillasRubro) && plantillasRubro.length > 0
      ? plantillasRubro.map((p) => aplicarPlantilla(p, vars))
      : (formal
          ? [
              `Mucho gusto, ${nombreExtraido}. ¿En qué le puedo ayudar hoy en ${nombreNegocio}?`,
              `Encantado/a, ${nombreExtraido}. ¿Qué consulta tiene?`
            ]
          : [
              `¡Mucho gusto, ${nombreExtraido}! Contame en qué te puedo ayudar.`,
              `¡Un gusto, ${nombreExtraido}! ¿Qué necesitás saber de ${nombreNegocio}?`
            ]);
    return {
      texto: elegirVariante(opciones, ultimaRespuesta),
      tema: 'nombre_recibido',
      categoria: contexto.categoria || 'Interesado',
      nombreExtraido,
      esperandoNombre: false,
      pasoFlujo: ''
    };
  }

  // 2. Solo emojis
  if (esSoloEmojis(textoOriginal)) {
    return {
      texto: elegirVariante(
        formal
          ? [`Gracias por escribirnos${conNombre}. ¿En qué más le puedo ayudar?`, `A las órdenes${conNombre}.`]
          : [`Gracias por escribirnos${conNombre}. ¿En qué más te ayudo?`, `A las órdenes${conNombre}. Decime si necesitás otro dato.`],
        ultimaRespuesta
      ),
      tema: 'emoji',
      categoria: contexto.categoria || 'Interesado',
      nombreExtraido
    };
  }

  // 3. Si estaba en medio de un flujo (turno / visita / pedido / reclamo), capturar los datos enviados
  if (contexto.pasoFlujo) {
    const esReclamo = contexto.pasoFlujo === 'esperando_datos_reclamo';
    const esPedido = contexto.pasoFlujo === 'esperando_datos_pedido';
    const etiqueta = esReclamo ? 'reclamo' : esPedido ? 'pedido' : 'solicitud';
    return {
      texto: formal
        ? `Perfecto${conNombre}, ya registramos los datos de su ${etiqueta}. En breve una persona de ${nombreNegocio} le confirmará por este mismo chat.`
        : `Perfecto${conNombre}, ya anotamos los datos de tu ${etiqueta}. Enseguida alguien de ${nombreNegocio} te confirma por acá.`,
      tema: `${etiqueta}_registrado`,
      categoria: esReclamo ? 'Reclamo / Soporte' : esPedido ? 'Pedido registrado' : 'Turno / Visita solicitada',
      nombreExtraido,
      esperandoNombre: false,
      pasoFlujo: ''
    };
  }

  // 4. Palabras de derivación directa configuradas por el negocio
  if (debeDerivar(t, negocio?.palabrasDerivar || '')) {
    return {
      texto: formal
        ? `Entendido${conNombre}. Ya derivamos su consulta a un responsable de ${nombreNegocio} para atenderle personalmente por este chat.`
        : `Entendido${conNombre}. Enseguida alguien del equipo de ${nombreNegocio} te atiende personalmente por este chat.`,
      tema: 'derivacion',
      categoria: 'Requiere atención humana',
      nombreExtraido
    };
  }

  // 5. Despedidas / agradecimientos (no cortar si viene pegado a una pregunta)
  if (
    /\b(gracias|muchas gracias|mil gracias|te agradezco|le agradezco|chau|chao|adios|hasta luego|nos vemos|genial gracias|okey gracias|ok gracias)\b/.test(t) &&
    t.length < 50 &&
    !/(precio|cuanto|horario|donde|ubicacion|pago|turno|consulta|pregunta)/.test(t)
  ) {
    return {
      texto: elegirVariante(
        formal
          ? [`Gracias a usted${conNombre}. Quedamos a las órdenes en ${nombreNegocio}.`, `Con mucho gusto${conNombre}. Cuando necesite, escriba nuevamente.`]
          : [`¡Gracias a vos${conNombre}! Quedamos a las órdenes en ${nombreNegocio}.`, `De nada${conNombre}. Cualquier otra duda, escribinos nomás.`],
        ultimaRespuesta
      ),
      tema: 'despedida',
      categoria: contexto.categoria || 'Interesado',
      nombreExtraido,
      esperandoNombre: false
    };
  }

  // 6. Saludos puros (espejando "buenos días", "buenas tardes", "buenas noches", "hola", "qué tal" según rubro)
  if (/^(hola+|buenas|buen dia|buenos dias|buenas tardes|buenas noches|holis|hey|que tal|como estas|todo bien|saludos|hola que tal|buenas que tal|hola buen dia|hola buenas tardes|hola buenas noches|hola como estas|buenas como estas)[!.,?\s]*$/.test(t)) {
    if (negocio?.mensajeBienvenida?.trim() && contexto.ultimoTema !== 'saludo') {
      const bienvenida = negocio.mensajeBienvenida.trim();
      return {
        texto: bienvenida,
        tema: 'saludo',
        categoria: 'Interesado',
        nombreExtraido,
        esperandoNombre: botPidioNombre(bienvenida)
      };
    }
    const saludo = espejarSaludo(t);
    const vars = { saludo, negocio: nombreNegocio, nombre: nombreActivo, conNombre };
    const plantillas = nombreActivo
      ? rubroInfo?.respuestas?.saludoConNombre
      : rubroInfo?.respuestas?.saludoSinNombre;

    const opciones = Array.isArray(plantillas) && plantillas.length > 0
      ? plantillas.map((p) => aplicarPlantilla(p, vars))
      : [
          !nombreActivo && !breve
            ? `${saludo}. Bienvenido/a a ${nombreNegocio}. ¿Con quién tengo el gusto?`
            : `${saludo}${conNombre}. ¿En qué te puedo ayudar hoy en ${nombreNegocio}?`
        ];

    const respuestaSaludo = elegirVariante(opciones, ultimaRespuesta);
    return {
      texto: respuestaSaludo,
      tema: 'saludo',
      categoria: 'Interesado',
      nombreExtraido,
      esperandoNombre: botPidioNombre(respuestaSaludo)
    };
  }

  // 7. Apertura de consulta ("una consulta", "una consutla", "tengo una pregunta", etc.) según rubro
  if (esAperturaConsulta(t)) {
    const vars = { negocio: nombreNegocio, nombre: nombreActivo, conNombre };
    const plantillas = rubroInfo?.respuestas?.aperturaConsulta;
    const opciones = Array.isArray(plantillas) && plantillas.length > 0
      ? plantillas.map((p) => aplicarPlantilla(p, vars))
      : (formal
          ? [`Por supuesto${conNombre}, dígame su consulta.`, `Con mucho gusto${conNombre}, ¿en qué le puedo ayudar?`]
          : [`¡Claro${conNombre}! Decime tu consulta.`, `¡Con gusto${conNombre}! Contame qué necesitás saber.`]);
    return {
      texto: elegirVariante(opciones, ultimaRespuesta),
      tema: 'apertura_consulta',
      categoria: contexto.categoria || 'Interesado',
      nombreExtraido,
      esperandoNombre: false
    };
  }

  // 8. Quién habla / ¿sos un bot?
  if (/(quien habla|con quien hablo|sos un bot|eres un bot|es un bot|sos ia|persona o bot|automatico)/.test(t)) {
    return {
      texto: formal
        ? `Le atiende el asistente de ${nombreNegocio}${conNombre}. Si necesita atención personalizada, con gusto le derivamos a un asesor.`
        : `Te atiende el asistente de ${nombreNegocio}${conNombre}. Si preferís hablar con una persona, decime y te paso.`,
      tema: 'identidad',
      categoria: contexto.categoria || 'Interesado',
      nombreExtraido
    };
  }

  // 9. Solicitud explícita de humano / dueño
  if (/(hablar con (alguien|una persona|un asesor|el dueno|la duena|direccion|encargado|secretaria)|persona real|atencion personal|asesor humano)/.test(t)) {
    const tel = negocio?.telefonoContacto ? ` También puede comunicarse al ${negocio.telefonoContacto}.` : '';
    return {
      texto: formal
        ? `Por supuesto${conNombre}. En un momento un representante de ${nombreNegocio} le responderá por aquí.${tel}`
        : `Claro${conNombre}. Enseguida una persona de ${nombreNegocio} te responde por acá.${tel}`,
      tema: 'humano',
      categoria: 'Requiere atención humana',
      nombreExtraido
    };
  }

  // 10. Preguntas frecuentes personalizadas del negocio (prioridad alta)
  const faq = buscarFaqPersonalizada(t, negocio?.faqs || []);
  if (faq) {
    return {
      texto: faq.respuesta.trim(),
      tema: 'faq',
      categoria: 'Interesado',
      nombreExtraido
    };
  }

  // 11. Reglas específicas por rubro
  const respRubro = responderSegunRubro(negocio, t, formal, conNombre);
  if (respRubro) {
    return { ...respRubro, nombreExtraido };
  }

  // 12. Ubicación / dirección / Maps
  if (
    /(ubicacion|donde quedan|donde estan|direccion|como llegar|mapa|maps|zona|ciudad|barrio|local)/.test(t) ||
    contienePalabraAproximada(t, ['ubicacion', 'direccion', 'mapa'], 2)
  ) {
    const partes = [];
    if (negocio?.direccion) partes.push(`Estamos en ${negocio.direccion}.`);
    else if (negocio?.ciudad) partes.push(`Estamos en ${negocio.ciudad}.`);
    if (negocio?.mapsUrl) partes.push(`Google Maps: ${negocio.mapsUrl}`);
    if (partes.length > 0) {
      return {
        texto: partes.join('\n'),
        tema: 'ubicacion',
        categoria: 'Interesado',
        nombreExtraido
      };
    }
  }

  // 13. Horarios y días hábiles (prioriza horario específico del grado/curso/servicio si lo mencionan!)
  if (
    !/(cuanto sale|cuanto cuesta|precio|costo|valor)/.test(t) &&
    (/(horario|hora|abren|cierran|atienden|dias habiles|que dias|de que hora|hasta que hora|a que hora|hora de entrada|hora de salida|entra|fin de semana|sabado|domingo|turno manana|turno tarde|turno noche)/.test(t) ||
      contienePalabraAproximada(t, ['horario', 'horarios', 'atienden'], 1))
  ) {
    const prodHor = buscarProductoEspecifico(t, negocio?.productos || []);
    if (prodHor) {
      const th = formatearTurnoHorario(prodHor);
      if (th) {
        return {
          texto: `${prodHor.nombre}: ${th}.`,
          tema: 'horarios',
          categoria: 'Interesado',
          nombreExtraido
        };
      }
    }
    const infoHorarios = formatearHorarios(negocio);
    if (infoHorarios) {
      return {
        texto: formal
          ? `Nuestro horario de atención es: ${infoHorarios}`
          : `Atendemos en estos horarios: ${infoHorarios}`,
        tema: 'horarios',
        categoria: 'Interesado',
        nombreExtraido
      };
    }
  }

  // 14. Formas de pago / transferencia / alias
  if (
    /(pago|pagar|transferencia|alias|banco|cuenta|efectivo|tarjeta|giro|abonar|como pago)/.test(t) ||
    contienePalabraAproximada(t, ['transferencia', 'efectivo', 'tarjeta'], 2)
  ) {
    if (negocio?.mediosPago?.trim()) {
      return {
        texto: formal
          ? `Estos son nuestros medios de pago:\n${negocio.mediosPago.trim()}`
          : `Podés abonar por estos medios:\n${negocio.mediosPago.trim()}`,
        tema: 'pagos',
        categoria: 'Muy interesado',
        nombreExtraido
      };
    }
  }

  // 15. Envíos / delivery
  if (
    /(envio|envian|delivery|domicilio|entrega|entregan|retiro|retirar|hacen envios)/.test(t) ||
    contienePalabraAproximada(t, ['delivery', 'envios'], 2)
  ) {
    if (negocio?.envios?.trim()) {
      return {
        texto: negocio.envios.trim(),
        tema: 'envios',
        categoria: 'Muy interesado',
        nombreExtraido
      };
    }
  }

  // 16. Inicio de turno / reserva / pedido / visita
  if (esInicioReservaOTurno(t)) {
    const flujo = rubroInfo?.flujoReserva || 'turno';
    if (flujo === 'pedido') {
      return {
        texto: formal
          ? `Con gusto tomamos su pedido${conNombre}. Indíquenos qué producto desea, su dirección y medio de pago.`
          : `¡Genial${conNombre}! Decime qué querés pedir, tu dirección y cómo vas a abonar.`,
        tema: 'iniciar_pedido',
        categoria: 'Muy interesado',
        nombreExtraido,
        pasoFlujo: 'esperando_datos_pedido'
      };
    }
    if (flujo === 'visita') {
      return {
        texto: formal
          ? `Con mucho gusto coordinamos su visita${conNombre}. ¿Qué día y en qué turno (mañana o tarde) le quedaría cómodo?`
          : `¡Qué bueno${conNombre}! ¿Qué día y turno (mañana o tarde) te queda cómodo pasar?`,
        tema: 'iniciar_visita',
        categoria: 'Muy interesado',
        nombreExtraido,
        pasoFlujo: 'esperando_datos_visita'
      };
    }
    return {
      texto: formal
        ? `Con gusto reservamos su turno${conNombre}. Indíquenos el servicio, día y horario de preferencia.`
        : `¡Dale${conNombre}! Decime para qué servicio, día y hora te gustaría reservar.`,
      tema: 'iniciar_turno',
      categoria: 'Muy interesado',
      nombreExtraido,
      pasoFlujo: 'esperando_datos_turno'
    };
  }

  // 17. Requisitos / inscripción / documentos
  if (
    /(requisito|requisitos|inscrib|matricula|documentos|que necesito|como hago para|pasos)/.test(t) ||
    contienePalabraAproximada(t, ['requisito', 'requisitos', 'inscripcion', 'matricula'], 2)
  ) {
    if (negocio?.requisitos?.trim()) {
      return {
        texto: formal
          ? `Para avanzar necesita:\n${negocio.requisitos.trim()}`
          : `Para avanzar necesitás:\n${negocio.requisitos.trim()}`,
        tema: 'requisitos',
        categoria: 'Muy interesado',
        nombreExtraido
      };
    }
  }

  // 18. Producto específico antes de listar todo el catálogo (incluye turno y horario!)
  const productoMatch = buscarProductoEspecifico(t, negocio?.productos || []);
  if (productoMatch) {
    const precioFmt = formatearGs(productoMatch.precio) || 'consultar precio';
    const th = formatearTurnoHorario(productoMatch);
    const meta = [th, productoMatch.descripcion].filter(Boolean).join(' • ');
    const detalle = meta ? ` (${meta})` : '';
    return {
      texto: `${productoMatch.nombre}${detalle}: ${precioFmt}.`,
      tema: 'producto',
      categoria: 'Muy interesado',
      nombreExtraido
    };
  }

  // 19. Precios / catálogo / qué ofrecen
  if (
    /(precio|precios|cuanto|costo|costos|cuesta|sale|valor|tarifa|presupuesto|catalogo|lista|productos|servicios|que venden|que ofrecen|cuota|mensualidad|arancel|info|informacion)/.test(t) ||
    contienePalabraAproximada(t, ['precio', 'precios', 'catalogo', 'servicio', 'producto', 'cuota'], 1)
  ) {
    const lista = formatearProductos(negocio?.productos || []);
    if (lista) {
      return {
        texto: formal
          ? `Estos son nuestros precios y servicios principales:\n${lista}`
          : `Te paso nuestros precios principales:\n${lista}`,
        tema: 'precios',
        categoria: 'Interesado',
        nombreExtraido
      };
    }
    if (negocio?.descripcion?.trim()) {
      return {
        texto: negocio.descripcion.trim(),
        tema: 'descripcion',
        categoria: 'Interesado',
        nombreExtraido
      };
    }
  }

  // 20. Objeciones y respuestas cortas ("lo voy a pensar", "ahora no", "si", "dale", "ok")
  if (/(lo voy a pensar|despues te aviso|mas adelante|por ahora no|todavia no|solo averiguo|solo queria saber|no gracias)/.test(t)) {
    return {
      texto: formal
        ? `No hay problema${conNombre}. Cuando guste estamos a las órdenes en ${nombreNegocio}.`
        : `Sin problema${conNombre}, tomate tu tiempo. Cuando necesites, escribinos nomás.`,
      tema: 'objecion',
      categoria: 'Interesado',
      nombreExtraido
    };
  }

  if (/^(si+|sip|dale|ok|okey|okay|bueno|perfecto|claro|me interesa|quiero|genial|excelente|buenisimo|listo|entendido|esta bien)[!.,\s]*$/.test(t)) {
    if (contexto.ultimoTema === 'precios' || contexto.ultimoTema === 'producto') {
      return {
        texto: negocio?.requisitos?.trim()
          ? (formal ? `Perfecto${conNombre}. Para avanzar necesita:\n${negocio.requisitos.trim()}` : `Buenísimo${conNombre}. Para avanzar necesitás:\n${negocio.requisitos.trim()}`)
          : (formal ? `Perfecto${conNombre}. ¿Desea conocer las formas de pago o los horarios?` : `Genial${conNombre}. ¿Querés que te pase las formas de pago o los horarios?`),
        tema: 'seguimiento',
        categoria: 'Muy interesado',
        nombreExtraido
      };
    }
    const sugerencia = construirSugerenciaTemas(negocio);
    return {
      texto: formal
        ? `Perfecto${conNombre}.${sugerencia ? ` ¿Sobre qué necesita información (${sugerencia})?` : ' ¿Qué consulta tiene?'}`
        : `Dale${conNombre}.${sugerencia ? ` Contame si querés saber sobre ${sugerencia}.` : ' Contame qué necesitás saber.'}`,
      tema: 'seguimiento',
      categoria: 'Interesado',
      nombreExtraido
    };
  }

  // 21. Fallback inteligente y variado (no repetir siempre la misma frase)
  const sugerencia = construirSugerenciaTemas(negocio);
  const opcionesFallback = negocio?.mensajeFallback?.trim()
    ? [
        negocio.mensajeFallback.trim(),
        sugerencia
          ? (formal
              ? `Enseguida alguien de ${nombreNegocio} le confirma ese punto${conNombre}. Mientras tanto, puedo ayudarle con ${sugerencia}.`
              : `Enseguida alguien de ${nombreNegocio} te responde ese punto${conNombre}. Mientras tanto te puedo pasar ${sugerencia}.`)
          : negocio.mensajeFallback.trim()
      ]
    : [
        formal
          ? `Con gusto le ayudamos${conNombre}.${sugerencia ? ` Puedo brindarle información sobre ${sugerencia};` : ''} si es otra consulta, en breve una persona de ${nombreNegocio} le responde por aquí.`
          : `Con gusto${conNombre}.${sugerencia ? ` Te puedo ayudar con ${sugerencia};` : ''} si es algo puntual, enseguida alguien de ${nombreNegocio} te responde por acá.`,
        formal
          ? `No llegué a captar bien esa consulta${conNombre}. ¿Podría detallarme un poco más o indicarme si busca ${sugerencia || 'precios u horarios'}?`
          : `No te terminé de entender esa parte${conNombre}. ¿Me contás un poco más o querés ver ${sugerencia || 'precios u horarios'}?`
      ];

  return {
    texto: elegirVariante(opcionesFallback, ultimaRespuesta),
    tema: 'fallback',
    categoria: contexto.categoria || 'Interesado',
    nombreExtraido
  };
}

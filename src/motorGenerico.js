import {
  contienePalabraAproximada,
  elegirVariante,
  esSoloEmojis,
  normalizarTexto
} from '../respuestas.js';

function saludoPorHora() {
  const hora = new Date().getHours();
  if (hora >= 5 && hora < 12) return 'Buenos días';
  if (hora >= 12 && hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function esFormal(negocio) {
  return negocio?.tono === 'formal';
}

function formatearProductos(productos = []) {
  const validos = (Array.isArray(productos) ? productos : []).filter((p) => p?.nombre || p?.precio);
  if (validos.length === 0) return '';
  return validos
    .map((p) => {
      const partes = [p.nombre, p.precio].filter(Boolean).join(': ');
      return p.descripcion ? `- ${partes} (${p.descripcion})` : `- ${partes}`;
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

function buscarProductoEspecifico(t, productos = []) {
  let mejor = null;
  let mejorScore = 0;

  for (const p of productos) {
    const nombreNorm = normalizarTexto(p?.nombre || '');
    if (!nombreNorm) continue;
    const palabras = nombreNorm
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3);

    if (palabras.length === 0) continue;

    let hits = 0;
    for (const w of palabras) {
      if (t.includes(w) || (w.length >= 5 && contienePalabraAproximada(t, [w], 1))) {
        hits++;
      }
    }

    const score = hits / palabras.length;
    if (hits >= 1 && score > mejorScore && (hits >= 2 || score >= 0.5 || t.includes(nombreNorm))) {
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

    const palabrasPreg = normalizarTexto(faq.pregunta || '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !['como', 'cual', 'cuando', 'donde', 'para', 'tiene', 'tienen', 'hacen', 'puede', 'puedo', 'sobre'].includes(w));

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

  for (const p of lista) {
    if (t.includes(p)) return true;
  }
  return false;
}

/**
 * Motor conversacional genérico 100% local/parametrizado (sin APIs de IA paga).
 * Funciona para cualquier negocio o institución usando los datos cargados en Firestore.
 */
export function responderPorNegocio(negocio, textoOriginal, contexto = {}) {
  const t = normalizarTexto(textoOriginal);
  const nombreNegocio = negocio?.nombre || 'nuestro negocio';
  const formal = esFormal(negocio);
  const ultimaRespuesta = contexto.ultimaRespuesta || '';
  const nombreCliente = contexto.nombreCliente ? `, ${contexto.nombreCliente.split(/\s+/)[0]}` : '';

  const fallback =
    negocio?.mensajeFallback?.trim() ||
    (formal
      ? `Con gusto le ayudamos. En breve una persona de ${nombreNegocio} le responderá esa consulta por este mismo chat.`
      : `Con gusto${nombreCliente}. Enseguida una persona de ${nombreNegocio} te responde ese punto por este mismo chat.`);

  if (!t) return null;

  // Solo emojis
  if (esSoloEmojis(textoOriginal)) {
    return {
      texto: elegirVariante(
        formal
          ? ['Gracias por escribirnos. ¿En qué más le puedo ayudar?', 'A las órdenes. Si tiene otra consulta, escriba con confianza.']
          : ['Gracias por escribirnos. ¿En qué más te puedo ayudar?', 'A las órdenes. Decime si necesitás algún otro dato.'],
        ultimaRespuesta
      ),
      tema: 'emoji',
      categoria: 'Interesado'
    };
  }

  // Palabras de derivación directa configuradas por el negocio
  if (debeDerivar(t, negocio?.palabrasDerivar || '')) {
    return {
      texto: formal
        ? `Entendido${nombreCliente}. Ya derivamos su consulta a un responsable de ${nombreNegocio} para atenderle personalmente por este chat.`
        : `Entendido${nombreCliente}. Enseguida alguien del equipo de ${nombreNegocio} te atiende personalmente por este chat.`,
      tema: 'derivacion',
      categoria: 'Requiere atención humana'
    };
  }

  // Preguntas frecuentes personalizadas del negocio (prioridad alta)
  const faq = buscarFaqPersonalizada(t, negocio?.faqs || []);
  if (faq) {
    return {
      texto: faq.respuesta.trim(),
      tema: 'faq',
      categoria: 'Interesado'
    };
  }

  // Despedidas / agradecimientos
  if (/\b(gracias|muchas gracias|mil gracias|te agradezco|le agradezco|chau|chao|adios|hasta luego|nos vemos)\b/.test(t) && t.length < 45) {
    return {
      texto: elegirVariante(
        formal
          ? [`Gracias a usted${nombreCliente}. Quedamos a las órdenes en ${nombreNegocio}.`, `Con mucho gusto${nombreCliente}. Cuando necesite, escriba nuevamente.`]
          : [`Gracias a vos${nombreCliente}. Quedamos a las órdenes en ${nombreNegocio}.`, `De nada${nombreCliente}. Cualquier otra duda, escribinos nomás.`],
        ultimaRespuesta
      ),
      tema: 'despedida',
      categoria: contexto.categoria || 'Interesado'
    };
  }

  // Saludos puros
  if (/^(hola+|buenas|buen dia|buenos dias|buenas tardes|buenas noches|holis|hey|que tal|como estas|saludos)[!.,?\s]*$/.test(t)) {
    if (negocio?.mensajeBienvenida?.trim()) {
      return {
        texto: negocio.mensajeBienvenida.trim(),
        tema: 'saludo',
        categoria: 'Interesado'
      };
    }
    const saludo = saludoPorHora();
    return {
      texto: elegirVariante(
        formal
          ? [`${saludo}${nombreCliente}. Bienvenido/a a ${nombreNegocio}. ¿En qué le puedo ayudar hoy?`, `Hola${nombreCliente}, gracias por comunicarse con ${nombreNegocio}. ¿Qué consulta tiene?`]
          : [`${saludo}${nombreCliente}! Bienvenido/a a ${nombreNegocio}. ¿En qué te puedo ayudar hoy?`, `Hola${nombreCliente}, qué gusto saludarte. ¿Qué necesitas saber de ${nombreNegocio}?`],
        ultimaRespuesta
      ),
      tema: 'saludo',
      categoria: 'Interesado'
    };
  }

  // Solicitud explícita de hablar con un humano / dueño
  if (
    /(hablar con (alguien|una persona|un asesor|el dueno|la duena|direccion|encargado)|persona real|atencion personal|asesor humano)/.test(t)
  ) {
    const tel = negocio?.telefonoContacto ? ` También puede comunicarse al ${negocio.telefonoContacto}.` : '';
    return {
      texto: formal
        ? `Por supuesto${nombreCliente}. En un momento un representante de ${nombreNegocio} le responderá por aquí.${tel}`
        : `Claro${nombreCliente}. Enseguida una persona de ${nombreNegocio} te responde por acá.${tel}`,
      tema: 'humano',
      categoria: 'Requiere atención humana'
    };
  }

  // Ubicación / dirección / Google Maps
  if (
    /(ubicacion|donde quedan|donde estan|direccion|como llegar|mapa|maps|zona|ciudad|barrio|local)/.test(t) ||
    contienePalabraAproximada(t, ['ubicacion', 'direccion', 'mapa'], 1)
  ) {
    const partes = [];
    if (negocio?.direccion) partes.push(`Estamos en ${negocio.direccion}.`);
    else if (negocio?.ciudad) partes.push(`Estamos en ${negocio.ciudad}.`);
    if (negocio?.mapsUrl) partes.push(`Ubicación en Google Maps: ${negocio.mapsUrl}`);

    if (partes.length > 0) {
      return {
        texto: partes.join('\n'),
        tema: 'ubicacion',
        categoria: 'Interesado'
      };
    }
  }

  // Horarios y días hábiles
  if (
    /(horario|hora|abren|cierran|atienden|dias habiles|que dias|de que hora|hasta que hora|turno|fin de semana|sabado|domingo)/.test(t) ||
    contienePalabraAproximada(t, ['horario', 'horarios', 'atienden'], 1)
  ) {
    const infoHorarios = formatearHorarios(negocio);
    if (infoHorarios) {
      return {
        texto: formal
          ? `Nuestro horario de atención es: ${infoHorarios}`
          : `Atendemos en estos horarios: ${infoHorarios}`,
        tema: 'horarios',
        categoria: 'Interesado'
      };
    }
  }

  // Formas de pago / transferencia / alias
  if (
    /(pago|pagar|transferencia|alias|banco|cuenta|efectivo|tarjeta|qr|giro|abonar|como pago)/.test(t) ||
    contienePalabraAproximada(t, ['transferencia', 'efectivo', 'tarjeta'], 2)
  ) {
    if (negocio?.mediosPago?.trim()) {
      return {
        texto: formal
          ? `Estos son nuestros medios de pago:\n${negocio.mediosPago.trim()}`
          : `Podés abonar por estos medios:\n${negocio.mediosPago.trim()}`,
        tema: 'pagos',
        categoria: 'Muy interesado'
      };
    }
  }

  // Envíos / delivery
  if (
    /(envio|envian|delivery|domicilio|entrega|entregan|retiro|retirar|hacen envios)/.test(t) ||
    contienePalabraAproximada(t, ['delivery', 'envios'], 1)
  ) {
    if (negocio?.envios?.trim()) {
      return {
        texto: negocio.envios.trim(),
        tema: 'envios',
        categoria: 'Muy interesado'
      };
    }
  }

  // Requisitos / inscripción / cómo comprar o reservar
  if (
    /(requisito|requisitos|inscrib|matricula|reservar|reserva|agendar|turno|cita|comprar|pedido|como hago|documentos|que necesito)/.test(t) ||
    contienePalabraAproximada(t, ['requisito', 'requisitos', 'inscripcion', 'reservar'], 2)
  ) {
    if (negocio?.requisitos?.trim()) {
      return {
        texto: formal
          ? `Para avanzar necesita:\n${negocio.requisitos.trim()}`
          : `Para avanzar necesitás:\n${negocio.requisitos.trim()}`,
        tema: 'requisitos',
        categoria: 'Muy interesado'
      };
    }
  }

  // Producto específico antes de listar todo el catálogo
  const productoMatch = buscarProductoEspecifico(t, negocio?.productos || []);
  if (productoMatch) {
    const detalle = productoMatch.descripcion ? ` (${productoMatch.descripcion})` : '';
    return {
      texto: `${productoMatch.nombre}: ${productoMatch.precio || 'consultar precio'}${detalle}.`,
      tema: 'producto',
      categoria: 'Muy interesado'
    };
  }

  // Precios / catálogo / qué venden
  if (
    /(precio|precios|cuanto|costo|costos|valor|tarifa|presupuesto|catalogo|lista|productos|servicios|que venden|que ofrecen|cuota|mensualidad|info|informacion)/.test(t) ||
    contienePalabraAproximada(t, ['precio', 'precios', 'catalogo', 'servicio', 'producto'], 1)
  ) {
    const lista = formatearProductos(negocio?.productos || []);
    if (lista) {
      return {
        texto: formal
          ? `Estos son nuestros precios y servicios principales:\n${lista}`
          : `Te paso nuestros precios y servicios principales:\n${lista}`,
        tema: 'precios',
        categoria: 'Interesado'
      };
    }
    if (negocio?.descripcion?.trim()) {
      return {
        texto: negocio.descripcion.trim(),
        tema: 'descripcion',
        categoria: 'Interesado'
      };
    }
  }

  // Confirmación breve según el último tema
  if (/^(si|sip|dale|ok|okay|bueno|perfecto|claro|me interesa|quiero|genial)[!.,\s]*$/.test(t)) {
    if (contexto.ultimoTema === 'precios' || contexto.ultimoTema === 'producto') {
      return {
        texto: negocio?.requisitos?.trim()
          ? (formal ? `Perfecto. Estos son los pasos/requisitos:\n${negocio.requisitos.trim()}` : `Buenísimo. Para avanzar necesitás:\n${negocio.requisitos.trim()}`)
          : (formal ? 'Perfecto. ¿Desea recibir los medios de pago o conocer nuestros horarios?' : 'Genial. ¿Querés que te pase las formas de pago o los horarios?'),
        tema: 'seguimiento',
        categoria: 'Muy interesado'
      };
    }
    return {
      texto: formal
        ? 'Perfecto. ¿Sobre qué producto, horario o dato le gustaría consultar?'
        : 'Genial. Contame qué dato puntual necesitás (precios, horarios, ubicación o medios de pago).',
      tema: 'seguimiento',
      categoria: 'Interesado'
    };
  }

  // Fallback limpio (sin inventar datos)
  return {
    texto: fallback,
    tema: 'fallback',
    categoria: contexto.categoria || 'Interesado'
  };
}

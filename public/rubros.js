// ============================================================
// CATÁLOGO COMPARTIDO DE 9 RUBROS, MÓDULOS Y PLANTILLAS
// Usado tanto por el panel web (public/panel.html) como por
// el motor conversacional (src/motorGenerico.js).
// ============================================================

export const RUBROS = {
  educacion: {
    id: 'educacion',
    nombre: 'Colegios, escuelas, institutos y universidades',
    resumen: 'Inscripciones, aranceles, horarios',
    modulos: [
      { id: 'inscripciones', label: 'Inscripciones y fechas', default: true },
      { id: 'aranceles', label: 'Matrícula y cuotas (Gs)', default: true },
      { id: 'horarios', label: 'Horarios y turnos', default: true },
      { id: 'requisitos', label: 'Requisitos y documentos', default: true },
      { id: 'uniformes', label: 'Uniformes', default: false },
      { id: 'visitas', label: 'Agendar visitas / entrevistas', default: true },
      { id: 'pagos', label: 'Transferencia / Alias', default: true }
    ],
    productosSugeridos: [
      { nombre: 'Matrícula', precio: 100000, descripcion: 'Pago único anual' },
      { nombre: 'Cuota mensual', precio: 200000, descripcion: 'Lunes a viernes' },
      { nombre: 'Turno mañana', precio: 200000, descripcion: '07:00 a 11:00 hs' },
      { nombre: 'Turno tarde', precio: 200000, descripcion: '13:00 a 17:00 hs' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Cuándo abren inscripciones e inician clases?',
        keywords: 'inscripcion, inscripciones, cuando empiezan, inicio clases, fecha, comienzo, ciclo',
        respuesta: 'Las inscripciones ya se encuentran habilitadas. Consultanos disponibilidad para el nivel o curso de tu interés.'
      },
      {
        pregunta: '¿Cómo es el uniforme?',
        keywords: 'uniforme, ropa, remera, pantalon, medidas',
        respuesta: 'El uniforme se coordina directamente en Secretaría durante la primera semana de clases.'
      }
    ],
    requisitosDefault: '1) Fotocopia de CI del alumno/a. 2) Partida de nacimiento. 3) CI de los tutores. 4) Formulario de inscripción. 5) Abono de matrícula.',
    flujoReserva: 'visita',
    respuestas: {
      saludoSinNombre: [
        '¡{saludo}! Gracias por escribir a {negocio}. ¿Con quién tengo el gusto?',
        '¡{saludo}! Bienvenido/a a {negocio}. ¿Para qué grado, nivel o curso estás consultando?'
      ],
      saludoConNombre: [
        '¡{saludo}{conNombre}! ¿En qué te ayudamos hoy en {negocio}?',
        '¡{saludo}{conNombre}! ¿Consultás por inscripciones, aranceles o turnos?'
      ],
      trasNombre: [
        '¡Mucho gusto, {nombre}! ¿Para qué grado, nivel o curso estás buscando lugar?',
        '¡Qué bueno conocerte, {nombre}! ¿Querés info de inscripciones, aranceles u horarios?'
      ],
      aperturaConsulta: [
        '¡Claro{conNombre}! Contame, ¿para qué nivel o curso necesitás información?',
        '¡Con gusto{conNombre}! Decime qué duda tenés sobre {negocio}.'
      ],
      temas: 'inscripciones, aranceles, horarios o requisitos'
    }
  },

  clinica: {
    id: 'clinica',
    nombre: 'Clínicas, consultorios, odontólogos y laboratorios',
    resumen: 'Turnos, recordatorios, preparación para estudios',
    modulos: [
      { id: 'turnos', label: 'Agendar / cambiar turnos', default: true },
      { id: 'recordatorios', label: 'Recordatorios de cita', default: true },
      { id: 'estudios', label: 'Preparación para estudios', default: true },
      { id: 'especialidades', label: 'Especialidades y aranceles', default: true },
      { id: 'seguros', label: 'Seguros médicos / obras sociales', default: false },
      { id: 'urgencias', label: 'Info de urgencias', default: false },
      { id: 'pagos', label: 'Medios de pago', default: true }
    ],
    productosSugeridos: [
      { nombre: 'Consulta general', precio: 150000, descripcion: 'Con turno previo' },
      { nombre: 'Consulta odontológica', precio: 120000, descripcion: 'Evaluación inicial' },
      { nombre: 'Limpieza dental', precio: 180000, descripcion: 'Sesión completa' },
      { nombre: 'Análisis de rutina', precio: 100000, descripcion: 'En ayunas' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Qué preparación se necesita para los estudios?',
        keywords: 'preparacion, ayunas, ayuno, estudio, analisis, laboratorio, resultado, resultados',
        respuesta: 'Para análisis de sangre en general se requiere de 8 a 12 horas de ayuno. Decinos qué estudio te indicaron y te confirmamos la preparación exacta.'
      },
      {
        pregunta: '¿Trabajan con seguro médico?',
        keywords: 'seguro, obra social, cobertura, ips, medicina prepaga',
        respuesta: 'Consultanos tu seguro médico o prepaga para confirmarte la cobertura disponible en la especialidad que necesitás.'
      }
    ],
    requisitosDefault: 'Nombre completo del paciente, número de CI, especialidad o estudio y día/turno preferido.',
    flujoReserva: 'turno',
    respuestas: {
      saludoSinNombre: [
        '{saludo}. Bienvenido/a a {negocio}. ¿Con quién tengo el gusto?',
        '{saludo}. En {negocio} estamos para atenderle. ¿Busca agendar un turno o consultar por un estudio?'
      ],
      saludoConNombre: [
        '{saludo}{conNombre}. ¿Necesita agendar un turno, consultar estudios o aranceles?',
        '{saludo}{conNombre}. ¿En qué especialidad le podemos ayudar hoy?'
      ],
      trasNombre: [
        'Mucho gusto, {nombre}. ¿Buscás agendar un turno, consultar estudios o aranceles?',
        'Un gusto, {nombre}. Contanos para qué especialidad o estudio necesitás atención.'
      ],
      aperturaConsulta: [
        'Por supuesto{conNombre}. ¿Su consulta es sobre turnos, preparación para estudios o aranceles?',
        'Con gusto{conNombre}. Decinos qué especialidad o estudio necesitás consultar.'
      ],
      temas: 'turnos, estudios, especialidades o aranceles'
    }
  },

  restaurante: {
    id: 'restaurante',
    nombre: 'Restaurantes y delivery',
    resumen: 'Menú, pedidos, estado del envío',
    modulos: [
      { id: 'menu', label: 'Menú y precios (Gs)', default: true },
      { id: 'pedidos', label: 'Tomar pedidos', default: true },
      { id: 'delivery', label: 'Delivery y zonas', default: true },
      { id: 'estado_envio', label: 'Estado del envío', default: true },
      { id: 'reservas', label: 'Reservas de mesa', default: false },
      { id: 'promos', label: 'Promos / combos del día', default: true },
      { id: 'pagos', label: 'Transferencia / efectivo / POS', default: true }
    ],
    productosSugeridos: [
      { nombre: 'Menú ejecutivo', precio: 35000, descripcion: 'Almuerzo del día' },
      { nombre: 'Hamburguesa completa', precio: 30000, descripcion: 'Con papas fritas' },
      { nombre: 'Pizza grande', precio: 65000, descripcion: '8 porciones' },
      { nombre: 'Costo de delivery', precio: 10000, descripcion: 'Según zona' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Cómo va mi pedido / cuánto tarda el delivery?',
        keywords: 'estado, pedido, demora, tarda, cuanto falta, en camino, llego, envio',
        respuesta: 'El tiempo estimado de entrega suele ser de 30 a 45 minutos según la zona. Si ya hiciste tu pedido, decinos tu nombre y verificamos el estado al instante.'
      },
      {
        pregunta: '¿Tienen combos o promos?',
        keywords: 'promo, promocion, combo, oferta, menu del dia',
        respuesta: 'Consultanos por las promos vigentes del día y armamos tu pedido enseguida.'
      }
    ],
    requisitosDefault: 'Detalle del pedido, dirección o ubicación de Maps, nombre y medio de pago (si pagás con efectivo indicá si necesitás vuelto).',
    flujoReserva: 'pedido',
    respuestas: {
      saludoSinNombre: [
        '¡{saludo}! Qué bueno saludarte en {negocio}. ¿Con quién tengo el gusto?',
        '¡{saludo}! Bienvenido/a a {negocio}. ¿Te paso el menú o ya sabés qué querés pedir?'
      ],
      saludoConNombre: [
        '¡{saludo}{conNombre}! ¿Qué te gustaría pedir hoy?',
        '¡{saludo}{conNombre}! ¿Querés ver el menú, consultar delivery o ver tu pedido?'
      ],
      trasNombre: [
        '¡Qué tal, {nombre}! ¿Te paso el menú o ya sabés qué querés pedir?',
        '¡Un gusto, {nombre}! ¿Querés hacer un pedido o consultar una promo?'
      ],
      aperturaConsulta: [
        '¡Decime{conNombre}! ¿Querés consultar el menú, zonas de delivery o tu pedido?',
        '¡Claro{conNombre}! ¿Qué te gustaría saber o pedir hoy?'
      ],
      temas: 'menú, promos, delivery o estado de tu pedido'
    }
  },

  inmobiliaria: {
    id: 'inmobiliaria',
    nombre: 'Inmobiliarias y loteadoras',
    resumen: 'Filtrar interesados, fichas, agendar visitas',
    modulos: [
      { id: 'filtro', label: 'Filtrar compra / alquiler / lote', default: true },
      { id: 'fichas', label: 'Precios, cuotas y fichas', default: true },
      { id: 'visitas', label: 'Agendar visitas', default: true },
      { id: 'financiacion', label: 'Financiación y entrega', default: true },
      { id: 'requisitos', label: 'Requisitos para reservar', default: true },
      { id: 'ubicacion', label: 'Ubicación de propiedades', default: true }
    ],
    productosSugeridos: [
      { nombre: 'Lote en cuotas', precio: 550000, descripcion: 'Cuota mensual desde' },
      { nombre: 'Alquiler departamento', precio: 1800000, descripcion: 'Mensual' },
      { nombre: 'Entrega inicial', precio: 5000000, descripcion: 'Financiación propia' },
      { nombre: 'Casa en venta', precio: 350000000, descripcion: 'Consultar ficha' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Cómo funciona la financiación?',
        keywords: 'financian, financiacion, cuotas, entrega, credito, plazo, requisitos',
        respuesta: 'Contamos con planes en cuotas y financiación. Decinos qué propiedad o zona te interesa y si buscás compra o alquiler para pasarte la ficha.'
      }
    ],
    requisitosDefault: 'CI vigente, comprobante de ingresos o referencia laboral, y reserva según la propiedad elegida.',
    flujoReserva: 'visita',
    respuestas: {
      saludoSinNombre: [
        '{saludo}. Bienvenido/a a {negocio}. ¿Con quién tengo el gusto?',
        '{saludo}. Gracias por contactar a {negocio}. ¿Buscás comprar, alquilar o ver lotes en cuotas?'
      ],
      saludoConNombre: [
        '{saludo}{conNombre}. ¿Buscás alguna zona o propiedad en particular?',
        '{saludo}{conNombre}. ¿Te interesa compra, alquiler o financiación de lotes?'
      ],
      trasNombre: [
        'Mucho gusto, {nombre}. ¿Buscás comprar, alquilar o ver lotes en cuotas?',
        'Un gusto, {nombre}. Decime qué zona o tipo de propiedad te interesa.'
      ],
      aperturaConsulta: [
        '¡Claro{conNombre}! ¿Consultás por una propiedad, lote en cuotas o querés agendar visita?',
        'Por supuesto{conNombre}. Contame qué tipo de inmueble o zona estás buscando.'
      ],
      temas: 'propiedades, cuotas, fichas o agendar visita'
    }
  },

  automotor: {
    id: 'automotor',
    nombre: 'Concesionarias y talleres (autos y motos)',
    resumen: 'Cotizaciones, turnos de servicio, repuestos',
    modulos: [
      { id: 'cotizaciones', label: 'Cotizaciones y precios', default: true },
      { id: 'turnos_taller', label: 'Turnos de taller / service', default: true },
      { id: 'repuestos', label: 'Consulta de repuestos', default: true },
      { id: 'financiacion', label: 'Financiación / entrega', default: false },
      { id: 'garantia', label: 'Garantía y postventa', default: false },
      { id: 'pagos', label: 'Medios de pago', default: true }
    ],
    productosSugeridos: [
      { nombre: 'Service básico / cambio de aceite', precio: 250000, descripcion: 'Auto' },
      { nombre: 'Service de moto', precio: 90000, descripcion: 'Revisión general' },
      { nombre: 'Diagnóstico computarizado', precio: 150000, descripcion: 'Escáner' },
      { nombre: 'Alineación y balanceo', precio: 120000, descripcion: 'Consultar turno' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Tienen un repuesto en stock?',
        keywords: 'repuesto, pieza, accesorio, filtro, pastilla, bateria, cubierta, stock',
        respuesta: 'Para cotizarte el repuesto exacto, envianos marca, modelo y año del vehículo o moto.'
      }
    ],
    requisitosDefault: 'Marca, modelo, año del vehículo/moto y el servicio o repuesto que necesitás.',
    flujoReserva: 'turno',
    respuestas: {
      saludoSinNombre: [
        '¡{saludo}! Gracias por escribir a {negocio}. ¿Con quién tengo el gusto?',
        '¡{saludo}! En {negocio} estamos listos. ¿Buscás turno de taller, service o repuesto?'
      ],
      saludoConNombre: [
        '¡{saludo}{conNombre}! ¿Qué vehículo o moto necesitás revisar o cotizar?',
        '¡{saludo}{conNombre}! ¿Consultás por service, repuesto o cotización?'
      ],
      trasNombre: [
        '¡Un gusto, {nombre}! ¿Buscás turno de taller, service o algún repuesto?',
        '¡Mucho gusto, {nombre}! Pasame marca, modelo y año o decime qué necesitás cotizar.'
      ],
      aperturaConsulta: [
        '¡Claro{conNombre}! Decime qué vehículo/moto tenés y qué servicio o repuesto buscás.',
        '¡Con gusto{conNombre}! ¿Es por cotización, repuesto o turno de taller?'
      ],
      temas: 'cotizaciones, repuestos o turnos de taller'
    }
  },

  financiera: {
    id: 'financiera',
    nombre: 'Financieras, cooperativas y casas de crédito',
    resumen: 'Requisitos, vencimientos, cobranzas',
    modulos: [
      { id: 'requisitos', label: 'Requisitos de crédito', default: true },
      { id: 'vencimientos', label: 'Vencimientos y pagos', default: true },
      { id: 'cobranzas', label: 'Cobranzas y comprobantes', default: true },
      { id: 'simulador', label: 'Montos y cuotas de referencia', default: true },
      { id: 'pagos', label: 'Canales de pago / Alias', default: true },
      { id: 'horarios', label: 'Horarios y sucursales', default: true }
    ],
    productosSugeridos: [
      { nombre: 'Préstamo personal desde', precio: 1000000, descripcion: 'Sujeto a evaluación' },
      { nombre: 'Cuota de referencia', precio: 150000, descripcion: 'Consultar plazo' },
      { nombre: 'Socio / inscripción', precio: 50000, descripcion: 'Cuota social' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Cómo consulto mi vencimiento o saldo?',
        keywords: 'vencimiento, vence, saldo, deuda, cuota, estado de cuenta, cobranza, atraso',
        respuesta: 'Por seguridad, un asesor verificará tu cuenta. Envianos tu nombre completo y en breve te confirmamos tu vencimiento y saldo.'
      },
      {
        pregunta: '¿Qué necesito para solicitar un crédito?',
        keywords: 'prestamo, credito, requisito, requisitos, aprobar, monto, sueldo, informconf',
        respuesta: 'Para evaluar tu solicitud necesitamos CI vigente y comprobante de ingresos. La aprobación y monto quedan sujetos a análisis crediticio.'
      }
    ],
    requisitosDefault: 'CI vigente, comprobante de ingresos (IPS, factura o recibo) y factura de servicio (ANDE/ESSAP). No pedimos contraseñas ni PIN.',
    flujoReserva: 'consulta',
    respuestas: {
      saludoSinNombre: [
        '{saludo}. Bienvenido/a a {negocio}. ¿Con quién tengo el gusto?',
        '{saludo}. En {negocio} estamos para ayudarle. ¿Consulta por requisitos de crédito, vencimiento o pagos?'
      ],
      saludoConNombre: [
        '{saludo}{conNombre}. ¿Desea consultar requisitos, vencimiento o canales de pago?',
        '{saludo}{conNombre}. ¿En qué gestión le podemos asistir hoy?'
      ],
      trasNombre: [
        'Mucho gusto, {nombre}. ¿Desea consultar requisitos de crédito, su vencimiento o medios de pago?',
        'Encantado/a, {nombre}. Indíquenos si busca información de préstamos, cuotas o pagos.'
      ],
      aperturaConsulta: [
        'Por supuesto{conNombre}. ¿Su consulta es sobre créditos, vencimientos o dónde abonar?',
        'Con mucho gusto{conNombre}. Dígame qué gestión necesita realizar.'
      ],
      temas: 'requisitos de crédito, vencimientos o canales de pago'
    }
  },

  comercio: {
    id: 'comercio',
    nombre: 'Tiendas online y comercios',
    resumen: 'Stock, precios, envíos, seguimiento',
    modulos: [
      { id: 'stock', label: 'Stock y disponibilidad', default: true },
      { id: 'precios', label: 'Precios / catálogo (Gs)', default: true },
      { id: 'envios', label: 'Envíos y delivery', default: true },
      { id: 'seguimiento', label: 'Seguimiento de pedidos', default: true },
      { id: 'cambios', label: 'Cambios y garantía', default: false },
      { id: 'mayorista', label: 'Precios mayoristas', default: false },
      { id: 'pagos', label: 'Medios de pago / Alias', default: true }
    ],
    productosSugeridos: [
      { nombre: 'Producto destacado', precio: 120000, descripcion: 'Consultar stock' },
      { nombre: 'Envío zona local', precio: 15000, descripcion: 'Entrega en el día' },
      { nombre: 'Envío al interior', precio: 30000, descripcion: 'Por encomienda' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Tienen stock / talle / color?',
        keywords: 'stock, disponible, hay, queda, talle, color, medida, modelo',
        respuesta: 'Envianos el nombre o captura del producto (y talle/color si aplica) para confirmarte stock al instante.'
      },
      {
        pregunta: '¿Cómo hago seguimiento de mi envío?',
        keywords: 'seguimiento, rastreo, guia, encomienda, donde esta mi pedido, cuando llega',
        respuesta: 'Pasános tu nombre completo y te confirmamos el estado de tu envío enseguida.'
      }
    ],
    requisitosDefault: 'Producto, cantidad/talle, dirección o ciudad de envío y comprobante de pago.',
    flujoReserva: 'pedido',
    respuestas: {
      saludoSinNombre: [
        '¡{saludo}! Bienvenido/a a {negocio}. ¿Con quién tengo el gusto?',
        '¡{saludo}! Qué bueno que nos escribas en {negocio}. ¿Qué producto estás buscando?'
      ],
      saludoConNombre: [
        '¡{saludo}{conNombre}! ¿Buscás algún producto en especial o querés ver precios?',
        '¡{saludo}{conNombre}! ¿En qué te ayudamos hoy? Stock, precios o envíos.'
      ],
      trasNombre: [
        '¡Hola, {nombre}! Qué gusto saludarte. ¿Qué producto estás buscando hoy?',
        '¡Mucho gusto, {nombre}! ¿Querés consultar stock, precios o envíos?'
      ],
      aperturaConsulta: [
        '¡Claro{conNombre}! Decime qué producto buscás o si querés consultar tu envío.',
        '¡Con gusto{conNombre}! Contame qué necesitás saber.'
      ],
      temas: 'stock, precios, envíos o seguimiento'
    }
  },

  servicios_tecnicos: {
    id: 'servicios_tecnicos',
    nombre: 'Internet, TV y servicios técnicos',
    resumen: 'Reclamos, pagos, visitas técnicas',
    modulos: [
      { id: 'reclamos', label: 'Reclamos y fallas', default: true },
      { id: 'visitas', label: 'Visitas técnicas', default: true },
      { id: 'planes', label: 'Planes y precios (Gs)', default: true },
      { id: 'pagos', label: 'Pagos y reconexión', default: true },
      { id: 'cobertura', label: 'Cobertura por zona', default: false },
      { id: 'facturacion', label: 'Facturación', default: false }
    ],
    productosSugeridos: [
      { nombre: 'Plan hogar básico', precio: 100000, descripcion: 'Mensual' },
      { nombre: 'Plan fibra / familia', precio: 150000, descripcion: 'Mensual' },
      { nombre: 'Instalación', precio: 100000, descripcion: 'Pago único' },
      { nombre: 'Visita técnica', precio: 80000, descripcion: 'Según diagnóstico' }
    ],
    faqsSugeridas: [
      {
        pregunta: 'No tengo internet / señal / anda lento',
        keywords: 'reclamo, sin internet, sin senal, lento, cortado, corte, se corta, falla, no funciona, wifi, router, soporte',
        respuesta: 'Lamentamos el inconveniente. Probá reiniciar tu router/equipo 30 segundos. Si sigue igual, pasanos tu nombre de titular y dirección/barrio para registrar el reclamo o visita técnica.'
      },
      {
        pregunta: 'Ya pagué, ¿cuándo reconectan?',
        keywords: 'ya pague, comprobante, reconexion, reconectar, corte por pago, factura',
        respuesta: 'Gracias por tu pago. Enviá el comprobante y tu nombre de titular para que administración verifique y reactive el servicio.'
      }
    ],
    requisitosDefault: 'Nombre del titular, dirección exacta o ubicación Maps, teléfono y detalle de la falla o servicio solicitado.',
    flujoReserva: 'reclamo',
    respuestas: {
      saludoSinNombre: [
        '¡{saludo}! Bienvenido/a al soporte de {negocio}. ¿Con quién tengo el gusto?',
        '¡{saludo}! Gracias por contactar a {negocio}. ¿Tenés una falla técnica, consulta de planes o pago?'
      ],
      saludoConNombre: [
        '¡{saludo}{conNombre}! ¿Tenés algún inconveniente con el servicio, consulta de pago o planes?',
        '¡{saludo}{conNombre}! ¿En qué te ayudamos hoy desde soporte?'
      ],
      trasNombre: [
        '¡Un gusto, {nombre}! ¿Tenés un inconveniente técnico, querés ver planes o informar un pago?',
        '¡Mucho gusto, {nombre}! Contanos si necesitás soporte técnico, visita o ver tu factura.'
      ],
      aperturaConsulta: [
        '¡Claro{conNombre}! ¿Tu consulta es por una falla, planes disponibles o pago/reconexión?',
        '¡Decime{conNombre}! Contanos si se trata de soporte técnico o facturación.'
      ],
      temas: 'soporte técnico, visitas, planes o pagos'
    }
  },

  belleza_fitness: {
    id: 'belleza_fitness',
    nombre: 'Peluquerías, spas y gimnasios',
    resumen: 'Reservas y renovaciones',
    modulos: [
      { id: 'reservas', label: 'Reservas de turnos', default: true },
      { id: 'renovaciones', label: 'Renovaciones y planes', default: true },
      { id: 'precios', label: 'Lista de servicios (Gs)', default: true },
      { id: 'horarios', label: 'Horarios y clases', default: true },
      { id: 'pagos', label: 'Medios de pago / Alias', default: true },
      { id: 'promos', label: 'Combos / paquetes', default: false }
    ],
    productosSugeridos: [
      { nombre: 'Corte clásico', precio: 40000, descripcion: 'Con turno' },
      { nombre: 'Corte + barba / peinado', precio: 60000, descripcion: 'Combo' },
      { nombre: 'Mensualidad gimnasio', precio: 150000, descripcion: 'Acceso libre' },
      { nombre: 'Pase diario', precio: 25000, descripcion: '1 día' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Cómo renuevo mi mensualidad o membresía?',
        keywords: 'renovar, renovacion, membresia, mensualidad, vencio, vencer, cuota, plan',
        respuesta: 'Podés renovar tu plan abonando por transferencia o en el local. Envianos tu nombre y comprobante para actualizar tu fecha enseguida.'
      }
    ],
    requisitosDefault: 'Nombre completo, servicio o plan elegido y día/hora preferida.',
    flujoReserva: 'turno',
    respuestas: {
      saludoSinNombre: [
        '¡{saludo}! Bienvenido/a a {negocio}. ¿Con quién tengo el gusto?',
        '¡{saludo}! Qué bueno saludarte en {negocio}. ¿Querés reservar turno o consultar planes?'
      ],
      saludoConNombre: [
        '¡{saludo}{conNombre}! ¿Querés agendar un turno o renovar tu plan?',
        '¡{saludo}{conNombre}! ¿En qué te ayudamos hoy en {negocio}?'
      ],
      trasNombre: [
        '¡Qué gusto, {nombre}! ¿Querés reservar un turno o consultar planes y renovaciones?',
        '¡Un gusto, {nombre}! Contanos qué servicio o horario estás buscando.'
      ],
      aperturaConsulta: [
        '¡Claro{conNombre}! ¿Querés reservar turno, ver precios o renovar tu mensualidad?',
        '¡Con gusto{conNombre}! Decime qué servicio te interesa.'
      ],
      temas: 'reservas, precios, horarios o renovaciones'
    }
  }
};

export const LISTA_RUBROS = Object.values(RUBROS);

export function formatearGs(valor) {
  if (valor === null || valor === undefined || valor === '') return '';
  const texto = String(valor).trim();
  // Si ya trae texto tipo "Gs" y puntos o palabras, respetar
  if (/gs|₲|usd|\$/i.test(texto) && /[a-z]/i.test(texto.replace(/gs/gi, ''))) {
    return texto;
  }
  const soloDigitos = texto.replace(/[^\d]/g, '');
  if (!soloDigitos) return texto;
  const num = Number(soloDigitos);
  if (!Number.isFinite(num)) return texto;
  const formateado = num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${formateado} Gs`;
}

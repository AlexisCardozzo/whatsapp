// ============================================================
// CATÁLOGO COMPARTIDO DE RUBROS (SIN MEZCLAR NEGOCIOS),
// TURNOS CONFIGURABLES, OPCIONES MULTI-SELECT Y HELPERS
// ============================================================

export const TURNOS_HORARIO = {
  manana: { id: 'manana', label: 'Turno Mañana', shortLabel: 'Mañana', horaInicio: '07:00', horaFin: '11:00', principal: true },
  tarde: { id: 'tarde', label: 'Turno Tarde', shortLabel: 'Tarde', horaInicio: '13:00', horaFin: '17:00', principal: true },
  noche: { id: 'noche', label: 'Turno Noche', shortLabel: 'Noche', horaInicio: '18:00', horaFin: '22:00', principal: true },
  completo: { id: 'completo', label: 'Todo el día', shortLabel: 'Todo el día', horaInicio: '08:00', horaFin: '18:00', principal: false },
  unico: { id: 'unico', label: 'Sin horario fijo', shortLabel: 'Sin turno', horaInicio: '', horaFin: '', principal: false }
};

export const TURNOS_PRINCIPALES = ['manana', 'tarde', 'noche'];
export const LISTA_TURNOS = Object.values(TURNOS_HORARIO);

export const OPCIONES_PAGO = [
  'Efectivo',
  'Transferencia bancaria / Alias',
  'Billetera Mango',
  'QR',
  'Tarjeta de débito / crédito (POS)',
  'Giros Tigo / Personal',
  'En el local / Caja'
];

export const OPCIONES_DERIVAR = [
  { id: 'reclamo', label: 'Reclamo' },
  { id: 'queja', label: 'Queja' },
  { id: 'descuento', label: 'Descuento' },
  { id: 'beca', label: 'Beca' },
  { id: 'factura', label: 'Factura' },
  { id: 'vacante confirmada', label: 'Vacante confirmada' },
  { id: 'direccion', label: 'Dirección / Encargado' },
  { id: 'garantia', label: 'Garantía' },
  { id: 'devolucion', label: 'Devolución' }
];

export const OPCIONES_MODALIDAD_DEFAULT = [
  'Atención presencial',
  'Delivery / envío a domicilio',
  'Retiro en el local',
  'Envío al interior',
  'Atención online / virtual'
];

export const RUBROS = {
  escuela: {
    id: 'escuela',
    nombre: 'Escuelas y Colegios',
    resumen: 'Cupos por grado, turno, horario y matrícula',
    usaTurnoHorario: true,
    etiquetaCatalogo: 'grados y aranceles',
    turnosDefault: {
      manana: { activo: true, horaInicio: '07:00', horaFin: '11:00' },
      tarde: { activo: true, horaInicio: '13:00', horaFin: '17:00' },
      noche: { activo: false, horaInicio: '18:00', horaFin: '22:00' }
    },
    modulos: [
      { id: 'inscripciones', label: 'Inscripciones y fechas', default: true },
      { id: 'aranceles', label: 'Matrícula y cuotas (Gs)', default: true },
      { id: 'horarios', label: 'Horarios por grado y turno', default: true },
      { id: 'requisitos', label: 'Requisitos de matriculación', default: true },
      { id: 'uniformes', label: 'Uniformes', default: true },
      { id: 'visitas', label: 'Agendar visitas', default: true },
      { id: 'pagos', label: 'Transferencia / Alias', default: true }
    ],
    opcionesModalidad: [
      'Atención presencial en la institución',
      'Inscripción virtual disponible',
      'Visita con coordinación previa'
    ],
    opcionesRequisitos: [
      'Fotocopia de CI del alumno/a',
      'Fotocopia de Partida de Nacimiento',
      'Fotocopia de CI de los tutores',
      'Formulario de inscripción firmado',
      'Abono de matrícula',
      'Libreta de calificaciones / libreta de salud'
    ],
    opcionesDerivar: ['descuento', 'beca', 'vacante confirmada', 'foto uniforme', 'reclamo', 'direccion'],
    catalogoPredefinido: [
      { nombre: 'Matrícula', precio: 100000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Pago único anual' },
      { nombre: 'Prejardín', precio: 250000, turno: 'tarde', horaInicio: '13:00', horaFin: '16:30', descripcion: 'Nivel Inicial' },
      { nombre: 'Jardín', precio: 250000, turno: 'tarde', horaInicio: '13:00', horaFin: '16:30', descripcion: 'Nivel Inicial' },
      { nombre: 'Preescolar', precio: 250000, turno: 'tarde', horaInicio: '13:00', horaFin: '16:30', descripcion: 'Nivel Inicial' },
      { nombre: '1° grado', precio: 200000, turno: 'tarde', horaInicio: '13:00', horaFin: '17:00', descripcion: 'EEB 1° ciclo' },
      { nombre: '2° grado', precio: 200000, turno: 'tarde', horaInicio: '13:00', horaFin: '17:00', descripcion: 'EEB 1° ciclo' },
      { nombre: '3° grado', precio: 200000, turno: 'manana', horaInicio: '07:00', horaFin: '11:00', descripcion: 'EEB 1° ciclo' },
      { nombre: '4° grado', precio: 200000, turno: 'manana', horaInicio: '07:00', horaFin: '11:00', descripcion: 'EEB 2° ciclo' },
      { nombre: '5° grado', precio: 200000, turno: 'manana', horaInicio: '07:00', horaFin: '11:00', descripcion: 'EEB 2° ciclo' },
      { nombre: '6° grado', precio: 200000, turno: 'manana', horaInicio: '07:00', horaFin: '11:00', descripcion: 'EEB 2° ciclo' },
      { nombre: '7° grado', precio: 220000, turno: 'manana', horaInicio: '07:00', horaFin: '11:30', descripcion: 'EEB 3° ciclo' },
      { nombre: '8° grado', precio: 220000, turno: 'manana', horaInicio: '07:00', horaFin: '11:30', descripcion: 'EEB 3° ciclo' },
      { nombre: '9° grado', precio: 220000, turno: 'manana', horaInicio: '07:00', horaFin: '11:30', descripcion: 'EEB 3° ciclo' },
      { nombre: '1° Media', precio: 250000, turno: 'manana', horaInicio: '07:00', horaFin: '12:00', descripcion: 'Educación Media' },
      { nombre: '2° Media', precio: 250000, turno: 'manana', horaInicio: '07:00', horaFin: '12:00', descripcion: 'Educación Media' },
      { nombre: '3° Media', precio: 250000, turno: 'manana', horaInicio: '07:00', horaFin: '12:00', descripcion: 'Educación Media' }
    ],
    productosSugeridos: [
      { nombre: 'Matrícula', precio: 100000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Pago único anual' },
      { nombre: 'Prejardín', precio: 250000, turno: 'tarde', horaInicio: '13:00', horaFin: '16:30', descripcion: 'Nivel Inicial' },
      { nombre: 'Jardín', precio: 250000, turno: 'tarde', horaInicio: '13:00', horaFin: '16:30', descripcion: 'Nivel Inicial' },
      { nombre: 'Preescolar', precio: 250000, turno: 'tarde', horaInicio: '13:00', horaFin: '16:30', descripcion: 'Nivel Inicial' },
      { nombre: '1° grado', precio: 200000, turno: 'tarde', horaInicio: '13:00', horaFin: '17:00', descripcion: 'EEB 1° ciclo' },
      { nombre: '2° grado', precio: 200000, turno: 'tarde', horaInicio: '13:00', horaFin: '17:00', descripcion: 'EEB 1° ciclo' },
      { nombre: '3° grado', precio: 200000, turno: 'manana', horaInicio: '07:00', horaFin: '11:00', descripcion: 'EEB 1° ciclo' },
      { nombre: '4° grado', precio: 200000, turno: 'manana', horaInicio: '07:00', horaFin: '11:00', descripcion: 'EEB 2° ciclo' },
      { nombre: '5° grado', precio: 200000, turno: 'manana', horaInicio: '07:00', horaFin: '11:00', descripcion: 'EEB 2° ciclo' },
      { nombre: '6° grado', precio: 200000, turno: 'manana', horaInicio: '07:00', horaFin: '11:00', descripcion: 'EEB 2° ciclo' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Cuándo abren inscripciones e inician clases?',
        keywords: 'inscripcion, inscripciones, cuando empiezan, inicio clases, fecha, comienzo',
        respuesta: 'Las inscripciones están habilitadas. Acercate con anticipación para asegurar el cupo del grado y turno que buscás.'
      },
      {
        pregunta: '¿Cómo es el uniforme?',
        keywords: 'uniforme, ropa, remera, pantalon, medidas',
        respuesta: 'El pedido y las medidas del uniforme se gestionan directamente en Dirección/Secretaría en la primera semana de clases.'
      }
    ],
    faqsRapidas: [
      {
        pregunta: '¿Tienen descuento por hermanos?',
        keywords: 'descuento, hermanos, rebaja, promocion',
        respuesta: 'Consultanos en Secretaría por beneficios o descuentos para hermanos según la cantidad de inscriptos.'
      },
      {
        pregunta: '¿Cuándo vencen las cuotas?',
        keywords: 'vencimiento, vence, dia de pago, fecha cuota, mora',
        respuesta: 'Las cuotas se abonan mensualmente. Escribinos si necesitás confirmar la fecha de vencimiento del mes.'
      },
      {
        pregunta: '¿Incluye materiales o libros?',
        keywords: 'materiales, utiles, libros, lista de utiles',
        respuesta: 'La lista de útiles y materiales se entrega en Dirección/Secretaría al momento de inscribir.'
      },
      {
        pregunta: '¿Hay vacantes disponibles?',
        keywords: 'vacante, vacantes, cupo, cupos, lugar, disponibilidad',
        respuesta: 'Las vacantes se confirman directamente en Dirección según el grado y turno. Decinos qué grado y turno buscás y verificamos.'
      }
    ],
    requisitosDefault: '1) Fotocopia de CI del alumno/a. 2) Partida de nacimiento. 3) CI de los tutores. 4) Formulario de inscripción firmado. 5) Abono de matrícula.',
    flujoReserva: 'visita',
    respuestas: {
      saludoSinNombre: [
        '¡{saludo}! Gracias por escribir a {negocio}. ¿Con quién tengo el gusto?',
        '¡{saludo}! Bienvenido/a a {negocio}. ¿Para qué grado y turno estás buscando lugar?'
      ],
      saludoConNombre: [
        '¡{saludo}{conNombre}! ¿Para qué grado o turno necesitás información?',
        '¡{saludo}{conNombre}! ¿Consultás por matrícula, cuotas u horarios de clases?'
      ],
      trasNombre: [
        '¡Mucho gusto, {nombre}! ¿Para qué grado o nivel estás buscando lugar?',
        '¡Qué bueno conocerte, {nombre}! ¿Buscás {turnos}?'
      ],
      aperturaConsulta: [
        '¡Claro{conNombre}! ¿Para qué grado o turno necesitás información?',
        '¡Con gusto{conNombre}! Decime qué grado o duda tenés sobre {negocio}.'
      ],
      temas: 'cupos por grado, matrícula, cuotas, horarios o requisitos'
    },
    respuestasFormal: {
      saludoSinNombre: [
        '{saludo}. Bienvenido/a a {negocio}. ¿Con quién tengo el gusto?',
        '{saludo}. Gracias por escribir a {negocio}. ¿En qué puedo ayudarle hoy?'
      ],
      saludoConNombre: [
        '{saludo}{conNombre}. Gracias por comunicarse con {negocio}. ¿En qué puedo ayudarle hoy?',
        '{saludo}{conNombre}. ¿Consulta por matrícula, cuotas, horarios o algún grado en particular?'
      ],
      trasNombre: [
        'Mucho gusto, {nombre}. ¿Para qué edad, grado o nivel está buscando lugar?',
        'Encantado/a, {nombre}. ¿Qué información necesita sobre {negocio}?'
      ],
      aperturaConsulta: [
        'Con mucho gusto{conNombre}. Dígame su consulta y le ayudo enseguida.',
        'Por supuesto{conNombre}. ¿Para qué grado, edad o trámite necesita información?'
      ]
    }
  },

  instituto: {
    id: 'instituto',
    nombre: 'Institutos y Cursos',
    resumen: 'Cursos técnicos, idiomas, talleres y certificación',
    usaTurnoHorario: true,
    etiquetaCatalogo: 'cursos y aranceles',
    turnosDefault: {
      manana: { activo: true, horaInicio: '08:00', horaFin: '11:30' },
      tarde: { activo: true, horaInicio: '14:00', horaFin: '17:30' },
      noche: { activo: true, horaInicio: '18:30', horaFin: '21:00' }
    },
    modulos: [
      { id: 'inscripciones', label: 'Inscripciones y fechas de inicio', default: true },
      { id: 'aranceles', label: 'Matrícula y cuotas (Gs)', default: true },
      { id: 'horarios', label: 'Días y turnos de clase', default: true },
      { id: 'certificados', label: 'Certificación', default: true },
      { id: 'modalidad', label: 'Presencial / Online', default: true },
      { id: 'pagos', label: 'Transferencia / Alias', default: true }
    ],
    opcionesModalidad: [
      'Clases presenciales',
      'Clases online en vivo',
      'Modalidad híbrida',
      'Inscripción virtual disponible'
    ],
    opcionesRequisitos: [
      'Nombre completo',
      'Fotocopia de CI',
      'Curso y turno elegido',
      'Abono de inscripción / matrícula',
      'Comprobante de pago'
    ],
    opcionesDerivar: ['descuento', 'beca', 'reclamo', 'certificado', 'factura'],
    catalogoPredefinido: [
      { nombre: 'Matrícula / Inscripción', precio: 50000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Pago único' },
      { nombre: 'Inglés', precio: 200000, turno: 'tarde', horaInicio: '14:00', horaFin: '16:00', descripcion: 'Cuota mensual' },
      { nombre: 'Informática', precio: 180000, turno: 'tarde', horaInicio: '14:00', horaFin: '17:00', descripcion: 'Cuota mensual' },
      { nombre: 'Robótica / Programación', precio: 220000, turno: 'tarde', horaInicio: '15:00', horaFin: '17:00', descripcion: 'Cuota mensual' },
      { nombre: 'Auxiliar contable / admin', precio: 200000, turno: 'noche', horaInicio: '18:30', horaFin: '21:00', descripcion: 'Cuota mensual' },
      { nombre: 'Oratoria / Marketing', precio: 180000, turno: 'noche', horaInicio: '18:30', horaFin: '20:30', descripcion: 'Cuota mensual' },
      { nombre: 'Gastronomía / Repostería', precio: 250000, turno: 'tarde', horaInicio: '14:00', horaFin: '17:00', descripcion: 'Curso práctico' },
      { nombre: 'Peluquería / Estética', precio: 220000, turno: 'manana', horaInicio: '08:30', horaFin: '11:30', descripcion: 'Curso práctico' },
      { nombre: 'Certificado final', precio: 80000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Opcional al finalizar' }
    ],
    productosSugeridos: [
      { nombre: 'Matrícula / Inscripción', precio: 50000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Pago único' },
      { nombre: 'Inglés', precio: 200000, turno: 'tarde', horaInicio: '14:00', horaFin: '16:00', descripcion: 'Cuota mensual' },
      { nombre: 'Informática', precio: 180000, turno: 'noche', horaInicio: '18:30', horaFin: '21:00', descripcion: 'Cuota mensual' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Entregan certificado al terminar?',
        keywords: 'certificado, diploma, titulo, avalado, constancia',
        respuesta: 'Sí, al completar el curso se entrega certificado de culminación. Consultanos si necesitás detalles de la carga horaria.'
      }
    ],
    faqsRapidas: [
      {
        pregunta: '¿Qué duración tienen los cursos?',
        keywords: 'duracion, cuanto dura, meses, tiempo, semanas',
        respuesta: 'La duración depende del curso elegido. Decinos qué curso te interesa y te confirmamos la duración y fecha de inicio.'
      },
      {
        pregunta: '¿Se necesita conocimiento previo?',
        keywords: 'conocimiento previo, desde cero, principiante, nivel',
        respuesta: 'No se requiere conocimiento previo en la mayoría de los cursos; empezamos desde cero paso a paso.'
      }
    ],
    requisitosDefault: 'Nombre completo, fotocopia de CI, curso y turno elegido, más abono de inscripción.',
    flujoReserva: 'visita',
    respuestas: {
      saludoSinNombre: [
        '¡{saludo}! Gracias por escribir a {negocio}. ¿Con quién tengo el gusto?',
        '¡{saludo}! Bienvenido/a a {negocio}. ¿Qué curso o taller te interesa?'
      ],
      saludoConNombre: [
        '¡{saludo}{conNombre}! ¿Qué curso, turno o fecha de inicio te interesa consultar?',
        '¡{saludo}{conNombre}! ¿Buscás información sobre horarios o aranceles?'
      ],
      trasNombre: [
        '¡Mucho gusto, {nombre}! ¿Qué curso te interesa y qué turno te queda cómodo ({turnos})?',
        '¡Un gusto, {nombre}! Contame qué te gustaría estudiar en {negocio}.'
      ],
      aperturaConsulta: [
        '¡Claro{conNombre}! Decime sobre qué curso, horario o arancel querés consultar.',
        '¡Con gusto{conNombre}! ¿Qué curso te llama la atención?'
      ],
      temas: 'cursos, cuotas, horarios, inicio de clases o certificación'
    },
    respuestasFormal: {
      saludoSinNombre: [
        '{saludo}. Bienvenido/a a {negocio}. ¿Con quién tengo el gusto?',
        '{saludo}. Gracias por escribir a {negocio}. ¿Sobre qué curso desea consultar?'
      ],
      saludoConNombre: [
        '{saludo}{conNombre}. ¿Sobre qué curso, turno o fecha de inicio desea consultar?',
        '{saludo}{conNombre}. Con gusto le ayudo. ¿Qué información necesita?'
      ],
      trasNombre: [
        'Mucho gusto, {nombre}. ¿Qué curso le interesa y qué turno le resulta más cómodo ({turnos})?',
        'Encantado/a, {nombre}. Indíqueme qué curso o taller desea consultar.'
      ],
      aperturaConsulta: [
        'Con mucho gusto{conNombre}. Dígame sobre qué curso, horario o arancel desea consultar.',
        'Por supuesto{conNombre}. ¿En qué puedo ayudarle hoy?'
      ]
    }
  },

  universidad: {
    id: 'universidad',
    nombre: 'Universidades',
    resumen: 'Carreras, matrículas, semestres y modalidades',
    usaTurnoHorario: true,
    etiquetaCatalogo: 'carreras y aranceles',
    turnosDefault: {
      manana: { activo: true, horaInicio: '07:00', horaFin: '12:00' },
      tarde: { activo: true, horaInicio: '13:30', horaFin: '17:30' },
      noche: { activo: true, horaInicio: '18:00', horaFin: '22:00' }
    },
    modulos: [
      { id: 'carreras', label: 'Carreras disponibles', default: true },
      { id: 'aranceles', label: 'Matrícula y cuotas (Gs)', default: true },
      { id: 'horarios', label: 'Turnos (mañana/tarde/noche)', default: true },
      { id: 'requisitos', label: 'Requisitos de ingreso', default: true },
      { id: 'becas', label: 'Becas / convenios', default: false },
      { id: 'pagos', label: 'Canales de pago', default: true }
    ],
    opcionesModalidad: [
      'Presencial',
      'Semipresencial / Híbrida',
      'Online / Virtual',
      'Inscripción virtual disponible'
    ],
    opcionesRequisitos: [
      'Fotocopia de CI',
      'Certificado de estudios de bachillerato visado/legalizado',
      'Partida de nacimiento',
      'Fotos tipo carnet',
      'Pago de matrícula semestral'
    ],
    opcionesDerivar: ['beca', 'convalidacion', 'descuento', 'reclamo', 'direccion'],
    catalogoPredefinido: [
      { nombre: 'Matrícula semestral', precio: 350000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Pago por semestre' },
      { nombre: 'Derecho', precio: 550000, turno: 'noche', horaInicio: '18:00', horaFin: '22:00', descripcion: 'Cuota mensual' },
      { nombre: 'Administración', precio: 500000, turno: 'noche', horaInicio: '18:00', horaFin: '22:00', descripcion: 'Cuota mensual' },
      { nombre: 'Contabilidad', precio: 500000, turno: 'noche', horaInicio: '18:00', horaFin: '22:00', descripcion: 'Cuota mensual' },
      { nombre: 'Ingeniería Informática', precio: 650000, turno: 'noche', horaInicio: '18:00', horaFin: '22:00', descripcion: 'Cuota mensual' },
      { nombre: 'Psicología', precio: 550000, turno: 'tarde', horaInicio: '13:30', horaFin: '17:30', descripcion: 'Cuota mensual' },
      { nombre: 'Enfermería', precio: 600000, turno: 'manana', horaInicio: '07:00', horaFin: '12:00', descripcion: 'Cuota mensual' },
      { nombre: 'Arquitectura', precio: 700000, turno: 'manana', horaInicio: '07:30', horaFin: '12:00', descripcion: 'Cuota mensual' },
      { nombre: 'Medicina', precio: 1500000, turno: 'manana', horaInicio: '07:00', horaFin: '13:00', descripcion: 'Cuota mensual' },
      { nombre: 'Derecho de examen', precio: 80000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Por materia' }
    ],
    productosSugeridos: [
      { nombre: 'Matrícula semestral', precio: 350000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Pago por semestre' },
      { nombre: 'Administración', precio: 500000, turno: 'noche', horaInicio: '18:00', horaFin: '22:00', descripcion: 'Cuota mensual' },
      { nombre: 'Derecho', precio: 550000, turno: 'noche', horaInicio: '18:00', horaFin: '22:00', descripcion: 'Cuota mensual' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Qué documentos piden para ingresar a una carrera?',
        keywords: 'ingreso, documento, documentos, bachiller, certificado estudio, convalidacion, requisito',
        respuesta: 'Se requiere fotocopia de CI, certificado de estudios de colegio visado/legalizado, partida de nacimiento y fotos tipo carnet.'
      }
    ],
    faqsRapidas: [
      {
        pregunta: '¿Cuentan con becas o convenios?',
        keywords: 'beca, becas, convenio, convenios, descuento',
        respuesta: 'Un asesor de Admisiones puede informarte sobre becas y convenios vigentes. Indicanos la carrera de tu interés.'
      },
      {
        pregunta: '¿Aceptan convalidación de materias?',
        keywords: 'convalidacion, convalidar, traslado, otra universidad',
        respuesta: 'Sí, realizamos evaluación de convalidación de materias presentando tu certificado de estudios y programas analíticos.'
      }
    ],
    requisitosDefault: 'Fotocopia de CI, certificado de estudios del bachillerato, partida de nacimiento y pago de matrícula semestral.',
    flujoReserva: 'visita',
    respuestas: {
      saludoSinNombre: [
        '{saludo}. Bienvenido/a a Admisiones de {negocio}. ¿Con quién tengo el gusto?',
        '{saludo}. En {negocio} estamos para ayudarle. ¿Qué carrera le interesa consultar?'
      ],
      saludoConNombre: [
        '{saludo}{conNombre}. ¿Consulta por carreras, aranceles o requisitos de ingreso?',
        '{saludo}{conNombre}. ¿En qué carrera o turno le gustaría recibir información?'
      ],
      trasNombre: [
        'Mucho gusto, {nombre}. ¿Qué carrera y turno le interesa consultar ({turnos})?',
        'Encantado/a, {nombre}. Indíquenos la carrera o si desea ver aranceles y requisitos.'
      ],
      aperturaConsulta: [
        'Por supuesto{conNombre}. ¿Su consulta es sobre una carrera, aranceles o admisión?',
        'Con mucho gusto{conNombre}. Dígame qué carrera o trámite necesita consultar.'
      ],
      temas: 'carreras, matrículas, cuotas, turnos o requisitos de ingreso'
    }
  },

  clinica: {
    id: 'clinica',
    nombre: 'Clínicas, consultorios, odontólogos y laboratorios',
    resumen: 'Turnos, recordatorios, preparación para estudios',
    usaTurnoHorario: true,
    etiquetaCatalogo: 'especialidades y aranceles',
    turnosDefault: {
      manana: { activo: true, horaInicio: '07:00', horaFin: '12:00' },
      tarde: { activo: true, horaInicio: '13:00', horaFin: '18:00' },
      noche: { activo: false, horaInicio: '18:00', horaFin: '21:00' }
    },
    modulos: [
      { id: 'turnos', label: 'Agendar / cambiar turnos', default: true },
      { id: 'recordatorios', label: 'Recordatorios de cita', default: true },
      { id: 'estudios', label: 'Preparación para estudios', default: true },
      { id: 'especialidades', label: 'Especialidades y aranceles', default: true },
      { id: 'seguros', label: 'Seguros médicos / obras sociales', default: false },
      { id: 'urgencias', label: 'Info de urgencias', default: false },
      { id: 'pagos', label: 'Medios de pago', default: true }
    ],
    opcionesModalidad: [
      'Atención con turno previo',
      'Atención por orden de llegada',
      'Resultados online / WhatsApp',
      'Estudios a domicilio'
    ],
    opcionesRequisitos: [
      'Nombre completo del paciente',
      'Número de CI',
      'Especialidad o estudio',
      'Día y turno preferido',
      'Orden médica (si corresponde)'
    ],
    opcionesDerivar: ['urgencia', 'reclamo', 'seguro', 'resultado', 'factura'],
    catalogoPredefinido: [
      { nombre: 'Consulta clínica general', precio: 150000, turno: 'manana', horaInicio: '08:00', horaFin: '12:00', descripcion: 'Con turno' },
      { nombre: 'Pediatría', precio: 160000, turno: 'tarde', horaInicio: '14:00', horaFin: '18:00', descripcion: 'Con turno' },
      { nombre: 'Ginecología', precio: 180000, turno: 'tarde', horaInicio: '14:00', horaFin: '18:00', descripcion: 'Con turno' },
      { nombre: 'Consulta odontológica', precio: 120000, turno: 'completo', horaInicio: '08:00', horaFin: '18:00', descripcion: 'Evaluación' },
      { nombre: 'Limpieza dental', precio: 180000, turno: 'completo', horaInicio: '08:00', horaFin: '18:00', descripcion: 'Sesión' },
      { nombre: 'Extracción / restauración', precio: 200000, turno: 'completo', horaInicio: '08:00', horaFin: '18:00', descripcion: 'Según evaluación' },
      { nombre: 'Análisis de sangre rutina', precio: 100000, turno: 'manana', horaInicio: '07:00', horaFin: '10:00', descripcion: 'En ayunas' },
      { nombre: 'Ecografía', precio: 200000, turno: 'manana', horaInicio: '08:00', horaFin: '12:00', descripcion: 'Turno previo' }
    ],
    productosSugeridos: [
      { nombre: 'Consulta clínica general', precio: 150000, turno: 'manana', horaInicio: '08:00', horaFin: '12:00', descripcion: 'Con turno' },
      { nombre: 'Consulta odontológica', precio: 120000, turno: 'tarde', horaInicio: '13:00', horaFin: '18:00', descripcion: 'Evaluación' },
      { nombre: 'Análisis de sangre rutina', precio: 100000, turno: 'manana', horaInicio: '07:00', horaFin: '10:00', descripcion: 'En ayunas' }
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
    faqsRapidas: [
      {
        pregunta: '¿Cuánto tardan los resultados de laboratorio?',
        keywords: 'resultado, resultados, cuando sale, entrega analisis',
        respuesta: 'Los análisis de rutina suelen estar listos en 24 horas hábiles. Estudios especiales pueden demorar un poco más.'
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
    usaTurnoHorario: true,
    etiquetaCatalogo: 'menú y precios',
    turnosDefault: {
      manana: { activo: true, horaInicio: '11:00', horaFin: '14:30' },
      tarde: { activo: false, horaInicio: '15:00', horaFin: '18:00' },
      noche: { activo: true, horaInicio: '18:00', horaFin: '23:30' }
    },
    modulos: [
      { id: 'menu', label: 'Menú y precios (Gs)', default: true },
      { id: 'pedidos', label: 'Tomar pedidos', default: true },
      { id: 'delivery', label: 'Delivery y zonas', default: true },
      { id: 'estado_envio', label: 'Estado del envío', default: true },
      { id: 'reservas', label: 'Reservas de mesa', default: false },
      { id: 'promos', label: 'Promos / combos del día', default: true },
      { id: 'pagos', label: 'Transferencia / efectivo / POS', default: true }
    ],
    opcionesModalidad: [
      'Delivery zona centro',
      'Retiro en local sin costo',
      'Consumo en salón',
      'Delivery zonas alejadas (con costo adicional)'
    ],
    opcionesRequisitos: [
      'Detalle del pedido',
      'Dirección o ubicación de Maps',
      'Nombre de quien recibe',
      'Medio de pago (indicar si necesitás vuelto)'
    ],
    opcionesDerivar: ['reclamo', 'demora', 'pedido equivocado', 'factura', 'reserva grande'],
    catalogoPredefinido: [
      { nombre: 'Menú ejecutivo', precio: 35000, turno: 'manana', horaInicio: '11:00', horaFin: '14:30', descripcion: 'Almuerzo' },
      { nombre: 'Hamburguesa completa', precio: 30000, turno: 'noche', horaInicio: '18:00', horaFin: '23:30', descripcion: 'Con papas' },
      { nombre: 'Lomito árabe', precio: 28000, turno: 'noche', horaInicio: '18:00', horaFin: '23:30', descripcion: 'Con salsas' },
      { nombre: 'Pizza grande (8 porciones)', precio: 65000, turno: 'noche', horaInicio: '18:00', horaFin: '23:30', descripcion: 'Muzzarella / sabores' },
      { nombre: 'Empanadas (x12)', precio: 48000, turno: 'completo', horaInicio: '10:00', horaFin: '22:00', descripcion: 'Carne / pollo / jyq' },
      { nombre: 'Bebida 1.5L', precio: 15000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Gaseosa / agua' },
      { nombre: 'Costo de delivery', precio: 10000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Según zona' }
    ],
    productosSugeridos: [
      { nombre: 'Menú ejecutivo', precio: 35000, turno: 'manana', horaInicio: '11:00', horaFin: '14:30', descripcion: 'Almuerzo' },
      { nombre: 'Pizza grande (8 porciones)', precio: 65000, turno: 'noche', horaInicio: '18:00', horaFin: '23:30', descripcion: 'Muzzarella' },
      { nombre: 'Costo de delivery', precio: 10000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Según zona' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Cómo va mi pedido / cuánto tarda el delivery?',
        keywords: 'estado, pedido, demora, tarda, cuanto falta, en camino, llego, envio',
        respuesta: 'El tiempo estimado de entrega suele ser de 30 a 45 minutos según la zona. Si ya hiciste tu pedido, decinos tu nombre y verificamos el estado al instante.'
      }
    ],
    faqsRapidas: [
      {
        pregunta: '¿Cuál es el pedido mínimo para delivery?',
        keywords: 'minimo, pedido minimo, costo envio, zona delivery',
        respuesta: 'Consultanos tu barrio o ubicación y te confirmamos el costo de delivery disponible para tu zona.'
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
    },
    respuestasFormal: {
      saludoSinNombre: [
        '{saludo}. Bienvenido/a a {negocio}. ¿Con quién tengo el gusto?',
        '{saludo}. Gracias por escribir a {negocio}. ¿Desea ver el menú o realizar un pedido?'
      ],
      saludoConNombre: [
        '{saludo}{conNombre}. ¿Qué desea pedir o consultar hoy?',
        '{saludo}{conNombre}. ¿Le comparto el menú o consulta por delivery?'
      ],
      trasNombre: [
        'Mucho gusto, {nombre}. ¿Desea ver el menú o realizar un pedido?',
        'Encantado/a, {nombre}. Indíqueme en qué puedo ayudarle.'
      ],
      aperturaConsulta: [
        'Con mucho gusto{conNombre}. ¿Desea consultar el menú, zonas de delivery o un pedido?',
        'Por supuesto{conNombre}. Dígame qué necesita.'
      ]
    }
  },

  inmobiliaria: {
    id: 'inmobiliaria',
    nombre: 'Inmobiliarias y loteadoras',
    resumen: 'Filtrar interesados, fichas, agendar visitas',
    usaTurnoHorario: false,
    etiquetaCatalogo: 'propiedades y planes',
    turnosDefault: {
      manana: { activo: true, horaInicio: '08:00', horaFin: '12:00' },
      tarde: { activo: true, horaInicio: '13:30', horaFin: '17:30' },
      noche: { activo: false, horaInicio: '18:00', horaFin: '20:00' }
    },
    modulos: [
      { id: 'filtro', label: 'Filtrar compra / alquiler / lote', default: true },
      { id: 'fichas', label: 'Precios, cuotas y fichas', default: true },
      { id: 'visitas', label: 'Agendar visitas', default: true },
      { id: 'financiacion', label: 'Financiación y entrega', default: true },
      { id: 'requisitos', label: 'Requisitos para reservar', default: true },
      { id: 'ubicacion', label: 'Ubicación de propiedades', default: true }
    ],
    opcionesModalidad: [
      'Visita guiada a la propiedad',
      'Envío de ficha y ubicación por WhatsApp',
      'Atención en oficina'
    ],
    opcionesRequisitos: [
      'CI vigente',
      'Comprobante de ingresos o referencia laboral',
      'Reserva / seña según propiedad'
    ],
    opcionesDerivar: ['negociacion', 'descuento', 'contrato', 'reclamo'],
    catalogoPredefinido: [
      { nombre: 'Lote en cuotas (desde)', precio: 550000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Cuota mensual' },
      { nombre: 'Entrega inicial terreno', precio: 5000000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Financiación propia' },
      { nombre: 'Alquiler departamento', precio: 1800000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Mensual' },
      { nombre: 'Alquiler casa', precio: 2500000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Mensual' },
      { nombre: 'Casa en venta (desde)', precio: 350000000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Consultar ficha' },
      { nombre: 'Salón comercial', precio: 3000000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Alquiler mensual' }
    ],
    productosSugeridos: [
      { nombre: 'Lote en cuotas (desde)', precio: 550000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Cuota mensual' },
      { nombre: 'Alquiler departamento', precio: 1800000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Mensual' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Cómo funciona la financiación?',
        keywords: 'financian, financiacion, cuotas, entrega, credito, plazo, requisitos',
        respuesta: 'Contamos con planes en cuotas y financiación. Decinos qué propiedad o zona te interesa y si buscás compra o alquiler para pasarte la ficha.'
      }
    ],
    faqsRapidas: [],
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
    usaTurnoHorario: true,
    etiquetaCatalogo: 'servicios y cotizaciones',
    turnosDefault: {
      manana: { activo: true, horaInicio: '08:00', horaFin: '12:00' },
      tarde: { activo: true, horaInicio: '13:30', horaFin: '17:30' },
      noche: { activo: false, horaInicio: '18:00', horaFin: '20:00' }
    },
    modulos: [
      { id: 'cotizaciones', label: 'Cotizaciones y precios', default: true },
      { id: 'turnos_taller', label: 'Turnos de taller / service', default: true },
      { id: 'repuestos', label: 'Consulta de repuestos', default: true },
      { id: 'financiacion', label: 'Financiación / entrega', default: false },
      { id: 'garantia', label: 'Garantía y postventa', default: false },
      { id: 'pagos', label: 'Medios de pago', default: true }
    ],
    opcionesModalidad: [
      'Atención en taller con turno',
      'Presupuesto por WhatsApp',
      'Envío de repuestos'
    ],
    opcionesRequisitos: [
      'Marca del vehículo o moto',
      'Modelo y año',
      'Servicio o repuesto solicitado',
      'Chapa / VIN (si es repuesto específico)'
    ],
    opcionesDerivar: ['reclamo', 'garantia', 'descuento', 'factura', 'presupuesto especial'],
    catalogoPredefinido: [
      { nombre: 'Service básico auto (aceite/filtros)', precio: 250000, turno: 'completo', horaInicio: '08:00', horaFin: '17:30', descripcion: 'Con turno' },
      { nombre: 'Service moto', precio: 90000, turno: 'completo', horaInicio: '08:00', horaFin: '17:30', descripcion: 'Revisión general' },
      { nombre: 'Diagnóstico computarizado', precio: 150000, turno: 'completo', horaInicio: '08:00', horaFin: '17:30', descripcion: 'Escáner' },
      { nombre: 'Alineación y balanceo', precio: 120000, turno: 'completo', horaInicio: '08:00', horaFin: '17:30', descripcion: 'Turno previo' },
      { nombre: 'Cambio de pastillas de freno', precio: 180000, turno: 'completo', horaInicio: '08:00', horaFin: '17:30', descripcion: 'Mano de obra' },
      { nombre: 'Lavado completo', precio: 50000, turno: 'completo', horaInicio: '08:00', horaFin: '17:30', descripcion: 'Auto' }
    ],
    productosSugeridos: [
      { nombre: 'Service básico auto (aceite/filtros)', precio: 250000, turno: 'completo', horaInicio: '08:00', horaFin: '17:30', descripcion: 'Con turno' },
      { nombre: 'Service moto', precio: 90000, turno: 'completo', horaInicio: '08:00', horaFin: '17:30', descripcion: 'Revisión general' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Tienen un repuesto en stock?',
        keywords: 'repuesto, pieza, accesorio, filtro, pastilla, bateria, cubierta, stock',
        respuesta: 'Para cotizarte el repuesto exacto, envianos marca, modelo y año del vehículo o moto.'
      }
    ],
    faqsRapidas: [],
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
    },
    respuestasFormal: {
      saludoSinNombre: [
        '{saludo}. Gracias por escribir a {negocio}. ¿Con quién tengo el gusto?',
        '{saludo}. En {negocio} estamos para ayudarle. ¿Busca turno de taller, service o repuesto?'
      ],
      saludoConNombre: [
        '{saludo}{conNombre}. ¿Qué vehículo o moto necesita revisar o cotizar?',
        '{saludo}{conNombre}. ¿Consulta por service, repuesto o cotización?'
      ],
      trasNombre: [
        'Mucho gusto, {nombre}. ¿Busca turno de taller, service o algún repuesto?',
        'Encantado/a, {nombre}. Indíqueme marca, modelo y año o qué necesita cotizar.'
      ],
      aperturaConsulta: [
        'Con mucho gusto{conNombre}. Dígame qué vehículo o moto tiene y qué servicio busca.',
        'Por supuesto{conNombre}. ¿Consulta por cotización, repuesto o turno de taller?'
      ]
    }
  },

  financiera: {
    id: 'financiera',
    nombre: 'Financieras, cooperativas y casas de crédito',
    resumen: 'Requisitos, vencimientos, cobranzas',
    usaTurnoHorario: false,
    etiquetaCatalogo: 'productos financieros',
    turnosDefault: {
      manana: { activo: true, horaInicio: '08:00', horaFin: '12:00' },
      tarde: { activo: true, horaInicio: '13:30', horaFin: '17:00' },
      noche: { activo: false, horaInicio: '18:00', horaFin: '20:00' }
    },
    modulos: [
      { id: 'requisitos', label: 'Requisitos de crédito', default: true },
      { id: 'vencimientos', label: 'Vencimientos y pagos', default: true },
      { id: 'cobranzas', label: 'Cobranzas y comprobantes', default: true },
      { id: 'simulador', label: 'Montos y cuotas de referencia', default: true },
      { id: 'pagos', label: 'Canales de pago / Alias', default: true },
      { id: 'horarios', label: 'Horarios y sucursales', default: true }
    ],
    opcionesModalidad: [
      'Atención en sucursal',
      'Evaluación digital por WhatsApp',
      'Cobranza en bocas de pago'
    ],
    opcionesRequisitos: [
      'CI vigente',
      'Comprobante de ingresos (IPS, factura o recibo)',
      'Factura de servicio (ANDE/ESSAP)',
      'No se piden contraseñas ni PIN'
    ],
    opcionesDerivar: ['saldo', 'vencimiento', 'cobranza', 'reclamo', 'atraso'],
    catalogoPredefinido: [
      { nombre: 'Préstamo personal (desde)', precio: 1000000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Sujeto a evaluación' },
      { nombre: 'Cuota de referencia', precio: 150000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Según plazo' },
      { nombre: 'Inscripción de socio', precio: 50000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Pago único' },
      { nombre: 'Cuota social / aporte', precio: 30000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Mensual' }
    ],
    productosSugeridos: [
      { nombre: 'Préstamo personal (desde)', precio: 1000000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Sujeto a evaluación' },
      { nombre: 'Cuota de referencia', precio: 150000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Según plazo' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Cómo consulto mi vencimiento o saldo?',
        keywords: 'vencimiento, vence, saldo, deuda, cuota, estado de cuenta, cobranza, atraso',
        respuesta: 'Por seguridad, un asesor verificará tu cuenta. Envianos tu nombre completo y en breve te confirmamos tu vencimiento y saldo.'
      }
    ],
    faqsRapidas: [],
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
    usaTurnoHorario: false,
    etiquetaCatalogo: 'productos y envíos',
    turnosDefault: {
      manana: { activo: true, horaInicio: '08:00', horaFin: '12:00' },
      tarde: { activo: true, horaInicio: '13:30', horaFin: '18:00' },
      noche: { activo: false, horaInicio: '18:00', horaFin: '21:00' }
    },
    modulos: [
      { id: 'stock', label: 'Stock y disponibilidad', default: true },
      { id: 'precios', label: 'Precios / catálogo (Gs)', default: true },
      { id: 'envios', label: 'Envíos y delivery', default: true },
      { id: 'seguimiento', label: 'Seguimiento de pedidos', default: true },
      { id: 'cambios', label: 'Cambios y garantía', default: false },
      { id: 'mayorista', label: 'Precios mayoristas', default: false },
      { id: 'pagos', label: 'Medios de pago / Alias', default: true }
    ],
    opcionesModalidad: [
      'Delivery zona local en el día',
      'Envíos al interior por encomienda',
      'Retiro en tienda sin costo'
    ],
    opcionesRequisitos: [
      'Producto elegido',
      'Cantidad / talle / color',
      'Dirección o ciudad de envío',
      'Comprobante de pago'
    ],
    opcionesDerivar: ['reclamo', 'cambio', 'garantia', 'mayorista', 'factura'],
    catalogoPredefinido: [
      { nombre: 'Delivery zona local', precio: 15000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Entrega en el día' },
      { nombre: 'Envío al interior', precio: 30000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Encomienda' },
      { nombre: 'Producto minorista', precio: 120000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Consultar stock' },
      { nombre: 'Combo / Pack mayorista', precio: 350000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Precio por cantidad' }
    ],
    productosSugeridos: [
      { nombre: 'Delivery zona local', precio: 15000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Entrega en el día' },
      { nombre: 'Envío al interior', precio: 30000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Encomienda' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Tienen stock / talle / color?',
        keywords: 'stock, disponible, hay, queda, talle, color, medida, modelo',
        respuesta: 'Envianos el nombre o captura del producto (y talle/color si aplica) para confirmarte stock al instante.'
      }
    ],
    faqsRapidas: [
      {
        pregunta: '¿Hacen cambios o devoluciones?',
        keywords: 'cambio, cambios, devolucion, devolver, garantia',
        respuesta: 'Consultanos tu caso con el comprobante de compra para confirmar si aplica cambio o garantía.'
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
    },
    respuestasFormal: {
      saludoSinNombre: [
        '{saludo}. Bienvenido/a a {negocio}. ¿Con quién tengo el gusto?',
        '{saludo}. Gracias por comunicarse con {negocio}. ¿Qué producto está buscando?'
      ],
      saludoConNombre: [
        '{saludo}{conNombre}. ¿Busca algún producto en particular o desea consultar precios?',
        '{saludo}{conNombre}. ¿En qué puedo ayudarle hoy?'
      ],
      trasNombre: [
        'Mucho gusto, {nombre}. ¿Qué producto está buscando hoy?',
        'Encantado/a, {nombre}. Dígame si desea consultar stock, precios o envíos.'
      ],
      aperturaConsulta: [
        'Con mucho gusto{conNombre}. Dígame qué producto busca o si desea consultar su envío.',
        'Por supuesto{conNombre}. ¿Qué necesita saber?'
      ]
    }
  },

  servicios_tecnicos: {
    id: 'servicios_tecnicos',
    nombre: 'Internet, TV y servicios técnicos',
    resumen: 'Reclamos, pagos, visitas técnicas',
    usaTurnoHorario: true,
    etiquetaCatalogo: 'planes y servicios',
    turnosDefault: {
      manana: { activo: true, horaInicio: '08:00', horaFin: '12:00' },
      tarde: { activo: true, horaInicio: '13:30', horaFin: '17:30' },
      noche: { activo: false, horaInicio: '18:00', horaFin: '21:00' }
    },
    modulos: [
      { id: 'reclamos', label: 'Reclamos y fallas', default: true },
      { id: 'visitas', label: 'Visitas técnicas', default: true },
      { id: 'planes', label: 'Planes y precios (Gs)', default: true },
      { id: 'pagos', label: 'Pagos y reconexión', default: true },
      { id: 'cobertura', label: 'Cobertura por zona', default: false },
      { id: 'facturacion', label: 'Facturación', default: false }
    ],
    opcionesModalidad: [
      'Visita técnica a domicilio',
      'Soporte remoto por WhatsApp',
      'Instalación en el día según agenda'
    ],
    opcionesRequisitos: [
      'Nombre del titular',
      'Dirección exacta o ubicación Maps',
      'Teléfono de contacto',
      'Detalle de la falla o servicio solicitado'
    ],
    opcionesDerivar: ['reclamo', 'corte', 'baja', 'factura', 'queja'],
    catalogoPredefinido: [
      { nombre: 'Plan hogar básico', precio: 100000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Mensual' },
      { nombre: 'Plan fibra / familia', precio: 150000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Mensual' },
      { nombre: 'Plan empresa', precio: 250000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Mensual' },
      { nombre: 'Instalación nueva', precio: 100000, turno: 'completo', horaInicio: '08:00', horaFin: '17:00', descripcion: 'Pago único' },
      { nombre: 'Visita técnica', precio: 80000, turno: 'completo', horaInicio: '08:00', horaFin: '17:00', descripcion: 'Según diagnóstico' },
      { nombre: 'Reconexión de servicio', precio: 25000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Post-pago' }
    ],
    productosSugeridos: [
      { nombre: 'Plan hogar básico', precio: 100000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Mensual' },
      { nombre: 'Plan fibra / familia', precio: 150000, turno: 'unico', horaInicio: '', horaFin: '', descripcion: 'Mensual' },
      { nombre: 'Instalación nueva', precio: 100000, turno: 'completo', horaInicio: '08:00', horaFin: '17:00', descripcion: 'Pago único' }
    ],
    faqsSugeridas: [
      {
        pregunta: 'No tengo internet / señal / anda lento',
        keywords: 'reclamo, sin internet, sin senal, lento, cortado, corte, se corta, falla, no funciona, wifi, router, soporte',
        respuesta: 'Lamentamos el inconveniente. Probá reiniciar tu equipo 30 segundos. Si sigue igual, pasanos el nombre del titular y dirección/barrio para registrar el reclamo o visita técnica.'
      }
    ],
    faqsRapidas: [],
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
    },
    respuestasFormal: {
      saludoSinNombre: [
        '{saludo}. Bienvenido/a al soporte de {negocio}. ¿Con quién tengo el gusto?',
        '{saludo}. Gracias por contactar a {negocio}. ¿Tiene una falla técnica, consulta de planes o pago?'
      ],
      saludoConNombre: [
        '{saludo}{conNombre}. ¿En qué puedo ayudarle hoy desde soporte?',
        '{saludo}{conNombre}. ¿Tiene algún inconveniente con el servicio o desea consultar planes?'
      ],
      trasNombre: [
        'Mucho gusto, {nombre}. ¿Tiene un inconveniente técnico, desea ver planes o informar un pago?',
        'Encantado/a, {nombre}. Indíqueme en qué puedo ayudarle.'
      ],
      aperturaConsulta: [
        'Con mucho gusto{conNombre}. ¿Su consulta es por una falla, planes o pagos?',
        'Por supuesto{conNombre}. Dígame qué inconveniente o consulta tiene.'
      ]
    }
  },

  belleza_fitness: {
    id: 'belleza_fitness',
    nombre: 'Peluquerías, spas y gimnasios',
    resumen: 'Reservas y renovaciones',
    usaTurnoHorario: true,
    etiquetaCatalogo: 'servicios y planes',
    turnosDefault: {
      manana: { activo: true, horaInicio: '07:00', horaFin: '12:00' },
      tarde: { activo: true, horaInicio: '13:00', horaFin: '18:00' },
      noche: { activo: true, horaInicio: '18:00', horaFin: '22:00' }
    },
    modulos: [
      { id: 'reservas', label: 'Reservas de turnos', default: true },
      { id: 'renovaciones', label: 'Renovaciones y planes', default: true },
      { id: 'precios', label: 'Lista de servicios (Gs)', default: true },
      { id: 'horarios', label: 'Horarios y clases', default: true },
      { id: 'pagos', label: 'Medios de pago / Alias', default: true },
      { id: 'promos', label: 'Combos / paquetes', default: false }
    ],
    opcionesModalidad: [
      'Con reserva previa',
      'Por orden de llegada',
      'Planes mensuales con acceso libre'
    ],
    opcionesRequisitos: [
      'Nombre completo',
      'Servicio o plan elegido',
      'Día y hora preferida'
    ],
    opcionesDerivar: ['reclamo', 'queja', 'descuento', 'cancelacion'],
    catalogoPredefinido: [
      { nombre: 'Corte clásico', precio: 40000, turno: 'completo', horaInicio: '09:00', horaFin: '20:00', descripcion: 'Con turno' },
      { nombre: 'Corte + barba', precio: 60000, turno: 'completo', horaInicio: '09:00', horaFin: '20:00', descripcion: 'Combo' },
      { nombre: 'Peinado / Brushing', precio: 60000, turno: 'completo', horaInicio: '09:00', horaFin: '19:00', descripcion: 'Turno previo' },
      { nombre: 'Manicura / Pedicura', precio: 70000, turno: 'completo', horaInicio: '09:00', horaFin: '19:00', descripcion: 'Sesión' },
      { nombre: 'Masaje relajante', precio: 120000, turno: 'tarde', horaInicio: '13:00', horaFin: '20:00', descripcion: '60 min' },
      { nombre: 'Mensualidad gimnasio', precio: 150000, turno: 'completo', horaInicio: '06:00', horaFin: '22:00', descripcion: 'Acceso libre' },
      { nombre: 'Pase diario', precio: 25000, turno: 'completo', horaInicio: '06:00', horaFin: '22:00', descripcion: '1 día' },
      { nombre: 'Personal trainer', precio: 300000, turno: 'manana', horaInicio: '06:00', horaFin: '11:00', descripcion: 'Mensual' }
    ],
    productosSugeridos: [
      { nombre: 'Corte clásico', precio: 40000, turno: 'completo', horaInicio: '09:00', horaFin: '20:00', descripcion: 'Con turno' },
      { nombre: 'Mensualidad gimnasio', precio: 150000, turno: 'completo', horaInicio: '06:00', horaFin: '22:00', descripcion: 'Acceso libre' }
    ],
    faqsSugeridas: [
      {
        pregunta: '¿Cómo renuevo mi mensualidad o membresía?',
        keywords: 'renovar, renovacion, membresia, mensualidad, vencio, vencer, cuota, plan',
        respuesta: 'Podés renovar tu plan abonando por transferencia o en el local. Envianos tu nombre y comprobante para actualizar tu fecha enseguida.'
      }
    ],
    faqsRapidas: [],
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
    },
    respuestasFormal: {
      saludoSinNombre: [
        '{saludo}. Bienvenido/a a {negocio}. ¿Con quién tengo el gusto?',
        '{saludo}. Gracias por escribir a {negocio}. ¿Desea reservar un turno o consultar planes?'
      ],
      saludoConNombre: [
        '{saludo}{conNombre}. ¿Desea agendar un turno o renovar su plan?',
        '{saludo}{conNombre}. ¿En qué puedo ayudarle hoy?'
      ],
      trasNombre: [
        'Mucho gusto, {nombre}. ¿Desea reservar un turno o consultar planes y renovaciones?',
        'Encantado/a, {nombre}. Indíqueme qué servicio o horario está buscando.'
      ],
      aperturaConsulta: [
        'Con mucho gusto{conNombre}. ¿Desea reservar un turno, ver precios o renovar su plan?',
        'Por supuesto{conNombre}. Dígame qué servicio le interesa.'
      ]
    }
  }
};

export const LISTA_RUBROS = Object.values(RUBROS);

// Compatibilidad con negocios creados con el rubro anterior "educacion"
export function obtenerRubro(rubroId) {
  if (rubroId === 'educacion') return RUBROS.escuela;
  return RUBROS[rubroId] || null;
}

export function crearTurnosDefault(rubroId) {
  const rubro = obtenerRubro(rubroId);
  const base = rubro?.turnosDefault || {
    manana: { activo: true, horaInicio: '07:00', horaFin: '11:00' },
    tarde: { activo: true, horaInicio: '13:00', horaFin: '17:00' },
    noche: { activo: false, horaInicio: '18:00', horaFin: '22:00' }
  };
  return {
    manana: { ...base.manana },
    tarde: { ...base.tarde },
    noche: { ...base.noche }
  };
}

/**
 * Devuelve la configuración normalizada de los 3 turnos principales (manana, tarde, noche).
 * Compatible con negocios antiguos que aún no tenían `turnosConfig`.
 */
export function obtenerTurnosConfig(negocio = {}) {
  const base = crearTurnosDefault(negocio?.rubroId);
  const guardados = negocio?.turnosConfig;

  if (guardados && typeof guardados === 'object') {
    const res = {};
    for (const id of TURNOS_PRINCIPALES) {
      const def = base[id] || TURNOS_HORARIO[id];
      const g = guardados[id];
      if (g && typeof g === 'object') {
        res[id] = {
          activo: Boolean(g.activo),
          horaInicio: typeof g.horaInicio === 'string' && g.horaInicio ? g.horaInicio : def.horaInicio,
          horaFin: typeof g.horaFin === 'string' && g.horaFin ? g.horaFin : def.horaFin
        };
      } else {
        res[id] = { ...def };
      }
    }
    return res;
  }

  // Negocios sin turnosConfig: inferir desde productos si algún turno está en uso
  const productos = Array.isArray(negocio?.productos) ? negocio.productos : [];
  for (const p of productos) {
    if (TURNOS_PRINCIPALES.includes(p?.turno)) {
      base[p.turno].activo = true;
    }
  }
  return base;
}

export function obtenerTurnosActivos(negocio = {}) {
  const cfg = obtenerTurnosConfig(negocio);
  return TURNOS_PRINCIPALES
    .filter((id) => cfg[id]?.activo)
    .map((id) => ({
      id,
      label: TURNOS_HORARIO[id].label,
      shortLabel: TURNOS_HORARIO[id].shortLabel,
      horaInicio: cfg[id].horaInicio || TURNOS_HORARIO[id].horaInicio,
      horaFin: cfg[id].horaFin || TURNOS_HORARIO[id].horaFin
    }));
}

export function formatearListaTurnos(turnosActivos = [], conector = ' o ') {
  const nombres = turnosActivos.map((t) => (typeof t === 'string' ? t : t.label.toLowerCase()));
  if (nombres.length === 0) return 'horario a confirmar';
  if (nombres.length === 1) return nombres[0];
  return `${nombres.slice(0, -1).join(', ')}${conector}${nombres[nombres.length - 1]}`;
}

export function formatearResumenTurnos(negocio = {}) {
  const activos = obtenerTurnosActivos(negocio);
  if (activos.length === 0) return '';
  return activos
    .map((t) => {
      const h = t.horaInicio && t.horaFin ? `${t.horaInicio} a ${t.horaFin} hs` : '';
      return h ? `${t.label} (${h})` : t.label;
    })
    .join(' | ');
}

export function formatearGs(valor) {
  if (valor === null || valor === undefined || valor === '') return '';
  const texto = String(valor).trim();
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

export function formatearTurnoHorario(item, turnosConfig = null) {
  const turnoId = item?.turno;
  const turnoObj = TURNOS_HORARIO[turnoId];
  const nombreTurno = turnoObj && turnoObj.id !== 'unico' ? turnoObj.label : '';
  const cfgTurno = turnosConfig && TURNOS_PRINCIPALES.includes(turnoId) ? turnosConfig[turnoId] : null;
  const ini = item?.horaInicio || cfgTurno?.horaInicio || '';
  const fin = item?.horaFin || cfgTurno?.horaFin || '';
  const horario = ini && fin ? `${ini} a ${fin} hs` : '';
  return [nombreTurno, horario].filter(Boolean).join(', ');
}

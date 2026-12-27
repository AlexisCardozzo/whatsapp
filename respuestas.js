// ============================================================
// BANCO AMPLIO DE RESPUESTAS NATURALES (200+ SITUACIONES, 250+ VARIANTES)
// ============================================================
// Regla de oro: responder ÚNICAMENTE lo que la persona preguntó,
// con calidez humana, variedad de frases y usando SOLO datos oficiales.
import { CONOCIMIENTO_NSL as C } from './conocimiento.js';

export function normalizarTexto(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function distanciaLevenshtein(a, b) {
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

export function contienePalabraAproximada(textoNormalizado, objetivos, maxDist = 1) {
  const palabras = textoNormalizado.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  for (const p of palabras) {
    if (p.length < 4) continue;
    for (const obj of objetivos) {
      if (p === obj) return true;
      const limite = obj.length >= 7 ? Math.max(maxDist, 2) : maxDist;
      if (Math.abs(p.length - obj.length) <= limite && distanciaLevenshtein(p, obj) <= limite) {
        return true;
      }
    }
  }
  return false;
}

export function elegirVariante(opciones, ultimaRespuesta = '') {
  const lista = Array.isArray(opciones) ? opciones : [opciones];
  const filtradas = lista.filter((op) => op !== ultimaRespuesta);
  const pool = filtradas.length > 0 ? filtradas : lista;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function descripcionNivel(nivel) {
  if (nivel === 'inicial') return 'Nivel Inicial (Prejardín, Jardín y Preescolar)';
  if (nivel === 'eeb1') return 'EEB (1° y 2° grado)';
  if (nivel === 'eeb2') return 'EEB (3° a 6° grado)';
  if (nivel === 'eeb') return 'Educación Escolar Básica (1° a 6° grado)';
  return '';
}

export function obtenerNombreOcasional(nombre, historial = [], usarOcasional = true) {
  if (!nombre) return '';
  if (!usarOcasional) return `, ${nombre}`;
  const ultimoBot = [...historial].reverse().find((m) => m.role === 'assistant')?.content || '';
  if (ultimoBot.includes(nombre)) return '';
  return `, ${nombre}`;
}

export function esSoloEmojis(texto) {
  return /^[\s👍👌🙏❤️💙😊🙌✨👋🤝🎉👏]+$/.test(texto || '');
}

export function esAfirmativa(t) {
  const limpio = (t || '').replace(/^[¿¡\s]+/, '').trim();
  return /^(si+|sip|sii+|si[,!\s]+por favor|si[,!\s]+porfa|si[,!\s]+me gustaria|me gustaria|me interesa|quiero saber mas|quiero hacerlo|quisiera|puede ser|dale|bueno|claro|claro que si|por supuesto|ok|okay|de una|de acuerdo|esta bien|perfecto|genial|me parece bien|quiero|va|acepto|hagamoslo|como no|seguro|buenisimo|joya)[!.,\s]*$/.test(limpio);
}

export function esNegativa(t) {
  const limpio = (t || '').replace(/^[¿¡\s]+/, '').trim();
  return /^(no|nop|todavia no|ahora no|despues|mas adelante|solo queria saber|solo averiguo|por ahora no|gracias nomas|no gracias|quizas despues)[!.,\s]*$/.test(limpio);
}

export function detectarNivel(t, nivelPrevio = '') {
  const mencionaInicial =
    /(inicial|pre\s*-?\s*jardin|jardin|pre\s*-?\s*e?scolar|prscolar|prescolr|precolar)/.test(t) ||
    contienePalabraAproximada(t, ['preescolar', 'prescolar', 'prejardin', 'jardin', 'inicial'], 2);

  const mencionaPrimerCiclo = /(1\.?\s*[°º]|1er|1ro|primer|2\.?\s*[°º]|2do|segundo)\s*(grado)?/.test(t);
  const mencionaSegundoCiclo = /(3\.?\s*[°º]|3er|3ro|tercer|4\.?\s*[°º]|4to|cuarto|5\.?\s*[°º]|5to|quinto|6\.?\s*[°º]|6to|sexto)\s*(grado)?/.test(t);
  const mencionaEEB =
    /(eeb|basica|primaria)/.test(t) ||
    (/\bgrado\b(?!\s*:)/.test(t) && !mencionaInicial) ||
    mencionaPrimerCiclo ||
    mencionaSegundoCiclo ||
    contienePalabraAproximada(t, ['primaria', 'basica'], 1);

  const mencionoNivel = mencionaInicial || mencionaEEB;

  let nivelActual = nivelPrevio;
  if (mencionaInicial && !mencionaEEB) nivelActual = 'inicial';
  else if (mencionaPrimerCiclo && !mencionaSegundoCiclo && !mencionaInicial) nivelActual = 'eeb1';
  else if (mencionaSegundoCiclo && !mencionaPrimerCiclo && !mencionaInicial) nivelActual = 'eeb2';
  else if (mencionaEEB && !mencionaInicial) nivelActual = 'eeb';
  else if (mencionaInicial && mencionaEEB) nivelActual = 'todos';

  return { nivelActual, mencionoNivel };
}

// ============================================================
// BANCO DE RESPUESTAS: 205 SITUACIONES CON VARIANTES HUMANAS
// ============================================================
export const BANCO_RESPUESTAS = {
  // 1-10: Saludos y bienvenida (mínimo 5-6 variantes cortas y naturales)
  saludoInicialSinNombre: ({ saludoHora }) => [
    `${saludoHora}! ¿Con quién tengo el gusto?`,
    `${saludoHora}! ¿Qué tal? ¿En qué te puedo ayudar?`,
    `¡Hola! Qué bueno que nos escribas. ¿Cómo te llamás?`,
    `${saludoHora}! Bienvenido/a a ${C.nombre}. ¿En qué te puedo dar una mano?`,
    `¡Buenas! ¿Cómo estás? Contame qué consulta tenés.`,
    `${saludoHora}! Acá estamos para ayudarte. ¿Me decís tu nombre?`
  ],
  saludoInicialConNombre: ({ saludoHora, nombre }) => [
    `${saludoHora}, ${nombre}! ¿En qué te puedo ayudar hoy?`,
    `¡Hola, ${nombre}! Qué gusto saludarte. ¿Qué estabas buscando?`,
    `${saludoHora}, ${nombre}! Contame, ¿en qué te doy una mano?`,
    `¡Hola, ${nombre}! ¿Cómo estás? Decime qué necesitás saber.`,
    `${saludoHora}, ${nombre}! Bienvenido/a de nuevo. ¿Qué consulta tenés?`,
    `¡Buenas, ${nombre}! ¿En qué te podemos ayudar en ${C.nombre}?`
  ],
  saludoManana: ({ conNombre }) => [
    `¡Buenos días${conNombre}! ¿En qué te puedo ayudar?`,
    `¡Buen día${conNombre}! Contame qué necesitás.`,
    `¡Hola, buen día${conNombre}! ¿Qué consulta tenés hoy?`,
    `¡Buenos días${conNombre}! Qué gusto, ¿cómo te ayudo?`,
    `¡Buen día${conNombre}! Acá estamos a las órdenes, decime.`
  ],
  saludoTarde: ({ conNombre }) => [
    `¡Buenas tardes${conNombre}! ¿En qué te puedo ayudar?`,
    `¡Hola, buenas tardes${conNombre}! Contame.`,
    `¡Buenas${conNombre}! ¿Qué consulta tenés esta tarde?`,
    `¡Buenas tardes${conNombre}! ¿Cómo te puedo dar una mano?`,
    `¡Hola${conNombre}, buenas tardes! Decime qué necesitás saber.`
  ],
  saludoNoche: ({ conNombre }) => [
    `¡Buenas noches${conNombre}! ¿En qué te puedo ayudar?`,
    `¡Hola, buenas noches${conNombre}! Contame qué consulta tenés.`,
    `¡Buenas noches${conNombre}! Decime y te respondo con gusto.`,
    `¡Hola${conNombre}! A las órdenes, ¿qué necesitás saber?`,
    `¡Buenas noches${conNombre}! ¿Cómo te puedo ayudar hoy?`
  ],
  saludoPosteriorNormal: ({ conNombre }) => [
    `¡Hola de nuevo${conNombre}! ¿En qué más te ayudo?`,
    `¡Hola${conNombre}! Contame, ¿te quedó alguna otra duda?`,
    `¡Buenas${conNombre}! Seguimos por acá, ¿qué necesitás?`,
    `¡Hola${conNombre}! ¿En qué te doy una mano ahora?`,
    `¡Acá estamos${conNombre}! ¿Tenés otra consulta?`
  ],
  saludoPosteriorCita: ({ conNombre }) => [
    `¡Hola de nuevo${conNombre}! ¿Pudiste ver qué día te queda bien pasar?`,
    `¡Hola${conNombre}! ¿Querés que retomemos lo de la visita?`,
    `¡Buenas${conNombre}! Decime qué día te vendría cómodo acercarte.`,
    `¡Hola${conNombre}! Seguimos atentos para coordinar tu visita.`,
    `¡Qué tal${conNombre}! ¿Cuándo te gustaría pasar a conocernos?`
  ],
  saludoInformal: ({ conNombre }) => [
    `¡Hola${conNombre}! Todo bien, ¿y vos? ¿En qué te ayudo?`,
    `¡Buenas${conNombre}! Contame, ¿qué estabas buscando?`,
    `¡Hola${conNombre}! Acá todo bien, decime qué necesitás.`,
    `¡Holis${conNombre}! ¿Qué consulta tenés?`,
    `¡Hey, hola${conNombre}! ¿Cómo te doy una mano?`
  ],
  comoEstas: ({ conNombre }) => [
    `¡Todo súper bien${conNombre}, gracias! ¿En qué te ayudo hoy?`,
    `¡Muy bien por suerte${conNombre}! ¿Y vos? Contame.`,
    `¡Todo excelente${conNombre}! ¿Qué consulta tenés?`,
    `¡Bien, gracias por preguntar${conNombre}! ¿Cómo te doy una mano?`,
    `¡Súper bien${conNombre}! Acá a las órdenes, decime.`
  ],
  quienHabla: ({ conNombre }) => [
    `Te habla el equipo de Admisiones de ${C.nombre}${conNombre}. ¿En qué te ayudo?`,
    `Soy del área de consultas de ${C.nombre}${conNombre}. Contame.`,
    `Te escribe la asesoría de ${C.nombre}${conNombre}. ¿Qué necesitás saber?`,
    `Soy de Secretaría de ${C.nombre}${conNombre}. ¿Cómo te doy una mano?`,
    `Te atiende el equipo de ${C.nombre} en ${C.ciudad}${conNombre}. Decime.`
  ],

  // 11-20: Nombres y presentación
  pedirGradoTrasNombre: ({ nombreExtraido }) => [
    `¡Mucho gusto, ${nombreExtraido}! ¿Para qué grado o nivel buscás?`,
    `¡Encantado, ${nombreExtraido}! Contame qué consulta tenés.`,
    `¡Un gusto, ${nombreExtraido}! ¿En qué te puedo ayudar hoy?`,
    `¡Qué bueno conocerte, ${nombreExtraido}! ¿Para qué edad o grado consultás?`,
    `¡Gracias, ${nombreExtraido}! Decime en qué te doy una mano.`
  ],
  nombreConTemaPrevio: ({ nombreExtraido }) => [
    `¡Mucho gusto, ${nombreExtraido}! ¿Seguimos con tu consulta o querés coordinar una visita?`,
    `¡Encantado, ${nombreExtraido}! ¿Te quedó alguna duda?`,
    `¡Un gusto, ${nombreExtraido}! ¿En qué más te ayudo?`,
    `¡Gracias, ${nombreExtraido}! ¿Querés ver algún otro dato?`,
    `¡Perfecto, ${nombreExtraido}! Seguimos desde donde quedamos.`
  ],
  pedirNombreAmable: () => [
    `¿Con quién tengo el gusto?`,
    `¿Me decís tu nombre así te atiendo mejor?`,
    `¿Cómo te llamás?`,
    `¿A nombre de quién te atiendo?`,
    `¿Me compartís tu nombre, por favor?`
  ],
  noEntendiNombre: () => [
    `Disculpame, ¿me repetís tu nombre así te agendo bien? `
  ],
  confirmarNombreEnChat: ({ nombre }) => [
    `¡Perfecto, ${nombre}! Ya te tengo agendado/a por acá `
  ],
  agradecerPresentacion: ({ nombre }) => [
    `¡Gracias, ${nombre}! Contame en qué te puedo asesorar.`
  ],
  saludoConNombreYGradoPendiente: ({ conNombre }) => [
    `¿Para qué grado o nivel estabas buscando lugar${conNombre}?`
  ],
  consultaParaHijo: ({ conNombre }) => [
    `¡Qué lindo${conNombre}! Decime para qué grado o edad sería así te doy el dato exacto.`,
    `¡Genial${conNombre}! ¿Para qué grado estás buscando lugar para tu hijo/a?`
  ],
  consultaParaHija: ({ conNombre }) => [
    `¡Qué lindo${conNombre}! Contame, ¿para qué grado estás buscando lugar para tu hija?`,
    `¡Excelente${conNombre}! ¿Para qué nivel o grado sería?`
  ],
  consultaParaSobrinoNieto: ({ conNombre }) => [
    `¡Con mucho gusto${conNombre}! Decime para qué grado o nivel están buscando lugar.`
  ],

  // 21-35: Confirmación de nivel solo (sin volcar datos no pedidos)
  nivelSoloConfirmacion: ({ conNombre, nivelTxt }) => [
    `¡Perfecto${conNombre}! Tenemos lugar para ${nivelTxt}  ¿Qué te gustaría saber primero: horarios, costos o requisitos?`,
    `¡Excelente${conNombre}! Para ${nivelTxt} tenemos lugares disponibles  ¿Querés que te pase los horarios, los costos o los requisitos?`,
    `Anotado ${nivelTxt}${conNombre}  ¿Qué dato necesitás consultar primero (horarios, cuotas, requisitos) o preferís agendar una visita?`,
    `¡Qué bien${conNombre}! Contame qué te gustaría saber sobre ${nivelTxt}: ¿horarios, precios o cómo inscribir?`
  ],
  nivelPrejardinSolo: ({ conNombre }) => [
    `¡Genial${conNombre}! Para Prejardín (Nivel Inicial) tenemos lugar  ¿Querés saber horarios, costos o requisitos?`,
    `¡Qué lindo Prejardín${conNombre}! Contame qué necesitás saber: ¿horarios, cuotas o requisitos?`
  ],
  nivelJardinSolo: ({ conNombre }) => [
    `¡Perfecto${conNombre}! Tenemos lugar para Jardín (Nivel Inicial)  ¿Te paso los horarios, los costos o los requisitos?`,
    `¡Anotado Jardín${conNombre}! ¿Qué te gustaría consultar primero: horarios, precios o inscripción?`
  ],
  nivelPreescolarSolo: ({ conNombre }) => [
    `¡Excelente${conNombre}! Para Preescolar (Nivel Inicial) tenemos lugar  ¿Querés que te pase horarios, costos o requisitos?`,
    `¡Perfecto, anotado Preescolar${conNombre}! ¿Qué dato te gustaría saber primero?`
  ],
  nivelPrimerGradoSolo: ({ conNombre }) => [
    `¡Genial${conNombre}! Tenemos lugar para 1° grado (EEB)  ¿Querés saber horarios, costos o requisitos?`
  ],
  nivelSegundoGradoSolo: ({ conNombre }) => [
    `¡Perfecto${conNombre}! Tenemos lugar para 2° grado (EEB)  ¿Te paso horarios, costos o requisitos?`
  ],
  nivelTercerGradoSolo: ({ conNombre }) => [
    `¡Excelente${conNombre}! Para 3° grado (EEB) tenemos lugar  ¿Qué querés consultar primero: horarios, costos o requisitos?`
  ],
  nivelCuartoGradoSolo: ({ conNombre }) => [
    `¡Perfecto${conNombre}! Tenemos lugar para 4° grado (EEB)  ¿Querés saber horarios, costos o requisitos?`
  ],
  nivelQuintoGradoSolo: ({ conNombre }) => [
    `¡Genial${conNombre}! Para 5° grado (EEB) tenemos lugar  ¿Qué te gustaría consultar primero?`
  ],
  nivelSextoGradoSolo: ({ conNombre }) => [
    `¡Excelente${conNombre}! Tenemos lugar para 6° grado (EEB)  ¿Te paso horarios, costos o requisitos?`
  ],
  nivelPrimariaGeneralSolo: ({ conNombre }) => [
    `¡Perfecto${conNombre}! En Educación Escolar Básica (1° a 6° grado) tenemos lugar  ¿Para qué grado sería o qué dato necesitás (horarios, costos, requisitos)?`
  ],
  nivelInicialGeneralSolo: ({ conNombre }) => [
    `¡Genial${conNombre}! En Nivel Inicial (Prejardín, Jardín y Preescolar) tenemos lugar  ¿Qué querés saber primero: horarios, costos o requisitos?`
  ],
  nivelYaAnotado: ({ conNombre, nivelTxt }) => [
    `Ya tengo anotado ${nivelTxt}${conNombre}  ¿Querés consultar horarios, costos, requisitos o coordinar una cita?`,
    `¡Sí${conNombre}, seguimos viendo lo de ${nivelTxt}! ¿Qué otro dato necesitás saber?`
  ],
  cambioDeNivel: ({ conNombre, nivelTxt }) => [
    `¡Dale${conNombre}, cambiamos a ${nivelTxt}!  ¿Qué te gustaría saber sobre este nivel?`
  ],
  variosHijosNiveles: ({ conNombre }) => [
    `¡Qué bien${conNombre}! Podemos ver lugar para ambos niveles  ¿Querés que empecemos por horarios, costos o requisitos?`
  ],

  // 36-55: Horarios específicos
  horarioInicialTarde: ({ conNombre }) => [
    `El horario de Nivel Inicial (Prejardín, Jardín y Preescolar) es de lunes a viernes de 13:00 a 16:30 hs (turno tarde)${conNombre}.`,
    `En Nivel Inicial las clases son a la tarde, de lunes a viernes de 13:00 a 16:30 hs${conNombre}.`
  ],
  horarioInicialSinManana: () => [
    `Nivel Inicial (Prejardín, Jardín y Preescolar) funciona únicamente en el turno tarde, de lunes a viernes de 13:00 a 16:30 hs (no tenemos turno mañana para ese nivel).`
  ],
  horarioEEB1: ({ conNombre }) => [
    `El horario de 1° y 2° grado es turno tarde, de lunes a viernes de 13:00 a 17:00 hs${conNombre}.`,
    `Para 1° y 2° grado el turno es a la tarde, de lunes a viernes de 13:00 a 17:00 hs.`
  ],
  horarioEEB1SinManana: () => [
    `1° y 2° grado funcionan únicamente en el turno tarde, de lunes a viernes de 13:00 a 17:00 hs (turno mañana es de 3° a 6°).`
  ],
  horarioEEB2: ({ conNombre }) => [
    `El horario de 3° a 6° grado es turno mañana, de lunes a viernes de 07:00 a 11:00 hs${conNombre}.`,
    `Para 3° a 6° grado las clases son a la mañana, de lunes a viernes de 07:00 a 11:00 hs.`
  ],
  horarioEEB2SinTarde: () => [
    `3° a 6° grado funcionan únicamente en el turno mañana, de lunes a viernes de 07:00 a 11:00 hs.`
  ],
  horarioEEBTodos: () => [
    `En EEB los horarios (lunes a viernes) son:\n• 1° y 2° grado: 13:00 a 17:00 hs (tarde)\n• 3° a 6° grado: 07:00 a 11:00 hs (mañana).`
  ],
  horarioTodos: () => [
    `Horarios de clases (lunes a viernes):\n• Nivel Inicial (Prejardín, Jardín y Preescolar): 13:00 a 16:30 hs\n• EEB 1° y 2°: 13:00 a 17:00 hs\n• EEB 3° a 6°: 07:00 a 11:00 hs.`
  ],
  horaEntradaInicial: () => [
    `En Nivel Inicial la entrada es a las 13:00 hs (hasta las 16:30 hs, de lunes a viernes).`
  ],
  horaSalidaInicial: () => [
    `En Nivel Inicial la salida es a las 16:30 hs (entran a las 13:00 hs, de lunes a viernes).`
  ],
  horaEntradaEEB1: () => [
    `En 1° y 2° grado la entrada es a las 13:00 hs y la salida a las 17:00 hs (lunes a viernes).`
  ],
  horaEntradaEEB2: () => [
    `En 3° a 6° grado la entrada es a las 07:00 hs y la salida a las 11:00 hs (lunes a viernes).`
  ],
  turnoMananaPregunta: () => [
    `En el turno mañana (07:00 a 11:00 hs) funcionan 3° a 6° grado de EEB. Nivel Inicial y 1°-2° grado son únicamente a la tarde.`
  ],
  turnoTardePregunta: () => [
    `En el turno tarde funcionan Nivel Inicial (13:00 a 16:30 hs) y EEB 1° y 2° grado (13:00 a 17:00 hs).`
  ],
  clasesSabadoPregunta: () => [
    `Las clases son únicamente de lunes a viernes (no hay clases los sábados).`
  ],
  horarioAtencionDireccion: ({ conNombre }) => [
    `Enseguida Dirección te confirma su horario de atención por acá${conNombre} para coordinar tu visita.`
  ],
  cargaHorariaInicial: () => [
    `En Nivel Inicial tienen 3 horas y media por día, de 13:00 a 16:30 hs de lunes a viernes.`
  ],
  cargaHorariaEEB: () => [
    `En EEB tienen 4 horas por día de lunes a viernes (13:00 a 17:00 hs para 1°-2°, y 07:00 a 11:00 hs para 3°-6°).`
  ],
  queNivelesIncluyeInicial: () => [
    `Nivel Inicial incluye Prejardín, Jardín y Preescolar, en el horario de 13:00 a 16:30 hs.`
  ],
  queSignificaEEB: () => [
    `EEB significa Educación Escolar Básica, que abarca de 1° a 6° grado.`
  ],

  // 56-75: Costos, matrícula y cuotas (directo, sin info no pedida)
  costoSoloMatricula: ({ conNombre }) => [
    `La matrícula es de ${C.precios.matricula} (todos los niveles)${conNombre}.`,
    `El costo de la matrícula es ${C.precios.matricula}${conNombre}.`,
    `Para cualquier nivel, la matrícula es de ${C.precios.matricula}${conNombre}.`,
    `La matrícula está en ${C.precios.matricula}${conNombre}.`,
    `Son ${C.precios.matricula} de matrícula${conNombre}.`
  ],
  costoInicialCompleto: ({ conNombre }) => [
    `En Nivel Inicial: matrícula ${C.precios.matricula} y cuota ${C.precios.inicialMensual}/mes (o ref. promocional ${C.precios.inicialDiarioRef}/día)${conNombre}.`,
    `Para Inicial la matrícula es ${C.precios.matricula} y la cuota ${C.precios.inicialMensual} mensual (también ref. ${C.precios.inicialDiarioRef}/día)${conNombre}.`,
    `Inicial: ${C.precios.matricula} de matrícula y ${C.precios.inicialMensual}/mes (ref. ${C.precios.inicialDiarioRef}/día, no adicional)${conNombre}.`,
    `En Nivel Inicial manejamos matrícula de ${C.precios.matricula} y mensualidad de ${C.precios.inicialMensual} (ref. ${C.precios.inicialDiarioRef}/día)${conNombre}.`,
    `Los costos de Inicial son ${C.precios.matricula} de matrícula y ${C.precios.inicialMensual}/mes (o ref. ${C.precios.inicialDiarioRef}/día)${conNombre}.`
  ],
  costoInicialSoloCuota: () => [
    `En Nivel Inicial la cuota mensual es ${C.precios.inicialMensual} (ref. promocional ${C.precios.inicialDiarioRef}/día, no adicional).`,
    `La cuota de Inicial es ${C.precios.inicialMensual}/mes (también ref. ${C.precios.inicialDiarioRef}/día).`
  ],
  costoInicialPorDia: () => [
    `Sí, en Inicial hay referencia promocional de ${C.precios.inicialDiarioRef}/día (no se suma a la mensualidad). Administración confirma las condiciones.`,
    `En Inicial promocionamos ${C.precios.inicialDiarioRef} por día (no adicional a la cuota mensual). Las condiciones exactas las confirma administración.`
  ],
  costoInicialMensual: () => [
    `La cuota mensual de Nivel Inicial es ${C.precios.inicialMensual}.`,
    `En Inicial la mensualidad está en ${C.precios.inicialMensual}.`
  ],
  costoEEBCompleto: ({ conNombre }) => [
    `En EEB (1° a 6°): matrícula ${C.precios.matricula}. Cuotas: ${C.precios.eebTradicional}/mes (Tradicional) o ${C.precios.eebNuevoSistema}/mes (Nuevo Sistema con inglés y tecnología)${conNombre}.`,
    `Para EEB la matrícula es ${C.precios.matricula} y podés elegir entre ${C.precios.eebTradicional}/mes (Tradicional) o ${C.precios.eebNuevoSistema}/mes (Nuevo Sistema)${conNombre}.`,
    `EEB: matrícula ${C.precios.matricula}; cuota ${C.precios.eebTradicional}/mes (Tradicional) o ${C.precios.eebNuevoSistema}/mes (Nuevo Sistema)${conNombre}.`,
    `Los costos de EEB son ${C.precios.matricula} de matrícula, más ${C.precios.eebTradicional}/mes (Tradicional) o ${C.precios.eebNuevoSistema}/mes (Nuevo Sistema)${conNombre}.`,
    `En EEB (1° a 6°) manejamos ${C.precios.matricula} de matrícula y dos cuotas: ${C.precios.eebTradicional}/mes o ${C.precios.eebNuevoSistema}/mes (con inglés y nuevas tecnologías)${conNombre}.`
  ],
  costoEEBSoloCuota: () => [
    `En EEB la cuota es ${C.precios.eebTradicional}/mes (Tradicional) o ${C.precios.eebNuevoSistema}/mes (Nuevo Sistema).`,
    `Las cuotas en EEB son ${C.precios.eebTradicional}/mes (Tradicional) y ${C.precios.eebNuevoSistema}/mes (Nuevo Sistema).`
  ],
  costoEEBTradicional: () => [
    `El Sistema Tradicional en EEB cuesta ${C.precios.eebTradicional}/mes (más matrícula de ${C.precios.matricula}).`
  ],
  costoEEBNuevoSistema: () => [
    `El Nuevo Sistema en EEB cuesta ${C.precios.eebNuevoSistema}/mes (más matrícula de ${C.precios.matricula}).`
  ],
  costoTodosNiveles: () => [
    `Matrícula: ${C.precios.matricula}. Cuotas: Inicial ${C.precios.inicialMensual}/mes (ref. ${C.precios.inicialDiarioRef}/día) | EEB ${C.precios.eebTradicional}/mes (Tradicional) o ${C.precios.eebNuevoSistema}/mes (Nuevo Sistema).`,
    `Matrícula única de ${C.precios.matricula}.\n• Inicial: ${C.precios.inicialMensual}/mes (ref. ${C.precios.inicialDiarioRef}/día)\n• EEB: ${C.precios.eebTradicional} (Tradicional) o ${C.precios.eebNuevoSistema} (Nuevo Sistema).`
  ],
  cuotaPorDiaEnEEBPregunta: () => [
    `La referencia promocional por día (${C.precios.inicialDiarioRef}) es únicamente para Nivel Inicial. En EEB (1° a 6°) las cuotas son mensuales: ${C.precios.eebTradicional} (Tradicional) o ${C.precios.eebNuevoSistema} (Nuevo Sistema).`
  ],
  matriculaSePagaUnaVez: () => [
    `La matrícula de ${C.precios.matricula} se abona al momento de inscribir al alumno/a.`
  ],
  diferenciaEntreSistemasCosto: () => [
    `Más allá de la diferencia de ${C.precios.diferenciaSistemas} al mes (${C.precios.eebTradicional} Tradicional vs. ${C.precios.eebNuevoSistema} Nuevo Sistema), el Nuevo Sistema incorpora inglés como idioma universal y nuevas tecnologías para que tu hijo desarrolle herramientas valiosas para su futuro académico y profesional.`
  ],
  descuentoHermanosPregunta: ({ conNombre }) => [
    `Sobre descuentos por hermanos enseguida Dirección te confirma por acá${conNombre}.`
  ],
  becaPregunta: ({ conNombre }) => [
    `El Nuevo Sistema prepara a los chicos como base para becas internacionales. Si consultás por una beca interna, enseguida Dirección te responde por acá${conNombre}.`
  ],
  subeLaCuotaPregunta: ({ conNombre }) => [
    `Los montos vigentes son los que te pasé; cualquier consulta administrativa puntual te la confirma Dirección por acá${conNombre}.`
  ],
  incluyeMaterialesPregunta: ({ conNombre }) => [
    `Ese detalle sobre materiales o libros te lo confirma enseguida Dirección por acá${conNombre}.`
  ],
  totalParaEmpezar: ({ nivelActual }) =>
    nivelActual === 'inicial'
      ? `Para iniciar la inscripción se abona la matrícula de 100.000 Gs (y luego la cuota de Inicial es 12.500 Gs/día o 250.000 Gs/mes).`
      : `Para iniciar la inscripción se abona la matrícula de 100.000 Gs.`,
  precioAccesiblePregunta: () => [
    `Tenemos opciones desde 150.000 Gs/mes en EEB Tradicional y 12.500 Gs por día en Nivel Inicial.`
  ],
  cuandoSePagaCuota: ({ conNombre }) => [
    `Para inscribir se abona la matrícula (100.000 Gs). El detalle de fechas de vencimiento de cuotas te lo confirma Dirección por acá${conNombre}.`
  ],

  // 76-95: Nuevo Sistema, Inglés y Tecnologías
  nuevoSistemaBeneficios: () => [
    `El Nuevo Sistema incorpora inglés como idioma universal y nuevas tecnologías adaptadas a la era actual, ayudando a que los alumnos desarrollen herramientas para futuras oportunidades académicas, laborales y becas internacionales (según los requisitos de cada programa).`,
    `Con el Nuevo Sistema tu hijo no solo avanza de grado: se familiariza con el inglés y las nuevas tecnologías desde temprano, ampliando sus conocimientos y posibilidades futuras.`
  ],
  nuevoSistemaInicialBeneficios: () => [
    `Lo más interesante de nuestro Nuevo Sistema en Nivel Inicial es que tu hijo comienza a familiarizarse con el inglés desde pequeño, desarrollando progresivamente los sonidos, la comprensión auditiva y la comunicación. Esto abre puertas a futuras oportunidades académicas, laborales e incluso becas internacionales (según los requisitos de cada programa).`
  ],
  nuevoSistemaEEBBeneficios: () => [
    `En EEB (1° a 6° grado), nuestro Nuevo Sistema incorpora inglés y nuevas tecnologías junto con la formación escolar, buscando preparar mejor a los alumnos para un mundo globalizado, futuras oportunidades académicas, laborales y becas internacionales (sujeto a sus requisitos).`
  ],
  inglesPregunta: () => [
    `¡Sí! En el Nuevo Sistema los alumnos comienzan a familiarizarse con el inglés desde temprana edad, desarrollando comprensión y comunicación de manera progresiva, además de nuevas tecnologías.`
  ],
  tecnologiaPregunta: () => [
    `¡Sí! El Nuevo Sistema incorpora nuevas tecnologías adaptadas a la era actual junto con el idioma inglés, preparando a los alumnos con competencias clave para el futuro.`
  ],
  sistemaTradicionalDetalle: () => [
    `El Sistema Tradicional en EEB (1° a 6°) tiene una cuota de 150.000 Gs/mes. Si buscás sumar inglés y nuevas tecnologías para potenciar su formación, también contamos con el Nuevo Sistema a 200.000 Gs/mes.`
  ],
  cualConvieneSistema: () => [
    `El Nuevo Sistema (200.000 Gs/mes) es muy elegido porque suma inglés y nuevas tecnologías, preparando mejor a tu hijo para el futuro. Igual podés optar por el Sistema Tradicional (150.000 Gs/mes) según lo que busque tu familia.`
  ],
  inglesEnInicialPregunta: () => [
    `¡Sí! En Nivel Inicial buscamos que los niños se familiaricen con el inglés desde pequeños, favoreciendo la pronunciación, la comprensión auditiva y la comunicación.`
  ],
  nivelDeInglesPregunta: ({ conNombre }) => [
    `Trabajamos para que los alumnos se familiaricen con el idioma de forma progresiva desde temprana edad. Si querés más detalle del programa, Dirección te responde por acá${conNombre}.`
  ],
  computacionInformaticaPregunta: () => [
    `El Nuevo Sistema incorpora nuevas tecnologías adaptadas a la era actual para desarrollar competencias útiles para el futuro.`
  ],
  preparacionFuturo: () => [
    `El enfoque del Nuevo Sistema busca ampliar conocimientos y preparar a los alumnos para futuras oportunidades académicas, laborales y posibles becas internacionales (según los requisitos de cada programa).`
  ],
  esObligatorioNuevoSistema: () => [
    `En EEB (1° a 6°) podés elegir libremente entre el Sistema Tradicional (150.000 Gs/mes) o el Nuevo Sistema (200.000 Gs/mes).`
  ],

  // 96-115: Requisitos y documentación
  requisitosCompletos: () => [
    `Para inscribir necesitás:\n• Fotocopia de Cédula y Partida de Nacimiento del alumno/a\n• Fotocopia de Cédula de los tutores\n• Firmar el formulario de inscripción\n• Abonar la matrícula (100.000 Gs) y agendar cita.`
  ],
  requisitoCedulaAlumno: () => [
    `Sí, se solicita fotocopia de Cédula de Identidad y Partida de Nacimiento del alumno/a.`
  ],
  requisitoPartidaNacimiento: () => [
    `Sí, entre los requisitos está presentar fotocopia de la Partida de Nacimiento del alumno/a.`
  ],
  requisitoCedulaTutores: () => [
    `Sí, se pide fotocopia de Cédula de Identidad de los tutores responsables del niño/a.`
  ],
  requisitoFormulario: () => [
    `El formulario de inscripción se firma al momento de realizar la inscripción con cita en Dirección.`
  ],
  requisitoSinCedulaTodavia: ({ conNombre }) => [
    `Si todavía está en trámite algún documento, enseguida Dirección te indica por acá cómo proceder${conNombre}.`
  ],
  requisitoLibretaPase: ({ conNombre }) => [
    `Los requisitos básicos son cédula y partida de nacimiento del alumno, cédula de los tutores, formulario y matrícula. Si viene de otro colegio y necesitás confirmar lo de libreta/pase, Dirección te confirma por acá${conNombre}.`
  ],
  requisitoVacunaCarnet: ({ conNombre }) => [
    `En los requisitos generales pedimos cédula y partida de nacimiento del alumno, cédula de los tutores, firma del formulario y matrícula. Si piden algún carnet adicional, Dirección te avisa por acá${conNombre}.`
  ],
  requisitoFotoCarnet: ({ conNombre }) => [
    `En la lista de requisitos figuran cédula y partida de nacimiento del alumno y cédula de los tutores. Cualquier adicional te lo confirma Dirección por acá${conNombre}.`
  ],
  sePuedeEnviarDocumentosPorAqui: ({ conNombre }) => [
    `Podés consultar o adelantar por acá, y al acercarte con tu cita en Dirección se firma el formulario de inscripción${conNombre}.`
  ],

  // 116-135: Pagos, transferencias y alias
  datosTransferenciaAlias: () => [
    `Datos oficiales para transferir (Titular: ${C.pagos.titular}):\n• ${C.pagos.tuFinanciera.banco} (Alias ${C.pagos.tuFinanciera.tipoAlias}): ${C.pagos.tuFinanciera.alias}\n• ${C.pagos.bancoFamiliar.banco} (Alias ${C.pagos.bancoFamiliar.tipoAlias}): ${C.pagos.bancoFamiliar.alias}\n\nSi realizás la transferencia, podés enviarnos el comprobante por acá para que administración verifique el pago.`
  ],
  titularCuenta: () => [
    `La titular de ambas cuentas es ${C.pagos.titular} (${C.pagos.tuFinanciera.banco} alias ${C.pagos.tuFinanciera.tipoAlias} ${C.pagos.tuFinanciera.alias} / ${C.pagos.bancoFamiliar.banco} alias ${C.pagos.bancoFamiliar.tipoAlias} ${C.pagos.bancoFamiliar.alias}).`
  ],
  bancoFamiliarAlias: () => [
    `Para ${C.pagos.bancoFamiliar.banco} el alias (${C.pagos.bancoFamiliar.tipoAlias}) es ${C.pagos.bancoFamiliar.alias}, a nombre de ${C.pagos.titular}.`
  ],
  tuFinancieraAlias: () => [
    `Para ${C.pagos.tuFinanciera.banco} el alias (${C.pagos.tuFinanciera.tipoAlias}) es ${C.pagos.tuFinanciera.alias}, a nombre de ${C.pagos.titular}.`
  ],
  pagoEfectivoPregunta: ({ conNombre }) => [
    `Podés transferir a nuestros alias (${C.pagos.tuFinanciera.banco} ${C.pagos.tuFinanciera.alias} o ${C.pagos.bancoFamiliar.banco} ${C.pagos.bancoFamiliar.alias}) o consultar por pago presencial al visitar ${C.nombre}${conNombre}.`
  ],
  pagoTarjetaQrPregunta: ({ conNombre }) => [
    `Por este medio manejamos transferencia por alias (${C.pagos.tuFinanciera.banco} o ${C.pagos.bancoFamiliar.banco}). Si querés consultar por tarjeta o QR presencial, Dirección te confirma por acá${conNombre}.`
  ],
  avisoPagoRealizado: ({ conNombre }) => [
    `¡Excelente${conNombre}, muchas gracias!  Ya recibimos tu aviso de pago; enseguida Dirección verifica la transferencia y te confirma la inscripción.`,
    `¡Genial${conNombre}!  Ya le paso el aviso a Dirección para que verifique tu transferencia y te confirme enseguida.`
  ],
  pagoEnCuotasMatricula: ({ conNombre }) => [
    `La matrícula es de 100.000 Gs; cualquier consulta sobre facilidades te la confirma Dirección por acá${conNombre}.`
  ],
  sePagaAntesDeLaCita: () => [
    `Podés reservar transfiriendo la matrícula (100.000 Gs) y enviando el comprobante por acá, o coordinar primero tu cita en Dirección.`
  ],
  comprobanteEnviadoTexto: ({ conNombre }) => [
    `¡Recibido${conNombre}!  Enseguida Dirección verifica el comprobante y te confirma.`
  ],

  // 136-155: Fechas, vacantes, citas y visitas (breve y variado)
  vacantesConNivel: ({ conNombre, nivelTxt }) => [
    `Sí, ofrecemos ${nivelTxt}${conNombre} según disponibilidad de cada grado.`,
    `Trabajamos con ${nivelTxt}${conNombre}; Dirección te confirma la vacante concreta.`,
    `Para ${nivelTxt} hay oferta sujeta a disponibilidad de grado${conNombre}.`,
    `Sí${conNombre}, manejamos ${nivelTxt} (disponibilidad a confirmar por Dirección).`,
    `Contamos con ${nivelTxt}${conNombre}, según los grados habilitados.`
  ],
  vacantesGeneral: ({ conNombre }) => [
    `Tenemos Nivel Inicial y EEB (1° a 6°), según disponibilidad${conNombre}. ¿Para qué grado buscás?`,
    `Ofrecemos Inicial y EEB de 1° a 6°${conNombre} (disponibilidad a confirmar). ¿Qué grado sería?`,
    `Sí${conNombre}, Nivel Inicial y EEB (sujeto a cada grado). ¿Qué edad tiene tu hijo/a?`,
    `Manejamos Prejardín a 6° grado según disponibilidad${conNombre}. ¿Para qué nivel consultás?`,
    `Sí${conNombre}, trabajamos de Nivel Inicial a 6° grado. ¿Qué grado te interesa?`
  ],
  fechaInicioInscripciones: ({ conNombre }) => [
    `Las inscripciones arrancan el ${C.fechas.inicioInscripciones}${conNombre}.`,
    `Inscribimos desde el ${C.fechas.inicioInscripciones}${conNombre}.`,
    `La apertura de inscripciones es el ${C.fechas.inicioInscripciones}${conNombre}.`,
    `Desde el ${C.fechas.inicioInscripciones} ya podés inscribir${conNombre}.`,
    `Las inscripciones estarán disponibles el ${C.fechas.inicioInscripciones}${conNombre}.`
  ],
  fechaInicioClases: ({ conNombre }) => [
    `Las clases comienzan el ${C.fechas.inicioClases}${conNombre}.`,
    `Empezamos clases el ${C.fechas.inicioClases}${conNombre}.`,
    `El inicio de clases es el ${C.fechas.inicioClases}${conNombre}.`,
    `Arrancamos el ${C.fechas.inicioClases}${conNombre}.`,
    `Las clases inician el ${C.fechas.inicioClases}${conNombre}.`
  ],
  fechasAmbas: ({ conNombre }) => [
    `Inscripciones desde el ${C.fechas.inicioInscripciones} e inicio de clases el ${C.fechas.inicioClases}${conNombre}.`,
    `Las inscripciones abren el ${C.fechas.inicioInscripciones} y las clases arrancan el ${C.fechas.inicioClases}${conNombre}.`,
    `Empezamos a inscribir el ${C.fechas.inicioInscripciones} y clases el ${C.fechas.inicioClases}${conNombre}.`,
    `Anotate estas fechas${conNombre}: inscripciones ${C.fechas.inicioInscripciones} y clases ${C.fechas.inicioClases}.`,
    `Inscripciones: ${C.fechas.inicioInscripciones}. Clases: ${C.fechas.inicioClases}${conNombre}.`
  ],
  hastaCuandoInscripciones: ({ conNombre }) => [
    `Las inscripciones abren el ${C.fechas.inicioInscripciones}; conviene acercarse antes del ${C.fechas.inicioClases} para ver disponibilidad${conNombre}.`
  ],
  citaConNivel: ({ conNombre, nivelTxt }) => [
    `¡Genial${conNombre}! ¿Qué día te queda cómodo pasar a ver ${nivelTxt}?`,
    `¡Buenísimo${conNombre}! ¿Cuándo te gustaría acercarte por ${nivelTxt}?`,
    `¡Claro${conNombre}! Decime qué día preferís venir a conocer el colegio.`,
    `¡Con gusto${conNombre}! ¿Qué día te vendría mejor para visitar ${C.nombre}?`,
    `¡Perfecto${conNombre}! ¿Qué día te queda bien acercarte?`
  ],
  citaSinNivel: ({ conNombre }) => [
    `¡Buenísimo${conNombre}! ¿Qué día te quedaría cómodo acercarte?`,
    `¡Claro${conNombre}! ¿Cuándo te gustaría pasar a conocer ${C.nombre}?`,
    `¡Genial${conNombre}! Decime qué día te queda mejor.`,
    `¡Con gusto${conNombre}! ¿Qué día preferís venir?`,
    `¡Perfecto${conNombre}! ¿Qué día te viene bien pasar?`
  ],
  citaConfirmada: ({ conNombre }) => [
    `¡Listo${conNombre}! Pasé tu solicitud a Dirección para confirmar el horario.`,
    `¡Anotado${conNombre}! Dirección valida disponibilidad y te confirma por acá.`,
    `¡Hecho${conNombre}! Enseguida Dirección te confirma la visita.`,
    `¡Perfecto${conNombre}! Ya quedó registrada tu solicitud pendiente de confirmación.`,
    `¡Genial${conNombre}! Dirección te responde por acá para confirmar la hora exacta.`
  ],
  pedirTurnoVisita: ({ conNombre, diaTxt }) => [
    `¡Perfecto${conNombre}! Para el ${diaTxt || 'día que dijiste'}, ¿preferís mañana o tarde?`,
    `¡Genial${conNombre}! ¿Te queda mejor a la mañana o a la tarde?`,
    `¡Dale${conNombre}! ¿Mañana o tarde te viene mejor?`,
    `¡Anotado${conNombre}! ¿En qué turno preferís pasar: mañana o tarde?`,
    `¡Buenísimo${conNombre}! ¿Preferís por la mañana o por la tarde?`
  ],
  pedirNombreVisita: ({ conNombre }) => [
    `¡Perfecto${conNombre}! ¿Me pasás tu nombre para registrar la solicitud?`,
    `¡Genial${conNombre}! ¿A nombre de quién dejo la visita?`,
    `¡Dale${conNombre}! ¿Cómo te llamás así lo anoto?`,
    `¡Buenísimo${conNombre}! ¿Me decís tu nombre?`,
    `¡Excelente${conNombre}! ¿Con qué nombre registro tu solicitud?`
  ],
  pedirNivelVisita: ({ conNombre }) => [
    `¡Perfecto${conNombre}! ¿Para qué nivel o grado buscás?`,
    `¡Genial${conNombre}! ¿Qué grado sería?`,
    `¡Dale${conNombre}! ¿Para qué edad o grado?`,
    `¡Buenísimo${conNombre}! ¿Me indicás el nivel o grado?`,
    `¡Anotado${conNombre}! ¿Qué grado o nivel te interesa?`
  ],
  visitaRegistradaPendiente: ({ conNombre }) => [
    `¡Listo${conNombre}! Ya pasé tu solicitud a Dirección para confirmarte el horario por acá.`,
    `¡Mucho gusto${conNombre}! Dirección valida disponibilidad y te confirma la visita.`,
    `¡Anotado${conNombre}! Enseguida Dirección te confirma la hora exacta.`,
    `¡Perfecto${conNombre}! Ya registré tu visita pendiente de confirmación.`,
    `¡Genial${conNombre}! Gracias, enseguida te confirmamos por este mismo chat.`
  ],
  visitaSinCompromiso: ({ conNombre }) => [
    `¡Por supuesto${conNombre}! Podés acercarte a conocer el colegio agendando una cita con Dirección. ¿Qué día y horario te queda bien?`
  ],
  reagendarCita: ({ conNombre }) => [
    `¡Sin problema${conNombre}! Decime qué nuevo día y horario te queda mejor y actualizamos la solicitud para Dirección.`
  ],
  cancelarCita: ({ conNombre }) => [
    `¡Entendido${conNombre}! Aviso a Dirección para cancelar la cita. Cuando quieras volver a coordinar, me escribís por acá.`
  ],
  citaHoyMismo: ({ conNombre }) => [
    `Dejame que le paso tu pedido a Dirección${conNombre}. ¿A qué hora te gustaría pasar hoy así te confirman disponibilidad?`
  ],
  citaManana: ({ conNombre }) => [
    `¡Dale${conNombre}! ¿En qué horario te gustaría acercarte mañana así Dirección te confirma?`
  ],
  pedirDiaCita: ({ conNombre, faltaNivel }) =>
    faltaNivel
      ? [
          `¡Dale${conNombre}! Decime para qué grado sería y qué día y horario te queda bien acercarte a Dirección.`,
          `¡Perfecto${conNombre}! Pasame para qué nivel buscás y qué día y hora te queda cómodo pasar.`
        ]
      : [
          `¡Dale${conNombre}!  ¿Qué día y en qué horario te queda más cómodo pasar por Dirección?`,
          `¡Genial${conNombre}! Decime qué día y hora te queda bien así ya lo dejo anotado.`,
          `¡Perfecto${conNombre}! ¿Qué día de la semana te vendría bien acercarte?`
        ],

  // 156-175: Uniformes y vestimenta
  uniformeInicial: () => [
    `En Nivel Inicial, la primera semana pueden ir con remera blanca y pantalón gris o negro (o ropa particular), y ahí se levanta el pedido del uniforme en Dirección.`
  ],
  uniformeEEB: () => [
    `En EEB (1° a 6° grado), el pedido del uniforme se levanta en Dirección durante la primera semana, donde se toman las medidas.`
  ],
  uniformeTodos: () => [
    `Uniformes: en Nivel Inicial la primera semana van con remera blanca y pantalón gris/negro (o ropa particular); en EEB se toman medidas y pedido en Dirección durante la primera semana.`
  ],
  uniformePrecioPregunta: ({ conNombre }) => [
    `El pedido y las medidas del uniforme se gestionan en Dirección la primera semana de clases; enseguida Dirección te confirma el costo por acá${conNombre}.`
  ],
  uniformeFotoPregunta: ({ conNombre }) => [
    `Las fotos de referencia del uniforme se pueden ver o solicitar directamente en Dirección. Enseguida Dirección te responde por acá${conNombre}.`
  ],
  uniformeEducacionFisica: ({ conNombre }) => [
    `Los pedidos de uniforme se levantan en Dirección la primera semana; cualquier detalle sobre educación física te lo confirma Dirección por acá${conNombre}.`
  ],
  uniformeDondeComprar: () => [
    `El pedido del uniforme se levanta directamente en Dirección durante la primera semana de clases.`
  ],
  uniformePrimeraSemana: () => [
    `Durante la primera semana, en Nivel Inicial pueden asistir con remera blanca y pantalón gris o negro (o ropa particular).`
  ],
  uniformeMedidas: () => [
    `Para EEB (1° a 6°), en la primera semana de clases se toman las medidas en Dirección para levantar el pedido.`
  ],
  calzadoPregunta: ({ conNombre }) => [
    `Ese detalle específico de calzado te lo confirma enseguida Dirección por acá${conNombre}.`
  ],

  // 176-205: Ubicación, objeciones, contexto y cierres (directo y con 5+ variantes)
  ubicacionDireccion: ({ conNombre }) => [
    `Estamos en ${C.ciudad}${conNombre}: ${C.mapsUrl}`,
    `Acá tenés la ubicación en Google Maps${conNombre}: ${C.mapsUrl}`,
    `Te paso el link del mapa en ${C.ciudad}${conNombre}: ${C.mapsUrl}`,
    `Nos encontrás en ${C.ciudad}${conNombre}: ${C.mapsUrl}`,
    `Esta es nuestra ubicación exacta${conNombre}: ${C.mapsUrl}`
  ],
  telefonoContacto: ({ conNombre }) => [
    `Podés escribirnos directamente por este WhatsApp; si necesitás otro número puntual, enseguida Dirección te lo pasa por acá${conNombre}.`
  ],
  edadGradoDuda: () => [
    `Manejamos Nivel Inicial (Prejardín, Jardín y Preescolar) y Educación Escolar Básica (1° a 6° grado). Si tenés dudas sobre qué grado exacto le corresponde por edad, Dirección te lo confirma enseguida por acá.`
  ],
  transporteEscolar: ({ conNombre }) => [
    `Sobre servicio de transporte escolar enseguida Dirección te confirma por acá${conNombre}.`
  ],
  cantinaMerienda: ({ conNombre }) => [
    `Ese detalle sobre cantina o merienda te lo confirma enseguida Dirección por este chat${conNombre}.`
  ],
  listaUtilesLibros: ({ conNombre }) => [
    `Sobre lista de útiles o libros te confirma enseguida Dirección por acá${conNombre}.`
  ],
  derivadoDireccionGeneral: ({ conNombre }) => [
    `Enseguida Dirección te confirma ese dato exacto por acá${conNombre}. ¿Querés que mientras tanto te ayude con horarios, costos o requisitos?`,
    `Ese punto puntual te lo responde Dirección enseguida por este medio${conNombre}. ¿Tenés alguna otra consulta?`
  ],
  infoInstitucionGeneral: ({ conNombre }) => [
    `Somos ${C.nombre} (${C.institucionOficial}), en ${C.ciudad}${conNombre}. ¿Qué necesitás consultar?`,
    `Es ${C.nombre}, en ${C.ciudad}${conNombre}. ¿En qué te ayudo?`,
    `Somos ${C.nombre}, en ${C.ciudad}${conNombre}. ¿Para qué grado o nivel buscás?`,
    `La institución es ${C.nombre} (${C.ciudad})${conNombre}. Decime qué te gustaría saber.`,
    `Somos ${C.nombre}, ${C.institucionOficial}${conNombre}. ¿Qué consulta tenés?`
  ],
  inscripcionVirtual: ({ conNombre }) => [
    `Sí${conNombre}, podemos orientarte de forma virtual. ¿Preferís empezar por acá o venir a conocer el colegio?`,
    `Se puede iniciar por WhatsApp${conNombre}, aunque siempre recomendamos pasar a conocerlo. ¿Cómo preferís hacerlo?`,
    `Claro${conNombre}, te ayudamos por acá si no podés acercarte. ¿Querés iniciar virtual o coordinar visita?`,
    `Sí${conNombre}, podemos guiarte en línea. ¿Te queda mejor virtual o presencial?`,
    `Por supuesto${conNombre}, podés avanzar por acá. ¿Preferís virtual o pasar un día?`
  ],
  inscripcionVirtualInsiste: ({ conNombre }) => [
    `¡Dale${conNombre}! Para avanzar necesitás cédula y partida del alumno, cédula de los tutores, formulario y matrícula (${C.precios.matricula}). ¿Te paso los alias?`,
    `¡Perfecto${conNombre}! Te paso el aviso a administración para guiarte paso a paso por acá. ¿Querés los datos de transferencia?`,
    `¡Listo${conNombre}! Iniciamos por acá sin problema. ¿Te envío los alias para reservar la matrícula?`,
    `¡Claro${conNombre}! Administración te acompaña por este chat con los requisitos. ¿Querés los datos de pago?`,
    `¡Genial${conNombre}! Podemos hacer el seguimiento virtual. ¿Te paso los alias oficiales?`
  ],
  modalidadDiariaCondiciones: ({ conNombre }) => [
    `La ref. de ${C.precios.inicialDiarioRef}/día no se suma a la mensualidad (${C.precios.inicialMensual})${conNombre}. Administración te confirma las condiciones exactas.`
  ],
  seguridadDocumentos: ({ conNombre }) => [
    `Se piden solo para el legajo de inscripción en ${C.nombre}${conNombre}. Podés entregarlos en Dirección o consultar cómo enviarlos de forma segura.`
  ],
  edadNivelInicialOrientacion: ({ conNombre, edad }) => [
    `Para ${edad ? `${edad} años` : 'esa edad'} suele ser Nivel Inicial${conNombre}. ¿Sería su primera experiencia con inglés?`,
    `¡Qué lindo${conNombre}! Con ${edad ? `${edad} años` : 'esa edad'} iría a Nivel Inicial. ¿Sería su primera vez con inglés?`,
    `A los ${edad || '4'} años corresponde Nivel Inicial${conNombre} (Dirección confirma el grado). ¿Primera vez con inglés?`,
    `En ${C.nombre}, ${edad ? `${edad} años` : 'esa edad'} entra en Nivel Inicial${conNombre}. ¿Es su primera vez aprendiendo inglés?`,
    `¡Genial${conNombre}! Para ${edad ? `${edad} años` : 'esa edad'} manejamos Nivel Inicial. ¿Sería su primer contacto con el inglés?`
  ],
  edadEEBOrientacion: ({ conNombre, edad }) => [
    `Para ${edad ? `${edad} años` : 'esa edad'} suele corresponder EEB (1° a 6°)${conNombre}. ¿Qué grado te interesa?`,
    `Con ${edad ? `${edad} años` : 'esa edad'} orientamos a EEB${conNombre} (Dirección confirma grado exacto). ¿Querés ver costos u horarios?`,
    `¡Perfecto${conNombre}! Para ${edad ? `${edad} años` : 'esa edad'} corresponde EEB. ¿Qué te gustaría consultar?`,
    `A los ${edad || '8'} años suelen estar en EEB${conNombre}. ¿Te paso información del nivel?`,
    `Para ${edad ? `${edad} años` : 'esa edad'} tenemos EEB (1° a 6°)${conNombre}. ¿Buscás Tradicional o Nuevo Sistema?`
  ],
  primeraExperienciaInglesSi: ({ conNombre }) => [
    `¡Qué lindo${conNombre}! Los acompañamos desde sus primeros pasos con el idioma. ¿Querés ver los costos o los horarios?`,
    `¡Bárbaro${conNombre}! Justamente trabajamos desde cero para que se familiaricen de a poco. ¿Te paso los horarios o costos?`,
    `¡Excelente${conNombre}! No hace falta experiencia previa. ¿Qué te gustaría consultar ahora?`,
    `¡Buenísimo${conNombre}! Empiezan de manera progresiva y natural. ¿Querés conocer costos y horarios?`,
    `¡Genial${conNombre}! Acá dan sus primeros pasos con confianza. ¿Te interesa saber los costos?`
  ],
  primeraExperienciaInglesNo: ({ conNombre }) => [
    `¡Qué bueno${conNombre}! Acá podrá seguir reforzándolo. ¿Te paso costos o horarios?`,
    `¡Excelente${conNombre}! Le va a servir para seguir practicando. ¿Qué dato necesitás?`,
    `¡Buenísimo${conNombre}! ¿Querés conocer los horarios o los precios?`,
    `¡Genial${conNombre}! ¿Te cuento los costos y horarios?`,
    `¡Bárbaro${conNombre}! ¿Qué te gustaría saber ahora: horarios, costos o visita?`
  ],
  soloQuieroPrecio: ({ conNombre }) => [
    `Te paso directo${conNombre}: matrícula ${C.precios.matricula}. Inicial ${C.precios.inicialMensual}/mes (ref. ${C.precios.inicialDiarioRef}/día). EEB ${C.precios.eebTradicional} (Tradicional) o ${C.precios.eebNuevoSistema} (Nuevo Sistema).`,
    `Sin vueltas${conNombre}: matrícula ${C.precios.matricula}; Inicial ${C.precios.inicialMensual}/mes; EEB ${C.precios.eebTradicional} o ${C.precios.eebNuevoSistema}/mes.`,
    `Claro${conNombre}: matrícula ${C.precios.matricula}. Cuota Inicial ${C.precios.inicialMensual}/mes (ref. ${C.precios.inicialDiarioRef}/día). EEB ${C.precios.eebTradicional} (Tradicional) o ${C.precios.eebNuevoSistema} (Nuevo Sistema).`,
    `Los precios oficiales${conNombre}: matrícula ${C.precios.matricula}; Inicial ${C.precios.inicialMensual}/mes; EEB ${C.precios.eebTradicional}/mes o ${C.precios.eebNuevoSistema}/mes.`,
    `Directo al grano${conNombre}: ${C.precios.matricula} matrícula. Inicial ${C.precios.inicialMensual}/mes (ref. ${C.precios.inicialDiarioRef}/día). EEB ${C.precios.eebTradicional} o ${C.precios.eebNuevoSistema}/mes.`
  ],
  seguimientoCordial: ({ conNombre }) => [
    `¡Hola${conNombre}! ¿Pudiste ver la info de ${C.nombre}? Cualquier duda estoy por acá.`,
    `¡Buenas${conNombre}! Quedamos a las órdenes si querés retomar la consulta.`,
    `¡Hola${conNombre}! ¿Te quedó alguna pregunta pendiente sobre ${C.nombre}?`,
    `¡Qué tal${conNombre}! Avisame si querés que coordinemos una visita sin compromiso.`,
    `¡Hola${conNombre}! Acá sigo disponible por si necesitás algún otro dato.`
  ],
  objecionPrecio: ({ conNombre }) => [
    `Te entiendo${conNombre}. El Nuevo Sistema suma inglés y nuevas tecnologías además de la base escolar. ¿Te gustaría conocer cómo trabajamos?`,
    `Comprendo${conNombre}. También tenemos el Sistema Tradicional en EEB (${C.precios.eebTradicional}/mes) si preferís esa opción.`,
    `Te entiendo perfectamente${conNombre}. Es una inversión importante; si querés podés pasar a conocer el colegio sin compromiso.`,
    `Es válido evaluarlo${conNombre}. Cuando quieras te muestro la diferencia entre ambas propuestas o coordinamos visita.`,
    `Te entiendo${conNombre}. No tenemos descuentos sin autorización, pero podés venir a conocernos antes de decidir.`
  ],
  // Nuevas situaciones de inteligencia contextual y anti-repetición
  contextoMostrarNiveles: ({ conNombre }) => [
    `Tenemos Nivel Inicial (Prejardín, Jardín y Preescolar) y EEB (1° a 6°)${conNombre}. ¿Cuál te interesa?`,
    `Ofrecemos Inicial y EEB de 1° a 6° grado${conNombre}. ¿Para qué edad buscás?`,
    `Contamos con Prejardín, Jardín, Preescolar y 1° a 6° grado${conNombre}. ¿Qué nivel consultás?`,
    `Manejamos Nivel Inicial y Educación Escolar Básica${conNombre}. ¿Para qué grado sería?`,
    `Están disponibles Nivel Inicial y EEB (1° a 6°, según grado habilitado)${conNombre}. ¿Cuál necesitás?`
  ],
  contextoCoordinarVisita: ({ conNombre }) => [
    `¡Genial${conNombre}! ¿Qué día te gustaría acercarte?`,
    `¡Dale${conNombre}, lo organizamos! ¿Qué día te queda cómodo?`,
    `¡Buenísimo${conNombre}! ¿Cuándo te vendría bien pasar?`,
    `¡Perfecto${conNombre}! Decime qué día preferís visitar ${C.nombre}.`,
    `¡Con gusto${conNombre}! ¿Qué día te quedaría mejor?`
  ],
  contextoMostrarCostosYPagos: ({ conNombre, nivelTxt, detalleCostos }) => [
    `¡Claro${conNombre}! ${nivelTxt ? `Para ${nivelTxt}: ` : ''}${detalleCostos}`,
    `Te paso los costos${nivelTxt ? ` de ${nivelTxt}` : ''}${conNombre}: ${detalleCostos}`,
    `¡Con gusto${conNombre}! ${detalleCostos}`,
    `Estos son los montos${nivelTxt ? ` para ${nivelTxt}` : ''}${conNombre}: ${detalleCostos}`,
    `Acá tenés los precios${nivelTxt ? ` de ${nivelTxt}` : ''}${conNombre}: ${detalleCostos}`
  ],
  contextoIniciarInscripcion: ({ conNombre }) => [
    `¡Genial${conNombre}! ¿Para qué nivel o grado sería la inscripción?`,
    `¡Perfecto${conNombre}, te guío! ¿Qué grado buscás?`,
    `¡Con gusto${conNombre}! ¿Para qué edad o grado?`,
    `¡Dale${conNombre}! Decime primero el nivel o grado.`,
    `¡Excelente${conNombre}! ¿Qué nivel querés inscribir?`
  ],
  contextoExplicarMetodologia: ({ conNombre, textoBeneficios }) => [
    `¡Claro${conNombre}! ${textoBeneficios}`,
    `Te cuento breve${conNombre}: ${textoBeneficios}`,
    `¡Con gusto${conNombre}! ${textoBeneficios}`,
    `Básicamente${conNombre}: ${textoBeneficios}`,
    `Te resumo${conNombre}: ${textoBeneficios}`
  ],
  aclararInteresAmbiguo: ({ conNombre }) => [
    `¡Qué bueno${conNombre}! ¿Qué nivel te interesa: Inicial o EEB?`,
    `¡Genial${conNombre}! ¿Querés saber costos, horarios o coordinar visita?`,
    `¡Perfecto${conNombre}! ¿Sobre qué punto puntual querés info?`,
    `¡Dale${conNombre}! ¿Te interesa más ver precios, horarios o pasar a conocer?`,
    `¡Buenísimo${conNombre}! Decime qué dato necesitás primero.`
  ],
  queDiaPuedoIr: ({ conNombre }) => [
    `Decime qué día y turno (mañana o tarde) te queda bien y Dirección te confirma${conNombre}.`,
    `¿Qué día te resultaría cómodo pasar? Así Dirección verifica disponibilidad${conNombre}.`,
    `Podés proponer el día que prefieras (mañana o tarde) y Dirección te confirma${conNombre}.`,
    `Contame qué día te queda mejor y te confirmamos horario con Dirección${conNombre}.`,
    `¿Cuándo preferirías acercarte? Lo validamos con Dirección${conNombre}.`
  ],
  hablarConPersona: ({ conNombre }) => [
    `¡Claro${conNombre}! Ya avisé a Dirección para que te respondan personalmente por acá.`,
    `¡Dale${conNombre}! Enseguida alguien del equipo te escribe en este chat.`,
    `¡Por supuesto${conNombre}! Ya dejé el aviso para que te atienda una persona.`,
    `¡Perfecto${conNombre}! Dirección toma la conversación en un momento.`,
    `¡Hecho${conNombre}! En breve te responde un asesor del colegio.`
  ],
  clasesPresencialesPregunta: ({ conNombre }) => [
    `Sí${conNombre}, las clases son presenciales en ${C.ciudad}.`,
    `Así es${conNombre}, cursamos presencial de ${C.horarios.dias} en ${C.ciudad}.`,
    `Sí${conNombre}, todos nuestros niveles son presenciales.`
  ],
  clasesOnlinePregunta: ({ conNombre }) => [
    `Las clases son presenciales en ${C.ciudad}${conNombre}. Para consultar alguna modalidad online puntual, Dirección te confirma por acá.`,
    `Por ahora trabajamos presencial en ${C.ciudad}${conNombre}; el trámite de inscripción sí puede iniciarse por WhatsApp.`
  ],
  experienciaPreviaPregunta: ({ conNombre }) => [
    `No hace falta experiencia previa en inglés${conNombre}, empiezan de forma progresiva.`,
    `Para nada${conNombre}, acompañamos desde cero en el idioma.`
  ],
  duracionCicloPregunta: ({ conNombre }) => [
    `Es formación escolar anual regular (inicio ${C.fechas.inicioClases})${conNombre}.`,
    `Son niveles anuales regulares; Dirección confirma el calendario completo si lo necesitás${conNombre}.`
  ],
  comoFuncionaInscripcion: ({ conNombre }) => [
    `Presentás cédula y partida del alumno, cédula de tutores, firmás el formulario y abonás la matrícula (${C.precios.matricula})${conNombre}.`,
    `Es simple${conNombre}: documentos del alumno y tutores, firma del formulario y matrícula de ${C.precios.matricula}.`,
    `Se hace con los documentos básicos, formulario y matrícula (${C.precios.matricula})${conNombre}. ¿Presencial o virtual?`
  ],
  objecionDistancia: ({ conNombre }) => [
    `Te entiendo${conNombre}. Te dejo el mapa para que veas cómo te queda: ${C.mapsUrl}`,
    `Comprendo${conNombre}, la distancia pesa. Acá está la ubicación exacta: ${C.mapsUrl}`,
    `Totalmente válido${conNombre}. Mirá el punto en el mapa por las dudas: ${C.mapsUrl}`,
    `Te entiendo${conNombre}. Si un día querés pasar a conocer antes de decidir, acá tenés el link: ${C.mapsUrl}`,
    `Es lógico evaluarlo${conNombre}. Te comparto la ubicación en ${C.ciudad}: ${C.mapsUrl}`
  ],
  objecionConsultarPareja: ({ conNombre }) => [
    `¡Por supuesto${conNombre}! Si quieren, pueden pasar juntos a conocer el colegio.`,
    `¡Claro${conNombre}, es decisión de familia! Están invitados a venir ambos cuando quieran.`,
    `¡Perfecto${conNombre}! Avisame cuando lo charlen o si quieren venir juntos.`,
    `¡Cómo no${conNombre}! Tómense el tiempo; si desean visitarnos juntos, me escribís.`,
    `¡Está súper bien${conNombre}! Acá quedamos a las órdenes para ambos.`
  ],
  objecionPensarlo: ({ conNombre }) => [
    `¡Claro${conNombre}, pensalo tranquilo/a! Cualquier duda me escribís.`,
    `¡Por supuesto${conNombre}! Sin apuro, acá quedo atenta.`,
    `¡Está perfecto${conNombre}! Si querés venir a conocer antes de decidir, avisame.`,
    `¡Tranquilo/a${conNombre}! Tómense su tiempo.`,
    `¡Dale${conNombre}! Cuando lo decidas, estoy por acá.`
  ],
  interesCierreConNivel: ({ conNombre, nivelTxt }) => [
    `¡Perfecto${conNombre}! ¿Qué día te queda cómodo pasar por ${nivelTxt}?`,
    `¡Genial${conNombre}! ¿Cuándo preferís acercarte a conocer?`
  ],
  interesCierreSinNivel: ({ conNombre }) => [
    `¡Perfecto${conNombre}! ¿Qué día te gustaría acercarte?`,
    `¡Genial${conNombre}! ¿Para qué nivel buscás?`
  ],
  frustracionConNivel: ({ conNombre, nivelTxt }) => [
    `Disculpame${conNombre}, ya tengo anotado ${nivelTxt}. ¿Qué dato necesitás ahora?`,
    `Tenés razón${conNombre}, seguimos con ${nivelTxt}. Decime directo qué querés saber.`
  ],
  frustracionSinNivel: ({ conNombre }) => [
    `Disculpame${conNombre}. Decime directo qué necesitás saber.`,
    `Tenés razón${conNombre}, ¿en qué dato puntual te ayudo?`
  ],
  pausaEspera: ({ conNombre }) => [
    `¡Tranquilo/a${conNombre}! Avisame cuando quieras.`,
    `¡Dale${conNombre}, sin apuro!`,
    `¡Perfecto${conNombre}, acá espero!`,
    `¡Tomate tu tiempo${conNombre}!`,
    `¡Sin problema${conNombre}! Escribime cuando puedas.`
  ],
  postergacion: ({ conNombre }) => [
    `¡Sin problema${conNombre}! Avisame cuando quieras retomar.`,
    `¡Está perfecto${conNombre}! Acá quedamos a las órdenes.`,
    `¡Dale${conNombre}! Cuando necesites, me escribís.`,
    `¡Tranquilo/a${conNombre}! Que tengas lindo día.`,
    `¡Perfecto${conNombre}! Cualquier cosa estoy por acá.`
  ],
  despedida: ({ conNombre }) => [
    `¡A las órdenes${conNombre}!`,
    `¡De nada${conNombre}! Cualquier consulta me escribís.`,
    `¡Un gusto ayudarte${conNombre}! Que tengas excelente día.`,
    `¡Dale${conNombre}! Cualquier cosa avisame.`,
    `¡Gracias por escribir${conNombre}! Acá estamos.`
  ],
  cierrePreguntaCita: ({ conNombre }) => [
    `¿Te gustaría pasar a conocer ${C.nombre}${conNombre}?`,
    `¿Querés coordinar una visita cuando te quede cómodo${conNombre}?`,
    `¿Te paso algún otro dato${conNombre}?`,
    `¿Qué otra consulta tenés${conNombre}?`,
    `¿Querés ver horarios, costos o pasar a conocernos${conNombre}?`
  ],
  respaldoEsperandoCita: ({ conNombre }) => [
    `Disculpame${conNombre}, no te terminé de entender. ¿Qué día y horario te queda bien para acercarte a Dirección?`
  ],
  respaldoEsperandoNombre: ({ conNombre }) => [
    `Disculpame${conNombre}, ¿me recordás tu nombre así te atiendo mejor? `
  ],
  respaldoConNivel: ({ conNombre }) => [
    `Disculpame${conNombre}, no llegué a captar bien esa consulta. ¿Querés saber sobre horarios, costos, requisitos o coordinar una cita con Dirección?`
  ],
  respaldoGeneral: ({ conNombre }) => [
    `Enseguida Dirección te confirma ese punto por acá${conNombre}. ¿Para qué grado o nivel estabas buscando lugar?`
  ],

  // 152-207: Situaciones específicas por grado y consultas frecuentes de padres
  horarioPrejardin: ({ conNombre }) => [
    `Prejardín forma parte de Nivel Inicial y su horario es de lunes a viernes de 13:00 a 16:30 hs (turno tarde)${conNombre}.`,
    `En Prejardín las clases son de lunes a viernes de 13:00 a 16:30 hs.`
  ],
  horarioJardin: ({ conNombre }) => [
    `Jardín forma parte de Nivel Inicial y funciona de lunes a viernes de 13:00 a 16:30 hs (turno tarde)${conNombre}.`,
    `Para Jardín el horario es de 13:00 a 16:30 hs, de lunes a viernes.`
  ],
  horarioPreescolar: ({ conNombre }) => [
    `Preescolar forma parte de Nivel Inicial y su horario es de lunes a viernes de 13:00 a 16:30 hs (turno tarde)${conNombre}.`,
    `En Preescolar las clases son de lunes a viernes de 13:00 a 16:30 hs.`
  ],
  cuotaPrejardin: () => [
    `Para Prejardín (Nivel Inicial), la matrícula es de 100.000 Gs y la cuota es de 12.500 Gs por día o 250.000 Gs mensual.`
  ],
  cuotaJardin: () => [
    `Para Jardín (Nivel Inicial), la matrícula es de 100.000 Gs y la cuota es de 12.500 Gs por día o 250.000 Gs mensual.`
  ],
  cuotaPreescolar: () => [
    `Para Preescolar (Nivel Inicial), la matrícula es de 100.000 Gs y la cuota es de 12.500 Gs por día o 250.000 Gs mensual.`
  ],
  horarioPrimerGrado: () => [
    `1° grado es turno tarde, de lunes a viernes de 13:00 a 17:00 hs.`
  ],
  horarioSegundoGrado: () => [
    `2° grado es turno tarde, de lunes a viernes de 13:00 a 17:00 hs.`
  ],
  horarioTercerGrado: () => [
    `3° grado es turno mañana, de lunes a viernes de 07:00 a 11:00 hs.`
  ],
  horarioCuartoGrado: () => [
    `4° grado es turno mañana, de lunes a viernes de 07:00 a 11:00 hs.`
  ],
  horarioQuintoGrado: () => [
    `5° grado es turno mañana, de lunes a viernes de 07:00 a 11:00 hs.`
  ],
  horarioSextoGrado: () => [
    `6° grado es turno mañana, de lunes a viernes de 07:00 a 11:00 hs.`
  ],
  recreoDescanso: ({ conNombre }) => [
    `Ese detalle sobre los horarios de recreo te lo confirma enseguida Dirección por acá${conNombre}.`
  ],
  almuerzoComedor: ({ conNombre }) => [
    `Sobre servicio de comedor o almuerzo te confirma enseguida Dirección por acá${conNombre}.`
  ],
  tareasDeberes: ({ conNombre }) => [
    `Sobre la modalidad de tareas para la casa te responde enseguida Dirección por este medio${conNombre}.`
  ],
  periodoAdaptacion: ({ conNombre }) => [
    `Sobre el período de adaptación de los más chiquitos te confirma enseguida Dirección por acá${conNombre}.`
  ],
  convivenciaEscolar: ({ conNombre }) => [
    `Ese punto sobre normas de convivencia te lo responde Dirección enseguida por acá${conNombre}.`
  ],
  seguridadPorton: ({ conNombre }) => [
    `Sobre protocolos de ingreso, salida y seguridad te confirma enseguida Dirección por acá${conNombre}.`
  ],
  enfermeriaSalud: ({ conNombre }) => [
    `Sobre atención ante emergencias o primeros auxilios te confirma enseguida Dirección por acá${conNombre}.`
  ],
  aireClimatizacion: ({ conNombre }) => [
    `Sobre equipamiento de las aulas te confirma enseguida Dirección por acá${conNombre}.`
  ],
  cantidadAlumnosAula: ({ conNombre }) => [
    `Sobre la cantidad de alumnos por sala te confirma enseguida Dirección por acá${conNombre}.`
  ],
  docentesMaestras: ({ conNombre }) => [
    `Sobre el plantel docente de ese grado te informa enseguida Dirección por acá${conNombre}.`
  ],
  psicologiaOrientacion: ({ conNombre }) => [
    `Sobre apoyo psicopedagógico u orientación te confirma enseguida Dirección por acá${conNombre}.`
  ],
  deportesEducacionFisica: ({ conNombre }) => [
    `Sobre días de educación física o actividades deportivas te confirma enseguida Dirección por acá${conNombre}.`
  ],
  arteMusicaDanza: ({ conNombre }) => [
    `Sobre actividades artísticas o extracurriculares te confirma enseguida Dirección por acá${conNombre}.`
  ],
  actosEscolares: ({ conNombre }) => [
    `Sobre calendario de actos y eventos te informa enseguida Dirección por acá${conNombre}.`
  ],
  reunionesPadres: ({ conNombre }) => [
    `Sobre fechas de reuniones de padres te confirma enseguida Dirección por acá${conNombre}.`
  ],
  entregaLibretas: ({ conNombre }) => [
    `Sobre entrega de libretas y calificaciones te confirma enseguida Dirección por acá${conNombre}.`
  ],
  vacacionesInvierno: ({ conNombre }) => [
    `Las clases inician el 2 de marzo; el calendario de vacaciones de invierno te lo confirma Dirección por acá${conNombre}.`
  ],
  feriadosCalendario: ({ conNombre }) => [
    `Sobre feriados y días no laborables te confirma enseguida Dirección por acá${conNombre}.`
  ],
  salidaAnticipada: ({ conNombre }) => [
    `Sobre permisos de salida anticipada te indica enseguida Dirección por acá${conNombre}.`
  ],
  autorizacionRetiro: ({ conNombre }) => [
    `Sobre autorización para que otra persona retire al alumno te confirma enseguida Dirección por acá${conNombre}.`
  ],
  cambioDeTurno: ({ conNombre }) => [
    `Recordá que Inicial y 1°-2° son turno tarde, y 3°-6° son turno mañana. Si tenés una consulta puntual, Dirección te responde por acá${conNombre}.`
  ],
  cambioDeSistema: ({ conNombre }) => [
    `En EEB podés elegir Tradicional (150.000 Gs) o Nuevo Sistema (200.000 Gs). Si consultás por cambio de modalidad, Dirección te confirma por acá${conNombre}.`
  ],
  reservaSinPago: ({ conNombre }) => [
    `Para realizar la inscripción se agenda cita previa y se abona la matrícula (100.000 Gs). Si querés consultar una reserva temporal, Dirección te confirma por acá${conNombre}.`
  ],
  pagarMatriculaAntes: () => [
    `Las inscripciones inician el 1 de enero (con cita previa), y podés transferir la matrícula de 100.000 Gs enviando el comprobante por acá.`
  ],
  comprobanteSinNombre: ({ conNombre }) => [
    `¡Gracias por avisar${conNombre}! Por favor indicanos también el nombre del alumno/a así Dirección lo asocia bien.`
  ],
  facturaRecibo: ({ conNombre }) => [
    `Sobre emisión de factura o recibo te confirma enseguida Dirección por acá${conNombre}.`
  ],
  atrasoCuota: ({ conNombre }) => [
    `Cualquier consulta sobre fechas de pago o vencimientos te la confirma Dirección por acá${conNombre}.`
  ],
  mellizosGemelos: ({ conNombre }) => [
    `¡Qué lindo${conNombre}! Podemos anotar lugar para ambos. Si consultás por algún beneficio especial, Dirección te confirma por acá.`
  ],
  alumnoExtranjero: ({ conNombre }) => [
    `Sobre documentación para alumnos del extranjero te confirma enseguida Dirección por acá${conNombre}.`
  ],
  certificadoEstudios: ({ conNombre }) => [
    `Sobre certificados de estudios o constancias te responde enseguida Dirección por acá${conNombre}.`
  ],
  constanciaAlumnoRegular: ({ conNombre }) => [
    `Sobre constancia de alumno regular te confirma enseguida Dirección por acá${conNombre}.`
  ],
  paseOtroColegio: ({ conNombre }) => [
    `Si viene de otra institución, enseguida Dirección te confirma por acá qué papeles de pase se necesitan además de los requisitos básicos${conNombre}.`
  ],
  examenIngreso: ({ conNombre }) => [
    `Sobre si realizan evaluación diagnóstica te confirma enseguida Dirección por acá${conNombre}.`
  ],
  apoyoRefuerzo: ({ conNombre }) => [
    `Sobre clases de apoyo o refuerzo escolar te confirma enseguida Dirección por acá${conNombre}.`
  ],
  inclusionNecesidades: ({ conNombre }) => [
    `Ese tema tan importante te lo responde personalmente Dirección enseguida por acá${conNombre}.`
  ],
  alergiasMedicacion: ({ conNombre }) => [
    `Sobre cuidados por alergias o medicación te confirma enseguida Dirección por acá${conNombre}.`
  ],
  cumpleanosAula: ({ conNombre }) => [
    `Sobre festejos de cumpleaños en el aula te confirma enseguida Dirección por acá${conNombre}.`
  ],
  grupoWhatsappPadres: ({ conNombre }) => [
    `Sobre grupos de WhatsApp de padres te confirma enseguida Dirección por acá${conNombre}.`
  ],
  plataformasDigitales: ({ conNombre }) => [
    `El Nuevo Sistema incluye Nuevas Tecnologías; sobre las plataformas que usan te confirma Dirección por acá${conNombre}.`
  ],
  paseosExcursiones: ({ conNombre }) => [
    `Sobre salidas educativas o paseos te confirma enseguida Dirección por acá${conNombre}.`
  ],
  coloniaVacaciones: ({ conNombre }) => [
    `Sobre actividades en vacaciones te confirma enseguida Dirección por acá${conNombre}.`
  ],
  estacionamientoLlegada: ({ conNombre }) => [
    `Sobre el ingreso vehicular en horario de entrada/salida te confirma enseguida Dirección por acá${conNombre}.`
  ],
  saludoDespedidaDia: ({ conNombre }) => [
    `¡Que tengas un excelente día${conNombre}!  Acá estoy por cualquier consulta.`,
    `¡Igualmente para vos${conNombre}!  Saludos.`
  ],
  agradecimientoCalido: ({ conNombre }) => [
    `¡Con muchísimo gusto${conNombre}!`,
    `¡Para servirte${conNombre}!`
  ],
  confirmacionWebSinNombre: ({ gradoWeb, avisoTurno }) => [
    `¡Hola! Recibimos tu solicitud de inscripción para ${gradoWeb} en NSL School.${avisoTurno}\n\nPara agendar tu cita en Dirección y confirmar el lugar, pasame por favor tu nombre completo y qué día y horario te queda bien acercarte.`
  ],
  confirmacionWebConNombre: ({ conNombre, gradoWeb, avisoTurno }) => [
    `¡Hola${conNombre}! Recibimos tu solicitud de inscripción para ${gradoWeb} en NSL School.${avisoTurno}\n\nDecime qué día y horario te queda bien acercarte a Dirección para confirmar la inscripción, o avisame si preferís que te pase el alias para reservar con la matrícula (100.000 Gs).`
  ]
};

export function obtenerRespuestaBanco(situacion, params = {}, ultimaRespuesta = '') {
  const fabrica = BANCO_RESPUESTAS[situacion];
  if (!fabrica) return '';
  const opciones = typeof fabrica === 'function' ? fabrica(params) : fabrica;
  return elegirVariante(opciones, ultimaRespuesta);
}

// ============================================================
// REGLAS ESPECÍFICAS (85+ INTENCIONES PUNTUALES)
// ============================================================
export const REGLAS_ESPECIFICAS = [
  // Horarios puntuales por grado / entrada / salida / turno
  { id: 'horario_prejardin', patron: /(hora|horario|turno).*(pre\s*-?\s*jardin)|(pre\s*-?\s*jardin).*(hora|horario|turno)/, situacion: 'horarioPrejardin', tema: 'horarios', cierre: true },
  { id: 'horario_jardin', patron: /(hora|horario|turno).*\bjardin\b|\bjardin\b.*(hora|horario|turno)/, situacion: 'horarioJardin', tema: 'horarios', cierre: true },
  { id: 'horario_preescolar', patron: /(hora|horario|turno).*(pre\s*-?\s*e?scolar|prscolar)|(pre\s*-?\s*e?scolar|prscolar).*(hora|horario|turno)/, situacion: 'horarioPreescolar', tema: 'horarios', cierre: true },
  { id: 'horario_1ro', patron: /(hora|horario|turno).*(1er|1°|1ro|primer)\s*grado|(1er|1°|1ro|primer)\s*grado.*(hora|horario|turno)/, situacion: 'horarioPrimerGrado', tema: 'horarios', cierre: true },
  { id: 'horario_2do', patron: /(hora|horario|turno).*(2do|2°|segundo)\s*grado|(2do|2°|segundo)\s*grado.*(hora|horario|turno)/, situacion: 'horarioSegundoGrado', tema: 'horarios', cierre: true },
  { id: 'horario_3ro', patron: /(hora|horario|turno).*(3er|3°|3ro|tercer)\s*grado|(3er|3°|3ro|tercer)\s*grado.*(hora|horario|turno)/, situacion: 'horarioTercerGrado', tema: 'horarios', cierre: true },
  { id: 'horario_4to', patron: /(hora|horario|turno).*(4to|4°|cuarto)\s*grado|(4to|4°|cuarto)\s*grado.*(hora|horario|turno)/, situacion: 'horarioCuartoGrado', tema: 'horarios', cierre: true },
  { id: 'horario_5to', patron: /(hora|horario|turno).*(5to|5°|quinto)\s*grado|(5to|5°|quinto)\s*grado.*(hora|horario|turno)/, situacion: 'horarioQuintoGrado', tema: 'horarios', cierre: true },
  { id: 'horario_6to', patron: /(hora|horario|turno).*(6to|6°|sexto)\s*grado|(6to|6°|sexto)\s*grado.*(hora|horario|turno)/, situacion: 'horarioSextoGrado', tema: 'horarios', cierre: true },
  { id: 'entrada_inicial', patron: /(a que hora entran|hora de entrada)/, nivel: 'inicial', situacion: 'horaEntradaInicial', tema: 'horarios', cierre: true },
  { id: 'salida_inicial', patron: /(a que hora salen|hora de salida)/, nivel: 'inicial', situacion: 'horaSalidaInicial', tema: 'horarios', cierre: true },
  { id: 'entrada_eeb1', patron: /(hora de entrada|a que hora entran|hora de salida|a que hora salen)/, nivel: 'eeb1', situacion: 'horaEntradaEEB1', tema: 'horarios', cierre: true },
  { id: 'entrada_eeb2', patron: /(hora de entrada|a que hora entran|hora de salida|a que hora salen)/, nivel: 'eeb2', situacion: 'horaEntradaEEB2', tema: 'horarios', cierre: true },
  { id: 'sabados', patron: /(sabado|fin de semana|fines de semana)/, situacion: 'clasesSabadoPregunta', tema: 'horarios', cierre: true },
  { id: 'carga_horaria_inicial', patron: /(cuantas horas|carga horaria)/, nivel: 'inicial', situacion: 'cargaHorariaInicial', tema: 'horarios', cierre: true },
  { id: 'carga_horaria_eeb', patron: /(cuantas horas|carga horaria)/, nivel: 'eeb', situacion: 'cargaHorariaEEB', tema: 'horarios', cierre: true },
  { id: 'que_incluye_inicial', patron: /(que incluye|que es|que niveles).*(inicial)/, situacion: 'queNivelesIncluyeInicial', tema: 'niveles', cierre: true },
  { id: 'que_significa_eeb', patron: /(que significa eeb|que es eeb)/, situacion: 'queSignificaEEB', tema: 'niveles', cierre: true },
  { id: 'horario_atencion', patron: /(horario de atencion|a que hora atienden|cuando atienden|hasta que hora estan)/, situacion: 'horarioAtencionDireccion', tema: 'derivado_direccion', cierre: false },

  // Costos puntuales
  { id: 'cuota_prejardin', patron: /(cuota|cuanto|precio|costo|sale).*(pre\s*-?\s*jardin)|(pre\s*-?\s*jardin).*(cuota|cuanto|precio|costo|sale)/, situacion: 'cuotaPrejardin', tema: 'costos', cierre: true },
  { id: 'cuota_jardin', patron: /(cuota|cuanto|precio|costo|sale).*\bjardin\b|\bjardin\b.*(cuota|cuanto|precio|costo|sale)/, situacion: 'cuotaJardin', tema: 'costos', cierre: true },
  { id: 'cuota_preescolar', patron: /(cuota|cuanto|precio|costo|sale).*(pre\s*-?\s*e?scolar|prscolar)|(pre\s*-?\s*e?scolar|prscolar).*(cuota|cuanto|precio|costo|sale)/, situacion: 'cuotaPreescolar', tema: 'costos', cierre: true },
  { id: 'por_dia_inicial', patron: /(por dia|diario|12\.?500)/, nivel: 'inicial', situacion: 'costoInicialPorDia', tema: 'costos', cierre: true },
  { id: 'por_dia_eeb', patron: /(por dia|diario)/, nivel: 'eeb', situacion: 'cuotaPorDiaEnEEBPregunta', tema: 'costos', cierre: true },
  { id: 'mensual_inicial', patron: /(mensual|por mes|al mes)/, nivel: 'inicial', situacion: 'costoInicialMensual', tema: 'costos', cierre: true },
  { id: 'tradicional_costo', patron: /(sistema tradicional|tradicional).*(cuanto|precio|costo|cuota|sale)|(cuanto|precio|costo|cuota|sale).*(tradicional)/, situacion: 'costoEEBTradicional', tema: 'costos', cierre: true },
  { id: 'nuevo_sistema_costo', patron: /(nuevo sistema).*(cuanto|precio|costo|cuota|sale)|(cuanto|precio|costo|cuota|sale).*(nuevo sistema)/, situacion: 'costoEEBNuevoSistema', tema: 'costos', cierre: true },
  { id: 'diferencia_costo', patron: /(diferencia).*(precio|costo|cuota|sistema)/, situacion: 'diferenciaEntreSistemasCosto', tema: 'costos', cierre: true },
  { id: 'total_empezar', patron: /(cuanto necesito para empezar|con cuanto se empieza|cuanto hay que pagar primero|total para inscribir)/, situacion: 'totalParaEmpezar', tema: 'costos', cierre: true },
  { id: 'cuando_se_paga_cuota', patron: /(cuando se paga la cuota|fecha de vencimiento|cuando vence)/, situacion: 'cuandoSePagaCuota', tema: 'costos', cierre: false },
  { id: 'descuento_hermanos', patron: /(descuento|hermano|hermanos|dos hijos|2 hijos)/, situacion: 'descuentoHermanosPregunta', tema: 'derivado_direccion', cierre: false },
  { id: 'beca_interna', patron: /(dan beca|tienen beca|media beca|solicitar beca)/, situacion: 'becaPregunta', tema: 'derivado_direccion', cierre: false },
  { id: 'incluye_materiales', patron: /(incluye materiales|incluye libros|materiales incluidos)/, situacion: 'incluyeMaterialesPregunta', tema: 'derivado_direccion', cierre: false },

  // Nuevo sistema / Inglés / Tecnología
  { id: 'ingles_pregunta', patron: /(tienen ingles|enseñan ingles|ensenan ingles|dan ingles|clases de ingles)/, situacion: 'inglesPregunta', tema: 'nuevo_sistema', cierre: true },
  { id: 'tecnologia_pregunta', patron: /(nuevas tecnologias|computacion|informatica|robotica|tecnologia)/, situacion: 'tecnologiaPregunta', tema: 'nuevo_sistema', cierre: true },
  { id: 'sistema_tradicional_info', patron: /(como es el sistema tradicional|que es el sistema tradicional)/, situacion: 'sistemaTradicionalDetalle', tema: 'nuevo_sistema', cierre: true },
  { id: 'es_obligatorio_nuevo', patron: /(es obligatorio el nuevo sistema|puedo elegir el tradicional)/, situacion: 'esObligatorioNuevoSistema', tema: 'nuevo_sistema', cierre: true },

  // Requisitos puntuales
  { id: 'req_cedula_alumno', patron: /(cedula del alumno|cedula del nino|cedula del chico|fotocopia de cedula)/, situacion: 'requisitoCedulaAlumno', tema: 'requisitos', cierre: true },
  { id: 'req_partida', patron: /(partida de nacimiento|certificado de nacimiento|acta de nacimiento)/, situacion: 'requisitoPartidaNacimiento', tema: 'requisitos', cierre: true },
  { id: 'req_tutores', patron: /(cedula de los padres|cedula de los tutores|cedula del tutor|cedula de mama|cedula de papa)/, situacion: 'requisitoCedulaTutores', tema: 'requisitos', cierre: true },
  { id: 'req_formulario', patron: /(donde firmo|formulario de inscripcion|que formulario)/, situacion: 'requisitoFormulario', tema: 'requisitos', cierre: true },
  { id: 'req_sin_cedula', patron: /(no tiene cedula|en tramite la cedula|todavia no tengo la cedula)/, situacion: 'requisitoSinCedulaTodavia', tema: 'requisitos', cierre: false },
  { id: 'req_libreta_pase', patron: /(libreta|boletin|pase|viene de otro colegio|cambio de colegio)/, situacion: 'paseOtroColegio', tema: 'requisitos', cierre: false },
  { id: 'req_vacuna', patron: /(libreta de vacunacion|carnet de vacuna|vacunas)/, situacion: 'requisitoVacunaCarnet', tema: 'requisitos', cierre: false },
  { id: 'req_foto_carnet', patron: /(foto carnet|foto tipo carnet)/, situacion: 'requisitoFotoCarnet', tema: 'requisitos', cierre: false },
  { id: 'req_enviar_aqui', patron: /(puedo mandar los papeles por aca|envio los documentos por whatsapp)/, situacion: 'sePuedeEnviarDocumentosPorAqui', tema: 'requisitos', cierre: true },

  // Pagos y alias puntuales
  { id: 'pago_titular', patron: /(a nombre de quien|quien es el titular|titular de la cuenta)/, situacion: 'titularCuenta', tema: 'pagos', cierre: false },
  { id: 'pago_familiar', patron: /(banco familiar|alias familiar)/, situacion: 'bancoFamiliarAlias', tema: 'pagos', reportarPago: true, cierre: false },
  { id: 'pago_tu_financiera', patron: /(tu financiera|financiera)/, situacion: 'tuFinancieraAlias', tema: 'pagos', reportarPago: true, cierre: false },
  { id: 'pago_efectivo', patron: /(en efectivo|puedo pagar en el colegio|pago presencial)/, situacion: 'pagoEfectivoPregunta', tema: 'pagos', cierre: true },
  { id: 'pago_tarjeta_qr', patron: /(aceptan tarjeta|tienen pos|pago con qr|billetera)/, situacion: 'pagoTarjetaQrPregunta', tema: 'pagos', cierre: false },
  { id: 'pago_antes_cita', patron: /(pago antes de la cita|primero pago o primero cita)/, situacion: 'sePagaAntesDeLaCita', tema: 'pagos', cierre: true },
  { id: 'pago_factura', patron: /(dan factura|hacen factura|recibo|ruc)/, situacion: 'facturaRecibo', tema: 'derivado_direccion', cierre: false },
  { id: 'pago_atraso', patron: /(si me atraso|mora|recargo|vencimiento)/, situacion: 'atrasoCuota', tema: 'derivado_direccion', cierre: false },

  // Fechas y citas puntuales
  { id: 'fecha_solo_inscripcion', patron: /(cuando empiezan las inscrip|desde cuando inscriben|inicio de inscrip)/, situacion: 'fechaInicioInscripciones', tema: 'fechas', cierre: true },
  { id: 'fecha_solo_clases', patron: /(cuando empiezan las clases|inicio de clases|cuando arrancan las clases)/, situacion: 'fechaInicioClases', tema: 'fechas', cierre: true },
  { id: 'hasta_cuando_inscrip', patron: /(hasta cuando hay tiempo|hasta cuando inscriben|fecha limite)/, situacion: 'hastaCuandoInscripciones', tema: 'fechas', cierre: true },
  { id: 'cita_visita', patron: /(pasar a ver|conocer el colegio|visitar sin compromiso|ir a mirar)/, situacion: 'visitaSinCompromiso', tema: 'cita', esperandoCita: true, cierre: false },
  { id: 'cita_reagendar', patron: /(cambiar la cita|reagendar|otro dia la cita|mover la cita)/, situacion: 'reagendarCita', tema: 'cita', esperandoCita: true, cierre: false },
  { id: 'cita_cancelar', patron: /(cancelar la cita|no voy a poder ir|suspender la cita)/, situacion: 'cancelarCita', tema: 'cita', cierre: false },
  { id: 'cita_hoy', patron: /(puedo ir hoy|pasar hoy)/, situacion: 'citaHoyMismo', tema: 'cita', esperandoCita: true, cierre: false },
  { id: 'cita_manana', patron: /(puedo ir manana|pasar manana)/, situacion: 'citaManana', tema: 'cita', esperandoCita: true, cierre: false },

  // Uniformes puntuales
  { id: 'uniforme_precio', patron: /(cuanto sale el uniforme|precio del uniforme|costo del uniforme)/, situacion: 'uniformePrecioPregunta', tema: 'uniformes', cierre: false },
  { id: 'uniforme_foto', patron: /(foto del uniforme|imagen del uniforme|como es el uniforme|modelo del uniforme)/, situacion: 'uniformeFotoPregunta', tema: 'uniformes', cierre: false },
  { id: 'uniforme_ed_fisica', patron: /(uniforme de educacion fisica|buzo|equipo de gimnasia)/, situacion: 'uniformeEducacionFisica', tema: 'uniformes', cierre: false },
  { id: 'uniforme_donde', patron: /(donde se compra el uniforme|donde consigo el uniforme)/, situacion: 'uniformeDondeComprar', tema: 'uniformes', cierre: true },
  { id: 'uniforme_primera_sem', patron: /(primera semana.*ropa|ropa.*primera semana|como van el primer dia)/, situacion: 'uniformePrimeraSemana', tema: 'uniformes', cierre: true },
  { id: 'uniforme_medidas', patron: /(toman medidas|cuando toman medidas)/, situacion: 'uniformeMedidas', tema: 'uniformes', cierre: true },
  { id: 'calzado_pregunta', patron: /(que zapato|calzado|championes|zapatilla|medias)/, situacion: 'calzadoPregunta', tema: 'uniformes', cierre: false },

  // Consultas frecuentes de padres (derivadas con precisión a Dirección sin inventar)
  { id: 'hablar_persona', patron: /(hablar con una persona|hablar con alguien|un asesor|persona real|humano|atencion personal|me comunicas con)/, situacion: 'hablarConPersona', tema: 'derivado_humano', reportarHumano: true, cierre: false },
  { id: 'que_dia_ir', patron: /(que dia puedo ir|cuando puedo ir|cuando puedo pasar|que dias atienden|cuando puedo visitar|que dia puedo visitar|que dias puedo ir)/, situacion: 'queDiaPuedoIr', tema: 'cita', esperandoCita: true, cierre: false },
  { id: 'clases_online', patron: /(clases online|modalidad online|virtuales|por zoom|en linea|cursos online)/, situacion: 'clasesOnlinePregunta', tema: 'modalidad', cierre: false },
  { id: 'clases_presenciales', patron: /(clases presenciales|es presencial|son presenciales|van al colegio)/, situacion: 'clasesPresencialesPregunta', tema: 'modalidad', esperandoCita: true, cierre: false },
  { id: 'experiencia_previa', patron: /(necesit[oa] experiencia|requiere experiencia|saber ingles antes|sin saber ingles|primera vez.*ingles|experiencia previa)/, situacion: 'experienciaPreviaPregunta', tema: 'nuevo_sistema', cierre: false },
  { id: 'duracion_ciclo', patron: /(cuanto dura|duracion del curso|cuantos meses|es anual)/, situacion: 'duracionCicloPregunta', tema: 'info_institucion', cierre: false },
  { id: 'info_institucion', patron: /(como se llama el colegio|nombre del colegio|que colegio es|que institucion|en que ciudad|nsl school|nuestra senora de lourdes|5605)/, situacion: 'infoInstitucionGeneral', tema: 'info_institucion', cierre: false },
  { id: 'inscripcion_virtual', patron: /(inscribir.*whatsapp|inscripcion virtual|inscribir.*virtual|inscribir.*online|matricular.*whatsapp|por internet|a distancia|sin ir al colegio)/, situacion: 'inscripcionVirtual', tema: 'inscripcion_virtual', esperandoCita: true, cierre: false },
  { id: 'objecion_pareja', patron: /(consultar con mi (marido|esposo|esposa|pareja|senora|familia)|hablar con mi (marido|esposo|esposa|pareja|familia)|preguntar a mi (marido|esposo|esposa|pareja))/, situacion: 'objecionConsultarPareja', tema: 'objecion', esperandoCita: true, cierre: false },
  { id: 'objecion_pensar', patron: /(voy a pensar|lo voy a pensar|dejame pensar|deja que lo piense|tengo que pensar)/, situacion: 'objecionPensarlo', tema: 'objecion', esperandoCita: true, cierre: false },
  { id: 'objecion_distancia', patron: /(me queda lejos|muy lejos|queda lejos|queda un poco lejos|bastante lejos)/, situacion: 'objecionDistancia', tema: 'objecion', esperandoCita: true, cierre: false },
  { id: 'objecion_precio', patron: /(me parece caro|muy caro|esta caro|es caro|un poco caro|se me va de presupuesto|muy alto el precio)/, situacion: 'objecionPrecio', tema: 'objecion', esperandoCita: true, cierre: false },
  { id: 'solo_quiero_precio', patron: /(solo quiero saber el precio|solo el precio|decime el precio|dime el precio nomas)/, situacion: 'soloQuieroPrecio', tema: 'costos', esperandoCita: true, cierre: false },
  { id: 'modalidad_diaria_cond', patron: /(condiciones.*(por dia|diari)|como funciona.*(por dia|diari|12\.?500)|es adicional.*(12\.?500|por dia))/, situacion: 'modalidadDiariaCondiciones', tema: 'costos', esperandoCita: true, cierre: false },
  { id: 'seguridad_docs', patron: /(es seguro mandar|para que quieren la cedula|para que piden|como mando los documentos)/, situacion: 'seguridadDocumentos', tema: 'requisitos', cierre: false },
  { id: 'ubicacion', patron: /(?:(?<!\b(?:con|por|en|a|de)\s)(?:dir+ec+i[o0]n|direcs?i[o0]n|diresi[o0]n)|ubicaci[o0]n|ubicasion|ubikasion|ubikacion|\bubi\b|(?:donde|dnde|dond)\s+(?:es|queda|keda|qda|quedan|kedan|esta|estan|se\s+encuentr|se\s+ubic)|en\s+que\s+(?:zona|parte|lugar)|mapa|\bmaps\b|google\s*maps|\bgps\b|(?:como|komo)\s+(?:llego|yego|llegar|yegar|llegamos|yegamos|puedo\s+llegar)|barrio|calle|localizaci[o0]n|lokalisasion|capiata)/, situacion: 'ubicacionDireccion', tema: 'ubicacion', cierre: false },
  { id: 'telefono', patron: /(telefono|numero de llamada|numero de direccion|llamar)/, situacion: 'telefonoContacto', tema: 'derivado_direccion', cierre: false },
  { id: 'transporte', patron: /(transporte escolar|furgoneta|movilidad|bus escolar)/, situacion: 'transporteEscolar', tema: 'derivado_direccion', cierre: false },
  { id: 'cantina', patron: /(cantina|merienda|desayuno|kiosco)/, situacion: 'cantinaMerienda', tema: 'derivado_direccion', cierre: false },
  { id: 'almuerzo', patron: /(almuerzo|comedor|comida)/, situacion: 'almuerzoComedor', tema: 'derivado_direccion', cierre: false },
  { id: 'utiles', patron: /(lista de utiles|utiles escolares|cuadernos|mochila|libros)/, situacion: 'listaUtilesLibros', tema: 'derivado_direccion', cierre: false },
  { id: 'recreo', patron: /(recreo|descanso)/, situacion: 'recreoDescanso', tema: 'derivado_direccion', cierre: false },
  { id: 'tareas', patron: /(tareas|deberes|llevan tarea)/, situacion: 'tareasDeberes', tema: 'derivado_direccion', cierre: false },
  { id: 'adaptacion', patron: /(adaptacion|periodo de adaptacion)/, situacion: 'periodoAdaptacion', tema: 'derivado_direccion', cierre: false },
  { id: 'convivencia', patron: /(bullying|convivencia|reglamento|disciplina)/, situacion: 'convivenciaEscolar', tema: 'derivado_direccion', cierre: false },
  { id: 'seguridad', patron: /(seguridad|camaras|porton|guardia|cuidado)/, situacion: 'seguridadPorton', tema: 'derivado_direccion', cierre: false },
  { id: 'enfermeria', patron: /(enfermeria|primeros auxilios|si se enferma|accidente)/, situacion: 'enfermeriaSalud', tema: 'derivado_direccion', cierre: false },
  { id: 'aire', patron: /(aire acondicionado|climatizado|ventilador|aulas)/, situacion: 'aireClimatizacion', tema: 'derivado_direccion', cierre: false },
  { id: 'cantidad_alumnos', patron: /(cuantos alumnos|cuantos ninos por aula|cupo por sala)/, situacion: 'cantidadAlumnosAula', tema: 'derivado_direccion', cierre: false },
  { id: 'docentes', patron: /(maestra|profesora|docente|quien ensena)/, situacion: 'docentesMaestras', tema: 'derivado_direccion', cierre: false },
  { id: 'psicologia', patron: /(psicologa|psicopedagoga|orientacion)/, situacion: 'psicologiaOrientacion', tema: 'derivado_direccion', cierre: false },
  { id: 'deportes', patron: /(educacion fisica|deportes|futbol|voley)/, situacion: 'deportesEducacionFisica', tema: 'derivado_direccion', cierre: false },
  { id: 'arte', patron: /(musica|danza|arte|dibujo|pintura)/, situacion: 'arteMusicaDanza', tema: 'derivado_direccion', cierre: false },
  { id: 'actos', patron: /(actos escolares|eventos|festival)/, situacion: 'actosEscolares', tema: 'derivado_direccion', cierre: false },
  { id: 'reuniones', patron: /(reunion de padres|reuniones)/, situacion: 'reunionesPadres', tema: 'derivado_direccion', cierre: false },
  { id: 'libretas', patron: /(entrega de libretas|calificaciones|notas)/, situacion: 'entregaLibretas', tema: 'derivado_direccion', cierre: false },
  { id: 'vacaciones', patron: /(vacaciones de invierno|receso)/, situacion: 'vacacionesInvierno', tema: 'derivado_direccion', cierre: false },
  { id: 'feriados', patron: /(feriado|feriados)/, situacion: 'feriadosCalendario', tema: 'derivado_direccion', cierre: false },
  { id: 'salida_anticipada', patron: /(salida anticipada|retirar antes|permiso para salir)/, situacion: 'salidaAnticipada', tema: 'derivado_direccion', cierre: false },
  { id: 'autorizacion_retiro', patron: /(autorizar|quien puede retirar|otra persona retire)/, situacion: 'autorizacionRetiro', tema: 'derivado_direccion', cierre: false },
  { id: 'cambio_turno', patron: /(cambiar de turno|cambio de turno)/, situacion: 'cambioDeTurno', tema: 'horarios', cierre: false },
  { id: 'cambio_sistema', patron: /(cambiar de sistema|pasar al nuevo sistema)/, situacion: 'cambioDeSistema', tema: 'costos', cierre: false },
  { id: 'mellizos', patron: /(mellizos|gemelos)/, situacion: 'mellizosGemelos', tema: 'derivado_direccion', cierre: false },
  { id: 'extranjero', patron: /(extranjero|otro pais|documento extranjero)/, situacion: 'alumnoExtranjero', tema: 'derivado_direccion', cierre: false },
  { id: 'certificado', patron: /(certificado de estudios)/, situacion: 'certificadoEstudios', tema: 'derivado_direccion', cierre: false },
  { id: 'constancia', patron: /(constancia de alumno)/, situacion: 'constanciaAlumnoRegular', tema: 'derivado_direccion', cierre: false },
  { id: 'examen_ingreso', patron: /(examen de ingreso|prueba de nivel|evaluacion diagnostica)/, situacion: 'examenIngreso', tema: 'derivado_direccion', cierre: false },
  { id: 'apoyo', patron: /(apoyo escolar|refuerzo)/, situacion: 'apoyoRefuerzo', tema: 'derivado_direccion', cierre: false },
  { id: 'inclusion', patron: /(inclusion|necesidades especiales|autismo|tea|tdah)/, situacion: 'inclusionNecesidades', tema: 'derivado_direccion', cierre: false },
  { id: 'alergias', patron: /(alergia|medicacion|remedio)/, situacion: 'alergiasMedicacion', tema: 'derivado_direccion', cierre: false },
  { id: 'cumpleanos', patron: /(cumpleanos|festejar cumple)/, situacion: 'cumpleanosAula', tema: 'derivado_direccion', cierre: false },
  { id: 'grupo_padres', patron: /(grupo de whatsapp|grupo de padres)/, situacion: 'grupoWhatsappPadres', tema: 'derivado_direccion', cierre: false },
  { id: 'plataformas', patron: /(plataforma|classroom|tareas online)/, situacion: 'plataformasDigitales', tema: 'derivado_direccion', cierre: false },
  { id: 'paseos', patron: /(excursion|paseo|salida educativa)/, situacion: 'paseosExcursiones', tema: 'derivado_direccion', cierre: false },
  { id: 'colonia', patron: /(colonia de vacaciones)/, situacion: 'coloniaVacaciones', tema: 'derivado_direccion', cierre: false },
  { id: 'estacionamiento', patron: /(estacionamiento|estacionar|bajar del auto)/, situacion: 'estacionamientoLlegada', tema: 'derivado_direccion', cierre: false }
];

export function buscarReglaEspecifica(t, textoSinSaludos, nivelActual) {
  for (const regla of REGLAS_ESPECIFICAS) {
    if (regla.nivel && regla.nivel !== nivelActual) continue;
    const base = regla.tema === 'horarios' ? textoSinSaludos : t;
    if (regla.patron.test(base)) return regla;
  }
  const refiereADireccionArea = /\b(?:con|por|en|a|de)\s+(?:la\s+)?dir+ec+i[o0]n\b/.test(t) && !/\bla\s+dir+ec+i[o0]n\b/.test(t);
  if (contienePalabraAproximada(t, ['ubicacion', 'localizacion'], 2)) {
    return REGLAS_ESPECIFICAS.find((r) => r.id === 'ubicacion') || null;
  }
  if (!refiereADireccionArea && contienePalabraAproximada(t, ['direccion'], 2)) {
    return REGLAS_ESPECIFICAS.find((r) => r.id === 'ubicacion') || null;
  }
  return null;
}

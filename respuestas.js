// ============================================================
// BANCO DE RESPUESTAS NATURALES Y DETECCIÓN INTELIGENTE
// ============================================================
// Regla de oro: responder ÚNICAMENTE lo que la persona preguntó,
// con calidez humana, variedad de frases y sin volcar datos de más.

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
  const filtradas = opciones.filter((op) => op !== ultimaRespuesta);
  const pool = filtradas.length > 0 ? filtradas : opciones;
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
  return /^[\s👍👌🙏❤️💙😊🙌✨👋🤝]+$/.test(texto || '');
}

export function esAfirmativa(t) {
  return /^(si|sip|sii+|si por favor|dale|bueno|claro|por supuesto|ok|okay|de una|esta bien|perfecto|genial|me parece bien|quiero|va|acepto|hagamoslo|como no|seguro)[!.,\s]*$/.test(t);
}

export function esNegativa(t) {
  return /^(no|nop|todavia no|ahora no|despues|mas adelante|solo queria saber|solo averiguo|por ahora no|gracias nomas|no gracias|quizas despues)[!.,\s]*$/.test(t);
}

export function detectarNivel(t, nivelPrevio = '') {
  const mencionaInicial =
    /(inicial|pre\s*-?\s*jardin|jardin|pre\s*-?\s*e?scolar|prscolar|prescolr|precolar)/.test(t) ||
    contienePalabraAproximada(t, ['preescolar', 'prescolar', 'prejardin', 'jardin', 'inicial'], 2);

  const mencionaPrimerCiclo = /(1er|1°|1ro|primer|2do|2°|segundo)\s*(grado)?/.test(t);
  const mencionaSegundoCiclo = /(3er|3°|3ro|tercer|4to|4°|cuarto|5to|5°|quinto|6to|6°|sexto)\s*(grado)?/.test(t);
  const mencionaEEB =
    /(eeb|basica|grado|primaria)/.test(t) ||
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

// Plantillas variadas por situación
export const BANCO_RESPUESTAS = {
  saludoInicialSinNombre: (saludoHora) => [
    `${saludoHora}! 😊 ¿Con quién tengo el gusto?`,
    `${saludoHora}! Qué tal, ¿con quién hablo? 😊`,
    `${saludoHora}! Bienvenido/a. ¿Me decís tu nombre así te atiendo mejor? 😊`
  ],
  saludoInicialConNombre: (saludoHora, nombre) => [
    `${saludoHora}, ${nombre}! Qué gusto saludarte 😊 ¿Para qué grado o nivel estás buscando lugar?`,
    `${saludoHora}, ${nombre}! 😊 Contame, ¿en qué te puedo ayudar hoy?`,
    `¡Hola, ${nombre}! Qué bueno saber de vos 😊 ¿Para qué grado estabas consultando?`
  ],
  saludoPosterior: (conNombre, esperandoCita) =>
    esperandoCita
      ? [
          `¡Hola de nuevo${conNombre}! 😊 ¿Pudiste ver qué día te queda bien para pasar por Dirección?`,
          `¡Hola${conNombre}! Seguimos por acá 😊 ¿Querés coordinar un día para la cita?`
        ]
      : [
          `¡Hola de nuevo${conNombre}! 😊 ¿En qué más te puedo ayudar?`,
          `¡Hola${conNombre}! Contame, ¿tenés alguna otra consulta?`
        ],
  pedirGradoTrasNombre: (nombreExtraido) => [
    `¡Mucho gusto, ${nombreExtraido}! 😊 ¿Para qué grado o nivel estás buscando lugar?`,
    `¡Encantada, ${nombreExtraido}! 😊 Contame, ¿para qué nivel o grado sería?`,
    `¡Un gusto, ${nombreExtraido}! 😊 ¿Para qué grado estabas consultando?`
  ],
  nivelSoloConfirmacion: (conNombre, nivelTxt) => [
    `¡Perfecto${conNombre}! Tenemos lugar para ${nivelTxt} 😊 ¿Qué te gustaría saber primero: horarios, costos o requisitos?`,
    `¡Excelente${conNombre}! Para ${nivelTxt} tenemos lugares disponibles 😊 ¿Querés que te pase los horarios, los costos o los requisitos?`,
    `Anotado ${nivelTxt}${conNombre} 👍 ¿Qué dato necesitás consultar primero (horarios, cuotas, requisitos) o preferís agendar una visita?`,
    `¡Qué bien${conNombre}! Contame qué te gustaría saber sobre ${nivelTxt}: ¿horarios, precios o cómo inscribir?`
  ],
  nivelYaAnotado: (conNombre, nivelTxt) => [
    `Ya tengo anotado ${nivelTxt}${conNombre} 😊 ¿Querés consultar horarios, costos, requisitos o coordinar una cita?`,
    `¡Sí${conNombre}, seguimos viendo lo de ${nivelTxt}! ¿Qué otro dato necesitás saber?`
  ],
  pausaEspera: (conNombre) => [
    `¡Tranquilo/a${conNombre}, tomate tu tiempo! 😊 Cuando quieras me avisás por acá.`,
    `¡Dale${conNombre}, sin apuro! Acá quedo atenta cuando me escribas.`
  ],
  despedida: (conNombre) => [
    `¡A las órdenes${conNombre}! 😊 Cualquier consulta que tengas, me escribís directo por acá.`,
    `¡De nada${conNombre}! 😊 Acá estoy para lo que necesites.`,
    `¡Un placer ayudarte${conNombre}! 😊 Que tengas excelente jornada.`,
    `¡Dale, perfecto${conNombre}! Cualquier cosa me avisás.`
  ],
  postergacion: (conNombre) => [
    `¡Sin problema${conNombre}! 😊 Cuando quieras coordinar o tengas otra duda, me escribís por acá.`,
    `¡Está perfecto${conNombre}! Tómense su tiempo, acá quedamos a las órdenes.`
  ],
  pedirDiaCita: (conNombre, faltaNivel) =>
    faltaNivel
      ? [
          `¡Dale${conNombre}! Decime para qué grado sería y qué día y horario te queda bien acercarte a Dirección.`,
          `¡Perfecto${conNombre}! Pasame para qué nivel buscás y qué día y hora te queda cómodo pasar.`
        ]
      : [
          `¡Dale${conNombre}! 😊 ¿Qué día y en qué horario te queda más cómodo pasar por Dirección?`,
          `¡Genial${conNombre}! Decime qué día y hora te queda bien así ya lo dejo anotado.`,
          `¡Perfecto${conNombre}! ¿Qué día de la semana te vendría bien acercarte?`
        ]
};

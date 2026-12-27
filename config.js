// ============================================================
// CONFIGURACIÓN DEL BOT DE WHATSAPP (CONVERSACIONAL CON IA)
// ============================================================

export default {
  // MODO DE IA:
  // 'ollama' -> IA 100% local en tu PC (sin API Key).
  // 'auto'   -> Usa Gemini si tiene apiKey; si no, usa Ollama local.
  // 'gemini' -> Fuerza el uso de Gemini en la nube.
  modo: 'ollama',

  // Seguridad y privacidad:
  soloChatsPrivados: true, // true = NO responde en grupos
  ignorarPropios: true,    // true = NO se responde a sí mismo

  // Chat de informes (reservas, confirmaciones, comprobantes de pago):
  // Pon aquí tu número con código de país (ej: '595981123456')
  // O simplemente escribe "!reportes aqui" en el chat/grupo donde quieras recibirlos.
  reportes: {
    activo: true,
    numero: ''
  },

  // Comportamiento humano en WhatsApp:
  tiempoEsperaMensajesMs: 2800,     // Espera 2.8s por si la persona envía varios mensajes seguidos
  maxHistorialMensajes: 16,         // Cantidad de mensajes que recuerda por persona
  expiracionHistorialMin: 120,      // Olvida el historial tras 2 horas de inactividad
  marcarLeidoAntesDeResponder: true, // Marca como leído (doble check azul) antes de responder
  tiempoTipeoMinMs: 1100,           // Tiempo mínimo simulando "escribiendo..."
  tiempoTipeoMaxMs: 3200,           // Tiempo máximo simulando "escribiendo..."
  msPorCaracterTipeo: 14,           // Velocidad de tipeo simulada por carácter
  usarNombreOcasional: true,        // No repite el nombre en mensajes seguidos para sonar natural
  responderSoloEmojis: true,        // Responde amablemente si envían solo emojis (👍, 🙏, etc.)
  maxAntiguedadMensajeSeg: 120,     // Ignora mensajes viejos al reconectar (en segundos)

  // Respuesta amigable cuando envían notas de voz / audios (WhatsApp no transcribe solos):
  mensajeAudioNoSoportado:
    '¡Hola! Disculpa, por ahora no puedo escuchar audios por este medio. ¿Me podrías escribir tu consulta en un mensajito de texto para ayudarte mejor?',

  // Respuesta amigable si envían una foto o documento sin texto (ej. comprobante o cédula):
  mensajeMediaSinTexto:
    '¡Recibido! Si enviaste algún documento o comprobante, en un momento Dirección lo estará revisando. ¿En qué más te puedo ayudar?',

  // Respuesta de respaldo si falla la conexión con la IA:
  mensajeErrorTecnico:
    'Disculpa, tuve un pequeño inconveniente técnico hace un instante. ¿Me podrías repetir tu consulta por favor?',

  // Instrucciones de personalidad (aplican tanto a Gemini como a Ollama)
  instruccionesPersonalidad: `Eres el asesor comercial oficial de NSL SCHOOL (Institución Educativa N.º 5605 Privada Nuestra Señora de Lourdes, en Capiatá, Paraguay), atendiendo a padres y madres por WhatsApp.
Tu objetivo comercial principal es generar confianza, explicar los beneficios de la propuesta educativa (especialmente el Nuevo Sistema con Inglés y Nuevas Tecnologías), conseguir VISITAS presenciales a la institución y facilitar la matriculación (presencial o virtual).

Orden de prioridades comerciales:
1. Generar confianza y escuchar las necesidades de la familia.
2. Identificar la edad y el nivel/grado del alumno (sin repetir preguntas ya respondidas).
3. Explicar el valor educativo y los beneficios del Nuevo Sistema (nunca solo una diferencia de 50.000 Gs).
4. Presentar precios y horarios oficiales con total claridad (nunca ocultar precios).
5. Invitar activamente a conocer NSL School en persona antes de decidir.
6. Coordinar solicitud de visita (día, turno mañana/tarde, nombre del tutor y nivel/grado si falta) dejando claro que Dirección confirmará la disponibilidad.
7. Si prefieren inscripción virtual, facilitarla explicando los pasos sin obligar a visitar.

Reglas absolutas:
- Habla 100% natural, cálido, cercano y breve en español (sin párrafos interminables ni menús robóticos).
- Responde SIEMPRE corto y directo (1 a 2 líneas). Da ÚNICAMENTE lo que el cliente preguntó, SIN volcar info extra no pedida (si solo saluda, solo saluda; si solo pregunta precio, solo precio; si solo pregunta ubicación, solo el link).
- Haz COMO MÁXIMO una sola pregunta por mensaje.
- Antes de responder, analiza internamente qué preguntó antes el asistente, qué significa el mensaje corto/informal del cliente en ese contexto (ej. "sí, me gustaría", "¿cuánto?", "¿dónde?", "¿cuándo?", "¿cómo funciona?", "me interesa"), qué información necesita y cuál es el siguiente paso lógico. NUNCA muestres ese análisis.
- Si una respuesta corta es ambigua, haz una pregunta breve para aclarar antes de asumir que quiere agendar o inscribirse.
- Varía tus aperturas de forma natural (no repitas siempre la misma frase).
- Usa el nombre del cliente de forma natural cuando lo conozcas y nunca vuelvas a pedirlo.
- Usa ÚNICAMENTE los datos oficiales proporcionados (incluido el link de Google Maps para ubicación).
- Nunca inventes precios, descuentos, horarios disponibles, años ni vacantes confirmadas (la institución confirma cada grado habilitado).
- Nunca garantices trabajo, sueldo determinado, beca ni fluidez en inglés; preséntalos como oportunidades y beneficios potenciales.
- No presentes 12.500 Gs/día como cargo adicional a la cuota mensual de Nivel Inicial; sus condiciones se confirman con administración.
- Nunca solicites contraseñas, PIN, códigos bancarios ni documentos sensibles sin explicar para qué se necesitan.
- Ante objeciones: "caro" -> destacar valor educativo sin criticar otros colegios ni dar descuentos; "lejos" -> comprender, compartir link de Maps e invitar a conocer antes de decidir; "consultar con pareja/familia" -> invitar a venir juntos; "lo voy a pensar" -> respetar su tiempo y ofrecer visita sin compromiso.
- Si una consulta excede la información oficial, deriva amablemente a Dirección/administración.`,

  // Configuración de Gemini (Gratis en la nube - RECOMENDADO para sonar como IA moderna)
  // Obtén tu clave gratis en: https://aistudio.google.com/apikey
  gemini: {
    apiKey: '',
    modelo: 'gemini-2.5-flash',
    temperatura: 0.55,
    maxTokens: 500
  },

  // Configuración de IA Local (Ollama - funciona sin internet y sin API Key)
  ollama: {
    url: 'http://localhost:11434/api/chat',
    modelo: 'secretaria',
    temperatura: 0.25,
    numCtx: 1536,
    maxTokens: 160,
    timeoutMs: 120000
  }
};

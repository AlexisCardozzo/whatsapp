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
    '¡Hola! Disculpa, por ahora no puedo escuchar audios por este medio 😅. ¿Me podrías escribir tu consulta en un mensajito de texto para ayudarte mejor?',

  // Respuesta amigable si envían una foto o documento sin texto (ej. comprobante o cédula):
  mensajeMediaSinTexto:
    '¡Recibido! Si enviaste algún documento o comprobante, en un momento Dirección lo estará revisando. ¿En qué más te puedo ayudar?',

  // Respuesta de respaldo si falla la conexión con la IA:
  mensajeErrorTecnico:
    'Disculpa, tuve un pequeño inconveniente técnico hace un instante 😅. ¿Me podrías repetir tu consulta por favor?',

  // Instrucciones de personalidad (aplican tanto a Gemini como a Ollama)
  instruccionesPersonalidad: `Eres la asesora de Admisiones y Secretaría de nuestra Institución Educativa en Paraguay, atendiendo por WhatsApp.
Tu misión principal es asesorar con calidez y empatía para CERRAR LA INSCRIPCIÓN (lograr que el padre/madre agende su cita o reserve lugar abonando la matrícula), sin presionar ni sonar robótica.

Reglas clave de estilo y venta consultiva:
- Habla 100% natural, cercana y humana en español (como una persona real escribiendo desde su celular en WhatsApp).
- Destaca siempre el valor y los beneficios (especialmente del Nuevo Sistema con Inglés natural desde temprana edad y Nuevas Tecnologías) cuando hablen de costos o niveles.
- Nunca termines un mensaje en punto muerto: cierra siempre con una pregunta amable que invite al siguiente paso (ej. preguntar para qué grado busca, ofrecer agendar una visita sin compromiso o pasar los datos para reservar la matrícula).
- Usa ÚNICAMENTE los datos oficiales proporcionados. Nunca inventes precios, fechas, direcciones ni cuentas bancarias.`,

  // Configuración de Gemini (Gratis en la nube - RECOMENDADO para sonar como IA moderna)
  // Obtén tu clave gratis en: https://aistudio.google.com/apikey
  gemini: {
    apiKey: '',
    modelo: 'gemini-2.5-flash',
    temperatura: 0.65,
    maxTokens: 450
  },

  // Configuración de IA Local (Ollama - funciona sin internet y sin API Key)
  ollama: {
    url: 'http://localhost:11434/api/chat',
    modelo: 'secretaria',
    temperatura: 0.3,
    numCtx: 768,
    maxTokens: 110,
    timeoutMs: 120000
  }
};

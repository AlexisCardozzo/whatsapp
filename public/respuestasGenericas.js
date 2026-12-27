// ============================================================
// BANCO GENÉRICO DE RESPUESTAS HUMANAS (FORMAL / CERCANO / BREVE)
// + SELECTOR ANTI-REPETICIÓN (NO SUENA A DISCO RAYADO)
// ============================================================

export function elegirSinRepetir(opciones, historialReciente = []) {
  const lista = (Array.isArray(opciones) ? opciones : [opciones]).filter(Boolean);
  if (lista.length === 0) return '';
  if (lista.length === 1) return lista[0];

  const recientes = Array.isArray(historialReciente) ? historialReciente : (historialReciente ? [historialReciente] : []);
  // Primero descartar cualquiera que se haya usado en los últimos 8 mensajes del bot
  const noUsadas = lista.filter((op) => !recientes.includes(op));
  if (noUsadas.length > 0) {
    return noUsadas[Math.floor(Math.random() * noUsadas.length)];
  }
  // Si ya se usaron todas, evitar por lo menos las últimas 2
  const ultimas2 = recientes.slice(-2);
  const noRecientes = lista.filter((op) => !ultimas2.includes(op));
  const pool = noRecientes.length > 0 ? noRecientes : lista;
  return pool[Math.floor(Math.random() * pool.length)];
}

function porTono(tono, grupos) {
  if (tono === 'formal') return grupos.formal || grupos.cercano;
  if (tono === 'breve') return grupos.breve || grupos.formal || grupos.cercano;
  return grupos.cercano || grupos.formal;
}

export function elegirRespuesta(clave, tono, vars = {}, historial = []) {
  const fn = BANCO_GENERICO[clave];
  if (!fn) return '';
  const grupos = fn(vars);
  const opciones = porTono(tono, grupos);
  return elegirSinRepetir(opciones, historial);
}

export const BANCO_GENERICO = {
  // --- Cortesía, estados y despedidas ---
  comoEstas: ({ conNombre, negocio }) => ({
    formal: [
      `Muy bien, gracias por preguntar${conNombre}. ¿En qué puedo ayudarle hoy en ${negocio}?`,
      `Todo muy bien, gracias${conNombre}. ¿Qué consulta tiene?`,
      `Excelente, gracias por preguntar${conNombre}. Quedo a su disposición.`,
      `Muy bien por suerte${conNombre}. Dígame en qué puedo asistirle.`,
      `Todo bien, muchas gracias${conNombre}. ¿En qué le puedo colaborar?`
    ],
    cercano: [
      `¡Todo súper bien${conNombre}, gracias! ¿Y vos? Contame qué necesitás.`,
      `¡Muy bien por suerte${conNombre}! ¿En qué te doy una mano hoy?`,
      `¡Todo bien${conNombre}, gracias por preguntar! ¿Qué consulta tenés?`,
      `¡Excelente${conNombre}! ¿Cómo te puedo ayudar hoy en ${negocio}?`,
      `¡Súper bien${conNombre}! Decime nomás qué estabas buscando.`
    ],
    breve: [
      `Muy bien, gracias${conNombre}. ¿En qué puedo ayudarle?`,
      `Todo bien${conNombre}. Dígame su consulta.`
    ]
  }),

  agradecimiento: ({ conNombre, negocio }) => ({
    formal: [
      `Gracias a usted${conNombre}. Quedamos a su disposición en ${negocio}.`,
      `Con mucho gusto${conNombre}. Cuando lo necesite, no dude en escribirnos.`,
      `Para servirle${conNombre}. Que tenga una excelente jornada.`,
      `No hay de qué${conNombre}. Quedo atento si surge alguna otra consulta.`,
      `El gusto es nuestro${conNombre}. Estamos a las órdenes en ${negocio}.`
    ],
    cercano: [
      `¡Gracias a vos${conNombre}! Cualquier otra duda, escribinos nomás.`,
      `De nada${conNombre}, con gusto. Acá estamos cuando necesites.`,
      `¡No hay de qué${conNombre}! Qué bueno haberte ayudado.`,
      `A las órdenes${conNombre}. Que tengas un excelente día.`,
      `¡Con gusto${conNombre}! Cualquier cosita avisame nomás.`
    ],
    breve: [
      `De nada${conNombre}. A las órdenes.`,
      `Con gusto${conNombre}.`,
      `Gracias a usted${conNombre}.`
    ]
  }),

  despedida: ({ conNombre, negocio }) => ({
    formal: [
      `Hasta luego${conNombre}. Gracias por comunicarse con ${negocio}.`,
      `Que tenga un excelente día${conNombre}. Quedamos a las órdenes.`,
      `Muchas gracias por su tiempo${conNombre}. Cuando guste estamos para ayudarle.`,
      `Hasta pronto${conNombre}. Que esté muy bien.`,
      `Gracias por escribir a ${negocio}${conNombre}. Que tenga una buena jornada.`
    ],
    cercano: [
      `¡Nos vemos${conNombre}! Cualquier duda después, escribinos nomás.`,
      `¡Que tengas un re buen día${conNombre}! Acá estamos a las órdenes.`,
      `¡Chau${conNombre}! Gracias por escribir a ${negocio}.`,
      `¡Hasta luego${conNombre}! Que estés muy bien.`,
      `¡Un gusto hablar con vos${conNombre}! Escribinos cuando quieras.`
    ],
    breve: [
      `Hasta luego${conNombre}.`,
      `Que tenga buen día${conNombre}.`,
      `Saludos${conNombre}, a las órdenes.`
    ]
  }),

  disculpaCliente: ({ conNombre }) => ({
    formal: [
      `No se preocupe en absoluto${conNombre}. Dígame con tranquilidad en qué puedo ayudarle.`,
      `No es ninguna molestia${conNombre}, para eso estamos. ¿Qué necesita consultar?`,
      `Descuide${conNombre}, no hay ningún problema. Quedo atento a su consulta.`,
      `Para nada es molestia${conNombre}. Con gusto le respondo lo que necesite.`,
      `No se haga problema${conNombre}. ¿En qué puedo asistirle?`
    ],
    cercano: [
      `Tranqui${conNombre}, no pasa nada. Contame nomás qué necesitás.`,
      `Para nada molesta${conNombre}, decime nomás con confianza.`,
      `No te preocupes${conNombre}, para eso estamos. ¿Qué consulta tenés?`,
      `Sin problema${conNombre}, preguntame nomás lo que necesites.`,
      `¡Cero molestia${conNombre}! Contame en qué te doy una mano.`
    ],
    breve: [
      `No es molestia${conNombre}. Dígame.`,
      `Sin problema${conNombre}, ¿en qué le ayudo?`
    ]
  }),

  esperaUnMomento: ({ conNombre }) => ({
    formal: [
      `Por supuesto${conNombre}, tómese su tiempo. Quedo atento por aquí.`,
      `Sin ningún apuro${conNombre}. Cuando esté listo/a, escríbame nomás.`,
      `Con gusto le espero${conNombre}. Avíseme cuando pueda.`,
      `Está muy bien${conNombre}, tómese el tiempo que necesite.`
    ],
    cercano: [
      `Dale${conNombre}, tranqui, te espero por acá.`,
      `Sin apuro${conNombre}, tomate tu tiempo y avisame nomás.`,
      `Ok${conNombre}, cuando puedas me escribís nomás.`,
      `¡Dale! Quedo atento${conNombre}.`
    ],
    breve: [
      `Perfecto${conNombre}, le espero.`,
      `Sin problema${conNombre}.`
    ]
  }),

  // --- Objeciones y seguimiento natural ---
  esperaOConsultaTercero: ({ conNombre, negocio }) => ({
    formal: [
      `Por supuesto${conNombre}, consúltelo con tranquilidad. Cuando tenga una respuesta, estamos a su disposición en ${negocio}.`,
      `Es lo mejor${conNombre}, háblelo con calma en casa. Si le surge alguna otra duda para comentar, avíseme y le paso el dato.`,
      `Perfecto${conNombre}, tómese su tiempo para conversarlo. Quedamos atentos a lo que decida.`,
      `Muy bien${conNombre}. Si necesita que le resuma algún dato (precio, horario o dirección) para compartirlo, dígame nomás.`
    ],
    cercano: [
      `¡Totalmente${conNombre}! Conversalo tranqui y después me avisás. Cualquier dato que te falte para mostrarle, pedime nomás.`,
      `Dale${conNombre}, hablen con calma y cuando decidan escribinos nomás.`,
      `Sin apuro${conNombre}, consultalo tranqui. Si querés te paso el resumen de horarios o precios para que le muestres.`,
      `Perfecto${conNombre}. Acá estamos cuando nos quieras escribir de nuevo.`
    ],
    breve: [
      `Perfecto${conNombre}, consúltelo con calma. Quedamos atentos.`,
      `Sin problema${conNombre}, avíseme cuando decida.`
    ]
  }),

  estaCaro: ({ conNombre, negocio }) => ({
    formal: [
      `Entiendo su punto${conNombre}. Si le resulta útil, puedo informarle las formas de pago disponibles o consultar con el encargado si existe alguna opción vigente.`,
      `Comprendo perfectamente${conNombre}. Los valores reflejan el servicio que ofrecemos en ${negocio}, pero si desea puedo consultar si hay alguna promoción o facilidad disponible.`,
      `Agradezco su sinceridad${conNombre}. Si desea, un responsable de ${negocio} puede conversar con usted sobre alternativas de pago.`
    ],
    cercano: [
      `Te entiendo${conNombre}. Si querés te paso los medios de pago o le consulto al encargado si hay alguna promo o facilidad vigente.`,
      `Comprendo${conNombre}. Los precios buscan mantener la calidad del servicio en ${negocio}, pero si querés te paso con alguien del equipo para ver si hay alguna opción.`,
      `Se entiende${conNombre}. Avisame si te sirve que alguien del equipo revise alguna alternativa con vos.`
    ],
    breve: [
      `Comprendo${conNombre}. Si desea, le derivo a un responsable para consultar opciones.`,
      `Entiendo${conNombre}. ¿Desea ver los medios de pago disponibles?`
    ]
  }),

  pideDescuento: ({ conNombre, negocio }) => ({
    formal: [
      `Con respecto a descuentos o promociones especiales${conNombre}, prefiero que un encargado de ${negocio} le confirme directamente para darle la información exacta.`,
      `Para consultar descuentos o beneficios vigentes${conNombre}, enseguida le derivamos con un responsable de ${negocio}.`,
      `No estoy autorizado a confirmar descuentos por este medio${conNombre}. Si gusta, en breve una persona del equipo le responde por aquí.`
    ],
    cercano: [
      `Sobre descuentos o promos especiales${conNombre}, mejor te confirma directo el encargado de ${negocio} para darte el dato exacto.`,
      `No puedo confirmar descuentos por acá${conNombre}, pero enseguida alguien de ${negocio} te responde ese punto.`,
      `Dejame que te pase con alguien del equipo${conNombre} para que te confirmen si hay algún beneficio vigente.`
    ],
    breve: [
      `Los descuentos los confirma un encargado de ${negocio}. En breve le responden.`,
      `Le derivo con un responsable para confirmar descuentos.`
    ]
  }),

  soloAveriguo: ({ conNombre, negocio }) => ({
    formal: [
      `No hay ningún problema${conNombre}. Es muy bueno informarse bien primero; cuando guste estamos a su disposición en ${negocio}.`,
      `Por supuesto${conNombre}, tómese su tiempo para evaluarlo. Si le surge alguna duda más adelante, escríbame con confianza.`,
      `Comprendo perfectamente${conNombre}. Quedamos atentos para cuando decida avanzar o necesite más información.`,
      `Sin compromiso alguno${conNombre}. Cuando lo desee, con gusto le volvemos a atender en ${negocio}.`
    ],
    cercano: [
      `Sin problema${conNombre}, tomate tu tiempo para pensarlo. Cuando quieras, escribinos nomás.`,
      `¡Tranqui${conNombre}! Está perfecto averiguar primero. Si después te surge otra duda, avisame.`,
      `Dale${conNombre}, sin compromiso. Acá quedamos a las órdenes cuando decidas.`,
      `Perfecto${conNombre}. Que tengas un excelente día y escribinos cuando necesites.`
    ],
    breve: [
      `Sin problema${conNombre}. A las órdenes cuando decida.`,
      `Perfecto${conNombre}, quedamos atentos.`
    ]
  }),

  despuesPaso: ({ conNombre, negocio }) => ({
    formal: [
      `Perfecto${conNombre}, le esperamos cuando le quede más cómodo. Si necesita la ubicación o el horario antes de venir, me avisa nomás.`,
      `Excelente${conNombre}, será un gusto recibirle en ${negocio}. Que tenga una buena jornada.`,
      `Muy bien${conNombre}. Cuando decida acercarse, aquí estaremos para atenderle.`,
      `Genial${conNombre}. Si antes de pasar necesita confirmar algún dato, no dude en escribir.`
    ],
    cercano: [
      `¡Genial${conNombre}! Te esperamos cuando te quede bien. Si necesitás la ubicación para llegar, avisame.`,
      `Dale${conNombre}, te esperamos en ${negocio}. Cualquier cosa escribime antes de salir.`,
      `¡Buenísimo${conNombre}! Será un gusto recibirte.`,
      `Perfecto${conNombre}, cuando quieras pasar acá te esperamos.`
    ],
    breve: [
      `Perfecto${conNombre}, le esperamos.`,
      `Excelente${conNombre}, a las órdenes.`
    ]
  }),

  enCamino: ({ conNombre, negocio }) => ({
    formal: [
      `Muy bien${conNombre}, le esperamos en ${negocio}. Si necesita la ubicación exacta, dígame y se la envío enseguida.`,
      `Perfecto${conNombre}, venga con cuidado. Aquí estamos para recibirle.`,
      `Entendido${conNombre}, quedamos atentos a su llegada.`
    ],
    cercano: [
      `¡Genial${conNombre}! Vení tranqui nomás, te esperamos en ${negocio}.`,
      `Dale${conNombre}, si te perdés o necesitás el mapa avisame.`,
      `¡Buenísimo${conNombre}! Acá te esperamos.`
    ],
    breve: [
      `Perfecto${conNombre}, le esperamos.`,
      `Entendido${conNombre}.`
    ]
  }),

  confirmacionComprobante: ({ conNombre, negocio }) => ({
    formal: [
      `Muchas gracias por avisarnos${conNombre}. Por favor comparta la foto o captura del comprobante (si aún no la envió) para que el equipo de ${negocio} lo verifique a la brevedad.`,
      `Perfecto${conNombre}, gracias por su pago. En cuanto recibamos el comprobante, un responsable lo confirmará por este mismo chat.`,
      `Excelente${conNombre}. En breve el equipo de administración verifica el pago y le confirma.`
    ],
    cercano: [
      `¡Gracias por avisar${conNombre}! Si todavía no mandaste la captura del comprobante, pasala por acá así la verificamos enseguida.`,
      `Buenísimo${conNombre}, gracias por el pago. Enseguida alguien de ${negocio} lo verifica y te confirma por acá.`,
      `¡Genial${conNombre}! Mandanos el comprobante si aún no lo enviaste y te confirmamos al toque.`
    ],
    breve: [
      `Gracias${conNombre}. Envíe el comprobante y en breve le confirmamos.`,
      `Recibido${conNombre}, un responsable verificará su pago.`
    ]
  }),

  pideFactura: ({ conNombre, negocio }) => ({
    formal: [
      `Para gestionar factura o detalles de facturación${conNombre}, por favor indíquenos su nombre/razón social y RUC. Un responsable de ${negocio} se lo confirmará en breve.`,
      `Con gusto le derivamos su consulta de facturación al área administrativa de ${negocio}${conNombre}. Si tiene sus datos de RUC, puede adelantarlos por aquí.`
    ],
    cercano: [
      `Para el tema de factura${conNombre}, pasanos tu nombre o razón social y RUC así el equipo de ${negocio} te lo confirma enseguida.`,
      `Enseguida alguien de administración te confirma lo de la factura${conNombre}. Si querés ya podés ir pasando tus datos de RUC.`
    ],
    breve: [
      `Envíe razón social y RUC y le confirmamos facturación.`
    ]
  }),

  confianzaYSeguridad: ({ conNombre, negocio }) => ({
    formal: [
      `Comprendo su precaución${conNombre}. En ${negocio} nunca solicitamos contraseñas ni PIN por WhatsApp. Puede visitarnos personalmente o escribirnos ante cualquier duda.`,
      `Hace bien en verificar${conNombre}. Todos nuestros datos oficiales y ubicación están confirmados, y si prefiere puede coordinar una visita presencial en ${negocio}.`
    ],
    cercano: [
      `Hacés re bien en fijarte${conNombre}. En ${negocio} nunca pedimos contraseñas ni PIN por WhatsApp. Y si preferís, podés pasar directo por el local.`,
      `Se entiende totalmente${conNombre}. Cuando quieras podés acercarte en persona o pedir que te atienda un encargado.`
    ],
    breve: [
      `Nunca pedimos contraseñas ni PIN. Puede visitarnos en persona cuando guste.`
    ]
  }),

  noPuedeIr: ({ conNombre, negocio }) => ({
    formal: [
      `Comprendo${conNombre}. Podemos adelantarle toda la información por este chat para ahorrarle el viaje, o derivarle a una persona de ${negocio} si desea coordinar a distancia.`,
      `No se preocupe${conNombre}. Dígame qué necesita resolver y vemos cómo ayudarle por este mismo medio.`
    ],
    cercano: [
      `Tranqui${conNombre}, podemos ir adelantando casi todo por acá para que no tengas que venir al vicio. Contame qué necesitás.`,
      `No hay drama${conNombre}, decime qué te hace falta saber y lo vemos por este chat.`
    ],
    breve: [
      `Sin problema${conNombre}, podemos ayudarle por este chat.`
    ]
  }),

  elogio: ({ conNombre, negocio }) => ({
    formal: [
      `Muchas gracias por sus palabras${conNombre}. Es un gusto atenderle en ${negocio}.`,
      `Le agradezco mucho${conNombre}, nos alegra poder ayudarle. Quedamos a su disposición.`,
      `Qué amable${conNombre}, muchas gracias. Estamos siempre para servirle.`
    ],
    cercano: [
      `¡Qué buena onda${conNombre}, muchas gracias! Un gusto ayudarte.`,
      `¡Gracias a vos${conNombre}! Me alegro que te haya servido.`,
      `¡Qué amable${conNombre}! Acá estamos siempre para dar una mano.`
    ],
    breve: [
      `Muchas gracias${conNombre}. A las órdenes.`
    ]
  }),

  correccionFrustracion: ({ conNombre, negocio }) => ({
    formal: [
      `Disculpe la confusión${conNombre}. Tiene razón, no respondí bien a lo que me consultó. Dígame brevemente qué dato necesita o, si prefiere, enseguida le atiende una persona de ${negocio}.`,
      `Le pido disculpas${conNombre}, me equivoqué con la respuesta anterior. ¿Me indica qué consulta puntual tiene, o le paso con alguien del equipo?`,
      `Tiene toda la razón en señalarlo${conNombre}, disculpe. Prefiero pasar su consulta directamente a una persona de ${negocio} para responderle con exactitud, o si desea escríbame en corto qué necesita.`
    ],
    cercano: [
      `Disculpá la confusión${conNombre}, tenés razón. Decime cortito qué dato necesitás o, si preferís, te paso directo con alguien de ${negocio}.`,
      `Perdón por esa respuesta${conNombre}, me equivoqué. Contame bien qué estabas buscando o te derivo con una persona del equipo.`,
      `Tenés razón${conNombre}, disculpá. Mejor decime qué necesitás puntual o te atiende alguien del equipo enseguida.`
    ],
    breve: [
      `Disculpe la confusión. Indíqueme qué necesita o le derivo a una persona.`
    ]
  }),

  quejaFuerte: ({ conNombre, negocio }) => ({
    formal: [
      `Lamento mucho su molestia${conNombre}. Ya mismo dejo derivada su conversación para que un responsable de ${negocio} le atienda personalmente a la brevedad.`,
      `Le pido disculpas por el inconveniente${conNombre}. Voy a avisar a un encargado de ${negocio} para que se comunique con usted directamente por este chat.`
    ],
    cercano: [
      `Lamento mucho la molestia${conNombre}. Ya mismo te derivo para que un responsable de ${negocio} te atienda personalmente.`,
      `Perdón por el mal momento${conNombre}. Enseguida alguien encargado de ${negocio} toma tu chat.`
    ],
    breve: [
      `Lamento la molestia. Un responsable de ${negocio} le atenderá a la brevedad.`
    ]
  }),

  seguimientoGenerico: ({ escuela }) => ({
    formal: escuela
      ? [
          `Perfecto. Quedo a su disposición; si desea consultar por algún grado, edad, arancel u horario en particular, indíqueme con confianza.`,
          `Muy bien. ¿Hay algún otro dato que necesite, como horarios, matrícula o dirección?`,
          `Excelente. Cuando quiera consultar un grado o turno específico, dígame nomás.`,
          `Entendido. Si desea coordinar una visita o consultar otro detalle, aquí estoy para ayudarle.`
        ]
      : [
          `Perfecto. Quedo a su disposición para cualquier otra consulta.`,
          `Muy bien. ¿Desea consultar algún otro dato?`,
          `Excelente. Si necesita horarios, precios o ubicación, me avisa nomás.`,
          `Entendido. Aquí estoy si surge alguna otra pregunta.`
        ],
    cercano: escuela
      ? [
          `¡Genial! Si querés saber sobre algún grado, edad, cuota u horario, avisame nomás.`,
          `Dale, perfecto. ¿Te paso algún otro dato, como horarios, ubicación o medios de pago?`,
          `¡Buenísimo! Cualquier otra duda, decime nomás.`,
          `Listo, acá estoy por si necesitás averiguar algo más.`
        ]
      : [
          `¡Genial! Cualquier otra duda, decime nomás.`,
          `Dale, perfecto. ¿Te ayudo con algo más?`,
          `¡Buenísimo! Avisame si necesitás precios, horarios o ubicación.`,
          `Listo, acá estoy si surge otra consulta.`
        ],
    breve: [
      `Perfecto. ¿Alguna otra consulta?`,
      `Entendido. A las órdenes.`
    ]
  }),

  emojiSolo: ({ conNombre }) => ({
    formal: [
      `Quedo a su disposición${conNombre}. ¿Necesita alguna otra información?`,
      `A las órdenes${conNombre}.`,
      `Con gusto${conNombre}. Si tiene alguna consulta, dígame nomás.`,
      `Aquí estamos para ayudarle${conNombre}.`
    ],
    cercano: [
      `¡A las órdenes${conNombre}! Decime si necesitás otro dato.`,
      `Gracias por escribir${conNombre}. ¿En qué más te ayudo?`,
      `¡De diez${conNombre}! Cualquier cosa avisame.`,
      `Acá estamos${conNombre}.`
    ],
    breve: [
      `A las órdenes${conNombre}.`
    ]
  }),

  quienHabla: ({ negocio }) => ({
    formal: [
      `Le atiende el asistente de ${negocio}. Si prefiere atención personalizada, con gusto le derivamos a una persona.`,
      `Soy el asistente virtual de ${negocio}, listo para ayudarle con información rápida. Si necesita hablar con un encargado, solo dígamelo.`,
      `Está escribiendo al canal oficial de ${negocio}, atendido inicialmente por nuestro asistente. Si prefiere una persona, enseguida le paso.`
    ],
    cercano: [
      `Te atiende el asistente de ${negocio}. Si preferís hablar con una persona, decime nomás y te paso.`,
      `Soy el asistente automático de ${negocio} para responderte rápido. Igual, si necesitás una persona real, avisame.`,
      `¡Hola! Estás hablando con el asistente de ${negocio}. Cualquier tema puntual lo pasamos directo al equipo.`
    ],
    breve: [
      `Asistente de ${negocio}. Si prefiere una persona, indíquelo.`
    ]
  }),

  pedirHumano: ({ negocio, tel }) => ({
    formal: [
      `Por supuesto. En breve un representante de ${negocio} le responderá por este mismo chat.${tel}`,
      `Con gusto. Ya dejo avisado al equipo de ${negocio} para que le atienda personalmente por aquí.${tel}`,
      `Entendido. En un momento una persona de ${negocio} tomará su conversación.${tel}`
    ],
    cercano: [
      `Claro, enseguida una persona de ${negocio} te responde por acá.${tel}`,
      `Dale, ya le aviso al equipo de ${negocio} para que te atiendan personalmente.${tel}`,
      `Por supuesto, en un ratito alguien del equipo toma tu chat.${tel}`
    ],
    breve: [
      `En breve le responde una persona de ${negocio}.${tel}`
    ]
  }),

  // --- Intros variados para evitar respuestas clonadas ---
  ubicacionIntro: () => ({
    formal: [`Nos encontramos en`, `Nuestra dirección es`, `Estamos ubicados en`],
    cercano: [`Estamos en`, `Nos encontrás en`, `Quedamos en`],
    breve: [`Dirección:`]
  }),

  pagosIntro: () => ({
    formal: [
      `Estos son nuestros medios de pago:`,
      `Puede abonar mediante las siguientes opciones:`,
      `Con gusto, estos son los medios de pago disponibles:`
    ],
    cercano: [
      `Podés abonar por estos medios:`,
      `Estos son nuestros medios de pago:`,
      `Te paso cómo podés pagar:`
    ],
    breve: [`Medios de pago:`]
  }),

  horariosIntro: () => ({
    formal: [
      `Nuestro horario de atención es:`,
      `Atendemos en los siguientes horarios:`,
      `Con gusto, estos son nuestros horarios:`
    ],
    cercano: [
      `Atendemos en estos horarios:`,
      `Estos son nuestros horarios:`,
      `Te paso nuestros horarios:`
    ],
    breve: [`Horarios:`]
  }),

  requisitosIntro: () => ({
    formal: [
      `Estos son los requisitos:`,
      `Para avanzar se requiere:`,
      `Con gusto, le comparto los requisitos:`
    ],
    cercano: [
      `Estos son los requisitos para avanzar:`,
      `Esto es lo que necesitás:`,
      `Te paso los requisitos:`
    ],
    breve: [`Requisitos:`]
  }),

  preciosIntroEscuela: () => ({
    formal: [
      `Con mucho gusto, le comparto los aranceles:`,
      `Estos son nuestros aranceles vigentes:`,
      `Le comparto la información de matrícula y cuotas:`
    ],
    cercano: [
      `Te comparto la matrícula y las cuotas:`,
      `Te paso los aranceles:`,
      `Acá tenés los valores de matrícula y cuotas:`
    ],
    breve: [`Aranceles:`]
  }),

  preciosIntroGeneral: () => ({
    formal: [
      `Con mucho gusto, estos son nuestros precios y opciones:`,
      `Le comparto nuestra lista disponible:`,
      `Estas son nuestras opciones actuales:`
    ],
    cercano: [
      `Te paso nuestras opciones y precios:`,
      `Acá tenés lo que ofrecemos y sus precios:`,
      `Te comparto nuestra lista:`
    ],
    breve: [`Precios:`]
  }),

  // --- Mensajes multimedia (audio, imagen, comprobante, documento, ubicación, sticker) ---
  audioRecibido: ({ negocio }) => ({
    formal: [
      `Recibí su audio, pero por este medio automático aún no puedo reproducirlo. ¿Podría escribirme su consulta brevemente, o prefiere esperar a que una persona de ${negocio} lo escuche?`,
      `Gracias por su mensaje de voz. Como soy el asistente automático, no puedo escuchar audios todavía; si me escribe su consulta le respondo enseguida, o en breve alguien del equipo lo escucha.`
    ],
    cercano: [
      `Recibí tu audio, pero todavía no puedo escuchar notas de voz. Si me escribís cortito tu consulta te respondo al toque, o enseguida alguien de ${negocio} lo escucha.`,
      `Perdón, no puedo reproducir audios por ahora. Escribime en texto tu consulta así te ayudo rápido, si no en un rato alguien del equipo lo escucha.`
    ],
    breve: [
      `No puedo escuchar audios aún. Escriba su consulta o aguarde a un asesor.`
    ]
  }),

  imagenRecibida: ({ negocio }) => ({
    formal: [
      `Recibimos su imagen. Si se trata de un comprobante de pago, en breve el equipo de ${negocio} lo verificará y le confirmará por este chat. Si es una consulta, por favor escríbamela brevemente.`,
      `Gracias por enviar la imagen. Si es un comprobante o foto de un producto/documento, un responsable de ${negocio} la revisará enseguida. Mientras tanto, dígame en texto en qué puedo ayudarle.`
    ],
    cercano: [
      `¡Recibida la imagen! Si es un comprobante de pago, enseguida alguien de ${negocio} lo verifica y te confirma. Si es otra consulta, decime cortito por texto así te ayudo.`,
      `Gracias por la foto. Si es un comprobante ya queda para verificación del equipo; si querés preguntar algo sobre la imagen, escribime porfa.`
    ],
    breve: [
      `Imagen recibida. Si es un comprobante, en breve se confirma.`
    ]
  }),

  documentoRecibido: ({ negocio }) => ({
    formal: [
      `Recibimos su documento. En breve una persona de ${negocio} lo revisará y le responderá por este mismo chat.`,
      `Gracias por enviar el archivo. Queda registrado para que el equipo de ${negocio} lo verifique.`
    ],
    cercano: [
      `¡Recibimos tu archivo! Enseguida alguien de ${negocio} lo revisa y te confirma por acá.`,
      `Gracias por mandar el documento, ya queda para revisión del equipo.`
    ],
    breve: [
      `Documento recibido. En breve lo revisamos.`
    ]
  }),

  ubicacionRecibida: ({ negocio }) => ({
    formal: [
      `Recibimos su ubicación, muchas gracias. ¿Nos indica su nombre o detalle del pedido/visita para completar la gestión en ${negocio}?`,
      `Perfecto, ya contamos con su ubicación en el mapa. En breve el equipo de ${negocio} confirma los detalles.`
    ],
    cercano: [
      `¡Genial, ya recibimos tu ubicación! Si falta algún detalle (referencia, pedido o nombre), decime nomás.`,
      `Perfecto, ubicación recibida. Enseguida alguien de ${negocio} te confirma.`
    ],
    breve: [
      `Ubicación recibida, gracias.`
    ]
  }),

  stickerRecibido: () => ({
    formal: [`A su disposición. ¿En qué puedo ayudarle?`],
    cercano: [`¡A las órdenes! ¿En qué te ayudo?`, `¡Buen sticker! Decime si necesitás algo.`],
    breve: [`¿En qué puedo ayudarle?`]
  }),

  fallback: ({ negocio, sugerencia }) => ({
    formal: [
      `Disculpe, no logré entender bien su consulta. ¿Me podría indicar un poco más para ayudarle mejor, o prefiere que le atienda una persona de ${negocio}?`,
      `No estoy seguro de haber captado su consulta.${sugerencia ? ` Puedo ayudarle con ${sugerencia};` : ''} si es un tema puntual, en breve una persona de ${negocio} le responde por aquí.`,
      `Para darle una respuesta precisa, prefiero consultarlo con el equipo de ${negocio}. Mientras tanto, dígame si necesita algún dato sobre ${sugerencia || 'precios u horarios'}.`
    ],
    cercano: [
      `Disculpá, no me quedó del todo claro. ¿Me contás un poco más qué necesitás, o preferís que te pase con alguien de ${negocio}?`,
      `Mmm, esa parte no la terminé de captar.${sugerencia ? ` Te puedo ayudar con ${sugerencia};` : ''} si es algo puntual, enseguida alguien de ${negocio} te responde.`,
      `Con gusto te ayudo. ¿Buscás info sobre ${sugerencia || 'precios u horarios'}, o te paso directo con una persona del equipo?`
    ],
    breve: [
      `No entendí bien esa consulta. ¿Me detalla un poco más o le derivo a una persona?`
    ]
  })
};

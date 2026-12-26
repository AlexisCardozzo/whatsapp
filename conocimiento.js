// ============================================================
// ÚNICA FUENTE CENTRAL DE CONOCIMIENTO — NSL SCHOOL
// ============================================================
// Al actualizar un precio, fecha, horario, alias o enlace aquí,
// respuestas.js e index.js (incluido el prompt de Ollama) se
// actualizan automáticamente de forma coherente.

export const CONOCIMIENTO_NSL = {
  nombre: 'NSL School',
  institucionOficial: 'Institución Educativa N.º 5605 Privada Nuestra Señora de Lourdes',
  ciudad: 'Capiatá, Paraguay',
  mapsUrl: 'https://maps.app.goo.gl/ohVjFMLNMdDZ6ByRA',

  fechas: {
    inicioInscripciones: '1 de enero',
    inicioClases: '2 de marzo'
  },

  precios: {
    matricula: '100.000 Gs',
    inicialMensual: '250.000 Gs',
    inicialDiarioRef: '12.500 Gs',
    eebTradicional: '150.000 Gs',
    eebNuevoSistema: '200.000 Gs',
    diferenciaSistemas: '50.000 Gs'
  },

  horarios: {
    dias: 'lunes a viernes',
    inicial: '13:00 a 16:30 hs',
    eeb1: '13:00 a 17:00 hs',
    eeb2: '07:00 a 11:00 hs'
  },

  pagos: {
    titular: 'María Lourdes González Cañete',
    tuFinanciera: {
      banco: 'Tu Financiera Mango',
      tipoAlias: 'Cel',
      alias: '0994841328'
    },
    bancoFamiliar: {
      banco: 'Banco Familiar',
      tipoAlias: 'CI',
      alias: '1696955'
    }
  }
};

export function construirResumenOficialParaIA() {
  const c = CONOCIMIENTO_NSL;
  return [
    `- Institución: ${c.nombre} (${c.institucionOficial}), ${c.ciudad}.`,
    `- Ubicación Google Maps: ${c.mapsUrl}`,
    `- Fechas: Inscripciones desde el ${c.fechas.inicioInscripciones} | Inicio de clases el ${c.fechas.inicioClases} (sin inventar año).`,
    `- Matrícula (todos los niveles): ${c.precios.matricula}.`,
    `- Nivel Inicial (Prejardín, Jardín y Preescolar): ${c.precios.inicialMensual}/mes (referencia promocional ${c.precios.inicialDiarioRef}/día, no adicional). Horario: ${c.horarios.dias}, ${c.horarios.inicial}.`,
    `- EEB (1° a 6° grado, según disponibilidad): Tradicional ${c.precios.eebTradicional}/mes | Nuevo Sistema (Inglés + Nuevas Tecnologías) ${c.precios.eebNuevoSistema}/mes. Horarios: 1°-2° ${c.horarios.eeb1} | 3°-6° ${c.horarios.eeb2}.`,
    `- Alias (Titular: ${c.pagos.titular}): ${c.pagos.tuFinanciera.banco} (${c.pagos.tuFinanciera.tipoAlias}) ${c.pagos.tuFinanciera.alias} | ${c.pagos.bancoFamiliar.banco} (${c.pagos.bancoFamiliar.tipoAlias}) ${c.pagos.bancoFamiliar.alias}.`
  ].join('\n');
}

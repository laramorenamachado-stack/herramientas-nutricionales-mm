import { PAUTAS_GENERALES_V6 } from '../data/v6/procedimientosV6';

/*
 * UX02. Pautas de higiene y seguridad organizadas en cinco bloques breves.
 * Las frases salen de PAUTAS_GENERALES_V6 y del aviso Sin TACC aprobado, salvo la verificación de sello y registro, que se informa en el selector de enfoques. No se cambian temperaturas, tiempos ni instrucciones.
 * Algunas frases solo se muestran cuando la preparación las necesita (carnes crudas, legumbres, cocción, Sin TACC).
 */

export type IconoPauta = 'manos' | 'lavado' | 'cruzada' | 'coccion' | 'conservacion';

export interface BloquePauta {
  id: string;
  titulo: string;
  icono: IconoPauta;
  lineas: string[];
}

export interface EntradaPautas {
  alimentos: string[];
  // La preparación incluye frutas o verduras (categoría comercial Frutas y verduras).
  hayFrutasOVerduras: boolean;
  // Texto de los pasos de la preparación, para saber si hay cocción.
  textoPasos: string;
  // La persona eligió Sin TACC y la preparación se adapta (variante efectiva o base condicional).
  sinTACCAplica: boolean;
  // Se muestran las cantidades en el detalle. Solo entonces tiene sentido hablar de pesado.
  cantidadesVisibles: boolean;
}

const CARNES_CRUDAS = ['Pollo', 'Carne vacuna (bife)', 'Carne picada', 'Merluza'];
const LEGUMBRES_SECAS = ['Lentejas', 'Garbanzos', 'Porotos colorados', 'Soja texturizada'];
const RX_COCCION =
  /cocin|herv|hornea|salte|fre[ií]|gratin|calent|plancha|asá|tostá|dorá/i;

export const FRASES_PAUTAS = {
  manos: 'Lavá las manos, las superficies y los utensilios.',
  frutasVerduras: 'Lavá frutas y verduras con agua potable.',
  carnesCrudas: 'No laves carnes crudas.',
  separar: 'Separá crudos de alimentos listos para consumir.',
  termometro: 'Usá termómetro limpio para comprobar temperaturas internas.',
  refrigerar:
    'Refrigerá perecederos y sobras dentro de 2 horas (1 hora si el ambiente supera 32 °C).',
  recalentar: 'Recalentá sobras a 74 °C.',
  legumbresSecas: 'Para legumbres secas seguí el envase.',
  porotos:
    'Para porotos colorados secos, remojá, descartá el agua y herví vigorosamente en agua nueva al menos 30 minutos antes de terminar la cocción. No uses solo cocción lenta.',
  pesado: 'Pesá los alimentos con el estado indicado en la tabla de ingredientes.',
  agua: 'El agua potable de lavado, remojo y cocción es auxiliar, no una nueva cantidad nutricional. El agua cuantificada de las masas sí se respeta.',
  sinTaccUtensilios:
    'Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten.',
  sinTaccCompartidos: 'Evitá ingredientes compartidos contaminados.',
} as const;

// Frases de la constante aprobada que no son un bloque de seguridad sino una aclaración sobre cantidades.
export const FRASES_ACLARACION = [FRASES_PAUTAS.pesado, FRASES_PAUTAS.agua] as const;

export function construirPautas(entrada: EntradaPautas): {
  bloques: BloquePauta[];
  aclaraciones: string[];
} {
  const { alimentos, hayFrutasOVerduras, textoPasos, sinTACCAplica, cantidadesVisibles } =
    entrada;
  const hayCarneCruda = alimentos.some((a) => CARNES_CRUDAS.includes(a));
  const hayLegumbre = alimentos.some((a) => LEGUMBRES_SECAS.includes(a));
  const hayPorotos = alimentos.includes('Porotos colorados');
  const hayCoccion = RX_COCCION.test(textoPasos) || hayCarneCruda || hayLegumbre;

  const bloques: BloquePauta[] = [];

  bloques.push({
    id: 'higiene-personal',
    titulo: 'Higiene personal y de utensilios',
    icono: 'manos',
    lineas: [FRASES_PAUTAS.manos],
  });

  const lavado: string[] = [];
  if (hayFrutasOVerduras) lavado.push(FRASES_PAUTAS.frutasVerduras);
  if (hayCarneCruda) lavado.push(FRASES_PAUTAS.carnesCrudas);
  if (lavado.length > 0) {
    bloques.push({
      id: 'lavado',
      titulo: 'Lavado de alimentos',
      icono: 'lavado',
      lineas: lavado,
    });
  }

  const cruzada: string[] = [FRASES_PAUTAS.separar];
  if (sinTACCAplica) {
    // El aviso general sobre sello oficial y registro vigente no se repite en cada preparación.
    // Vive en el selector de enfoques y el detalle lleva hasta él. Acá quedan las pautas específicas.
    cruzada.push(FRASES_PAUTAS.sinTaccUtensilios, FRASES_PAUTAS.sinTaccCompartidos);
  }
  bloques.push({
    id: 'contaminacion-cruzada',
    titulo: 'Prevención de la contaminación cruzada',
    icono: 'cruzada',
    lineas: cruzada,
  });

  if (hayCoccion) {
    const coccion: string[] = [FRASES_PAUTAS.termometro];
    if (hayLegumbre) coccion.push(FRASES_PAUTAS.legumbresSecas);
    if (hayPorotos) coccion.push(FRASES_PAUTAS.porotos);
    bloques.push({
      id: 'coccion-segura',
      titulo: 'Cocción segura',
      icono: 'coccion',
      lineas: coccion,
    });
  }

  bloques.push({
    id: 'conservacion',
    titulo: 'Conservación y recalentamiento',
    icono: 'conservacion',
    lineas: [FRASES_PAUTAS.refrigerar, FRASES_PAUTAS.recalentar],
  });

  return {
    bloques,
    aclaraciones: cantidadesVisibles ? [...FRASES_ACLARACION] : [],
  };
}

// Se exporta para las pruebas: la constante aprobada de la que salen las frases.
export const PAUTAS_APROBADAS = PAUTAS_GENERALES_V6;

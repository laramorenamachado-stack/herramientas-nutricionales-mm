import { NOMBRE_NUTRIENTE, type ResultadoNutricion } from './nutricion';

/*
 * UX-11. Formato visual de la información nutricional.
 * El redondeo es exclusivamente de presentación: los valores del motor no se modifican y la clasificación Proteico
 * (mínimo de 25 g por porción individual) sigue calculándose con los valores internos sin redondear.
 * - Energía en kcal, sin decimales.
 * - Proteínas, hidratos de carbono, grasas y fibra con un decimal.
 * - Coma como separador decimal.
 */
export function formatearEnergia(valor: number): string {
  return String(Math.round(valor));
}

export function formatearMacro(valor: number): string {
  return (Math.round((valor + Number.EPSILON) * 10) / 10).toFixed(1).replace('.', ',');
}

// Una única aclaración discreta para toda la sección.
export const ACLARACION_NUTRICION =
  'Valores estimados a partir de tablas de composición y rótulos nutricionales';

// Aviso específico cuando hay datos incompletos. Sin datos incompletos no hay aviso.
export function avisoDatosIncompletos(resultado: ResultadoNutricion): string | null {
  if (resultado.incompletos.length === 0) return null;
  const total = Object.keys(NOMBRE_NUTRIENTE).length;
  const detalle = resultado.incompletos.map((nombre) => {
    const faltan = resultado.faltantes?.[nombre];
    if (!faltan || faltan.length === 0) return nombre;
    if (faltan.length === total) return `${nombre} (sin datos)`;
    return `${nombre} (falta ${faltan.map((n) => NOMBRE_NUTRIENTE[n]).join(', ')})`;
  });
  return `Datos incompletos o ausentes de: ${detalle.join(', ')}.`;
}

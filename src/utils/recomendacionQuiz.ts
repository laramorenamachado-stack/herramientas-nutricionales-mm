import type { PackConfig } from '../config';

export type PackId = PackConfig['id'];

export interface RespuestaQuiz {
  label: string;
  packId: PackId | null;
  /** Peso de la respuesta. Por defecto 1. */
  peso?: number;
}

export interface ResultadoQuiz {
  packId: PackId;
  /** Verdadero si dos o más packs quedaron con el mismo puntaje máximo. */
  empate: boolean;
  /** Respuestas que apuntan al pack recomendado, para explicar la sugerencia. */
  coincidencias: string[];
  puntos: Record<PackId, number>;
}

const ORDEN: PackId[] = ['basico', 'educativo', 'integral'];

/**
 * Recomienda un pack a partir de las respuestas del cuestionario.
 * Cada respuesta suma su peso al pack al que apunta. Las respuestas sin pack no suman.
 * La etapa profesional pesa menos que cualquier respuesta sobre recursos, así que sola no define el resultado.
 * En caso de empate se elige el pack más completo entre los empatados: los packs son acumulativos,
 * por lo que ese pack cubre las necesidades de los otros.
 */
export function recomendarPackQuiz(respuestas: RespuestaQuiz[]): ResultadoQuiz {
  const puntos: Record<PackId, number> = { basico: 0, educativo: 0, integral: 0 };
  respuestas.forEach((r) => {
    if (r.packId) puntos[r.packId] += r.peso ?? 1;
  });
  const maximo = Math.max(...ORDEN.map((id) => puntos[id]));
  const empatados = ORDEN.filter((id) => puntos[id] === maximo);
  const packId = empatados[empatados.length - 1];
  return {
    packId,
    empate: empatados.length > 1,
    coincidencias: respuestas.filter((r) => r.packId === packId).map((r) => r.label),
    puntos,
  };
}

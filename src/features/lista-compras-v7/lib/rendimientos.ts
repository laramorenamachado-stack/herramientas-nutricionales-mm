export interface FactorRendimiento {
  factor: number;
  revisado: boolean;
}

export function convertirPorRendimiento(
  cantidad: number,
  factor: FactorRendimiento | null | undefined
): number | null {
  if (
    !factor ||
    factor.revisado !== true ||
    !Number.isFinite(factor.factor) ||
    factor.factor <= 0 ||
    !Number.isFinite(cantidad) ||
    cantidad < 0
  ) {
    return null;
  }

  return Math.round(cantidad * factor.factor * 1000) / 1000;
}

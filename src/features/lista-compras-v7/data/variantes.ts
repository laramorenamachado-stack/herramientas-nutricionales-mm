import { VARIANTES_SIN_TACC_EFECTIVAS } from '../config/banderasEfectivas';
import type { VariantePreparacion } from '../types';
import { VARIANTES_V6 } from './v6/variantesV6';

// Los alimentos de las variantes (por ejemplo Pan sin TACC) solo existen en el catálogo de revisión.
// Por eso las variantes exigen las dos banderas (ver config/banderasEfectivas.ts). Con USAR_CATALOGO_REVISION apagada rige la sustitución heredada de V5.1.
export const VARIANTES_SIN_TACC_HABILITADAS = VARIANTES_SIN_TACC_EFECTIVAS;

export const VARIANTES: VariantePreparacion[] = VARIANTES_SIN_TACC_HABILITADAS
  ? VARIANTES_V6
  : [];

export function obtenerVariantesActivas(): VariantePreparacion[] {
  return VARIANTES_SIN_TACC_HABILITADAS ? VARIANTES_V6 : [];
}

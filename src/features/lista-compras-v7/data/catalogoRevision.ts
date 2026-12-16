import { USAR_CATALOGO_REVISION } from '../config/flags';
import { PREPARACIONES } from './datosNutricion';
import {
  CATALOGO_REVISION as CATALOGO_REVISION_V6,
  ORIGINALES_CONCILIADOS,
} from './v6/catalogoV6';
import type {
  Composicion,
  EstadoValidacion,
  IngredienteDetalle,
  MarcaReferencia,
  Preparacion,
} from '../types';

export type OrigenCatalogoRevision =
  | { tipo: 'alternativa'; idOriginal: string }
  | { tipo: 'adicional' };

export interface CatalogoRevisionItem extends Preparacion {
  origen: OrigenCatalogoRevision;
  estado: EstadoValidacion;
  ingredientes?: IngredienteDetalle[];
  composicion?: Composicion[];
  marcasReferencia?: MarcaReferencia[];
}

export const CATALOGO_REVISION: CatalogoRevisionItem[] = USAR_CATALOGO_REVISION
  ? CATALOGO_REVISION_V6
  : [];

export function obtenerCatalogoActivo(): Preparacion[] {
  if (!USAR_CATALOGO_REVISION) {
    return PREPARACIONES;
  }
  const originalesConciliados: Preparacion[] = PREPARACIONES.map((prep) => {
    const conciliado = ORIGINALES_CONCILIADOS[prep.codigo];
    if (!conciliado) return prep;
    return {
      ...prep,
      nombre: conciliado.nombre,
      alimentos: [...conciliado.alimentos],
    };
  });
  return [...originalesConciliados, ...CATALOGO_REVISION_V6];
}

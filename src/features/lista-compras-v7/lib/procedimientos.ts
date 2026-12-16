import {
  AVISO_SIN_TACC_V6,
  PAUTAS_GENERALES_V6,
  PROCEDIMIENTOS_V6,
  type ProcedimientoV6,
} from '../data/v6/procedimientosV6';
import type { AptitudSinTACC, PasoReceta } from '../types';

export interface ProcedimientoResuelto {
  codigo: string;
  tipo: 'base' | 'sin_tacc';
  pasos: PasoReceta[];
  // Aviso Sin TACC que corresponde mostrar. Vacío si no aplica.
  avisoSinTACC: string;
  pautasGenerales: string;
}

const claveProcedimiento = (codigo: string, tipo: 'base' | 'sin_tacc') => `${codigo}|${tipo}`;

const INDICE = new Map<string, ProcedimientoV6>(
  PROCEDIMIENTOS_V6.map((p) => [claveProcedimiento(p.codigo, p.tipo), p])
);

export function procedimientosDisponibles(): ProcedimientoV6[] {
  return PROCEDIMIENTOS_V6;
}

/*
 * Resuelve el procedimiento de una preparación por la variante efectiva (la que realmente se usa en la lista de ingredientes), no solo por el enfoque elegido.
 * - Con variante efectiva usa el procedimiento sin_tacc. Si no existe, devuelve null y no se muestra el de la base.
 * - Sin variante usa el procedimiento base.
 * - El aviso Sin TACC se muestra con variante efectiva y también en una preparación base condicional.
 * Las pautas generales de higiene acompañan siempre al procedimiento.
 */
export function resolverProcedimientoV6(
  codigo: string,
  usaVariante: boolean,
  aptitudSinTACC: AptitudSinTACC | null
): ProcedimientoResuelto | null {
  const tipo = usaVariante ? 'sin_tacc' : 'base';
  const entrada = INDICE.get(claveProcedimiento(codigo, tipo));
  if (!entrada) return null;

  const mostrarAviso = usaVariante || aptitudSinTACC === 'condicional';
  return {
    codigo,
    tipo,
    pasos: entrada.pasos.map((p) => ({ titulo: p.titulo, texto: p.texto })),
    avisoSinTACC: mostrarAviso ? entrada.avisoSinTACC || AVISO_SIN_TACC_V6 : '',
    pautasGenerales: PAUTAS_GENERALES_V6,
  };
}

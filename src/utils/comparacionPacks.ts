import { CONFIG, formatArsAmount } from '../config';
import type { PackConfig } from '../config';

/*
 * Comparación económica y recomendación de pack para el selector de recursos individuales.
 * Todo sale de los precios y de los listados de CONFIG. Los packs son acumulativos: el Educativo incluye el Básico
 * y el Integral incluye el Educativo. No se asigna valor económico a Calendu, que no se vende suelto.
 */

export type PackId = PackConfig['id'];

const ORDEN_PACKS: ReadonlyArray<PackId> = ['basico', 'educativo', 'integral'];

/** Ids de los recursos que incluye cada pack, con los de los packs anteriores. */
export function recursosIncluidos(): Record<PackId, string[]> {
  const propios = CONFIG.INDIVIDUAL_RESOURCES_BY_PACK.map((g) => g.resources.map((r) => r.id));
  return {
    basico: [...propios[0]],
    educativo: [...propios[0], ...propios[1]],
    integral: [...propios[0], ...propios[1], ...propios[2]],
  };
}

export const costoIndividual = (cantidad: number): number => cantidad * CONFIG.INDIVIDUAL_RESOURCE_PRICE;

export interface FilaEconomica {
  id: PackId;
  nombre: string;
  recursos: number;
  costoIndividual: number;
  precioPack: number;
  /** Costo individual menos precio del pack, por mes. */
  diferencia: number;
}

/** Costo de adquirir individualmente todos los recursos de cada pack, contra el precio del pack. */
export function comparacionEconomica(): FilaEconomica[] {
  const incluidos = recursosIncluidos();
  return ORDEN_PACKS.map((id) => {
    const pack = CONFIG.PACKS.find((p) => p.id === id)!;
    const recursos = incluidos[id].length;
    const individual = costoIndividual(recursos);
    return { id, nombre: pack.name, recursos, costoIndividual: individual, precioPack: pack.price, diferencia: individual - pack.price };
  });
}

export type Recomendacion =
  | { tipo: 'ninguna' }
  | { tipo: 'individual'; seleccionados: number; costoIndividual: number }
  | {
      tipo: 'pack';
      packId: PackId;
      nombre: string;
      seleccionados: number;
      costoIndividual: number;
      precioPack: number;
      /** Costo individual menos precio del pack. Nunca es negativo en una recomendación. */
      diferencia: number;
      /** Recursos del pack que la persona no eligió. */
      adicionales: number;
      /** Verdadero solo si el pack cuesta menos que adquirir los recursos elegidos por separado. */
      ahorra: boolean;
    };

/**
 * Recomienda el pack de menor precio que incluya todos los recursos elegidos y que cueste lo mismo o menos que
 * adquirirlos por separado. Si ninguno cumple las dos condiciones, queda la opción individual. Sin selección no
 * recomienda nada. Los ids repetidos o desconocidos se ignoran.
 */
export function recomendarPack(idsSeleccionados: ReadonlyArray<string>): Recomendacion {
  const incluidos = recursosIncluidos();
  const conocidos = new Set(incluidos.integral);
  const elegidos = new Set(idsSeleccionados.filter((id) => conocidos.has(id)));
  if (elegidos.size === 0) return { tipo: 'ninguna' };

  const individual = costoIndividual(elegidos.size);
  const candidatos = CONFIG.PACKS.filter((p) => {
    const contenido = new Set(incluidos[p.id]);
    return [...elegidos].every((id) => contenido.has(id)) && p.price <= individual;
  }).sort((a, b) => a.price - b.price);

  const mejor = candidatos[0];
  if (!mejor) return { tipo: 'individual', seleccionados: elegidos.size, costoIndividual: individual };
  return {
    tipo: 'pack',
    packId: mejor.id,
    nombre: mejor.name,
    seleccionados: elegidos.size,
    costoIndividual: individual,
    precioPack: mejor.price,
    diferencia: individual - mejor.price,
    adicionales: incluidos[mejor.id].length - elegidos.size,
    ahorra: individual - mejor.price > 0,
  };
}

const herramientas = (n: number) => (n === 1 ? '1 herramienta más' : `${n} herramientas más`);

/** Texto para la persona. Con igualdad de precio informa los recursos adicionales y no habla de ahorro. */
export function mensajeRecomendacion(r: Recomendacion): string | null {
  if (r.tipo === 'ninguna') return null;
  if (r.tipo === 'individual') {
    return `Por ahora conviene la opción individual: ${formatArsAmount(r.costoIndividual)} por mes por los ${r.seleccionados} recursos que elegiste. Ningún pack incluye todo lo que elegiste por ese precio o menos.`;
  }
  const base = `Con el ${r.nombre} accederías a todos los recursos que elegiste`;
  const sumas = r.adicionales > 0 ? `, sumarías ${herramientas(r.adicionales)}` : '';
  if (r.ahorra) {
    return `${base}${sumas} y pagarías ${formatArsAmount(r.diferencia)} menos por mes.`;
  }
  return r.adicionales > 0
    ? `${base} y sumarías ${herramientas(r.adicionales)} por el mismo precio mensual.`
    : `${base} por el mismo precio mensual.`;
}

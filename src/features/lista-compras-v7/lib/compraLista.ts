import {
  ALIMENTOS_ESTADO_POR_CONFIRMAR,
  FACTORES_COMPRA,
  type EstadoCompra,
} from '../data/v6/rendimientosCompraV6';
import { PESO_UNIDAD } from '../data/v6/composicionV6';
import type { EstadoAlimento, ItemLista, UnidadCantidad } from '../types';

/*
 * Cantidades de compra de un ítem de la lista. Es una vista derivada: no escribe en el ítem ni en sus aportes.
 * Los aportes se guardan en el estado de la receta (por ejemplo, cocido). Aquí se convierten al estado de compra solo para mostrar o copiar.
 * Por eso una migración o una regeneración nunca convierten dos veces.
 */

export interface LineaCompra {
  cantidad: number;
  unidad: UnidadCantidad;
  // Estado en el que se compra (o el estado de origen si no hay conversión).
  estado: EstadoAlimento | EstadoCompra;
  // Hubo conversión, redondeo hacia arriba o estimación. Se muestra con el signo ≈.
  aproximada: boolean;
  // Solo huevo y claras. Unidades aproximadas y gramos de apoyo.
  unidades?: { cantidad: number; gramos: number };
  // Alimento con estado por confirmar (la fila dice no_aplica pero su referencia es cocida).
  estadoPorConfirmar?: boolean;
}

const ESTADO_ORDEN: Record<string, number> = {
  no_aplica: 0,
  crudo: 1,
  seco: 2,
  cocido: 3,
  escurrido: 4,
  listo_para_consumir: 5,
};
const UNIDAD_ORDEN: Record<UnidadCantidad, number> = { g: 0, ml: 1, u: 2 };

// Redondea hacia arriba tolerando el ruido de coma flotante (por ejemplo, 292.00000000000006).
export function techoSeguro(valor: number): number {
  return Math.ceil(Math.round(valor * 1e6) / 1e6);
}

function ordenar(lineas: LineaCompra[]): LineaCompra[] {
  return [...lineas].sort(
    (a, b) =>
      UNIDAD_ORDEN[a.unidad] - UNIDAD_ORDEN[b.unidad] ||
      (ESTADO_ORDEN[a.estado] ?? 9) - (ESTADO_ORDEN[b.estado] ?? 9)
  );
}

function lineasConHuevo(item: ItemLista): LineaCompra[] | null {
  const pesoUnidad = PESO_UNIDAD[item.nombre];
  if (item.nombre !== 'Huevo' && item.nombre !== 'Claras') return null;
  if (!pesoUnidad) return null;
  const lineas = item.cantidades ?? [];
  const gramos = lineas
    .filter((l) => l.unidad === 'g' && l.estado === 'no_aplica')
    .reduce((acc, l) => acc + l.cantidad, 0);
  const resto = lineas.filter((l) => !(l.unidad === 'g' && l.estado === 'no_aplica'));
  const salida: LineaCompra[] = resto.map((l) => ({
    cantidad: l.cantidad,
    unidad: l.unidad,
    estado: l.estado,
    aproximada: false,
  }));
  if (gramos > 0) {
    // Se suma primero y se redondea hacia arriba una sola vez.
    const unidades = techoSeguro(gramos / pesoUnidad);
    salida.push({
      cantidad: unidades,
      unidad: 'u',
      estado: 'no_aplica',
      aproximada: true,
      unidades: { cantidad: unidades, gramos: Math.round(gramos * 1000) / 1000 },
    });
  }
  return ordenar(salida);
}

export function lineasDeCompra(item: ItemLista): LineaCompra[] {
  const lineas = item.cantidades ?? [];
  if (lineas.length === 0) return [];

  const huevo = lineasConHuevo(item);
  if (huevo) return huevo;

  const factor = FACTORES_COMPRA[item.nombre];
  const porConfirmar = ALIMENTOS_ESTADO_POR_CONFIRMAR.includes(item.nombre);

  if (!factor) {
    return ordenar(
      lineas.map((l) => ({
        cantidad: l.cantidad,
        unidad: l.unidad,
        estado: l.estado,
        aproximada: false,
        ...(porConfirmar && l.estado === 'no_aplica' ? { estadoPorConfirmar: true } : {}),
      }))
    );
  }

  // Con factor: las filas en gramos cocidos se convierten. Las que ya vienen en el estado de compra (por ejemplo, quinoa seca) se suman sin dividir.
  // Todo se consolida en el estado de compra y se redondea hacia arriba una sola vez.
  const estadoOrigenCompatible: EstadoAlimento | null =
    factor.estadoCompra === 'seco' ? 'seco' : factor.estadoCompra === 'crudo' ? 'crudo' : null;
  let totalCompra = 0;
  let hayCompra = false;
  let convertida = false;
  const otras: LineaCompra[] = [];

  for (const l of lineas) {
    if (l.unidad === 'g' && l.estado === 'cocido') {
      if (factor.operacion === 'dividir' && factor.factor) {
        totalCompra += l.cantidad / factor.factor;
        convertida = true;
      } else {
        totalCompra += l.cantidad;
      }
      hayCompra = true;
    } else if (l.unidad === 'g' && estadoOrigenCompatible !== null && l.estado === estadoOrigenCompatible) {
      totalCompra += l.cantidad;
      hayCompra = true;
    } else {
      otras.push({ cantidad: l.cantidad, unidad: l.unidad, estado: l.estado, aproximada: false });
    }
  }

  if (hayCompra) {
    otras.push({
      cantidad: techoSeguro(totalCompra),
      unidad: 'g',
      estado: factor.estadoCompra,
      aproximada: convertida,
    });
  }
  return ordenar(otras);
}

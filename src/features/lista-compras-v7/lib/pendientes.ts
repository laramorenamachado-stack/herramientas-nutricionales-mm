import type { ItemLista } from '../types';
import { textoCantidadParaCopiar } from './cantidadesLista';

export interface OpcionesTextoPendientes {
  // Si es true, agrega el total de compra a cada línea que lo tenga. Por defecto no agrega nada.
  incluirCantidades?: boolean;
}

/*
 * UX08. Texto de Copiar pendientes.
 * Copia solo los alimentos sin tachar (estado Comprar), uno por línea y en el orden de la lista.
 * No agrega categorías, comidas ni encabezados. Con cantidades activas agrega el total después de dos puntos.
 */
export function textoPendientes(
  items: ItemLista[],
  { incluirCantidades = false }: OpcionesTextoPendientes = {}
): string {
  const renderizar = (item: ItemLista): string => {
    if (!incluirCantidades) return item.nombre;
    const cantidad = textoCantidadParaCopiar(item);
    return cantidad ? `${item.nombre}: ${cantidad}` : item.nombre;
  };

  return items
    .filter((item) => item.estado === 'comprar')
    .map((item) => `- ${renderizar(item)}`)
    .join('\n');
}

// Factores de rendimiento aprobados para la lista de compras (F1 a F6, más F3 y F4 como identidad).
// Fuente: datos_v6/Factores_rendimiento_V6.csv. Una prueba verifica que esta tabla coincide con el CSV.
// Se aplican solo al mostrar o copiar la lista. Los aportes guardados no cambian.

export type EstadoCompra = 'seco' | 'crudo' | 'escurrido' | 'listo_para_consumir';

export interface FactorCompra {
  alimento: string;
  estadoCompra: EstadoCompra;
  operacion: 'dividir' | 'identidad';
  // Solo para operacion "dividir". Cocido sobre neto de compra.
  factor?: number;
}

export const FACTORES_COMPRA: Record<string, FactorCompra> = {
  'Garbanzos': { alimento: 'Garbanzos', estadoCompra: 'seco', operacion: 'dividir', factor: 2.5 },
  'Porotos colorados': { alimento: 'Porotos colorados', estadoCompra: 'seco', operacion: 'dividir', factor: 2.5 },
  'Arroz': { alimento: 'Arroz', estadoCompra: 'seco', operacion: 'dividir', factor: 3.6 },
  'Arroz integral': { alimento: 'Arroz integral', estadoCompra: 'seco', operacion: 'dividir', factor: 1.7 },
  'Carne vacuna (bife)': { alimento: 'Carne vacuna (bife)', estadoCompra: 'crudo', operacion: 'dividir', factor: 0.65 },
  'Pollo': { alimento: 'Pollo', estadoCompra: 'crudo', operacion: 'dividir', factor: 0.7 },
  'Merluza': { alimento: 'Merluza', estadoCompra: 'crudo', operacion: 'dividir', factor: 0.8 },
  'Quinoa': { alimento: 'Quinoa', estadoCompra: 'seco', operacion: 'dividir', factor: 2.51 },
  'Choclo': { alimento: 'Choclo', estadoCompra: 'escurrido', operacion: 'identidad' },
  'Jamón cocido': { alimento: 'Jamón cocido', estadoCompra: 'listo_para_consumir', operacion: 'identidad' },
};

// Alimentos cuya fila tiene estado no_aplica pese a que su referencia de composición es cocida. No se convierten ni se modifican. Se muestran como estado por confirmar.
export const ALIMENTOS_ESTADO_POR_CONFIRMAR: ReadonlyArray<string> = ['Lentejas'];

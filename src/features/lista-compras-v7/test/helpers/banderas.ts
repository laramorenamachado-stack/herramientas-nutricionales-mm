// Política de activación progresiva de las banderas de funcionalidad.
//
// Cada paso se activa agregando su nombre a ACTIVAS_APROBADAS, en el orden de ORDEN_ACTIVACION.
// En la versión integral están activos los ocho pasos. Las pruebas de estado real (B2, N16 y A1 a A4 de configuracionDespliegue)
// comparan flags.ts contra esta lista. Una bandera encendida fuera de la lista, o fuera de orden,
// hace fallar la suite. Las pruebas de comportamiento no leen flags.ts: fijan su propio escenario.

export const ORDEN_ACTIVACION = [
  'USAR_CATALOGO_REVISION',
  'USAR_VARIANTES_SIN_TACC',
  'MOSTRAR_ETIQUETAS_NUEVAS',
  'MOSTRAR_CANTIDADES_EN_DETALLE',
  'MOSTRAR_NUTRICION_EN_DETALLE',
  'MOSTRAR_MARCAS_REFERENCIA',
  'MOSTRAR_COPIAR_PENDIENTES',
  'MOSTRAR_CANTIDADES_EN_LISTA',
] as const;

// Bandera de V7. No forma parte de la activación de V6. Está encendida en la versión candidata de prueba.
export const BANDERA_V7 = 'USAR_FOTOS_NUEVAS';
export const ACTIVAS_V7: readonly string[] = [BANDERA_V7];

// Banderas aprobadas para estar encendidas en el código. V6 integral: las ocho, en el orden de activación.
// Para revertir una funcionalidad hay que apagarla en flags.ts y quitarla de esta lista (junto con las posteriores).
export const ACTIVAS_APROBADAS: readonly string[] = [...ORDEN_ACTIVACION];

export const BANDERAS_BOOLEANAS: readonly string[] = [...ORDEN_ACTIVACION, BANDERA_V7];

// Estado base: todas las banderas apagadas. Se usa para forzar el estado anterior a V6 con vi.doMock.
export const FLAGS_TODAS_APAGADAS = {
  MOSTRAR_CANTIDADES_EN_DETALLE: false,
  MOSTRAR_CANTIDADES_EN_LISTA: false,
  MOSTRAR_COPIAR_PENDIENTES: false,
  MOSTRAR_MARCAS_REFERENCIA: false,
  MOSTRAR_NUTRICION_EN_DETALLE: false,
  USAR_CATALOGO_REVISION: false,
  MOSTRAR_ETIQUETAS_NUEVAS: false,
  USAR_VARIANTES_SIN_TACC: false,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1 as const,
};

// Escenario explícito: solo las banderas indicadas en true, las demás en false. Sirve para vi.mock y vi.doMock.
export function flagsConActivas(activas: readonly string[]) {
  const desconocidas = activas.filter((n) => !(ORDEN_ACTIVACION as readonly string[]).includes(n));
  if (desconocidas.length > 0) throw new Error(`Bandera desconocida en el escenario: ${desconocidas.join(', ')}`);
  return {
    ...FLAGS_TODAS_APAGADAS,
    MOSTRAR_CANTIDADES_EN_DETALLE: activas.includes('MOSTRAR_CANTIDADES_EN_DETALLE'),
    MOSTRAR_CANTIDADES_EN_LISTA: activas.includes('MOSTRAR_CANTIDADES_EN_LISTA'),
    MOSTRAR_COPIAR_PENDIENTES: activas.includes('MOSTRAR_COPIAR_PENDIENTES'),
    MOSTRAR_MARCAS_REFERENCIA: activas.includes('MOSTRAR_MARCAS_REFERENCIA'),
    MOSTRAR_NUTRICION_EN_DETALLE: activas.includes('MOSTRAR_NUTRICION_EN_DETALLE'),
    USAR_CATALOGO_REVISION: activas.includes('USAR_CATALOGO_REVISION'),
    MOSTRAR_ETIQUETAS_NUEVAS: activas.includes('MOSTRAR_ETIQUETAS_NUEVAS'),
    USAR_VARIANTES_SIN_TACC: activas.includes('USAR_VARIANTES_SIN_TACC'),
  };
}

// Valor esperado de cada bandera booleana según la activación aprobada.
export function valorEsperado(nombre: string): boolean {
  return ACTIVAS_APROBADAS.includes(nombre) || ACTIVAS_V7.includes(nombre);
}

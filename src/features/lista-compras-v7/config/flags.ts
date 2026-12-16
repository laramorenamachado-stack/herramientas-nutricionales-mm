// Banderas de funcionalidades. V6 integral: las ocho banderas de V6 están activadas.
// La arquitectura se conserva para poder apagar una bandera y revertir esa funcionalidad.

// Todas las cantidades y los valores nutricionales son para 1 persona.
export const PORCIONES_POR_PREPARACION = 1 as const;

// V6
export const MOSTRAR_CANTIDADES_EN_DETALLE = true;
export const MOSTRAR_COPIAR_PENDIENTES = true;
export const MOSTRAR_MARCAS_REFERENCIA = true;
export const MOSTRAR_NUTRICION_EN_DETALLE = true;
export const USAR_CATALOGO_REVISION = true;
export const MOSTRAR_ETIQUETAS_NUEVAS = true;
export const USAR_VARIANTES_SIN_TACC = true;

// Cantidades totales de compra en Mi lista. Requiere USAR_CATALOGO_REVISION en true.
// Con el enfoque Sin TACC, las cantidades de las variantes requieren además USAR_VARIANTES_SIN_TACC en true.
export const MOSTRAR_CANTIDADES_EN_LISTA = true;

// V7. Fotos de las 71 preparaciones (61 aprobadas visualmente, 10 pendientes de regenerar). Con false vuelve el comportamiento de V6.
export const USAR_FOTOS_NUEVAS = true;

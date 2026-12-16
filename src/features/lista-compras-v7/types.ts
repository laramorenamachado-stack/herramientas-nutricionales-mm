export type CategoriaAlimento =
  | 'Frutas y verduras'
  | 'Carnes y huevos'
  | 'Lácteos'
  | 'Cereales, papa y legumbres'
  | 'Grasas, frutos secos y semillas'
  | 'Otros';

export type CategoriaAlimentoResuelta = CategoriaAlimento | 'Sin clasificar';

export type EtiquetaAlimento = 'gluten' | 'carne' | 'pescado' | 'gelatina_animal';

export type Enfoque = 'Vegetariano' | 'Sin TACC' | 'Proteico';

export type Comida = 'Desayuno' | 'Almuerzo' | 'Merienda' | 'Cena';

export type MarcaPreparacion = 'proteico' | 'sinTACC';

export type UnidadCantidad = 'g' | 'ml' | 'u';
export type EstadoAlimento = 'crudo' | 'cocido' | 'seco' | 'no_aplica';

export type EstadoGluten =
  | 'natural'
  | 'requiere_verificacion'
  | 'contiene_gluten';

export type AptitudSinTACC = 'apto' | 'condicional' | 'no_apto';

export interface IngredienteDetalle {
  alimento: string; // debe existir en ALIMENTOS
  cantidad: number; // para 1 persona
  unidad: UnidadCantidad;
  estado: EstadoAlimento;
  medidaCasera?: string;
  rendimiento?: number; // solo si existe un dato revisado
  rendimientoRevisado?: boolean;
  referenciaComposicion?: string;
  cantidadAprobada?: boolean;
}

export type EstadoEtiqueta = 'candidata' | 'validada' | 'publicada';

// V6 cierre. Qué respaldo tiene una referencia de composición.
// - verificada: tabla de composición identificable, con documento y página (ARGENFOODS, SARA 2). No equivale a revisión profesional.
// - declaracion_comercial: rótulo o ficha del fabricante, o referencia aportada de un producto. Es una declaración, no una medición.
// - pendiente: sin valores o con valores provisionales que no se consideran respaldados.
// - declarada_por_usuario (V6.1): valores que la persona escribió en Mis productos. La aplicación no los verifica.
// - tabla_contrastada_parcial (V6.1.1): valores de una tabla (SARA 2) transcriptos en el paquete de recuperación y contrastados solo en parte con un original abierto (ARGENFOODS).
// - criterio_proyecto (V6.1.1): valor definido por criterio del proyecto y no tomado de una tabla (agua potable simple).
// V6.1.2. Estado de los datos de hidratos de un registro.
// - completo: totales, disponibles y fibra informados o reconstruidos con una fórmula documentada.
// - solo_totales: la fuente informa solo hidratos totales (por diferencia). Disponibles y fibra quedan pendientes.
// - parcial: falta alguno de los tres valores.
// - rotulo_sin_definir: el hidrato es de un rótulo cuya definición no se verificó. No se asume totales ni disponibles.
// - rotulo_carbohidratos: V6.1.3. El rótulo declara carbohidratos sin fibra (CAA, Capítulo V, Anexo II, Res. GMC 46/03, numerales 2.5 y 3.3.3). Sin la fibra del mismo rótulo no hay hidratos totales y no se supone fibra cero.
// - pendiente: sin dato.
export type EstadoHidratos = 'completo' | 'solo_totales' | 'parcial' | 'rotulo_sin_definir' | 'rotulo_carbohidratos' | 'pendiente';

export type TipoReferenciaComposicion =
  | 'verificada'
  | 'declaracion_comercial'
  | 'pendiente'
  | 'declarada_por_usuario'
  | 'tabla_contrastada_parcial'
  | 'criterio_proyecto';

export interface Composicion {
  // por 100 g o por 100 ml, con fuente
  alimento: string;
  referencia?: string;
  base?: 'por100g' | 'por100ml';
  energia_kcal: number | null;
  proteinas_g: number | null;
  // V6.1.2. hidratos_g es un alias de hidratosTotales_g (hidratos de carbono totales, con fibra). Nunca contiene hidratos de rótulo.
  hidratos_g: number | null;
  grasas_g: number | null;
  fuente: string;
  fuenteCorta?: string;
  aviso?: string;
  estado?: EstadoAlimento;
  tipoReferencia?: TipoReferenciaComposicion;
  // V6.1.2. Campos independientes. Totales = disponibles + fibra. La energía publicada se calcula con los disponibles (SARA 2).
  hidratosTotales_g?: number | null;
  hidratosDisponibles_g?: number | null;
  fibra_g?: number | null;
  // Hidratos de un rótulo con definición sin verificar. Nunca entran a las sumas.
  hidratosRotulo_g?: number | null;
  hidratosEstado?: EstadoHidratos;
  hidratosTrazabilidad?: string;
  revisada: boolean;
}

export interface MarcaReferencia {
  alimento: string;
  marca: string;
  producto?: string;
  tipo: 'sin_tacc' | 'yogur_alto_en_proteinas';
  validada: boolean;
  aprobadaReferencia?: boolean;
  validacionDocumentalSinTACC?: boolean;
  fuente?: string;
  rnpa?: string;
  fechaVerificacion?: string;
}

export type EstadoValidacion = 'pendiente_validacion' | 'validada';

export interface VariantePreparacion {
  codigoBase: string; // por ejemplo D3
  tipo: 'sin_tacc';
  nombre?: string;
  alimentos: string[]; // lista completa de la variante
  ingredientes?: IngredienteDetalle[];
  estado: EstadoValidacion;
  aprobacionCulinaria?: boolean;
}

export interface ResultadoVariante {
  esVariante: boolean;
  codigoBase: string;
  alimentos: string[];
  ingredientes?: IngredienteDetalle[];
}

export type OrigenInsumo =
  | 'animal'
  | 'microbiano'
  | 'vegetal'
  | 'no_lleva'
  | 'desconocido';

export interface Alimento {
  nombre: string;
  categoria: CategoriaAlimentoResuelta;
  etiquetas: EtiquetaAlimento[];
  verificarCategoria?: boolean;
  // Clasificación nutricional aprobada. No cambia la categoría comercial que se usa para ordenar la lista.
  clasificacion?: string;
  completarCuales?: boolean;
  origenCuajo?: OrigenInsumo;
  origenGelificante?: OrigenInsumo;
}

export interface Preparacion {
  codigo: string;
  comida: Comida;
  nombre: string;
  marcas: MarcaPreparacion[];
  alimentos: string[];
}

export interface AlimentoResuelto {
  nombre: string;
  esSustitutoSinTACC: boolean;
  info: Alimento;
  // V6.1. El alimento reemplaza a otro por una sustitución de la persona.
  personalizado?: { original: string; tipo: 'catalogo' | 'mio' };
}

export interface GrupoIngredientesReceta {
  titulo: string;
  items: string[];
}

export interface PasoReceta {
  titulo: string;
  texto: string;
}

export interface RecetaDetalle {
  grupos: GrupoIngredientesReceta[];
  pasos: PasoReceta[];
  ingredientes?: IngredienteDetalle[];
  sinTACC?: {
    grupos: GrupoIngredientesReceta[];
    pasos: PasoReceta[];
    ingredientes?: IngredienteDetalle[];
  };
}

// Una línea de total de compra. Un alimento tiene una línea por cada combinación de unidad y estado.
export interface LineaCantidadLista {
  cantidad: number;
  unidad: UnidadCantidad;
  estado: EstadoAlimento;
}

export type OrigenAporte = 'planificar' | 'cocinar';

// Lo que una preparación aporta a un alimento de la lista, para 1 persona.
// Un aporte se identifica por la preparación (codigo) y por su origen. Guardar o repetir el mismo aporte no suma dos veces.
export interface AporteLista {
  codigo: string;
  origen: OrigenAporte;
  // Cantidades aprobadas, ya sumadas por unidad y estado dentro de la preparación.
  cantidades: LineaCantidadLista[];
  // La preparación usa el alimento sin una cantidad aprobada, o con solo una parte aprobada.
  sinCantidad: boolean;
}

export interface ItemLista {
  nombre: string;
  categoria: CategoriaAlimentoResuelta;
  estado: 'comprar' | 'tengo';
  comidas: Comida[];
  // Campos heredados de V5. Quedan sin uso. Los totales se guardan en cantidades.
  cantidad?: number;
  unidad?: UnidadCantidad;
  estadoAlimento?: EstadoAlimento;
  // V6. Totales para 1 persona por cada preparación elegida. Solo suma cantidades aprobadas.
  // Si el ítem tiene aportes, estos dos campos se derivan de los aportes y nunca se editan por separado.
  cantidades?: LineaCantidadLista[];
  // Cantidad de preparaciones elegidas que usan este alimento sin una cantidad aprobada.
  preparacionesSinCantidad?: number;
  // V6. Aportes por preparación y origen. Son la fuente de los totales.
  aportes?: AporteLista[];
  // V6. Ítem agregado a mano por la persona. Nunca se retira por obsolescencia. Hoy ninguna pantalla lo asigna.
  manual?: boolean;
  // UX07. Solo se asigna desde la vista Lista de compras. Verdadero si la persona marcó el ítem durante la compra
  // (pasó de Comprar a Ya lo tengo mientras compraba). Falta o falso en los ítems que ya tenía antes de comprar.
  // Los ítems de listas anteriores no tienen este campo y se tratan como "ya lo tenía".
  marcadoEnCompra?: boolean;
}

export type VistaApp = 'inicio' | 'planificar' | 'cocinar' | 'lista';

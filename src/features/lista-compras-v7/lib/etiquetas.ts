import {
  esAlimentoConocido,
  obtenerAlimentoInfo,
} from '../data/datosNutricion';
import {
  ESTADO_GLUTEN,
  type RegistroEstadoGluten,
} from '../data/v6/alimentosV6';
import { INGREDIENTES_POR_CODIGO } from '../data/v6/catalogoV6';
import { COMPOSICIONES, DENSIDADES, PESO_UNIDAD } from '../data/v6/composicionV6';
import { MARCAS_V6 } from '../data/v6/marcasV6';
import { VEGANO_VALIDACION } from '../data/v6/veganoV6';
import {
  VARIANTES_SIN_TACC_HABILITADAS,
  obtenerVariantesActivas,
} from '../data/variantes';
import type {
  AptitudSinTACC,
  Enfoque,
  EstadoGluten,
  EtiquetaAlimento,
  IngredienteDetalle,
  MarcaReferencia,
  Preparacion,
} from '../types';
import {
  calcularNutricionAproximada,
  type ResultadoNutricion,
} from './nutricion';
import { resolverVariante } from './variantes';
import {
  estadoGlutenDeProducto,
  etiquetasDeProducto,
  origenAnimalDesconocido,
  type ProductoPersonal,
} from './misProductos';
import {
  aplicarSustituciones,
  composicionesConProductos,
  type ContextoPersonalizacion,
  type SustitucionAplicada,
  type SustitucionInactiva,
} from './personalizacion';

export type ResultadoEtiqueta = 'si' | 'no' | 'indeterminado';

export interface IngredienteVegetarianoInput {
  alimento: string;
  etiquetas?: EtiquetaAlimento[];
  // V6.1. Producto propio con origen animal sin declarar: no se puede afirmar que sea vegetariano.
  desconocido?: boolean;
}

export interface IngredienteSinTACCInput {
  alimento: string;
  estadoGluten?: EstadoGluten;
}

// V6.1.3. Etiqueta informativa Vegano. Solo A2 y C2. No es un filtro ni un enfoque.
export const CODIGOS_VEGANO_INFORMATIVO: readonly string[] = ['A2', 'C2'];

export interface EvaluacionPreparacion {
  vegetariano: ResultadoEtiqueta;
  // V6.1.3. null en las preparaciones sin etiqueta Vegano. En A2 y C2: 'si' solo si todos los ingredientes efectivos están validados como veganos.
  vegano: ResultadoEtiqueta | null;
  proteico: ResultadoEtiqueta;
  aptitudSinTACC: AptitudSinTACC;
  nutricion: ResultadoNutricion;
  ingredientesEfectivos: IngredienteDetalle[];
  alimentosEfectivos: string[];
  usaVariante: boolean;
  // V6.1. Verdadero si la preparación tiene al menos una sustitución activa.
  personalizada: boolean;
  sustitucionesAplicadas: SustitucionAplicada[];
  sustitucionesInactivas: SustitucionInactiva[];
  // V6.1. La aptitud Sin TACC es «apto» y depende de la declaración de la persona sobre algún producto propio.
  aptitudSinTACCPorDeclaracion: boolean;
}

/**
 * V6.1.3. Vegano informativo. Exige que cada ingrediente efectivo (con variante y sustituciones) esté validado como vegano.
 * Un ingrediente de origen animal da «no». Un ingrediente sin validar, desconocido o un producto propio da «indeterminado».
 */
export function clasificarVegano(
  alimentos: string[],
  productosPropios: ReadonlySet<string> = new Set()
): ResultadoEtiqueta {
  if (alimentos.length === 0) return 'indeterminado';
  let sinValidar = false;
  for (const alimento of alimentos) {
    if (productosPropios.has(alimento)) {
      sinValidar = true;
      continue;
    }
    const v = VEGANO_VALIDACION[alimento];
    if (!v) {
      sinValidar = true;
    } else if (v.estado === 'no') {
      return 'no';
    } else if (v.estado === 'verificar') {
      sinValidar = true;
    }
  }
  return sinValidar ? 'indeterminado' : 'si';
}

/**
 * Clasifica según definición ovolactovegetariana de V6.
 * Queso, ricota y yogur se consideran aptos sin verificar cuajo ni gelificante.
 * Excluye alimentos con etiqueta carne, pescado o gelatina_animal.
 */
export function clasificarVegetariano(
  ingredientes: IngredienteVegetarianoInput[]
): ResultadoEtiqueta {
  if (ingredientes.length === 0) {
    return 'indeterminado';
  }

  for (const ing of ingredientes) {
    const etiquetas = ing.etiquetas ?? [];
    if (
      etiquetas.includes('carne') ||
      etiquetas.includes('pescado') ||
      etiquetas.includes('gelatina_animal')
    ) {
      return 'no';
    }
  }

  // Un producto propio sin origen animal declarado no permite afirmar la etiqueta.
  if (ingredientes.some((ing) => ing.desconocido === true)) {
    return 'indeterminado';
  }

  return 'si';
}

/**
 * Clasifica si una preparación alcanza el criterio de "Proteico".
 *
 * IMPORTANTE: El umbral de 25 g es un criterio interno de clasificación de la aplicación.
 * No es una recomendación nutricional universal.
 */
export function clasificarProteico(
  resultadoNutricion: ResultadoNutricion | number | null | undefined,
  umbral = 25
): ResultadoEtiqueta {
  if (typeof resultadoNutricion === 'number') {
    if (!Number.isFinite(resultadoNutricion) || resultadoNutricion < 0) {
      return 'indeterminado';
    }
    return resultadoNutricion >= umbral ? 'si' : 'no';
  }

  if (!resultadoNutricion) {
    return 'indeterminado';
  }

  const proteinas = resultadoNutricion.valores.proteinas_g;
  if (
    proteinas === null ||
    proteinas === undefined ||
    !Number.isFinite(proteinas) ||
    proteinas < 0
  ) {
    return 'indeterminado';
  }

  if (proteinas >= umbral) {
    return 'si';
  }

  if (resultadoNutricion.incompletosProteina.length === 0) {
    return 'no';
  }

  return 'indeterminado';
}

export type TablaEstadosGluten =
  | RegistroEstadoGluten[]
  | Map<string, EstadoGluten>
  | Record<string, EstadoGluten>;

function buscarEstadoTabla(
  alimento: string,
  estadosGluten: TablaEstadosGluten
): EstadoGluten | undefined {
  if (Array.isArray(estadosGluten)) {
    return estadosGluten.find((item) => item.alimento === alimento)
      ?.estadoGluten;
  }
  if (estadosGluten instanceof Map) {
    return estadosGluten.get(alimento);
  }
  return estadosGluten[alimento];
}

export function estadoGlutenIngrediente(
  alimento: string,
  estadosGluten: TablaEstadosGluten = ESTADO_GLUTEN,
  marcas: MarcaReferencia[] = MARCAS_V6
): EstadoGluten {
  const tieneEtiquetaGluten =
    esAlimentoConocido(alimento) &&
    obtenerAlimentoInfo(alimento).etiquetas.includes('gluten');
  const estadoTabla = buscarEstadoTabla(alimento, estadosGluten);

  if (tieneEtiquetaGluten || estadoTabla === 'contiene_gluten') {
    return 'contiene_gluten';
  }

  const validadoPorMarca = marcas.some(
    (m) => m.alimento === alimento && m.validacionDocumentalSinTACC === true
  );

  if (estadoTabla === 'natural' || validadoPorMarca) {
    return 'natural';
  }

  return 'requiere_verificacion';
}

export function clasificarSinTACC(
  alimentosEfectivos: Array<string | IngredienteSinTACCInput>,
  estadosGluten: TablaEstadosGluten = ESTADO_GLUTEN,
  marcas: MarcaReferencia[] = MARCAS_V6
): AptitudSinTACC {
  if (alimentosEfectivos.length === 0) {
    return 'condicional';
  }

  let hayRequiereVerificacion = false;

  for (const item of alimentosEfectivos) {
    const estado =
      typeof item === 'string'
        ? estadoGlutenIngrediente(item, estadosGluten, marcas)
        : (item.estadoGluten ??
          estadoGlutenIngrediente(item.alimento, estadosGluten, marcas));

    if (estado === 'contiene_gluten') {
      return 'no_apto';
    }
    if (estado === 'requiere_verificacion') {
      hayRequiereVerificacion = true;
    }
  }

  return hayRequiereVerificacion ? 'condicional' : 'apto';
}

export function evaluarPreparacion(
  preparacion: Preparacion,
  enfoques: Enfoque[],
  personalizacion?: ContextoPersonalizacion
): EvaluacionPreparacion {
  const sinTaccActivo = enfoques.includes('Sin TACC');
  let usaVariante = false;
  let alimentosEfectivos = [...preparacion.alimentos];
  let ingredientesEfectivos: IngredienteDetalle[] = (
    INGREDIENTES_POR_CODIGO[preparacion.codigo] ?? []
  ).map((ing) => ({ ...ing }));

  if (VARIANTES_SIN_TACC_HABILITADAS && sinTaccActivo) {
    const resVariante = resolverVariante(
      preparacion,
      'sin_tacc',
      obtenerVariantesActivas()
    );
    if (resVariante.esVariante) {
      usaVariante = true;
      alimentosEfectivos = [...resVariante.alimentos];
      if (resVariante.ingredientes !== undefined) {
        ingredientesEfectivos = resVariante.ingredientes.map((ing) => ({
          ...ing,
        }));
      }
    }
  }

  // V6.1. Las sustituciones de la persona se aplican sobre la lista efectiva, después de la variante Sin TACC.
  const sustituciones = aplicarSustituciones(
    preparacion.codigo,
    ingredientesEfectivos,
    alimentosEfectivos,
    personalizacion
  );
  ingredientesEfectivos = sustituciones.ingredientes;
  alimentosEfectivos = sustituciones.alimentos;

  const productosUsados = new Map<string, ProductoPersonal>();
  for (const aplicada of sustituciones.aplicadas) {
    const destino = aplicada.sustitucion.destino;
    if (destino.tipo !== 'mio') continue;
    const producto = personalizacion?.productos.find((p) => p.id === destino.id);
    if (producto) productosUsados.set(aplicada.nombreDestino, producto);
  }

  const entradasVegetariano: IngredienteVegetarianoInput[] =
    alimentosEfectivos.map((alimento) => {
      const producto = productosUsados.get(alimento);
      if (producto) {
        return {
          alimento,
          etiquetas: etiquetasDeProducto(producto),
          desconocido: origenAnimalDesconocido(producto),
        };
      }
      return {
        alimento,
        etiquetas: esAlimentoConocido(alimento)
          ? obtenerAlimentoInfo(alimento).etiquetas
          : [],
      };
    });

  const vegetariano = clasificarVegetariano(entradasVegetariano);
  const vegano = CODIGOS_VEGANO_INFORMATIVO.includes(preparacion.codigo)
    ? clasificarVegano(alimentosEfectivos, new Set(productosUsados.keys()))
    : null;
  const nutricion = calcularNutricionAproximada(
    ingredientesEfectivos,
    productosUsados.size > 0
      ? composicionesConProductos(Array.from(productosUsados.values()))
      : COMPOSICIONES,
    PESO_UNIDAD,
    DENSIDADES
  );
  const proteico = clasificarProteico(nutricion);

  let aptitudSinTACCPorDeclaracion = false;
  const entradasSinTACC: Array<string | IngredienteSinTACCInput> =
    alimentosEfectivos.map((alimento) => {
      const producto = productosUsados.get(alimento);
      if (!producto) return alimento;
      const estado = estadoGlutenDeProducto(producto);
      if (estado.basadoEnDeclaracion) aptitudSinTACCPorDeclaracion = true;
      return { alimento, estadoGluten: estado.estado };
    });
  const aptitudSinTACC = clasificarSinTACC(
    entradasSinTACC,
    ESTADO_GLUTEN,
    MARCAS_V6
  );

  return {
    vegetariano,
    vegano,
    proteico,
    aptitudSinTACC,
    nutricion,
    ingredientesEfectivos,
    alimentosEfectivos,
    usaVariante,
    personalizada: sustituciones.aplicadas.length > 0,
    sustitucionesAplicadas: sustituciones.aplicadas,
    sustitucionesInactivas: sustituciones.inactivas,
    aptitudSinTACCPorDeclaracion: aptitudSinTACC === 'apto' && aptitudSinTACCPorDeclaracion,
  };
}

import { DENSIDADES, PESO_UNIDAD } from '../data/v6/composicionV6';
import type { Composicion, IngredienteDetalle } from '../types';

// V6.1.2. hidratos_g son los hidratos de carbono totales (incluyen la fibra). Es lo que ve la persona.
// Los disponibles (totales menos fibra) se guardan aparte y sirven para el control de la energía según SARA 2.
// La fibra nunca se suma una segunda vez: los totales ya la contienen.
export interface ValoresNutricion {
  energia_kcal: number | null;
  proteinas_g: number | null;
  hidratos_g: number | null;
  grasas_g: number | null;
  // V6.1.2. Opcionales para que un resultado armado a mano sin fibra siga siendo válido. Ausente equivale a sin dato, nunca a cero.
  fibra_g?: number | null;
  hidratosDisponibles_g?: number | null;
}

export type NutrienteClave =
  | 'energia_kcal'
  | 'proteinas_g'
  | 'hidratos_g'
  | 'grasas_g'
  | 'fibra_g';

export const NOMBRE_NUTRIENTE: Record<NutrienteClave, string> = {
  energia_kcal: 'energía',
  proteinas_g: 'proteínas',
  hidratos_g: 'hidratos de carbono',
  grasas_g: 'grasas',
  fibra_g: 'fibra',
};

// Verdadero solo si todos los ingredientes aportan el nutriente. Un subtotal con completo en falso no es un total.
export interface NutrientesCompletos {
  energia_kcal: boolean;
  proteinas_g: boolean;
  hidratos_g: boolean;
  grasas_g: boolean;
  fibra_g?: boolean;
  // Interno. No se muestra a la persona.
  hidratosDisponibles_g?: boolean;
}

export interface ResultadoNutricion {
  valores: ValoresNutricion;
  incompletos: string[];
  excluidos: string[];
  incompletosProteina: string[];
  hayDatos: boolean;
  // V6 cierre. Si falta, se deriva de incompletos y excluidos (sin detalle por nutriente).
  completos?: NutrientesCompletos;
  // V6 cierre. Nutrientes que faltan por alimento. Un alimento excluido figura con los cinco.
  faltantes?: Record<string, NutrienteClave[]>;
}

// V6.1.3. Distribución por gramos de los tres grupos. Dos casos con gráfico:
// caso A (conFibra true): la fibra es una subdivisión del segmento de hidratos.
// caso B (conFibra false): proteínas, hidratos totales y grasas completos y fibra incompleta. No se subdivide y la fibra no se interpreta como cero.
// Caso C (macronutriente principal incompleto o incompatible): no hay gráfico (la función devuelve null).
export interface DatosGraficoCircular {
  conFibra: boolean;
  // Gramos de cada grupo en la preparación. hidratosG incluye la fibra. fibraG es null en el caso B.
  proteinasG: number;
  hidratosG: number;
  fibraG: number | null;
  grasasG: number;
  // Porcentajes enteros del peso de los tres grupos. Suman 100. hidratosPct = otrosHidratosPct + fibraPct.
  proteinasPct: number;
  hidratosPct: number;
  otrosHidratosPct: number;
  fibraPct: number;
  grasasPct: number;
}

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function agregarUnico(lista: string[], nombre: string): void {
  if (!lista.includes(nombre)) {
    lista.push(nombre);
  }
}

const NUTRIENTES: NutrienteClave[] = [
  'energia_kcal',
  'proteinas_g',
  'hidratos_g',
  'grasas_g',
  'fibra_g',
];

// Hidratos totales de un registro. hidratos_g es un alias de hidratosTotales_g.
function hidratosTotalesDe(comp: Composicion): number | null {
  const v = comp.hidratosTotales_g ?? comp.hidratos_g;
  return esNumeroFinito(v) ? v : null;
}

function valorDe(comp: Composicion, n: NutrienteClave): number | null {
  if (n === 'hidratos_g') return hidratosTotalesDe(comp);
  const v = comp[n];
  return esNumeroFinito(v) ? v : null;
}

function esNumeroFinito(valor: number | null | undefined): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor);
}

function resolverGramos(
  ing: IngredienteDetalle,
  pesoUnidad: Record<string, number>,
  densidades: Record<string, number>
): number | null {
  if (!Number.isFinite(ing.cantidad) || ing.cantidad <= 0) {
    return null;
  }

  if (ing.unidad === 'g') {
    return ing.cantidad;
  }

  if (ing.unidad === 'u') {
    const gPorUnidad = pesoUnidad[ing.alimento];
    if (!esNumeroFinito(gPorUnidad) || gPorUnidad <= 0) {
      return null;
    }
    return ing.cantidad * gPorUnidad;
  }

  if (ing.unidad === 'ml') {
    const densidad = densidades[ing.alimento];
    if (!esNumeroFinito(densidad) || densidad <= 0) {
      return null;
    }
    return ing.cantidad * densidad;
  }

  return null;
}

function tieneAlgunNutriente(comp: Composicion): boolean {
  return (
    esNumeroFinito(comp.energia_kcal) ||
    esNumeroFinito(comp.proteinas_g) ||
    hidratosTotalesDe(comp) !== null ||
    esNumeroFinito(comp.hidratosDisponibles_g) ||
    esNumeroFinito(comp.fibra_g) ||
    esNumeroFinito(comp.grasas_g)
  );
}

export function calcularNutricionAproximada(
  ingredientes: IngredienteDetalle[],
  composiciones: Record<string, Composicion>,
  pesoUnidad: Record<string, number>,
  densidades: Record<string, number>
): ResultadoNutricion {
  const incompletos: string[] = [];
  const excluidos: string[] = [];
  const incompletosProteina: string[] = [];
  const faltantes: Record<string, NutrienteClave[]> = {};

  const suma: Record<NutrienteClave, number> = {
    energia_kcal: 0,
    proteinas_g: 0,
    hidratos_g: 0,
    grasas_g: 0,
    fibra_g: 0,
  };
  const tiene: Record<NutrienteClave, boolean> = {
    energia_kcal: false,
    proteinas_g: false,
    hidratos_g: false,
    grasas_g: false,
    fibra_g: false,
  };
  const completos: NutrientesCompletos = {
    energia_kcal: true,
    proteinas_g: true,
    hidratos_g: true,
    grasas_g: true,
    fibra_g: true,
    hidratosDisponibles_g: true,
  };
  let sumaDisponibles = 0;
  let tieneDisponibles = false;

  const registrarFaltante = (alimento: string, nutrientes: NutrienteClave[]) => {
    const previos = faltantes[alimento] ?? [];
    faltantes[alimento] = NUTRIENTES.filter(
      (n) => previos.includes(n) || nutrientes.includes(n)
    );
  };

  const excluir = (alimento: string) => {
    agregarUnico(excluidos, alimento);
    agregarUnico(incompletos, alimento);
    agregarUnico(incompletosProteina, alimento);
    registrarFaltante(alimento, NUTRIENTES);
    for (const n of NUTRIENTES) completos[n] = false;
    completos.hidratosDisponibles_g = false;
  };

  for (const ing of ingredientes) {
    const comp = ing.referenciaComposicion
      ? composiciones[ing.referenciaComposicion]
      : undefined;

    if (!comp || !tieneAlgunNutriente(comp)) {
      excluir(ing.alimento);
      continue;
    }

    // Una base por 100 ml solo se usa con una cantidad en ml. No se convierte entre g y ml sin una densidad documentada.
    let factor: number | null = null;
    if (comp.base === 'por100ml') {
      factor =
        ing.unidad === 'ml' && Number.isFinite(ing.cantidad) && ing.cantidad > 0
          ? ing.cantidad / 100
          : null;
    } else if (comp.base === 'por100g') {
      const gramos = resolverGramos(ing, pesoUnidad, densidades);
      factor = gramos === null ? null : gramos / 100;
    }

    if (factor === null) {
      excluir(ing.alimento);
      continue;
    }

    const faltoEste: NutrienteClave[] = [];
    // V6.1.4. Si el registro dice que la fibra supera a los hidratos totales, los datos no son compatibles (caso C).
    // Ni la fibra ni los hidratos de ese ingrediente se cuentan, así la subdivisión del gráfico no suma gramos de más ni deja tramos negativos.
    const totalesIng = hidratosTotalesDe(comp);
    const incompatible =
      totalesIng !== null && esNumeroFinito(comp.fibra_g) && comp.fibra_g > totalesIng + 0.05;
    for (const n of NUTRIENTES) {
      const valor = incompatible && (n === 'fibra_g' || n === 'hidratos_g') ? null : valorDe(comp, n);
      if (valor !== null) {
        suma[n] += valor * factor;
        tiene[n] = true;
      } else {
        faltoEste.push(n);
        completos[n] = false;
      }
    }
    if (esNumeroFinito(comp.hidratosDisponibles_g)) {
      sumaDisponibles += comp.hidratosDisponibles_g * factor;
      tieneDisponibles = true;
    } else {
      completos.hidratosDisponibles_g = false;
    }

    if (faltoEste.includes('proteinas_g')) {
      agregarUnico(incompletosProteina, ing.alimento);
    }
    if (faltoEste.length > 0) {
      agregarUnico(incompletos, ing.alimento);
      registrarFaltante(ing.alimento, faltoEste);
    }
  }

  const valores: ValoresNutricion = {
    energia_kcal: tiene.energia_kcal ? redondear(suma.energia_kcal) : null,
    proteinas_g: tiene.proteinas_g ? redondear(suma.proteinas_g) : null,
    hidratos_g: tiene.hidratos_g ? redondear(suma.hidratos_g) : null,
    grasas_g: tiene.grasas_g ? redondear(suma.grasas_g) : null,
    fibra_g: tiene.fibra_g ? redondear(suma.fibra_g) : null,
    hidratosDisponibles_g: tieneDisponibles ? redondear(sumaDisponibles) : null,
  };

  const hayDatos =
    valores.energia_kcal !== null ||
    valores.proteinas_g !== null ||
    valores.hidratos_g !== null ||
    valores.grasas_g !== null;

  return {
    valores,
    incompletos,
    excluidos,
    incompletosProteina,
    hayDatos,
    completos,
    faltantes,
  };
}

/*
 * Un total solo existe si todos los ingredientes aportan ese nutriente. Si no, el valor es un subtotal de los ingredientes con dato.
 * Sin el detalle por nutriente (resultados armados a mano), se considera completo solo si no hay alimentos incompletos.
 */
export function nutrienteCompleto(
  resultado: ResultadoNutricion,
  nutriente: NutrienteClave
): boolean {
  if (resultado.completos) return resultado.completos[nutriente] ?? false;
  return resultado.incompletos.length === 0;
}

export function leyendaNutricion(resultado: ResultadoNutricion): string {
  if (resultado.incompletos.length === 0) {
    return 'Valores aproximados calculados con los datos disponibles.';
  }
  const detalle = resultado.incompletos.map((nombre) => {
    const faltan = resultado.faltantes?.[nombre];
    if (!faltan || faltan.length === 0) return nombre;
    if (faltan.length === NUTRIENTES.length) return `${nombre} (sin datos)`;
    return `${nombre} (falta ${faltan.map((n) => NOMBRE_NUTRIENTE[n]).join(', ')})`;
  });
  return `Valores aproximados. Datos incompletos o ausentes de: ${detalle.join(', ')}.`;
}

/*
 * V6.1.3. Distribución por gramos de proteínas, hidratos de carbono y grasas. No es una distribución de la energía.
 * Caso A: proteínas, hidratos totales, grasas y fibra completos. La fibra se dibuja como subdivisión del segmento de hidratos.
 * Caso B: proteínas, hidratos totales y grasas completos y fibra incompleta. Tres grupos, sin subdivisión.
 * Caso C: uno o más macronutrientes principales incompletos, excluidos o incompatibles. Sin gráfico.
 * La fibra ya está dentro de los hidratos totales y no se suma otra vez.
 */
export function datosGraficoCircular(
  resultado: ResultadoNutricion | null
): DatosGraficoCircular | null {
  if (!resultado || resultado.excluidos.length > 0) {
    return null;
  }

  if (
    !nutrienteCompleto(resultado, 'proteinas_g') ||
    !nutrienteCompleto(resultado, 'hidratos_g') ||
    !nutrienteCompleto(resultado, 'grasas_g')
  ) {
    return null;
  }

  const { proteinas_g, hidratos_g, grasas_g, fibra_g } = resultado.valores;

  if (
    !esNumeroFinito(proteinas_g) ||
    !esNumeroFinito(hidratos_g) ||
    !esNumeroFinito(grasas_g) ||
    proteinas_g < 0 ||
    hidratos_g < 0 ||
    grasas_g < 0
  ) {
    return null;
  }

  const conFibra = nutrienteCompleto(resultado, 'fibra_g') && esNumeroFinito(fibra_g);
  let fibraG: number | null = null;
  if (conFibra) {
    const f = fibra_g as number;
    if (f < 0) return null;
    // La fibra es parte de los hidratos totales. Si la suma de los ingredientes dice lo contrario, los datos no son compatibles.
    if (f > hidratos_g + 0.05) return null;
    fibraG = Math.min(f, hidratos_g);
  }
  const otrosHidratosG = hidratos_g - (fibraG ?? 0);

  const totalGramos = proteinas_g + hidratos_g + grasas_g;
  if (!Number.isFinite(totalGramos) || totalGramos <= 0) {
    return null;
  }

  // Tramos en puntos porcentuales enteros con resto mayor. Suman 100. Sin fibra hay tres tramos, con fibra cuatro.
  const partes = conFibra
    ? [proteinas_g, otrosHidratosG, fibraG as number, grasas_g]
    : [proteinas_g, otrosHidratosG, grasas_g];
  const crudos = partes.map((v) => (v / totalGramos) * 100);
  const pisos = crudos.map((v) => Math.floor(v));
  const faltante = 100 - pisos.reduce((a, b) => a + b, 0);
  const orden = partes
    .map((_, i) => i)
    .sort((a, b) => crudos[b] - pisos[b] - (crudos[a] - pisos[a]));
  for (let i = 0; i < faltante; i += 1) {
    pisos[orden[i % partes.length]] += 1;
  }
  const pct = conFibra
    ? { p: pisos[0], o: pisos[1], f: pisos[2], g: pisos[3] }
    : { p: pisos[0], o: pisos[1], f: 0, g: pisos[2] };

  return {
    conFibra,
    proteinasG: proteinas_g,
    hidratosG: hidratos_g,
    fibraG,
    grasasG: grasas_g,
    proteinasPct: pct.p,
    otrosHidratosPct: pct.o,
    fibraPct: pct.f,
    hidratosPct: pct.o + pct.f,
    grasasPct: pct.g,
  };
}

export function fuentesNutricion(
  ingredientes: IngredienteDetalle[],
  composiciones: Record<string, Composicion>,
  pesoUnidad: Record<string, number> = PESO_UNIDAD,
  densidades: Record<string, number> = DENSIDADES
): string[] {
  const fuentes: string[] = [];

  for (const ing of ingredientes) {
    const comp = ing.referenciaComposicion
      ? composiciones[ing.referenciaComposicion]
      : undefined;
    if (!comp || !tieneAlgunNutriente(comp)) continue;
    if (comp.base === 'por100ml') {
      if (ing.unidad !== 'ml' || !(ing.cantidad > 0)) continue;
    } else if (
      comp.base !== 'por100g' ||
      resolverGramos(ing, pesoUnidad, densidades) === null
    ) {
      continue;
    }

    const texto = comp.fuenteCorta ?? comp.fuente;
    if (texto && !fuentes.includes(texto)) {
      fuentes.push(texto);
    }
  }

  return fuentes;
}

export interface FuenteConTipo {
  fuente: string;
  tipo: NonNullable<Composicion['tipoReferencia']> | 'sin_clasificar';
}

export const TEXTO_TIPO_REFERENCIA: Record<FuenteConTipo['tipo'], string> = {
  verificada: 'tabla de composición',
  declaracion_comercial: 'declaración comercial',
  pendiente: 'valor provisional',
  declarada_por_usuario: 'valores escritos por vos',
  tabla_contrastada_parcial: 'tabla SARA 2, contrastada en parte',
  criterio_proyecto: 'criterio del proyecto',
  sin_clasificar: 'sin clasificar',
};

// Igual que fuentesNutricion, y además indica qué respaldo tiene cada fuente. Una misma fuente con dos tipos figura una vez por tipo.
export function fuentesConTipo(
  ingredientes: IngredienteDetalle[],
  composiciones: Record<string, Composicion>,
  pesoUnidad: Record<string, number> = PESO_UNIDAD,
  densidades: Record<string, number> = DENSIDADES
): FuenteConTipo[] {
  const resultado: FuenteConTipo[] = [];
  for (const ing of ingredientes) {
    const comp = ing.referenciaComposicion
      ? composiciones[ing.referenciaComposicion]
      : undefined;
    if (!comp) continue;
    const usable = fuentesNutricion([ing], composiciones, pesoUnidad, densidades);
    if (usable.length === 0) continue;
    const entrada: FuenteConTipo = {
      fuente: comp.fuenteCorta ?? comp.fuente,
      tipo: comp.tipoReferencia ?? 'sin_clasificar',
    };
    if (!resultado.some((r) => r.fuente === entrada.fuente && r.tipo === entrada.tipo)) {
      resultado.push(entrada);
    }
  }
  return resultado;
}

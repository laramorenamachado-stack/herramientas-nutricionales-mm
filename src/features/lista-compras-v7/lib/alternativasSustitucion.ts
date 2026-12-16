import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { obtenerAlimentosActivos } from '../data/datosNutricion';
import { VARIANTES_V6 } from '../data/v6/variantesV6';
import type { Enfoque, Preparacion } from '../types';
import { evaluarPreparacion, type EvaluacionPreparacion } from './etiquetas';
import { normalizarNombre } from './misProductos';
import { sustitucionesSinTACC } from './presentacion';
import {
  CONTEXTO_VACIO,
  type ContextoPersonalizacion,
  type DestinoSustitucion,
  type SustitucionPersonalizada,
} from './personalizacion';

/*
 * V6.1. Qué alimentos se ofrecen para reemplazar un ingrediente, y qué cambia con cada uno.
 * Ninguna sugerencia afirma equivalencia nutricional ni culinaria: son alternativas para que la persona elija.
 */

export type ResultadoEnfoque = 'si' | 'no' | 'indeterminado';

export interface CambioCompatibilidad {
  enfoque: Enfoque;
  antes: 'si' | 'no' | 'indeterminado' | 'apto' | 'condicional' | 'no_apto';
  despues: 'si' | 'no' | 'indeterminado' | 'apto' | 'condicional' | 'no_apto';
  empeora: boolean;
  mensaje: string;
}

const RANGO: Record<string, number> = {
  si: 2,
  apto: 2,
  indeterminado: 1,
  condicional: 1,
  no: 0,
  no_apto: 0,
};

function valorEnfoque(
  e: EvaluacionPreparacion,
  enfoque: Enfoque
): CambioCompatibilidad['antes'] {
  if (enfoque === 'Vegetariano') return e.vegetariano;
  if (enfoque === 'Proteico') return e.proteico;
  return e.aptitudSinTACC;
}

function mensajeCambio(
  enfoque: Enfoque,
  antes: CambioCompatibilidad['antes'],
  despues: CambioCompatibilidad['antes']
): string {
  if (enfoque === 'Vegetariano') {
    if (despues === 'no') return 'Con este cambio la preparación deja de ser vegetariana.';
    if (despues === 'indeterminado') {
      return 'No se puede confirmar que la preparación siga siendo vegetariana: falta saber el origen animal del producto.';
    }
    return 'Con este cambio la preparación pasa a ser vegetariana.';
  }
  if (enfoque === 'Proteico') {
    if (despues === 'no') return 'Con este cambio la preparación queda por debajo de 25 g de proteínas por porción y deja de contar como Proteico.';
    if (despues === 'indeterminado') {
      return 'Falta el dato de proteínas de este ingrediente: no se puede confirmar si la preparación sigue alcanzando 25 g por porción.';
    }
    return 'Con este cambio la preparación alcanza 25 g de proteínas por porción.';
  }
  if (despues === 'no_apto') return 'El producto contiene gluten: la preparación deja de ser apta para Sin TACC.';
  if (despues === 'condicional') {
    return antes === 'no_apto'
      ? 'La preparación deja de contener gluten, pero hay que verificar el sello oficial y el listado oficial.'
      : 'Con este cambio hay que verificar el sello oficial y el listado oficial antes de considerarla Sin TACC.';
  }
  return 'Con este cambio todos los ingredientes figuran como sin gluten.';
}

/*
 * Compara dos evaluaciones solo para los enfoques elegidos. Informa cada diferencia y marca las que empeoran.
 */
export function compararCompatibilidad(
  antes: EvaluacionPreparacion,
  despues: EvaluacionPreparacion,
  enfoques: Enfoque[]
): CambioCompatibilidad[] {
  const cambios: CambioCompatibilidad[] = [];
  for (const enfoque of enfoques) {
    const a = valorEnfoque(antes, enfoque);
    const d = valorEnfoque(despues, enfoque);
    if (a === d) continue;
    cambios.push({
      enfoque,
      antes: a,
      despues: d,
      empeora: RANGO[d] < RANGO[a],
      mensaje: mensajeCambio(enfoque, a, d),
    });
  }
  return cambios;
}

// Contexto de la preparación con una sustitución tentativa. Reemplaza la que ya hubiera para ese original.
export function contextoConSustitucion(
  base: ContextoPersonalizacion | undefined,
  sustitucion: SustitucionPersonalizada
): ContextoPersonalizacion {
  const actual = base ?? CONTEXTO_VACIO;
  return {
    productos: actual.productos,
    sustituciones: [
      ...actual.sustituciones.filter(
        (s) => !(s.codigo === sustitucion.codigo && s.original === sustitucion.original)
      ),
      sustitucion,
    ],
  };
}

export interface VistaPreviaSustitucion {
  antes: EvaluacionPreparacion;
  despues: EvaluacionPreparacion;
  cambios: CambioCompatibilidad[];
  // Cambios que empeoran la compatibilidad con un enfoque elegido. Se informan antes de aplicar.
  empeoran: CambioCompatibilidad[];
  aplicada: boolean;
  cantidadPorDefinir: boolean;
  sinComposicion: boolean;
}

export function vistaPreviaSustitucion(
  preparacion: Preparacion,
  enfoques: Enfoque[],
  contexto: ContextoPersonalizacion,
  sustitucion: SustitucionPersonalizada
): VistaPreviaSustitucion {
  // «Antes» es la preparación con las demás sustituciones y sin esta, para ver el efecto de este cambio.
  const sinEsta: ContextoPersonalizacion = {
    productos: contexto.productos,
    sustituciones: contexto.sustituciones.filter(
      (s) => !(s.codigo === sustitucion.codigo && s.original === sustitucion.original)
    ),
  };
  const antes = evaluarPreparacion(preparacion, enfoques, sinEsta);
  const despues = evaluarPreparacion(
    preparacion,
    enfoques,
    contextoConSustitucion(contexto, sustitucion)
  );
  const cambios = compararCompatibilidad(antes, despues, enfoques);
  const aplicada = despues.sustitucionesAplicadas.find(
    (a) =>
      a.sustitucion.original === sustitucion.original &&
      a.sustitucion.codigo === sustitucion.codigo
  );
  return {
    antes,
    despues,
    cambios,
    empeoran: cambios.filter((c) => c.empeora),
    aplicada: aplicada !== undefined,
    cantidadPorDefinir: aplicada?.cantidadPorDefinir ?? false,
    sinComposicion: aplicada?.sinComposicion ?? false,
  };
}

export interface Alternativa {
  alimento: string;
  // variante: reemplazo que ya usa una variante Sin TACC aprobada de esta misma preparación.
  // validada: reemplazo culinario validado para esta preparación en ALTERNATIVAS_CULINARIAS_VALIDADAS.
  origen: 'variante' | 'validada';
  // Con los enfoques elegidos, este reemplazo no empeora ninguna compatibilidad.
  conservaEnfoques: boolean;
}

/*
 * V7 publicación. Las sugerencias ya no se arman por pertenecer al mismo grupo alimentario: un alimento del mismo grupo
 * no es necesariamente un reemplazo culinario razonable (por ejemplo, arroz o papa por granola, o queso por yogur).
 * Solo se sugiere lo que está validado para la preparación concreta:
 *   1. Los cambios uno a uno que usan las variantes Sin TACC aprobadas de esa preparación.
 *   2. Esta lista, que solo contiene alimentos que ya están en el catálogo. No se agregan alimentos ni composiciones nuevas.
 * Sin alternativas validadas no se muestra ninguna sugerencia. La búsqueda en el catálogo y la carga de productos siguen disponibles.
 */
export interface AlternativaCulinariaValidada {
  // Preparaciones donde la alternativa está validada.
  codigos: string[];
  original: string;
  alternativas: string[];
  // Quién la validó. Solo informativo.
  validadaPor: string;
}

export const ALTERNATIVAS_CULINARIAS_VALIDADAS: ReadonlyArray<AlternativaCulinariaValidada> = [
  // Indicación de la nutricionista (V7, ajuste de personalización): para granola, quinoa pop o la granola Sin TACC.
  { codigos: ['D2'], original: 'Granola', alternativas: ['Quinoa pop'], validadaPor: 'Lic. Morena Machado, indicación V7' },
  { codigos: ['D2'], original: 'Granola sin TACC', alternativas: ['Quinoa pop'], validadaPor: 'Lic. Morena Machado, indicación V7' },
  // Cambio ya aprobado antes de V7 para la variante Sin TACC de M6.
  {
    codigos: ['M6'],
    original: 'Galletas de arroz integral Sin TACC',
    alternativas: ['Pan sin TACC'],
    validadaPor: 'Aprobado en la variante M6 (V6)',
  },
];

export function sugerirAlternativas(
  preparacion: Preparacion,
  enfoques: Enfoque[],
  contexto: ContextoPersonalizacion,
  original: string,
  alimentosBase: string[]
): Alternativa[] {
  const presentes = new Set(alimentosBase);
  const activos = new Set(obtenerAlimentosActivos().map((a) => a.nombre));
  const validadas: Array<{ alimento: string; origen: Alternativa['origen'] }> = [];
  const yaIncluidas = new Set<string>();
  const incluir = (alimento: string, origen: Alternativa['origen']) => {
    if (alimento === original || presentes.has(alimento) || !activos.has(alimento) || yaIncluidas.has(alimento)) return;
    yaIncluidas.add(alimento);
    validadas.push({ alimento, origen });
  };
  for (const a of aprobadosParaOriginal(preparacion.codigo, original)) incluir(a, 'variante');
  for (const v of ALTERNATIVAS_CULINARIAS_VALIDADAS) {
    if (v.original === original && v.codigos.includes(preparacion.codigo)) {
      for (const a of v.alternativas) incluir(a, 'validada');
    }
  }
  const lista = validadas.map(({ alimento, origen }): Alternativa => {
    const previa = vistaPreviaSustitucion(preparacion, enfoques, contexto, {
      codigo: preparacion.codigo,
      original,
      destino: { tipo: 'catalogo', alimento },
    });
    return { alimento, origen, conservaEnfoques: previa.empeoran.length === 0 };
  });
  // Primero los que conservan los enfoques elegidos. Luego, el orden de validación.
  return lista
    .map((a, idx) => ({ a, idx }))
    .sort((x, y) => Number(y.a.conservaEnfoques) - Number(x.a.conservaEnfoques) || x.idx - y.idx)
    .map((x) => x.a);
}

// Reemplazos que las variantes Sin TACC aprobadas de ESA preparación ya usan para un alimento. Solo cambios uno a uno.
function aprobadosParaOriginal(codigoPreparacion: string, original: string): string[] {
  const base = obtenerCatalogoActivo().find((p) => p.codigo === codigoPreparacion)?.alimentos;
  if (!base) return [];
  const resultado = new Set<string>();
  for (const variante of VARIANTES_V6) {
    if (variante.codigoBase !== codigoPreparacion) continue;
    for (const par of sustitucionesSinTACC(base, variante.alimentos)) {
      if (par.original === original && !par.sustituto.includes(' y ')) {
        resultado.add(par.sustituto);
      }
    }
  }
  return Array.from(resultado);
}

export interface ResultadoBusqueda {
  alimento: string;
  conservaEnfoques: boolean;
}

export function buscarEnCatalogo(
  texto: string,
  preparacion: Preparacion,
  enfoques: Enfoque[],
  contexto: ContextoPersonalizacion,
  original: string,
  alimentosBase: string[],
  maximo = 40
): ResultadoBusqueda[] {
  const consulta = normalizarNombre(texto);
  if (consulta.length < 2) return [];
  const presentes = new Set(alimentosBase);
  return obtenerAlimentosActivos()
    .filter(
      (a) =>
        a.nombre !== original &&
        !presentes.has(a.nombre) &&
        normalizarNombre(a.nombre).includes(consulta)
    )
    .slice(0, maximo)
    .map((a) => ({
      alimento: a.nombre,
      conservaEnfoques:
        vistaPreviaSustitucion(preparacion, enfoques, contexto, {
          codigo: preparacion.codigo,
          original,
          destino: { tipo: 'catalogo', alimento: a.nombre } as DestinoSustitucion,
        }).empeoran.length === 0,
    }));
}

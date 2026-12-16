import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { COMIDAS_ORDEN, resolverAlimentosPreparacion } from '../data/datosNutricion';
import type { Comida, Enfoque, ItemLista, OrigenAporte, Preparacion } from '../types';
import type { ContextoPersonalizacion } from './personalizacion';

/*
 * UX-15. Preparaciones elegidas y disponibilidad de sus ingredientes.
 *
 * No hay estado nuevo ni copia en localStorage. Todo se deriva de Mi lista:
 * - Qué preparaciones se eligieron: las que dejaron un aporte en algún ítem de la lista (origen planificar o cocinar).
 *   Una preparación elegida desde ambos flujos aparece una sola vez.
 * - Qué ingredientes tiene cada una: los alimentos efectivos de la preparación (variante Sin TACC, personalización y productos propios),
 *   con los enfoques del flujo del que provino. Los alimentos agregados a mano que no forman parte de la preparación no cuentan.
 * - Si un ingrediente está disponible: lo declara el estado del ítem de la lista (Ya lo tengo). Ese estado representa la disponibilidad
 *   de la cantidad total consolidada de todas las preparaciones, así que un ingrediente compartido actualiza a todas a la vez.
 *   Cocinar solo agrega a la lista lo que falta: un ingrediente sin ítem se considera disponible si figura en los alimentos que la persona tiene en casa.
 * - El progreso es por cantidad de ingredientes, no por gramos ni por valores nutricionales.
 */
export interface IngredienteElegido {
  nombre: string;
  disponible: boolean;
}

export interface PreparacionElegida {
  codigo: string;
  preparacion: Preparacion;
  origenes: OrigenAporte[];
  // Enfoques con los que se resolvieron sus ingredientes. Los de Planificar tienen prioridad si la eligió en ambos flujos.
  enfoques: Enfoque[];
  ingredientes: IngredienteElegido[];
  disponibles: number;
  total: number;
  faltantes: string[];
  completa: boolean;
}

export interface ParametrosPreparacionesElegidas {
  enfoquesPlanificar: Enfoque[];
  enfoquesCocinar: Enfoque[];
  alimentosEnCasa: string[];
  personalizacion?: ContextoPersonalizacion;
}

export function preparacionesElegidasDeLista(
  items: ItemLista[],
  { enfoquesPlanificar, enfoquesCocinar, alimentosEnCasa, personalizacion }: ParametrosPreparacionesElegidas
): PreparacionElegida[] {
  const origenesPorCodigo = new Map<string, Set<OrigenAporte>>();
  for (const item of items) {
    for (const aporte of item.aportes ?? []) {
      const origenes = origenesPorCodigo.get(aporte.codigo) ?? new Set<OrigenAporte>();
      origenes.add(aporte.origen);
      origenesPorCodigo.set(aporte.codigo, origenes);
    }
  }
  if (origenesPorCodigo.size === 0) return [];

  const porNombre = new Map(items.map((item) => [item.nombre, item]));
  const enCasa = new Set(alimentosEnCasa);
  const catalogo = obtenerCatalogoActivo();
  const resultado: PreparacionElegida[] = [];

  for (const preparacion of catalogo) {
    const origenes = origenesPorCodigo.get(preparacion.codigo);
    if (!origenes) continue;
    const enfoques = origenes.has('planificar') ? enfoquesPlanificar : enfoquesCocinar;
    const nombres: string[] = [];
    for (const alimento of resolverAlimentosPreparacion(preparacion, enfoques, personalizacion)) {
      if (!nombres.includes(alimento.nombre)) nombres.push(alimento.nombre);
    }
    const ingredientes = nombres.map((nombre) => {
      const item = porNombre.get(nombre);
      return { nombre, disponible: item ? item.estado === 'tengo' : enCasa.has(nombre) };
    });
    const faltantes = ingredientes.filter((i) => !i.disponible).map((i) => i.nombre);
    resultado.push({
      codigo: preparacion.codigo,
      preparacion,
      origenes: Array.from(origenes),
      enfoques,
      ingredientes,
      disponibles: ingredientes.length - faltantes.length,
      total: ingredientes.length,
      faltantes,
      completa: ingredientes.length > 0 && faltantes.length === 0,
    });
  }

  // Orden estable: momento de la comida y, dentro de cada uno, el orden del catálogo.
  const ordenComida = (c: Comida) => COMIDAS_ORDEN.indexOf(c);
  return resultado
    .map((r, i) => ({ r, i }))
    .sort((a, b) => ordenComida(a.r.preparacion.comida) - ordenComida(b.r.preparacion.comida) || a.i - b.i)
    .map(({ r }) => r);
}

// «harina de garbanzos y ricota». Se baja la inicial salvo en siglas o nombres propios en mayúscula.
export function textoIngredientesFaltantes(nombres: string[]): string {
  const minuscula = (n: string) => (/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : n);
  const lista = nombres.map(minuscula);
  if (lista.length <= 1) return lista.join('');
  return `${lista.slice(0, -1).join(', ')} y ${lista[lista.length - 1]}`;
}

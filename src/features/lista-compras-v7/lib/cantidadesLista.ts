import { resolverAlimentosPreparacion } from '../data/datosNutricion';
import { formatearCantidad, sumarIngredientes } from './cantidades';
import { lineasDeCompra, type LineaCompra } from './compraLista';
import { evaluarPreparacion } from './etiquetas';
import type { ContextoPersonalizacion } from './personalizacion';
import type {
  AporteLista,
  EstadoAlimento,
  Enfoque,
  IngredienteDetalle,
  ItemLista,
  LineaCantidadLista,
  Preparacion,
  UnidadCantidad,
} from '../types';

export interface ResumenCantidadesAlimento {
  cantidades: LineaCantidadLista[];
  preparacionesSinCantidad: number;
}

export interface DescripcionCantidadItem {
  // Texto del total, por ejemplo "250 g" o "120 g (peso cocido) + 50 g (peso seco)".
  texto: string;
  // Hay totales, pero al menos una preparación elegida no tiene cantidad aprobada.
  parcial: boolean;
  // Ninguna preparación elegida tiene cantidad aprobada para este alimento.
  sinDatos: boolean;
  // Frase para explicar una cantidad parcial. Vacía si el total está completo.
  aclaracion: string;
}

const ORDEN_UNIDAD: Record<UnidadCantidad, number> = { g: 0, ml: 1, u: 2 };
const ORDEN_ESTADO: Record<EstadoAlimento, number> = {
  no_aplica: 0,
  crudo: 1,
  seco: 2,
  cocido: 3,
};
const ETIQUETA_ESTADO: Record<EstadoAlimento, string> = {
  no_aplica: '',
  crudo: ' (peso crudo)',
  seco: ' (peso seco)',
  cocido: ' (peso cocido)',
};

export const TEXTO_SIN_CANTIDAD = 'Cantidad por definir';

// Aporte de una preparación a un alimento, antes de asignarle origen.
export interface AporteCantidad {
  cantidades: LineaCantidadLista[];
  sinCantidad: boolean;
}

function ordenarLineas(lineas: LineaCantidadLista[]): LineaCantidadLista[] {
  return [...lineas].sort(
    (a, b) =>
      ORDEN_UNIDAD[a.unidad] - ORDEN_UNIDAD[b.unidad] ||
      ORDEN_ESTADO[a.estado] - ORDEN_ESTADO[b.estado]
  );
}

// Suma líneas por unidad y estado. Nunca mezcla unidades ni estados.
function sumarLineas(lineas: LineaCantidadLista[]): LineaCantidadLista[] {
  const ingredientes: IngredienteDetalle[] = lineas.map((linea) => ({
    alimento: 'total',
    cantidad: linea.cantidad,
    unidad: linea.unidad,
    estado: linea.estado,
  }));
  return ordenarLineas(
    sumarIngredientes(ingredientes).map<LineaCantidadLista>((ing) => ({
      cantidad: ing.cantidad,
      unidad: ing.unidad,
      estado: ing.estado,
    }))
  );
}

/*
 * Aporte de un alimento a partir de todas las filas de ingredientes que la preparación tiene para ese alimento.
 * Las filas aprobadas se suman por unidad y estado. Si alguna no está aprobada, o no hay ninguna fila, el aporte queda marcado sin cantidad una sola vez.
 */
export function aporteDeFilas(filas: IngredienteDetalle[]): AporteCantidad {
  const aprobadas = filas.filter((ing) => ing.cantidadAprobada === true);
  return {
    cantidades: sumarLineas(
      aprobadas.map((ing) => ({
        cantidad: ing.cantidad,
        unidad: ing.unidad,
        estado: ing.estado,
      }))
    ),
    sinCantidad: filas.length === 0 || aprobadas.length < filas.length,
  };
}

/*
 * Cantidades que una preparación aporta a cada alimento de su lista, para 1 persona.
 * Reglas:
 * - Los alimentos salen de resolverAlimentosPreparacion, la misma fuente que arma la lista, de modo que cada nombre coincide con un ítem de la lista.
 * - Las cantidades salen de los ingredientes efectivos de evaluarPreparacion, que ya contemplan las variantes Sin TACC.
 * - Si el alimento tiene varias filas de ingredientes, se consideran todas (ver aporteDeFilas).
 * - Con personalización (V6.1), un alimento sustituido por la persona aporta su cantidad en lugar del original.
 * - Un alimento repetido en la lista de la preparación se procesa una sola vez.
 * - Nunca mezcla unidades ni estados (crudo, seco, cocido). No convierte por rendimiento, porque ningún dato aprobado trae un factor documentado.
 */
export function calcularAportesPreparacion(
  preparacion: Preparacion,
  enfoques: Enfoque[],
  personalizacion?: ContextoPersonalizacion
): Map<string, AporteCantidad> {
  const efectivos = evaluarPreparacion(preparacion, enfoques, personalizacion).ingredientesEfectivos;
  const aportes = new Map<string, AporteCantidad>();

  for (const alimento of resolverAlimentosPreparacion(preparacion, enfoques, personalizacion)) {
    if (aportes.has(alimento.nombre)) continue;
    aportes.set(
      alimento.nombre,
      aporteDeFilas(efectivos.filter((ing) => ing.alimento === alimento.nombre))
    );
  }
  return aportes;
}

// Totales de un conjunto de aportes. No hay unidad ni estado que se mezclen.
export function totalesDeAportes(
  aportes: ReadonlyArray<AporteCantidad>
): ResumenCantidadesAlimento {
  return {
    cantidades: sumarLineas(aportes.flatMap((aporte) => aporte.cantidades)),
    preparacionesSinCantidad: aportes.filter((aporte) => aporte.sinCantidad).length,
  };
}

// Clave que identifica un aporte dentro de un ítem. Dos aportes con la misma clave no se suman: el último reemplaza al anterior.
export function claveAporte(aporte: Pick<AporteLista, 'codigo' | 'origen'>): string {
  return `${aporte.origen}:${aporte.codigo}`;
}

// Quita aportes repetidos (misma preparación y mismo origen) y los ordena de forma estable.
export function normalizarAportes(aportes: ReadonlyArray<AporteLista>): AporteLista[] {
  const porClave = new Map<string, AporteLista>();
  for (const aporte of aportes) {
    porClave.set(claveAporte(aporte), {
      codigo: aporte.codigo,
      origen: aporte.origen,
      cantidades: aporte.cantidades.map((linea) => ({ ...linea })),
      sinCantidad: aporte.sinCantidad,
    });
  }
  return Array.from(porClave.values()).sort(
    (a, b) =>
      a.codigo.localeCompare(b.codigo, 'es', { numeric: true }) ||
      a.origen.localeCompare(b.origen)
  );
}

/*
 * Devuelve una copia del ítem con los aportes indicados y sus totales derivados.
 * Es el único lugar que escribe cantidades, preparacionesSinCantidad y aportes juntos, para que nunca queden desalineados.
 * Sin aportes, el ítem queda sin ninguno de los tres campos.
 */
export function itemConAportes(
  item: ItemLista,
  aportes: ReadonlyArray<AporteLista>
): ItemLista {
  const {
    cantidades: _cantidades,
    preparacionesSinCantidad: _sinCantidad,
    aportes: _aportes,
    ...resto
  } = item;
  const copia: ItemLista = { ...resto, comidas: [...item.comidas] };
  const normalizados = normalizarAportes(aportes);
  if (normalizados.length === 0) return copia;

  const totales = totalesDeAportes(normalizados);
  copia.aportes = normalizados;
  if (totales.cantidades.length > 0) copia.cantidades = totales.cantidades;
  if (totales.preparacionesSinCantidad > 0) {
    copia.preparacionesSinCantidad = totales.preparacionesSinCantidad;
  }
  return copia;
}

/*
 * Acumula, por alimento, las cantidades de las preparaciones recibidas para 1 persona.
 * Una preparación repetida en la entrada cuenta una sola vez. Ver calcularAportesPreparacion para las reglas de cada aporte.
 */
export function calcularCantidadesPorAlimento(
  preparaciones: Preparacion[],
  enfoques: Enfoque[]
): Map<string, ResumenCantidadesAlimento> {
  const porAlimento = new Map<string, AporteCantidad[]>();
  const vistas = new Set<string>();

  for (const prep of preparaciones) {
    if (vistas.has(prep.codigo)) continue;
    vistas.add(prep.codigo);
    for (const [nombre, aporte] of calcularAportesPreparacion(prep, enfoques)) {
      const lista = porAlimento.get(nombre);
      if (lista) {
        lista.push(aporte);
      } else {
        porAlimento.set(nombre, [aporte]);
      }
    }
  }

  const resultado = new Map<string, ResumenCantidadesAlimento>();
  for (const [nombre, aportes] of porAlimento) {
    resultado.set(nombre, totalesDeAportes(aportes));
  }
  return resultado;
}

function formatearMagnitud(
  cantidad: number,
  unidad: UnidadCantidad,
  alimento?: string
): string {
  if (unidad === 'g' || unidad === 'ml') {
    if (cantidad >= 1000) {
      const grande = Math.round((cantidad / 1000) * 1000) / 1000;
      // Solo cambia de unidad si la conversión es exacta.
      if (Math.abs(grande * 1000 - cantidad) < 1e-9) {
        return `${String(grande).replace('.', ',')} ${unidad === 'g' ? 'kg' : 'l'}`;
      }
    }
  }
  return formatearCantidad(cantidad, unidad, alimento);
}

export function formatearLineaCantidad(
  linea: LineaCantidadLista,
  alimento?: string
): string {
  return `${formatearMagnitud(linea.cantidad, linea.unidad, alimento)}${ETIQUETA_ESTADO[linea.estado]}`;
}

const ETIQUETA_ESTADO_COMPRA: Record<string, string> = {
  seco: ' (peso seco)',
  crudo: ' (peso crudo)',
  escurrido: ' (escurrido)',
  listo_para_consumir: ' (listo para consumir)',
  cocido: ' (peso cocido)',
  no_aplica: '',
};

// Texto de una línea de compra. Las conversiones y los redondeos hacia arriba llevan el signo ≈.
export function formatearLineaCompra(linea: LineaCompra, alimento?: string): string {
  if (linea.unidades) {
    const unidades = formatearCantidad(linea.unidades.cantidad, 'u', alimento);
    return `≈ ${unidades} (${String(linea.unidades.gramos).replace('.', ',')} g)`;
  }
  const magnitud = formatearMagnitud(linea.cantidad, linea.unidad, alimento);
  const etiqueta = linea.estadoPorConfirmar
    ? ' (estado por confirmar)'
    : (ETIQUETA_ESTADO_COMPRA[linea.estado] ?? '');
  return `${linea.aproximada ? '≈ ' : ''}${magnitud}${etiqueta}`;
}

/*
 * Descripción de un ítem tal como se guardó, en el estado de la receta. No aplica factores de rendimiento.
 */
export function describirCantidadOrigen(
  item: ItemLista
): DescripcionCantidadItem | null {
  const lineas = item.cantidades ?? [];
  const sinCantidad = item.preparacionesSinCantidad ?? 0;

  if (lineas.length === 0) {
    if (sinCantidad > 0) {
      return {
        texto: TEXTO_SIN_CANTIDAD,
        parcial: false,
        sinDatos: true,
        aclaracion: '',
      };
    }
    return null;
  }

  const texto = lineas
    .map((linea) => formatearLineaCantidad(linea, item.nombre))
    .join(' + ');
  const parcial = sinCantidad > 0;
  return {
    texto,
    parcial,
    sinDatos: false,
    aclaracion: parcial
      ? `Parcial: en ${sinCantidad} ${sinCantidad === 1 ? 'preparación' : 'preparaciones'} falta la cantidad.`
      : '',
  };
}

/*
 * Descripción de compra de un ítem. Es la que se muestra en Mi lista y la que se copia.
 * Convierte al estado de compra con los factores aprobados, consolida antes de redondear y redondea hacia arriba una sola vez.
 */
export function describirCantidadItem(
  item: ItemLista
): DescripcionCantidadItem | null {
  const lineas = lineasDeCompra(item);
  const sinCantidad = item.preparacionesSinCantidad ?? 0;

  if (lineas.length === 0) {
    if (sinCantidad > 0) {
      return { texto: TEXTO_SIN_CANTIDAD, parcial: false, sinDatos: true, aclaracion: '' };
    }
    return null;
  }

  const texto = lineas.map((linea) => formatearLineaCompra(linea, item.nombre)).join(' + ');
  const parcial = sinCantidad > 0;
  return {
    texto,
    parcial,
    sinDatos: false,
    aclaracion: parcial
      ? `Parcial: en ${sinCantidad} ${sinCantidad === 1 ? 'preparación' : 'preparaciones'} falta la cantidad.`
      : '',
  };
}

// Texto del ítem para la lista copiada. Devuelve cadena vacía si el ítem no tiene información de cantidad.
export function textoCantidadParaCopiar(item: ItemLista): string {
  const descripcion = describirCantidadItem(item);
  if (!descripcion) return '';
  if (descripcion.sinDatos) return 'cantidad por definir';
  return descripcion.parcial ? `${descripcion.texto} (parcial)` : descripcion.texto;
}

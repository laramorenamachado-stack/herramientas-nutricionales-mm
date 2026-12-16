import { COMPOSICIONES, DENSIDADES, PESO_UNIDAD } from '../data/v6/composicionV6';
import type {
  Composicion,
  EstadoAlimento,
  IngredienteDetalle,
  UnidadCantidad,
} from '../types';
import {
  buscarProducto,
  composicionesDeProductos,
  referenciaDeProducto,
  unidadBaseProducto,
  type ProductoPersonal,
} from './misProductos';

/*
 * V6.1. Personalización universal de ingredientes.
 *
 * Una sustitución reemplaza un ingrediente de una preparación por otro alimento del catálogo o por un producto de Mis productos.
 * Reglas:
 * - La sustitución solo vive en el dispositivo. No modifica el catálogo maestro ni las variantes.
 * - Se aplica sobre la lista efectiva de la preparación, es decir, después de la variante Sin TACC si corresponde.
 * - Por defecto conserva el gramaje aprobado del ingrediente original. No supone equivalencia nutricional ni culinaria.
 * - No convierte entre g y ml sin una densidad documentada ni entre unidades sin un peso por unidad documentado.
 * - No inventa datos. Si falta la composición, la línea queda sin dato y no vale cero.
 */

export const CLAVE_PERSONALIZACIONES = 'mm-personalizaciones';

export type DestinoSustitucion =
  | { tipo: 'catalogo'; alimento: string }
  | { tipo: 'mio'; id: string };

export interface SustitucionPersonalizada {
  codigo: string;
  original: string;
  destino: DestinoSustitucion;
  // Ajuste explícito de la persona. Sin él se conserva la cantidad aprobada del original.
  cantidad?: number;
  unidad?: UnidadCantidad;
}

export interface ContextoPersonalizacion {
  sustituciones: ReadonlyArray<SustitucionPersonalizada>;
  productos: ReadonlyArray<ProductoPersonal>;
}

export const CONTEXTO_VACIO: ContextoPersonalizacion = {
  sustituciones: [],
  productos: [],
};

export type MotivoInactiva =
  | 'original_ausente'
  | 'producto_inexistente'
  | 'destino_repetido'
  | 'sin_cambio';

export interface SustitucionAplicada {
  sustitucion: SustitucionPersonalizada;
  nombreDestino: string;
  tipoDestino: 'catalogo' | 'mio';
  // La cantidad que se usa no es la aprobada del original: la eligió la persona o falta definirla.
  cantidadExplicita: boolean;
  // La unidad del original no se puede usar con el destino sin conversión documentada, y la persona no indicó otra cantidad.
  cantidadPorDefinir: boolean;
  // No hay composición para este destino en el estado del original.
  sinComposicion: boolean;
}

export interface SustitucionInactiva {
  sustitucion: SustitucionPersonalizada;
  motivo: MotivoInactiva;
}

export interface ResultadoSustituciones {
  ingredientes: IngredienteDetalle[];
  alimentos: string[];
  aplicadas: SustitucionAplicada[];
  inactivas: SustitucionInactiva[];
}

export function hayPersonalizacion(
  ctx: ContextoPersonalizacion | undefined,
  codigo: string
): boolean {
  return Boolean(ctx && ctx.sustituciones.some((s) => s.codigo === codigo));
}

export function sustitucionesDeCodigo(
  ctx: ContextoPersonalizacion | undefined,
  codigo: string
): SustitucionPersonalizada[] {
  return ctx ? ctx.sustituciones.filter((s) => s.codigo === codigo) : [];
}

// Composiciones del catálogo más las de Mis productos, con la clave que usa el motor de nutrición.
export function composicionesConProductos(
  productos: ReadonlyArray<ProductoPersonal>
): Record<string, Composicion> {
  if (productos.length === 0) return COMPOSICIONES;
  return { ...COMPOSICIONES, ...composicionesDeProductos(productos) };
}

/*
 * Qué unidades se pueden usar con un destino sin inventar una conversión.
 * - Producto propio: la unidad de su tabla (g o ml).
 * - Catálogo: g siempre. ml solo con densidad documentada. u solo con peso por unidad documentado.
 */
export function unidadesPermitidas(
  destino: DestinoSustitucion,
  productos: ReadonlyArray<ProductoPersonal>
): UnidadCantidad[] {
  if (destino.tipo === 'mio') {
    const p = buscarProducto(productos, destino.id);
    return p ? [unidadBaseProducto(p)] : [];
  }
  const unidades: UnidadCantidad[] = ['g'];
  if (DENSIDADES[destino.alimento] !== undefined) unidades.push('ml');
  if (PESO_UNIDAD[destino.alimento] !== undefined) unidades.push('u');
  return unidades;
}

/*
 * Referencia de composición de un alimento del catálogo para el estado del original.
 * - Coincidencia exacta de estado: se usa.
 * - Si todas las composiciones del alimento son «no_aplica» (no distingue estados), se usa esa.
 * - Si no, no hay referencia: la línea queda sin dato y se avisa. No se toma la composición de otro estado.
 */
export function referenciaCatalogoParaEstado(
  alimento: string,
  estadoOriginal: EstadoAlimento
): { referencia?: string; estado: EstadoAlimento } {
  const candidatas = Object.entries(COMPOSICIONES).filter(
    ([, c]) => c.alimento === alimento
  );
  const exacta = candidatas.find(([, c]) => (c.estado ?? 'no_aplica') === estadoOriginal);
  if (exacta) return { referencia: exacta[0], estado: estadoOriginal };
  const sinEstados =
    candidatas.length > 0 && candidatas.every(([, c]) => (c.estado ?? 'no_aplica') === 'no_aplica');
  if (sinEstados) return { referencia: candidatas[0][0], estado: 'no_aplica' };
  return { estado: estadoOriginal };
}

interface DestinoResuelto {
  nombre: string;
  tipo: 'catalogo' | 'mio';
  producto?: ProductoPersonal;
}

function resolverDestino(
  destino: DestinoSustitucion,
  productos: ReadonlyArray<ProductoPersonal>
): DestinoResuelto | null {
  if (destino.tipo === 'catalogo') {
    return { nombre: destino.alimento, tipo: 'catalogo' };
  }
  const producto = buscarProducto(productos, destino.id);
  return producto ? { nombre: producto.nombre, tipo: 'mio', producto } : null;
}

/*
 * Aplica las sustituciones de una preparación a su lista efectiva de ingredientes.
 * - Reemplaza la fila del original. No la duplica y conserva el orden.
 * - Una sustitución sin original en la lista, con un producto borrado, hacia un alimento que ya está en la preparación o hacia el mismo alimento queda inactiva y no cambia nada.
 */
export function aplicarSustituciones(
  codigo: string,
  ingredientes: IngredienteDetalle[],
  alimentos: string[],
  ctx: ContextoPersonalizacion | undefined
): ResultadoSustituciones {
  const propias = sustitucionesDeCodigo(ctx, codigo);
  if (!ctx || propias.length === 0) {
    return { ingredientes, alimentos, aplicadas: [], inactivas: [] };
  }

  let filas = ingredientes.map((f) => ({ ...f }));
  let nombres = [...alimentos];
  const aplicadas: SustitucionAplicada[] = [];
  const inactivas: SustitucionInactiva[] = [];

  for (const s of propias) {
    const destino = resolverDestino(s.destino, ctx.productos);
    if (!destino) {
      inactivas.push({ sustitucion: s, motivo: 'producto_inexistente' });
      continue;
    }
    if (destino.nombre === s.original) {
      inactivas.push({ sustitucion: s, motivo: 'sin_cambio' });
      continue;
    }
    const origen = filas.filter((f) => f.alimento === s.original);
    if (origen.length === 0 && !nombres.includes(s.original)) {
      inactivas.push({ sustitucion: s, motivo: 'original_ausente' });
      continue;
    }
    if (nombres.includes(destino.nombre) || filas.some((f) => f.alimento === destino.nombre)) {
      inactivas.push({ sustitucion: s, motivo: 'destino_repetido' });
      continue;
    }

    const permitidas = unidadesPermitidas(s.destino, ctx.productos);
    const fila0 = origen[0];
    const unidadExplicita =
      s.unidad !== undefined && permitidas.includes(s.unidad) ? s.unidad : undefined;
    const cantidadExplicitaValida =
      s.cantidad !== undefined && Number.isFinite(s.cantidad) && s.cantidad > 0;
    const explicita = cantidadExplicitaValida && unidadExplicita !== undefined;

    let cantidad = 0;
    let unidad: UnidadCantidad = 'g';
    let aprobada = false;
    let cantidadPorDefinir = false;
    // Sin fila de ingrediente en el original (no tenía cantidad cargada) y sin cantidad explícita no se crea una fila.
    let creaFila = true;

    if (explicita) {
      cantidad = s.cantidad as number;
      unidad = unidadExplicita as UnidadCantidad;
      aprobada = true;
    } else if (fila0 && permitidas.includes(fila0.unidad)) {
      cantidad = fila0.cantidad;
      unidad = fila0.unidad;
      aprobada = fila0.cantidadAprobada === true;
    } else if (fila0) {
      // Sin conversión documentada: la cantidad queda por definir y no entra en el cálculo nutricional.
      cantidad = fila0.cantidad;
      unidad = fila0.unidad;
      aprobada = false;
      cantidadPorDefinir = true;
    } else {
      creaFila = false;
    }

    const estadoOriginal: EstadoAlimento = fila0?.estado ?? 'no_aplica';
    let referencia: string | undefined;
    let estado: EstadoAlimento;
    if (destino.tipo === 'mio' && destino.producto) {
      referencia = referenciaDeProducto(destino.producto.id);
      estado = 'no_aplica';
    } else {
      const r = referenciaCatalogoParaEstado(destino.nombre, estadoOriginal);
      referencia = r.referencia;
      estado = r.estado;
    }

    const nueva: IngredienteDetalle = {
      alimento: destino.nombre,
      cantidad,
      unidad,
      estado,
      rendimientoRevisado: false,
      cantidadAprobada: aprobada,
      ...(referencia ? { referenciaComposicion: referencia } : {}),
    };

    if (creaFila) {
      // Reemplaza la primera fila del original y retira las demás filas del mismo alimento.
      let colocada = false;
      filas = filas.flatMap((f) => {
        if (f.alimento !== s.original) return [f];
        if (colocada) return [];
        colocada = true;
        return [nueva];
      });
      if (!colocada) filas.push(nueva);
    } else {
      filas = filas.filter((f) => f.alimento !== s.original);
    }
    nombres = Array.from(
      new Set(nombres.map((n) => (n === s.original ? destino.nombre : n)))
    );

    aplicadas.push({
      sustitucion: s,
      nombreDestino: destino.nombre,
      tipoDestino: destino.tipo,
      cantidadExplicita: explicita,
      cantidadPorDefinir,
      sinComposicion: referencia === undefined,
    });
  }

  return { ingredientes: filas, alimentos: nombres, aplicadas, inactivas };
}

// Reemplaza nombres de alimentos según las sustituciones activas. Misma regla de activación que aplicarSustituciones.
export function aplicarSustitucionesANombres(
  codigo: string,
  nombres: string[],
  ctx: ContextoPersonalizacion | undefined
): { nombres: string[]; reemplazos: Map<string, { original: string; tipo: 'catalogo' | 'mio' }> } {
  const reemplazos = new Map<string, { original: string; tipo: 'catalogo' | 'mio' }>();
  if (!ctx || !sustitucionesDeCodigo(ctx, codigo).length) return { nombres, reemplazos };
  const resultado = aplicarSustituciones(codigo, [], nombres, ctx);
  for (const a of resultado.aplicadas) {
    reemplazos.set(a.nombreDestino, {
      original: a.sustitucion.original,
      tipo: a.tipoDestino,
    });
  }
  return { nombres: resultado.alimentos, reemplazos };
}

/*
 * Altas, cambios y bajas de sustituciones. Una preparación y un original tienen como máximo una sustitución.
 */
export function guardarSustitucion(
  sustituciones: ReadonlyArray<SustitucionPersonalizada>,
  nueva: SustitucionPersonalizada
): SustitucionPersonalizada[] {
  const sinPrevia = sustituciones.filter(
    (s) => !(s.codigo === nueva.codigo && s.original === nueva.original)
  );
  const limpia: SustitucionPersonalizada = {
    codigo: nueva.codigo,
    original: nueva.original,
    destino: { ...nueva.destino },
    ...(nueva.cantidad !== undefined && nueva.unidad !== undefined
      ? { cantidad: nueva.cantidad, unidad: nueva.unidad }
      : {}),
  };
  return [...sinPrevia, limpia];
}

export function quitarSustitucion(
  sustituciones: ReadonlyArray<SustitucionPersonalizada>,
  codigo: string,
  original: string
): SustitucionPersonalizada[] {
  return sustituciones.filter((s) => !(s.codigo === codigo && s.original === original));
}

// Restaura la preparación original: quita todas las sustituciones de ese código.
export function restablecerPreparacion(
  sustituciones: ReadonlyArray<SustitucionPersonalizada>,
  codigo: string
): SustitucionPersonalizada[] {
  return sustituciones.filter((s) => s.codigo !== codigo);
}

// Al borrar un producto se quitan las sustituciones que lo usaban. Devuelve también los códigos de las preparaciones afectadas.
export function quitarSustitucionesDeProducto(
  sustituciones: ReadonlyArray<SustitucionPersonalizada>,
  idProducto: string
): { sustituciones: SustitucionPersonalizada[]; codigosAfectados: string[] } {
  const afectadas = sustituciones.filter(
    (s) => s.destino.tipo === 'mio' && s.destino.id === idProducto
  );
  return {
    sustituciones: sustituciones.filter((s) => !afectadas.includes(s)),
    codigosAfectados: Array.from(new Set(afectadas.map((s) => s.codigo))),
  };
}

// V6.1.1. Preparaciones personalizadas que usan un producto propio. Sirve para advertir antes de eliminarlo.
export function codigosQueUsanProducto(
  sustituciones: ReadonlyArray<SustitucionPersonalizada>,
  idProducto: string
): string[] {
  return quitarSustitucionesDeProducto(sustituciones, idProducto).codigosAfectados;
}

export function codigosPersonalizados(
  sustituciones: ReadonlyArray<SustitucionPersonalizada>
): string[] {
  return Array.from(new Set(sustituciones.map((s) => s.codigo)));
}

const UNIDADES_VALIDAS: UnidadCantidad[] = ['g', 'ml', 'u'];

export function esSustitucionValida(valor: unknown): valor is SustitucionPersonalizada {
  if (typeof valor !== 'object' || valor === null) return false;
  const s = valor as Record<string, unknown>;
  if (typeof s.codigo !== 'string' || s.codigo === '') return false;
  if (typeof s.original !== 'string' || s.original === '') return false;
  const d = s.destino as Record<string, unknown> | undefined;
  if (typeof d !== 'object' || d === null) return false;
  if (d.tipo === 'catalogo') {
    if (typeof d.alimento !== 'string' || d.alimento === '') return false;
  } else if (d.tipo === 'mio') {
    if (typeof d.id !== 'string' || d.id === '') return false;
  } else {
    return false;
  }
  const hayCantidad = s.cantidad !== undefined || s.unidad !== undefined;
  if (hayCantidad) {
    if (typeof s.cantidad !== 'number' || !Number.isFinite(s.cantidad) || s.cantidad <= 0) return false;
    if (!UNIDADES_VALIDAS.includes(s.unidad as UnidadCantidad)) return false;
  }
  return true;
}

export function esSustitucionesValido(valor: unknown): valor is SustitucionPersonalizada[] {
  if (!Array.isArray(valor) || valor.length > 2000) return false;
  if (!valor.every(esSustitucionValida)) return false;
  const claves = new Set(valor.map((s) => `${s.codigo}|${s.original}`));
  return claves.size === valor.length;
}

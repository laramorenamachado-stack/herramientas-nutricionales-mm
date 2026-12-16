import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import {
  COMIDAS_ORDEN,
  cumpleEnfoques,
  esAlimentoConocido,
  obtenerAlimentoInfo,
  resolverAlimentosPreparacion,
} from '../data/datosNutricion';
import type {
  AporteLista,
  Comida,
  Enfoque,
  ItemLista,
  Preparacion,
} from '../types';
import { calcularAportesPreparacion, itemConAportes } from './cantidadesLista';
import type { ContextoPersonalizacion } from './personalizacion';

export interface ParametrosGenerarLista {
  preparacionesElegidas: string[];
  comidasElegidas: Comida[];
  enfoques: Enfoque[];
  alimentosEnCasa: string[];
  listaActual: ItemLista[];
  // Si es true, agrega a cada ítem los totales de compra para 1 persona. Por defecto no agrega nada.
  calcularCantidades?: boolean;
  // V6.1. Sustituciones de la persona y Mis productos. Sin este dato la lista se genera igual que en V6.
  personalizacion?: ContextoPersonalizacion;
}

/*
 * Limitaciones conocidas y aceptadas. 1) Un ítem que el usuario puso en Comprar a mano y que sigue tildado en Mis alimentos vuelve a Ya lo tengo al regenerar. 2) Un ítem que quedó en Ya lo tengo porque estaba en Mis alimentos sigue en Ya lo tengo si el usuario lo destilda después en Mis alimentos. Distinguir el origen del estado exige un campo nuevo y no entra en V5.1.
 */
export function reconciliarConMisAlimentos(
  lista: ItemLista[],
  alimentosEnCasa: string[]
): ItemLista[] {
  const setEnCasa = new Set(alimentosEnCasa);
  return lista.map((item) => {
    const copia: ItemLista = {
      ...item,
      comidas: [...item.comidas],
    };
    if (copia.estado === 'comprar' && setEnCasa.has(copia.nombre)) {
      copia.estado = 'tengo';
    }
    return copia;
  });
}

export function quitarItemDeLista(
  lista: ItemLista[],
  nombre: string
): ItemLista[] {
  return lista
    .filter((item) => item.nombre !== nombre)
    .map((item) => ({
      ...item,
      comidas: [...item.comidas],
    }));
}

export function generarListaDesdePlanificar({
  preparacionesElegidas,
  comidasElegidas,
  enfoques,
  alimentosEnCasa,
  listaActual,
  calcularCantidades = false,
  personalizacion,
}: ParametrosGenerarLista): ItemLista[] {
  const setEnCasa = new Set(alimentosEnCasa);
  const estadoPrevioPorNombre = new Map<string, 'comprar' | 'tengo'>(
    listaActual.map((item) => [item.nombre, item.estado])
  );
  // UX07. Los ítems que la persona marcó comprando conservan la marca al regenerar la lista.
  const marcadosEnCompraPrevios = new Set<string>(
    listaActual
      .filter((item) => item.estado === 'tengo' && item.marcadoEnCompra === true)
      .map((item) => item.nombre)
  );
  const mapa = new Map<string, ItemLista>();

  const catalogoActivo = obtenerCatalogoActivo();
  const preparacionesIncluidas: Preparacion[] = [];

  for (const codigo of new Set(preparacionesElegidas)) {
    const prep = catalogoActivo.find((p) => p.codigo === codigo);
    if (!prep) continue;
    // V6.1.1. Una preparación elegida que deja de cumplir un enfoque por los cambios de la persona se conserva en la lista.
    if (
      !comidasElegidas.includes(prep.comida) ||
      !(
        cumpleEnfoques(prep, enfoques, personalizacion) ||
        cumpleEnfoques(prep, enfoques)
      )
    ) {
      continue;
    }

    preparacionesIncluidas.push(prep);
    const resueltos = resolverAlimentosPreparacion(prep, enfoques, personalizacion);
    for (const al of resueltos) {
      const existente = mapa.get(al.nombre);
      if (existente) {
        if (!existente.comidas.includes(prep.comida)) {
          existente.comidas = COMIDAS_ORDEN.filter(
            (c) => existente.comidas.includes(c) || c === prep.comida
          );
        }
      } else {
        const estadoPrevio = estadoPrevioPorNombre.get(al.nombre);
        const estado =
          estadoPrevio === 'tengo' || setEnCasa.has(al.nombre)
            ? 'tengo'
            : 'comprar';
        mapa.set(al.nombre, {
          nombre: al.nombre,
          categoria: al.info.categoria,
          estado,
          comidas: [prep.comida],
          ...(estado === 'tengo' && marcadosEnCompraPrevios.has(al.nombre)
            ? { marcadoEnCompra: true }
            : {}),
        });
      }
    }
  }

  // Items que Cocinar dejó y que la regeneración conserva (solo con cantidades activas).
  const itemsConservados: ItemLista[] = [];

  if (calcularCantidades) {
    const codigosPlanificados = new Set(preparacionesIncluidas.map((p) => p.codigo));

    // Cada preparación elegida deja un aporte de origen planificar. Los totales del ítem se derivan de esos aportes.
    const aportesPorAlimento = new Map<string, AporteLista[]>();
    for (const prep of preparacionesIncluidas) {
      for (const [nombre, aporte] of calcularAportesPreparacion(prep, enfoques, personalizacion)) {
        const aportes = aportesPorAlimento.get(nombre) ?? [];
        aportes.push({ codigo: prep.codigo, origen: 'planificar', ...aporte });
        aportesPorAlimento.set(nombre, aportes);
      }
    }

    // P2. Los aportes de Cocinar sobreviven a la regeneración. P1. Si la preparación ya entra por Planificar, su aporte de Cocinar se descarta para no duplicar la porción.
    const cocinarPorNombre = new Map<string, AporteLista[]>();
    for (const item of listaActual) {
      const retenidos = (item.aportes ?? []).filter(
        (a) => a.origen === 'cocinar' && !codigosPlanificados.has(a.codigo)
      );
      if (retenidos.length > 0) cocinarPorNombre.set(item.nombre, retenidos);
    }

    for (const [nombre, item] of Array.from(mapa)) {
      const aportes = [
        ...(aportesPorAlimento.get(nombre) ?? []),
        ...(cocinarPorNombre.get(nombre) ?? []),
      ];
      if (aportes.length > 0) mapa.set(nombre, itemConAportes(item, aportes));
    }

    // P3. Un ítem que no entra por el plan se conserva si es manual, si conserva algún aporte de Cocinar o si nació en Cocinar sin aportes (comidas vacías). Se retira solo si todos sus aportes quedaron obsoletos.
    for (const item of listaActual) {
      if (mapa.has(item.nombre) || !esAlimentoConocido(item.nombre)) continue;
      const retenidos = cocinarPorNombre.get(item.nombre) ?? [];
      const sinAportesPrevios = (item.aportes ?? []).length === 0;
      const nacioEnCocinar = item.comidas.length === 0;
      if (item.manual === true || retenidos.length > 0) {
        itemsConservados.push(
          retenidos.length > 0 ? itemConAportes(item, retenidos) : itemConAportes(item, [])
        );
      } else if (nacioEnCocinar && sinAportesPrevios) {
        itemsConservados.push({ ...item, comidas: [...item.comidas] });
      }
    }
  }

  const noReconocidos = listaActual
    .filter((item) => !esAlimentoConocido(item.nombre) && !mapa.has(item.nombre))
    .map((item) => ({
      ...item,
      comidas: [...item.comidas],
    }));

  return [...Array.from(mapa.values()), ...itemsConservados, ...noReconocidos];
}

export function agregarFaltantesALista(
  listaActual: ItemLista[],
  faltantes: string[],
  alimentosEnCasa: string[]
): ItemLista[] {
  const reconciliada = reconciliarConMisAlimentos(listaActual, alimentosEnCasa);
  const mapa = new Map<string, ItemLista>(
    reconciliada.map((item) => [item.nombre, item])
  );

  for (const nombre of faltantes) {
    if (mapa.has(nombre)) {
      continue;
    }
    const info = obtenerAlimentoInfo(nombre);
    mapa.set(nombre, {
      nombre,
      categoria: info.categoria,
      estado: 'comprar',
      comidas: [],
    });
  }

  return Array.from(mapa.values());
}

export interface ParametrosAgregarFaltantesConAportes {
  listaActual: ItemLista[];
  faltantes: string[];
  alimentosEnCasa: string[];
  // Preparación que el usuario decidió cocinar. Solo esta preparación deja aportes.
  codigoPreparacion: string;
  enfoques: Enfoque[];
  // P1 (aprobado). Una preparación que ya aporta desde Planificar no vuelve a aportar desde Cocinar: una porción por preparación. Solo se desactiva en pruebas.
  unaPorcionPorCodigo?: boolean;
  // V6.1. Sustituciones de la persona y Mis productos.
  personalizacion?: ContextoPersonalizacion;
}

/*
 * Igual que agregarFaltantesALista, y además deja en cada alimento faltante el aporte de la preparación elegida en Cocinar.
 * - Idempotente: el aporte se identifica por preparación y origen cocinar. Repetir la acción reemplaza ese aporte y no suma de nuevo.
 * - No toca los aportes de otras preparaciones ni los de origen planificar.
 * - Si cambian los enfoques, retira el aporte de esta preparación de los alimentos que ya no corresponden. El ítem se retira de la lista solo si quedó sin aportes, no es manual y no viene de Planificar.
 * - Si la preparación ya aporta desde Planificar, no suma una segunda porción (P1).
 * - No cambia el estado Comprar o Ya lo tengo de los ítems existentes.
 */
export function agregarFaltantesConAportes({
  listaActual,
  faltantes,
  alimentosEnCasa,
  codigoPreparacion,
  enfoques,
  unaPorcionPorCodigo = true,
  personalizacion,
}: ParametrosAgregarFaltantesConAportes): ItemLista[] {
  const base = agregarFaltantesALista(listaActual, faltantes, alimentosEnCasa);
  const prep = obtenerCatalogoActivo().find((p) => p.codigo === codigoPreparacion);
  if (!prep) return base;

  const aportesPrep = calcularAportesPreparacion(prep, enfoques, personalizacion);
  const faltantesSet = new Set(faltantes);
  const yaPlanificada =
    unaPorcionPorCodigo &&
    base.some((item) =>
      (item.aportes ?? []).some(
        (a) => a.codigo === codigoPreparacion && a.origen === 'planificar'
      )
    );

  const resultado: ItemLista[] = [];
  for (const item of base) {
    const previos = item.aportes ?? [];
    const sinEste = previos.filter(
      (a) => !(a.codigo === codigoPreparacion && a.origen === 'cocinar')
    );
    const nuevo = aportesPrep.get(item.nombre);
    const agrega = faltantesSet.has(item.nombre) && !yaPlanificada && nuevo !== undefined;

    if (!agrega && sinEste.length === previos.length) {
      resultado.push(item);
      continue;
    }
    const aportes: AporteLista[] = [...sinEste];
    if (agrega) {
      aportes.push({ codigo: codigoPreparacion, origen: 'cocinar', ...nuevo });
    }
    // P3. Si el aporte de esta preparación quedó obsoleto (cambió el enfoque), el ítem no tiene otros aportes, no es manual y no nació en Planificar, se retira.
    const obsoleto =
      !agrega &&
      aportes.length === 0 &&
      item.manual !== true &&
      item.comidas.length === 0 &&
      !faltantesSet.has(item.nombre);
    if (obsoleto) continue;
    resultado.push(itemConAportes(item, aportes));
  }
  return resultado;
}

export function alternarEstadoItemLista(
  listaActual: ItemLista[],
  nombre: string
): ItemLista[] {
  return listaActual.map((item): ItemLista => {
    if (item.nombre !== nombre) return item;
    // En la vista general, Ya lo tengo significa que la persona ya lo tenía. Por eso no queda marcado como comprado.
    const { marcadoEnCompra: _marca, ...resto } = item;
    return {
      ...resto,
      comidas: [...item.comidas],
      estado: item.estado === 'comprar' ? 'tengo' : 'comprar',
    };
  });
}

/*
 * UX07. Vista Lista de compras.
 * Un ítem pertenece a la lista de compras si está pendiente o si la persona lo marcó mientras compraba.
 * Los ítems que ya tenía antes de comprar (Ya lo tengo sin marca) no figuran. Marcar y desmarcar no cambia el orden ni la pertenencia.
 */
export function esItemDeCompra(item: ItemLista): boolean {
  return item.estado === 'comprar' || item.marcadoEnCompra === true;
}

export function itemsListaCompra(lista: ItemLista[]): ItemLista[] {
  return lista.filter(esItemDeCompra);
}

export function estaMarcadoEnCompra(item: ItemLista): boolean {
  return item.estado === 'tengo' && item.marcadoEnCompra === true;
}

export function alternarMarcaCompra(
  listaActual: ItemLista[],
  nombre: string
): ItemLista[] {
  return listaActual.map((item): ItemLista => {
    if (item.nombre !== nombre || !esItemDeCompra(item)) return item;
    if (estaMarcadoEnCompra(item)) {
      const { marcadoEnCompra: _marca, ...resto } = item;
      return { ...resto, comidas: [...item.comidas], estado: 'comprar' };
    }
    return {
      ...item,
      comidas: [...item.comidas],
      estado: 'tengo',
      marcadoEnCompra: true,
    };
  });
}

export interface ResumenProgreso {
  total: number;
  pendientes: number;
  marcados: number;
  porcentaje: number;
}

function resumir(total: number, marcados: number): ResumenProgreso {
  return {
    total,
    pendientes: total - marcados,
    marcados,
    porcentaje: total > 0 ? Math.round((marcados / total) * 100) : 0,
  };
}

// Vista general: cuenta todos los ítems. Disponibles son los que están en Ya lo tengo.
export function resumenListaGeneral(lista: ItemLista[]): ResumenProgreso {
  return resumir(
    lista.length,
    lista.filter((item) => item.estado === 'tengo').length
  );
}

// Lista de compras: cuenta solo los ítems de compra. Marcados son los que se tacharon comprando.
export function resumenListaCompra(lista: ItemLista[]): ResumenProgreso {
  const compra = itemsListaCompra(lista);
  return resumir(compra.length, compra.filter(estaMarcadoEnCompra).length);
}

export interface ParametrosResincronizar {
  listaActual: ItemLista[];
  // Preparaciones cuyas sustituciones cambiaron (alta, cambio, baja, restablecimiento o producto borrado).
  codigos: string[];
  enfoquesPlanificar: Enfoque[];
  enfoquesCocinar: Enfoque[];
  alimentosEnCasa: string[];
  personalizacion: ContextoPersonalizacion;
}

/*
 * V6.1. Ajusta una lista ya generada cuando cambia la personalización de una preparación.
 * - Solo toca las preparaciones indicadas y solo los aportes que esa preparación ya tenía en la lista (origen planificar o cocinar).
 * - Quita los aportes anteriores y deja los nuevos, así no quedan aportes obsoletos del alimento original ni duplicados.
 * - Conserva el estado Comprar o Ya lo tengo y la marca de compra de todos los ítems que siguen en la lista.
 * - Un ítem que se queda sin aportes y no es manual se retira. Un alimento nuevo entra en Comprar, salvo que la persona ya lo tenga.
 * - Cocinar agrega solo lo que falta: un alimento nuevo de esa preparación entra únicamente si no está en Mis alimentos.
 * - Sin aportes (cantidades apagadas) no hay nada que ajustar y la lista queda igual hasta que se regenere.
 */
export function resincronizarListaPorPersonalizacion({
  listaActual,
  codigos,
  enfoquesPlanificar,
  enfoquesCocinar,
  alimentosEnCasa,
  personalizacion,
}: ParametrosResincronizar): ItemLista[] {
  const catalogo = obtenerCatalogoActivo();
  const setEnCasa = new Set(alimentosEnCasa);
  let lista = listaActual.map((item) => ({ ...item, comidas: [...item.comidas] }));

  for (const codigo of new Set(codigos)) {
    const origenes = new Set<'planificar' | 'cocinar'>();
    for (const item of lista) {
      for (const a of item.aportes ?? []) {
        if (a.codigo === codigo) origenes.add(a.origen);
      }
    }
    if (origenes.size === 0) continue;
    const prep = catalogo.find((p) => p.codigo === codigo);
    if (!prep) continue;

    const nuevosPorOrigen = new Map<'planificar' | 'cocinar', ReturnType<typeof calcularAportesPreparacion>>();
    for (const origen of origenes) {
      nuevosPorOrigen.set(
        origen,
        calcularAportesPreparacion(
          prep,
          origen === 'planificar' ? enfoquesPlanificar : enfoquesCocinar,
          personalizacion
        )
      );
    }

    const nombresConAporteAnterior = new Set<string>();
    const tocados = new Set<string>();
    const mapa = new Map<string, ItemLista>();
    for (const item of lista) {
      const previos = item.aportes ?? [];
      const tenia = previos.some((a) => a.codigo === codigo);
      if (tenia) nombresConAporteAnterior.add(item.nombre);
      mapa.set(item.nombre, item);
    }

    // 1. Quitar los aportes anteriores de la preparación.
    for (const nombre of nombresConAporteAnterior) {
      const item = mapa.get(nombre) as ItemLista;
      const resto = (item.aportes ?? []).filter((a) => a.codigo !== codigo);
      mapa.set(nombre, itemConAportes(item, resto));
    }

    // 2. Agregar los aportes nuevos por origen.
    for (const [origen, nuevos] of nuevosPorOrigen) {
      for (const [nombre, aporte] of nuevos) {
        const existente = mapa.get(nombre);
        // Cocinar agrega solo lo que falta. Un alimento que ya tenía aporte de esta preparación sigue.
        if (
          origen === 'cocinar' &&
          !nombresConAporteAnterior.has(nombre) &&
          setEnCasa.has(nombre)
        ) {
          continue;
        }
        const base: ItemLista =
          existente ?? {
            nombre,
            categoria: obtenerAlimentoInfo(nombre).categoria,
            estado: setEnCasa.has(nombre) ? 'tengo' : 'comprar',
            comidas: origen === 'planificar' ? [prep.comida] : [],
          };
        const conAporte = itemConAportes(base, [
          ...(base.aportes ?? []),
          { codigo, origen, ...aporte },
        ]);
        mapa.set(nombre, conAporte);
        tocados.add(nombre);
      }
    }

    // 3. Retirar lo que quedó sin aportes y recalcular las comidas de lo que viene de Planificar.
    const resultado: ItemLista[] = [];
    const comidaPorCodigo = new Map(catalogo.map((p) => [p.codigo, p.comida]));
    for (const item of mapa.values()) {
      const afectado = nombresConAporteAnterior.has(item.nombre) || tocados.has(item.nombre);
      if (!afectado) {
        resultado.push(item);
        continue;
      }
      const aportes = item.aportes ?? [];
      if (aportes.length === 0 && item.manual !== true) continue;
      const delPlan = aportes.filter((a) => a.origen === 'planificar');
      if (delPlan.length > 0) {
        const comidas = new Set(
          delPlan.map((a) => comidaPorCodigo.get(a.codigo)).filter((c): c is Comida => c !== undefined)
        );
        resultado.push({ ...item, comidas: COMIDAS_ORDEN.filter((c) => comidas.has(c)) });
      } else {
        resultado.push(item);
      }
    }
    lista = resultado;
  }
  return lista;
}

import { USAR_CATALOGO_REVISION } from '../config/flags';
import {
  COMIDAS_ORDEN,
  esAlimentoConocido,
  obtenerAlimentoInfo,
} from '../data/datosNutricion';
import { RENOMBRES } from '../data/v6/alimentosV6';
import type { AporteLista, Comida, ItemLista } from '../types';
import {
  claveAporte,
  itemConAportes,
  totalesDeAportes,
} from './cantidadesLista';

const MAPA_RENOMBRES = new Map<string, string>(
  RENOMBRES.map((r) => [r.nombreAnterior, r.nombreNuevo])
);

export function aplicarRenombres(nombre: string): string {
  return MAPA_RENOMBRES.get(nombre) ?? nombre;
}

function unirComidas(a: Comida[], b: Comida[]): Comida[] {
  const conjunto = new Set<Comida>([...a, ...b]);
  const ordenadas = COMIDAS_ORDEN.filter((c) => conjunto.has(c));
  for (const c of conjunto) {
    if (!ordenadas.includes(c)) {
      ordenadas.push(c);
    }
  }
  return ordenadas;
}

function clonarItem(item: ItemLista): ItemLista {
  return {
    ...item,
    comidas: [...item.comidas],
  };
}

/*
 * Conserva las cantidades de los ítems que se fusionan bajo un mismo nombre.
 * - Con aportes: une los aportes de todos los ítems. Si dos aportes tienen la misma preparación y el mismo origen, suma sus cantidades y marca sin cantidad si alguno lo estaba. Los totales se derivan de los aportes.
 * - Sin aportes: suma los totales por unidad y estado y suma las preparaciones sin cantidad.
 * Nunca mezcla unidades ni estados.
 */
function fusionarCantidades(base: ItemLista, origen: ItemLista[]): ItemLista {
  const conDatos = origen.filter(
    (item) =>
      (item.cantidades?.length ?? 0) > 0 ||
      (item.preparacionesSinCantidad ?? 0) > 0 ||
      (item.aportes?.length ?? 0) > 0
  );
  if (conDatos.length === 0) return base;

  if (conDatos.every((item) => (item.aportes?.length ?? 0) > 0)) {
    const porClave = new Map<string, AporteLista>();
    for (const item of conDatos) {
      for (const aporte of item.aportes ?? []) {
        const clave = claveAporte(aporte);
        const previo = porClave.get(clave);
        porClave.set(
          clave,
          previo
            ? {
                ...previo,
                cantidades: totalesDeAportes([previo, aporte]).cantidades,
                sinCantidad: previo.sinCantidad || aporte.sinCantidad,
              }
            : aporte
        );
      }
    }
    return itemConAportes(base, Array.from(porClave.values()));
  }

  const totales = totalesDeAportes(
    conDatos.map((item) => ({
      cantidades: item.cantidades ?? [],
      sinCantidad: false,
    }))
  );
  const sinCantidad = conDatos.reduce(
    (suma, item) => suma + (item.preparacionesSinCantidad ?? 0),
    0
  );
  const fusionado: ItemLista = { ...base };
  if (totales.cantidades.length > 0) fusionado.cantidades = totales.cantidades;
  if (sinCantidad > 0) fusionado.preparacionesSinCantidad = sinCantidad;
  return fusionado;
}

export function migrarNombresGuardados(
  lista: ItemLista[],
  alimentosEnCasa: string[]
): { lista: ItemLista[]; alimentosEnCasa: string[] } {
  if (!USAR_CATALOGO_REVISION) {
    return {
      lista: lista.map(clonarItem),
      alimentosEnCasa: [...alimentosEnCasa],
    };
  }

  const agrupados = new Map<string, ItemLista[]>();
  for (const item of lista) {
    const nombreNuevo = aplicarRenombres(item.nombre);
    const grupo = agrupados.get(nombreNuevo);
    if (grupo) {
      grupo.push(item);
    } else {
      agrupados.set(nombreNuevo, [item]);
    }
  }

  const listaMigrada: ItemLista[] = [];
  for (const [nombreFinal, origen] of agrupados.entries()) {
    const categoria = esAlimentoConocido(nombreFinal)
      ? obtenerAlimentoInfo(nombreFinal).categoria
      : origen[0].categoria;

    if (origen.length === 1) {
      const unico = origen[0];
      const copia: ItemLista = {
        ...unico,
        nombre: nombreFinal,
        categoria,
        comidas: [...unico.comidas],
      };
      listaMigrada.push(copia);
    } else {
      const estado = origen.every((item) => item.estado === 'tengo')
        ? 'tengo'
        : 'comprar';
      let comidas: Comida[] = [];
      for (const item of origen) {
        comidas = unirComidas(comidas, item.comidas);
      }
      // El ítem fusionado conserva la marca de compra si quedó en Ya lo tengo y alguno de sus orígenes se marcó comprando.
      const marcadoEnCompra =
        estado === 'tengo' && origen.some((item) => item.marcadoEnCompra === true);
      listaMigrada.push(
        fusionarCantidades(
          {
            nombre: nombreFinal,
            categoria,
            estado,
            comidas,
            ...(marcadoEnCompra ? { marcadoEnCompra: true } : {}),
          },
          origen
        )
      );
    }
  }

  const enCasaSet = new Set<string>();
  const enCasaMigrados: string[] = [];
  for (const nombre of alimentosEnCasa) {
    const renombrado = aplicarRenombres(nombre);
    if (!enCasaSet.has(renombrado)) {
      enCasaSet.add(renombrado);
      enCasaMigrados.push(renombrado);
    }
  }

  return {
    lista: listaMigrada,
    alimentosEnCasa: enCasaMigrados,
  };
}

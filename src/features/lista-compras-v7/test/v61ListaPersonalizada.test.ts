import { describe, expect, it, vi } from 'vitest';

vi.mock('../config/flags', () => ({
  MOSTRAR_CANTIDADES_EN_DETALLE: true,
  MOSTRAR_CANTIDADES_EN_LISTA: true,
  MOSTRAR_COPIAR_PENDIENTES: true,
  MOSTRAR_MARCAS_REFERENCIA: true,
  MOSTRAR_NUTRICION_EN_DETALLE: true,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: true,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1,
}));

import { registrarProductosPersonales } from '../data/datosNutricion';
import {
  agregarFaltantesConAportes,
  alternarEstadoItemLista,
  alternarMarcaCompra,
  generarListaDesdePlanificar,
  resincronizarListaPorPersonalizacion,
} from '../lib/lista';
import {
  agregarProducto,
  borradorVacio,
  validarBorradorProducto,
  type BorradorProducto,
  type ProductoPersonal,
} from '../lib/misProductos';
import {
  CONTEXTO_VACIO,
  quitarSustitucionesDeProducto,
  type ContextoPersonalizacion,
  type SustitucionPersonalizada,
} from '../lib/personalizacion';
import type { Comida, Enfoque, ItemLista } from '../types';

function producto(cambios: Partial<BorradorProducto>, existentes: ProductoPersonal[] = []): ProductoPersonal[] {
  const r = validarBorradorProducto(
    { ...borradorVacio(), nombre: 'Queso untable casero', categoria: 'Lácteos', energia: '200', proteinas: '10', hidratos: '5', grasas: '16', origenAnimal: 'ninguno', ...cambios },
    { nombresCatalogo: [], productosExistentes: existentes }
  );
  expect(r.producto).toBeDefined();
  return agregarProducto(existentes, r.producto!, new Date('2026-12-15T12:00:00Z'));
}
const ctxDe = (sustituciones: readonly SustitucionPersonalizada[], productos: ProductoPersonal[] = []): ContextoPersonalizacion => {
  registrarProductosPersonales(productos);
  return { sustituciones: [...sustituciones], productos };
};
const cat = (codigo: string, original: string, alimento: string): SustitucionPersonalizada => ({ codigo, original, destino: { tipo: 'catalogo', alimento } });
const mio = (codigo: string, original: string, id: string): SustitucionPersonalizada => ({ codigo, original, destino: { tipo: 'mio', id } });

const COMIDAS: Comida[] = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'];

function generar(codigos: string[], personalizacion?: ContextoPersonalizacion, listaActual: ItemLista[] = [], enfoques: Enfoque[] = [], enCasa: string[] = []) {
  return generarListaDesdePlanificar({
    preparacionesElegidas: codigos,
    comidasElegidas: COMIDAS,
    enfoques,
    alimentosEnCasa: enCasa,
    listaActual,
    calcularCantidades: true,
    personalizacion,
  });
}
const porNombre = (lista: ItemLista[], nombre: string) => lista.find((i) => i.nombre === nombre);
const ordenada = (lista: ItemLista[]) => [...lista].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
const sinEstado = (lista: ItemLista[]) =>
  ordenada(lista).map((i) => ({ nombre: i.nombre, categoria: i.categoria, comidas: i.comidas, cantidades: i.cantidades, sin: i.preparacionesSinCantidad, aportes: i.aportes }));

function resincronizar(lista: ItemLista[], codigos: string[], ctx: ContextoPersonalizacion, enCasa: string[] = [], enfoques: Enfoque[] = []) {
  return resincronizarListaPorPersonalizacion({
    listaActual: lista,
    codigos,
    enfoquesPlanificar: enfoques,
    enfoquesCocinar: enfoques,
    alimentosEnCasa: enCasa,
    personalizacion: ctx,
  });
}

describe('V6.1 lista de compras con personalización', () => {
  it('L1. Sin personalización, la lista generada es idéntica a la de V6 (sin contexto, contexto vacío o sustituciones de otras preparaciones)', () => {
    const base = generar(['M1', 'D1', 'C1']);
    expect(generar(['M1', 'D1', 'C1'], CONTEXTO_VACIO)).toEqual(base);
    expect(generar(['M1', 'D1', 'C1'], ctxDe([cat('A1', 'Huevo', 'Tofu')]))).toEqual(base);
  });

  it('L2. La lista usa el reemplazo y no el original, con la cantidad aprobada y la categoría del producto', () => {
    const productos = producto({});
    const ctx = ctxDe([mio('M1', 'Queso Port Salut', productos[0].id), cat('M1', 'Pollo', 'Garbanzos')], productos);
    const lista = generar(['M1'], ctx);
    expect(porNombre(lista, 'Queso Port Salut')).toBeUndefined();
    expect(porNombre(lista, 'Pollo')).toBeUndefined();
    const queso = porNombre(lista, 'Queso untable casero')!;
    expect(queso.categoria).toBe('Lácteos');
    expect(queso.cantidades).toEqual([{ cantidad: 40, unidad: 'g', estado: 'no_aplica' }]);
    expect(queso.comidas).toEqual(['Merienda']);
    const garbanzos = porNombre(lista, 'Garbanzos')!;
    expect(garbanzos.cantidades).toEqual([{ cantidad: 80, unidad: 'g', estado: 'cocido' }]);
    expect(lista).toHaveLength(5);
  });

  it('L3. Un mismo producto en dos preparaciones consolida las cantidades en un solo ítem', () => {
    const productos = producto({});
    const ctx = ctxDe([mio('M1', 'Queso Port Salut', productos[0].id), mio('D1', 'Queso Port Salut', productos[0].id)], productos);
    const lista = generar(['M1', 'D1'], ctx);
    expect(lista.filter((i) => i.nombre === 'Queso untable casero')).toHaveLength(1);
    const queso = porNombre(lista, 'Queso untable casero')!;
    expect(queso.cantidades).toEqual([{ cantidad: 80, unidad: 'g', estado: 'no_aplica' }]);
    expect(queso.aportes?.map((a) => a.codigo)).toEqual(['D1', 'M1']);
    expect(queso.comidas).toEqual(['Desayuno', 'Merienda']);
  });

  it('L4. Un reemplazo del catálogo que ya está en otra preparación suma las cantidades sin duplicar el ítem', () => {
    const ctx = ctxDe([cat('M1', 'Pollo', 'Huevo')]);
    const lista = generar(['M1', 'D3'], ctx);
    expect(lista.filter((i) => i.nombre === 'Huevo')).toHaveLength(1);
    const huevo = porNombre(lista, 'Huevo')!;
    expect(huevo.aportes).toHaveLength(2);
  });

  it('L5. Regenerar la lista conserva los estados de compra de los ítems que siguen', () => {
    const productos = producto({});
    const ctx = ctxDe([mio('M1', 'Queso Port Salut', productos[0].id)], productos);
    let lista = generar(['M1'], ctx);
    lista = alternarEstadoItemLista(lista, 'Pan integral');
    lista = alternarMarcaCompra(lista, 'Tomate');
    const regenerada = generar(['M1'], ctx, lista);
    expect(porNombre(regenerada, 'Pan integral')?.estado).toBe('tengo');
    expect(porNombre(regenerada, 'Tomate')?.estado).toBe('tengo');
    expect(porNombre(regenerada, 'Tomate')?.marcadoEnCompra).toBe(true);
    expect(porNombre(regenerada, 'Palta')?.estado).toBe('comprar');
  });
});

describe('V6.1 resincronizar la lista al cambiar la personalización', () => {
  it('R1. Un cambio quita el aporte del original, agrega el del reemplazo y conserva los estados de compra', () => {
    const antes = generar(['M1']);
    let lista = alternarEstadoItemLista(antes, 'Pan integral');
    lista = alternarMarcaCompra(lista, 'Tomate');
    const ctx = ctxDe([cat('M1', 'Pollo', 'Garbanzos')]);
    const despues = resincronizar(lista, ['M1'], ctx);
    expect(porNombre(despues, 'Pollo')).toBeUndefined();
    const garbanzos = porNombre(despues, 'Garbanzos')!;
    expect(garbanzos.estado).toBe('comprar');
    expect(garbanzos.comidas).toEqual(['Merienda']);
    expect(garbanzos.cantidades).toEqual([{ cantidad: 80, unidad: 'g', estado: 'cocido' }]);
    expect(porNombre(despues, 'Pan integral')?.estado).toBe('tengo');
    expect(porNombre(despues, 'Tomate')?.marcadoEnCompra).toBe(true);
    // Los ítems que no cambian quedan idénticos.
    for (const nombre of ['Pan integral', 'Queso Port Salut', 'Palta', 'Tomate']) {
      expect(porNombre(despues, nombre)).toEqual(porNombre(lista, nombre));
    }
  });

  it('R2. El resultado resincronizado equivale a generar la lista desde cero con la personalización (sin aportes obsoletos)', () => {
    const productos = producto({});
    const casos: Array<{ plan: string[]; sust: SustitucionPersonalizada[]; cambiadas: string[] }> = [
      { plan: ['M1'], sust: [cat('M1', 'Pollo', 'Garbanzos')], cambiadas: ['M1'] },
      { plan: ['M1', 'D1'], sust: [mio('M1', 'Queso Port Salut', productos[0].id)], cambiadas: ['M1'] },
      { plan: ['M1', 'D1'], sust: [mio('M1', 'Queso Port Salut', productos[0].id), mio('D1', 'Queso Port Salut', productos[0].id)], cambiadas: ['M1', 'D1'] },
      { plan: ['M1', 'D3', 'C1'], sust: [cat('D3', 'Huevo', 'Tofu'), cat('M1', 'Pollo', 'Huevo')], cambiadas: ['D3', 'M1'] },
    ];
    for (const caso of casos) {
      const ctx = ctxDe(caso.sust, productos);
      const original = generar(caso.plan);
      const resync = resincronizar(original, caso.cambiadas, ctx);
      expect(sinEstado(resync)).toEqual(sinEstado(generar(caso.plan, ctx)));
    }
  });

  it('R3. Volver a la preparación original devuelve la lista exacta de V6', () => {
    const productos = producto({});
    const original = generar(['M1', 'D1']);
    const ctx = ctxDe([mio('M1', 'Queso Port Salut', productos[0].id), cat('D1', 'Huevo', 'Tofu')], productos);
    const personalizada = resincronizar(original, ['M1', 'D1'], ctx);
    const restaurada = resincronizar(personalizada, ['M1', 'D1'], ctxDe([], productos));
    expect(sinEstado(restaurada)).toEqual(sinEstado(original));
  });

  it('R4. Si otra preparación sigue usando el original, el ítem queda con su aporte y sus comidas se recalculan', () => {
    const original = generar(['M1', 'D1']);
    expect(porNombre(original, 'Queso Port Salut')?.comidas).toEqual(['Desayuno', 'Merienda']);
    const ctx = ctxDe([cat('M1', 'Queso Port Salut', 'Queso cremoso')]);
    const despues = resincronizar(original, ['M1'], ctx);
    const portSalut = porNombre(despues, 'Queso Port Salut')!;
    expect(portSalut.comidas).toEqual(['Desayuno']);
    expect(portSalut.aportes?.map((a) => a.codigo)).toEqual(['D1']);
    expect(portSalut.cantidades).toEqual([{ cantidad: 40, unidad: 'g', estado: 'no_aplica' }]);
    expect(porNombre(despues, 'Queso cremoso')?.comidas).toEqual(['Merienda']);
  });

  it('R5. Es idempotente: repetir la resincronización no cambia la lista', () => {
    const productos = producto({});
    const ctx = ctxDe([mio('M1', 'Queso Port Salut', productos[0].id)], productos);
    const una = resincronizar(generar(['M1', 'D1']), ['M1'], ctx);
    const dos = resincronizar(una, ['M1'], ctx);
    expect(dos).toEqual(una);
  });

  it('R6. No toca preparaciones que no están en la lista ni ítems manuales ni listas sin aportes', () => {
    const manual: ItemLista = { nombre: 'Pollo', categoria: 'Carnes y huevos', estado: 'comprar', comidas: [], manual: true };
    const lista = [...generar(['D3']), manual];
    const ctx = ctxDe([cat('M1', 'Pollo', 'Garbanzos')]);
    expect(resincronizar(lista, ['M1'], ctx)).toEqual(lista);
    const sinAportes: ItemLista[] = [{ nombre: 'Pollo', categoria: 'Carnes y huevos', estado: 'comprar', comidas: ['Merienda'] }];
    expect(resincronizar(sinAportes, ['M1'], ctx)).toEqual(sinAportes);
  });

  it('R7. Un ítem manual que coincide con el original no se retira', () => {
    const lista: ItemLista[] = [...generar(['M1'])];
    const idx = lista.findIndex((i) => i.nombre === 'Pollo');
    lista[idx] = { ...lista[idx], manual: true };
    const despues = resincronizar(lista, ['M1'], ctxDe([cat('M1', 'Pollo', 'Garbanzos')]));
    expect(porNombre(despues, 'Pollo')).toBeDefined();
    expect(porNombre(despues, 'Pollo')?.aportes).toBeUndefined();
  });

  it('R8. Un alimento nuevo que la persona ya tiene en casa entra como Ya lo tengo', () => {
    const ctx = ctxDe([cat('M1', 'Pollo', 'Garbanzos')]);
    const despues = resincronizar(generar(['M1']), ['M1'], ctx, ['Garbanzos']);
    expect(porNombre(despues, 'Garbanzos')?.estado).toBe('tengo');
  });

  it('R9. Al borrar un producto, las preparaciones vuelven al original y el ítem del producto desaparece', () => {
    const productos = producto({});
    const ctx = ctxDe([mio('M1', 'Queso Port Salut', productos[0].id)], productos);
    const personalizada = generar(['M1'], ctx);
    expect(porNombre(personalizada, 'Queso untable casero')).toBeDefined();
    const { sustituciones, codigosAfectados } = quitarSustitucionesDeProducto(ctx.sustituciones, productos[0].id);
    const sinProducto = ctxDe(sustituciones, []);
    const despues = resincronizar(personalizada, codigosAfectados, sinProducto);
    expect(porNombre(despues, 'Queso untable casero')).toBeUndefined();
    expect(porNombre(despues, 'Queso Port Salut')).toBeDefined();
    expect(sinEstado(despues)).toEqual(sinEstado(generar(['M1'])));
  });

  it('R10. Editar un producto (nombre o valores) recalcula los aportes de las preparaciones que lo usan', () => {
    const productos = producto({ nombre: 'Untable viejo' });
    const ctx = ctxDe([mio('M1', 'Queso Port Salut', productos[0].id)], productos);
    const lista = generar(['M1'], ctx);
    const renombrado = [{ ...productos[0], nombre: 'Untable nuevo' }];
    const despues = resincronizar(lista, ['M1'], ctxDe(ctx.sustituciones, renombrado));
    expect(porNombre(despues, 'Untable viejo')).toBeUndefined();
    expect(porNombre(despues, 'Untable nuevo')?.cantidades).toEqual([{ cantidad: 40, unidad: 'g', estado: 'no_aplica' }]);
  });

  it('R11. Con la lista de Cocinar, el aporte de la preparación usa el reemplazo y no repite la porción de Planificar', () => {
    const productos = producto({});
    const ctx = ctxDe([mio('M1', 'Queso Port Salut', productos[0].id)], productos);
    const lista = agregarFaltantesConAportes({
      listaActual: [],
      faltantes: ['Pan integral', 'Queso untable casero'],
      alimentosEnCasa: [],
      codigoPreparacion: 'M1',
      enfoques: [],
      personalizacion: ctx,
    });
    expect(lista.map((i) => i.nombre).sort()).toEqual(['Pan integral', 'Queso untable casero']);
    expect(porNombre(lista, 'Queso untable casero')?.aportes?.[0].origen).toBe('cocinar');
    // Cambia el reemplazo después de armar la lista en Cocinar.
    const cambiado = resincronizar(lista, ['M1'], ctxDe([cat('M1', 'Queso Port Salut', 'Queso cremoso')]));
    expect(porNombre(cambiado, 'Queso untable casero')).toBeUndefined();
    expect(porNombre(cambiado, 'Queso cremoso')?.aportes?.[0].origen).toBe('cocinar');
    expect(porNombre(cambiado, 'Pan integral')).toEqual(porNombre(lista, 'Pan integral'));
  });

  it('R12. Una cantidad por definir del reemplazo queda como Cantidad por definir y no suma cero', () => {
    const productos = producto({ nombre: 'Bebida casera', base: 'por100ml', categoria: 'Otros' });
    const ctx = ctxDe([mio('M1', 'Queso Port Salut', productos[0].id)], productos);
    const lista = generar(['M1'], ctx);
    const bebida = porNombre(lista, 'Bebida casera')!;
    expect(bebida.cantidades).toBeUndefined();
    expect(bebida.preparacionesSinCantidad).toBe(1);
  });
});

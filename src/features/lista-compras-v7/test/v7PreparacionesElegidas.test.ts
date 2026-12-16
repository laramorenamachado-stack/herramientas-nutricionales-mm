import { afterEach, describe, expect, it } from 'vitest';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { registrarProductosPersonales, resolverAlimentosPreparacion } from '../data/datosNutricion';
import {
  agregarFaltantesConAportes,
  alternarEstadoItemLista,
  generarListaDesdePlanificar,
  quitarItemDeLista,
} from '../lib/lista';
import { esMiListaValida } from '../lib/almacenamiento';
import { agregarProducto, borradorVacio, validarBorradorProducto } from '../lib/misProductos';
import type { ContextoPersonalizacion } from '../lib/personalizacion';
import { preparacionesElegidasDeLista, textoIngredientesFaltantes } from '../lib/preparacionesElegidas';
import type { Enfoque, ItemLista } from '../types';

// V7 UX-15. Preparaciones elegidas y disponibilidad de ingredientes, derivadas de Mi lista sin estado propio.

const catalogo = obtenerCatalogoActivo();
const prep = (codigo: string) => catalogo.find((p) => p.codigo === codigo)!;
const ST: Enfoque[] = ['Sin TACC'];

const nombresDe = (codigo: string, enfoques: Enfoque[] = [], ctx?: ContextoPersonalizacion) =>
  Array.from(new Set(resolverAlimentosPreparacion(prep(codigo), enfoques, ctx).map((a) => a.nombre)));

function lista(
  codigos: string[],
  { enfoques = [], enCasa = [], previa = [], ctx }: { enfoques?: Enfoque[]; enCasa?: string[]; previa?: ItemLista[]; ctx?: ContextoPersonalizacion } = {}
): ItemLista[] {
  return generarListaDesdePlanificar({
    preparacionesElegidas: codigos,
    comidasElegidas: ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'],
    enfoques,
    alimentosEnCasa: enCasa,
    listaActual: previa,
    calcularCantidades: true,
    personalizacion: ctx,
  });
}

const elegidas = (items: ItemLista[], extra: { enfoquesPlanificar?: Enfoque[]; enfoquesCocinar?: Enfoque[]; alimentosEnCasa?: string[]; personalizacion?: ContextoPersonalizacion } = {}) =>
  preparacionesElegidasDeLista(items, { enfoquesPlanificar: [], enfoquesCocinar: [], alimentosEnCasa: [], ...extra });

describe('V7 UX-15: disponibilidad por preparación', () => {
  afterEach(() => registrarProductosPersonales([]));

  it('E1. Todos los ingredientes pendientes: 0 de N, falta cada uno y no está completa', () => {
    const [d3] = elegidas(lista(['D3']));
    const nombres = nombresDe('D3');
    expect(d3.codigo).toBe('D3');
    expect(d3.total).toBe(nombres.length);
    expect(d3.disponibles).toBe(0);
    expect(d3.faltantes).toEqual(nombres);
    expect(d3.completa).toBe(false);
  });

  it('E2. Disponibilidad parcial: cuenta solo los ingredientes con Ya lo tengo', () => {
    const nombres = nombresDe('D3');
    const [d3] = elegidas(lista(['D3'], { enCasa: [nombres[0], nombres[1]] }));
    expect(d3.disponibles).toBe(2);
    expect(d3.faltantes).toEqual(nombres.slice(2));
    expect(d3.completa).toBe(false);
  });

  it('E3. Todos los ingredientes disponibles: completa y sin faltantes', () => {
    const [d3] = elegidas(lista(['D3'], { enCasa: nombresDe('D3') }));
    expect(d3.disponibles).toBe(d3.total);
    expect(d3.faltantes).toEqual([]);
    expect(d3.completa).toBe(true);
  });

  it('E4. Marcar y desmarcar un alimento actualiza el progreso de la preparación', () => {
    const base = lista(['D3']);
    const nombre = nombresDe('D3')[0];
    const marcado = alternarEstadoItemLista(base, nombre);
    expect(elegidas(marcado)[0].disponibles).toBe(1);
    expect(elegidas(marcado)[0].ingredientes.find((i) => i.nombre === nombre)!.disponible).toBe(true);
    const desmarcado = alternarEstadoItemLista(marcado, nombre);
    expect(elegidas(desmarcado)[0].disponibles).toBe(0);
  });

  it('E5. Un ingrediente compartido actualiza a todas las preparaciones que lo usan, con la cantidad consolidada', () => {
    const comunes = nombresDe('D3').filter((n) => nombresDe('D1').includes(n));
    expect(comunes.length).toBeGreaterThan(0);
    const compartido = comunes[0];
    const base = lista(['D3', 'D1']);
    const item = base.find((i) => i.nombre === compartido)!;
    // Una sola línea de la lista con los aportes de las dos preparaciones: el estado vale para la cantidad total consolidada.
    expect((item.aportes ?? []).map((a) => a.codigo).sort()).toEqual(['D1', 'D3']);
    const marcado = alternarEstadoItemLista(base, compartido);
    for (const e of elegidas(marcado)) {
      expect(e.ingredientes.find((i) => i.nombre === compartido)!.disponible, e.codigo).toBe(true);
      expect(e.disponibles, e.codigo).toBe(1);
    }
    // No se asume que una cantidad parcial alcance: el progreso no depende de gramos, solo del estado declarado.
    expect(elegidas(base).map((e) => e.disponibles)).toEqual([0, 0]);
  });

  it('E6. Las unidades distintas de un mismo alimento no cambian el conteo: es por ingrediente', () => {
    const base = lista(['D3', 'D1']);
    const conVarias = base.filter((i) => (i.cantidades?.length ?? 0) > 1 || (i.aportes?.length ?? 0) > 1);
    expect(conVarias.length).toBeGreaterThan(0);
    for (const e of elegidas(base)) {
      expect(e.total).toBe(new Set(e.ingredientes.map((i) => i.nombre)).size);
    }
  });

  it('E7. Variante Sin TACC: usa los ingredientes efectivos y no los originales', () => {
    const [d3] = elegidas(lista(['D3'], { enfoques: ST }), { enfoquesPlanificar: ST });
    const nombres = d3.ingredientes.map((i) => i.nombre);
    expect(nombres).toContain('Pan sin TACC');
    expect(nombres).not.toContain('Pan integral');
    expect(d3.enfoques).toEqual(ST);
  });

  it('E8. Ingrediente personalizado: reemplaza al original en el progreso', () => {
    const ctx: ContextoPersonalizacion = {
      productos: [],
      sustituciones: [{ codigo: 'D3', original: 'Pan integral', destino: { tipo: 'catalogo', alimento: 'Pan sin TACC' } }],
    };
    const [d3] = elegidas(lista(['D3'], { ctx }), { personalizacion: ctx });
    const nombres = d3.ingredientes.map((i) => i.nombre);
    expect(nombres).toContain('Pan sin TACC');
    expect(nombres).not.toContain('Pan integral');
  });

  it('E9. Producto comercial propio: figura por su nombre y respeta su estado', () => {
    const r = validarBorradorProducto(
      { ...borradorVacio(), nombre: 'Untable casero', categoria: 'Lácteos', energia: '200', proteinas: '10', hidratos: '5', grasas: '16', origenAnimal: 'ninguno' },
      { nombresCatalogo: [], productosExistentes: [] }
    );
    expect(r.producto).toBeDefined();
    const productos = agregarProducto([], r.producto!, new Date('2026-12-15T12:00:00Z'));
    registrarProductosPersonales(productos);
    const ctx: ContextoPersonalizacion = {
      productos,
      sustituciones: [{ codigo: 'D3', original: 'Ricota', destino: { tipo: 'mio', id: productos[0].id }, cantidad: 50, unidad: 'g' }],
    };
    const items = lista(['D3'], { ctx });
    const [d3] = elegidas(items, { personalizacion: ctx });
    const propio = d3.ingredientes.find((i) => i.nombre.includes('Untable casero'))!;
    expect(propio).toBeDefined();
    expect(propio.disponible).toBe(false);
    expect(d3.ingredientes.map((i) => i.nombre)).not.toContain('Ricota');
    const marcado = alternarEstadoItemLista(items, propio.nombre);
    expect(elegidas(marcado, { personalizacion: ctx })[0].ingredientes.find((i) => i.nombre === propio.nombre)!.disponible).toBe(true);
  });

  it('E10. Una preparación elegida desde ambos flujos aparece una sola vez, y las de Planificar y Cocinar conviven', () => {
    const enCasa = nombresDe('D3').slice(0, 2);
    const faltantesD3 = nombresDe('D3').filter((n) => !enCasa.includes(n));
    let items = lista(['D1']);
    items = agregarFaltantesConAportes({ listaActual: items, faltantes: faltantesD3, alimentosEnCasa: enCasa, codigoPreparacion: 'D3', enfoques: [] });
    // D3 también por Planificar: no se duplica.
    items = lista(['D1', 'D3'], { previa: items });
    const codigos = elegidas(items, { alimentosEnCasa: enCasa }).map((e) => e.codigo);
    expect(codigos.filter((c) => c === 'D3')).toHaveLength(1);
    expect(codigos.sort()).toEqual(['D1', 'D3']);
  });

  it('E11. Cocinar solo agrega lo que falta: lo que la persona ya tiene en casa cuenta como disponible', () => {
    const nombres = nombresDe('D3');
    const enCasa = nombres.slice(0, 2);
    const faltantes = nombres.slice(2);
    const items = agregarFaltantesConAportes({ listaActual: [], faltantes, alimentosEnCasa: enCasa, codigoPreparacion: 'D3', enfoques: [] });
    expect(items.map((i) => i.nombre).sort()).toEqual([...faltantes].sort());
    const [d3] = elegidas(items, { alimentosEnCasa: enCasa });
    expect(d3.total).toBe(nombres.length);
    expect(d3.disponibles).toBe(2);
    expect(d3.origenes).toEqual(['cocinar']);
    const completo = alternarEstadoItemLista(alternarEstadoItemLista(items, faltantes[0]), faltantes[1]);
    expect(elegidas(completo, { alimentosEnCasa: enCasa })[0].completa).toBe(true);
  });

  it('E12. Eliminar una preparación de la selección la saca de la sección al regenerar la lista', () => {
    const items = lista(['D3', 'D1']);
    expect(elegidas(items).map((e) => e.codigo).sort()).toEqual(['D1', 'D3']);
    const sin = lista(['D3'], { previa: items });
    expect(elegidas(sin).map((e) => e.codigo)).toEqual(['D3']);
    expect(elegidas(lista([]))).toEqual([]);
  });

  it('E13. Los alimentos agregados a mano que no forman parte de la preparación no entran en su progreso', () => {
    const manual: ItemLista = { nombre: 'Aceite de oliva', categoria: 'Grasas', estado: 'tengo', comidas: [], manual: true } as unknown as ItemLista;
    const base = [...lista(['D3']), manual];
    const [d3] = elegidas(base);
    expect(d3.ingredientes.map((i) => i.nombre)).not.toContain('Aceite de oliva');
    expect(d3.total).toBe(nombresDe('D3').length);
    // Quitar un ítem de la lista (la persona lo descartó) no lo cuenta como disponible.
    const quitado = quitarItemDeLista(lista(['D3']), nombresDe('D3')[0]);
    expect(elegidas(quitado)[0].ingredientes.find((i) => i.nombre === nombresDe('D3')[0])!.disponible).toBe(false);
  });

  it('E14. Persistencia: tras guardar y recargar la lista, la sección se reconstruye igual. No hay estado nuevo', () => {
    const items = alternarEstadoItemLista(lista(['D3', 'D1']), nombresDe('D3')[0]);
    const recargada = JSON.parse(JSON.stringify(items)) as unknown;
    expect(esMiListaValida(recargada)).toBe(true);
    expect(elegidas(recargada as ItemLista[])).toEqual(elegidas(items));
  });

  it('E15. Listas guardadas sin aportes (anteriores) o vacías no muestran tarjetas ni progresos', () => {
    expect(elegidas([])).toEqual([]);
    const antigua: ItemLista[] = [{ nombre: 'Huevo', categoria: 'Proteínas', estado: 'comprar', comidas: ['Desayuno'] } as unknown as ItemLista];
    expect(elegidas(antigua)).toEqual([]);
  });

  it('E16. Orden estable por momento de la comida y textos de faltantes', () => {
    const items = lista(['C4', 'D3']);
    const orden = elegidas(items).map((e) => e.preparacion.comida);
    expect(orden).toEqual([...orden].sort((a, b) => ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'].indexOf(a) - ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'].indexOf(b)));
    expect(textoIngredientesFaltantes(['Harina de garbanzos', 'Ricota'])).toBe('harina de garbanzos y ricota');
    expect(textoIngredientesFaltantes(['Ricota'])).toBe('ricota');
    expect(textoIngredientesFaltantes(['Pan integral', 'Huevo', 'Espinaca'])).toBe('pan integral, huevo y espinaca');
  });
});

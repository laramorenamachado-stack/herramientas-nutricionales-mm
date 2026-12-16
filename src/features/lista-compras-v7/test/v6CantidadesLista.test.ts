import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../config/flags', () => ({
  MOSTRAR_CANTIDADES_EN_DETALLE: false,
  MOSTRAR_CANTIDADES_EN_LISTA: true,
  MOSTRAR_COPIAR_PENDIENTES: true,
  MOSTRAR_MARCAS_REFERENCIA: false,
  MOSTRAR_NUTRICION_EN_DETALLE: false,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: true,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1,
}));

import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { esAlimentoConocido } from '../data/datosNutricion';
import {
  calcularCantidadesPorAlimento,
  describirCantidadItem,
  describirCantidadOrigen,
  formatearLineaCantidad,
  textoCantidadParaCopiar,
} from '../lib/cantidadesLista';
import {
  esMiListaValida,
  guardarEstadoGuardado,
  leerEstadoGuardado,
} from '../lib/almacenamiento';
import {
  alternarEstadoItemLista,
  generarListaDesdePlanificar,
  reconciliarConMisAlimentos,
} from '../lib/lista';
import { textoPendientes } from '../lib/pendientes';
import type {
  Comida,
  Enfoque,
  EstadoAlimento,
  ItemLista,
  UnidadCantidad,
} from '../types';
import { leerCsvDatosV6 } from './helpers/csv';

const COMIDAS: Comida[] = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'];

function generar(
  codigos: string[],
  enfoques: Enfoque[] = [],
  extra: Partial<Parameters<typeof generarListaDesdePlanificar>[0]> = {}
): ItemLista[] {
  return generarListaDesdePlanificar({
    preparacionesElegidas: codigos,
    comidasElegidas: COMIDAS,
    enfoques,
    alimentosEnCasa: [],
    listaActual: [],
    calcularCantidades: true,
    ...extra,
  });
}

function porNombre(lista: ItemLista[], nombre: string): ItemLista {
  const item = lista.find((i) => i.nombre === nombre);
  if (!item) throw new Error(`No está en la lista: ${nombre}`);
  return item;
}

const TODOS = obtenerCatalogoActivo().map((p) => p.codigo);

describe('V6 cantidades totales en Mi lista', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('Q1. Acumula las cantidades de las preparaciones elegidas y muestra cada alimento una sola vez', () => {
    const lista = generar(['D1', 'A11', 'C9']);
    const nombres = lista.map((i) => i.nombre);
    expect(new Set(nombres).size).toBe(nombres.length);
    expect(nombres).toHaveLength(14);

    const texto = (n: string) => describirCantidadItem(porNombre(lista, n))?.texto;
    expect(texto('Fajita')).toBe('40 g');
    expect(texto('Huevo')).toBe('≈ 2 huevos (100 g)');
    expect(texto('Tofu')).toBe('180 g');
    // Quinoa aparece en A11 y en C9: 120 g cocida en cada una. Se compra seca: ceil(240 / 2,51) = 96 g
    expect(texto('Quinoa')).toBe('≈ 96 g (peso seco)');
    expect(texto('Pollo')).toBe('≈ 143 g (peso crudo)');
    expect(texto('Arroz')).toBe('≈ 17 g (peso seco)');
    for (const item of lista) {
      expect(item.preparacionesSinCantidad).toBeUndefined();
    }
  });

  it('Q2. Los totales coinciden con Ingredientes.csv para las 71 preparaciones, agrupando por alimento, unidad y estado', () => {
    const filas = leerCsvDatosV6('Ingredientes.csv').filter(
      (f) => f.cantidadAprobada === 'True'
    );
    const esperado = new Map<string, number>();
    for (const f of filas) {
      const clave = `${f.alimento}|${f.unidad}|${f.estado}`;
      esperado.set(clave, (esperado.get(clave) ?? 0) + Number(f.cantidad));
    }

    const lista = generar(TODOS);
    const obtenido = new Map<string, number>();
    for (const item of lista) {
      for (const l of item.cantidades ?? []) {
        obtenido.set(`${item.nombre}|${l.unidad}|${l.estado}`, l.cantidad);
      }
    }
    expect(obtenido.size).toBe(esperado.size);
    for (const [clave, cantidad] of esperado) {
      expect(obtenido.get(clave)).toBeCloseTo(cantidad, 6);
    }
    expect(lista).toHaveLength(75); // V7: suma Mozzarella
  });

  it('Q3. Los aportes conservan los pesos cocido y seco, y la compra los consolida en peso seco con un solo redondeo', () => {
    const lista = generar(TODOS);
    const quinoa = porNombre(lista, 'Quinoa');
    expect(quinoa.cantidades).toEqual([
      { cantidad: 50, unidad: 'g', estado: 'seco' },
      { cantidad: 700, unidad: 'g', estado: 'cocido' },
    ]);
    expect(describirCantidadOrigen(quinoa)?.texto).toBe(
      '50 g (peso seco) + 700 g (peso cocido)'
    );
    // D14 aporta 50 g de quinoa seca sin dividir. 700 / 2,51 + 50 = 328,88 y se redondea una sola vez a 329
    expect(describirCantidadItem(quinoa)?.texto).toBe('≈ 329 g (peso seco)');
  });

  it('Q4. Ingredientes.csv no trae factores de rendimiento. Los factores aprobados viven en su propia tabla y no modifican los datos base', () => {
    const filas = leerCsvDatosV6('Ingredientes.csv');
    expect(filas.every((f) => (f.rendimiento ?? '') === '')).toBe(true);
    expect(filas.every((f) => f.rendimientoRevisado === 'False')).toBe(true);
  });

  it('Q5. Respeta mililitros y no los mezcla con gramos', () => {
    const lista = generar(TODOS);
    expect(porNombre(lista, 'Aceite').cantidades).toEqual([
      { cantidad: 81, unidad: 'ml', estado: 'no_aplica' }, // V7: A8 y C16 pasan de 5 a 3 ml
    ]);
    expect(describirCantidadItem(porNombre(lista, 'Leche'))?.texto).toBe('650 ml');
    expect(describirCantidadItem(porNombre(lista, 'Agua'))?.texto).toBe('243 ml') // V7: A8 26 ml y C16 57 ml;
    for (const item of lista) {
      const unidades = new Set((item.cantidades ?? []).map((l) => l.unidad));
      expect(unidades.size).toBeLessThanOrEqual(1);
    }
  });

  it('Q6. Formato: pasa a kg o l solo desde 1000 y solo si la conversión es exacta, y respeta unidades', () => {
    const f = (cantidad: number, unidad: UnidadCantidad, estado: EstadoAlimento = 'no_aplica', alimento?: string) =>
      formatearLineaCantidad({ cantidad, unidad, estado }, alimento);
    expect(f(999, 'g')).toBe('999 g');
    expect(f(1000, 'g')).toBe('1 kg');
    expect(f(2450, 'g')).toBe('2,45 kg');
    expect(f(1000.5, 'g')).toBe('1000,5 g');
    expect(f(1500, 'ml')).toBe('1,5 l');
    expect(f(250, 'ml')).toBe('250 ml');
    expect(f(2, 'u', 'no_aplica', 'Huevo')).toBe('2 huevos');
    expect(f(1200, 'g', 'cocido')).toBe('1,2 kg (peso cocido)');
    expect(f(30, 'g', 'crudo')).toBe('30 g (peso crudo)');
  });

  it('Q7. Con Sin TACC usa los ingredientes efectivos de la variante con el gramaje de sustitución aprobado como estimación operativa', () => {
    const lista = generar(['D1', 'C9'], ['Sin TACC']);
    expect(lista.some((i) => i.nombre === 'Fajita')).toBe(false);
    const tortilla = porNombre(lista, 'Tortilla sin TACC');
    expect(tortilla.cantidades).toEqual([{ cantidad: 40, unidad: 'g', estado: 'no_aplica' }]);
    expect(tortilla.preparacionesSinCantidad).toBeUndefined();
    expect(describirCantidadItem(tortilla)).toMatchObject({
      texto: '40 g',
      sinDatos: false,
      parcial: false,
    });
    // C9 con variante: Quinoa solo en C9
    expect(describirCantidadItem(porNombre(lista, 'Quinoa'))?.texto).toBe(
      '≈ 48 g (peso seco)'
    );
    expect(describirCantidadItem(porNombre(lista, 'Huevo'))?.texto).toBe('≈ 2 huevos (100 g)');
  });

  it('Q8. Con los 15 gramajes de sustitución aprobados no quedan cantidades por definir, y una cantidad parcial se indica de forma explícita', () => {
    const lista = generar(TODOS, ['Sin TACC']);
    for (const item of lista) {
      expect(item.preparacionesSinCantidad).toBeUndefined();
    }
    const pan = porNombre(lista, 'Pan sin TACC');
    expect(pan.cantidades).toEqual([{ cantidad: 450, unidad: 'g', estado: 'no_aplica' }]); // V6.1.10: M6 usa galletas y deja de sumar 60 g de pan
    for (const nombre of ['Tortilla sin TACC', 'Granola sin TACC', 'Masa de tarta sin TACC', 'Quinoa pop', 'Harina de arroz']) {
      expect(porNombre(lista, nombre).cantidades?.length).toBe(1);
    }

    // Un ítem con alguna preparación sin cantidad (por ejemplo, una lista guardada antes) sigue mostrando el aviso
    const parcial: ItemLista = { ...pan, preparacionesSinCantidad: 6 };
    expect(describirCantidadItem(parcial)).toMatchObject({
      texto: '450 g',
      parcial: true,
      sinDatos: false,
      aclaracion: 'Parcial: en 6 preparaciones falta la cantidad.',
    });
    expect(
      describirCantidadItem({ ...pan, preparacionesSinCantidad: 1 })?.aclaracion
    ).toBe('Parcial: en 1 preparación falta la cantidad.');
    expect(describirCantidadItem({ ...pan, cantidades: undefined, preparacionesSinCantidad: 2 })?.sinDatos).toBe(true);
  });

  it('Q9. Todos los nombres de la lista son alimentos conocidos y cada total coincide con un ítem existente', () => {
    for (const enfoques of [[], ['Sin TACC']] as Enfoque[][]) {
      const lista = generar(TODOS, enfoques);
      for (const item of lista) {
        expect(esAlimentoConocido(item.nombre)).toBe(true);
        expect(item.categoria).not.toBe('Sin clasificar');
      }
      const preps = obtenerCatalogoActivo();
      const mapa = calcularCantidadesPorAlimento(preps, enfoques);
      for (const nombre of mapa.keys()) {
        expect(esAlimentoConocido(nombre)).toBe(true);
      }
    }
  });

  it('Q10. Quitar o agregar preparaciones y volver a generar actualiza los totales', () => {
    const completa = generar(['D1', 'A11', 'C9']);
    expect(describirCantidadItem(porNombre(completa, 'Quinoa'))?.texto).toBe('≈ 96 g (peso seco)');

    const sinC9 = generar(['D1', 'A11']);
    expect(describirCantidadItem(porNombre(sinC9, 'Quinoa'))?.texto).toBe('≈ 48 g (peso seco)');
    expect(sinC9.some((i) => i.nombre === 'Pollo')).toBe(false);

    const soloD1 = generar(['D1']);
    expect(soloD1.some((i) => i.nombre === 'Quinoa')).toBe(false);
    expect(soloD1).toHaveLength(4);
  });

  it('Q11. Una preparación repetida en la selección cuenta una sola vez y las que no cumplen comida o enfoque no suman', () => {
    expect(generar(['D1', 'D1'])).toEqual(generar(['D1']));
    const soloAlmuerzo = generar(['D1', 'A11'], [], { comidasElegidas: ['Almuerzo'] });
    expect(soloAlmuerzo.some((i) => i.nombre === 'Fajita')).toBe(false);
    expect(describirCantidadItem(porNombre(soloAlmuerzo, 'Quinoa'))?.texto).toBe('≈ 48 g (peso seco)');
    // A8 y C12 no son aptas Sin TACC: no suman nada con ese enfoque
    expect(generar(['A8'], ['Sin TACC'])).toEqual([]);
  });

  it('Q12. Conserva Comprar y Ya lo tengo y respeta Mis alimentos al regenerar con cantidades', () => {
    const primera = generar(['D1', 'A11']);
    const marcada = alternarEstadoItemLista(primera, 'Huevo');
    expect(porNombre(marcada, 'Huevo').estado).toBe('tengo');
    expect(porNombre(marcada, 'Huevo').cantidades).toEqual([
      { cantidad: 100, unidad: 'g', estado: 'no_aplica' },
    ]);

    const regenerada = generar(['D1', 'A11', 'C9'], [], {
      listaActual: marcada,
      alimentosEnCasa: ['Tofu'],
    });
    expect(porNombre(regenerada, 'Huevo').estado).toBe('tengo');
    expect(porNombre(regenerada, 'Tofu').estado).toBe('tengo');
    expect(porNombre(regenerada, 'Pollo').estado).toBe('comprar');
    expect(describirCantidadItem(porNombre(regenerada, 'Quinoa'))?.texto).toBe('≈ 96 g (peso seco)');

    // Reconciliar y alternar no pierden ni alteran las cantidades
    const reconciliada = reconciliarConMisAlimentos(regenerada, ['Pollo']);
    expect(porNombre(reconciliada, 'Pollo').estado).toBe('tengo');
    expect(porNombre(reconciliada, 'Pollo').cantidades).toEqual(porNombre(regenerada, 'Pollo').cantidades);
  });

  it('Q13. Sin la opción calcularCantidades la lista es idéntica a la de V6 anterior y no agrega campos', () => {
    const sin = generarListaDesdePlanificar({
      preparacionesElegidas: ['D1', 'A11'],
      comidasElegidas: COMIDAS,
      enfoques: [],
      alimentosEnCasa: [],
      listaActual: [],
    });
    for (const item of sin) {
      expect(item.cantidades).toBeUndefined();
      expect(item.preparacionesSinCantidad).toBeUndefined();
      expect(Object.keys(item).sort()).toEqual(['categoria', 'comidas', 'estado', 'nombre']);
    }
    const con = generar(['D1', 'A11']);
    expect(con.map((i) => [i.nombre, i.categoria, i.estado, i.comidas])).toEqual(
      sin.map((i) => [i.nombre, i.categoria, i.estado, i.comidas])
    );
  });

  it('Q14. Copiar pendientes copia una lista plana sin categorías, con las cantidades solo cuando se pide', () => {
    const lista = generar(['D1', 'C9'], ['Sin TACC']);
    const conCantidades = textoPendientes(lista, { incluirCantidades: true });
    // Mismas 11 líneas y mismas cantidades que antes de UX08. Cambia solo el orden (el de la lista, sin agrupar) y desaparecen las categorías.
    expect(conCantidades).toBe(
      [
        '- Tortilla sin TACC: 40 g',
        '- Huevo: ≈ 2 huevos (100 g)',
        '- Queso Port Salut: 40 g',
        '- Espinaca: 40 g',
        '- Pollo: ≈ 143 g (peso crudo)',
        '- Quinoa: ≈ 48 g (peso seco)',
        '- Arroz: ≈ 17 g (peso seco)',
        '- Queso cremoso: 40 g',
        '- Zucchini: 50 g',
        '- Morrón: 50 g',
        '- Berenjena: 50 g',
      ].join('\n')
    );
    expect(conCantidades).not.toMatch(/Frutas y verduras|Carnes y huevos|Lácteos|Cereales, papa y legumbres/);
    const sinCantidades = textoPendientes(lista);
    expect(sinCantidades).not.toMatch(/\d+ ?g/);
    expect(textoPendientes(lista, { incluirCantidades: false })).toBe(sinCantidades);

    // Los ítems en Ya lo tengo no se copian
    const marcada = alternarEstadoItemLista(lista, 'Huevo');
    expect(textoPendientes(marcada, { incluirCantidades: true })).not.toContain('Huevo');

    // Parcial y sin datos
    const parcial: ItemLista = {
      nombre: 'Pan sin TACC',
      categoria: 'Cereales, papa y legumbres',
      estado: 'comprar',
      comidas: [],
      cantidades: [{ cantidad: 180, unidad: 'g', estado: 'no_aplica' }],
      preparacionesSinCantidad: 2,
    };
    expect(textoCantidadParaCopiar(parcial)).toBe('180 g (parcial)');
    // Un ítem sin información de cantidad se copia solo con el nombre
    const manual: ItemLista = { nombre: 'Tomate', categoria: 'Frutas y verduras', estado: 'comprar', comidas: [] };
    expect(textoCantidadParaCopiar(manual)).toBe('');
    expect(textoPendientes([manual], { incluirCantidades: true })).toBe('- Tomate');
  });

  it('Q15. Persistencia: los totales sobreviven a guardar y leer, y las listas anteriores sin cantidades siguen siendo válidas', () => {
    const lista = generar(['D1', 'A11', 'C9']);
    guardarEstadoGuardado('mm-mi-lista', lista);
    const leida = leerEstadoGuardado<ItemLista[]>('mm-mi-lista', [], esMiListaValida);
    expect(leida).toEqual(lista);

    const antigua: ItemLista[] = [
      { nombre: 'Huevo', categoria: 'Carnes y huevos', estado: 'comprar', comidas: ['Desayuno'] },
    ];
    expect(esMiListaValida(antigua)).toBe(true);
  });

  it('Q16. El validador rechaza cantidades mal formadas', () => {
    const base: ItemLista = { nombre: 'Huevo', categoria: 'Carnes y huevos', estado: 'comprar', comidas: [] };
    const conLinea = (linea: unknown) => [{ ...base, cantidades: [linea] }];
    expect(esMiListaValida(conLinea({ cantidad: 10, unidad: 'g', estado: 'no_aplica' }))).toBe(true);
    expect(esMiListaValida(conLinea({ cantidad: -1, unidad: 'g', estado: 'no_aplica' }))).toBe(false);
    expect(esMiListaValida(conLinea({ cantidad: Number.NaN, unidad: 'g', estado: 'no_aplica' }))).toBe(false);
    expect(esMiListaValida(conLinea({ cantidad: 10, unidad: 'kg', estado: 'no_aplica' }))).toBe(false);
    expect(esMiListaValida(conLinea({ cantidad: 10, unidad: 'g', estado: 'hervido' }))).toBe(false);
    expect(esMiListaValida(conLinea('10 g'))).toBe(false);
    expect(esMiListaValida([{ ...base, cantidades: 'x' }])).toBe(false);
    expect(esMiListaValida([{ ...base, preparacionesSinCantidad: 1.5 }])).toBe(false);
    expect(esMiListaValida([{ ...base, preparacionesSinCantidad: -1 }])).toBe(false);
    expect(esMiListaValida([{ ...base, preparacionesSinCantidad: 2 }])).toBe(true);
  });

  it('Q17. La migración de renombres conserva las cantidades de un ítem renombrado sin fusión', async () => {
    const { migrarNombresGuardados } = await import('../lib/renombres');
    const { RENOMBRES } = await import('../data/v6/alimentosV6');
    const par = RENOMBRES[0];
    const item: ItemLista = {
      nombre: par.nombreAnterior,
      categoria: 'Lácteos',
      estado: 'comprar',
      comidas: ['Desayuno'],
      cantidades: [{ cantidad: 40, unidad: 'g', estado: 'no_aplica' }],
    };
    const { lista } = migrarNombresGuardados([item], []);
    expect(lista).toHaveLength(1);
    expect(lista[0].nombre).toBe(par.nombreNuevo);
    expect(lista[0].cantidades).toEqual(item.cantidades);
  });
});

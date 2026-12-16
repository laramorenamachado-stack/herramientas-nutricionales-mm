import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../config/flags', () => ({
  MOSTRAR_CANTIDADES_EN_DETALLE: false,
  MOSTRAR_CANTIDADES_EN_LISTA: true,
  MOSTRAR_COPIAR_PENDIENTES: true,
  MOSTRAR_MARCAS_REFERENCIA: false,
  MOSTRAR_NUTRICION_EN_DETALLE: false,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: false,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1,
}));

import { describirCantidadItem } from '../lib/cantidadesLista';
import {
  esItemListaValido,
  esMiListaValida,
  guardarEstadoGuardado,
  leerEstadoGuardado,
} from '../lib/almacenamiento';
import {
  agregarFaltantesConAportes,
  alternarEstadoItemLista,
  alternarMarcaCompra,
  estaMarcadoEnCompra,
  esItemDeCompra,
  generarListaDesdePlanificar,
  itemsListaCompra,
  resumenListaCompra,
  resumenListaGeneral,
} from '../lib/lista';
import { textoPendientes } from '../lib/pendientes';
import { migrarNombresGuardados } from '../lib/renombres';
import type { Comida, Enfoque, ItemLista } from '../types';

const COMIDAS: Comida[] = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'];

function item(nombre: string, estado: 'comprar' | 'tengo', extra: Partial<ItemLista> = {}): ItemLista {
  return { nombre, categoria: 'Frutas y verduras', estado, comidas: ['Almuerzo'], ...extra };
}

function generar(codigos: string[], enfoques: Enfoque[] = [], listaActual: ItemLista[] = []): ItemLista[] {
  return generarListaDesdePlanificar({
    preparacionesElegidas: codigos,
    comidasElegidas: COMIDAS,
    enfoques,
    alimentosEnCasa: [],
    listaActual,
    calcularCantidades: true,
  });
}

const nombres = (lista: ItemLista[]) => lista.map((i) => i.nombre);

describe('V6 UX07: modelo de la lista de compras', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('W1. Un ítem pertenece a la lista de compras si está pendiente o si se marcó comprando. Los que ya tenía no figuran', () => {
    const lista = [
      item('Tomate', 'comprar'),
      item('Huevo', 'tengo', { marcadoEnCompra: true }),
      item('Espinaca', 'tengo'),
      item('Lechuga', 'tengo', { marcadoEnCompra: false }),
    ];
    expect(nombres(itemsListaCompra(lista))).toEqual(['Tomate', 'Huevo']);
    expect(esItemDeCompra(lista[2])).toBe(false);
    expect(estaMarcadoEnCompra(lista[1])).toBe(true);
    expect(estaMarcadoEnCompra(lista[0])).toBe(false);
    expect(estaMarcadoEnCompra(lista[3])).toBe(false);
  });

  it('W2. Marcar tacha el ítem sin moverlo, desmarcar lo devuelve a pendiente, y no se muta la lista original', () => {
    const original = [item('Tomate', 'comprar'), item('Huevo', 'comprar'), item('Espinaca', 'comprar')];
    const copia = JSON.parse(JSON.stringify(original)) as ItemLista[];

    const marcada = alternarMarcaCompra(original, 'Huevo');
    expect(original).toEqual(copia);
    expect(nombres(marcada)).toEqual(['Tomate', 'Huevo', 'Espinaca']);
    expect(marcada[1]).toMatchObject({ estado: 'tengo', marcadoEnCompra: true });
    expect(nombres(itemsListaCompra(marcada))).toEqual(['Tomate', 'Huevo', 'Espinaca']);

    const desmarcada = alternarMarcaCompra(marcada, 'Huevo');
    expect(nombres(desmarcada)).toEqual(['Tomate', 'Huevo', 'Espinaca']);
    expect(desmarcada[1].estado).toBe('comprar');
    expect('marcadoEnCompra' in desmarcada[1]).toBe(false);
    expect(desmarcada).toEqual(copia);
  });

  it('W3. Marcar un ítem que la persona ya tenía antes de comprar no lo agrega a la lista de compras ni lo cambia', () => {
    const lista = [item('Tomate', 'comprar'), item('Espinaca', 'tengo')];
    const resultado = alternarMarcaCompra(lista, 'Espinaca');
    expect(resultado).toEqual(lista);
    expect(nombres(itemsListaCompra(resultado))).toEqual(['Tomate']);
  });

  it('W4. Ya lo tengo en la vista general no deja el ítem marcado como comprado', () => {
    const lista = [item('Huevo', 'tengo', { marcadoEnCompra: true }), item('Tomate', 'comprar')];
    const enGeneral = alternarEstadoItemLista(lista, 'Huevo');
    expect(enGeneral[0].estado).toBe('comprar');
    expect('marcadoEnCompra' in enGeneral[0]).toBe(false);
    const aTengo = alternarEstadoItemLista(lista, 'Tomate');
    expect(aTengo[1].estado).toBe('tengo');
    expect(estaMarcadoEnCompra(aTengo[1])).toBe(false);
    expect(nombres(itemsListaCompra(aTengo))).toEqual(['Huevo']);
  });

  it('W5. El resumen de compra cuenta pendientes, marcados y porcentaje. El de la vista general cuenta todos los ítems', () => {
    const lista = [
      item('Tomate', 'comprar'),
      item('Huevo', 'tengo', { marcadoEnCompra: true }),
      item('Lechuga', 'comprar'),
      item('Espinaca', 'tengo'),
    ];
    expect(resumenListaCompra(lista)).toEqual({ total: 3, pendientes: 2, marcados: 1, porcentaje: 33 });
    expect(resumenListaGeneral(lista)).toEqual({ total: 4, pendientes: 2, marcados: 2, porcentaje: 50 });
    expect(resumenListaCompra([])).toEqual({ total: 0, pendientes: 0, marcados: 0, porcentaje: 0 });
    const completa = [item('Tomate', 'tengo', { marcadoEnCompra: true }), item('Huevo', 'tengo', { marcadoEnCompra: true })];
    expect(resumenListaCompra(completa)).toEqual({ total: 2, pendientes: 0, marcados: 2, porcentaje: 100 });
  });

  it('W6. Persistencia: la marca sobrevive a guardar y recargar, y el progreso se recalcula igual', () => {
    const lista = [item('Tomate', 'comprar'), item('Huevo', 'tengo', { marcadoEnCompra: true })];
    guardarEstadoGuardado('mm-mi-lista', lista);
    const recargada = leerEstadoGuardado<ItemLista[]>('mm-mi-lista', [], esMiListaValida);
    expect(recargada).toEqual(lista);
    expect(estaMarcadoEnCompra(recargada[1])).toBe(true);
    expect(resumenListaCompra(recargada)).toEqual(resumenListaCompra(lista));
    // Se desmarca y se vuelve a recargar
    guardarEstadoGuardado('mm-mi-lista', alternarMarcaCompra(recargada, 'Huevo'));
    const otraVez = leerEstadoGuardado<ItemLista[]>('mm-mi-lista', [], esMiListaValida);
    expect(otraVez.map((i) => i.estado)).toEqual(['comprar', 'comprar']);
    expect(otraVez.some((i) => 'marcadoEnCompra' in i)).toBe(false);
  });

  it('W7. Compatibilidad: una lista guardada antes de V6 UX, sin el campo nuevo, se lee entera y sus ítems en Ya lo tengo cuentan como "ya lo tenía"', () => {
    const listaVieja = [
      { nombre: 'Tomate', categoria: 'Frutas y verduras', estado: 'comprar', comidas: ['Almuerzo'] },
      { nombre: 'Huevo', categoria: 'Carnes y huevos', estado: 'tengo', comidas: ['Desayuno'] },
    ];
    window.localStorage.setItem('mm-mi-lista', JSON.stringify({ version: 1, data: listaVieja }));
    const leida = leerEstadoGuardado<ItemLista[]>('mm-mi-lista', [], esMiListaValida);
    expect(leida).toEqual(listaVieja);
    expect(nombres(itemsListaCompra(leida))).toEqual(['Tomate']);
    expect(leida.every((i) => !estaMarcadoEnCompra(i))).toBe(true);
    // El formato anterior sin envoltorio también se acepta
    window.localStorage.setItem('mm-mi-lista', JSON.stringify(listaVieja));
    expect(leerEstadoGuardado<ItemLista[]>('mm-mi-lista', [], esMiListaValida)).toEqual(listaVieja);
  });

  it('W8. El validador acepta marcadoEnCompra booleano y rechaza otros tipos', () => {
    expect(esItemListaValido(item('Tomate', 'tengo', { marcadoEnCompra: true }))).toBe(true);
    expect(esItemListaValido(item('Tomate', 'comprar', { marcadoEnCompra: false }))).toBe(true);
    expect(esItemListaValido({ ...item('Tomate', 'tengo'), marcadoEnCompra: 'si' })).toBe(false);
    expect(esItemListaValido({ ...item('Tomate', 'tengo'), marcadoEnCompra: 1 })).toBe(false);
  });

  it('W9. Regenerar la lista conserva las marcas, el estado y los aportes de cada ítem', () => {
    const inicial = generar(['D1', 'A11', 'C9'], []);
    const primero = inicial[0].nombre;
    const segundo = inicial[1].nombre;
    const marcada = alternarMarcaCompra(alternarMarcaCompra(inicial, primero), segundo);
    const regenerada = generar(['D1', 'A11', 'C9'], [], marcada);

    expect(nombres(regenerada)).toEqual(nombres(inicial));
    for (const nombre of [primero, segundo]) {
      const antes = marcada.find((i) => i.nombre === nombre)!;
      const despues = regenerada.find((i) => i.nombre === nombre)!;
      expect(despues.estado).toBe('tengo');
      expect(despues.marcadoEnCompra).toBe(true);
      expect(despues.aportes).toEqual(antes.aportes);
      expect(despues.cantidades).toEqual(antes.cantidades);
    }
    // Los demás siguen pendientes y sin marca
    for (const i of regenerada.slice(2)) {
      expect(i.estado).toBe('comprar');
      expect('marcadoEnCompra' in i).toBe(false);
    }
    expect(resumenListaCompra(regenerada)).toEqual(resumenListaCompra(marcada));
  });

  it('W10. Un aporte de Cocinar convive con el de Planificar al regenerar y no pierde la marca ni duplica la porción', () => {
    const plan = generar(['D1'], []);
    const conCocinar = agregarFaltantesConAportes({
      listaActual: plan,
      faltantes: ['Quinoa'],
      alimentosEnCasa: [],
      codigoPreparacion: 'C9',
      enfoques: [],
    });
    const quinoa = conCocinar.find((i) => i.nombre === 'Quinoa');
    expect(quinoa).toBeDefined();
    const marcada = alternarMarcaCompra(conCocinar, 'Quinoa');
    const regenerada = generar(['D1'], [], marcada);
    const despues = regenerada.find((i) => i.nombre === 'Quinoa')!;
    expect(despues.marcadoEnCompra).toBe(true);
    expect(despues.aportes).toEqual(marcada.find((i) => i.nombre === 'Quinoa')!.aportes);
    expect(describirCantidadItem(despues)).toEqual(describirCantidadItem(marcada.find((i) => i.nombre === 'Quinoa')!));
  });

  it('W11. Migrar nombres guardados conserva la marca de compra, también al fusionar dos ítems renombrados', () => {
    const lista = [
      item('Queso fresco', 'tengo', { marcadoEnCompra: true }),
      item('Tomate', 'comprar'),
    ];
    const { lista: migrada } = migrarNombresGuardados(lista, []);
    const queso = migrada.find((i) => i.nombre === 'Queso cremoso')!;
    expect(queso.estado).toBe('tengo');
    expect(queso.marcadoEnCompra).toBe(true);

    const fusion = migrarNombresGuardados(
      [
        item('Queso fresco', 'tengo', { marcadoEnCompra: true }),
        item('Queso cremoso', 'tengo', { marcadoEnCompra: true }),
      ],
      []
    ).lista;
    expect(fusion).toHaveLength(1);
    expect(estaMarcadoEnCompra(fusion[0])).toBe(true);

    // Si la fusión queda pendiente, no arrastra la marca
    const pendiente = migrarNombresGuardados(
      [item('Queso fresco', 'tengo', { marcadoEnCompra: true }), item('Queso cremoso', 'comprar')],
      []
    ).lista;
    expect(pendiente).toHaveLength(1);
    expect(pendiente[0].estado).toBe('comprar');
    expect(estaMarcadoEnCompra(pendiente[0])).toBe(false);
  });
});

describe('V6 UX08: Copiar pendientes y cantidades totales', () => {
  it('K1. Copia solo los alimentos sin tachar, uno por línea, sin categorías ni comidas', () => {
    const lista = generar(['D1', 'A11', 'C9'], []);
    const marcada = alternarMarcaCompra(lista, lista[0].nombre);
    const texto = textoPendientes(marcada);
    const lineas = texto.split('\n');
    expect(lineas).toHaveLength(lista.length - 1);
    expect(texto).not.toContain(lista[0].nombre);
    for (const l of lineas) expect(l).toMatch(/^- \S/);
    expect(texto).not.toMatch(/Frutas y verduras|Carnes y huevos|Lácteos|Desayuno|Almuerzo|Cena|:/);
  });

  it('K2. Con cantidades activas agrega el total de compra a cada alimento sin tachar y omite los tachados', () => {
    const lista = generar(['D1', 'A11', 'C9'], []);
    const huevo = lista.find((i) => i.nombre === 'Huevo')!;
    expect(describirCantidadItem(huevo)?.texto).toBe('≈ 2 huevos (100 g)');
    const texto = textoPendientes(lista, { incluirCantidades: true });
    expect(texto).toContain('- Huevo: ≈ 2 huevos (100 g)');
    expect(texto).toContain('- Quinoa: ≈ 96 g (peso seco)');

    const marcada = alternarMarcaCompra(lista, 'Huevo');
    const conMarca = textoPendientes(marcada, { incluirCantidades: true });
    expect(conMarca).not.toContain('Huevo');
    expect(conMarca).toContain('- Quinoa: ≈ 96 g (peso seco)');
    // Sin la opción no agrega ninguna cantidad
    expect(textoPendientes(marcada)).not.toMatch(/\d/);
  });

  it('K3. Un ítem Ya lo tengo no se copia, tenga o no la marca de compra', () => {
    const lista = [
      item('Tomate', 'comprar'),
      item('Huevo', 'tengo', { marcadoEnCompra: true }),
      item('Espinaca', 'tengo'),
    ];
    expect(textoPendientes(lista)).toBe('- Tomate');
    expect(textoPendientes([])).toBe('');
  });

  it('K4. Los huevos van en unidades aproximadas con los gramos en segundo lugar y las claras aparecen por separado', () => {
    const lista = generar(['D1', 'A11', 'C9'], []);
    const textos = lista.map((i) => `${i.nombre} ${describirCantidadItem(i)?.texto ?? ''}`);
    expect(textos.some((t) => /^Huevo ≈ \d+ huevos? \(\d+ g\)$/.test(t))).toBe(true);
    // Las claras (D5, D7) son un ítem propio y no se suman a los huevos enteros
    const conClaras = generar(['D1', 'D5', 'D7'], []);
    const claras = conClaras.find((i) => i.nombre === 'Claras')!;
    expect(claras).toBeDefined();
    expect(describirCantidadItem(claras)?.texto).toBe('≈ 7 claras (220 g)');
    expect(describirCantidadItem(conClaras.find((i) => i.nombre === 'Huevo')!)?.texto).toMatch(/^≈ \d+ huevos \(\d+ g\)$/);
    expect(claras.cantidades?.every((c) => c.unidad === 'g' || c.unidad === 'u')).toBe(true);
    expect(new Set(nombres(conClaras)).size).toBe(conClaras.length);
  });
});

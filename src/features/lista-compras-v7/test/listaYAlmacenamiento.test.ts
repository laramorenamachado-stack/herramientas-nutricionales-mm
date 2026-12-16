import { describe, expect, it, vi } from 'vitest';
import {
  VERSION_ALMACENAMIENTO,
  esMiListaValida,
  leerEstadoGuardado,
} from '../lib/almacenamiento';
import {
  agregarFaltantesALista,
  generarListaDesdePlanificar,
  quitarItemDeLista,
  reconciliarConMisAlimentos,
} from '../lib/lista';
import type { ItemLista } from '../types';

describe('lista de compras y persistencia versionada', () => {
  it('12. Regenerar la lista conserva el estado tengo de los ítems que siguen', () => {
    const listaActual: ItemLista[] = [
      {
        nombre: 'Espinaca',
        categoria: 'Frutas y verduras',
        estado: 'tengo',
        comidas: ['Desayuno'],
      },
      {
        nombre: 'Huevo',
        categoria: 'Carnes y huevos',
        estado: 'tengo',
        comidas: ['Desayuno'],
      },
      {
        nombre: 'Remolacha',
        categoria: 'Frutas y verduras',
        estado: 'comprar',
        comidas: ['Merienda'],
      },
    ];

    // D1 lleva: Fajita, Huevo, Queso Port Salut, Espinaca
    const regenerada = generarListaDesdePlanificar({
      preparacionesElegidas: ['D1'],
      comidasElegidas: ['Desayuno'],
      enfoques: [],
      alimentosEnCasa: [],
      listaActual,
    });

    const porNombre = new Map(regenerada.map((item) => [item.nombre, item]));
    expect(porNombre.get('Espinaca')?.estado).toBe('tengo');
    expect(porNombre.get('Huevo')?.estado).toBe('tengo');
    expect(porNombre.get('Fajita')?.estado).toBe('comprar');
    expect(porNombre.get('Queso Port Salut')?.estado).toBe('comprar');
    expect(porNombre.has('Remolacha')).toBe(false);

    // Agregar faltantes no fuerza 'tengo' a 'comprar'
    const conFaltantes = agregarFaltantesALista(
      regenerada,
      ['Espinaca', 'Tomate'],
      []
    );
    const porNombreFaltantes = new Map(
      conFaltantes.map((item) => [item.nombre, item])
    );
    expect(porNombreFaltantes.get('Espinaca')?.estado).toBe('tengo');
    expect(porNombreFaltantes.get('Tomate')?.estado).toBe('comprar');
  });

  it('13. Un valor guardado con el formato anterior se migra sin perder la lista', () => {
    const listaLegacy: ItemLista[] = [
      {
        nombre: 'Espinaca',
        categoria: 'Frutas y verduras',
        estado: 'tengo',
        comidas: ['Desayuno'],
      },
      {
        nombre: 'Huevo',
        categoria: 'Carnes y huevos',
        estado: 'comprar',
        comidas: ['Desayuno'],
      },
    ];

    window.localStorage.setItem('mm-mi-lista', JSON.stringify(listaLegacy));

    const leida = leerEstadoGuardado('mm-mi-lista', [], esMiListaValida);
    expect(leida).toEqual(listaLegacy);

    const guardadoNuevo = JSON.parse(
      window.localStorage.getItem('mm-mi-lista') ?? 'null'
    );
    expect(guardadoNuevo).toEqual({
      version: VERSION_ALMACENAMIENTO,
      data: listaLegacy,
    });
  });

  it('14. Un valor guardado corrupto devuelve el estado inicial sin lanzar error', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    window.localStorage.setItem('mm-mi-lista', '{json roto');

    const resultado = leerEstadoGuardado('mm-mi-lista', [], esMiListaValida);
    expect(resultado).toEqual([]);
    expect(warnSpy).toHaveBeenCalled();

    warnSpy.mockClear();
    window.localStorage.setItem(
      'mm-mi-lista',
      JSON.stringify({ version: 1, data: [{ invalido: true }] })
    );

    const resultadoInvalido = leerEstadoGuardado(
      'mm-mi-lista',
      [],
      esMiListaValida
    );
    expect(resultadoInvalido).toEqual([]);
    expect(warnSpy).toHaveBeenCalled();
  });

  it('25. Una lista guardada con un nombre que no existe en ALIMENTOS se carga completa, sin error y sin perder ítems', () => {
    const listaConNoReconocido: ItemLista[] = [
      {
        nombre: 'Espinaca',
        categoria: 'Frutas y verduras',
        estado: 'comprar',
        comidas: ['Desayuno'],
      },
      {
        nombre: 'Alimento renombrado V4',
        categoria: 'Sin clasificar',
        estado: 'tengo',
        comidas: ['Cena'],
      },
    ];

    window.localStorage.setItem(
      'mm-mi-lista',
      JSON.stringify({
        version: VERSION_ALMACENAMIENTO,
        data: listaConNoReconocido,
      })
    );

    const leida = leerEstadoGuardado('mm-mi-lista', [], esMiListaValida);
    expect(leida).toEqual(listaConNoReconocido);
    expect(leida).toHaveLength(2);
  });

  it('27. generarListaDesdePlanificar conserva los ítems no reconocidos de la lista anterior y quitarItemDeLista elimina solo el pedido', () => {
    const listaActual: ItemLista[] = [
      {
        nombre: 'Espinaca',
        categoria: 'Frutas y verduras',
        estado: 'comprar',
        comidas: ['Desayuno'],
      },
      {
        nombre: 'Alimento legado fuera de catálogo',
        categoria: 'Otros',
        estado: 'comprar',
        comidas: ['Almuerzo'],
      },
      {
        nombre: 'Segundo legado',
        categoria: 'Sin clasificar',
        estado: 'tengo',
        comidas: [],
      },
    ];

    const regenerada = generarListaDesdePlanificar({
      preparacionesElegidas: ['D1'],
      comidasElegidas: ['Desayuno'],
      enfoques: [],
      alimentosEnCasa: [],
      listaActual,
    });

    const nombres = regenerada.map((i) => i.nombre);
    expect(nombres.slice(-2)).toEqual([
      'Alimento legado fuera de catálogo',
      'Segundo legado',
    ]);

    const trasQuitar = quitarItemDeLista(
      regenerada,
      'Alimento legado fuera de catálogo'
    );
    expect(
      trasQuitar.some((i) => i.nombre === 'Alimento legado fuera de catálogo')
    ).toBe(false);
    expect(trasQuitar.some((i) => i.nombre === 'Segundo legado')).toBe(true);
    expect(trasQuitar.some((i) => i.nombre === 'Espinaca')).toBe(true);
  });

  it('31. Regla de la tarea 6: Mis alimentos prevalece sobre comprar, tengo se conserva, entradas inmutables y limitación 2 documentada', () => {
    const listaBase: ItemLista[] = [
      {
        nombre: 'Espinaca',
        categoria: 'Frutas y verduras',
        estado: 'comprar',
        comidas: ['Desayuno'],
      },
      {
        nombre: 'Huevo',
        categoria: 'Carnes y huevos',
        estado: 'tengo',
        comidas: ['Desayuno'],
      },
      {
        nombre: 'Fajita',
        categoria: 'Cereales, papa y legumbres',
        estado: 'comprar',
        comidas: ['Desayuno'],
      },
    ];
    const alimentosEnCasa = ['Espinaca', 'Queso Port Salut'];
    const snapshotListaBase = JSON.stringify(listaBase);
    const snapshotEnCasa = JSON.stringify(alimentosEnCasa);

    // 1. comprar en casa -> tengo; tengo sin estar en casa -> tengo; comprar fuera de casa -> comprar
    const reconciliada = reconciliarConMisAlimentos(listaBase, alimentosEnCasa);
    expect(new Map(reconciliada.map((i) => [i.nombre, i.estado]))).toEqual(
      new Map([
        ['Espinaca', 'tengo'],
        ['Huevo', 'tengo'],
        ['Fajita', 'comprar'],
      ])
    );

    // 2. generarListaDesdePlanificar: comprar con ítem en Mis alimentos pasa a tengo;
    // tengo previo sin estar en Mis alimentos se conserva; sin estado previo manda Mis alimentos
    const generada = generarListaDesdePlanificar({
      preparacionesElegidas: ['D1'],
      comidasElegidas: ['Desayuno'],
      enfoques: [],
      alimentosEnCasa,
      listaActual: listaBase,
    });
    expect(new Map(generada.map((i) => [i.nombre, i.estado]))).toEqual(
      new Map([
        ['Fajita', 'comprar'],
        ['Huevo', 'tengo'],
        ['Queso Port Salut', 'tengo'],
        ['Espinaca', 'tengo'],
      ])
    );

    // 3. agregarFaltantesALista reconcilia primero y agrega faltantes nuevos en comprar
    const conFaltantes = agregarFaltantesALista(
      listaBase,
      ['Tomate', 'Espinaca'],
      alimentosEnCasa
    );
    expect(new Map(conFaltantes.map((i) => [i.nombre, i.estado]))).toEqual(
      new Map([
        ['Espinaca', 'tengo'],
        ['Huevo', 'tengo'],
        ['Fajita', 'comprar'],
        ['Tomate', 'comprar'],
      ])
    );

    // 4. Ninguna función modifica sus entradas
    expect(JSON.stringify(listaBase)).toBe(snapshotListaBase);
    expect(JSON.stringify(alimentosEnCasa)).toBe(snapshotEnCasa);

    // 5. Limitación conocida 2: un ítem que pasó a tengo por Mis alimentos sigue en tengo si después se destilda en Mis alimentos
    const luegoDeDestildar = reconciliarConMisAlimentos(reconciliada, []);
    expect(
      luegoDeDestildar.find((i) => i.nombre === 'Espinaca')?.estado
    ).toBe('tengo');
  });

  it('32. Un valor guardado corrupto o inválido deja el texto original en una entrada .respaldo y devuelve el inicial', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    const textoCorrupto = '{lista: rota';
    window.localStorage.setItem('mm-mi-lista', textoCorrupto);

    const resultadoCorrupto = leerEstadoGuardado(
      'mm-mi-lista',
      [],
      esMiListaValida
    );
    expect(resultadoCorrupto).toEqual([]);
    expect(window.localStorage.getItem('mm-mi-lista.respaldo')).toBe(
      textoCorrupto
    );

    const textoInvalido = JSON.stringify({ version: 1, data: 'no-es-array' });
    window.localStorage.setItem('mm-mi-lista', textoInvalido);

    const resultadoInvalido = leerEstadoGuardado(
      'mm-mi-lista',
      [],
      esMiListaValida
    );
    expect(resultadoInvalido).toEqual([]);
    expect(window.localStorage.getItem('mm-mi-lista.respaldo')).toBe(
      textoInvalido
    );
  });
});

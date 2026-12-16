import { afterEach, describe, expect, it, vi } from 'vitest';
import { RENOMBRES } from '../data/v6/alimentosV6';
import {
  esMiListaValida,
  leerEstadoGuardado,
  limpiarRespaldosAlmacenamiento,
} from '../lib/almacenamiento';
import type { ItemLista } from '../types';
import { leerCsvDatosV6 } from './helpers/csv';

describe('V6 migración de renombres, fusión de duplicados, respaldo y Borrar todo', () => {
  afterEach(() => {
    localStorage.clear();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('N9a. Aplica los 14 pares de Renombres.csv, fusiona duplicados, conserva desconocidos, es idempotente y mantiene totales', async () => {
    const renombresCsv = leerCsvDatosV6('Renombres.csv');
    expect(renombresCsv).toHaveLength(14);
    expect(RENOMBRES).toHaveLength(14);

    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      MOSTRAR_CANTIDADES_EN_DETALLE: false,
      MOSTRAR_CANTIDADES_EN_LISTA: false,
      MOSTRAR_COPIAR_PENDIENTES: false,
      MOSTRAR_MARCAS_REFERENCIA: false,
      MOSTRAR_NUTRICION_EN_DETALLE: false,
      USAR_CATALOGO_REVISION: true,
      MOSTRAR_ETIQUETAS_NUEVAS: false,
      USAR_VARIANTES_SIN_TACC: false,
      USAR_FOTOS_NUEVAS: false,
      PORCIONES_POR_PREPARACION: 1,
    }));

    const { aplicarRenombres, migrarNombresGuardados } = await import(
      '../lib/renombres'
    );

    // Cada par de Renombres.csv
    for (const par of renombresCsv) {
      expect(aplicarRenombres(par.nombreAnterior)).toBe(par.nombreNuevo);
    }
    expect(aplicarRenombres('Yogur griego')).toBe('Yogur alto en proteínas');
    expect(aplicarRenombres('Alimento inexistente')).toBe('Alimento inexistente');

    // Lista sin colisiones conserva cantidad exacta de ítems y cantidades guardadas
    const listaSinColision: ItemLista[] = [
      {
        nombre: 'Yogur griego',
        categoria: 'Lácteos',
        estado: 'comprar',
        comidas: ['Desayuno'],
        cantidad: 150,
        unidad: 'g',
      },
      {
        nombre: 'Pescado',
        categoria: 'Carnes y huevos',
        estado: 'tengo',
        comidas: ['Cena'],
      },
      {
        nombre: 'Marca heredada V4',
        categoria: 'Sin clasificar',
        estado: 'comprar',
        comidas: ['Almuerzo'],
      },
    ];
    const casaSinColision = ['Yogur griego', 'Hojas verdes', 'Marca heredada V4'];

    const resUnico = migrarNombresGuardados(listaSinColision, casaSinColision);
    expect(resUnico.lista).toHaveLength(listaSinColision.length);
    expect(resUnico.alimentosEnCasa).toHaveLength(casaSinColision.length);
    expect(resUnico.lista[0]).toMatchObject({
      nombre: 'Yogur alto en proteínas',
      cantidad: 150,
      unidad: 'g',
    });
    expect(resUnico.lista[1].nombre).toBe('Merluza');
    expect(resUnico.lista[2].nombre).toBe('Marca heredada V4');
    expect(resUnico.alimentosEnCasa).toEqual([
      'Yogur alto en proteínas',
      'Lechuga',
      'Marca heredada V4',
    ]);

    // Fusión de duplicados (Queso + Queso fresco -> Queso cremoso, Pechuga de pollo + Pollo o pavo -> Pollo)
    const listaConDuplicados: ItemLista[] = [
      {
        nombre: 'Queso',
        categoria: 'Lácteos',
        estado: 'tengo',
        comidas: ['Desayuno'],
        cantidad: 50,
        unidad: 'g',
      },
      {
        nombre: 'Queso fresco',
        categoria: 'Lácteos',
        estado: 'comprar',
        comidas: ['Merienda', 'Desayuno'],
        cantidad: 30,
        unidad: 'g',
      },
      {
        nombre: 'Pechuga de pollo',
        categoria: 'Carnes y huevos',
        estado: 'tengo',
        comidas: ['Almuerzo'],
      },
      {
        nombre: 'Pollo o pavo',
        categoria: 'Carnes y huevos',
        estado: 'tengo',
        comidas: ['Cena'],
      },
    ];
    const casaDuplicados = ['Queso', 'Queso fresco', 'Pechuga de pollo'];

    const resFusion = migrarNombresGuardados(listaConDuplicados, casaDuplicados);
    // 4 ítems origen con 2 pares que colisionan -> 2 ítems fusionados únicos
    expect(resFusion.lista).toHaveLength(2);
    const queso = resFusion.lista.find((i) => i.nombre === 'Queso cremoso')!;
    expect(queso.estado).toBe('comprar'); // uno comprar y otro tengo -> comprar
    expect(queso.comidas).toEqual(['Desayuno', 'Merienda']);
    expect(queso.cantidad).toBeUndefined(); // más de 1 origen descarta cantidad

    const pollo = resFusion.lista.find((i) => i.nombre === 'Pollo')!;
    expect(pollo.estado).toBe('tengo'); // todos tengo -> tengo
    expect(pollo.comidas).toEqual(['Almuerzo', 'Cena']);

    expect(resFusion.alimentosEnCasa).toEqual(['Queso cremoso', 'Pollo']);

    // Idempotencia
    const segundaPasada = migrarNombresGuardados(
      resFusion.lista,
      resFusion.alimentosEnCasa
    );
    expect(segundaPasada).toEqual(resFusion);
  });

  it('N9b. Con USAR_CATALOGO_REVISION en false no migra nombres y Borrar todo elimina claves .respaldo', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      MOSTRAR_CANTIDADES_EN_DETALLE: false,
      MOSTRAR_CANTIDADES_EN_LISTA: false,
      MOSTRAR_COPIAR_PENDIENTES: false,
      MOSTRAR_MARCAS_REFERENCIA: false,
      MOSTRAR_NUTRICION_EN_DETALLE: false,
      USAR_CATALOGO_REVISION: false,
      MOSTRAR_ETIQUETAS_NUEVAS: false,
      USAR_VARIANTES_SIN_TACC: false,
      USAR_FOTOS_NUEVAS: false,
      PORCIONES_POR_PREPARACION: 1,
    }));

    const { migrarNombresGuardados } = await import('../lib/renombres');
    const entradaLista: ItemLista[] = [
      {
        nombre: 'Yogur griego',
        categoria: 'Lácteos',
        estado: 'comprar',
        comidas: ['Desayuno'],
      },
    ];
    const entradaCasa = ['Pescado'];

    const sinCambios = migrarNombresGuardados(entradaLista, entradaCasa);
    expect(sinCambios.lista).toEqual(entradaLista);
    expect(sinCambios.alimentosEnCasa).toEqual(entradaCasa);

    // Respaldo preservado al leer y eliminado al limpiarRespaldosAlmacenamiento
    const claveLista = 'mm-lista-v1';
    localStorage.setItem(claveLista, 'corrupto');
    const leida = leerEstadoGuardado<ItemLista[]>(claveLista, [], esMiListaValida);
    expect(leida).toEqual([]);
    expect(localStorage.getItem(`${claveLista}.respaldo`)).toBe('corrupto');

    limpiarRespaldosAlmacenamiento();
    expect(localStorage.getItem(`${claveLista}.respaldo`)).toBeNull();
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import * as flagsReales from '../config/flags';
import { ESTADO_GLUTEN } from '../data/v6/alimentosV6';
import { VARIANTES_V6 } from '../data/v6/variantesV6';
import { BANDERAS_BOOLEANAS, valorEsperado } from './helpers/banderas';
import { leerCsvDatosV6 } from './helpers/csv';

describe('V6 datos del paquete, integridad y banderas reales según la activación aprobada', () => {
  afterEach(() => {
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('N1. Los 13 CSV tienen exactamente los conteos esperados, códigos/nombres únicos, distribución D16 A19 M16 C20 e integridad de alimentos', async () => {
    const conteosEsperados: Array<[string, number]> = [
      ['Preparaciones.csv', 71],
      ['Ingredientes.csv', 348],
      ['Ingredientes_variantes.csv', 75],
      ['Composicion.csv', 85],
      ['Variantes.csv', 15],
      ['Marcas.csv', 11],
      ['Alimentos_nuevos.csv', 30],
      ['Renombres.csv', 14],
      ['Densidades.csv', 3],
      ['Alimentos_gluten.csv', 84],
      ['Peso_unidad.csv', 2],
      ['Nutricion_revision.csv', 71],
      ['Cobertura_recalculada.csv', 32],
    ];

    for (const [archivo, esperado] of conteosEsperados) {
      expect(leerCsvDatosV6(archivo), archivo).toHaveLength(esperado);
    }

    const preparacionesCsv = leerCsvDatosV6('Preparaciones.csv');
    const codigos = new Set(preparacionesCsv.map((p) => p.codigo));
    const nombres = new Set(preparacionesCsv.map((p) => p.nombre));
    expect(codigos.size).toBe(71);
    expect(nombres.size).toBe(71);

    const porComida = {
      Desayuno: 0,
      Almuerzo: 0,
      Merienda: 0,
      Cena: 0,
    };
    let originales = 0;
    let adicionales = 0;
    let alternativas = 0;

    for (const p of preparacionesCsv) {
      porComida[p.comida as keyof typeof porComida] += 1;
      if (p.origen === 'original') originales += 1;
      if (p.origen === 'adicional') adicionales += 1;
      if (p.origen === 'alternativa') {
        alternativas += 1;
        expect(codigos.has(p.idOriginal), p.codigo).toBe(true);
      }
    }

    expect(porComida).toEqual({
      Desayuno: 16,
      Almuerzo: 19,
      Merienda: 16,
      Cena: 20,
    });
    expect(originales).toBe(39);
    expect(adicionales).toBe(25);
    expect(alternativas).toBe(7);

    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      MOSTRAR_CANTIDADES_EN_DETALLE: false,
      MOSTRAR_CANTIDADES_EN_LISTA: false,
      MOSTRAR_COPIAR_PENDIENTES: false,
      MOSTRAR_MARCAS_REFERENCIA: false,
      MOSTRAR_NUTRICION_EN_DETALLE: false,
      USAR_CATALOGO_REVISION: true,
      MOSTRAR_ETIQUETAS_NUEVAS: false,
      USAR_VARIANTES_SIN_TACC: true,
      USAR_FOTOS_NUEVAS: false,
      PORCIONES_POR_PREPARACION: 1,
    }));

    const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
    const { obtenerAlimentosActivos } = await import('../data/datosNutricion');
    const { resolverVariante } = await import('../lib/variantes');
    const { obtenerVariantesActivas } = await import('../data/variantes');

    const catalogo = obtenerCatalogoActivo();
    const alimentosActivos = obtenerAlimentosActivos();
    expect(catalogo).toHaveLength(71);
    expect(alimentosActivos).toHaveLength(84);

    const nombresActivos = new Set(alimentosActivos.map((a) => a.nombre));
    expect(nombresActivos.has('Yogur griego')).toBe(false);
    expect(nombresActivos.has('Yogur alto en proteínas')).toBe(true);
    expect(nombresActivos.has('Frutas frescas')).toBe(true);
    expect(nombresActivos.has('Verduras')).toBe(true);
    expect(nombresActivos.has('Verduras para asar')).toBe(true);
    expect(nombresActivos.has('Avena sin TACC')).toBe(true);

    const glutenSet = new Set(ESTADO_GLUTEN.map((e) => e.alimento));
    expect(glutenSet.size).toBe(84);

    const variantes = obtenerVariantesActivas();
    expect(variantes).toHaveLength(15);

    for (const prep of catalogo) {
      for (const alimento of prep.alimentos) {
        expect(nombresActivos.has(alimento), `${prep.codigo} -> ${alimento}`).toBe(true);
        expect(glutenSet.has(alimento), `${prep.codigo} gluten -> ${alimento}`).toBe(true);
      }
      const resVar = resolverVariante(prep, 'sin_tacc', variantes);
      if (resVar.esVariante) {
        for (const alimento of resVar.alimentos) {
          expect(
            nombresActivos.has(alimento),
            `var ${prep.codigo} -> ${alimento}`
          ).toBe(true);
          expect(
            glutenSet.has(alimento),
            `var ${prep.codigo} gluten -> ${alimento}`
          ).toBe(true);
        }
      }
    }

    for (const v of VARIANTES_V6) {
      for (const alimento of v.alimentos) {
        expect(nombresActivos.has(alimento), `v6 ${v.codigoBase} -> ${alimento}`).toBe(
          true
        );
        expect(glutenSet.has(alimento), `v6 ${v.codigoBase} gluten -> ${alimento}`).toBe(
          true
        );
      }
    }
  });

  it('N16. Las banderas booleanas de src/config/flags.ts coinciden con la activación aprobada, las demás valen false y PORCIONES_POR_PREPARACION vale 1', () => {
    const reales = flagsReales as unknown as Record<string, unknown>;
    for (const nombre of BANDERAS_BOOLEANAS) {
      expect(reales[nombre], nombre).toBe(valorEsperado(nombre));
    }
    expect(flagsReales.PORCIONES_POR_PREPARACION).toBe(1);
  });
});

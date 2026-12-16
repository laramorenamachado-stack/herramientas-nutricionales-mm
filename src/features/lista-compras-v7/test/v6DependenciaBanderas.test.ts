import { afterEach, describe, expect, it, vi } from 'vitest';

const FLAGS_BASE = {
  MOSTRAR_CANTIDADES_EN_DETALLE: false,
  MOSTRAR_CANTIDADES_EN_LISTA: false,
  MOSTRAR_COPIAR_PENDIENTES: false,
  MOSTRAR_MARCAS_REFERENCIA: false,
  MOSTRAR_NUTRICION_EN_DETALLE: false,
  USAR_CATALOGO_REVISION: false,
  MOSTRAR_ETIQUETAS_NUEVAS: false,
  USAR_VARIANTES_SIN_TACC: false,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1 as const,
};

describe('V6 dependencia entre USAR_VARIANTES_SIN_TACC y USAR_CATALOGO_REVISION', () => {
  afterEach(() => {
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('D1. Con USAR_VARIANTES_SIN_TACC en true y USAR_CATALOGO_REVISION en false no hay variantes activas y Sin TACC usa la sustitución heredada sin alimentos inexistentes', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      ...FLAGS_BASE,
      USAR_VARIANTES_SIN_TACC: true,
    }));

    const { obtenerVariantesActivas, VARIANTES } = await import('../data/variantes');
    expect(obtenerVariantesActivas()).toEqual([]);
    expect(VARIANTES).toEqual([]);

    const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
    const {
      cumpleEnfoques,
      esAlimentoConocido,
      resolverAlimentosPreparacion,
    } = await import('../data/datosNutricion');
    const { evaluarPreparacion } = await import('../lib/etiquetas');

    const catalogo = obtenerCatalogoActivo();
    expect(catalogo).toHaveLength(39);
    for (const prep of catalogo) {
      if (!cumpleEnfoques(prep, ['Sin TACC'])) continue;
      const alimentos = resolverAlimentosPreparacion(prep, ['Sin TACC']);
      for (const alimento of alimentos) {
        expect(esAlimentoConocido(alimento.nombre)).toBe(true);
      }
      expect(() => evaluarPreparacion(prep, ['Sin TACC'])).not.toThrow();
    }
  });

  it('D2. Con las dos banderas en true las variantes están activas', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      ...FLAGS_BASE,
      USAR_CATALOGO_REVISION: true,
      USAR_VARIANTES_SIN_TACC: true,
    }));

    const { obtenerVariantesActivas } = await import('../data/variantes');
    expect(obtenerVariantesActivas()).toHaveLength(15);
  });
});

describe('V6 banderas efectivas: cada bandera dependiente vale solo si el catálogo está activo', () => {
  afterEach(() => {
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('D3. Las tres banderas efectivas son la conjunción exacta de su bandera y del catálogo, en las 16 combinaciones', async () => {
    const valores = [false, true];
    for (const catalogo of valores) {
      for (const variantes of valores) {
        for (const etiquetas of valores) {
          for (const cantidades of valores) {
            vi.resetModules();
            vi.doMock('../config/flags', () => ({
              ...FLAGS_BASE,
              USAR_CATALOGO_REVISION: catalogo,
              USAR_VARIANTES_SIN_TACC: variantes,
              MOSTRAR_ETIQUETAS_NUEVAS: etiquetas,
              MOSTRAR_CANTIDADES_EN_LISTA: cantidades,
            }));
            const efectivas = await import('../config/banderasEfectivas');
            expect(efectivas.VARIANTES_SIN_TACC_EFECTIVAS).toBe(catalogo && variantes);
            expect(efectivas.ETIQUETAS_NUEVAS_EFECTIVAS).toBe(catalogo && etiquetas);
            expect(efectivas.CANTIDADES_EN_LISTA_EFECTIVAS).toBe(catalogo && cantidades);
          }
        }
      }
    }
  });

  it('D4. Con el catálogo apagado y las demás banderas en true, no hay variantes ni cantidades y la lista de alimentos es la heredada', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      ...FLAGS_BASE,
      MOSTRAR_CANTIDADES_EN_LISTA: true,
      MOSTRAR_ETIQUETAS_NUEVAS: true,
      USAR_VARIANTES_SIN_TACC: true,
    }));

    const { generarListaDesdePlanificar } = await import('../lib/lista');
    const { CANTIDADES_EN_LISTA_EFECTIVAS } = await import('../config/banderasEfectivas');
    const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
    const { esAlimentoConocido } = await import('../data/datosNutricion');
    expect(CANTIDADES_EN_LISTA_EFECTIVAS).toBe(false);

    const catalogo = obtenerCatalogoActivo();
    expect(catalogo).toHaveLength(39);
    const lista = generarListaDesdePlanificar({
      preparacionesElegidas: catalogo.map((p) => p.codigo),
      comidasElegidas: ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'],
      enfoques: ['Sin TACC'],
      alimentosEnCasa: [],
      listaActual: [],
      calcularCantidades: CANTIDADES_EN_LISTA_EFECTIVAS,
    });
    expect(lista.length).toBeGreaterThan(0);
    for (const item of lista) {
      expect(esAlimentoConocido(item.nombre)).toBe(true);
      expect(item.cantidades).toBeUndefined();
      expect(item.aportes).toBeUndefined();
    }
  });
});

describe('V6 pendientes históricos que los datos de V6 ya resolvieron', () => {
  afterEach(() => {
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('D5. Con el catálogo apagado se mantienen los 28 pendientes heredados', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({ ...FLAGS_BASE }));
    const { PENDIENTES } = await import('../data/datosNutricion');
    expect(Object.keys(PENDIENTES)).toHaveLength(28);
    expect(PENDIENTES.A9).toBe('Falta listar el huevo');
    expect(PENDIENTES.A10).toBe('Falta listar el huevo');
    expect(PENDIENTES.M1).toBe('Tipo de pan');
  });

  it('D6. Con el catálogo activo se retiran los 8 pendientes que V6 y las decisiones del 14/12 resolvieron, y el cierre del 15/12 deja solo 8 pendientes reales', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({ ...FLAGS_BASE, USAR_CATALOGO_REVISION: true }));
    const { PENDIENTES, PENDIENTES_RESUELTOS_EN_V6 } = await import('../data/datosNutricion');
    const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
    expect(PENDIENTES_RESUELTOS_EN_V6).toEqual(['A9', 'A10', 'M1', 'A3', 'M3', 'C12', 'C13', 'C15']);
    expect(Object.keys(PENDIENTES).sort()).toEqual(['A1', 'A2', 'C11', 'C2', 'C4', 'C7', 'D1', 'M2']);
    for (const codigo of PENDIENTES_RESUELTOS_EN_V6) {
      expect(PENDIENTES[codigo]).toBeUndefined();
    }
    const porCodigo = new Map(obtenerCatalogoActivo().map((p) => [p.codigo, p]));
    expect(porCodigo.get('A9')?.alimentos).toContain('Huevo');
    expect(porCodigo.get('A10')?.alimentos).toContain('Huevo');
    expect(porCodigo.get('M1')?.alimentos).toContain('Pan integral');
    expect(porCodigo.get('M1')?.alimentos).not.toContain('Pan');
    expect(PENDIENTES.D1).toContain('Port Salut');
    // A3, M3, C12, C13 y C15 se resuelven con los datos aprobados del catálogo V6
    const { VARIANTES_V6 } = await import('../data/v6/variantesV6');
    expect(VARIANTES_V6.find((v) => v.codigoBase === 'A3')?.alimentos).toContain('Tortilla sin TACC');
    expect(porCodigo.get('M3')?.alimentos).toContain('Jamón cocido');
    expect(porCodigo.get('M3')?.alimentos).not.toContain('Lomito');
    expect(porCodigo.get('C12')?.alimentos).toEqual(expect.arrayContaining(['Choclo', 'Tomates cherry', 'Rebozador']));
    expect(porCodigo.get('C13')?.alimentos).toContain('Calabaza');
    expect(porCodigo.get('C13')?.alimentos).not.toContain('Huevo');
    expect(porCodigo.get('C15')?.alimentos).toEqual(expect.arrayContaining(['Garbanzos', 'Zanahoria']));
  });

  it('D6b. Con el catálogo apagado los 28 pendientes de V5 siguen vigentes', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({ ...FLAGS_BASE, USAR_CATALOGO_REVISION: false }));
    const { PENDIENTES } = await import('../data/datosNutricion');
    expect(Object.keys(PENDIENTES)).toHaveLength(28);
    for (const codigo of ['A3', 'M3', 'C12', 'C13', 'C15']) expect(PENDIENTES[codigo]).toBeDefined();
  });
});


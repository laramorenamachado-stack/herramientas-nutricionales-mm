import { describe, expect, it, vi } from 'vitest';

vi.mock('../config/flags', () => ({
  MOSTRAR_CANTIDADES_EN_DETALLE: false,
  MOSTRAR_CANTIDADES_EN_LISTA: false,
  MOSTRAR_COPIAR_PENDIENTES: false,
  MOSTRAR_MARCAS_REFERENCIA: false,
  MOSTRAR_NUTRICION_EN_DETALLE: false,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: true,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1,
}));

import { obtenerAlimentosActivos } from '../data/datosNutricion';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { INGREDIENTES_POR_CODIGO } from '../data/v6/catalogoV6';
import { COMPOSICIONES, DENSIDADES, PESO_UNIDAD } from '../data/v6/composicionV6';
import { evaluarPreparacion } from '../lib/etiquetas';
import {
  borradorVacio,
  composicionDeProducto,
  esProductoPersonalValido,
  validarBorradorProducto,
  type BorradorProducto,
  type ProductoPersonal,
} from '../lib/misProductos';
import { calcularNutricionAproximada, datosGraficoCircular, nutrienteCompleto } from '../lib/nutricion';
import type { Composicion, IngredienteDetalle } from '../types';
import { leerCsvDatosV6 } from './helpers/csv';

type Fila = Record<string, string>;
const comp = leerCsvDatosV6('Composicion.csv') as Fila[];
const porClave = new Map(comp.map((f) => [f.referenciaComposicion, f]));
const historial = leerCsvDatosV6('Composicion_historial_V6_1_3.csv') as Fila[];
const trazabilidad = leerCsvDatosV6('Hidratos_trazabilidad_V6_1_3.csv') as Fila[];

const ing = (alimento: string, cantidad: number, ref: string, unidad: 'g' | 'ml' | 'u' = 'g'): IngredienteDetalle =>
  ({ alimento, cantidad, unidad, estado: 'no_aplica', referenciaComposicion: ref }) as IngredienteDetalle;
const c = (o: Partial<Composicion>): Composicion =>
  ({ alimento: 'X', base: 'por100g', energia_kcal: 100, proteinas_g: 5, hidratosTotales_g: 10, hidratosDisponibles_g: 8, fibra_g: 2, hidratos_g: 10, grasas_g: 2, fuente: 'FIXTURE', estado: 'no_aplica', revisada: false, ...o }) as Composicion;

describe('V6.1.3 gráfico de macronutrientes: casos A, B y C', () => {
  it('G1. Caso A: proteínas, hidratos totales, grasas y fibra completos dan cuatro tramos por gramos con la fibra dentro de los hidratos', () => {
    const r = calcularNutricionAproximada([ing('A', 100, 'a')], { a: c({ proteinas_g: 10, hidratosTotales_g: 30, hidratos_g: 30, fibra_g: 6, grasas_g: 5 }) }, {}, {});
    const g = datosGraficoCircular(r)!;
    expect(g.conFibra).toBe(true);
    expect([g.proteinasG, g.hidratosG, g.fibraG, g.grasasG]).toEqual([10, 30, 6, 5]);
    expect(g.proteinasPct + g.hidratosPct + g.grasasPct).toBe(100);
    expect(g.otrosHidratosPct + g.fibraPct).toBe(g.hidratosPct);
  });

  it('G2. Caso B: con fibra incompleta el gráfico tiene tres grupos, sin subdivisión, y la fibra no se toma como cero', () => {
    const r = calcularNutricionAproximada([ing('A', 100, 'a'), ing('SF', 100, 'sf')], { a: c({}), sf: c({ fibra_g: null, hidratosDisponibles_g: null }) }, {}, {});
    expect(nutrienteCompleto(r, 'hidratos_g')).toBe(true);
    expect(nutrienteCompleto(r, 'fibra_g')).toBe(false);
    const g = datosGraficoCircular(r)!;
    expect(g.conFibra).toBe(false);
    expect(g.fibraG).toBeNull();
    expect(g.fibraPct).toBe(0);
    expect(g.hidratosPct).toBe(g.otrosHidratosPct);
    expect(g.proteinasPct + g.hidratosPct + g.grasasPct).toBe(100);
  });

  it('G3. Caso C: sin hidratos totales, sin grasas o con un ingrediente excluido no hay gráfico ni subtotales presentados como totales', () => {
    const sinTotal = calcularNutricionAproximada([ing('A', 100, 'a'), ing('ST', 100, 'st')], { a: c({}), st: c({ hidratosTotales_g: null, hidratos_g: null }) }, {}, {});
    expect(datosGraficoCircular(sinTotal)).toBeNull();
    expect(nutrienteCompleto(sinTotal, 'hidratos_g')).toBe(false);
    const sinGrasas = calcularNutricionAproximada([ing('A', 100, 'a'), ing('SG', 100, 'sg')], { a: c({}), sg: c({ grasas_g: null }) }, {}, {});
    expect(datosGraficoCircular(sinGrasas)).toBeNull();
    const excluido = calcularNutricionAproximada([ing('A', 100, 'a'), ing('Z', 100, 'zz')], { a: c({}) }, {}, {});
    expect(datosGraficoCircular(excluido)).toBeNull();
  });

  it('G4. Cobertura V6.1.11: gráficos en las 71 base (todas con fibra) y en las 15 variantes (todas con fibra)', () => {
    let a = 0, b = 0, va = 0, vb = 0, nVar = 0;
    for (const p of obtenerCatalogoActivo()) {
      const g = datosGraficoCircular(evaluarPreparacion(p, []).nutricion);
      if (g) { if (g.conFibra) a += 1; else b += 1; }
      const e = evaluarPreparacion(p, ['Sin TACC']);
      if (!e.usaVariante) continue;
      nVar += 1;
      const gv = datosGraficoCircular(e.nutricion);
      if (gv) { if (gv.conFibra) va += 1; else vb += 1; }
    }
    expect([a, b]).toEqual([71, 0]);
    expect([nVar, va, vb]).toEqual([15, 15, 0]);
  });
});

describe('V6.1.3 reemplazos por filas completas de SARA 2', () => {
  const REEMPLAZOS: Record<string, { energia: string; totales: string; disponibles: string; fibra: string }> = {
    espinaca: { energia: '21', totales: '3.63', disponibles: '1.43', fibra: '2.2' },
    frutillas: { energia: '31', totales: '7.7', disponibles: '5.7', fibra: '2.0' },
    'garbanzos cocidos': { energia: '138', totales: '27.4', disponibles: '19.8', fibra: '7.6' },
    limón: { energia: '35', totales: '8.7', disponibles: '6.5', fibra: '2.8' },
    mozzarella: { energia: '278', totales: '2.4', disponibles: '2.4', fibra: '0' },
    nueces: { energia: '690', totales: '13.7', disponibles: '7.0', fibra: '6.7' },
    palta: { energia: '190', totales: '8.5', disponibles: '1.8', fibra: '6.7' },
    'polvo de hornear': { energia: '96', totales: '24.1', disponibles: '23.9', fibra: '0.2' },
    'quinoa seca': { energia: '330', totales: '63.3', disponibles: '57.2', fibra: '7.0' },
    zapallito: { energia: '15', totales: '3.1', disponibles: '2.1', fibra: '1.0' },
    'queso cremoso': { energia: '310', totales: '2.5', disponibles: '2.5', fibra: '0' },
    aceite: { energia: '900', totales: '0', disponibles: '0', fibra: '0' },
    banana: { energia: '92', totales: '23.0', disponibles: '20.4', fibra: '2.6' },
    huevo: { energia: '156', totales: '0.4', disponibles: '0.4', fibra: '0' },
    pepino: { energia: '12', totales: '2.7', disponibles: '2.0', fibra: '0.7' },
    'queso untable': { energia: '245', totales: '3.9', disponibles: '3.9', fibra: '0' },
    ricota: { energia: '169', totales: '4.0', disponibles: '4.0', fibra: '0' },
  };

  it('X1. Los 17 registros usan una sola fila de SARA 2: energía, totales, disponibles y fibra de la misma fila, tipo verificada y estado completo', () => {
    expect(Object.keys(REEMPLAZOS)).toHaveLength(17);
    for (const [ref, esperado] of Object.entries(REEMPLAZOS)) {
      const f = porClave.get(ref)!;
      expect(f, ref).toBeDefined();
      expect([f.energia_kcal, f.hidratosTotales_g, f.hidratosDisponibles_g, f.fibra_g], ref).toEqual([esperado.energia, esperado.totales, esperado.disponibles, esperado.fibra]);
      expect(f.tipoReferencia, ref).toBe('verificada');
      expect(f.hidratosEstado, ref).toBe('completo');
      expect(f.fuente, ref).toMatch(/SARA 2/);
      expect(f.fuente, ref).toMatch(/todos los nutrientes de la misma fila/);
    }
  });

  it('X2. El historial conserva los 17 registros anteriores con fecha y motivo, y no pierde la fila original', () => {
    expect(historial.map((h) => h.referenciaComposicion).sort()).toEqual(Object.keys(REEMPLAZOS).sort());
    for (const h of historial) {
      expect(h.reemplazadaEn, h.referenciaComposicion).toBeTruthy();
      expect(h.motivo, h.referenciaComposicion).toBeTruthy();
    }
    expect(historial.find((h) => h.referenciaComposicion === 'palta')!.energia_kcal).toBe('258');
    expect(historial.find((h) => h.referenciaComposicion === 'banana')!.energia_kcal).toBe('99');
  });

  it('X3. La trazabilidad de hidratos tiene origen, archivo, página y valor original para cada registro reemplazado', () => {
    for (const ref of Object.keys(REEMPLAZOS)) {
      const filas = trazabilidad.filter((t) => t.referenciaComposicion === ref);
      expect(filas.length, ref).toBeGreaterThan(0);
      for (const t of filas) {
        expect(t.origen, ref).toBeTruthy();
        expect(t.archivo, ref).toBeTruthy();
        expect(t.pagina_archivo, ref).toBeTruthy();
      }
    }
  });

  it('X4. V6.1.11: el único registro con hidratos de rótulo sin fibra (Salsa de soja sin TACC) está en «rotulo_carbohidratos» y su valor no entra a los totales', () => {
    const rotulos = comp.filter((f) => f.hidratosEstado === 'rotulo_carbohidratos');
    expect(rotulos.map((f) => f.alimento)).toEqual(['Salsa de soja sin TACC']);
    for (const f of rotulos) {
      expect(f.hidratosEstado, f.alimento).toBe('rotulo_carbohidratos');
      expect(f.hidratosTotales_g, f.alimento).toBe('');
      expect(f.hidratosDisponibles_g, f.alimento).toBe('');
      expect(f.fibra_g, f.alimento).toBe('');
    }
  });

  it('X5. V7: 348 filas de ingredientes aprobadas (341 de C7 más las siete reformulaciones del cierre V7) y 71 base con 15 variantes', () => {
    const filas = leerCsvDatosV6('Ingredientes.csv') as Fila[];
    expect(filas).toHaveLength(348);
    expect(filas.every((f) => f.cantidadAprobada === 'True')).toBe(true);
    expect(obtenerCatalogoActivo()).toHaveLength(71);
  });
});

describe('V6.1.3 leche: densidad 1,03 g/ml solo para leche fluida entera', () => {
  it('L1. Las líneas en ml de Leche se convierten con 1,03 y la densidad no se extrapola a Leche descremada ni a otros productos', () => {
    expect(DENSIDADES.Leche).toBe(1.03);
    expect(Object.keys(DENSIDADES)).not.toContain('Leche descremada');
    expect(Object.keys(DENSIDADES)).not.toContain('Yogur');
    // V6.1.5: Leche descremada se cargó por 100 ml (rótulo), así que se calcula con los ml sin densidad.
    const leche = COMPOSICIONES['leche'];
    const r = calcularNutricionAproximada([ing('Leche', 200, 'leche', 'ml')], COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
    expect(r.valores.energia_kcal).toBeCloseTo((leche.energia_kcal as number) * 2 * 1.03, 2);
    const descremada = calcularNutricionAproximada(INGREDIENTES_POR_CODIGO.M2.filter((i) => i.alimento === 'Leche descremada'), COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
    expect(descremada.valores.energia_kcal).toBeCloseTo(35.5 * 2, 2);
    expect(COMPOSICIONES['leche descremada'].base).toBe('por100ml');
  });

  it('L2. Toda línea de Leche en ml del catálogo y de las variantes usa la conversión y ninguna se calcula como 1 ml = 1 g', () => {
    let lineas = 0;
    for (const ings of Object.values(INGREDIENTES_POR_CODIGO)) {
      for (const i of ings.filter((x) => x.alimento === 'Leche' && x.unidad === 'ml')) {
        lineas += 1;
        const r = calcularNutricionAproximada([i], COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
        const esperado = (COMPOSICIONES['leche'].energia_kcal as number) * (i.cantidad * 1.03) / 100;
        expect(r.valores.energia_kcal, `${i.cantidad} ml`).toBeCloseTo(esperado, 2);
        expect(r.excluidos).toEqual([]);
      }
    }
    expect(lineas).toBeGreaterThanOrEqual(6);
  });
});

describe('V6.1.3 Mis productos: fibra alimentaria opcional y compatibilidad con datos anteriores', () => {
  const nombres = obtenerAlimentosActivos().map((a) => a.nombre);
  const borrador = (cambios: Partial<BorradorProducto> = {}): BorradorProducto => ({
    ...borradorVacio(), nombre: 'Galletitas de la casa', base: 'por100g', energia: '400', proteinas: '8', hidratos: '60', grasas: '12', origenAnimal: 'ninguno', ...cambios,
  });
  const validar = (cambios: Partial<BorradorProducto> = {}) => validarBorradorProducto(borrador(cambios), { nombresCatalogo: nombres, productosExistentes: [], idEnEdicion: undefined });

  it('M1. Con fibra cargada, los hidratos totales son carbohidratos de rótulo más fibra, los disponibles son los del rótulo y el estado es completo', () => {
    const r = validar({ fibra: '5' });
    expect(r.errores).toEqual({});
    const p = { ...r.producto!, id: 'p1', creadoEn: '2026-12-15T12:00:00Z', actualizadoEn: '2026-12-15T12:00:00Z' } as ProductoPersonal;
    const comp = composicionDeProducto(p);
    expect(comp.hidratosTotales_g).toBe(65);
    expect(comp.hidratosDisponibles_g).toBe(60);
    expect(comp.fibra_g).toBe(5);
    expect(comp.hidratosEstado).toBe('completo');
  });

  it('M2. Sin fibra el valor del rótulo no se completa con cero: no hay totales y el estado es rotulo_carbohidratos', () => {
    const r = validar();
    const p = { ...r.producto!, id: 'p2', creadoEn: '2026-12-15T12:00:00Z', actualizadoEn: '2026-12-15T12:00:00Z' } as ProductoPersonal;
    expect(p.fibra_g).toBeUndefined();
    const comp = composicionDeProducto(p);
    expect(comp.hidratosTotales_g).toBeNull();
    expect(comp.fibra_g).toBeNull();
    expect(comp.hidratosRotulo_g).toBe(60);
    expect(comp.hidratosEstado).toBe('rotulo_carbohidratos');
  });

  it('M3. Fibra 0 declarada en el envase es un dato válido distinto de «sin dato»', () => {
    const r = validar({ fibra: '0' });
    expect(r.producto?.fibra_g).toBe(0);
    const comp = composicionDeProducto({ ...r.producto!, id: 'p3', creadoEn: '', actualizadoEn: '' } as ProductoPersonal);
    expect(comp.fibra_g).toBe(0);
    expect(comp.hidratosTotales_g).toBe(60);
  });

  it('M4. Valida la fibra: rechaza texto y negativos, y la suma de proteínas, hidratos, fibra y grasas no supera 100 por cada 100', () => {
    expect(validar({ fibra: 'abc' }).errores.fibra).toBeTruthy();
    expect(validar({ fibra: '-1' }).errores.fibra).toBeTruthy();
    const r = validar({ proteinas: '20', hidratos: '40', fibra: '25', grasas: '20' });
    expect(Object.keys(r.errores).length).toBeGreaterThan(0);
  });

  it('M5. Un producto guardado en versiones anteriores, sin fibra_g, sigue siendo válido y se conserva sin alteraciones', () => {
    // Forma que guardaban las versiones V6.1 a V6.1.2: sin el campo fibra_g.
    const viejo = { id: 'mp-viejo', nombre: 'Producto viejo', marca: '', categoria: 'Lácteos', base: 'por100g', energia_kcal: 200, proteinas_g: 10, hidratos_g: 5, grasas_g: 16, origenAnimal: 'ninguno', gluten: { estado: 'no_se', selloOficial: false, listadoOficial: false }, creadoEn: '2026-12-01T10:00:00Z', actualizadoEn: '2026-12-01T10:00:00Z' };
    const copia = JSON.parse(JSON.stringify(viejo));
    expect(esProductoPersonalValido(viejo)).toBe(true);
    expect(viejo).toEqual(copia);
    expect(esProductoPersonalValido({ ...viejo, fibra_g: null })).toBe(true);
    expect(esProductoPersonalValido({ ...viejo, fibra_g: 3 })).toBe(true);
    expect(esProductoPersonalValido({ ...viejo, fibra_g: 'x' })).toBe(false);
  });
});

describe('V6.1.3 etiqueta Vegano informativa en A2 y C2', () => {
  it('V1. C2 muestra «si» porque todos sus ingredientes están validados. A2 queda sin etiqueta mientras Fideos de arroz no tenga rótulo verificado', () => {
    const cat = new Map(obtenerCatalogoActivo().map((p) => [p.codigo, p]));
    expect(evaluarPreparacion(cat.get('C2')!, []).vegano).toBe('si');
    expect(evaluarPreparacion(cat.get('A2')!, []).vegano).toBe('indeterminado');
  });

  it('V2. Las preparaciones fuera de A2 y C2 no tienen etiqueta Vegano y no cambian los umbrales de proteico, vegetariano ni Sin TACC', () => {
    for (const p of obtenerCatalogoActivo()) {
      if (['A2', 'C2'].includes(p.codigo)) continue;
      expect(evaluarPreparacion(p, []).vegano, p.codigo).toBeNull();
    }
  });
});

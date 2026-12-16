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

import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { INGREDIENTES_POR_CODIGO } from '../data/v6/catalogoV6';
import { evaluarPreparacion } from '../lib/etiquetas';
import { calcularNutricionAproximada, datosGraficoCircular } from '../lib/nutricion';
import { PROCEDIMIENTOS_V6 } from '../data/v6/procedimientosV6';
import type { Composicion, IngredienteDetalle } from '../types';
import { leerCsvDatosV6 } from './helpers/csv';

type Fila = Record<string, string>;
const comp = leerCsvDatosV6('Composicion.csv') as Fila[];
const porClave = new Map(comp.map((f) => [f.referenciaComposicion, f]));
const historial = leerCsvDatosV6('Composicion_historial_V6_1_4.csv') as Fila[];
const trazabilidad = leerCsvDatosV6('Hidratos_trazabilidad_V6_1_4.csv') as Fila[];

const ing = (alimento: string, cantidad: number, ref: string): IngredienteDetalle =>
  ({ alimento, cantidad, unidad: 'g', estado: 'no_aplica', referenciaComposicion: ref }) as IngredienteDetalle;
const c = (o: Partial<Composicion>): Composicion =>
  ({ alimento: 'X', base: 'por100g', energia_kcal: 100, proteinas_g: 5, hidratosTotales_g: 10, hidratosDisponibles_g: 8, fibra_g: 2, hidratos_g: 10, grasas_g: 2, fuente: 'FIXTURE', estado: 'no_aplica', revisada: false, ...o }) as Composicion;

describe('V6.1.4 aprobaciones definitivas de seis referencias', () => {
  const ESPERADO: Record<string, { energia: string; p: string; g: string; t: string; d: string; f: string; fila: RegExp }> = {
    aceitunas: { energia: '130', p: '1.5', g: '13.5', t: '4.0', d: '0.5', f: '3.3', fila: /«Aceituna verde»/ },
    'brócoli': { energia: '27', p: '3.3', g: '0.2', t: '5.5', d: '2.9', f: '2.6', fila: /«Brócoli, crudo»/ },
    cebolla: { energia: '36', p: '1.1', g: '0.1', t: '9.3', d: '7.6', f: '1.7', fila: /«Cebolla, cruda»/ },
    manzana: { energia: '48', p: '0.3', g: '0.2', t: '13.8', d: '11.4', f: '2.4', fila: /«Manzana con piel»/ },
    'carne vacuna cocida': { energia: '225', p: '28.2', g: '12.5', t: '0', d: '0', f: '0', fila: /horno\/parrilla/ },
    cacao: { energia: '285', p: '19.6', g: '13.7', t: '57.9', d: '20.9', f: '37.0', fila: /«Cacao amargo»/ },
  };

  it('Q1. Las seis referencias usan una sola fila de SARA 2, tipo verificada, estado completo y trazabilidad por celda', () => {
    for (const [ref, e] of Object.entries(ESPERADO)) {
      const f = porClave.get(ref)!;
      expect([f.energia_kcal, f.proteinas_g, f.grasas_g, f.hidratosTotales_g, f.hidratosDisponibles_g, f.fibra_g], ref).toEqual([e.energia, e.p, e.g, e.t, e.d, e.f]);
      expect(f.tipoReferencia, ref).toBe('verificada');
      expect(f.hidratosEstado, ref).toBe('completo');
      expect(f.fuente, ref).toMatch(e.fila);
      expect(f.fuente, ref).toMatch(/todos los nutrientes de la misma fila/);
      expect(trazabilidad.filter((t) => t.referenciaComposicion === ref).length, ref).toBeGreaterThanOrEqual(6);
    }
    expect(historial.map((h) => h.referenciaComposicion).sort()).toEqual(Object.keys(ESPERADO).sort());
    expect(historial.find((h) => h.referenciaComposicion === 'manzana')!.energia_kcal).toBe('64');
    expect(historial.find((h) => h.referenciaComposicion === 'cebolla')!.energia_kcal).toBe('17');
  });

  it('Q2. Aceitunas y Carne vacuna quedan con aviso de referencia aproximada', () => {
    expect(porClave.get('aceitunas')!.aviso).toMatch(/aproximada/);
    expect(porClave.get('carne vacuna cocida')!.aviso).toMatch(/aproximada/);
    expect(porClave.get('aceitunas')!.hidratosTrazabilidad).toMatch(/0,2 g/);
  });

  it('Q3. El ingrediente sigue llamándose «Manzana» y las cuatro recetas con manzana indican lavado y consumo con piel, en base y variantes', () => {
    const conManzana = obtenerCatalogoActivo().filter((p) => ['D14', 'D16', 'M13', 'M16'].includes(p.codigo));
    expect(conManzana).toHaveLength(4);
    for (const p of conManzana) expect(INGREDIENTES_POR_CODIGO[p.codigo].some((i) => i.alimento === 'Manzana'), p.codigo).toBe(true);
    const recetas = PROCEDIMIENTOS_V6;
    const esperadas = recetas.filter((r) => ['D14', 'D16', 'M13', 'M16'].includes(r.codigo));
    expect(esperadas).toHaveLength(6);
    for (const r of esperadas) {
      const paso = r.pasos.find((p) => /Lavá bien la manzana/.test(p.texto));
      expect(paso, `${r.codigo} ${r.tipo}`).toBeDefined();
      expect(paso!.texto, `${r.codigo} ${r.tipo}`).toMatch(/con piel/);
    }
  });

  it('Q4. «Aceite» sigue siendo la denominación visible y genérica', () => {
    expect(porClave.get('aceite')!.alimento).toBe('Aceite');
    expect(porClave.get('aceite')!.energia_kcal).toBe('900');
  });

  it('Q5. Cobertura con las seis aprobaciones y los rótulos posteriores: D12 y M8 ya no son «indeterminado» y ningún gráfico se pierde', () => {
    const cat = new Map(obtenerCatalogoActivo().map((p) => [p.codigo, p]));
    // D12 y M8 pasaron a «no» con el cacao en V6.1.4. Con el Yogur alto en proteínas cargado (V6.1.5) la clasificación se completó por gramos.
    expect(evaluarPreparacion(cat.get('D12')!, []).proteico).toBe('no');
    expect(evaluarPreparacion(cat.get('M8')!, []).proteico).toBe('si');
    let a = 0, b = 0;
    for (const p of obtenerCatalogoActivo()) {
      const g = datosGraficoCircular(evaluarPreparacion(p, []).nutricion);
      if (g) { if (g.conFibra) a += 1; else b += 1; }
    }
    expect([a, b]).toEqual([71, 0]);
  });
});

describe('V6.1.4 la subdivisión de fibra no duplica gramos ni produce tramos negativos', () => {
  const tramosValidos = (g: NonNullable<ReturnType<typeof datosGraficoCircular>>) => {
    expect(g.proteinasPct).toBeGreaterThanOrEqual(0);
    expect(g.otrosHidratosPct).toBeGreaterThanOrEqual(0);
    expect(g.fibraPct).toBeGreaterThanOrEqual(0);
    expect(g.grasasPct).toBeGreaterThanOrEqual(0);
    expect(g.proteinasPct + g.hidratosPct + g.grasasPct).toBe(100);
    expect(g.hidratosPct).toBe(g.otrosHidratosPct + g.fibraPct);
    if (g.fibraG !== null) {
      expect(g.fibraG).toBeGreaterThanOrEqual(0);
      expect(g.fibraG).toBeLessThanOrEqual(g.hidratosG + 1e-9);
    }
  };

  it('S1. En las 86 evaluaciones todos los tramos son positivos, suman 100 y la fibra nunca supera a los hidratos totales', () => {
    let n = 0;
    for (const p of obtenerCatalogoActivo()) {
      for (const enf of [[], ['Sin TACC']] as const) {
        const e = evaluarPreparacion(p, [...enf]);
        if (enf.length && !e.usaVariante) continue;
        const g = datosGraficoCircular(e.nutricion);
        if (g) { tramosValidos(g); n += 1; }
      }
    }
    expect(n).toBe(86);
  });

  it('S2. Fibra igual a los hidratos totales deja el tramo de otros hidratos en cero y nunca negativo', () => {
    const r = calcularNutricionAproximada([ing('A', 100, 'a')], { a: c({ hidratosTotales_g: 10, hidratos_g: 10, fibra_g: 10 }) }, {}, {});
    const g = datosGraficoCircular(r)!;
    expect(g.otrosHidratosPct).toBe(0);
    tramosValidos(g);
  });

  it('S3. Fibra mayor que los hidratos totales en un ingrediente: sin gráfico (caso C) aunque la suma de la preparación parezca coherente', () => {
    const r = calcularNutricionAproximada([ing('A', 100, 'a'), ing('B', 100, 'b')], {
      a: c({ hidratosTotales_g: 10, hidratos_g: 10, fibra_g: 12 }),
      b: c({ hidratosTotales_g: 50, hidratos_g: 50, fibra_g: 1 }),
    }, {}, {});
    expect(r.completos?.fibra_g).toBe(false);
    expect(r.completos?.hidratos_g).toBe(false);
    expect(datosGraficoCircular(r)).toBeNull();
  });

  it('S4. Dentro de la tolerancia de 0,05 g la fibra se recorta a los hidratos y los tramos siguen siendo válidos', () => {
    const r = calcularNutricionAproximada([ing('A', 100, 'a')], { a: c({ hidratosTotales_g: 10, hidratos_g: 10, fibra_g: 10.04 }) }, {}, {});
    const g = datosGraficoCircular(r)!;
    expect(g.fibraG).toBe(10);
    tramosValidos(g);
  });

  it('S5. En todo el catálogo de composición la fibra y los disponibles no superan a los hidratos totales', () => {
    for (const f of comp) {
      if (f.hidratosTotales_g === '') continue;
      const t = Number(f.hidratosTotales_g);
      if (f.fibra_g !== '') expect(Number(f.fibra_g), f.alimento).toBeLessThanOrEqual(t + 0.05);
      if (f.hidratosDisponibles_g !== '') expect(Number(f.hidratosDisponibles_g), f.alimento).toBeLessThanOrEqual(t + 0.05);
    }
  });
});

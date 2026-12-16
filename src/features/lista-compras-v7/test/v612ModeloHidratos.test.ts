import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { INGREDIENTES_POR_CODIGO } from '../data/v6/catalogoV6';
import { COMPOSICIONES, DENSIDADES, PESO_UNIDAD } from '../data/v6/composicionV6';
import { evaluarPreparacion } from '../lib/etiquetas';
import { calcularNutricionAproximada, datosGraficoCircular, nutrienteCompleto } from '../lib/nutricion';
import type { Composicion, IngredienteDetalle } from '../types';
import { leerCsvDatosV6 } from './helpers/csv';

const DIR = path.resolve(import.meta.dirname, '../datos_v6');
const comp = leerCsvDatosV6('Composicion.csv') as Array<Record<string, string>>;
const porClave = new Map(comp.map((f) => [f.referenciaComposicion, f]));
const ext = leerCsvDatosV6('SARA2_extraccion_completa.csv') as Array<Record<string, string>>;
const ing = (alimento: string, cantidad: number, ref: string, unidad: 'g' | 'ml' | 'u' = 'g'): IngredienteDetalle =>
  ({ alimento, cantidad, unidad, estado: 'no_aplica', referenciaComposicion: ref }) as IngredienteDetalle;
const base = (o: Partial<Composicion>): Composicion =>
  ({ alimento: 'X', base: 'por100g', energia_kcal: 100, proteinas_g: 5, hidratos_g: null, grasas_g: 2, fuente: 'FIXTURE', estado: 'no_aplica', revisada: false, ...o }) as Composicion;

// Gráficos de V6.1.1 (conjunto guardado de la ejecución de V6.1.1) y de V6.1.2.
const GRAFICOS_V611 = ['A14', 'A8', 'C14', 'D10', 'D6', 'D8', 'M12', 'M14'];
const RECUPERADOS = ['A15', 'A4B', 'A7', 'C10', 'C11', 'C11B', 'C4', 'C5', 'M11', 'M9'];
const PERDIDOS = ['A14', 'A8', 'D10', 'D6', 'D8', 'M12', 'M14'];

describe('V6.1.2 modelo de hidratos de carbono: totales, disponibles y fibra independientes', () => {
  it('H1. Composicion.csv tiene totales, disponibles, fibra y rótulo como columnas independientes y estado con trazabilidad', () => {
    const cols = Object.keys(comp[0]);
    for (const c of ['hidratosTotales_g', 'hidratosDisponibles_g', 'fibra_g', 'hidratosRotulo_g', 'hidratosEstado', 'hidratosTrazabilidad']) expect(cols).toContain(c);
    expect(cols).not.toContain('hidratos_g');
    expect(cols).not.toContain('hidratosDefinicion');
    expect(comp).toHaveLength(85);
    for (const f of comp) expect(f.hidratosTrazabilidad, f.alimento).toBeTruthy();
    const estados = new Map<string, number>();
    for (const f of comp) estados.set(f.hidratosEstado, (estados.get(f.hidratosEstado) ?? 0) + 1);
    // V6.1.4: seis aprobaciones más (Aceitunas, Brócoli, Cebolla, Manzana, Carne vacuna y Cacao) pasan a completo: 67, solo Pan integral queda en solo totales y 5 siguen pendientes.
    // V6.1.3: 17 registros pasan a la fila completa de SARA 2 (11 desde solo_totales y 1 desde pendiente, más 5 combinados que ya eran completos) y los seis rótulos pasan a 'rotulo_carbohidratos'.
    // V6.1.11: con los rótulos aportados (V6.1.5 a V6.1.10) quedan 81 completos, 3 pendientes (Canela, Esencia de vainilla y Yogur Dahí) y 1 con carbohidratos de rótulo sin fibra (Salsa de soja sin TACC).
    expect(Object.fromEntries(estados)).toEqual({ completo: 81, pendiente: 3, rotulo_carbohidratos: 1 });
  });

  it('H2. Un hidrato de rótulo sin fibra declarada nunca entra a los totales ni a los disponibles, y con fibra declarada los totales son rótulo más fibra', () => {
    for (const f of comp.filter((x) => x.hidratosEstado === 'rotulo_carbohidratos')) {
      expect(f.hidratosTotales_g, f.alimento).toBe('');
      expect(f.hidratosDisponibles_g, f.alimento).toBe('');
      expect(f.hidratosRotulo_g, f.alimento).not.toBe('');
    }
    // V6.1.5 a V6.1.10: con la fibra declarada, totales = carbohidratos del rótulo + fibra (con tolerancia de redondeo).
    for (const f of comp.filter((x) => x.hidratosRotulo_g !== '' && x.hidratosEstado === 'completo')) {
      expect(Number(f.hidratosDisponibles_g), f.alimento).toBeCloseTo(Number(f.hidratosRotulo_g), 2);
      expect(Number(f.hidratosTotales_g), f.alimento).toBeCloseTo(Number(f.hidratosRotulo_g) + Number(f.fibra_g), 1);
    }
    const r = calcularNutricionAproximada([ing('Salsa de soja sin TACC', 100, 'salsa de soja sin TACC')], COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
    expect(r.valores.hidratos_g).toBeNull();
    expect(nutrienteCompleto(r, 'hidratos_g')).toBe(false);
  });

  it('H3. Jamón cocido usa SARA 2 (107 kcal, 3,3 g de grasas), conserva el ARGENFOODS en el historial y no completa celdas vacías con ceros', () => {
    const j = porClave.get('jamón cocido')!;
    expect([j.energia_kcal, j.proteinas_g, j.grasas_g, j.hidratosDisponibles_g, j.fibra_g]).toEqual(['107', '18.4', '3.3', '1', '0.1']);
    expect(j.fuente).toMatch(/SARA 2/);
    expect(j.fuente).toMatch(/p\. 84/);
    // La celda de CHO totales está vacía en el original: se reconstruye con la identidad documentada y la trazabilidad lo dice.
    const original = ext.find((f) => f.denominacion === 'Jamón cocido')!;
    expect(original.cho_totales_g).toBe('');
    expect(j.hidratosTotales_g).toBe('1.1');
    expect(j.hidratosTrazabilidad).toMatch(/celda está vacía en el original/);
    const hist = leerCsvDatosV6('Composicion_historial_V6_1_2.csv') as Array<Record<string, string>>;
    const h = hist.find((x) => x.referenciaComposicion === 'jamón cocido')!;
    expect([h.energia_kcal, h.grasas_g]).toEqual(['211', '14.4']);
    expect(h.fuente).toMatch(/ARGENFOODS/);
  });

  it('H4. Tomates cherry usa la entrada «Tomates cherry, crudos» de SARA 2, p. 26, con todos los nutrientes de la misma fila', () => {
    const f = ext.find((x) => x.denominacion === 'Tomates cherry, crudos')!;
    expect(f.pagina_impresa).toBe('26');
    const c = porClave.get('tomates cherry')!;
    expect([c.energia_kcal, c.proteinas_g, c.grasas_g, c.hidratosDisponibles_g, c.hidratosTotales_g, c.fibra_g]).toEqual(
      [f.energia_kcal, f.proteinas_g, f.lipidos_totales_g, f.cho_disponibles_g, f.cho_totales_g, f.fibra_alimentaria_g].map((v) => String(Number(v)))
    );
    expect(c.fuente).toMatch(/p\. 26/);
    expect(c.fuente).toMatch(/Tomates cherry, crudos/);
    // Todos los ingredientes Tomate cherry del catálogo apuntan a esa entrada.
    const lineas = Object.values(INGREDIENTES_POR_CODIGO).flat().filter((i) => /cherry/i.test(i.alimento));
    expect(lineas.length).toBeGreaterThan(0);
    for (const l of lineas) expect(l.referenciaComposicion).toBe('tomates cherry');
  });

  it('H5. Leche: valores por 100 g de SARA 2, densidad documentada de 1,03 g/ml con fuente y conversión, sin asumir 1 ml = 1 g', () => {
    const l = porClave.get('leche')!;
    expect(l.base).toBe('por100g');
    expect([l.energia_kcal, l.proteinas_g, l.grasas_g]).toEqual(['58', '3.1', '2.9']);
    const dens = leerCsvDatosV6('Densidades.csv') as Array<Record<string, string>>;
    const d = dens.find((x) => x.alimento === 'Leche')!;
    expect(d.densidad_g_ml).toBe('1.03');
    expect(d.fuente).toMatch(/Código Alimentario Argentino/);
    // V6.1.3: densidad aprobada por la usuaria (15/12/2026), con rango del CAA y sin extrapolar a otros productos.
    expect(d.fuente).toMatch(/art\. 555/);
    expect(d.fuente).toMatch(/1,028 a 1,034 g\/ml/);
    expect(d.fuente).toMatch(/Con 1 ml = 1 g el error sería de 3 %/);
    expect(d.fuente).toMatch(/No se extrapola a yogures, cremas, bebidas vegetales/);
    expect(d.aprobadaPor).toBe('Morena Machado');
    expect(d.fechaAprobacion).toBe('2026-12-15');
    expect(DENSIDADES.Leche).toBe(1.03);
    const r = calcularNutricionAproximada([ing('Leche', 200, 'leche', 'ml')], COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
    expect(r.valores.energia_kcal).toBe(119.48);
    expect(r.valores.energia_kcal).not.toBe(116);
    // Sin densidad documentada un alimento por 100 g en ml queda excluido
    const sin = calcularNutricionAproximada([ing('Leche', 200, 'leche', 'ml')], COMPOSICIONES, PESO_UNIDAD, {});
    expect(sin.excluidos).toEqual(['Leche']);
  });

  it('H6. Las ocho referencias comerciales siguen listadas, con su estado vigente, y no se sustituyeron por agregadores ni productos similares', () => {
    const pend = leerCsvDatosV6('Referencias_pendientes.csv') as Array<Record<string, string>>;
    expect(pend).toHaveLength(8);
    // V6.1.5 a V6.1.7: Quinoa pop y Tortillas Cabronas tienen composición; las otras seis siguen sin cotejo en este archivo.
    const estados = Object.fromEntries(pend.map((p) => [p.producto, p.estado]));
    expect(estados['Quinoa pop']).toBe('composicion_resuelta');
    expect(estados['Tortillas Cabronas']).toBe('composicion_recuperada');
    for (const p of pend.filter((x) => !['Quinoa pop', 'Tortillas Cabronas'].includes(x.producto))) expect(p.estado, p.producto).toBe('pendiente');
    for (const nombre of ['Port Salut común', 'Port Salut light', 'Pan rallado integral', 'Rebozador Sturla Sin TACC', 'Quinoa pop', 'Samurai', 'Tortillas Jasmine', 'Tortillas Cabronas']) {
      expect(pend.map((p) => p.producto)).toContain(nombre);
    }
    // Port Salut y rebozador se cargaron con rótulos distintos de los candidatos descartados del archivo (V6.1.5 y V6.1.6).
    expect(porClave.get('queso port salut')?.tipoReferencia).toBe('declaracion_comercial');
    expect(porClave.get('rebozador')?.tipoReferencia).toBe('declaracion_comercial');
  });
});

describe('V6.1.2 motor: totales, fibra sin doble conteo, supresión y gráfico por gramos', () => {
  const comps = {
    a: base({ alimento: 'A', hidratosTotales_g: 10, hidratosDisponibles_g: 8, fibra_g: 2, energia_kcal: 100, proteinas_g: 5, grasas_g: 2 }),
    b: base({ alimento: 'B', hidratosTotales_g: 20, hidratosDisponibles_g: 18, fibra_g: 2, energia_kcal: 200, proteinas_g: 10, grasas_g: 4 }),
    sinFibra: base({ alimento: 'SF', hidratosTotales_g: 5, energia_kcal: 50, proteinas_g: 1, grasas_g: 1 }),
    sinTot: base({ alimento: 'ST', hidratosDisponibles_g: 5, fibra_g: 1, energia_kcal: 50, proteinas_g: 1, grasas_g: 1 }),
  } as Record<string, Composicion>;

  it('H7. Los hidratos de la preparación son la suma de los totales: la fibra no se suma otra vez y los disponibles quedan aparte', () => {
    const r = calcularNutricionAproximada([ing('A', 100, 'a'), ing('B', 100, 'b')], comps, {}, {});
    expect(r.valores.hidratos_g).toBe(30);
    expect(r.valores.fibra_g).toBe(4);
    expect(r.valores.hidratosDisponibles_g).toBe(26);
    expect(r.valores.hidratosDisponibles_g! + r.valores.fibra_g!).toBe(r.valores.hidratos_g);
    expect(r.valores.energia_kcal).toBe(300);
  });

  it('H8. Con un ingrediente sin fibra no hay fibra total, el gráfico es de tres grupos (caso B) y nunca se asume cero; el total de hidratos sigue completo', () => {
    const r = calcularNutricionAproximada([ing('A', 100, 'a'), ing('SF', 100, 'sinFibra')], comps, {}, {});
    expect(nutrienteCompleto(r, 'hidratos_g')).toBe(true);
    expect(nutrienteCompleto(r, 'fibra_g')).toBe(false);
    expect(r.valores.hidratos_g).toBe(15);
    // V6.1.3 (caso B): proteínas, hidratos totales y grasas completos con fibra incompleta: gráfico de tres grupos, sin subdivisión y sin fibra igual a cero.
    const g = datosGraficoCircular(r)!;
    expect(g).not.toBeNull();
    expect(g.conFibra).toBe(false);
    expect(g.fibraG).toBeNull();
    expect(g.fibraPct).toBe(0);
    expect(g.proteinasPct + g.hidratosPct + g.grasasPct).toBe(100);
  });

  it('H9. Con un ingrediente sin hidratos totales no hay total numérico completo ni gráfico, aunque tenga disponibles y fibra', () => {
    const r = calcularNutricionAproximada([ing('A', 100, 'a'), ing('ST', 100, 'sinTot')], comps, {}, {});
    expect(nutrienteCompleto(r, 'hidratos_g')).toBe(false);
    expect(datosGraficoCircular(r)).toBeNull();
    expect(r.faltantes?.ST).toContain('hidratos_g');
  });

  it('H10. El gráfico representa gramos, no energía: la fibra es una subdivisión de los hidratos y los tramos suman 100', () => {
    const r = calcularNutricionAproximada([ing('A', 100, 'a'), ing('B', 100, 'b')], comps, {}, {});
    const g = datosGraficoCircular(r)!;
    expect(g).not.toBeNull();
    // Gramos: proteínas 15, hidratos 30 (de los cuales fibra 4), grasas 6. Total 51 g.
    expect([g.proteinasG, g.hidratosG, g.fibraG, g.grasasG]).toEqual([15, 30, 4, 6]);
    expect([g.proteinasPct, g.hidratosPct, g.grasasPct]).toEqual([29, 59, 12]);
    expect(g.otrosHidratosPct + g.fibraPct).toBe(g.hidratosPct);
    expect(g.proteinasPct + g.hidratosPct + g.grasasPct).toBe(100);
    // Por energía (4/4/9) los hidratos serían 26 g x 4 = 104 de 104 + 60 + 54: no coincide con el reparto por gramos.
    expect(g.hidratosPct).not.toBe(Math.round((26 * 4 * 100) / (15 * 4 + 26 * 4 + 6 * 9)));
  });

  it('H11. Con fibra mayor que los hidratos totales (datos incoherentes) no se dibuja el gráfico', () => {
    const raro = { r: base({ alimento: 'R', hidratosTotales_g: 2, hidratosDisponibles_g: 1, fibra_g: 5 }) } as Record<string, Composicion>;
    expect(datosGraficoCircular(calcularNutricionAproximada([ing('R', 100, 'r')], raro, {}, {}))).toBeNull();
  });

  it('H12. Un valor ausente de fibra o de hidratos nunca se completa con cero en los 79 registros', () => {
    for (const f of comp) {
      if (f.hidratosEstado === 'solo_totales') { expect(f.fibra_g, f.alimento).toBe(''); expect(f.hidratosDisponibles_g, f.alimento).toBe(''); }
      if (f.hidratosEstado === 'pendiente') { expect(f.hidratosTotales_g, f.alimento).toBe(''); expect(f.fibra_g, f.alimento).toBe(''); }
    }
    // Agua es el único registro con ceros, por criterio del proyecto.
    expect(comp.filter((f) => f.fibra_g === '0' && f.tipoReferencia === 'criterio_proyecto')).toHaveLength(1);
  });
});

describe('V6.1.2 recálculo de las 71 preparaciones base y 15 variantes', () => {
  it('H13. V6.1.11: gráfico en las 71 base y en las 15 variantes, todos con fibra. Los 11 de V6.1.2 se mantienen', () => {
    const base = obtenerCatalogoActivo().map((p) => ({ c: p.codigo, g: datosGraficoCircular(evaluarPreparacion(p, []).nutricion) }));
    expect(base.filter((x) => !x.g).map((x) => x.c)).toEqual([]);
    expect(base.filter((x) => !x.g!.conFibra).map((x) => x.c)).toEqual([]);
    expect(base).toHaveLength(71);
    const codigos = base.map((x) => x.c);
    for (const c of [...RECUPERADOS, 'C14']) expect(codigos, `V6.1.2 ${c}`).toContain(c);
    let total = 0;
    for (const p of obtenerCatalogoActivo()) {
      const e = evaluarPreparacion(p, ['Sin TACC']);
      if (!e.usaVariante) continue;
      total += 1;
      const g = datosGraficoCircular(e.nutricion);
      expect(g, `variante ${p.codigo}`).not.toBeNull();
      expect(g!.conFibra, `variante ${p.codigo}`).toBe(true);
    }
    expect(total).toBe(15);
  });

  it('H14. La energía publicada de cada registro no se reemplazó por una estimación Atwater: coincide con V6.1.1 salvo Jamón cocido, Tomates cherry y Leche', () => {
    const hist = leerCsvDatosV6('Composicion_historial_V6_1_2.csv') as Array<Record<string, string>>;
    expect(hist.map((h) => h.referenciaComposicion).sort()).toEqual(['jamón cocido', 'leche', 'tomates cherry']);
    // El motor no calcula energía: solo suma la publicada.
    const r = calcularNutricionAproximada([ing('A', 100, 'a')], { a: base({ energia_kcal: 999, proteinas_g: 1, hidratosTotales_g: 1, hidratosDisponibles_g: 1, fibra_g: 0, grasas_g: 1 }) } as Record<string, Composicion>, {}, {});
    expect(r.valores.energia_kcal).toBe(999);
  });

  it('H15. La interfaz del consultante no usa «hidratos disponibles» ni «no disponibles» y rotula el gráfico por gramos', () => {
    const src = fs.readFileSync(path.resolve(import.meta.dirname, '../components/PanelDetallePreparacion.tsx'), 'utf8')
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/\s+/g, ' ');
    expect(/hidratos?\s+(de carbono\s+)?(no\s+)?disponibles/i.test(src)).toBe(false);
    expect(src).toContain('De los cuales, fibra');
    // V6.1.3: título «Distribución de macronutrientes» con subtítulo «Distribución por gramos».
    expect(src).toContain('Distribución de macronutrientes');
    expect(src).toContain('Distribución por gramos');
  });
});

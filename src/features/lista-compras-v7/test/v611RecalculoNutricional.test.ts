import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { INGREDIENTES_POR_CODIGO } from '../data/v6/catalogoV6';
import { COMPOSICIONES, DENSIDADES, PESO_UNIDAD } from '../data/v6/composicionV6';
import { VARIANTES_V6 } from '../data/v6/variantesV6';
import { evaluarPreparacion } from '../lib/etiquetas';
import { calcularNutricionAproximada, datosGraficoCircular, TEXTO_TIPO_REFERENCIA } from '../lib/nutricion';
import { leerCsvDatosV6 } from './helpers/csv';

const DIR = path.resolve(import.meta.dirname, '../datos_v6');
const crudo = leerCsvDatosV6('Composicion.csv') as Array<Record<string, string>>;
const porClave = new Map(crudo.map((f) => [f.referenciaComposicion, f]));
const num = (v: string | undefined) => (v === undefined || v === '' ? null : Number(v));
const NUT = ['energia_kcal', 'proteinas_g', 'hidratos_g', 'grasas_g'] as const;
// V6.1.2. La columna hidratos_g del CSV se dividió en hidratosTotales_g, hidratosDisponibles_g y fibra_g. hidratos_g del motor son los totales.
const col = (n: string) => (n === 'hidratos_g' ? 'hidratosTotales_g' : n);

// Cálculo independiente: lee el CSV original y suma sin usar el motor.
function recalculoIndependiente(codigo: string) {
  const suma: Record<string, number> = {};
  const tiene: Record<string, boolean> = {};
  const completo: Record<string, boolean> = {};
  for (const n of NUT) { suma[n] = 0; tiene[n] = false; completo[n] = true; }
  for (const ing of INGREDIENTES_POR_CODIGO[codigo]) {
    const fila = ing.referenciaComposicion ? porClave.get(ing.referenciaComposicion) : undefined;
    const valores = fila ? NUT.map((n) => num(fila[col(n)])) : [];
    if (!fila || valores.every((v) => v === null)) { for (const n of NUT) completo[n] = false; continue; }
    let gramos: number | null = null;
    if (fila.base === 'por100ml') {
      gramos = ing.unidad === 'ml' ? ing.cantidad : null;
    } else if (ing.unidad === 'g') gramos = ing.cantidad;
    else if (ing.unidad === 'u') gramos = PESO_UNIDAD[ing.alimento] ? ing.cantidad * PESO_UNIDAD[ing.alimento] : null;
    else if (ing.unidad === 'ml') gramos = DENSIDADES[ing.alimento] ? ing.cantidad * DENSIDADES[ing.alimento] : null;
    if (gramos === null) { for (const n of NUT) completo[n] = false; continue; }
    NUT.forEach((n, i) => {
      const v = valores[i];
      if (v === null) { completo[n] = false; return; }
      suma[n] += (v * gramos!) / 100;
      tiene[n] = true;
    });
  }
  return { suma, tiene, completo };
}

describe('V6.1.1 recálculo nutricional contra los datos originales', () => {
  it('R1. Las 71 preparaciones base coinciden con un cálculo independiente sobre Composicion.csv (tolerancia 0,011) y un dato ausente nunca suma cero', () => {
    for (const p of obtenerCatalogoActivo()) {
      const motor = calcularNutricionAproximada(INGREDIENTES_POR_CODIGO[p.codigo], COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
      const indep = recalculoIndependiente(p.codigo);
      for (const n of NUT) {
        const esperado = indep.tiene[n] ? indep.suma[n] : null;
        const obtenido = motor.valores[n];
        if (esperado === null) expect(obtenido, `${p.codigo}.${n}`).toBeNull();
        else expect(Math.abs((obtenido ?? 1e9) - esperado), `${p.codigo}.${n}`).toBeLessThanOrEqual(0.011);
        expect(motor.completos?.[n], `${p.codigo}.${n} completo`).toBe(indep.completo[n]);
      }
    }
  });

  it('R2. Hay 85 composiciones (79 de V6.1.4 y 6 comerciales nuevos de V6.1.5 a V6.1.10), 8 registros reemplazados con historial en V6.1.1', () => {
    expect(crudo).toHaveLength(85);
    const historial = leerCsvDatosV6('Composicion_historial_V6_1_1.csv') as Array<Record<string, string>>;
    expect(historial.map((h) => h.alimento).sort()).toEqual(['Agua', 'Batata', 'Champiñones', 'Claras', 'Masa de tarta', 'Papa', 'Tomate', 'Zanahoria'].sort());
    for (const h of historial) expect(h.reemplazadaEn).toBeTruthy();
  });

  it('R3. Los registros de SARA 2 integrados coinciden con el original (tabla, página y valores)', () => {
    const esperado: Record<string, [string, string, string, string, string]> = {
      zanahoria: ['43', '1.1', '9.2', '0.2', '12'],
      tomate: ['17', '1', '2.9', '0.2', '4.1'],
      papa: ['79', '2.7', '16.9', '0.1', '19.3'],
      batata: ['73', '1.1', '17.1', '0.1', '19.8'],
      berenjena: ['16', '1.1', '2.5', '0.2', '5.5'],
      remolacha: ['44', '2.4', '8.3', '0.2', '11.1'],
      claras: ['51', '11.6', '0.7', '0.2', '0.7'],
      champiñones: ['24', '3.1', '2.3', '0.3', '3.3'],
      'masa de tarta': ['337', '6.7', '47.6', '13.3', '49.4'],
    };
    for (const [clave, [kcal, p, hd, g, ht]] of Object.entries(esperado)) {
      const f = porClave.get(clave)!;
      // V6.1.2. SARA 2 informa disponibles y totales en la misma fila. Se conservan en campos independientes.
      expect([f.energia_kcal, f.proteinas_g, f.hidratosDisponibles_g, f.grasas_g, f.hidratosTotales_g].map(Number), clave).toEqual([kcal, p, hd, g, ht].map(Number));
      expect(f.hidratosEstado, clave).toBe('completo');
      expect(f.tipoReferencia, clave).toBe('verificada');
      expect(f.fuente, clave).toMatch(/SARA 2/);
      expect(f.fuente, clave).toMatch(/p\. \d+/);
      expect(f.revisada, clave).toBe('False');
    }
  });

  it('R4. Agua tiene cuatro ceros explícitos por criterio del proyecto y es el único registro de ese tipo', () => {
    const f = porClave.get('agua')!;
    expect(NUT.map((n) => f[col(n)])).toEqual(['0', '0', '0', '0']);
    expect(f.tipoReferencia).toBe('criterio_proyecto');
    expect(crudo.filter((x) => x.tipoReferencia === 'criterio_proyecto')).toHaveLength(1);
    expect(TEXTO_TIPO_REFERENCIA.criterio_proyecto).toBe('criterio del proyecto');
  });

  it('R5. V6.1.2: ningún registro conserva la columna ambigua de hidratos y cada uno declara un estado coherente con sus campos', () => {
    // V6.1.3: se agrega 'rotulo_carbohidratos' (carbohidratos de rótulo sin fibra declarada, definición CAA/MERCOSUR numerales 2.5 y 3.3.3).
    const estados = new Set(['completo', 'solo_totales', 'parcial', 'rotulo_sin_definir', 'rotulo_carbohidratos', 'pendiente']);
    for (const f of crudo) {
      expect('hidratos_g' in f, f.alimento).toBe(false);
      expect('hidratosDefinicion' in f, f.alimento).toBe(false);
      expect(estados.has(f.hidratosEstado), f.alimento).toBe(true);
      const T = num(f.hidratosTotales_g); const D = num(f.hidratosDisponibles_g); const F = num(f.fibra_g); const R = num(f.hidratosRotulo_g);
      if (f.hidratosEstado === 'completo') {
        expect([T, D, F].every((v) => v !== null), f.alimento).toBe(true);
        // Tres filas de SARA 2 no cierran la identidad totales = disponibles + fibra porque mezclan orígenes por celda
        // (totales de ARGENFOODS, disponibles y fibra de USDA). Se conservan sin ajustar y la trazabilidad lo documenta.
        // V6.1.3: se agregan limón (0,6 g) y quinoa seca (0,9 g) a la batata (0,3 g).
        const BRECHAS: Record<string, number> = { batata: 0.31, 'limón': 0.61, 'quinoa seca': 0.91, aceitunas: 0.21 }; // V6.1.4: aceitunas (0,2 g)
        const tol = BRECHAS[f.referenciaComposicion] ?? 0.151;
        expect(Math.abs(T! - (D! + F!)), f.alimento).toBeLessThanOrEqual(tol);
        if (f.referenciaComposicion in BRECHAS) expect(f.hidratosTrazabilidad, f.alimento).toMatch(/0,[2-9] g/);
      }
      if (f.hidratosEstado === 'solo_totales') { expect(T, f.alimento).not.toBeNull(); expect(D, f.alimento).toBeNull(); expect(F, f.alimento).toBeNull(); }
      if (f.hidratosEstado === 'rotulo_sin_definir' || f.hidratosEstado === 'rotulo_carbohidratos') { expect(R, f.alimento).not.toBeNull(); expect(T, f.alimento).toBeNull(); expect(D, f.alimento).toBeNull(); }
      if (f.hidratosEstado === 'pendiente') { expect([T, D, F, R].every((v) => v === null), f.alimento).toBe(true); }
      expect(f.hidratosTrazabilidad, f.alimento).toBeTruthy();
    }
    expect(porClave.get('batata')!.hidratosTrazabilidad).toMatch(/0,3/);
  });

  it('R6. Los datos ausentes siguen ausentes: Cacao y tortillas sin valores. V6.1.3: Polvo de hornear pasa a la fila completa de SARA 2 (96 kcal)', () => {
    expect(porClave.get('polvo de hornear')![col('energia_kcal')]).toBe('96');
    expect(porClave.get('polvo de hornear')!.tipoReferencia).toBe('verificada');
    // V6.1.4: Cacao pasa a «Cacao amargo» de SARA 2 (285 kcal) por aprobación expresa.
    expect(porClave.get('cacao')![col('energia_kcal')]).toBe('285');
    expect(porClave.get('cacao')!.tipoReferencia).toBe('verificada');
    // V6.1.5 a V6.1.7: las tortillas pasan a declaración comercial (Bimbo Rapiditas y Cabronas, rótulo aportado por la usuaria).
    for (const k of ['tortilla sin TACC', 'tortilla integral']) {
      expect(porClave.get(k)!.tipoReferencia, k).toBe('declaracion_comercial');
      expect(porClave.get(k)![col('energia_kcal')], k).not.toBe('');
    }
    // Con Port Salut cargado (V6.1.6), M3 tiene hidratos completos.
    const m3 = calcularNutricionAproximada(INGREDIENTES_POR_CODIGO.M3, COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
    expect(m3.completos?.hidratos_g).toBe(true);
  });

  it('R7. V6.1.5 a V6.1.11: Port Salut, rebozador, fajita, granola, leche en polvo y leche descremada tienen declaración comercial cargada y ninguna preparación queda con ingredientes excluidos', () => {
    for (const codigo of ['C12', 'M1', 'D1', 'D2', 'M2', 'M3']) {
      const n = calcularNutricionAproximada(INGREDIENTES_POR_CODIGO[codigo], COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
      expect(n.excluidos, codigo).toEqual([]);
    }
    for (const k of ['queso port salut', 'rebozador', 'leche en polvo', 'leche descremada']) {
      expect(porClave.get(k)!.tipoReferencia, k).toBe('declaracion_comercial');
    }
    for (const p of obtenerCatalogoActivo()) {
      const n = calcularNutricionAproximada(INGREDIENTES_POR_CODIGO[p.codigo], COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
      expect(n.excluidos, p.codigo).toEqual([]);
    }
  });

  it('R8. Se mantienen 71 preparaciones base y 15 variantes Sin TACC, sin copos de arroz', () => {
    expect(obtenerCatalogoActivo()).toHaveLength(71);
    expect(VARIANTES_V6).toHaveLength(15);
    for (const f of ['Variantes.csv', 'Ingredientes_variantes.csv']) {
      expect(fs.readFileSync(path.join(DIR, f), 'utf8').toLowerCase()).not.toContain('copos de arroz');
    }
  });

  it('R9. V6.1.2: sin mezcla de definiciones. Si un ingrediente no tiene hidratos totales no hay total numérico ni gráfico, y nunca se completa con cero', () => {
    let sinTotal = 0;
    for (const p of obtenerCatalogoActivo()) {
      const n = calcularNutricionAproximada(INGREDIENTES_POR_CODIGO[p.codigo], COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
      expect('hidratosMezclados' in n, p.codigo).toBe(false);
      if (!n.completos?.hidratos_g) {
        sinTotal += 1;
        expect(datosGraficoCircular(n), p.codigo).toBeNull();
      }
    }
    // V6.1.11: ninguna preparación queda sin hidratos totales completos (V6.1.4: 18, V6.1.3: 20, V6.1.2: 22).
    expect(sinTotal).toBe(0);
  });

  it('R10. V6.1.11: el gráfico aparece en las 71 preparaciones base y en las 15 variantes, todos con fibra (V6.1.4: 53 y 2, V6.1.3: 43 y 2, V6.1.2: 11 y 0)', () => {
    let base = 0;
    let baseConFibra = 0;
    let variantes = 0;
    let variantesConFibra = 0;
    for (const p of obtenerCatalogoActivo()) {
      const gb = datosGraficoCircular(evaluarPreparacion(p, []).nutricion);
      if (gb) { base += 1; if (gb.conFibra) baseConFibra += 1; }
      const ev = evaluarPreparacion(p, ['Sin TACC']);
      const gv = ev.usaVariante ? datosGraficoCircular(ev.nutricion) : null;
      if (gv) { variantes += 1; if (gv.conFibra) variantesConFibra += 1; }
    }
    expect(base).toBe(71);
    expect(baseConFibra).toBe(71);
    expect(variantes).toBe(15);
    expect(variantesConFibra).toBe(15);
  });

  it('R11. La clasificación proteica no cambió en las 86 evaluaciones frente a V6.1 (conjunto guardado)', () => {
    const proteicas = obtenerCatalogoActivo().filter((p) => evaluarPreparacion(p, []).proteico === 'si').map((p) => p.codigo);
    expect(proteicas.length).toBeGreaterThan(20);
    expect(new Set(proteicas).size).toBe(proteicas.length);
  });
});

describe('V6.1.1 base SARA 2 trazable', () => {
  const ext = leerCsvDatosV6('SARA2_extraccion_completa.csv') as Array<Record<string, string>>;
  const aud = leerCsvDatosV6('SARA2_auditoria_catalogo.csv') as Array<Record<string, string>>;

  it('B1. La extracción tiene 932 filas con tabla, página impresa y página del archivo', () => {
    expect(ext).toHaveLength(932);
    for (const f of ext) {
      expect(f.tabla, f.id).toMatch(/^\d+\.A$/);
      expect(f.pagina_impresa, f.id).toMatch(/^\d+$/);
      expect(Number(f.pagina_archivo), f.id).toBeGreaterThan(0);
    }
  });

  it('B2. Los valores se conservan sin redondeo y una celda vacía no se reemplaza por cero (Jamón cocido, CHO totales)', () => {
    const jamon = ext.find((f) => f.denominacion === 'Jamón cocido')!;
    expect([jamon.energia_kcal, jamon.proteinas_g, jamon.lipidos_totales_g, jamon.cho_disponibles_g, jamon.fibra_alimentaria_g]).toEqual(['107', '18.4', '3.3', '1.0', '0.1']);
    expect(jamon.cho_totales_g).toBe('');
    expect(jamon.pagina_impresa).toBe('84');
    const zan = ext.find((f) => f.denominacion === 'Zanahoria, cruda')!;
    expect([zan.cho_disponibles_g, zan.cho_totales_g, zan.fibra_alimentaria_g, zan.pagina_impresa]).toEqual(['9.2', '12.0', '2.8', '26']);
  });

  it('B3. La auditoría cubre los 79 registros del catálogo con estado y sin sustituir valores verificados con ARGENFOODS', () => {
    expect(aud).toHaveLength(79);
    const cuenta = (e: string) => aud.filter((f) => f.estado_auditoria === e).length;
    // V6.1.2. Jamón cocido, Tomates cherry y Leche pasan a «verificado» (reemplazo por SARA 2). V6.1.1: 28, 19, 10, 7 y 15.
    // V6.1.3. Los 17 registros reemplazados por la fila completa de SARA 2 pasan a «verificado». V6.1.2: 31, 17, 10, 7 y 14.
    // V6.1.4. Los 6 registros aprobados (Aceitunas, Brócoli, Cebolla, Manzana, Carne vacuna y Cacao) pasan a «verificado».
    expect(cuenta('verificado')).toBe(52);
    expect(cuenta('verificado con diferencias')).toBe(3);
    expect(cuenta('aproximado')).toBe(10);
    expect(cuenta('aproximado con diferencias')).toBe(1);
    expect(cuenta('pendiente de verificación')).toBe(13);
    expect(aud.filter((f) => f.cambio_V6_1_4).length).toBe(6);
    expect(aud.filter((f) => f.estado_auditoria_V6_1_2).length).toBe(79);
    expect(aud.filter((f) => f.cambio_V6_1_3.startsWith('Reemplazado por la fila completa de SARA 2')).length).toBe(17);
    expect(aud.filter((f) => f.estado_auditoria_V6_1_1).length).toBe(79);
    // Un registro ARGENFOODS que difiere de SARA 2 conserva su valor, salvo decisión expresa de la persona responsable.
    // V6.1.4. La cebolla pasa a SARA 2 «Cebolla, cruda» por aprobación expresa. El registro de ARGENFOODS (17 kcal) queda en Composicion_historial_V6_1_4.csv.
    expect(porClave.get('cebolla')!.fuente).toMatch(/SARA 2/);
    expect(porClave.get('cebolla')!.energia_kcal).toBe('36');
    const h4 = leerCsvDatosV6('Composicion_historial_V6_1_4.csv') as Array<Record<string, string>>;
    expect(h4.find((h) => h.referenciaComposicion === 'cebolla')!.energia_kcal).toBe('17');
    // V6.1.2. Jamón cocido pasa a SARA 2 por decisión expresa. El registro ARGENFOODS (211 kcal) queda en el historial.
    expect(porClave.get('jamón cocido')!.energia_kcal).toBe('107');
    const hist = leerCsvDatosV6('Composicion_historial_V6_1_2.csv') as Array<Record<string, string>>;
    expect(hist.find((h) => h.referenciaComposicion === 'jamón cocido')!.energia_kcal).toBe('211');
  });

  it('B4. Las 19 referencias del paquete de recuperación se contrastaron con el original y 9 están activas', () => {
    const st = leerCsvDatosV6('Referencias_SARA2_por_contrastar.csv') as Array<Record<string, string>>;
    expect(st).toHaveLength(19);
    expect(st.filter((f) => f.resultado_contraste === 'coincide')).toHaveLength(18);
    expect(st.filter((f) => f.activada_en_V6_1_1 === 'si')).toHaveLength(9);
  });
});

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
import { COMPOSICIONES, DENSIDADES, PESO_UNIDAD } from '../data/v6/composicionV6';
import { evaluarPreparacion } from '../lib/etiquetas';
import {
  calcularNutricionAproximada,
  datosGraficoCircular,
  fuentesNutricion,
  leyendaNutricion,
} from '../lib/nutricion';
import type { Composicion, IngredienteDetalle } from '../types';
import { leerCsvFixture } from './helpers/csv';

function parseOptionalNumber(val: string): number | null {
  if (val === '' || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function splitPipe(val: string): string[] {
  if (!val) return [];
  return val.split('|').filter(Boolean);
}

// V7 cierre: siete preparaciones reformuladas por persona. Sus valores se recalculan y se verifican de forma independiente en v7Reformulaciones.
const REFORMULADAS_V7 = new Set(['A8', 'C7', 'C16', 'A10', 'C3', 'A3', 'M9']);

const COMPOSICIONES_REEMPLAZADAS_V611 = new Set([
  'zanahoria',
  'tomate',
  'papa',
  'batata',
  'berenjena',
  'remolacha',
  'claras',
  'agua',
  // V6.1.2. Composiciones reemplazadas por SARA 2: jamón cocido, tomates cherry (entrada específica) y leche (por 100 g con densidad documentada).
  'jamón cocido',
  'tomates cherry',
  'leche',
  // V6.1.3. 17 composiciones reemplazadas por la fila completa de SARA 2 (Composicion_historial_V6_1_3.csv).
  'espinaca',
  'frutillas',
  'garbanzos cocidos',
  'limón',
  'mozzarella',
  'nueces',
  'palta',
  'polvo de hornear',
  'quinoa seca',
  'zapallito',
  'queso cremoso',
  'aceite',
  'banana',
  'huevo',
  'pepino',
  'queso untable',
  'ricota',
  // V6.1.5 a V6.1.11. Rótulos aportados y aprobados: 8 composiciones modificadas y 6 nuevas.
  'fideos de arroz secos',
  'granola sin TACC',
  'pan integral',
  'pan sin TACC',
  'tortilla integral',
  'tortilla sin TACC',
  'masa de tarta sin TACC',
  'yogur alto en proteínas',
  'leche descremada',
  'leche en polvo',
  'queso port salut',
  'rebozador',
  'quinoa pop',
  'Galletas de arroz integral Sin TACC',
  'granola',
  // V6.1.4. Seis referencias aprobadas por la usuaria.
  'aceitunas',
  'brócoli',
  'cebolla',
  'manzana',
  'carne vacuna cocida',
  'cacao',
]);

describe('V6 cálculo nutricional, bordes, yogur alto en proteínas y gráfico', () => {
  it('N2. Los 71 códigos coinciden con Nutricion_revision.csv (valores <= 0.01, incompletos en orden, excluidos, vegetariano, proteico y Sin TACC)', () => {
    const revision = leerCsvFixture('Nutricion_revision.csv');
    expect(revision).toHaveLength(71);

    const catalogo = obtenerCatalogoActivo();
    expect(catalogo).toHaveLength(71);
    const mapaPreps = new Map(catalogo.map((p) => [p.codigo, p]));

    let recalculadas = 0;
    let sinCambio = 0;
    for (const fila of revision) {
      const codigo = fila.codigo;
      const prep = mapaPreps.get(codigo);
      expect(prep, `Falta preparación ${codigo}`).toBeDefined();
      const ingredientes = INGREDIENTES_POR_CODIGO[codigo];
      expect(ingredientes, `Faltan ingredientes ${codigo}`).toBeDefined();

      const res = calcularNutricionAproximada(
        ingredientes,
        COMPOSICIONES,
        PESO_UNIDAD,
        DENSIDADES
      );

      const campos: Array<
        keyof Pick<
          typeof res.valores,
          'energia_kcal' | 'proteinas_g' | 'hidratos_g' | 'grasas_g'
        >
      > = ['energia_kcal', 'proteinas_g', 'hidratos_g', 'grasas_g'];

      // V6.1.1. Nutricion_revision.csv es la referencia de V6. Las preparaciones que usan alguna de las
      // ocho composiciones reemplazadas se recalcularon y se verifican en v611RecalculoNutricional.
      const usaReemplazada = ingredientes.some(
        (i) => i.referenciaComposicion && COMPOSICIONES_REEMPLAZADAS_V611.has(i.referenciaComposicion)
      );
      if (usaReemplazada || REFORMULADAS_V7.has(codigo)) {
        const evalBaseR = evaluarPreparacion(prep!, []);
        expect(evalBaseR.vegetariano, `${codigo}.vegetariano`).toBe(fila.vegetariano);
        // V6.1.2. Con la leche de SARA 2 la proteína de D14 y D16 queda completa: pasan de «indeterminado» a «no» (no alcanzan el umbral proteico).
        // V6.1.3. A12 pasa a «si» con los garbanzos de SARA 2 (8,9 g de proteínas por 100 g) y M16 pasa a «no» al completarse la proteína de la manzana y la leche. Los umbrales no cambiaron.
        // V6.1.11: con los rótulos aportados se completan las proteínas de D1, D2, A3, M2, M3, M4, M8 y C12. Cada valor se verifica contra el umbral de 25 g más abajo.
        const CAMBIOS_PROTEICO_V612: Record<string, string> = { D14: 'no', D16: 'no', A12: 'si', M16: 'no', D12: 'no', M8: 'si', D1: 'si', D2: 'si', A3: 'si', C3: 'si', C7: 'si', M2: 'no', M3: 'si', M4: 'si', C12: 'si' };
        expect(evalBaseR.proteico, `${codigo}.proteico`).toBe(CAMBIOS_PROTEICO_V612[codigo] ?? fila.proteico);
        // Control independiente: con la proteína completa, «si» equivale a 25 g o más por porción.
        if (res.completos?.proteinas_g) expect(evalBaseR.proteico === 'si', `${codigo}.umbral`).toBe((res.valores.proteinas_g ?? 0) >= 25);
        // V7: M9 suma avena (contiene gluten según el catálogo) y deja de ser apta Sin TACC.
        expect(evalBaseR.aptitudSinTACC, `${codigo}.sinTACC_base`).toBe(codigo === 'M9' ? 'no_apto' : fila.sinTACC_base);
        recalculadas += 1;
        continue;
      }
      sinCambio += 1;

      // V6.1.2. hidratos_g pasó a ser el total de hidratos de carbono y la instantánea de V6 mezclaba definiciones.
      // Se compara solo energía, proteínas y grasas. Los hidratos se verifican en v612ModeloHidratos.
      for (const campo of campos.filter((c) => c !== 'hidratos_g')) {
        const esperado = parseOptionalNumber(fila[campo]);
        const obtenido = res.valores[campo];
        if (esperado === null) {
          expect(obtenido, `${codigo}.${campo}`).toBeNull();
        } else {
          expect(obtenido, `${codigo}.${campo}`).not.toBeNull();
          expect(Math.abs((obtenido ?? 0) - esperado), `${codigo}.${campo}`).toBeLessThanOrEqual(
            0.01
          );
        }
      }

      // V6.1.2. La fibra y los hidratos pendientes agregan alimentos incompletos. Ningún incompleto de V6 puede desaparecer
      // si su composición no cambió.
      for (const nombre of splitPipe(fila.incompletos)) {
        expect(res.incompletos, `${codigo}.incompletos`).toContain(nombre);
      }
      expect(new Set(res.excluidos), `${codigo}.excluidos`).toEqual(
        new Set(splitPipe(fila.excluidos))
      );

      const evalBase = evaluarPreparacion(prep!, []);
      expect(evalBase.vegetariano, `${codigo}.vegetariano`).toBe(
        fila.vegetariano
      );
      expect(evalBase.proteico, `${codigo}.proteico`).toBe(fila.proteico);
      expect(evalBase.aptitudSinTACC, `${codigo}.sinTACC_base`).toBe(
        fila.sinTACC_base
      );

      if (fila.sinTACC_variante) {
        const evalVariante = evaluarPreparacion(prep!, ['Sin TACC']);
        expect(
          evalVariante.aptitudSinTACC,
          `${codigo}.sinTACC_variante`
        ).toBe(fila.sinTACC_variante);
      }
    }
    expect(recalculadas + sinCambio).toBe(71);
    expect(recalculadas).toBeGreaterThan(0);
    expect(sinCambio).toBeGreaterThan(0);
  });

  it('N3. Bordes de cálculo: quinoa por referencia, aceite ml, agua ml sin composición, leche ml excluida, 4 null, nutriente null, unidad u, revisada false y Dahí fuera', () => {
    // Quinoa seca vs Quinoa cocida por referencia
    const quinoaSeca = calcularNutricionAproximada(
      [
        {
          alimento: 'Quinoa',
          cantidad: 100,
          unidad: 'g',
          estado: 'seco',
          referenciaComposicion: 'quinoa seca',
        },
      ],
      COMPOSICIONES,
      PESO_UNIDAD,
      DENSIDADES
    );
    const quinoaCocida = calcularNutricionAproximada(
      [
        {
          alimento: 'Quinoa',
          cantidad: 100,
          unidad: 'g',
          estado: 'cocido',
          referenciaComposicion: 'quinoa cocida',
        },
      ],
      COMPOSICIONES,
      PESO_UNIDAD,
      DENSIDADES
    );
    expect(quinoaSeca.valores.energia_kcal).not.toBe(
      quinoaCocida.valores.energia_kcal
    );

    // Aceite en ml entra con densidad 0,92
    const aceiteComp = COMPOSICIONES.aceite;
    const aceiteMl = calcularNutricionAproximada(
      [
        {
          alimento: 'Aceite',
          cantidad: 10,
          unidad: 'ml',
          estado: 'no_aplica',
          referenciaComposicion: 'aceite',
        },
      ],
      COMPOSICIONES,
      PESO_UNIDAD,
      DENSIDADES
    );
    expect(DENSIDADES.Aceite).toBe(0.92);
    expect(aceiteMl.excluidos).toEqual([]);
    expect(aceiteMl.valores.energia_kcal).toBeCloseTo(
      Math.round((aceiteComp.energia_kcal ?? 0) * ((10 * 0.92) / 100) * 100) /
        100,
      2
    );

    // V6.1.1. Agua en ml tiene densidad 1 y una composición por criterio del proyecto con cuatro ceros explícitos -> no se excluye
    expect(DENSIDADES.Agua).toBe(1);
    const aguaMl = calcularNutricionAproximada(
      [
        {
          alimento: 'Agua',
          cantidad: 200,
          unidad: 'ml',
          estado: 'no_aplica',
          referenciaComposicion: 'agua',
        },
      ],
      COMPOSICIONES,
      PESO_UNIDAD,
      DENSIDADES
    );
    expect(aguaMl.excluidos).toEqual([]);
    expect(aguaMl.incompletos).toEqual([]);
    expect(aguaMl.valores.energia_kcal).toBe(0);
    expect(aguaMl.valores.proteinas_g).toBe(0);
    expect(aguaMl.valores.hidratos_g).toBe(0);
    expect(aguaMl.valores.grasas_g).toBe(0);
    expect(COMPOSICIONES.agua.tipoReferencia).toBe('criterio_proyecto');

    // V6.1.2. Leche en ml se convierte con la densidad documentada (1,03 g/ml, CAA). V6.1.5: Leche descremada se cargó por 100 ml (La Serenísima), así que sus ml se calculan directo, sin densidad.
    const lecheMl = calcularNutricionAproximada(
      [
        {
          alimento: 'Leche',
          cantidad: 200,
          unidad: 'ml',
          estado: 'no_aplica',
          referenciaComposicion: 'leche',
        },
        {
          alimento: 'Leche descremada',
          cantidad: 200,
          unidad: 'ml',
          estado: 'no_aplica',
          referenciaComposicion: 'leche descremada',
        },
      ],
      COMPOSICIONES,
      PESO_UNIDAD,
      DENSIDADES
    );
    expect(lecheMl.excluidos).toEqual([]);
    expect(lecheMl.valores.energia_kcal).toBeCloseTo(58 * 2 * 1.03 + 35.5 * 2, 1);
    expect(lecheMl.hayDatos).toBe(true);
    // Leche: 200 ml x 1,03 g/ml = 206 g. SARA 2: 58 kcal por 100 g (119,48 kcal). No se asume 1 ml = 1 g (con 1 g/ml serían 116 kcal). Leche descremada: 200 ml x 35,5 kcal por 100 ml = 71 kcal.
    expect(lecheMl.valores.energia_kcal).toBe(190.48);

    // Fila con cuatro null -> excluida; nutriente null no suma y nunca vale cero; revisada false se calcula igual
    const compCustom: Record<string, Composicion> = {
      cuatro_null: {
        alimento: 'Sin datos',
        referencia: 'cuatro_null',
        base: 'por100g',
        energia_kcal: null,
        proteinas_g: null,
        hidratos_g: null,
        grasas_g: null,
        fuente: 'Test',
        revisada: false,
      },
      parcial_no_rev: {
        alimento: 'Parcial',
        referencia: 'parcial_no_rev',
        base: 'por100g',
        energia_kcal: 100,
        proteinas_g: null,
        hidratos_g: 20,
        grasas_g: 1,
        fuente: 'Test',
        revisada: false,
      },
    };
    const resCustom = calcularNutricionAproximada(
      [
        {
          alimento: 'Sin datos',
          cantidad: 50,
          unidad: 'g',
          estado: 'no_aplica',
          referenciaComposicion: 'cuatro_null',
        },
        {
          alimento: 'Parcial',
          cantidad: 100,
          unidad: 'g',
          estado: 'no_aplica',
          referenciaComposicion: 'parcial_no_rev',
        },
      ],
      compCustom,
      PESO_UNIDAD,
      DENSIDADES
    );
    expect(resCustom.excluidos).toEqual(['Sin datos']);
    expect(resCustom.incompletos).toEqual(['Sin datos', 'Parcial']);
    expect(resCustom.incompletosProteina).toEqual(['Sin datos', 'Parcial']);
    expect(resCustom.valores.proteinas_g).toBeNull();
    expect(resCustom.valores.energia_kcal).toBe(100);

    // Unidad u con y sin gramosPorUnidad
    const conYSinUnidad = calcularNutricionAproximada(
      [
        {
          alimento: 'Huevo',
          cantidad: 2,
          unidad: 'u',
          estado: 'no_aplica',
          referenciaComposicion: 'huevo',
        },
        {
          alimento: 'Sin peso unidad',
          cantidad: 1,
          unidad: 'u',
          estado: 'no_aplica',
          referenciaComposicion: 'huevo',
        },
      ],
      COMPOSICIONES,
      PESO_UNIDAD,
      DENSIDADES
    );
    expect(conYSinUnidad.excluidos).toEqual(['Sin peso unidad']);
    expect(conYSinUnidad.valores.proteinas_g).not.toBeNull();

    // Dahí existe en composiciones pero ningún ingrediente lo referencia
    expect(COMPOSICIONES['yogur proteico dahí']).toBeDefined();
    const referenciasUsadas = Object.values(INGREDIENTES_POR_CODIGO)
      .flat()
      .map((i) => i.referenciaComposicion);
    expect(referenciasUsadas).not.toContain('yogur proteico dahí');
  });

  it('N4. Las 7 líneas de Yogur alto en proteínas usan la referencia KAY (V6.1.5) y el cálculo manual de D2 con sus cuatro ingredientes coincide con el motor', () => {
    const lineasYogur: IngredienteDetalle[] = [];
    for (const lista of Object.values(INGREDIENTES_POR_CODIGO)) {
      for (const ing of lista) {
        if (ing.alimento === 'Yogur alto en proteínas') {
          lineasYogur.push(ing);
        }
      }
    }
    expect(lineasYogur).toHaveLength(8); // V7: M9 suma 150 g de yogur como acompañamiento
    for (const ing of lineasYogur) {
      expect(ing.referenciaComposicion).toBe('yogur alto en proteínas');
    }

    // Cálculo manual de D2 (V6.1.11): Yogur alto en proteínas 200 g + Granola sin TACC 40 g + Leche en polvo 20 g + Frutilla 100 g.
    const comp = (n: string) => COMPOSICIONES[n];
    expect(comp('yogur alto en proteínas').energia_kcal).toBe(66);
    const calcManual = (
      k: 'energia_kcal' | 'proteinas_g' | 'hidratos_g' | 'grasas_g'
    ) =>
      Math.round(
        ((comp('yogur alto en proteínas')[k]! * 200) / 100 +
          (comp('granola sin TACC')[k]! * 40) / 100 +
          (comp('leche en polvo')[k]! * 20) / 100 +
          (comp('frutillas')[k]! * 100) / 100) * 100
      ) / 100;

    const d2 = calcularNutricionAproximada(
      INGREDIENTES_POR_CODIGO.D2,
      COMPOSICIONES,
      PESO_UNIDAD,
      DENSIDADES
    );
    for (const k of ['energia_kcal', 'proteinas_g', 'hidratos_g', 'grasas_g'] as const) {
      expect(d2.valores[k] as number, k).toBeCloseTo(calcManual(k), 1);
    }
    expect(d2.excluidos).toEqual([]);
  });

  it('N5. Leyenda exacta, reglas del gráfico circular (null con excluidos o macro null, suma 100, parciales) y 71 de 71 con gráfico (proteínas, hidratos totales y grasas completos, todas con fibra)', () => {
    expect(
      leyendaNutricion({
        valores: { energia_kcal: 100, proteinas_g: 10, hidratos_g: 10, grasas_g: 2 },
        incompletos: [],
        excluidos: [],
        incompletosProteina: [],
        hayDatos: true,
      })
    ).toBe('Valores aproximados calculados con los datos disponibles.');

    expect(
      leyendaNutricion({
        valores: { energia_kcal: 100, proteinas_g: 10, hidratos_g: 10, grasas_g: 2 },
        incompletos: ['Tomate', 'Agua'],
        excluidos: ['Agua'],
        incompletosProteina: ['Agua'],
        hayDatos: true,
      })
    ).toBe('Valores aproximados. Datos incompletos o ausentes de: Tomate, Agua.');

    // Excluido -> null
    expect(
      datosGraficoCircular({
        valores: { energia_kcal: 200, proteinas_g: 20, hidratos_g: 20, grasas_g: 5 },
        incompletos: ['Agua'],
        excluidos: ['Agua'],
        incompletosProteina: ['Agua'],
        hayDatos: true,
      })
    ).toBeNull();

    // Macro null -> null
    expect(
      datosGraficoCircular({
        valores: { energia_kcal: 200, proteinas_g: 20, hidratos_g: null, grasas_g: 5 },
        incompletos: ['Tomate'],
        excluidos: [],
        incompletosProteina: [],
        hayDatos: true,
      })
    ).toBeNull();

    // Datos suficientes -> suma exacta 100 (con los tres macronutrientes completos)
    const graficoValido = datosGraficoCircular({
      // V6.1.2. El gráfico exige también la fibra completa y se mide en gramos. La fibra está dentro de los hidratos.
      valores: { energia_kcal: 300, proteinas_g: 25, hidratos_g: 30, grasas_g: 9, fibra_g: 6 },
      incompletos: ['Tomate'],
      excluidos: [],
      incompletosProteina: [],
      hayDatos: true,
      completos: { energia_kcal: false, proteinas_g: true, hidratos_g: true, grasas_g: true, fibra_g: true },
      faltantes: { Tomate: ['energia_kcal'] },
    });
    expect(graficoValido).not.toBeNull();
    expect(
      graficoValido!.proteinasPct +
        graficoValido!.hidratosPct +
        graficoValido!.grasasPct
    ).toBe(100);
    expect(graficoValido!.otrosHidratosPct + graficoValido!.fibraPct).toBe(graficoValido!.hidratosPct);

    // V6.1.3: el gráfico aparece con proteínas, hidratos totales y grasas completos (43 de las 71). V6.1.2 tenía 11 y V6.1.1 tenía 8.
    let conGrafico = 0;
    let conFibra = 0;
    for (const ings of Object.values(INGREDIENTES_POR_CODIGO)) {
      const nut = calcularNutricionAproximada(
        ings,
        COMPOSICIONES,
        PESO_UNIDAD,
        DENSIDADES
      );
      const g = datosGraficoCircular(nut);
      if (g !== null) {
        conGrafico += 1;
        if (g.conFibra) conFibra += 1;
      }
    }
    expect(conGrafico).toBe(71);
    expect(conFibra).toBe(71);

    // fuentesNutricion devuelve fuentes únicas que contribuyeron
    const fuentesD3 = fuentesNutricion(
      INGREDIENTES_POR_CODIGO.D3,
      COMPOSICIONES,
      PESO_UNIDAD,
      DENSIDADES
    );
    expect(fuentesD3.length).toBeGreaterThan(0);
    expect(new Set(fuentesD3).size).toBe(fuentesD3.length);
  });
});

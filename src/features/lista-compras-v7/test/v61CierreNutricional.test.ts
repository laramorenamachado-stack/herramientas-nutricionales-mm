import { describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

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

import { INGREDIENTES_POR_CODIGO } from '../data/v6/catalogoV6';
import { COMPOSICIONES, DENSIDADES, PESO_UNIDAD } from '../data/v6/composicionV6';
import { ALIMENTOS_NUEVOS } from '../data/v6/alimentosV6';
import { VARIANTES_V6 } from '../data/v6/variantesV6';
import { esAlimentoConocido } from '../data/datosNutricion';
import {
  calcularNutricionAproximada,
  datosGraficoCircular,
  fuentesConTipo,
  leyendaNutricion,
  nutrienteCompleto,
} from '../lib/nutricion';
import type { IngredienteDetalle } from '../types';
import { leerCsvDatosV6 } from './helpers/csv';

const DIR = path.resolve(import.meta.dirname, '../datos_v6');

function ing(alimento: string, cantidad: number, unidad: string, ref: string): IngredienteDetalle {
  return {
    alimento,
    cantidad,
    unidad,
    cantidadAprobada: true,
    referenciaComposicion: ref,
  } as unknown as IngredienteDetalle;
}

describe('V6.1 cierre nutricional: referencias y energía parcial', () => {
  it('C1. Toda composición cargada tiene tipo de referencia: 66 verificadas, 16 declaraciones comerciales, 2 pendientes y 1 criterio del proyecto (V6.1.11: rótulos aportados de V6.1.5 a V6.1.10)', () => {
    const filas = leerCsvDatosV6('Composicion.csv');
    expect(filas).toHaveLength(85);
    const cuenta = (tipo: string) => filas.filter((f) => f.tipoReferencia === tipo).length;
    expect(cuenta('verificada')).toBe(66);
    expect(cuenta('tabla_contrastada_parcial')).toBe(0);
    expect(cuenta('declaracion_comercial')).toBe(16);
    expect(cuenta('pendiente')).toBe(2);
    expect(cuenta('criterio_proyecto')).toBe(1);
    for (const fila of filas) {
      if (fila.tipoReferencia === 'verificada') {
        expect(fila.fuente, fila.alimento).toMatch(/ARGENFOODS|SARA 2/);
      }
    }
    for (const c of Object.values(COMPOSICIONES)) expect(c.tipoReferencia).toBeDefined();
  });

  it('C2. Los copos de arroz salieron de todas las referencias activas y M2 Sin TACC usa 40 g de quinoa pop', () => {
    expect(ALIMENTOS_NUEVOS.some((a) => a.nombre === 'Copos de arroz')).toBe(false);
    expect(esAlimentoConocido('Copos de arroz')).toBe(false);
    expect(esAlimentoConocido('Quinoa pop')).toBe(true);
    const m2 = VARIANTES_V6.find((v) => v.codigoBase === 'M2' && v.tipo === 'sin_tacc');
    expect(m2?.alimentos).toContain('Quinoa pop');
    expect(m2?.alimentos).not.toContain('Copos de arroz');
    for (const archivo of ['Variantes.csv', 'Ingredientes_variantes.csv', 'Alimentos_nuevos.csv', 'Alimentos_gluten.csv', 'Procedimientos_V6.json']) {
      expect(fs.readFileSync(path.join(DIR, archivo), 'utf8').toLowerCase(), archivo).not.toContain('copos de arroz');
    }
    const fila = leerCsvDatosV6('Ingredientes_variantes.csv').find((f) => f.codigo === 'M2' && f.alimento === 'Quinoa pop');
    expect(fila?.cantidad).toBe('40');
  });

  it('C3. Con energía incompleta no hay total de calorías: nutrienteCompleto lo detecta y la leyenda nombra qué falta', () => {
    // V6.1.11: todas las preparaciones del catálogo tienen composición, así que se usa un caso sintético con Canela, que sigue pendiente y excluida (sin ningún dato).
    const canela = { alimento: 'Canela', cantidad: 1, unidad: 'g', estado: 'no_aplica', referenciaComposicion: 'canela' } as unknown as IngredienteDetalle;
    const nut = calcularNutricionAproximada([...INGREDIENTES_POR_CODIGO.D2, canela], COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
    expect(nut.faltantes).toBeDefined();
    expect(nutrienteCompleto(nut, 'grasas_g')).toBe(false);
    expect(nutrienteCompleto(nut, 'energia_kcal')).toBe(false);
    expect(datosGraficoCircular(nut)).toBeNull();
    expect(leyendaNutricion(nut)).toContain('Canela (sin datos)');
    // Caso sintético: D3 con el Pan integral sin fibra. Tiene energía, proteínas, hidratos y grasas completos y solo falta la fibra.
    const sinFibra = { ...COMPOSICIONES, 'pan integral': { ...COMPOSICIONES['pan integral'], fibra_g: null } } as typeof COMPOSICIONES;
    const d3 = calcularNutricionAproximada(INGREDIENTES_POR_CODIGO.D3, sinFibra, PESO_UNIDAD, DENSIDADES);
    expect(nutrienteCompleto(d3, 'grasas_g')).toBe(true);
    expect(nutrienteCompleto(d3, 'fibra_g')).toBe(false);
    expect(leyendaNutricion(d3)).toContain('Pan integral (falta fibra)');
  });

  it('C4. V6.1.11: en las 71 preparaciones el gráfico aparece con proteínas, hidratos totales y grasas completos (con fibra completa es caso A, sin fibra es caso B), por gramos, y nunca por energía sola', () => {
    let conGrafico = 0;
    for (const ings of Object.values(INGREDIENTES_POR_CODIGO)) {
      const nut = calcularNutricionAproximada(ings, COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
      const g = datosGraficoCircular(nut);
      const tres = (['proteinas_g', 'hidratos_g', 'grasas_g'] as const).every((n) => nutrienteCompleto(nut, n));
      const fibra = nutrienteCompleto(nut, 'fibra_g');
      if (g) {
        conGrafico += 1;
        expect(tres).toBe(true);
        expect(g.conFibra).toBe(fibra);
        expect(g.proteinasPct + g.hidratosPct + g.grasasPct).toBe(100);
        expect(g.otrosHidratosPct + g.fibraPct).toBe(g.hidratosPct);
        if (g.conFibra) {
          // La fibra está contenida en los hidratos totales. No se suma otra vez.
          expect(g.fibraG!).toBeLessThanOrEqual(g.hidratosG + 1e-9);
        } else {
          // Caso B: nunca fibra igual a cero.
          expect(g.fibraG).toBeNull();
          expect(g.fibraPct).toBe(0);
        }
      } else if (tres && nut.excluidos.length === 0) {
        throw new Error('Con proteínas, hidratos totales y grasas completos y sin excluidos debe haber gráfico');
      }
    }
    expect(conGrafico).toBe(71);
  });

  it('C5. Un valor por 100 ml solo se usa con cantidad en ml y nunca se convierte desde gramos sin densidad documentada', () => {
    const comp = {
      Prueba: { alimento: 'Prueba', base: 'por100ml', energia_kcal: 50, proteinas_g: 2, hidratos_g: 5, grasas_g: 1, fuente: 'Rótulo', tipoReferencia: 'declaracion_comercial' },
    } as unknown as Record<string, import('../types').Composicion>;
    const enMl = calcularNutricionAproximada([ing('Prueba', 200, 'ml', 'Prueba')], comp, {}, {});
    expect(enMl.valores.energia_kcal).toBe(100);
    expect(enMl.valores.proteinas_g).toBe(4);
    const enG = calcularNutricionAproximada([ing('Prueba', 200, 'g', 'Prueba')], comp, {}, {});
    expect(enG.valores.energia_kcal).toBeNull();
    expect(enG.incompletos).toContain('Prueba');
  });

  it('C6. Las fuentes de composición indican el tipo de respaldo', () => {
    const fuentes = fuentesConTipo(INGREDIENTES_POR_CODIGO.D3, COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
    expect(fuentes.length).toBeGreaterThan(0);
    for (const f of fuentes) expect(['verificada', 'declaracion_comercial', 'pendiente', 'sin_clasificar']).toContain(f.tipo);
  });

  it('C7. Las referencias sin documento siguen pendientes y sus candidatos no verificados no se cargaron en Composicion.csv', () => {
    const pend = leerCsvDatosV6('Referencias_pendientes.csv');
    expect(pend).toHaveLength(8);
    // V6.1.5 a V6.1.7: Quinoa pop y Tortillas Cabronas tienen composición. Las otras seis siguen pendientes.
    expect(pend.filter((f) => f.estado === 'pendiente').map((f) => f.producto).sort()).toEqual(['Pan rallado integral', 'Port Salut light', 'Port Salut común', 'Rebozador Sturla Sin TACC', 'Samurai', 'Tortillas Jasmine'].sort());
    const composicion = fs.readFileSync(path.join(DIR, 'Composicion.csv'), 'utf8');
    for (const nombre of ['Sturla', 'Samurai', 'Pan rallado integral', 'lanutrition', 'fatsecret']) {
      expect(composicion, nombre).not.toContain(nombre);
    }
  });
});

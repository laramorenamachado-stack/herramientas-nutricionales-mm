import { describe, expect, it, vi } from 'vitest';

vi.mock('../config/flags', () => ({
  MOSTRAR_CANTIDADES_EN_DETALLE: true,
  MOSTRAR_CANTIDADES_EN_LISTA: true,
  MOSTRAR_COPIAR_PENDIENTES: true,
  MOSTRAR_MARCAS_REFERENCIA: false,
  MOSTRAR_NUTRICION_EN_DETALLE: true,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: true,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1,
}));

import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { PROCEDIMIENTOS_V6 } from '../data/v6/procedimientosV6';
import { evaluarPreparacion } from '../lib/etiquetas';
import { leerCsvDatosV6 } from './helpers/csv';

// Cierre V7. Las siete reformulaciones aprobadas por persona (g, salvo ml). Fuente: instrucciones de Morena del 15/12/2026.
const FORMULACIONES: Record<string, string[]> = {
  A8: ['Harina integral|40|g', 'Pollo|60|g', 'Salsa de tomate|30|g', 'Queso cremoso|25|g', 'Levadura seca|1|g', 'Agua|26|ml', 'Aceite|3|ml'],
  C7: ['Premezcla sin TACC|40|g', 'Mozzarella|30|g', 'Berenjena|40|g', 'Tomate|30|g', 'Aceitunas|10|g', 'Huevo|50|g', 'Soja texturizada|20|g'],
  C16: ['Harina de garbanzos|40|g', 'Ricota|60|g', 'Queso cremoso|25|g', 'Espinaca|40|g', 'Salsa de tomate|30|g', 'Soja texturizada|10|g', 'Agua|57|ml', 'Aceite|3|ml'],
  A10: ['Masa de tarta|60|g', 'Ricota|120|g', 'Acelga|100|g', 'Huevo|50|g', 'Lechuga|50|g', 'Tomate|80|g', 'Soja texturizada|10|g'],
  C3: ['Masa de tarta|60|g', 'Zucchini|60|g', 'Zanahoria|40|g', 'Cebolla|30|g', 'Queso cremoso|40|g', 'Soja texturizada|30|g', 'Tomates cherry|80|g'],
  A3: ['Fajita|80|g', 'Porotos colorados|100|g', 'Soja texturizada|30|g', 'Cebolla|20|g', 'Morrón|20|g', 'Zanahoria|20|g'],
  M9: ['Banana|100|g', 'Huevo|50|g', 'Yogur alto en proteínas|150|g', 'Avena|30|g', 'Aceite|5|ml'],
};

// Proteínas por porción recalculadas de forma independiente en Python a partir de Composicion.csv (diferencia máxima 0,005 g).
const PROTEINA_ESPERADA: Record<string, number> = { A8: 28.87, C16: 27.82, A10: 33.39, C3: 30.0, A3: 32.99, C7: 25.39, M9: 26.04 };
const PROTEINA_VARIANTE: Record<string, number> = { A10: 29.57, C3: 26.18, A3: 26.52 };

const prepPorCodigo = new Map(obtenerCatalogoActivo().map((p) => [p.codigo, p]));
const SIN_TACC = ['Sin TACC'] as never;

describe('V7 cierre: siete reformulaciones por persona', () => {
  it('R1. Ingredientes.csv de cada preparación tiene exactamente los gramajes aprobados, en el orden indicado', () => {
    const filas = leerCsvDatosV6('Ingredientes.csv');
    for (const [codigo, esperado] of Object.entries(FORMULACIONES)) {
      const reales = filas.filter((f) => f.codigo === codigo).map((f) => `${f.alimento}|${f.cantidad}|${f.unidad}`);
      expect(reales, codigo).toEqual(esperado);
    }
  });

  it('R2. Las variantes Sin TACC de A3, A10 y C3 llevan los mismos gramajes y solo cambian el sustituto del gluten', () => {
    const sustituto: Record<string, [string, string]> = {
      A3: ['Fajita', 'Tortilla sin TACC'],
      A10: ['Masa de tarta', 'Masa de tarta sin TACC'],
      C3: ['Masa de tarta', 'Masa de tarta sin TACC'],
    };
    const filas = leerCsvDatosV6('Ingredientes_variantes.csv');
    for (const codigo of Object.keys(sustituto)) {
      const esperado = FORMULACIONES[codigo].map((l) => l.replace(sustituto[codigo][0] + '|', sustituto[codigo][1] + '|'));
      const reales = filas.filter((f) => f.codigo === codigo).map((f) => `${f.alimento}|${f.cantidad}|${f.unidad}`);
      expect(reales.sort(), codigo).toEqual([...esperado].sort());
    }
  });

  it('R3. Cada preparación proteica reformulada alcanza 25 g de proteínas por porción y la etiqueta coincide con el cálculo', () => {
    for (const [codigo, gramos] of Object.entries(PROTEINA_ESPERADA)) {
      const ev = evaluarPreparacion(prepPorCodigo.get(codigo)!, []);
      const calculado = ev.nutricion.valores.proteinas_g ?? 0;
      expect(ev.nutricion.completos?.proteinas_g, `${codigo} proteínas completas`).toBe(true);
      expect(calculado, codigo).toBeCloseTo(gramos, 1);
      expect(calculado, `${codigo} umbral`).toBeGreaterThanOrEqual(25);
      expect(ev.proteico, codigo).toBe('si');
    }
  });

  it('R4. Las variantes Sin TACC de A3, A10 y C3 también alcanzan 25 g y llevan la etiqueta proteica', () => {
    for (const [codigo, gramos] of Object.entries(PROTEINA_VARIANTE)) {
      const ev = evaluarPreparacion(prepPorCodigo.get(codigo)!, SIN_TACC);
      expect(ev.usaVariante, codigo).toBe(true);
      expect(ev.nutricion.valores.proteinas_g ?? 0, codigo).toBeCloseTo(gramos, 1);
      expect(ev.nutricion.valores.proteinas_g ?? 0, `${codigo} umbral`).toBeGreaterThanOrEqual(25);
      expect(ev.proteico, codigo).toBe('si');
    }
  });

  it('R5. M9 con avena deja de ser apta Sin TACC y no tiene variante aprobada, sin cambiar las demás clasificaciones', () => {
    const m9 = prepPorCodigo.get('M9')!;
    expect(evaluarPreparacion(m9, []).aptitudSinTACC).toBe('no_apto');
    expect(evaluarPreparacion(m9, SIN_TACC).usaVariante).toBe(false);
    for (const codigo of ['A5', 'A7', 'C1', 'C5']) {
      expect(evaluarPreparacion(prepPorCodigo.get(codigo)!, []).aptitudSinTACC, codigo).toBe('apto');
    }
    // C7 usa premezcla sin TACC y mozzarella: queda condicional por el estado de verificación de sus ingredientes, nunca apta certificada
    expect(evaluarPreparacion(prepPorCodigo.get('C7')!, []).aptitudSinTACC).not.toBe('no_apto');
  });

  it('R6. Mozzarella existe como alimento nuevo con estado de gluten por verificar, igual que el queso cremoso', () => {
    const nuevos = leerCsvDatosV6('Alimentos_nuevos.csv').map((f) => f.nombre);
    expect(nuevos).toContain('Mozzarella');
    const gluten = leerCsvDatosV6('Alimentos_gluten.csv');
    const mozzarella = gluten.find((f) => f.alimento === 'Mozzarella');
    const cremoso = gluten.find((f) => f.alimento === 'Queso cremoso');
    expect(mozzarella?.estadoGluten).toBe('requiere_verificacion');
    expect(mozzarella?.estadoGluten).toBe(cremoso?.estadoGluten);
  });

  it('R7. Los procedimientos de las siete preparaciones y de las tres variantes indican hidratar la soja y, cuando se dividen, la porción orientativa', () => {
    const conSoja = ['C7', 'C16', 'A10', 'C3', 'A3'];
    for (const codigo of Object.keys(FORMULACIONES)) {
      const tipos: Array<'base' | 'sin_tacc'> = ['A10', 'C3', 'A3'].includes(codigo) ? ['base', 'sin_tacc'] : ['base'];
      for (const tipo of tipos) {
        const proc = PROCEDIMIENTOS_V6.find((p) => p.codigo === codigo && p.tipo === tipo);
        expect(proc, `${codigo} ${tipo}`).toBeDefined();
        const texto = proc!.pasos.map((p) => p.texto).join(' ');
        if (conSoja.includes(codigo)) {
          expect(texto, `${codigo} ${tipo} soja`).toMatch(/soja texturizada seca/i);
          expect(texto, `${codigo} ${tipo} hidratación`).toMatch(/Hidrat/);
        }
        // M9 son panqueques individuales: no se divide en porciones y su procedimiento no lleva la nota de porción orientativa
        if (codigo !== 'M9') {
          expect(texto, `${codigo} ${tipo} porción`).toMatch(/una persona/);
          expect(texto, `${codigo} ${tipo} no medido`).toMatch(/no es un rendimiento medido/);
        }
      }
    }
  });

  it('R8. Las hamburguesas C11 y C11B conservan sus gramajes y se sirven como una grande o dos más chicas, sin rendimiento medido', () => {
    for (const codigo of ['C11', 'C11B']) {
      const proc = PROCEDIMIENTOS_V6.find((p) => p.codigo === codigo && p.tipo === 'base');
      const ultimo = proc!.pasos[proc!.pasos.length - 1].texto;
      expect(ultimo, codigo).toMatch(/una hamburguesa grande o dos más chicas/);
      expect(ultimo, codigo).toMatch(/no es un rendimiento medido/);
    }
    const filas = leerCsvDatosV6('Ingredientes.csv');
    expect(filas.filter((f) => f.codigo === 'C11').length).toBeGreaterThan(0);
    expect(filas.every((f) => f.cantidadAprobada === 'True')).toBe(true);
  });

  it('R9. Las medidas caseras de las filas con gramaje nuevo solo existen si la equivalencia se documentó (huevo de 50 g, aceite de M9)', () => {
    const p13 = leerCsvDatosV6('P13_medidas_caseras_consolidado.csv');
    const visibles = p13.filter((f) => (f['medida visible recomendada'] ?? '') !== '');
    const afectadas = visibles.filter((f) => Object.keys(FORMULACIONES).includes(String(f['código de preparación']).split(' ')[0]));
    const claves = afectadas.map((f) => `${f['código de preparación']}|${f['ingrediente']}`).sort();
    expect(claves).toEqual(['A10 (Sin TACC)|Huevo', 'A10|Huevo', 'A10|Masa de tarta', 'C3|Masa de tarta', 'C7|Huevo', 'M9|Aceite', 'M9|Huevo']);
    for (const f of visibles.filter((x) => x['ingrediente'] === 'Huevo' && ['A10', 'C7', 'M9'].includes(String(x['código de preparación']).split(' ')[0]))) {
      expect(f['medida visible recomendada']).toBe('1 unidad');
    }
  });
});

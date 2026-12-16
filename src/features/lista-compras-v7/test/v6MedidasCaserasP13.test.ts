import { describe, expect, it } from 'vitest';

import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { INGREDIENTES_POR_CODIGO } from '../data/v6/catalogoV6';
import { FACTORES_COMPRA } from '../data/v6/rendimientosCompraV6';
import { MEDIDAS_CASERAS_P13 } from '../data/v6/medidasCaserasP13V6';
import { VARIANTES_V6 } from '../data/v6/variantesV6';
import { medidaCaseraVisible } from '../lib/medidasCaseras';
import type { IngredienteDetalle } from '../types';
import { leerCsvDatosV6 } from './helpers/csv';

// Pruebas de la integración P13 (medidas caseras visibles).
// Se leen las filas del CSV consolidado y se comparan, una por una, con lo que devuelve la aplicación.
// Cierre de P13 actualizado en V6.1.10: 126 de 413 filas muestran medida casera, las otras 287 muestran solo el gramaje.
// La medida de M6 Galletas de arroz integral Sin TACC («4 unidades aprox.») es una equivalencia comercial aprobada el 15/12/2026
// con cotejo directo pendiente. Es la única que lleva «aprox.» y no tiene aproximación registrada.

const APROBADA = /^Aprobada operativamente para visualización/;

const COL = {
  codigo: 'código de preparación',
  ingrediente: 'ingrediente',
  gramaje: 'gramaje aprobado',
  estado: 'estado del alimento',
  existente: 'medida casera existente',
  estadoP13: 'estado P13',
  fuenteP13: 'fuente P13',
  nota02: 'nota revisión 02',
  visible: 'medida visible recomendada',
  aproximacion: 'aproximación registrada',
} as const;

type Fila = Record<string, string>;

function filasP13(): Fila[] {
  return leerCsvDatosV6('P13_medidas_caseras_consolidado.csv').map((f) => {
    const limpia: Fila = {};
    for (const [k, v] of Object.entries(f)) limpia[k.replace(/^﻿/, '')] = v;
    return limpia;
  });
}

function dato(f: Fila, columna: string): string {
  return (f[columna] ?? '').trim();
}

function claveFila(f: Fila) {
  const codigoCsv = dato(f, COL.codigo);
  const sinTacc = / \(Sin TACC\)$/.test(codigoCsv);
  return { codigo: codigoCsv.replace(/ \(Sin TACC\)$/, ''), sinTacc };
}

function gramajeFila(f: Fila): { cantidad: number; unidad: 'g' | 'ml' } {
  const m = /^(\d+(?:[.,]\d+)?)\s*(g|ml)\b/.exec(dato(f, COL.gramaje));
  if (!m) throw new Error(`Gramaje no interpretable: ${dato(f, COL.gramaje)}`);
  return { cantidad: Number((m[1] ?? '0').replace(',', '.')), unidad: m[2] === 'ml' ? 'ml' : 'g' };
}

// Ingredientes del catálogo de la aplicación (no del CSV maestro), según la versión.
function ingredientesCatalogo(codigo: string, sinTacc: boolean): IngredienteDetalle[] {
  if (sinTacc) {
    const variante = VARIANTES_V6.find((v) => v.codigoBase === codigo && v.tipo === 'sin_tacc');
    return variante?.ingredientes ?? [];
  }
  return INGREDIENTES_POR_CODIGO[codigo] ?? [];
}

function resolver(f: Fila): IngredienteDetalle {
  const { codigo, sinTacc } = claveFila(f);
  const candidatas = ingredientesCatalogo(codigo, sinTacc).filter(
    (i) => i.alimento === dato(f, COL.ingrediente) && i.estado === dato(f, COL.estado)
  );
  if (candidatas.length !== 1) {
    throw new Error(`Clave no única para ${dato(f, COL.codigo)} / ${dato(f, COL.ingrediente)}: ${candidatas.length}`);
  }
  return candidatas[0] as IngredienteDetalle;
}

function debeMostrarse(f: Fila): boolean {
  return dato(f, COL.visible) !== '' && APROBADA.test(dato(f, COL.estadoP13));
}

describe('P13: correspondencia entre el CSV consolidado y el catálogo', () => {
  const filas = filasP13();

  it('C1. El CSV tiene 423 filas: 348 base de 71 preparaciones y 75 de las 15 variantes Sin TACC (V7: siete reformulaciones por persona)', () => {
    expect(filas).toHaveLength(423);
    const base = filas.filter((f) => !claveFila(f).sinTacc);
    const variantes = filas.filter((f) => claveFila(f).sinTacc);
    expect(base).toHaveLength(348);
    expect(variantes).toHaveLength(75);
    expect(new Set(base.map((f) => claveFila(f).codigo)).size).toBe(71);
    expect(new Set(variantes.map((f) => claveFila(f).codigo)).size).toBe(15);
  });

  it('C2. Cada fila del CSV corresponde a una única fila del catálogo con el mismo gramaje y la misma unidad', () => {
    for (const f of filas) {
      const ing = resolver(f);
      const g = gramajeFila(f);
      expect({ fila: dato(f, COL.codigo), alimento: ing.alimento, cantidad: ing.cantidad, unidad: ing.unidad }).toEqual({
        fila: dato(f, COL.codigo),
        alimento: dato(f, COL.ingrediente),
        cantidad: g.cantidad,
        unidad: g.unidad,
      });
    }
  });

  it('C3. La clave (preparación, versión, alimento, estado) no se repite en el CSV ni en el catálogo', () => {
    const clavesCsv = filas.map((f) => `${dato(f, COL.codigo)}|${dato(f, COL.ingrediente)}|${dato(f, COL.estado)}`);
    expect(new Set(clavesCsv).size).toBe(filas.length);
    for (const p of obtenerCatalogoActivo()) {
      const base = ingredientesCatalogo(p.codigo, false).map((i) => `${i.alimento}|${i.estado}`);
      expect(new Set(base).size).toBe(base.length);
    }
    for (const v of VARIANTES_V6) {
      const filasVar = (v.ingredientes ?? []).map((i) => `${i.alimento}|${i.estado}`);
      expect(new Set(filasVar).size).toBe(filasVar.length);
    }
  });

  it('C4. Cubre todas las filas de ingredientes del catálogo: ninguna queda fuera del CSV', () => {
    const totalCatalogo =
      Object.values(INGREDIENTES_POR_CODIGO).reduce((n, lista) => n + lista.length, 0) +
      VARIANTES_V6.reduce((n, v) => n + (v.ingredientes?.length ?? 0), 0);
    expect(totalCatalogo).toBe(filas.length);
  });
});

describe('P13: qué se muestra y qué no', () => {
  const filas = filasP13();

  it('V1. Hay 116 medidas visibles en el CSV, las 116 se muestran y las otras 307 filas muestran solo el gramaje (V7 retira las medidas incompatibles con los gramajes reformulados)', () => {
    const conVisible = filas.filter((f) => dato(f, COL.visible) !== '');
    expect(conVisible).toHaveLength(116);
    const mostrables = filas.filter(debeMostrarse);
    expect(mostrables).toHaveLength(116);
    expect(MEDIDAS_CASERAS_P13).toHaveLength(116);
    expect(filas.filter((f) => !debeMostrarse(f))).toHaveLength(307);
    expect(filas.filter((f) => !debeMostrarse(f) && dato(f, COL.visible) !== '')).toHaveLength(0);
    // Cobertura por versión: 96 de 348 filas base y 20 de 75 filas Sin TACC
    expect(mostrables.filter((f) => !claveFila(f).sinTacc)).toHaveLength(96);
    expect(mostrables.filter((f) => claveFila(f).sinTacc)).toHaveLength(20);
  });

  it('V2. Para las 423 filas la aplicación devuelve exactamente la medida visible recomendada o nada', () => {
    for (const f of filas) {
      const { codigo, sinTacc } = claveFila(f);
      const ing = resolver(f);
      const esperado = debeMostrarse(f) ? dato(f, COL.visible) : '';
      expect({ fila: dato(f, COL.codigo), ing: ing.alimento, medida: medidaCaseraVisible(codigo, sinTacc, ing) }).toEqual({
        fila: dato(f, COL.codigo),
        ing: ing.alimento,
        medida: esperado,
      });
    }
  });

  it('V3. Una fila sin medida visible muestra solo el gramaje, aunque los datos traigan una medida antigua', () => {
    const antiguasSinVisible = filas.filter((f) => dato(f, COL.existente) !== '' && dato(f, COL.visible) === '');
    expect(antiguasSinVisible.length).toBeGreaterThan(30);
    for (const f of antiguasSinVisible) {
      const { codigo, sinTacc } = claveFila(f);
      expect(medidaCaseraVisible(codigo, sinTacc, resolver(f))).toBe('');
    }
  });

  it('V4. Nunca se muestra la medida antigua cuando la medida visible es otra', () => {
    for (const f of filas.filter(debeMostrarse)) {
      const { codigo, sinTacc } = claveFila(f);
      const mostrada = medidaCaseraVisible(codigo, sinTacc, resolver(f));
      const antigua = dato(f, COL.existente);
      if (antigua !== '' && antigua !== dato(f, COL.visible)) expect(mostrada).not.toBe(antigua);
    }
    // Ejemplos concretos del CSV
    const pan = resolver({ [COL.codigo]: 'D13', [COL.ingrediente]: 'Pan integral', [COL.estado]: 'no_aplica', [COL.gramaje]: '60 g' });
    expect(medidaCaseraVisible('D13', false, pan)).toBe('2½ rodajas de pan tipo molde');
    const aceite = resolver({ [COL.codigo]: 'D9', [COL.ingrediente]: 'Aceite', [COL.estado]: 'no_aplica', [COL.gramaje]: '5 ml' });
    expect(medidaCaseraVisible('D9', false, aceite)).toBe('1 cucharadita de té al ras');
  });

  it('V5. Si cambia el gramaje, la unidad, el estado, el alimento o la versión, la medida deja de mostrarse', () => {
    const huevo = INGREDIENTES_POR_CODIGO['D1']!.find((i) => i.alimento === 'Huevo') as IngredienteDetalle;
    expect(medidaCaseraVisible('D1', false, huevo)).toBe('2 unidades');
    expect(medidaCaseraVisible('D1', false, { ...huevo, cantidad: 110 })).toBe('');
    expect(medidaCaseraVisible('D1', false, { ...huevo, unidad: 'ml' })).toBe('');
    expect(medidaCaseraVisible('D1', false, { ...huevo, estado: 'cocido' })).toBe('');
    expect(medidaCaseraVisible('D1', false, { ...huevo, alimento: 'Claras' })).toBe('');
    expect(medidaCaseraVisible('D2', false, huevo)).toBe('');
    // Con la versión Sin TACC se usa la fila de la variante, que existe aparte
    expect(medidaCaseraVisible('D1', true, huevo)).toBe('2 unidades');
    // Una preparación inexistente no devuelve nada
    expect(medidaCaseraVisible('Z99', false, huevo)).toBe('');
  });

  it('V6. Las filas con medida visible son las del CSV con aprobación operativa para visualización y ninguna otra', () => {
    for (const m of MEDIDAS_CASERAS_P13) {
      const origen = filas.filter(
        (f) =>
          claveFila(f).codigo === m.codigo &&
          claveFila(f).sinTacc === m.sinTacc &&
          dato(f, COL.ingrediente) === m.alimento &&
          dato(f, COL.estado) === m.estado
      );
      expect(origen).toHaveLength(1);
      const fila = origen[0] as Fila;
      expect(dato(fila, COL.estadoP13)).toMatch(APROBADA);
      expect(m.medida).toBe(dato(fila, COL.visible));
    }
  });

  it('V7. Ninguna medida mostrada es una referencia de compra en bruto y las propuestas condicionadas siguen sin mostrarse', () => {
    for (const m of MEDIDAS_CASERAS_P13) {
      expect(m.medida).not.toMatch(/bruto|orientación de compra|rodaja grande/i);
    }
    const condicionadas = filas.filter((f) => /^Condicional/.test(dato(f, COL.estadoP13)));
    expect(condicionadas).toHaveLength(147);
    for (const f of condicionadas) {
      const { codigo, sinTacc } = claveFila(f);
      expect(dato(f, COL.visible)).toBe('');
      expect(medidaCaseraVisible(codigo, sinTacc, resolver(f))).toBe('');
    }
  });
});

describe('P13: cierre de los puntos aprobados', () => {
  const filas = filasP13();
  const pollo = filas.filter((f) => dato(f, COL.visible) !== '' && dato(f, COL.ingrediente) === 'Pollo');

  it('P1. Pollo: quedan cuatro medidas de emincé crudo (V7 retira la de A8, que pasa de 80 a 60 g) y se identifican como corte crudo', () => {
    expect(pollo).toHaveLength(4);
    expect(pollo.map((f) => dato(f, COL.codigo)).sort()).toEqual(['D15', 'D15 (Sin TACC)', 'M1', 'M1 (Sin TACC)']);
    for (const f of pollo) {
      const { codigo, sinTacc } = claveFila(f);
      const ing = resolver(f);
      expect(medidaCaseraVisible(codigo, sinTacc, ing)).toBe('1 emincé crudo (16 × 10 cm)');
      expect(medidaCaseraVisible(codigo, sinTacc, ing)).toMatch(/crudo/);
      // El gramaje nutricional no cambia: 80 g de pollo cocido
      expect({ cantidad: ing.cantidad, unidad: ing.unidad, estado: ing.estado }).toEqual({ cantidad: 80, unidad: 'g', estado: 'cocido' });
      expect(dato(f, COL.estadoP13)).toMatch(/medida del corte crudo/);
      expect(dato(f, COL.aproximacion)).toMatch(/corte crudo/);
      expect(dato(f, COL.aproximacion)).toMatch(/84 g cocidos/);
    }
  });

  it('P2. Pollo: 120 g crudos por el rendimiento aprobado de 0,70 dan 84 g cocidos, a +5,0 % del gramaje de 80 g', () => {
    const factor = FACTORES_COMPRA['Pollo']?.factor ?? 0;
    expect(factor).toBe(0.7);
    expect(Math.round(120 * factor * 10) / 10).toBe(84);
    expect(Math.abs(84 - 80) / 80 < 0.051).toBe(true);
  });

  it('P3. Pollo: las demás filas de pollo no muestran medida y las otras propuestas condicionadas siguen fuera', () => {
    const otrasPollo = filas.filter((f) => dato(f, COL.ingrediente) === 'Pollo' && dato(f, COL.visible) === '');
    for (const f of otrasPollo) {
      const { codigo, sinTacc } = claveFila(f);
      expect(medidaCaseraVisible(codigo, sinTacc, resolver(f))).toBe('');
    }
    // Ninguna otra medida con "crudo" o "emincé" se muestra
    for (const m of MEDIDAS_CASERAS_P13.filter((x) => x.alimento !== 'Pollo')) {
      expect(m.medida).not.toMatch(/emincé|crudo/i);
    }
    expect(MEDIDAS_CASERAS_P13.filter((x) => x.alimento === 'Pollo')).toHaveLength(4);
  });

  it('P4. Las 116 filas mostradas tienen estado documental de aprobación operativa y una aproximación registrada, salvo la equivalencia comercial de M6 Galletas', () => {
    const mostradas = filas.filter(debeMostrarse);
    expect(mostradas).toHaveLength(116);
    const galletas = mostradas.filter((f) => dato(f, COL.codigo) === 'M6' && dato(f, COL.ingrediente) === 'Galletas de arroz integral Sin TACC');
    expect(galletas).toHaveLength(1);
    expect(dato(galletas[0], COL.visible)).toBe('4 unidades aprox.');
    expect(dato(galletas[0], COL.aproximacion)).toBe('');
    for (const f of mostradas.filter((x) => !galletas.includes(x))) {
      expect(dato(f, COL.estadoP13)).toMatch(APROBADA);
      expect(dato(f, COL.estadoP13)).not.toMatch(/pendiente de aprobación/);
      expect(dato(f, COL.aproximacion)).toMatch(/^Referencia: /);
      expect(dato(f, COL.aproximacion)).toMatch(/Equivale a /);
    }
    expect(dato(galletas[0], COL.estadoP13)).toMatch(APROBADA);
    expect(filas.filter((f) => /Propuesta documentada/.test(dato(f, COL.estadoP13)))).toHaveLength(0);
    // Las 307 filas restantes no llevan aproximación porque no muestran medida
    for (const f of filas.filter((x) => !debeMostrarse(x))) expect(dato(f, COL.aproximacion)).toBe('');
  });

  it('P5. Fuentes verificadas: leche en polvo, arroz y cacao en UBA, pan de molde y jamón con dato UCEL marcado como pendiente de documentar', () => {
    const fuente = (ali: string) => filas.filter((f) => dato(f, COL.visible) !== '' && dato(f, COL.ingrediente) === ali);
    for (const f of fuente('Leche en polvo')) expect(dato(f, COL.fuenteP13)).toMatch(/UBA.*p\. 1.*6 g\/15 ml, 4 g\/10 ml y 2 g\/5 ml/);
    for (const f of fuente('Arroz')) expect(dato(f, COL.fuenteP13)).toMatch(/p\. 2.*70 g\/100 ml.*56 g por pocillo de 80 ml/);
    for (const f of fuente('Cacao')) expect(dato(f, COL.fuenteP13)).toMatch(/UBA.*p\. 3.*10 g\/15 ml y 3 g\/5 ml/);
    for (const f of fuente('Pan integral')) {
      expect(dato(f, COL.fuenteP13)).toMatch(/25 g por rodaja estándar/);
      expect(dato(f, COL.estadoP13)).toMatch(/fuente UCEL pendiente de documentar/);
    }
    for (const f of fuente('Jamón cocido')) {
      expect(dato(f, COL.fuenteP13)).toMatch(/20 g por feta/);
      expect(dato(f, COL.estadoP13)).toMatch(/fuente UCEL pendiente de documentar/);
    }
    expect(fuente('Pan integral').length + fuente('Jamón cocido').length).toBe(7);
  });

  it('P6. Masa de tarta: la nota dice 57,5 g y no 62,5 g, y el gramaje aprobado sigue siendo 60 g', () => {
    const masa = filas.filter((f) => dato(f, COL.ingrediente) === 'Masa de tarta' && dato(f, COL.visible) !== '');
    expect(masa.map((f) => dato(f, COL.codigo)).sort()).toEqual(['A10', 'C3']);
    for (const f of masa) {
      expect(dato(f, COL.nota02)).toMatch(/57,5 g/);
      expect(dato(f, COL.nota02)).not.toMatch(/62,5/);
      expect(dato(f, COL.gramaje)).toBe('60 g');
      const { codigo, sinTacc } = claveFila(f);
      const ing = resolver(f);
      expect(ing.cantidad).toBe(60);
      expect(medidaCaseraVisible(codigo, sinTacc, ing)).toBe('½ tapa de tarta chica');
    }
  });

  it('P7. El CSV conserva las 423 filas, sin cambiar gramajes ni estados del alimento respecto del catálogo', () => {
    expect(filas).toHaveLength(423);
    for (const f of filas) {
      const ing = resolver(f);
      const g = gramajeFila(f);
      expect({ c: ing.cantidad, u: ing.unidad }).toEqual({ c: g.cantidad, u: g.unidad });
    }
  });
});

describe('P13: variantes Sin TACC', () => {
  const filas = filasP13();

  it('S1. Los 15 sustitutos Sin TACC no muestran medida casera y no heredan la del ingrediente original', () => {
    const sustitutos = filas.filter(
      (f) => claveFila(f).sinTacc && /sustituto sin tacc/i.test(f['observaciones'] ?? '')
    );
    expect(sustitutos).toHaveLength(15);
    for (const f of sustitutos) {
      const { codigo } = claveFila(f);
      const ing = resolver(f);
      expect(medidaCaseraVisible(codigo, true, ing)).toBe('');
      // El mismo nombre en la versión base tampoco existe, así que no hay medida para copiar
      expect(medidaCaseraVisible(codigo, false, ing)).toBe('');
    }
  });

  it('S2. Las medidas de la variante provienen de su propia fila del CSV, no de la fila base', () => {
    const conMedidaVariante = MEDIDAS_CASERAS_P13.filter((m) => m.sinTacc);
    // 20 filas Sin TACC tienen medida visible (V7 retira una por los gramajes reformulados)
    expect(conMedidaVariante).toHaveLength(20);
    for (const m of conMedidaVariante) {
      const ing = ingredientesCatalogo(m.codigo, true).find((i) => i.alimento === m.alimento && i.estado === m.estado);
      expect(ing).toBeDefined();
      expect(medidaCaseraVisible(m.codigo, true, ing as IngredienteDetalle)).toBe(m.medida);
    }
  });

  it('S3. Una fila de la variante sin medida visible no recupera la de la fila base', () => {
    // D4: la leche de la variante tiene su propia medida. La banana no tiene medida en ninguna de las dos.
    const bananaBase = INGREDIENTES_POR_CODIGO['D4']!.find((i) => i.alimento === 'Banana') as IngredienteDetalle;
    expect(medidaCaseraVisible('D4', false, bananaBase)).toBe('');
    expect(medidaCaseraVisible('D4', true, bananaBase)).toBe('');
    // Fila base con medida y la misma fila en la variante sin medida: no se arrastra
    const base = MEDIDAS_CASERAS_P13.filter((m) => !m.sinTacc);
    const variante = MEDIDAS_CASERAS_P13.filter((m) => m.sinTacc);
    for (const b of base) {
      const hayEnVariante = variante.some((v) => v.codigo === b.codigo && v.alimento === b.alimento && v.estado === b.estado);
      if (hayEnVariante) continue;
      const ingVar = ingredientesCatalogo(b.codigo, true).find((i) => i.alimento === b.alimento && i.estado === b.estado);
      if (!ingVar) continue;
      expect(medidaCaseraVisible(b.codigo, true, ingVar)).toBe('');
    }
  });
});

describe('P13: formato de las medidas', () => {
  it('F1. Las medidas usan solo los tipos de utensilio aprobados y no expresan la capacidad de las cucharas', () => {
    for (const m of MEDIDAS_CASERAS_P13) {
      expect(m.medida).not.toMatch(/capacidad nominal/i);
      expect(m.medida).not.toMatch(/cuchar\w+[^,]*\d+\s*ml/i);
      // Única excepción aprobada el 15/12/2026: equivalencia comercial de M6 Galletas de arroz integral Sin TACC.
      if (m.medida !== '4 unidades aprox.') expect(m.medida).not.toMatch(/aprox\.$/);
      expect(m.medida).toBe(m.medida.trim());
      expect(m.medida.length).toBeGreaterThan(2);
    }
  });

  it('F2. Cada cuchara o cucharadita indica el nivel de llenado al ras', () => {
    for (const m of MEDIDAS_CASERAS_P13.filter((x) => /cuchar/i.test(x.medida))) {
      expect(m.medida).toMatch(/al ras/);
    }
  });

  it('F3. Las tazas y los pocillos indican su capacidad y los potes su contenido', () => {
    for (const m of MEDIDAS_CASERAS_P13.filter((x) => /taza/i.test(x.medida))) expect(m.medida).toMatch(/taza de 200 ml/);
    for (const m of MEDIDAS_CASERAS_P13.filter((x) => /pocillo/i.test(x.medida))) expect(m.medida).toMatch(/pocillos? de café de 80 ml/);
    for (const m of MEDIDAS_CASERAS_P13.filter((x) => /pote/i.test(x.medida))) expect(m.medida).toMatch(/pote de 200 g/);
  });

  it('F4. Las medidas por unidad solo se usan para huevo, claras y las equivalencias aprobadas, y guardan relación con el gramaje', () => {
    for (const m of MEDIDAS_CASERAS_P13.filter((x) => /^\d+ unidad(es)?$/.test(x.medida))) {
      expect(m.alimento).toBe('Huevo');
      const n = Number((/^(\d+)/.exec(m.medida) ?? [])[1]);
      expect(m.cantidad).toBe(n * 50);
    }
    for (const m of MEDIDAS_CASERAS_P13.filter((x) => x.alimento === 'Claras')) {
      expect(m.medida).toMatch(/claras aproximadamente$/);
    }
  });

  it('F5. Las equivalencias por peso de referencia dan un valor cercano al gramaje (desvío menor al 8 %)', () => {
    const fracciones: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75 };
    function cantidadDe(texto: string): number {
      const m = /^(\d+)?([½¼¾])?/.exec(texto);
      const entero = m && m[1] ? Number(m[1]) : 0;
      const frac = m && m[2] ? (fracciones[m[2]] ?? 0) : 0;
      return entero + frac;
    }
    const porcion = (m: { alimento: string; medida: string }) => m.alimento === 'Queso cremoso' && /porciones? chicas?/.test(m.medida);
    const casos = MEDIDAS_CASERAS_P13.filter(
      (m) => porcion(m) || (m.alimento === 'Huevo' && /unidad/.test(m.medida)) || (m.alimento === 'Pan integral' && /rodajas/.test(m.medida))
    );
    expect(casos.length).toBeGreaterThan(40);
    for (const m of casos) {
      const gramosPorUnidad = m.alimento === 'Queso cremoso' ? 35 : m.alimento === 'Huevo' ? 50 : 25;
      const implicito = cantidadDe(m.medida) * gramosPorUnidad;
      expect(Math.abs(implicito - m.cantidad) / m.cantidad < 0.08).toBe(true);
    }
  });
});

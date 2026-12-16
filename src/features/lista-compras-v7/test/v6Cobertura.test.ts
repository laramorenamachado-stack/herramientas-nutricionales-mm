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
import { cumpleEnfoques } from '../data/datosNutricion';
import { evaluarPreparacion } from '../lib/etiquetas';
import type { Comida, Enfoque, Preparacion } from '../types';
import { leerCsvFixture } from './helpers/csv';

const CODIGOS_ORIGINALES = new Set([
  'D1', 'D2', 'D3', 'D4',
  'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'A11', 'A12', 'A13', 'A14',
  'M1', 'M2', 'M3', 'M4', 'M5', 'M6',
  'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C11', 'C12', 'C13', 'C14', 'C15',
]);

function parsearEnfoque(texto: string): Enfoque[] {
  if (texto === 'Sin enfoque específico') return [];
  if (texto === 'Vegetariano') return ['Vegetariano'];
  if (texto === 'Sin TACC') return ['Sin TACC'];
  if (texto === 'Proteico') return ['Proteico'];
  if (texto === 'Vegetariano + Sin TACC') return ['Vegetariano', 'Sin TACC'];
  if (texto === 'Vegetariano + Proteico') return ['Vegetariano', 'Proteico'];
  if (texto === 'Sin TACC + Proteico') return ['Sin TACC', 'Proteico'];
  if (texto === 'Los tres' || texto === 'Vegetariano + Sin TACC + Proteico') {
    return ['Vegetariano', 'Sin TACC', 'Proteico'];
  }
  throw new Error(`Enfoque no reconocido en Cobertura_recalculada.csv: ${texto}`);
}

function contarCelda(
  lista: Preparacion[],
  comida: Comida,
  enfoques: Enfoque[]
): { verificadas: number; condicionales: number } {
  const queCumplen = lista.filter(
    (p) => p.comida === comida && cumpleEnfoques(p, enfoques)
  );
  if (!enfoques.includes('Sin TACC')) {
    return { verificadas: queCumplen.length, condicionales: 0 };
  }
  let verificadas = 0;
  let condicionales = 0;
  for (const p of queCumplen) {
    const ev = evaluarPreparacion(p, enfoques);
    if (ev.aptitudSinTACC === 'apto') verificadas += 1;
    else if (ev.aptitudSinTACC === 'condicional') condicionales += 1;
  }
  return { verificadas, condicionales };
}

describe('V6 cobertura de 32 celdas contra Cobertura_recalculada.csv', () => {
  it('N8. Las 32 celdas coinciden con Cobertura_recalculada.csv para 71 y 39, y cumplen mínimos de seguridad sin flexibilizar criterios', () => {
    const filas = leerCsvFixture('Cobertura_recalculada.csv');
    expect(filas).toHaveLength(32);

    const catalogo71 = obtenerCatalogoActivo();
    const catalogo39 = catalogo71.filter((p) => CODIGOS_ORIGINALES.has(p.codigo));
    expect(catalogo71).toHaveLength(71);
    expect(catalogo39).toHaveLength(39);

    const faltantesVerificadasSinTacc: string[] = [];
    const bajas39: string[] = [];

    for (const fila of filas) {
      const comida = fila.comida as Comida;
      const enfoques = parsearEnfoque(fila.enfoque);
      const c71 = contarCelda(catalogo71, comida, enfoques);
      const c39 = contarCelda(catalogo39, comida, enfoques);

      expect(c71.verificadas, `71 ${comida} / ${fila.enfoque} verif`).toBe(
        Number(fila.verificadas71)
      );
      expect(c71.condicionales, `71 ${comida} / ${fila.enfoque} cond`).toBe(
        Number(fila.condicionales71)
      );

      expect(c39.verificadas, `39 ${comida} / ${fila.enfoque} verif`).toBe(
        Number(fila.verificadas39)
      );
      expect(c39.condicionales, `39 ${comida} / ${fila.enfoque} cond`).toBe(
        Number(fila.condicionales39)
      );

      if (!enfoques.includes('Sin TACC')) {
        expect(c71.verificadas, `71 ${comida} / ${fila.enfoque}`).toBeGreaterThanOrEqual(2);
        if (c71.verificadas < 4) {
          console.info(`[Cobertura 71] Celda <4: ${comida} / ${fila.enfoque} = ${c71.verificadas}`);
        }
      } else {
        expect(
          c71.verificadas + c71.condicionales,
          `71 Sin TACC ${comida} / ${fila.enfoque}`
        ).toBeGreaterThanOrEqual(2);
        if (c71.verificadas < 4) {
          faltantesVerificadasSinTacc.push(
            `${comida} / ${fila.enfoque}: verificadas=${c71.verificadas}, falta=${4 - c71.verificadas}, condicionales=${c71.condicionales}`
          );
        }
      }

      if (c39.verificadas + c39.condicionales < 4) {
        bajas39.push(
          `${comida} / ${fila.enfoque}: v=${c39.verificadas}, c=${c39.condicionales}`
        );
      }
    }

    expect(faltantesVerificadasSinTacc).toHaveLength(16);
    console.info(
      `[Cobertura 71 Sin TACC - faltantes de verificadas respecto a 4]:\n${faltantesVerificadasSinTacc.join('\n')}`
    );
    console.info(
      `[Cobertura 39 - celdas totales <4]:\n${bajas39.join('\n')}`
    );
  });
});

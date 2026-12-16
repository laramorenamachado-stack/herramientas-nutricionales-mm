import { describe, expect, it, vi } from 'vitest';
import {
  ALIMENTOS,
  COMIDAS_ORDEN,
  ENFOQUES_DISPONIBLES,
  PREPARACIONES,
  cumpleEnfoques,
  obtenerAlimentoInfo,
} from '../data/datosNutricion';
import type { Enfoque } from '../types';

// Escenario explícito de esta prueba: todas las banderas apagadas (estado base anterior a V6).
// Así el resultado no depende de la activación progresiva de src/config/flags.ts.
// El estado real de despliegue se valida en configuracionDespliegue.test.ts.
vi.mock('../config/flags', async () => (await import('./helpers/banderas')).FLAGS_TODAS_APAGADAS);

function generarCombinacionesEnfoques(): Enfoque[][] {
  const resultado: Enfoque[][] = [];
  const total = 1 << ENFOQUES_DISPONIBLES.length;
  for (let mask = 0; mask < total; mask += 1) {
    const combo: Enfoque[] = [];
    ENFOQUES_DISPONIBLES.forEach((enfoque, idx) => {
      if ((mask & (1 << idx)) !== 0) {
        combo.push(enfoque);
      }
    });
    resultado.push(combo);
  }
  return resultado;
}

describe('catálogo nutricional de 39 preparaciones', () => {
  it('15. Para las 8 combinaciones de enfoques y los 4 momentos hay 2 opciones o más usando cumpleEnfoques real', () => {
    expect(PREPARACIONES).toHaveLength(39);
    const combinaciones = generarCombinacionesEnfoques();
    expect(combinaciones).toHaveLength(8);

    for (const enfoques of combinaciones) {
      for (const comida of COMIDAS_ORDEN) {
        const opciones = PREPARACIONES.filter(
          (prep) => prep.comida === comida && cumpleEnfoques(prep, enfoques)
        );
        expect(opciones.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('16. Todos los alimentos de las 39 preparaciones existen en ALIMENTOS', () => {
    const nombresCatalogo = new Set(ALIMENTOS.map((a) => a.nombre));

    for (const prep of PREPARACIONES) {
      for (const alimento of prep.alimentos) {
        expect(nombresCatalogo.has(alimento)).toBe(true);
      }
    }
  });

  it('17. obtenerAlimentoInfo con un alimento inexistente falla en pruebas y desarrollo, y en producción devuelve Sin clasificar con aviso', () => {
    expect(() => obtenerAlimentoInfo('FIXTURE Alimento Inexistente')).toThrow();

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubEnv('MODE', 'production');

    try {
      const infoProd = obtenerAlimentoInfo('FIXTURE Alimento Inexistente');
      expect(infoProd.categoria).toBe('Sin clasificar');
      expect(infoProd.categoria).not.toBe('Otros');
      expect(warnSpy).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

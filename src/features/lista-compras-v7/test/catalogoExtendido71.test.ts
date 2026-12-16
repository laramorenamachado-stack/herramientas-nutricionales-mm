import { describe, expect, it, vi } from 'vitest';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import {
  ALIMENTOS,
  COMIDAS_ORDEN,
  ENFOQUES_DISPONIBLES,
  PREPARACIONES,
  cumpleEnfoques,
  esAlimentoConocido,
  obtenerAlimentoInfo,
  obtenerAlimentosActivos,
} from '../data/datosNutricion';
import { RENOMBRES } from '../data/v6/alimentosV6';
import type { Enfoque } from '../types';

// Escenario explícito: solo USAR_CATALOGO_REVISION en true. Catálogo de 71 preparaciones con su diccionario de 83 alimentos (V6.1.10 suma Galletas de arroz integral Sin TACC).
// No depende del estado real de src/config/flags.ts.
vi.mock('../config/flags', async () =>
  (await import('./helpers/banderas')).flagsConActivas(['USAR_CATALOGO_REVISION'])
);

function combinacionesEnfoques(): Enfoque[][] {
  const resultado: Enfoque[][] = [];
  for (let mascara = 0; mascara < 1 << ENFOQUES_DISPONIBLES.length; mascara += 1) {
    resultado.push(ENFOQUES_DISPONIBLES.filter((_, i) => (mascara & (1 << i)) !== 0));
  }
  return resultado;
}

describe('catálogo de 71 preparaciones con el diccionario de la misma versión', () => {
  const catalogo = obtenerCatalogoActivo();

  it('15b. Para las 8 combinaciones de enfoques y los 4 momentos hay 2 opciones o más en el catálogo activo de 71 sin lanzar errores', () => {
    expect(catalogo).toHaveLength(71);
    const combinaciones = combinacionesEnfoques();
    expect(combinaciones).toHaveLength(8);
    for (const enfoques of combinaciones) {
      for (const comida of COMIDAS_ORDEN) {
        const opciones = catalogo.filter(
          (prep) => prep.comida === comida && cumpleEnfoques(prep, enfoques)
        );
        expect(opciones.length, `${comida} / ${enfoques.join('+') || 'sin enfoque'}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('16b. El catálogo activo tiene 71 códigos únicos con la distribución D16 A19 M16 C20', () => {
    expect(new Set(catalogo.map((p) => p.codigo)).size).toBe(71);
    const porComida = Object.fromEntries(
      COMIDAS_ORDEN.map((c) => [c, catalogo.filter((p) => p.comida === c).length])
    );
    expect(porComida).toEqual({ Desayuno: 16, Almuerzo: 19, Merienda: 16, Cena: 20 });
  });

  it('17b. Todos los alimentos de las 71 preparaciones existen en el diccionario activo de 84 alimentos', () => {
    expect(obtenerAlimentosActivos()).toHaveLength(84);
    const desconocidos = catalogo.flatMap((prep) =>
      prep.alimentos.filter((a) => !esAlimentoConocido(a)).map((a) => `${prep.codigo}: ${a}`)
    );
    expect(desconocidos).toEqual([]);
    for (const prep of catalogo) {
      for (const alimento of prep.alimentos) {
        expect(() => obtenerAlimentoInfo(alimento)).not.toThrow();
      }
    }
  });

  it('18b. Yogur griego no está activo: ni en el diccionario ni en las 71 preparaciones, y las preparaciones heredadas con yogur muestran Yogur alto en proteínas', () => {
    expect(esAlimentoConocido('Yogur griego')).toBe(false);
    expect(obtenerAlimentosActivos().some((a) => a.nombre === 'Yogur griego')).toBe(false);
    expect(catalogo.some((p) => p.alimentos.includes('Yogur griego'))).toBe(false);
    for (const codigo of ['D2', 'D4', 'M4']) {
      const prep = catalogo.find((p) => p.codigo === codigo);
      expect(prep?.alimentos, codigo).toContain('Yogur alto en proteínas');
    }
  });

  it('19b. Todo alimento heredado que deja de estar activo tiene un renombre cuyo destino está activo, así las listas guardadas migran sin errores', () => {
    const retirados = ALIMENTOS.filter((a) => !esAlimentoConocido(a.nombre)).map((a) => a.nombre);
    expect(retirados).toHaveLength(RENOMBRES.length);
    const destinoPorNombre = new Map(RENOMBRES.map((r) => [r.nombreAnterior, r.nombreNuevo]));
    for (const nombre of retirados) {
      const destino = destinoPorNombre.get(nombre);
      expect(destino, `sin renombre: ${nombre}`).toBeDefined();
      expect(esAlimentoConocido(destino as string), `destino inactivo: ${nombre} -> ${destino}`).toBe(true);
    }
  });

  it('20b. Las 39 preparaciones heredadas, conciliadas por el catálogo activo, no usan ningún alimento retirado', () => {
    const codigosHeredados = new Set(PREPARACIONES.map((p) => p.codigo));
    const conciliadas = catalogo.filter((p) => codigosHeredados.has(p.codigo));
    expect(conciliadas).toHaveLength(39);
    for (const prep of conciliadas) {
      for (const alimento of prep.alimentos) {
        expect(esAlimentoConocido(alimento), `${prep.codigo}: ${alimento}`).toBe(true);
      }
    }
  });

  it('21b. Control negativo: el catálogo heredado de 39 con el diccionario activo sí falla por Yogur griego, por eso la prueba 15 corre con el catálogo y el diccionario heredados', () => {
    const heredadasConYogur = PREPARACIONES.filter((p) => p.alimentos.includes('Yogur griego'));
    expect(heredadasConYogur.map((p) => p.codigo)).toEqual(['D2', 'D4', 'M4']);
    expect(() => {
      for (const prep of heredadasConYogur) cumpleEnfoques(prep, ['Vegetariano']);
    }).toThrow(/Yogur griego/);
  });
});

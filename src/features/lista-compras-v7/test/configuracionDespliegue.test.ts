import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as flagsReales from '../config/flags';
import {
  ACTIVAS_APROBADAS,
  BANDERAS_BOOLEANAS,
  BANDERA_V7,
  ORDEN_ACTIVACION,
  flagsConActivas,
  valorEsperado,
} from './helpers/banderas';

// Validación de la configuración REAL de despliegue (src/config/flags.ts).
// Esta suite no simula banderas. Las pruebas de comportamiento fijan sus propios escenarios
// y no leen el estado real, así que activar un paso solo exige editar ACTIVAS_APROBADAS en helpers/banderas.ts.

function leerFlagsTs(): string {
  return fs.readFileSync(path.resolve(import.meta.dirname, '../config/flags.ts'), 'utf8');
}

function booleanosDeclarados(texto: string): Array<{ nombre: string; valor: boolean }> {
  return Array.from(
    texto.matchAll(/export const (\w+)\s*(?::[^=]+)?=\s*(true|false)\b/g)
  ).map((m) => ({ nombre: m[1], valor: m[2] === 'true' }));
}

describe('configuración real de despliegue y activación progresiva', () => {
  afterEach(() => {
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('A1. La lista de banderas aprobadas es un prefijo del orden de activación, sin saltos ni repetidos', () => {
    expect([...ACTIVAS_APROBADAS]).toEqual(ORDEN_ACTIVACION.slice(0, ACTIVAS_APROBADAS.length));
    expect(new Set(ACTIVAS_APROBADAS).size).toBe(ACTIVAS_APROBADAS.length);
    expect(ACTIVAS_APROBADAS).not.toContain(BANDERA_V7);
  });

  it('A2. flags.ts declara exactamente las banderas booleanas conocidas, ninguna desconocida, y solo las aprobadas valen true', () => {
    const declaradas = booleanosDeclarados(leerFlagsTs());
    expect(declaradas.map((d) => d.nombre).sort()).toEqual([...BANDERAS_BOOLEANAS].sort());
    for (const { nombre, valor } of declaradas) {
      expect(valor, nombre).toBe(valorEsperado(nombre));
    }
  });

  it('A3. USAR_FOTOS_NUEVAS (V7) está encendida en la versión candidata y PORCIONES_POR_PREPARACION vale 1 en la configuración real', () => {
    expect(flagsReales.USAR_FOTOS_NUEVAS).toBe(true);
    expect(flagsReales.PORCIONES_POR_PREPARACION).toBe(1);
    expect(leerFlagsTs()).toMatch(/export const PORCIONES_POR_PREPARACION\s*=\s*1\s+as const/);
  });

  it('A4. Con la configuración real, el catálogo y el diccionario activos son los de la activación aprobada', async () => {
    const catalogoAprobado = ACTIVAS_APROBADAS.includes('USAR_CATALOGO_REVISION');
    const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
    const { obtenerAlimentosActivos } = await import('../data/datosNutricion');
    expect(obtenerCatalogoActivo()).toHaveLength(catalogoAprobado ? 71 : 39);
    expect(obtenerAlimentosActivos()).toHaveLength(catalogoAprobado ? 84 : 68);
  });

  it('A5. Las 256 combinaciones de las 8 banderas de V6 respetan las dependencias efectivas y PORCIONES_POR_PREPARACION vale 1', async () => {
    let revisadas = 0;
    for (let mascara = 0; mascara < 1 << ORDEN_ACTIVACION.length; mascara += 1) {
      const activas = ORDEN_ACTIVACION.filter((_, i) => (mascara & (1 << i)) !== 0);
      vi.resetModules();
      vi.doMock('../config/flags', () => flagsConActivas(activas));
      const efectivas = await import('../config/banderasEfectivas');
      const catalogo = activas.includes('USAR_CATALOGO_REVISION');
      const mensaje = activas.join(',') || 'ninguna';
      expect(efectivas.VARIANTES_SIN_TACC_EFECTIVAS, mensaje).toBe(
        catalogo && activas.includes('USAR_VARIANTES_SIN_TACC')
      );
      expect(efectivas.ETIQUETAS_NUEVAS_EFECTIVAS, mensaje).toBe(
        catalogo && activas.includes('MOSTRAR_ETIQUETAS_NUEVAS')
      );
      expect(efectivas.CANTIDADES_EN_LISTA_EFECTIVAS, mensaje).toBe(
        catalogo && activas.includes('MOSTRAR_CANTIDADES_EN_LISTA')
      );
      const flags = await import('../config/flags');
      expect(flags.PORCIONES_POR_PREPARACION, mensaje).toBe(1);
      expect(flags.USAR_FOTOS_NUEVAS, mensaje).toBe(false);
      revisadas += 1;
    }
    expect(revisadas).toBe(256);
  }, 30000);

  it('A6. flagsConActivas rechaza una bandera desconocida (control negativo del helper)', () => {
    expect(() => flagsConActivas(['USAR_FOTOS_NUEVAS'])).toThrow(/desconocida/);
    expect(() => flagsConActivas(['BANDERA_INEXISTENTE'])).toThrow(/desconocida/);
    expect(flagsConActivas([]).USAR_CATALOGO_REVISION).toBe(false);
    expect(flagsConActivas(['USAR_CATALOGO_REVISION']).USAR_CATALOGO_REVISION).toBe(true);
  });
});

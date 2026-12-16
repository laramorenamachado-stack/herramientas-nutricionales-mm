import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../config/flags', () => ({
  MOSTRAR_CANTIDADES_EN_DETALLE: true,
  MOSTRAR_CANTIDADES_EN_LISTA: true,
  MOSTRAR_COPIAR_PENDIENTES: true,
  MOSTRAR_MARCAS_REFERENCIA: true,
  MOSTRAR_NUTRICION_EN_DETALLE: true,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: true,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: true,
  PORCIONES_POR_PREPARACION: 1,
}));

import { FOTOS } from '../data/datosNutricion';
import {
  CODIGOS_FOTOS_V7,
  CODIGOS_FOTOS_VARIANTES_V7,
  FOTOS_VARIANTES_V7,
  FOTOS_V7,
  FOTOS_V7_A_REGENERAR,
  VARIANTES_CON_FOTO_PROPIA_REQUERIDA,
  VERSION_FOTOS_V7,
} from '../data/fotosV7';
import { leerCsvDatosV6 } from './helpers/csv';

// En la plataforma, V7 vive en src/features/lista-compras-v7/test y las fotos en public/ de la raíz del repositorio.
const RAIZ = path.resolve(import.meta.dirname, '../../../..');
const DIR_FOTOS = path.join(RAIZ, 'public/assets/fotos');
const DIR_FOTOS_VARIANTES = path.join(DIR_FOTOS, 'sin_tacc');
const codigosCatalogo = (leerCsvDatosV6('Preparaciones.csv') as Array<Record<string, string>>).map((f) => f.codigo);

// Lee ancho y alto de un WebP (VP8, VP8L o VP8X) sin librerías.
function dimensionesWebP(buf: Buffer): { ancho: number; alto: number } | null {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const tipo = buf.toString('ascii', 12, 16);
  if (tipo === 'VP8X') return { ancho: 1 + buf.readUIntLE(24, 3), alto: 1 + buf.readUIntLE(27, 3) };
  if (tipo === 'VP8L') {
    const b = buf.readUInt32LE(21);
    return { ancho: (b & 0x3fff) + 1, alto: ((b >> 14) & 0x3fff) + 1 };
  }
  if (tipo === 'VP8 ') return { ancho: buf.readUInt16LE(26) & 0x3fff, alto: buf.readUInt16LE(28) & 0x3fff };
  return null;
}

describe('V7: fotografías de las preparaciones', () => {
  it('F1. Las 71 preparaciones se reparten sin repetir entre fotos aprobadas y fotos a regenerar, y no hay códigos inexistentes', () => {
    const aprobadas = [...CODIGOS_FOTOS_V7];
    const regenerar = [...FOTOS_V7_A_REGENERAR];
    expect(new Set(aprobadas).size).toBe(aprobadas.length);
    expect(new Set(regenerar).size).toBe(regenerar.length);
    expect(aprobadas.filter((c) => regenerar.includes(c))).toEqual([]);
    expect([...aprobadas, ...regenerar].sort()).toEqual([...codigosCatalogo].sort());
    expect(codigosCatalogo).toHaveLength(71);
    // Cierre V7: 71 fotos base, incluida D3 corregida.
    expect(aprobadas).toHaveLength(71);
    expect(regenerar.sort()).toEqual([]);
  });

  it('F2. Cada foto aprobada existe como CODIGO.webp y no hay archivos huérfanos en la carpeta', () => {
    const archivos = fs.readdirSync(DIR_FOTOS, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name).sort();
    expect(archivos).toEqual([...CODIGOS_FOTOS_V7].map((c) => `${c}.webp`).sort());
    // Las fotos de variantes viven en la subcarpeta sin_tacc y tampoco hay huérfanas
    const subcarpetas = fs.readdirSync(DIR_FOTOS, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
    expect(subcarpetas).toEqual(['sin_tacc']);
    expect(fs.readdirSync(DIR_FOTOS_VARIANTES).sort()).toEqual([...CODIGOS_FOTOS_VARIANTES_V7].map((c) => `${c}.webp`).sort());
  });

  it('F3. Todas son WebP de 800 x 600 px (4:3) y pesan como máximo 120 KB', () => {
    for (const codigo of CODIGOS_FOTOS_V7) {
      const buf = fs.readFileSync(path.join(DIR_FOTOS, `${codigo}.webp`));
      expect(dimensionesWebP(buf), codigo).toEqual({ ancho: 800, alto: 600 });
      expect(buf.length / 1024, codigo).toBeLessThanOrEqual(120);
    }
  });

  it('F4. Ninguna foto está repetida byte a byte', () => {
    const vistos = new Map<string, string>();
    for (const codigo of CODIGOS_FOTOS_V7) {
      const contenido = fs.readFileSync(path.join(DIR_FOTOS, `${codigo}.webp`)).toString('base64');
      expect(vistos.get(contenido), `${codigo} repite ${vistos.get(contenido)}`).toBeUndefined();
      vistos.set(contenido, codigo);
    }
  });

  it('F5. Con USAR_FOTOS_NUEVAS en true, FOTOS usa las rutas de V7 con número de versión y sin las fotos a regenerar', () => {
    expect(FOTOS).toBe(FOTOS_V7);
    expect(Object.keys(FOTOS).sort()).toEqual([...CODIGOS_FOTOS_V7].sort());
    for (const [codigo, ruta] of Object.entries(FOTOS)) {
      expect(ruta).toBe(`/assets/fotos/${codigo}.webp?v=${VERSION_FOTOS_V7}`);
      expect(fs.existsSync(path.join(RAIZ, 'public', ruta.split('?')[0].replace(/^\//, ''))), codigo).toBe(true);
    }
    for (const codigo of FOTOS_V7_A_REGENERAR) expect(FOTOS[codigo]).toBeUndefined();
  });

  it('F5b. Las fotos de variantes Sin TACC son WebP de 800 x 600 px, hasta 120 KB, y no repiten ni la foto base ni otra variante', () => {
    expect(CODIGOS_FOTOS_VARIANTES_V7).toHaveLength(10);
    const vistos = new Map<string, string>();
    for (const codigo of CODIGOS_FOTOS_VARIANTES_V7) {
      const buf = fs.readFileSync(path.join(DIR_FOTOS_VARIANTES, `${codigo}.webp`));
      expect(dimensionesWebP(buf), codigo).toEqual({ ancho: 800, alto: 600 });
      expect(buf.length / 1024, codigo).toBeLessThanOrEqual(120);
      const contenido = buf.toString('base64');
      expect(vistos.get(contenido), `${codigo} repite ${vistos.get(contenido)}`).toBeUndefined();
      vistos.set(contenido, `variante ${codigo}`);
      expect(FOTOS_VARIANTES_V7[codigo]).toBe(`/assets/fotos/sin_tacc/${codigo}.webp?v=${VERSION_FOTOS_V7}`);
      const base = fs.readFileSync(path.join(DIR_FOTOS, `${codigo}.webp`)).toString('base64');
      expect(contenido === base, `${codigo} variante igual a la base`).toBe(false);
    }
  });

  it('F5c. Las 10 variantes que requieren foto propia tienen foto', () => {
    expect([...CODIGOS_FOTOS_VARIANTES_V7].sort()).toEqual(['A9', 'D13', 'D15', 'D16', 'D3', 'D4', 'M1', 'M14', 'M16', 'M2']);
    for (const c of CODIGOS_FOTOS_VARIANTES_V7) expect(VARIANTES_CON_FOTO_PROPIA_REQUERIDA, c).toContain(c);
    const sinFotoPropia = VARIANTES_CON_FOTO_PROPIA_REQUERIDA.filter((c) => !CODIGOS_FOTOS_VARIANTES_V7.includes(c));
    expect(sinFotoPropia).toEqual([]);
    expect(FOTOS_VARIANTES_V7['D3']).toBe(`/assets/fotos/sin_tacc/D3.webp?v=${VERSION_FOTOS_V7}`);
    expect(FOTOS['D3']).toBe(`/assets/fotos/D3.webp?v=${VERSION_FOTOS_V7}`);
  });

  it('F5d. La foto de C7 aprobada (con huevo) está en la carpeta y la ruta lleva el número de versión vigente', () => {
    expect(FOTOS['C7']).toBe(`/assets/fotos/C7.webp?v=${VERSION_FOTOS_V7}`);
    expect(fs.existsSync(path.join(DIR_FOTOS, 'C7.webp'))).toBe(true);
  });

  it('F6. Las 10 variantes que necesitan foto propia existen en Variantes.csv y todas las demás reutilizan la foto base', () => {
    const variantes = (leerCsvDatosV6('Variantes.csv') as Array<Record<string, string>>).map((v) => v.codigoBase);
    expect(variantes).toHaveLength(15);
    for (const codigo of VARIANTES_CON_FOTO_PROPIA_REQUERIDA) expect(variantes, codigo).toContain(codigo);
    expect([...VARIANTES_CON_FOTO_PROPIA_REQUERIDA].sort()).toEqual(['A9', 'D13', 'D15', 'D16', 'D3', 'D4', 'M1', 'M14', 'M16', 'M2']);
    const reutilizan = variantes.filter((c) => !VARIANTES_CON_FOTO_PROPIA_REQUERIDA.includes(c)).sort();
    expect(reutilizan).toEqual(['A10', 'A3', 'C3', 'D1', 'D2']);
  });

  it('F7. Las fotos anteriores de V6 siguen en public/assets/aistudio para poder volver atrás apagando la bandera', () => {
    // En la plataforma la carpeta comparte lugar con otros recursos. Se cuentan solo las fotos de V6.
    const anteriores = fs
      .readdirSync(path.join(RAIZ, 'public/assets/aistudio'))
      .filter((nombre) => /^foto-[A-Z]+\d+_[0-9a-f]+\.webp$/.test(nombre));
    expect(anteriores).toHaveLength(12);
  });
});

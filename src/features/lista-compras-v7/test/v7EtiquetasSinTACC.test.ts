import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../config/flags', () => ({
  MOSTRAR_CANTIDADES_EN_DETALLE: true,
  MOSTRAR_CANTIDADES_EN_LISTA: true,
  MOSTRAR_COPIAR_PENDIENTES: false,
  MOSTRAR_MARCAS_REFERENCIA: true,
  MOSTRAR_NUTRICION_EN_DETALLE: true,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: true,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1,
}));

import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { obtenerEtiquetasMarcas, registrarProductosPersonales } from '../data/datosNutricion';
import { evaluarPreparacion } from '../lib/etiquetas';
import {
  agregarProducto,
  borradorVacio,
  validarBorradorProducto,
  type BorradorProducto,
  type ProductoPersonal,
} from '../lib/misProductos';
import type { ContextoPersonalizacion, SustitucionPersonalizada } from '../lib/personalizacion';
import type { Enfoque } from '../types';

const catalogo = obtenerCatalogoActivo();
const prep = (codigo: string) => catalogo.find((p) => p.codigo === codigo)!;
const ST: Enfoque[] = ['Sin TACC'];
const sinTaccDe = (etiquetas: string[]) => etiquetas.filter((e) => /Sin TACC/.test(e));

function producto(cambios: Partial<BorradorProducto>): ProductoPersonal[] {
  const r = validarBorradorProducto(
    { ...borradorVacio(), nombre: 'Untable casero', categoria: 'Lácteos', energia: '200', proteinas: '10', hidratos: '5', grasas: '16', origenAnimal: 'ninguno', ...cambios },
    { nombresCatalogo: [], productosExistentes: [] }
  );
  expect(r.producto).toBeDefined();
  return agregarProducto([], r.producto!, new Date('2026-12-15T12:00:00Z'));
}
function conProducto(codigo: string, original: string, p: ProductoPersonal[]): ContextoPersonalizacion {
  registrarProductosPersonales(p);
  const s: SustitucionPersonalizada = { codigo, original, destino: { tipo: 'mio', id: p[0].id }, cantidad: 50, unidad: 'g' };
  return { sustituciones: [s], productos: p };
}

describe('V7 UX-10: etiquetas Sin TACC para la persona', () => {
  afterEach(() => registrarProductosPersonales([]));

  it('T1. Ejemplos pedidos: fideos de arroz con tofu, tacos con tortilla Sin TACC, pizza con premezcla y tostadas con pan Sin TACC son «Sin TACC»', () => {
    // Fideos de arroz con tofu y verduras.
    for (const codigo of ['A2', 'A6']) {
      for (const enf of [[], ST] as Enfoque[][]) {
        expect(sinTaccDe(obtenerEtiquetasMarcas(prep(codigo), enf)), `${codigo} ${enf.join()}`).toEqual(['Sin TACC']);
      }
    }
    // Pizza con masa Sin TACC y tostadas con pan Sin TACC.
    for (const codigo of ['C7', 'D7', 'M15']) {
      expect(sinTaccDe(obtenerEtiquetasMarcas(prep(codigo), [])), codigo).toEqual(['Sin TACC']);
    }
    // Tacos con tortillas Sin TACC: es la variante de A3, elegida con el enfoque.
    const tacos = evaluarPreparacion(prep('A3'), ST);
    expect(tacos.usaVariante).toBe(true);
    expect(tacos.alimentosEfectivos).toContain('Tortilla sin TACC');
    expect(sinTaccDe(obtenerEtiquetasMarcas(prep('A3'), ST))).toEqual(['Sin TACC']);
  });

  it('T2. Tacos con tortillas integrales y variante aprobada: «Adaptable a Sin TACC» sin elegir el enfoque. Con la variante elegida pasan a «Sin TACC»', () => {
    for (const codigo of ['A3', 'D1', 'D3', 'D13', 'D15', 'M14']) {
      expect(sinTaccDe(obtenerEtiquetasMarcas(prep(codigo), [])), `${codigo} base`).toEqual(['Adaptable a Sin TACC']);
      expect(sinTaccDe(obtenerEtiquetasMarcas(prep(codigo), ST)), `${codigo} variante`).toEqual(['Sin TACC']);
    }
  });

  it('T3. Preparaciones con gluten y sin variante aprobada no llevan ninguna etiqueta Sin TACC', () => {
    for (const codigo of ['A8', 'C12', 'M9']) {
      for (const enf of [[], ST] as Enfoque[][]) {
        expect(sinTaccDe(obtenerEtiquetasMarcas(prep(codigo), enf)), `${codigo} ${enf.join()}`).toEqual([]);
      }
    }
  });

  it('T4. En las 71 preparaciones solo existen tres resultados y nunca dos etiquetas Sin TACC juntas', () => {
    let sin = 0;
    let adaptable = 0;
    let ninguna = 0;
    for (const p of catalogo) {
      for (const enf of [[], ST, ['Proteico', 'Vegetariano']] as Enfoque[][]) {
        const e = sinTaccDe(obtenerEtiquetasMarcas(p, enf));
        expect(e.length, `${p.codigo} ${enf.join()}`).toBeLessThanOrEqual(1);
        if (e[0] === 'Sin TACC') sin += 1;
        else if (e[0] === 'Adaptable a Sin TACC') adaptable += 1;
        else ninguna += 1;
        for (const etiqueta of e) expect(['Sin TACC', 'Adaptable a Sin TACC']).toContain(etiqueta);
      }
    }
    expect(sin).toBeGreaterThan(0);
    expect(adaptable).toBeGreaterThan(0);
    expect(ninguna).toBeGreaterThan(0);
  });

  it('T5. La clasificación interna no cambia: una preparación condicional sigue siendo condicional aunque su etiqueta sea Sin TACC', () => {
    const d3 = evaluarPreparacion(prep('D3'), ST);
    expect(d3.aptitudSinTACC).toBe('condicional');
    expect(sinTaccDe(obtenerEtiquetasMarcas(prep('D3'), ST))).toEqual(['Sin TACC']);
    // Las que contienen gluten siguen siendo no aptas por dentro, aun con la etiqueta «Adaptable».
    expect(evaluarPreparacion(prep('D3'), []).aptitudSinTACC).toBe('no_apto');
    // Los valores posibles internos siguen existiendo.
    const valores = new Set<string>();
    for (const p of catalogo) for (const enf of [[], ST] as Enfoque[][]) valores.add(evaluarPreparacion(p, enf).aptitudSinTACC);
    expect(valores.has('apto')).toBe(true);
    expect(valores.has('condicional')).toBe(true);
    expect(valores.has('no_apto')).toBe(true);
  });

  it('T6. La etiqueta responde a los ingredientes efectivos después de personalizar', () => {
    // Pan integral por Pan sin TACC en D3 sin enfoque: ya no contiene gluten, pasa de Adaptable a Sin TACC.
    const ctxPan: ContextoPersonalizacion = {
      productos: [],
      sustituciones: [{ codigo: 'D3', original: 'Pan integral', destino: { tipo: 'catalogo', alimento: 'Pan sin TACC' } }],
    };
    expect(sinTaccDe(obtenerEtiquetasMarcas(prep('D3'), [], ctxPan))).toEqual(['Sin TACC']);
    // Un producto propio con gluten en la variante: sin etiqueta. Sin variante elegida, tampoco es adaptable.
    const trigo = producto({ nombre: 'Untable con trigo', gluten: { estado: 'contiene_gluten', selloOficial: false, listadoOficial: false } });
    const ctxTrigo = conProducto('D3', 'Ricota', trigo);
    expect(sinTaccDe(obtenerEtiquetasMarcas(prep('D3'), ST, ctxTrigo))).toEqual([]);
    expect(sinTaccDe(obtenerEtiquetasMarcas(prep('D3'), [], ctxTrigo))).toEqual([]);
    // Un producto propio sin gluten declarado y verificado: Sin TACC, sin texto adicional.
    const ok = producto({ nombre: 'Untable certificado', gluten: { estado: 'sin_gluten_declarado', selloOficial: true, listadoOficial: true } });
    expect(sinTaccDe(obtenerEtiquetasMarcas(prep('D3'), ST, conProducto('D3', 'Ricota', ok)))).toEqual(['Sin TACC']);
    expect(obtenerEtiquetasMarcas(prep('D3'), ST, conProducto('D3', 'Ricota', ok)).some((e) => /declaración/.test(e))).toBe(false);
    // Producto con «No lo sé» sobre el gluten: la compatibilidad no se puede establecer y no lleva etiqueta.
    const noSe = producto({ nombre: 'Untable dudoso', gluten: { estado: 'no_se', selloOficial: false, listadoOficial: false } });
    expect(sinTaccDe(obtenerEtiquetasMarcas(prep('D3'), ST, conProducto('D3', 'Ricota', noSe)))).toEqual([]);
    // La clasificación interna del producto dudoso sigue siendo condicional.
    expect(evaluarPreparacion(prep('D3'), ST, conProducto('D3', 'Ricota', noSe)).aptitudSinTACC).toBe('condicional');
  });

  it('T7. Granola por quinoa pop en D2 respeta la compatibilidad Sin TACC y no cambia la clasificación de la variante', () => {
    const base: ContextoPersonalizacion = {
      productos: [],
      sustituciones: [{ codigo: 'D2', original: 'Granola', destino: { tipo: 'catalogo', alimento: 'Quinoa pop' } }],
    };
    expect(sinTaccDe(obtenerEtiquetasMarcas(prep('D2'), [], base))).toEqual(['Sin TACC']);
    const variante: ContextoPersonalizacion = {
      productos: [],
      sustituciones: [{ codigo: 'D2', original: 'Granola sin TACC', destino: { tipo: 'catalogo', alimento: 'Quinoa pop' } }],
    };
    expect(sinTaccDe(obtenerEtiquetasMarcas(prep('D2'), ST, variante))).toEqual(['Sin TACC']);
    expect(evaluarPreparacion(prep('D2'), ST, variante).aptitudSinTACC).not.toBe('no_apto');
  });
});

describe('V7 UX-10: banderas de funcionalidad', () => {
  afterEach(() => {
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('T8. Con MOSTRAR_ETIQUETAS_NUEVAS apagada se conserva el comportamiento heredado y no aparece «Adaptable a Sin TACC» sin el enfoque', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      MOSTRAR_CANTIDADES_EN_DETALLE: false,
      MOSTRAR_CANTIDADES_EN_LISTA: false,
      MOSTRAR_COPIAR_PENDIENTES: false,
      MOSTRAR_MARCAS_REFERENCIA: false,
      MOSTRAR_NUTRICION_EN_DETALLE: false,
      USAR_CATALOGO_REVISION: true,
      MOSTRAR_ETIQUETAS_NUEVAS: false,
      USAR_VARIANTES_SIN_TACC: true,
      USAR_FOTOS_NUEVAS: false,
      PORCIONES_POR_PREPARACION: 1,
    }));
    const { obtenerCatalogoActivo: cat } = await import('../data/catalogoRevision');
    const { obtenerEtiquetasMarcas: etiquetas } = await import('../data/datosNutricion');
    const d3 = cat().find((p) => p.codigo === 'D3')!;
    expect(etiquetas(d3, []).some((e) => /Sin TACC/.test(e))).toBe(false);
    for (const e of etiquetas(d3, ST)) expect(['Proteico', 'Sin TACC', 'Adaptable a Sin TACC', 'Vegetariano']).toContain(e);
  });
});

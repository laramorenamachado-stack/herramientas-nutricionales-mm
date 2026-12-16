import { afterEach, describe, expect, it, vi } from 'vitest';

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
import { obtenerEtiquetasMarcas } from '../data/datosNutricion';
import { ESTADO_GLUTEN } from '../data/v6/alimentosV6';
import {
  clasificarProteico,
  clasificarSinTACC,
  estadoGlutenIngrediente,
  evaluarPreparacion,
} from '../lib/etiquetas';
import type { MarcaReferencia } from '../types';

describe('V6 etiquetas calculadas: Proteico y Sin TACC tres estados', () => {
  afterEach(() => {
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('N6. Proteico: >=25 con faltantes da si, <25 con proteína faltante da indeterminado, <25 con proteína completa da no, umbral exacto 25 da si', () => {
    expect(
      clasificarProteico({
        valores: {
          energia_kcal: 300,
          proteinas_g: 25.4,
          hidratos_g: 10,
          grasas_g: 5,
        },
        incompletos: ['Tomate', 'Agua'],
        excluidos: ['Agua'],
        incompletosProteina: ['Agua'],
        hayDatos: true,
      })
    ).toBe('si');

    expect(
      clasificarProteico({
        valores: {
          energia_kcal: 200,
          proteinas_g: 24.99,
          hidratos_g: 10,
          grasas_g: 5,
        },
        incompletos: ['Leche'],
        excluidos: ['Leche'],
        incompletosProteina: ['Leche'],
        hayDatos: true,
      })
    ).toBe('indeterminado');

    expect(
      clasificarProteico({
        valores: {
          energia_kcal: 200,
          proteinas_g: 24.99,
          hidratos_g: 10,
          grasas_g: 5,
        },
        incompletos: ['Tomate'],
        excluidos: [],
        incompletosProteina: [],
        hayDatos: true,
      })
    ).toBe('no');

    expect(
      clasificarProteico({
        valores: {
          energia_kcal: 200,
          proteinas_g: 25,
          hidratos_g: 10,
          grasas_g: 5,
        },
        incompletos: [],
        excluidos: [],
        incompletosProteina: [],
        hayDatos: true,
      })
    ).toBe('si');

    expect(
      clasificarProteico({
        valores: {
          energia_kcal: null,
          proteinas_g: null,
          hidratos_g: null,
          grasas_g: null,
        },
        incompletos: ['Agua'],
        excluidos: ['Agua'],
        incompletosProteina: ['Agua'],
        hayDatos: false,
      })
    ).toBe('indeterminado');
  });

  it('N7. Sin TACC: A5, A7, C1, C5 apto; A8, C12 y M9 (con avena desde V7) no_apto; D1 condicional con variantes y no_apto sin variantes; desconocido condicional; marca validada natural; etiquetas', async () => {
    const catalogo = obtenerCatalogoActivo();
    const porCodigo = new Map(catalogo.map((p) => [p.codigo, p]));

    for (const codigo of ['A5', 'A7', 'C1', 'C5']) {
      const prep = porCodigo.get(codigo)!;
      expect(evaluarPreparacion(prep, []).aptitudSinTACC, codigo).toBe('apto');
      expect(obtenerEtiquetasMarcas(prep, [])).toContain('Sin TACC');
    }

    for (const codigo of ['A8', 'C12', 'M9']) {
      const prep = porCodigo.get(codigo)!;
      expect(evaluarPreparacion(prep, []).aptitudSinTACC, codigo).toBe('no_apto');
      expect(evaluarPreparacion(prep, ['Sin TACC']).aptitudSinTACC, codigo).toBe(
        'no_apto'
      );
      expect(obtenerEtiquetasMarcas(prep, [])).not.toContain('Sin TACC');
      expect(obtenerEtiquetasMarcas(prep, ['Sin TACC'])).not.toContain(
        'Adaptable a Sin TACC'
      );
      // UX-10. Sin variante Sin TACC aprobada no hay etiqueta Adaptable.
      expect(obtenerEtiquetasMarcas(prep, [])).not.toContain('Adaptable a Sin TACC');
    }

    const d1 = porCodigo.get('D1')!;
    expect(evaluarPreparacion(d1, ['Sin TACC']).aptitudSinTACC).toBe(
      'condicional'
    );
    // UX-10. Con la variante Sin TACC elegida la etiqueta es Sin TACC (la clasificación interna sigue condicional).
    // Sin elegirla, D1 contiene gluten y tiene variante aprobada: Adaptable a Sin TACC.
    const etiquetasD1SinTacc = obtenerEtiquetasMarcas(d1, ['Sin TACC']);
    expect(etiquetasD1SinTacc).toContain('Sin TACC');
    expect(etiquetasD1SinTacc).not.toContain('Adaptable a Sin TACC');
    expect(etiquetasD1SinTacc.length).toBeLessThanOrEqual(3);
    const etiquetasD1Base = obtenerEtiquetasMarcas(d1, []);
    expect(etiquetasD1Base).toContain('Adaptable a Sin TACC');
    expect(etiquetasD1Base).not.toContain('Sin TACC');

    // Ingrediente desconocido siempre da requiere_verificacion -> condicional
    expect(estadoGlutenIngrediente('Producto desconocido')).toBe(
      'requiere_verificacion'
    );
    expect(clasificarSinTACC(['Espinaca', 'Producto desconocido'])).toBe(
      'condicional'
    );

    // Dato de prueba con validacionDocumentalSinTACC en true cuenta como natural
    const marcaValidada: MarcaReferencia[] = [
      {
        alimento: 'Pan sin TACC',
        marca: 'Marca Test',
        tipo: 'sin_tacc',
        validada: true,
        aprobadaReferencia: true,
        validacionDocumentalSinTACC: true,
      },
    ];
    expect(
      estadoGlutenIngrediente('Pan sin TACC', ESTADO_GLUTEN, marcaValidada)
    ).toBe('natural');
    expect(
      clasificarSinTACC(['Huevo', 'Pan sin TACC'], ESTADO_GLUTEN, marcaValidada)
    ).toBe('apto');

    // Con USAR_VARIANTES_SIN_TACC en false, D1 con enfoque Sin TACC da no_apto
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      MOSTRAR_CANTIDADES_EN_DETALLE: false,
      MOSTRAR_CANTIDADES_EN_LISTA: false,
      MOSTRAR_COPIAR_PENDIENTES: false,
      MOSTRAR_MARCAS_REFERENCIA: false,
      MOSTRAR_NUTRICION_EN_DETALLE: false,
      USAR_CATALOGO_REVISION: true,
      MOSTRAR_ETIQUETAS_NUEVAS: true,
      USAR_VARIANTES_SIN_TACC: false,
      USAR_FOTOS_NUEVAS: false,
      PORCIONES_POR_PREPARACION: 1,
    }));

    const { evaluarPreparacion: evaluarSinVar } = await import(
      '../lib/etiquetas'
    );
    const { obtenerCatalogoActivo: obtenerCatalogoSinVar } = await import(
      '../data/catalogoRevision'
    );
    const d1SinVar = obtenerCatalogoSinVar().find((p) => p.codigo === 'D1')!;
    expect(evaluarSinVar(d1SinVar, ['Sin TACC']).aptitudSinTACC).toBe(
      'no_apto'
    );
  });
});

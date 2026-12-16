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
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1,
}));

import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { registrarProductosPersonales, resolverAlimentosPreparacion, obtenerEtiquetasMarcas } from '../data/datosNutricion';
import { INGREDIENTES_POR_CODIGO } from '../data/v6/catalogoV6';
import { COMPOSICIONES, DENSIDADES, PESO_UNIDAD } from '../data/v6/composicionV6';
import { evaluarPreparacion } from '../lib/etiquetas';
import {
  agregarProducto,
  borradorVacio,
  validarBorradorProducto,
  type BorradorProducto,
  type ProductoPersonal,
} from '../lib/misProductos';
import { calcularNutricionAproximada, datosGraficoCircular } from '../lib/nutricion';
import {
  CONTEXTO_VACIO,
  aplicarSustituciones,
  esSustitucionesValido,
  guardarSustitucion,
  quitarSustitucion,
  quitarSustitucionesDeProducto,
  referenciaCatalogoParaEstado,
  restablecerPreparacion,
  unidadesPermitidas,
  type ContextoPersonalizacion,
  type SustitucionPersonalizada,
} from '../lib/personalizacion';
import {
  compararCompatibilidad,
  sugerirAlternativas,
  vistaPreviaSustitucion,
} from '../lib/alternativasSustitucion';
import type { Enfoque } from '../types';

const catalogo = obtenerCatalogoActivo();
const prep = (codigo: string) => catalogo.find((p) => p.codigo === codigo)!;

function producto(cambios: Partial<BorradorProducto>, existentes: ProductoPersonal[] = []): ProductoPersonal[] {
  const r = validarBorradorProducto(
    { ...borradorVacio(), nombre: 'Mi producto', energia: '200', proteinas: '10', hidratos: '5', grasas: '16', origenAnimal: 'ninguno', ...cambios },
    { nombresCatalogo: [], productosExistentes: existentes }
  );
  expect(r.producto).toBeDefined();
  return agregarProducto(existentes, r.producto!, new Date('2026-12-15T12:00:00Z'));
}

function contexto(sustituciones: SustitucionPersonalizada[], productos: ProductoPersonal[] = []): ContextoPersonalizacion {
  registrarProductosPersonales(productos);
  return { sustituciones, productos };
}

const cat = (codigo: string, original: string, alimento: string, extra: Partial<SustitucionPersonalizada> = {}): SustitucionPersonalizada => ({
  codigo,
  original,
  destino: { tipo: 'catalogo', alimento },
  ...extra,
});
const mio = (codigo: string, original: string, id: string, extra: Partial<SustitucionPersonalizada> = {}): SustitucionPersonalizada => ({
  codigo,
  original,
  destino: { tipo: 'mio', id },
  ...extra,
});

const TODOS_LOS_ENFOQUES: Enfoque[][] = [
  [],
  ['Vegetariano'],
  ['Sin TACC'],
  ['Proteico'],
  ['Vegetariano', 'Sin TACC'],
  ['Vegetariano', 'Proteico'],
  ['Sin TACC', 'Proteico'],
  ['Vegetariano', 'Sin TACC', 'Proteico'],
];

describe('V6.1 personalización: sin personalizar no cambia nada', () => {
  it('S1. Sin contexto, con contexto vacío o con sustituciones de otra preparación, la evaluación de las 71 preparaciones es idéntica en los 8 enfoques', () => {
    const otra = contexto([cat('ZZ99', 'Pollo', 'Tofu')]);
    for (const p of catalogo) {
      for (const enf of TODOS_LOS_ENFOQUES) {
        const base = evaluarPreparacion(p, enf);
        for (const ctx of [CONTEXTO_VACIO, otra]) {
          const e = evaluarPreparacion(p, enf, ctx);
          expect(e.vegetariano).toBe(base.vegetariano);
          expect(e.proteico).toBe(base.proteico);
          expect(e.aptitudSinTACC).toBe(base.aptitudSinTACC);
          expect(e.nutricion).toEqual(base.nutricion);
          expect(e.ingredientesEfectivos).toEqual(base.ingredientesEfectivos);
          expect(e.alimentosEfectivos).toEqual(base.alimentosEfectivos);
          expect(e.personalizada).toBe(false);
        }
      }
    }
  });

  it('S2. La personalización no modifica el catálogo maestro: ingredientes, composiciones y variantes quedan iguales', () => {
    const antesIng = JSON.stringify(INGREDIENTES_POR_CODIGO);
    const antesComp = JSON.stringify(COMPOSICIONES);
    const productos = producto({ nombre: 'Queso untable casero' });
    const ctx = contexto([mio('M1', 'Queso Port Salut', productos[0].id), cat('M1', 'Pollo', 'Garbanzos')], productos);
    for (const enf of TODOS_LOS_ENFOQUES) evaluarPreparacion(prep('M1'), enf, ctx);
    expect(JSON.stringify(INGREDIENTES_POR_CODIGO)).toBe(antesIng);
    expect(JSON.stringify(COMPOSICIONES)).toBe(antesComp);
  });
});

describe('V6.1 personalización: reemplazo de un ingrediente', () => {
  it('S3. Reemplaza el original sin duplicarlo, en el mismo lugar y con el gramaje aprobado', () => {
    const productos = producto({ nombre: 'Queso untable casero' });
    const ctx = contexto([mio('M1', 'Queso Port Salut', productos[0].id)], productos);
    const e = evaluarPreparacion(prep('M1'), [], ctx);
    expect(e.alimentosEfectivos).toEqual(['Pan integral', 'Pollo', 'Queso untable casero', 'Palta', 'Tomate']);
    expect(e.ingredientesEfectivos.map((i) => i.alimento)).toEqual(['Pan integral', 'Pollo', 'Queso untable casero', 'Palta', 'Tomate']);
    const fila = e.ingredientesEfectivos[2];
    expect(fila.cantidad).toBe(40);
    expect(fila.unidad).toBe('g');
    expect(fila.cantidadAprobada).toBe(true);
    expect(fila.medidaCasera).toBeUndefined();
    expect(e.personalizada).toBe(true);
    expect(e.sustitucionesAplicadas[0].cantidadExplicita).toBe(false);
  });

  it('S4. La nutrición del producto propio suma exactamente: 40 g de un producto de 200 kcal, 10 g P, 5 g C y 16 g G por 100 g', () => {
    const productos = producto({ nombre: 'Queso untable casero' });
    const ctx = contexto([mio('M1', 'Queso Port Salut', productos[0].id)], productos);
    const sinQueso = calcularNutricionAproximada(
      INGREDIENTES_POR_CODIGO.M1.filter((i) => i.alimento !== 'Queso Port Salut'),
      COMPOSICIONES,
      PESO_UNIDAD,
      DENSIDADES
    );
    const e = evaluarPreparacion(prep('M1'), [], ctx);
    expect(e.nutricion.valores.energia_kcal).toBeCloseTo((sinQueso.valores.energia_kcal as number) + 80, 1);
    expect(e.nutricion.valores.proteinas_g).toBeCloseTo((sinQueso.valores.proteinas_g as number) + 4, 1);
    // V6.1.2. Los hidratos escritos en un producto propio no tienen definición verificada (totales o disponibles): no entran al total.
    expect(e.nutricion.completos?.hidratos_g).toBe(false);
    expect(e.nutricion.valores.hidratos_g).toBeCloseTo(sinQueso.valores.hidratos_g as number, 1);
    expect(e.nutricion.valores.grasas_g).toBeCloseTo((sinQueso.valores.grasas_g as number) + 6.4, 1);
    // V6.1.6: el Port Salut original ya tiene composición comercial cargada, así que no figura como incompleto ni con producto propio ni sin él.
    expect(evaluarPreparacion(prep('M1'), []).nutricion.incompletos).not.toContain('Queso Port Salut');
    expect(e.nutricion.incompletos).not.toContain('Queso Port Salut');
  });

  it('S5. Un producto sin datos nutricionales no suma cero: queda como dato faltante', () => {
    const productos = producto({ nombre: 'Queso sin rotulo', energia: '', proteinas: '', hidratos: '', grasas: '' });
    const ctx = contexto([mio('M1', 'Queso Port Salut', productos[0].id)], productos);
    const e = evaluarPreparacion(prep('M1'), [], ctx);
    expect(e.nutricion.incompletos).toContain('Queso sin rotulo');
    expect(e.nutricion.excluidos).toContain('Queso sin rotulo');
    expect(datosGraficoCircular(e.nutricion)).toBeNull();
  });

  it('S6. Un producto con solo algunos valores aporta lo que tiene y marca lo que falta', () => {
    const productos = producto({ nombre: 'Queso parcial', energia: '', proteinas: '10', hidratos: '', grasas: '' });
    const ctx = contexto([mio('M1', 'Queso Port Salut', productos[0].id)], productos);
    const e = evaluarPreparacion(prep('M1'), [], ctx);
    expect(e.nutricion.faltantes?.['Queso parcial']).toEqual(['energia_kcal', 'hidratos_g', 'grasas_g', 'fibra_g']);
    expect(e.nutricion.completos?.hidratos_g).toBe(false);
    expect(e.nutricion.completos?.energia_kcal).toBe(false);
  });

  it('S7. Con un alimento del catálogo en el mismo estado usa su composición: 80 g de garbanzos cocidos reemplazan a 80 g de pollo cocido', () => {
    const ctx = contexto([cat('M1', 'Pollo', 'Garbanzos')]);
    const e = evaluarPreparacion(prep('M1'), [], ctx);
    const fila = e.ingredientesEfectivos.find((i) => i.alimento === 'Garbanzos')!;
    expect(fila.cantidad).toBe(80);
    expect(fila.estado).toBe('cocido');
    expect(fila.referenciaComposicion).toBe('garbanzos cocidos');
    const sinPollo = calcularNutricionAproximada(
      INGREDIENTES_POR_CODIGO.M1.filter((i) => i.alimento !== 'Pollo'),
      COMPOSICIONES,
      PESO_UNIDAD,
      DENSIDADES
    );
    expect(e.nutricion.valores.proteinas_g).toBeCloseTo((sinPollo.valores.proteinas_g as number) + 80 * 0.089, 1); // V6.1.3: garbanzos hervidos de SARA 2 (8,9 g de proteínas por 100 g)
    expect(e.nutricion.valores.energia_kcal).toBeCloseTo((sinPollo.valores.energia_kcal as number) + 80 * 1.38, 1); // V6.1.3: 138 kcal por 100 g (SARA 2)
  });

  it('S8. Si el catálogo no tiene la composición en el estado del original, la línea queda sin dato y no se toma la de otro estado', () => {
    // Quinoa tiene composición cocida y seca. Un original en no_aplica no coincide con ninguna.
    expect(referenciaCatalogoParaEstado('Quinoa', 'no_aplica').referencia).toBeUndefined();
    expect(referenciaCatalogoParaEstado('Quinoa', 'cocido').referencia).toBe('quinoa cocida');
    expect(referenciaCatalogoParaEstado('Quinoa', 'seco').referencia).toBe('quinoa seca');
    // Un alimento que no distingue estados sirve para cualquier estado del original.
    const tofu = referenciaCatalogoParaEstado('Tofu', 'cocido');
    expect(tofu.referencia).toBe('tofu firme');
    expect(tofu.estado).toBe('no_aplica');
    const ctx = contexto([cat('M1', 'Pan integral', 'Quinoa')]);
    const e = evaluarPreparacion(prep('M1'), [], ctx);
    expect(e.sustitucionesAplicadas[0].sinComposicion).toBe(true);
    expect(e.nutricion.incompletos).toContain('Quinoa');
  });

  it('S9. Una cantidad explícita reemplaza a la aprobada, vale como aprobada y recalcula', () => {
    const productos = producto({ nombre: 'Queso untable casero' });
    const ctx = contexto([mio('M1', 'Queso Port Salut', productos[0].id, { cantidad: 25, unidad: 'g' })], productos);
    const e = evaluarPreparacion(prep('M1'), [], ctx);
    const fila = e.ingredientesEfectivos.find((i) => i.alimento === 'Queso untable casero')!;
    expect(fila.cantidad).toBe(25);
    expect(fila.cantidadAprobada).toBe(true);
    expect(e.sustitucionesAplicadas[0].cantidadExplicita).toBe(true);
    const sinQueso = calcularNutricionAproximada(
      INGREDIENTES_POR_CODIGO.M1.filter((i) => i.alimento !== 'Queso Port Salut'),
      COMPOSICIONES,
      PESO_UNIDAD,
      DENSIDADES
    );
    expect(e.nutricion.valores.energia_kcal).toBeCloseTo((sinQueso.valores.energia_kcal as number) + 50, 1);
  });
});

describe('V6.1 personalización: unidades y densidad', () => {
  it('S10. No convierte g a ml sin densidad documentada: un producto por 100 ml sobre un original en g queda con cantidad por definir', () => {
    const productos = producto({ nombre: 'Bebida casera', base: 'por100ml', energia: '50', proteinas: '2', hidratos: '5', grasas: '2' });
    const ctx = contexto([mio('M1', 'Queso Port Salut', productos[0].id)], productos);
    expect(unidadesPermitidas({ tipo: 'mio', id: productos[0].id }, productos)).toEqual(['ml']);
    const e = evaluarPreparacion(prep('M1'), [], ctx);
    expect(e.sustitucionesAplicadas[0].cantidadPorDefinir).toBe(true);
    const fila = e.ingredientesEfectivos.find((i) => i.alimento === 'Bebida casera')!;
    expect(fila.cantidadAprobada).toBe(false);
    expect(e.nutricion.excluidos).toContain('Bebida casera');
  });

  it('S11. Con una cantidad explícita en la unidad del producto sí calcula: 200 ml de un producto de 44 kcal por 100 ml suman 88 kcal', () => {
    const productos = producto({ nombre: 'Bebida casera', base: 'por100ml', energia: '44', proteinas: '1', hidratos: '', grasas: '0,8' });
    const ctx = contexto([mio('D12', 'Leche', productos[0].id, { cantidad: 200, unidad: 'ml' })], productos);
    const e = evaluarPreparacion(prep('D12'), [], ctx);
    const fila = e.ingredientesEfectivos.find((i) => i.alimento === 'Bebida casera')!;
    expect(fila.unidad).toBe('ml');
    expect(fila.cantidad).toBe(200);
    const otros = calcularNutricionAproximada(
      INGREDIENTES_POR_CODIGO.D12.filter((i) => i.alimento !== 'Leche'),
      COMPOSICIONES,
      PESO_UNIDAD,
      DENSIDADES
    );
    expect(e.nutricion.valores.energia_kcal).toBeCloseTo((otros.valores.energia_kcal as number) + 88, 1);
  });

  it('S12. Un original en ml con un producto por 100 ml conserva la cantidad aprobada sin pedir otra', () => {
    const productos = producto({ nombre: 'Bebida casera', base: 'por100ml', energia: '44', proteinas: '1', hidratos: '4,5', grasas: '0,8' });
    const ctx = contexto([mio('D12', 'Leche', productos[0].id)], productos);
    const e = evaluarPreparacion(prep('D12'), [], ctx);
    expect(e.sustitucionesAplicadas[0].cantidadPorDefinir).toBe(false);
    const fila = e.ingredientesEfectivos.find((i) => i.alimento === 'Bebida casera')!;
    expect(fila.cantidad).toBe(200);
    expect(fila.unidad).toBe('ml');
  });

  it('S13. Las unidades permitidas de un alimento del catálogo son g, más ml con densidad documentada y u con peso por unidad documentado', () => {
    expect(unidadesPermitidas({ tipo: 'catalogo', alimento: 'Tomate' }, [])).toEqual(['g']);
    expect(unidadesPermitidas({ tipo: 'catalogo', alimento: 'Aceite' }, [])).toEqual(['g', 'ml']);
    expect(unidadesPermitidas({ tipo: 'catalogo', alimento: 'Huevo' }, [])).toEqual(['g', 'u']);
  });

  it('S14. Un original en ml reemplazado por un alimento del catálogo sin densidad queda por definir y sin cálculo', () => {
    const ctx = contexto([cat('D14', 'Leche', 'Tofu')]);
    const e = evaluarPreparacion(prep('D14'), [], ctx);
    expect(e.sustitucionesAplicadas[0].cantidadPorDefinir).toBe(true);
    expect(e.nutricion.excluidos).toContain('Tofu');
    // Con una cantidad explícita en gramos sí calcula.
    const ctx2 = contexto([cat('D14', 'Leche', 'Tofu', { cantidad: 100, unidad: 'g' })]);
    const e2 = evaluarPreparacion(prep('D14'), [], ctx2);
    expect(e2.sustitucionesAplicadas[0].cantidadPorDefinir).toBe(false);
    expect(e2.nutricion.excluidos).not.toContain('Tofu');
  });
});

describe('V6.1 personalización: reglas de activación y restauración', () => {
  it('S15. Una sustitución sobre un original que no está, hacia un alimento que ya está, hacia sí mismo o hacia un producto borrado no cambia nada', () => {
    const base = evaluarPreparacion(prep('M1'), []);
    const casos: SustitucionPersonalizada[] = [
      cat('M1', 'Berenjena', 'Tofu'),
      cat('M1', 'Pollo', 'Tomate'),
      cat('M1', 'Pollo', 'Pollo'),
      mio('M1', 'Pollo', 'p-borrado'),
    ];
    const motivos = ['original_ausente', 'destino_repetido', 'sin_cambio', 'producto_inexistente'];
    casos.forEach((s, i) => {
      const e = evaluarPreparacion(prep('M1'), [], contexto([s]));
      expect(e.alimentosEfectivos).toEqual(base.alimentosEfectivos);
      expect(e.ingredientesEfectivos).toEqual(base.ingredientesEfectivos);
      expect(e.personalizada).toBe(false);
      expect(e.sustitucionesInactivas[0].motivo).toBe(motivos[i]);
    });
  });

  it('S16. Dos sustituciones en la misma preparación se aplican juntas, y la segunda no puede repetir el destino de la primera', () => {
    const ctx = contexto([cat('M1', 'Pollo', 'Garbanzos'), cat('M1', 'Palta', 'Tofu')]);
    const e = evaluarPreparacion(prep('M1'), [], ctx);
    expect(e.alimentosEfectivos).toEqual(['Pan integral', 'Garbanzos', 'Queso Port Salut', 'Tofu', 'Tomate']);
    const repetido = contexto([cat('M1', 'Pollo', 'Tofu'), cat('M1', 'Palta', 'Tofu')]);
    const r = evaluarPreparacion(prep('M1'), [], repetido);
    expect(r.alimentosEfectivos.filter((a) => a === 'Tofu')).toHaveLength(1);
    expect(r.sustitucionesInactivas[0].motivo).toBe('destino_repetido');
  });

  it('S17. Restablecer una preparación devuelve exactamente la evaluación original y no toca otras preparaciones', () => {
    let sust: SustitucionPersonalizada[] = [];
    sust = guardarSustitucion(sust, cat('M1', 'Pollo', 'Garbanzos'));
    sust = guardarSustitucion(sust, cat('D3', 'Ricota', 'Tofu'));
    const restablecido = restablecerPreparacion(sust, 'M1');
    expect(restablecido).toEqual([cat('D3', 'Ricota', 'Tofu')]);
    const e = evaluarPreparacion(prep('M1'), [], contexto(restablecido));
    expect(e).toEqual({ ...evaluarPreparacion(prep('M1'), []) });
    expect(evaluarPreparacion(prep('D3'), [], contexto(restablecido)).personalizada).toBe(true);
  });

  it('S18. Guardar de nuevo la misma sustitución la reemplaza y quitarla deja el resto', () => {
    let sust = guardarSustitucion([], cat('M1', 'Pollo', 'Garbanzos'));
    sust = guardarSustitucion(sust, cat('M1', 'Pollo', 'Tofu'));
    expect(sust).toEqual([cat('M1', 'Pollo', 'Tofu')]);
    sust = guardarSustitucion(sust, cat('M1', 'Palta', 'Tofu', { cantidad: 30, unidad: 'g' }));
    expect(sust).toHaveLength(2);
    expect(quitarSustitucion(sust, 'M1', 'Pollo')).toEqual([cat('M1', 'Palta', 'Tofu', { cantidad: 30, unidad: 'g' })]);
  });

  it('S19. Al borrar un producto se quitan sus sustituciones y se informan las preparaciones afectadas', () => {
    const productos = producto({ nombre: 'Queso untable casero' });
    const id = productos[0].id;
    const sust = [mio('M1', 'Queso Port Salut', id), mio('D1', 'Queso Port Salut', id), cat('D3', 'Ricota', 'Tofu')];
    const r = quitarSustitucionesDeProducto(sust, id);
    expect(r.sustituciones).toEqual([cat('D3', 'Ricota', 'Tofu')]);
    expect(r.codigosAfectados.sort()).toEqual(['D1', 'M1']);
  });

  it('S20. El validador de sustituciones guardadas rechaza datos corruptos y claves repetidas', () => {
    expect(esSustitucionesValido([])).toBe(true);
    expect(esSustitucionesValido([cat('M1', 'Pollo', 'Tofu'), mio('M1', 'Palta', 'p1', { cantidad: 30, unidad: 'g' })])).toBe(true);
    expect(esSustitucionesValido([{ codigo: 'M1', original: 'Pollo' }])).toBe(false);
    expect(esSustitucionesValido([cat('M1', 'Pollo', 'Tofu'), cat('M1', 'Pollo', 'Tofu')])).toBe(false);
    expect(esSustitucionesValido([cat('M1', 'Pollo', 'Tofu', { cantidad: -5, unidad: 'g' })])).toBe(false);
    expect(esSustitucionesValido([cat('M1', 'Pollo', 'Tofu', { cantidad: 5 })])).toBe(false);
    expect(esSustitucionesValido([{ ...cat('M1', 'Pollo', 'Tofu'), destino: { tipo: 'otro' } }])).toBe(false);
    expect(esSustitucionesValido('texto')).toBe(false);
  });
});

describe('V6.1 personalización: compatibilidad y enfoques combinados', () => {
  it('S21. Reemplazar el pollo por garbanzos hace vegetariana la preparación y la saca de Proteico (queda por confirmar)', () => {
    const ctx = contexto([cat('M1', 'Pollo', 'Garbanzos')]);
    expect(evaluarPreparacion(prep('M1'), ['Vegetariano']).vegetariano).toBe('no');
    const e = evaluarPreparacion(prep('M1'), ['Vegetariano', 'Proteico'], ctx);
    expect(e.vegetariano).toBe('si');
    expect(e.proteico).not.toBe('si');
  });

  it('S22. Un producto propio con carne o con origen desconocido impide la etiqueta vegetariana', () => {
    const carne = producto({ nombre: 'Queso con jamón', origenAnimal: 'carne' });
    const eCarne = evaluarPreparacion(prep('D3'), [], contexto([mio('D3', 'Ricota', carne[0].id)], carne));
    expect(eCarne.vegetariano).toBe('no');
    const desconocido = producto({ nombre: 'Untable raro', origenAnimal: 'no_se' });
    const eDesc = evaluarPreparacion(prep('D3'), [], contexto([mio('D3', 'Ricota', desconocido[0].id)], desconocido));
    expect(eDesc.vegetariano).toBe('indeterminado');
    const ninguno = producto({ nombre: 'Untable vegetal', origenAnimal: 'ninguno' });
    const eNo = evaluarPreparacion(prep('D3'), [], contexto([mio('D3', 'Ricota', ninguno[0].id)], ninguno));
    expect(eNo.vegetariano).toBe('si');
  });

  it('S23. Un producto con gluten hace no apta a la preparación Sin TACC. Uno sin verificar la deja condicional', () => {
    const trigo = producto({ nombre: 'Untable con trigo', gluten: { estado: 'contiene_gluten', selloOficial: false, listadoOficial: false } });
    // La variante Sin TACC de D3 usa Pan sin TACC. Se reemplaza el queso por el producto.
    const eTrigo = evaluarPreparacion(prep('D3'), ['Sin TACC'], contexto([mio('D3', 'Ricota', trigo[0].id)], trigo));
    expect(eTrigo.aptitudSinTACC).toBe('no_apto');
    const dudoso = producto({ nombre: 'Untable dudoso' });
    const eDudoso = evaluarPreparacion(prep('D3'), ['Sin TACC'], contexto([mio('D3', 'Ricota', dudoso[0].id)], dudoso));
    expect(eDudoso.aptitudSinTACC).toBe('condicional');
  });

  it('S24. Una declaración completa de Sin TACC no es una certificación: se conserva la marca de dependencia en la clasificación', () => {
    // C1 es Omelet de huevo con verduras: todos sus ingredientes son naturales o están validados.
    const declarado = producto({ nombre: 'Verdura salteada casera', gluten: { estado: 'sin_gluten_declarado', selloOficial: true, listadoOficial: true } });
    const ctx = contexto([mio('C1', 'Champiñones', declarado[0].id)], declarado);
    const e = evaluarPreparacion(prep('C1'), ['Sin TACC'], ctx);
    if (e.aptitudSinTACC === 'apto') {
      expect(e.aptitudSinTACCPorDeclaracion).toBe(true);
      // UX-10. La etiqueta pública es solo Sin TACC. La dependencia de la declaración queda en la clasificación y en el aviso de la hoja.
      expect(obtenerEtiquetasMarcas(prep('C1'), ['Sin TACC'], ctx)).toContain('Sin TACC');
      expect(obtenerEtiquetasMarcas(prep('C1'), ['Sin TACC'], ctx)).not.toContain('Sin TACC según tu declaración');
    } else {
      // Si otro ingrediente de C1 requiere verificación, la declaración no alcanza para certificar.
      expect(e.aptitudSinTACCPorDeclaracion).toBe(false);
    }
    // Con la declaración incompleta nunca se llega a apto por declaración.
    const incompleto = producto({ nombre: 'Verdura incompleta', gluten: { estado: 'sin_gluten_declarado', selloOficial: true, listadoOficial: false } });
    const e2 = evaluarPreparacion(prep('C1'), ['Sin TACC'], contexto([mio('C1', 'Champiñones', incompleto[0].id)], incompleto));
    expect(e2.aptitudSinTACCPorDeclaracion).toBe(false);
    expect(e2.aptitudSinTACC).not.toBe('apto');
  });

  it('S25. La comparación informa solo los enfoques elegidos y marca los que empeoran', () => {
    const ctx = contexto([cat('M1', 'Pollo', 'Garbanzos')]);
    const antes = evaluarPreparacion(prep('M1'), ['Vegetariano', 'Proteico']);
    const despues = evaluarPreparacion(prep('M1'), ['Vegetariano', 'Proteico'], ctx);
    const cambios = compararCompatibilidad(antes, despues, ['Vegetariano', 'Proteico']);
    const veg = cambios.find((c) => c.enfoque === 'Vegetariano')!;
    expect(veg.empeora).toBe(false);
    expect(veg.antes).toBe('no');
    expect(veg.despues).toBe('si');
    const prot = cambios.find((c) => c.enfoque === 'Proteico')!;
    expect(prot.empeora).toBe(true);
    // Sin elegir Proteico no se informa.
    expect(compararCompatibilidad(antes, despues, ['Vegetariano']).some((c) => c.enfoque === 'Proteico')).toBe(false);
    expect(compararCompatibilidad(antes, despues, [])).toEqual([]);
  });

  it('S26. La vista previa avisa antes de aplicar y no modifica el contexto', () => {
    const ctx = contexto([]);
    const previa = vistaPreviaSustitucion(prep('D3'), ['Vegetariano'], ctx, cat('D3', 'Ricota', 'Pollo'));
    expect(previa.aplicada).toBe(true);
    expect(previa.empeoran).toHaveLength(1);
    expect(previa.empeoran[0].enfoque).toBe('Vegetariano');
    expect(ctx.sustituciones).toEqual([]);
    const sin = vistaPreviaSustitucion(prep('D3'), ['Vegetariano'], ctx, cat('D3', 'Ricota', 'Queso cremoso'));
    expect(sin.empeoran).toHaveLength(0);
  });

  it('S27. Con todos los enfoques combinados, la preparación personalizada se evalúa con las tres reglas a la vez', () => {
    const ctx = contexto([cat('D3', 'Ricota', 'Tofu')]);
    const e = evaluarPreparacion(prep('D3'), ['Vegetariano', 'Sin TACC', 'Proteico'], ctx);
    expect(e.vegetariano).toBe('si');
    expect(['apto', 'condicional', 'no_apto']).toContain(e.aptitudSinTACC);
    expect(['si', 'no', 'indeterminado']).toContain(e.proteico);
    expect(e.alimentosEfectivos).toContain('Tofu');
    expect(e.alimentosEfectivos).not.toContain('Ricota');
  });

  it('S28. V6.1.2: el gráfico no aparece con un producto propio, porque sus hidratos no tienen definición verificada ni fibra', () => {
    // C4 tiene gráfico en la base (V6.1.2). Con un producto propio en lugar de la zanahoria, el total de hidratos y la fibra quedan sin dato.
    const completo = producto({ nombre: 'Verdura casera' });
    expect(datosGraficoCircular(evaluarPreparacion(prep('C4'), []).nutricion)).not.toBeNull();
    const e1 = evaluarPreparacion(prep('C4'), [], contexto([mio('C4', 'Zanahoria', completo[0].id)], completo));
    expect(e1.nutricion.completos?.hidratos_g).toBe(false);
    expect(e1.nutricion.completos?.fibra_g).toBe(false);
    expect(datosGraficoCircular(e1.nutricion)).toBeNull();
    // Un producto sin hidratos declarados tampoco permite el gráfico.
    const sinHidratos = producto({ nombre: 'Untable sin hidratos', hidratos: '' });
    const e2 = evaluarPreparacion(prep('C4'), [], contexto([mio('C4', 'Zanahoria', sinHidratos[0].id)], sinHidratos));
    expect(datosGraficoCircular(e2.nutricion)).toBeNull();
  });
});

describe('V6.1 personalización: con Sin TACC y variantes', () => {
  it('S29. La sustitución se aplica sobre la lista de la variante Sin TACC y no sobre la base', () => {
    // La variante Sin TACC de D3 cambia Pan integral por Pan sin TACC.
    const sustBase = contexto([cat('D3', 'Pan integral', 'Tofu')]);
    const eSin = evaluarPreparacion(prep('D3'), ['Sin TACC'], sustBase);
    expect(eSin.personalizada).toBe(false);
    expect(eSin.sustitucionesInactivas[0].motivo).toBe('original_ausente');
    const sustVariante = contexto([cat('D3', 'Pan sin TACC', 'Tofu')]);
    const eVar = evaluarPreparacion(prep('D3'), ['Sin TACC'], sustVariante);
    expect(eVar.personalizada).toBe(true);
    expect(eVar.alimentosEfectivos).toContain('Tofu');
    expect(eVar.alimentosEfectivos).not.toContain('Pan sin TACC');
    // Sin Sin TACC, la de la base sí se aplica.
    expect(evaluarPreparacion(prep('D3'), [], sustBase).personalizada).toBe(true);
  });

  it('S30. resolverAlimentosPreparacion y evaluarPreparacion coinciden en los nombres con cualquier combinación de enfoques', () => {
    const productos = producto({ nombre: 'Untable casero' });
    const ctx = contexto(
      [mio('D3', 'Ricota', productos[0].id), cat('D3', 'Pan sin TACC', 'Tofu'), cat('D3', 'Pan integral', 'Tofu'), cat('M1', 'Pollo', 'Garbanzos')],
      productos
    );
    for (const p of [prep('D3'), prep('M1')]) {
      for (const enf of TODOS_LOS_ENFOQUES) {
        const nombres = resolverAlimentosPreparacion(p, enf, ctx).map((a) => a.nombre).sort();
        const efectivos = [...new Set(evaluarPreparacion(p, enf, ctx).alimentosEfectivos)].sort();
        expect(nombres).toEqual(efectivos);
      }
    }
  });

  it('S31. Las alternativas sugeridas son solo las validadas para la preparación, excluyen lo que ya está y marcan lo que cambia el enfoque', () => {
    // M1 no tiene reemplazos validados para el pollo: no hay sugerencias genéricas por grupo alimentario.
    expect(sugerirAlternativas(prep('M1'), ['Vegetariano'], CONTEXTO_VACIO, 'Pollo', prep('M1').alimentos)).toEqual([]);
    const pan = sugerirAlternativas(prep('D3'), [], CONTEXTO_VACIO, 'Pan integral', prep('D3').alimentos);
    expect(pan.map((a) => a.alimento)).toEqual(['Pan sin TACC']);
    expect(pan[0].origen).toBe('variante');
    expect(pan[0].conservaEnfoques).toBe(true);
  });
});

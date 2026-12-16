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

import { obtenerAlimentosActivos } from '../data/datosNutricion';
import {
  agregarProducto,
  borradorVacio,
  composicionDeProducto,
  editarProducto,
  eliminarProducto,
  esProductoPersonalValido,
  esProductosPersonalesValido,
  estadoGlutenDeProducto,
  etiquetasDeProducto,
  interpretarNumero,
  valorPor100,
  validarBorradorProducto,
  type BorradorProducto,
  type ProductoPersonal,
} from '../lib/misProductos';

const NOMBRES_CATALOGO = obtenerAlimentosActivos().map((a) => a.nombre);

function borrador(cambios: Partial<BorradorProducto> = {}): BorradorProducto {
  return {
    ...borradorVacio(),
    nombre: 'Queso untable de la casa',
    base: 'por100g',
    energia: '200',
    proteinas: '10',
    hidratos: '5',
    grasas: '16',
    origenAnimal: 'ninguno',
    ...cambios,
  };
}

function validar(cambios: Partial<BorradorProducto> = {}, existentes: ProductoPersonal[] = [], idEnEdicion?: string) {
  return validarBorradorProducto(borrador(cambios), {
    nombresCatalogo: NOMBRES_CATALOGO,
    productosExistentes: existentes,
    idEnEdicion,
  });
}

function guardar(cambios: Partial<BorradorProducto> = {}, existentes: ProductoPersonal[] = []) {
  const r = validar(cambios, existentes);
  expect(r.producto).toBeDefined();
  return agregarProducto(existentes, r.producto!, new Date('2026-12-15T12:00:00Z'));
}

describe('V6.1 Mis productos: números y validación', () => {
  it('P1. Acepta coma o punto decimal, vacío significa dato faltante y rechaza negativos, texto y notación científica', () => {
    expect(interpretarNumero('12,5')).toEqual({ ok: true, valor: 12.5 });
    expect(interpretarNumero('12.5')).toEqual({ ok: true, valor: 12.5 });
    expect(interpretarNumero('   ')).toEqual({ ok: true, valor: null });
    expect(interpretarNumero('0')).toEqual({ ok: true, valor: 0 });
    for (const malo of ['-1', 'abc', '1e3', '1,2,3', '12 g', 'NaN', 'Infinity', '1.']) {
      expect(interpretarNumero(malo).ok, malo).toBe(false);
    }
  });

  it('P2. Un producto completo por 100 g es válido y guarda los valores tal como se escribieron', () => {
    const r = validar();
    expect(r.errores).toEqual({});
    expect(r.producto?.energia_kcal).toBe(200);
    expect(r.producto?.proteinas_g).toBe(10);
    expect(r.producto?.hidratos_g).toBe(5);
    expect(r.producto?.grasas_g).toBe(16);
    expect(r.producto?.nombre).toBe('Queso untable de la casa');
  });

  it('P3. El nombre es obligatorio, tiene largo máximo y no puede repetir un alimento del catálogo ni otro producto', () => {
    expect(validar({ nombre: '   ' }).errores.nombre).toBeDefined();
    expect(validar({ nombre: 'x'.repeat(61) }).errores.nombre).toBeDefined();
    expect(validar({ nombre: 'Ricota' }).errores.nombre).toBeDefined();
    expect(validar({ nombre: 'ricota ' }).errores.nombre).toBeDefined();
    expect(validar({ nombre: 'RÍCOTA' }).errores.nombre).toBeDefined();
    const existentes = guardar({ nombre: 'Mi crema' });
    expect(validar({ nombre: 'mi  CREMA' }, existentes).errores.nombre).toBeDefined();
    // Al editar el mismo producto, su propio nombre no cuenta como repetido.
    expect(validar({ nombre: 'Mi crema' }, existentes, existentes[0].id).errores.nombre).toBeUndefined();
  });

  it('P4. Un valor no numérico o negativo marca error solo en ese campo', () => {
    const r = validar({ proteinas: 'mucho', grasas: '-3' });
    expect(r.errores.proteinas).toBeDefined();
    expect(r.errores.grasas).toBeDefined();
    expect(r.errores.energia).toBeUndefined();
    expect(r.producto).toBeUndefined();
  });

  it('P5. Los datos faltantes quedan en null y nunca se reemplazan por cero', () => {
    const r = validar({ energia: '', proteinas: '8', hidratos: '', grasas: '' });
    expect(r.producto?.energia_kcal).toBeNull();
    expect(r.producto?.proteinas_g).toBe(8);
    expect(r.producto?.hidratos_g).toBeNull();
    expect(r.producto?.grasas_g).toBeNull();
    expect(r.advertencias.length).toBeGreaterThan(0);
    const sinNada = validar({ energia: '', proteinas: '', hidratos: '', grasas: '' });
    expect(sinNada.producto?.energia_kcal).toBeNull();
    expect(sinNada.advertencias.length).toBeGreaterThan(0);
  });

  it('P6. Rechaza valores imposibles: más de 900 kcal por 100 g y más de 100 g de macronutrientes por 100 g', () => {
    expect(validar({ energia: '950' }).errores.energia).toBeDefined();
    expect(validar({ proteinas: '60', hidratos: '30', grasas: '20', energia: '' }).errores.grasas).toBeDefined();
    // Exactamente 100 g de macronutrientes es posible.
    expect(validar({ proteinas: '40', hidratos: '40', grasas: '20', energia: '' }).producto).toBeDefined();
  });

  it('P7. Avisa, sin impedir guardar, cuando la energía no coincide con 4P + 4C + 9G', () => {
    const coherente = validar({ energia: '200', proteinas: '10', hidratos: '5', grasas: '16' });
    expect(coherente.advertencias).toHaveLength(0);
    const incoherente = validar({ energia: '90', proteinas: '10', hidratos: '5', grasas: '16' });
    expect(incoherente.producto).toBeDefined();
    expect(incoherente.advertencias.length).toBeGreaterThan(0);
  });
});

describe('V6.1 Mis productos: normalización por porción', () => {
  it('P8. Una tabla por porción se normaliza a 100 g: valor × 100 / peso de la porción', () => {
    expect(valorPor100(60, 'porcion', { cantidad: 30, unidad: 'g' })).toBe(200);
    expect(valorPor100(3, 'porcion', { cantidad: 30, unidad: 'g' })).toBeCloseTo(10, 6);
    expect(valorPor100(null, 'porcion', { cantidad: 30, unidad: 'g' })).toBeNull();
    expect(valorPor100(12, 'por100g')).toBe(12);
  });

  it('P9. La composición normalizada de un producto por porción de 30 g queda por 100 g y el de 250 ml por 100 ml', () => {
    const [queso] = guardar({
      base: 'porcion',
      porcionCantidad: '30',
      porcionUnidad: 'g',
      energia: '60',
      proteinas: '3',
      hidratos: '1,5',
      grasas: '4,8',
    });
    const c = composicionDeProducto(queso);
    expect(c.base).toBe('por100g');
    expect(c.energia_kcal).toBeCloseTo(200, 6);
    expect(c.proteinas_g).toBeCloseTo(10, 6);
    // V6.1.2. Los hidratos de un producto propio se guardan como rótulo sin definir: no son totales ni disponibles.
    expect(c.hidratosRotulo_g).toBeCloseTo(5, 6);
    expect(c.hidratos_g).toBeNull();
    // V6.1.3: sin fibra declarada el estado es 'rotulo_carbohidratos' (hidratos totales no obtenibles).
    expect(c.hidratosEstado).toBe('rotulo_carbohidratos');
    expect(c.grasas_g).toBeCloseTo(16, 6);
    expect(c.tipoReferencia).toBe('declarada_por_usuario');

    const [bebida] = guardar({
      nombre: 'Bebida de avena',
      base: 'porcion',
      porcionCantidad: '250',
      porcionUnidad: 'ml',
      energia: '110',
      proteinas: '2,5',
      hidratos: '',
      grasas: '2',
    });
    const b = composicionDeProducto(bebida);
    expect(b.base).toBe('por100ml');
    expect(b.energia_kcal).toBeCloseTo(44, 6);
    expect(b.proteinas_g).toBeCloseTo(1, 6);
    expect(b.hidratos_g).toBeNull();
    expect(b.hidratosRotulo_g).toBeNull();
    expect(b.grasas_g).toBeCloseTo(0.8, 6);
  });

  it('P10. La porción necesita un peso o volumen mayor que 0 y razonable', () => {
    expect(validar({ base: 'porcion', porcionCantidad: '' }).errores.porcion).toBeDefined();
    expect(validar({ base: 'porcion', porcionCantidad: '0' }).errores.porcion).toBeDefined();
    expect(validar({ base: 'porcion', porcionCantidad: '6000' }).errores.porcion).toBeDefined();
    // Los valores por porción se validan ya normalizados: 20 g de proteína en una porción de 10 g no existe.
    expect(
      validar({ base: 'porcion', porcionCantidad: '10', proteinas: '20', energia: '', hidratos: '', grasas: '' }).errores.grasas
    ).toBeDefined();
  });
});

describe('V6.1 Mis productos: compatibilidad declarada', () => {
  it('P11. El origen animal se traduce en etiquetas de carne, pescado y gelatina, y el gluten declarado en la etiqueta gluten', () => {
    const [carne] = guardar({ nombre: 'Paté casero', origenAnimal: 'carne' });
    const [pescado] = guardar({ nombre: 'Conserva del mar casera', origenAnimal: 'pescado' });
    const [gelatina] = guardar({ nombre: 'Postre en gel casero', origenAnimal: 'gelatina_animal' });
    expect(etiquetasDeProducto(carne)).toEqual(['carne']);
    expect(etiquetasDeProducto(pescado)).toEqual(['pescado']);
    expect(etiquetasDeProducto(gelatina)).toEqual(['gelatina_animal']);
    const [trigo] = guardar({ nombre: 'Galletas de trigo caseras', gluten: { estado: 'contiene_gluten', selloOficial: false, listadoOficial: false } });
    expect(etiquetasDeProducto(trigo)).toEqual(['gluten']);
  });

  it('P12. Sin TACC declarado exige sello y listado marcados. Sin ambos queda en requiere verificación y no se considera certificado', () => {
    const completo = guardar({ nombre: 'A', gluten: { estado: 'sin_gluten_declarado', selloOficial: true, listadoOficial: true } })[0];
    expect(estadoGlutenDeProducto(completo)).toEqual({ estado: 'natural', basadoEnDeclaracion: true });
    const soloSello = guardar({ nombre: 'B', gluten: { estado: 'sin_gluten_declarado', selloOficial: true, listadoOficial: false } })[0];
    expect(estadoGlutenDeProducto(soloSello)).toEqual({ estado: 'requiere_verificacion', basadoEnDeclaracion: false });
    const nose = guardar({ nombre: 'C' })[0];
    expect(estadoGlutenDeProducto(nose)).toEqual({ estado: 'requiere_verificacion', basadoEnDeclaracion: false });
    const trigo = guardar({ nombre: 'D', gluten: { estado: 'contiene_gluten', selloOficial: false, listadoOficial: false } })[0];
    expect(estadoGlutenDeProducto(trigo)).toEqual({ estado: 'contiene_gluten', basadoEnDeclaracion: false });
  });

  it('P13. Las casillas de sello y listado solo valen con la declaración Sin TACC', () => {
    const r = validar({ gluten: { estado: 'no_se', selloOficial: true, listadoOficial: false } });
    expect(r.errores.gluten).toBeDefined();
    const ok = validar({ gluten: { estado: 'contiene_gluten', selloOficial: false, listadoOficial: false } });
    expect(ok.producto?.gluten).toEqual({ estado: 'contiene_gluten', selloOficial: false, listadoOficial: false });
  });
});

describe('V6.1 Mis productos: alta, edición, baja y validadores de almacenamiento', () => {
  it('P14. Alta, edición y baja conservan los demás productos, el id y la fecha de creación', () => {
    const a = guardar({ nombre: 'Uno' });
    const b = guardar({ nombre: 'Dos' }, a);
    expect(b).toHaveLength(2);
    expect(b[0].id === b[1].id).toBe(false);
    const nuevo = validar({ nombre: 'Uno editado', proteinas: '12' }, b, b[0].id).producto!;
    const c = editarProducto(b, b[0].id, nuevo, new Date('2027-01-01T00:00:00Z'));
    expect(c[0].nombre).toBe('Uno editado');
    expect(c[0].id).toBe(b[0].id);
    expect(c[0].creadoEn).toBe(b[0].creadoEn);
    expect(c[0].actualizadoEn).toBe('2027-01-01T00:00:00.000Z');
    expect(c[1]).toEqual(b[1]);
    const d = eliminarProducto(c, c[0].id);
    expect(d).toEqual([c[1]]);
  });

  it('P15. Dos altas en el mismo instante reciben ids distintos', () => {
    const ahora = new Date('2026-12-15T12:00:00Z');
    const r1 = validar({ nombre: 'Uno' }).producto!;
    const r2 = validar({ nombre: 'Dos' }).producto!;
    const lista = agregarProducto(agregarProducto([], r1, ahora), r2, ahora);
    expect(new Set(lista.map((p) => p.id)).size).toBe(2);
  });

  it('P16. El validador de almacenamiento acepta lo que la aplicación guarda y rechaza datos corruptos', () => {
    const lista = guardar({ nombre: 'Uno' });
    expect(esProductosPersonalesValido(lista)).toBe(true);
    expect(esProductosPersonalesValido([])).toBe(true);
    expect(esProductosPersonalesValido('x')).toBe(false);
    expect(esProductosPersonalesValido([{ ...lista[0], proteinas_g: -1 }])).toBe(false);
    expect(esProductosPersonalesValido([{ ...lista[0], proteinas_g: 'a' }])).toBe(false);
    expect(esProductosPersonalesValido([{ ...lista[0], base: 'otra' }])).toBe(false);
    expect(esProductosPersonalesValido([{ ...lista[0], base: 'porcion' }])).toBe(false);
    expect(esProductosPersonalesValido([{ ...lista[0], categoria: 'Inventada' }])).toBe(false);
    expect(esProductosPersonalesValido([{ ...lista[0], gluten: { estado: 'x', selloOficial: false, listadoOficial: false } }])).toBe(false);
    expect(esProductosPersonalesValido([lista[0], lista[0]])).toBe(false);
    expect(esProductoPersonalValido({ ...lista[0], id: '' })).toBe(false);
    expect(esProductoPersonalValido(null)).toBe(false);
  });

  it('P17. Un producto guardado con datos faltantes sigue siendo válido para el almacenamiento', () => {
    const lista = guardar({ nombre: 'Sin datos', energia: '', proteinas: '', hidratos: '', grasas: '' });
    expect(lista[0].energia_kcal).toBeNull();
    expect(esProductosPersonalesValido(lista)).toBe(true);
  });
});

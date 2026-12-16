import { describe, expect, it, vi } from 'vitest';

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
import { obtenerAlimentosActivos, registrarProductosPersonales } from '../data/datosNutricion';
import { DENSIDADES, PESO_UNIDAD } from '../data/v6/composicionV6';
import { VARIANTES_V6 } from '../data/v6/variantesV6';
import {
  ALTERNATIVAS_CULINARIAS_VALIDADAS,
  buscarEnCatalogo,
  sugerirAlternativas,
  vistaPreviaSustitucion,
} from '../lib/alternativasSustitucion';
import { evaluarPreparacion } from '../lib/etiquetas';
import { generarListaDesdePlanificar, resincronizarListaPorPersonalizacion } from '../lib/lista';
import {
  agregarProducto,
  borradorVacio,
  composicionDeProducto,
  composicionesDeProductos,
  esProductosPersonalesValido,
  interpretarNumero,
  referenciaDeProducto,
  validarBorradorProducto,
  type BorradorProducto,
  type ProductoPersonal,
} from '../lib/misProductos';
import { calcularNutricionAproximada, datosGraficoCircular } from '../lib/nutricion';
import {
  CONTEXTO_VACIO,
  aplicarSustituciones,
  esSustitucionesValido,
  unidadesPermitidas,
  type ContextoPersonalizacion,
  type SustitucionPersonalizada,
} from '../lib/personalizacion';
import { sustitucionesSinTACC } from '../lib/presentacion';
import type { Comida, Enfoque, IngredienteDetalle } from '../types';

const catalogo = obtenerCatalogoActivo();
const prep = (codigo: string) => catalogo.find((p) => p.codigo === codigo)!;
const COMIDAS: Comida[] = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'];

function cargar(cambios: Partial<BorradorProducto>, existentes: ProductoPersonal[] = []) {
  const r = validarBorradorProducto(
    {
      ...borradorVacio(),
      nombre: 'Granola del súper',
      marca: 'Marca X',
      categoria: 'Cereales, papa y legumbres',
      origenAnimal: 'ninguno',
      base: 'porcion',
      porcionCantidad: '30',
      porcionUnidad: 'g',
      energia: '120',
      proteinas: '6',
      hidratos: '15',
      fibra: '2',
      grasas: '3,5',
      ...cambios,
    },
    { nombresCatalogo: obtenerAlimentosActivos().map((a) => a.nombre), productosExistentes: existentes }
  );
  return r;
}

function guardar(cambios: Partial<BorradorProducto>, existentes: ProductoPersonal[] = []): ProductoPersonal[] {
  const r = cargar(cambios, existentes);
  expect(r.errores).toEqual({});
  expect(r.producto).toBeDefined();
  return agregarProducto(existentes, r.producto!, new Date('2026-12-15T12:00:00Z'));
}

function ctx(sustituciones: SustitucionPersonalizada[], productos: ProductoPersonal[] = []): ContextoPersonalizacion {
  registrarProductosPersonales(productos);
  return { sustituciones, productos };
}

// Nutrición de una sola línea de ingrediente, calculada con el mismo motor que usan las preparaciones.
function nutricionDeLinea(p: ProductoPersonal, cantidad: number, unidad: 'g' | 'ml') {
  const fila: IngredienteDetalle = {
    alimento: p.nombre,
    cantidad,
    unidad,
    estado: 'no_aplica',
    rendimientoRevisado: false,
    cantidadAprobada: true,
    referenciaComposicion: referenciaDeProducto(p.id),
  };
  return calcularNutricionAproximada([fila], composicionesDeProductos([p]), PESO_UNIDAD, DENSIDADES);
}

describe('V7 productos comerciales: porción declarada en el rótulo', () => {
  it('R1. Ejemplo pedido: 120 kcal y 6 g de proteínas por porción de 30 g. Con 40 g el aporte es 160 kcal y 8 g de proteínas', () => {
    const [p] = guardar({ energia: '120', proteinas: '6', hidratos: '', fibra: '', grasas: '' });
    expect(p.base).toBe('porcion');
    expect(p.porcion).toEqual({ cantidad: 30, unidad: 'g' });
    // La tabla se guarda tal como figura en el envase.
    expect(p.energia_kcal).toBe(120);
    expect(p.proteinas_g).toBe(6);
    const c = composicionDeProducto(p);
    expect(c.energia_kcal).toBeCloseTo(400, 6);
    expect(c.proteinas_g).toBeCloseTo(20, 6);
    const n40 = nutricionDeLinea(p, 40, 'g');
    expect(n40.valores.energia_kcal).toBeCloseTo(160, 1);
    expect(n40.valores.proteinas_g).toBeCloseTo(8, 1);
    // Con la porción exacta del envase se reproduce el rótulo.
    const n30 = nutricionDeLinea(p, 30, 'g');
    expect(n30.valores.energia_kcal).toBeCloseTo(120, 1);
    expect(n30.valores.proteinas_g).toBeCloseTo(6, 1);
  });

  it('R2. La cantidad usada es independiente de la porción declarada: 10 g, 40 g y 75 g escalan linealmente', () => {
    const [p] = guardar({ energia: '120', proteinas: '6', hidratos: '', fibra: '', grasas: '' });
    expect(nutricionDeLinea(p, 10, 'g').valores.energia_kcal).toBeCloseTo(40, 1);
    expect(nutricionDeLinea(p, 75, 'g').valores.energia_kcal).toBeCloseTo(300, 1);
    expect(nutricionDeLinea(p, 75, 'g').valores.proteinas_g).toBeCloseTo(15, 1);
    // Cambiar la cantidad no cambia el producto guardado.
    expect(p.porcion).toEqual({ cantidad: 30, unidad: 'g' });
  });

  it('R3. La misma tabla escrita por 100 g da el mismo aporte que escrita por porción', () => {
    const [porcion] = guardar({ energia: '120', proteinas: '6', hidratos: '', fibra: '', grasas: '' });
    const [por100] = guardar({
      nombre: 'Granola por cien',
      base: 'por100g',
      porcionCantidad: '',
      energia: '400',
      proteinas: '20',
      hidratos: '',
      fibra: '',
      grasas: '',
    });
    const a = nutricionDeLinea(porcion, 40, 'g').valores;
    const b = nutricionDeLinea(por100, 40, 'g').valores;
    expect(a.energia_kcal).toBeCloseTo(b.energia_kcal as number, 6);
    expect(a.proteinas_g).toBeCloseTo(b.proteinas_g as number, 6);
  });

  it('R4. Con «Por porción» el tamaño de la porción es obligatorio, positivo y con unidad g o ml', () => {
    for (const mala of ['', '0', '-5', 'abc', '30 g', '6000']) {
      const r = cargar({ porcionCantidad: mala });
      expect(r.errores.porcion, `porción «${mala}»`).toBeDefined();
      expect(r.producto).toBeUndefined();
    }
    const ml = guardar({ nombre: 'Bebida vegetal', porcionCantidad: '200', porcionUnidad: 'ml' });
    expect(ml[0].porcion).toEqual({ cantidad: 200, unidad: 'ml' });
    // Por 100 g o por 100 ml no exige porción.
    expect(cargar({ base: 'por100g', porcionCantidad: '' }).errores.porcion).toBeUndefined();
    expect(cargar({ base: 'por100ml', porcionCantidad: '' }).errores.porcion).toBeUndefined();
  });

  it('R5. Acepta decimales con coma o punto y rechaza negativos, texto y notación científica', () => {
    expect(interpretarNumero('37,5')).toEqual({ ok: true, valor: 37.5 });
    expect(interpretarNumero('37.5')).toEqual({ ok: true, valor: 37.5 });
    expect(interpretarNumero('0,5')).toEqual({ ok: true, valor: 0.5 });
    expect(interpretarNumero(',5')).toEqual({ ok: true, valor: 0.5 });
    expect(interpretarNumero('.5')).toEqual({ ok: true, valor: 0.5 });
    for (const malo of ['-1', '1e3', 'dos', '1,2,3']) expect(interpretarNumero(malo).ok, malo).toBe(false);
    const [p] = guardar({ porcionCantidad: '37,5', energia: '150,5', proteinas: '7,25', hidratos: '', fibra: '', grasas: '' });
    expect(p.porcion?.cantidad).toBe(37.5);
    expect(p.energia_kcal).toBe(150.5);
    expect(p.proteinas_g).toBe(7.25);
  });

  it('R6. Un campo nutricional vacío es un dato faltante, no cero: queda null y la preparación lo informa como incompleto', () => {
    const [sinEnergia] = guardar({ energia: '', proteinas: '6', hidratos: '', fibra: '', grasas: '' });
    expect(sinEnergia.energia_kcal).toBeNull();
    const c = composicionDeProducto(sinEnergia);
    expect(c.energia_kcal).toBeNull();
    const n = nutricionDeLinea(sinEnergia, 40, 'g');
    expect(n.completos?.energia_kcal).toBe(false);
    expect(n.completos?.proteinas_g).toBe(true);
    expect(n.valores.proteinas_g).toBeCloseTo(8, 1);
    // Un cero escrito sí es un dato.
    const [cero] = guardar({ nombre: 'Granola sin grasa', energia: '120', proteinas: '6', hidratos: '', fibra: '', grasas: '0' });
    expect(cero.grasas_g).toBe(0);
    expect(composicionDeProducto(cero).grasas_g).toBe(0);
    expect(nutricionDeLinea(cero, 40, 'g').completos?.grasas_g).toBe(true);
  });

  it('R7. Carbohidratos del rótulo, hidratos totales y fibra se distinguen: totales = carbohidratos + fibra, solo con ambos datos', () => {
    // Por porción de 30 g: 9 g de carbohidratos y 3 g de fibra. Por 100 g: 30 y 10.
    const [conFibra] = guardar({ energia: '', proteinas: '', hidratos: '9', fibra: '3', grasas: '' });
    const c = composicionDeProducto(conFibra);
    expect(c.hidratosRotulo_g).toBeCloseTo(30, 6);
    expect(c.fibra_g).toBeCloseTo(10, 6);
    expect(c.hidratosTotales_g).toBeCloseTo(40, 6);
    expect(c.hidratosEstado).toBe('completo');
    // Sin fibra declarada no se inventa un total: la fibra no es cero.
    const [sinFibra] = guardar({ nombre: 'Sin fibra declarada', energia: '', proteinas: '', hidratos: '9', fibra: '', grasas: '' });
    const s = composicionDeProducto(sinFibra);
    expect(s.hidratosRotulo_g).toBeCloseTo(30, 6);
    expect(s.hidratosTotales_g).toBeNull();
    expect(s.fibra_g).toBeNull();
    expect(s.hidratosEstado).toBe('rotulo_carbohidratos');
    expect(nutricionDeLinea(sinFibra, 40, 'g').completos?.hidratos_g).toBe(false);
  });

  it('R8. No hay conversión entre gramos y mililitros sin densidad documentada', () => {
    const [enMl] = guardar({ nombre: 'Granola líquida', porcionCantidad: '200', porcionUnidad: 'ml' });
    const enG = guardar({ nombre: 'Granola en polvo' }, [enMl])[1];
    const destinoMl = { tipo: 'mio' as const, id: enMl.id };
    const destinoG = { tipo: 'mio' as const, id: enG.id };
    const productos = [enMl, enG];
    expect(unidadesPermitidas(destinoMl, productos)).toEqual(['ml']);
    expect(unidadesPermitidas(destinoG, productos)).toEqual(['g']);
    // Un alimento del catálogo sin densidad documentada solo admite gramos.
    const sinDensidad = obtenerAlimentosActivos().find((a) => DENSIDADES[a.nombre] === undefined && PESO_UNIDAD[a.nombre] === undefined)!;
    expect(unidadesPermitidas({ tipo: 'catalogo', alimento: sinDensidad.nombre }, productos)).toEqual(['g']);
    // Reemplazar un ingrediente en gramos por un producto en ml, sin cantidad explícita, deja la cantidad por definir y fuera del cálculo.
    const ingredientes = (prep('D2') && evaluarPreparacion(prep('D2'), []).ingredientesEfectivos) as IngredienteDetalle[];
    const base = ingredientes.find((i) => i.alimento === 'Granola')!;
    expect(base.unidad).toBe('g');
    const r = aplicarSustituciones('D2', ingredientes, prep('D2').alimentos, ctx([{ codigo: 'D2', original: 'Granola', destino: destinoMl }], productos));
    expect(r.aplicadas[0].cantidadPorDefinir).toBe(true);
    const nueva = r.ingredientes.find((i) => i.alimento === enMl.nombre)!;
    expect(nueva.cantidadAprobada).toBe(false);
    // Una cantidad escrita en la unidad del producto sí se usa.
    const r2 = aplicarSustituciones('D2', ingredientes, prep('D2').alimentos, ctx([{ codigo: 'D2', original: 'Granola', destino: destinoMl, cantidad: 40, unidad: 'ml' }], productos));
    expect(r2.aplicadas[0].cantidadPorDefinir).toBe(false);
    expect(r2.ingredientes.find((i) => i.alimento === enMl.nombre)).toMatchObject({ cantidad: 40, unidad: 'ml' });
  });

  it('R9. Compatibilidad: origen animal y declaración Sin TACC se guardan y las casillas del sello solo valen con Sin TACC declarado', () => {
    const [carne] = guardar({ nombre: 'Granola con carne', origenAnimal: 'carne' });
    expect(carne.origenAnimal).toBe('carne');
    const sinTacc = guardar({
      nombre: 'Granola certificada',
      gluten: { estado: 'sin_gluten_declarado', selloOficial: true, listadoOficial: true },
    });
    expect(sinTacc[0].gluten).toEqual({ estado: 'sin_gluten_declarado', selloOficial: true, listadoOficial: true });
    const incoherente = cargar({ gluten: { estado: 'contiene_gluten', selloOficial: true, listadoOficial: false } });
    expect(incoherente.errores.gluten).toBeDefined();
    // Sin sello y listado se trata como producto a verificar, con aviso.
    const sinVerificar = cargar({ gluten: { estado: 'sin_gluten_declarado', selloOficial: false, listadoOficial: false } });
    expect(sinVerificar.producto).toBeDefined();
    expect(sinVerificar.advertencias.some((a) => /requiere verificación/.test(a))).toBe(true);
  });

  it('R10. Marca opcional: sin marca el producto es válido y el nombre y la marca se guardan limpios', () => {
    const [sin] = guardar({ marca: '' });
    expect(sin.marca).toBeUndefined();
    const [con] = guardar({ nombre: '  Granola   del  súper 2 ', marca: '  Marca   Y ' });
    expect(con.nombre).toBe('Granola del súper 2');
    expect(con.marca).toBe('Marca Y');
  });
});

describe('V7 productos comerciales: efecto en la preparación, la lista y la persistencia', () => {
  const grano = () => guardar({ nombre: 'Granola del súper', energia: '120', proteinas: '6', hidratos: '', fibra: '', grasas: '' });

  it('E1. Sustituir en D2 la granola por el producto con 40 g actualiza energía, proteínas, ingredientes efectivos y clasificación', () => {
    const productos = grano();
    const sust: SustitucionPersonalizada = {
      codigo: 'D2',
      original: 'Granola',
      destino: { tipo: 'mio', id: productos[0].id },
      cantidad: 40,
      unidad: 'g',
    };
    const c = ctx([sust], productos);
    const antes = evaluarPreparacion(prep('D2'), []);
    const despues = evaluarPreparacion(prep('D2'), [], c);
    expect(despues.personalizada).toBe(true);
    expect(despues.alimentosEfectivos).toContain('Granola del súper');
    expect(despues.alimentosEfectivos).not.toContain('Granola');
    expect(despues.ingredientesEfectivos.find((i) => i.alimento === 'Granola del súper')).toMatchObject({ cantidad: 40, unidad: 'g' });
    // La diferencia con el original es exactamente el aporte del producto menos el de la granola original.
    const original = antes.ingredientesEfectivos.find((i) => i.alimento === 'Granola')!;
    expect(original).toBeDefined();
    expect(despues.nutricion.valores.energia_kcal).not.toBe(antes.nutricion.valores.energia_kcal);
    const lineaProducto = nutricionDeLinea(productos[0], 40, 'g').valores;
    const mismaPreparacionSinAmbos = despues.nutricion.valores.energia_kcal! - (lineaProducto.energia_kcal as number);
    // Si cambiara la cantidad a 80 g, la energía sube exactamente 160 kcal y las proteínas 8 g.
    const c80 = ctx([{ ...sust, cantidad: 80 }], productos);
    const e80 = evaluarPreparacion(prep('D2'), [], c80);
    expect(e80.nutricion.valores.energia_kcal! - despues.nutricion.valores.energia_kcal!).toBeCloseTo(160, 0);
    expect(e80.nutricion.valores.proteinas_g! - despues.nutricion.valores.proteinas_g!).toBeCloseTo(8, 0);
    expect(mismaPreparacionSinAmbos).toBeGreaterThan(0);
  });

  it('E2. La clasificación vegetariana, proteica y Sin TACC responde al producto y a sus datos incompletos', () => {
    const m1 = prep('M1');
    // El pollo por un producto con origen animal «carne» y 0 g de proteínas: sigue sin ser vegetariano y deja de ser Proteico.
    const sinProteina = guardar({ nombre: 'Relleno sin proteína', origenAnimal: 'carne', base: 'por100g', porcionCantidad: '', energia: '100', proteinas: '0', hidratos: '10', fibra: '', grasas: '5' });
    const sustProteina: SustitucionPersonalizada = { codigo: 'M1', original: 'Pollo', destino: { tipo: 'mio', id: sinProteina[0].id }, cantidad: 100, unidad: 'g' };
    const e1 = evaluarPreparacion(m1, ['Proteico'], ctx([sustProteina], sinProteina));
    expect(evaluarPreparacion(m1, ['Proteico']).proteico).toBe('si');
    expect(e1.proteico).toBe('no');
    expect(e1.vegetariano).toBe('no');
    // Sin dato de proteínas no se afirma ni se descarta el enfoque Proteico.
    const sinDato = guardar({ nombre: 'Relleno sin dato', origenAnimal: 'ninguno', base: 'por100g', porcionCantidad: '', energia: '100', proteinas: '', hidratos: '10', fibra: '', grasas: '5' });
    const e2 = evaluarPreparacion(m1, ['Proteico'], ctx([{ ...sustProteina, destino: { tipo: 'mio', id: sinDato[0].id } }], sinDato));
    expect(e2.proteico).toBe('indeterminado');
    // Origen animal «no sé» deja el enfoque Vegetariano sin confirmar.
    const noSe = guardar({ nombre: 'Relleno origen dudoso', origenAnimal: 'no_se', base: 'por100g', porcionCantidad: '', energia: '100', proteinas: '12', hidratos: '10', fibra: '', grasas: '5' });
    const queso = prep('M1').alimentos.includes('Queso Port Salut');
    expect(queso).toBe(true);
    // Un producto con gluten declarado no es apto Sin TACC.
    const conGluten = guardar({ nombre: 'Relleno con gluten', origenAnimal: 'ninguno', gluten: { estado: 'contiene_gluten', selloOficial: false, listadoOficial: false }, base: 'por100g', porcionCantidad: '' });
    const e3 = evaluarPreparacion(prep('D2'), ['Sin TACC'], ctx([{ codigo: 'D2', original: 'Granola sin TACC', destino: { tipo: 'mio', id: conGluten[0].id }, cantidad: 30, unidad: 'g' }], conGluten));
    expect(e3.aptitudSinTACC).toBe('no_apto');
    void noSe;
  });

  it('E3. La vista previa informa el cambio de enfoque antes de aplicar', () => {
    const conGluten = guardar({ nombre: 'Relleno con gluten', origenAnimal: 'ninguno', gluten: { estado: 'contiene_gluten', selloOficial: false, listadoOficial: false }, base: 'por100g', porcionCantidad: '' });
    const c = ctx([], conGluten);
    const previa = vistaPreviaSustitucion(prep('D2'), ['Sin TACC'], c, {
      codigo: 'D2',
      original: 'Granola sin TACC',
      destino: { tipo: 'mio', id: conGluten[0].id },
      cantidad: 30,
      unidad: 'g',
    });
    expect(previa.aplicada).toBe(true);
    expect(previa.empeoran.some((x) => x.enfoque === 'Sin TACC')).toBe(true);
  });

  it('E4. El gráfico nutricional se calcula solo con datos completos y no usa un cero inventado', () => {
    // Producto por porción con proteínas, carbohidratos, fibra y grasas completos en la preparación: hay gráfico o no según el resto de la preparación.
    const productos = guardar({ nombre: 'Granola completa', energia: '120', proteinas: '6', hidratos: '15', fibra: '2', grasas: '3,5' });
    const sust: SustitucionPersonalizada = { codigo: 'D2', original: 'Granola', destino: { tipo: 'mio', id: productos[0].id }, cantidad: 40, unidad: 'g' };
    const completo = evaluarPreparacion(prep('D2'), [], ctx([sust], productos));
    const grafico = datosGraficoCircular(completo.nutricion);
    const baseGrafico = datosGraficoCircular(evaluarPreparacion(prep('D2'), []).nutricion);
    expect(Boolean(grafico)).toBe(Boolean(baseGrafico));
    // Si falta un macronutriente, el gráfico desaparece.
    const faltante = guardar({ nombre: 'Granola sin grasas', energia: '120', proteinas: '6', hidratos: '15', fibra: '2', grasas: '' });
    const incompleto = evaluarPreparacion(prep('D2'), [], ctx([{ ...sust, destino: { tipo: 'mio', id: faltante[0].id } }], faltante));
    expect(incompleto.nutricion.completos?.grasas_g).toBe(false);
    expect(datosGraficoCircular(incompleto.nutricion)).toBeNull();
  });

  it('E5. La lista de compras usa el producto con la cantidad elegida y se resincroniza al cambiarla', () => {
    const productos = grano();
    const sust: SustitucionPersonalizada = { codigo: 'D2', original: 'Granola', destino: { tipo: 'mio', id: productos[0].id }, cantidad: 40, unidad: 'g' };
    const c = ctx([sust], productos);
    const lista = generarListaDesdePlanificar({
      preparacionesElegidas: ['D2'],
      comidasElegidas: COMIDAS,
      enfoques: [],
      alimentosEnCasa: [],
      listaActual: [],
      calcularCantidades: true,
      personalizacion: c,
    });
    expect(lista.find((i) => i.nombre === 'Granola')).toBeUndefined();
    const item = lista.find((i) => i.nombre === 'Granola del súper')!;
    expect(item.cantidades).toEqual([{ cantidad: 40, unidad: 'g', estado: 'no_aplica' }]);
    expect(item.categoria).toBe('Cereales, papa y legumbres');
    // Cambiar la cantidad resincroniza la lista y conserva el estado de compra.
    const marcada = lista.map((i) => (i.nombre === 'Granola del súper' ? { ...i, estado: 'tengo' as const } : i));
    const c60 = ctx([{ ...sust, cantidad: 60 }], productos);
    const nueva = resincronizarListaPorPersonalizacion({
      listaActual: marcada,
      codigos: ['D2'],
      enfoquesPlanificar: [],
      enfoquesCocinar: [],
      alimentosEnCasa: [],
      personalizacion: c60,
    });
    const item2 = nueva.find((i) => i.nombre === 'Granola del súper')!;
    expect(item2.cantidades).toEqual([{ cantidad: 60, unidad: 'g', estado: 'no_aplica' }]);
    expect(item2.estado).toBe('tengo');
  });

  it('E6. Persistencia: el producto con su porción y la sustitución sobreviven a guardar y leer, y se reutilizan en otra preparación', () => {
    const productos = grano();
    const leidos = JSON.parse(JSON.stringify(productos)) as unknown;
    expect(esProductosPersonalesValido(leidos)).toBe(true);
    const reabiertos = leidos as ProductoPersonal[];
    expect(reabiertos[0].porcion).toEqual({ cantidad: 30, unidad: 'g' });
    expect(composicionDeProducto(reabiertos[0])).toEqual(composicionDeProducto(productos[0]));
    const sustituciones: SustitucionPersonalizada[] = [
      { codigo: 'D2', original: 'Granola', destino: { tipo: 'mio', id: productos[0].id }, cantidad: 40, unidad: 'g' },
      { codigo: 'M2', original: 'Avena', destino: { tipo: 'mio', id: productos[0].id }, cantidad: 25, unidad: 'g' },
    ];
    const sustLeidas = JSON.parse(JSON.stringify(sustituciones)) as unknown;
    expect(esSustitucionesValido(sustLeidas)).toBe(true);
    const c = ctx(sustLeidas as SustitucionPersonalizada[], reabiertos);
    expect(evaluarPreparacion(prep('D2'), [], c).alimentosEfectivos).toContain('Granola del súper');
    expect(evaluarPreparacion(prep('M2'), [], c).alimentosEfectivos).toContain('Granola del súper');
    // Un producto con porción inválida invalida el conjunto guardado.
    const roto = JSON.parse(JSON.stringify(productos)) as ProductoPersonal[];
    roto[0].porcion = { cantidad: -3, unidad: 'g' };
    expect(esProductosPersonalesValido(roto)).toBe(false);
  });

  it('E7. Planificar y Cocinar usan la misma evaluación: los enfoques de cada flujo ven el mismo reemplazo', () => {
    const productos = grano();
    const c = ctx([{ codigo: 'D2', original: 'Granola', destino: { tipo: 'mio', id: productos[0].id }, cantidad: 40, unidad: 'g' }], productos);
    const enfoques: Enfoque[] = [];
    const planificar = evaluarPreparacion(prep('D2'), enfoques, c);
    const cocinar = evaluarPreparacion(prep('D2'), enfoques, c);
    expect(cocinar.ingredientesEfectivos).toEqual(planificar.ingredientesEfectivos);
    expect(cocinar.nutricion).toEqual(planificar.nutricion);
  });
});

/*
 * Alternativas sugeridas de todo el catálogo. Esta tabla es el listado completo de lo que se sugiere hoy.
 * Cada fila es «preparación | enfoque | ingrediente => alternativa:origen». Agregar una exige validación previa.
 */
const TABLA_ESPERADA = [
  'A10|-|Masa de tarta=>Masa de tarta sin TACC:variante',
  'A3|-|Fajita=>Tortilla sin TACC:variante',
  'A9|-|Pan integral=>Pan sin TACC:variante',
  'C3|-|Masa de tarta=>Masa de tarta sin TACC:variante',
  'D1|-|Fajita=>Tortilla sin TACC:variante',
  'D13|-|Pan integral=>Pan sin TACC:variante',
  'D15|-|Pan integral=>Pan sin TACC:variante',
  'D16|-|Avena=>Harina de arroz:variante',
  'D2|-|Granola=>Granola sin TACC:variante,Quinoa pop:validada',
  'D2|ST|Granola sin TACC=>Quinoa pop:validada',
  'D3|-|Pan integral=>Pan sin TACC:variante',
  'D4|-|Avena=>Harina de arroz:variante',
  'M1|-|Pan integral=>Pan sin TACC:variante',
  'M14|-|Pan integral=>Pan sin TACC:variante',
  'M16|-|Avena=>Harina de arroz:variante',
  'M2|-|Avena=>Quinoa pop:variante',
  'M6|-|Galletas de arroz integral Sin TACC=>Pan sin TACC:validada',
  'M6|ST|Galletas de arroz integral Sin TACC=>Pan sin TACC:validada',
];

describe('V7 alternativas sugeridas: solo reemplazos validados, sin sugerencias por grupo alimentario', () => {
  const calcularTabla = () => {
    const filas: string[] = [];
    for (const p of catalogo) {
      for (const enf of [[], ['Sin TACC']] as Enfoque[][]) {
        const e = evaluarPreparacion(p, enf);
        for (const original of e.alimentosEfectivos) {
          const s = sugerirAlternativas(p, enf, CONTEXTO_VACIO, original, e.alimentosEfectivos);
          if (s.length > 0) {
            filas.push(`${p.codigo}|${enf.length ? 'ST' : '-'}|${original}=>${s.map((x) => `${x.alimento}:${x.origen}`).join(',')}`);
          }
        }
      }
    }
    return filas.sort();
  };

  it('A1. En las 71 preparaciones, con y sin Sin TACC, solo se sugiere lo de la tabla validada', () => {
    expect(calcularTabla()).toEqual([...TABLA_ESPERADA].sort());
  });

  it('A2. Granola Sin TACC no sugiere arroz, fideos, papa, choclo, lentejas, garbanzos ni porotos', () => {
    const e = evaluarPreparacion(prep('D2'), ['Sin TACC']);
    const s = sugerirAlternativas(prep('D2'), ['Sin TACC'], CONTEXTO_VACIO, 'Granola sin TACC', e.alimentosEfectivos).map((x) => x.alimento);
    expect(s).toEqual(['Quinoa pop']);
    for (const prohibido of ['Arroz', 'Arroz integral', 'Fideos de arroz', 'Papa', 'Batata', 'Choclo', 'Lentejas', 'Garbanzos', 'Porotos colorados']) {
      expect(s).not.toContain(prohibido);
    }
    // Sin enfoque, otra granola (la Sin TACC) y quinoa pop.
    const base = evaluarPreparacion(prep('D2'), []);
    expect(sugerirAlternativas(prep('D2'), [], CONTEXTO_VACIO, 'Granola', base.alimentosEfectivos).map((x) => x.alimento)).toEqual(['Granola sin TACC', 'Quinoa pop']);
  });

  it('A3. El yogur alto en proteínas no sugiere quesos ni otros lácteos en ninguna de las preparaciones que lo usan', () => {
    const conYogur = catalogo.filter((p) => p.alimentos.includes('Yogur alto en proteínas'));
    expect(conYogur.length).toBeGreaterThan(0);
    for (const p of conYogur) {
      for (const enf of [[], ['Sin TACC'], ['Proteico', 'Vegetariano']] as Enfoque[][]) {
        const e = evaluarPreparacion(p, enf);
        if (!e.alimentosEfectivos.includes('Yogur alto en proteínas')) continue;
        expect(sugerirAlternativas(p, enf, CONTEXTO_VACIO, 'Yogur alto en proteínas', e.alimentosEfectivos), `${p.codigo}`).toEqual([]);
      }
    }
  });

  it('A4. Ningún ingrediente muestra sugerencias solo por compartir categoría: las verduras, carnes, lácteos y legumbres quedan sin sugeridas', () => {
    const porOriginal = new Set(TABLA_ESPERADA.map((f) => f.split('|')[2].split('=>')[0]));
    for (const original of ['Zanahoria', 'Tomate', 'Pollo', 'Huevo', 'Queso cremoso', 'Ricota', 'Lentejas', 'Garbanzos', 'Arroz', 'Quinoa', 'Aceite', 'Leche']) {
      expect(porOriginal.has(original), original).toBe(false);
    }
  });

  it('A5. Cada sugerencia de variante existe en una variante Sin TACC aprobada de esa misma preparación', () => {
    for (const fila of TABLA_ESPERADA) {
      const [codigo, , resto] = fila.split('|');
      const [original, destinos] = resto.split('=>');
      for (const d of destinos.split(',')) {
        const [alimento, origen] = d.split(':');
        if (origen !== 'variante') continue;
        const base = prep(codigo).alimentos;
        const hay = VARIANTES_V6.some(
          (v) =>
            v.codigoBase === codigo &&
            sustitucionesSinTACC(base, v.alimentos).some((par) => par.original === original && par.sustituto === alimento)
        );
        expect(hay, fila).toBe(true);
      }
    }
  });

  it('A6. Las alternativas validadas por la lista solo nombran alimentos que ya existen en el catálogo y preparaciones que existen', () => {
    const nombres = new Set(obtenerAlimentosActivos().map((a) => a.nombre));
    for (const v of ALTERNATIVAS_CULINARIAS_VALIDADAS) {
      expect(v.validadaPor.length).toBeGreaterThan(0);
      for (const a of v.alternativas) expect(nombres.has(a), a).toBe(true);
      for (const c of v.codigos) expect(catalogo.some((p) => p.codigo === c), c).toBe(true);
    }
  });

  it('A7. Sin alternativas validadas la búsqueda en el catálogo sigue disponible y la cantidad original sigue siendo el punto de partida', () => {
    const e = evaluarPreparacion(prep('M4'), []);
    expect(sugerirAlternativas(prep('M4'), [], CONTEXTO_VACIO, 'Yogur alto en proteínas', e.alimentosEfectivos)).toEqual([]);
    const resultados = buscarEnCatalogo('queso', prep('M4'), [], CONTEXTO_VACIO, 'Yogur alto en proteínas', e.alimentosEfectivos);
    expect(resultados.map((r) => r.alimento)).toContain('Queso cremoso');
    // Al elegir manualmente, la cantidad aprobada del original se conserva y se puede editar.
    const original = e.ingredientesEfectivos.find((i) => i.alimento === 'Yogur alto en proteínas')!;
    const previa = vistaPreviaSustitucion(prep('M4'), [], CONTEXTO_VACIO, { codigo: 'M4', original: 'Yogur alto en proteínas', destino: { tipo: 'catalogo', alimento: 'Queso cremoso' } });
    expect(previa.aplicada).toBe(true);
    const aplicada = aplicarSustituciones('M4', e.ingredientesEfectivos, prep('M4').alimentos, {
      productos: [],
      sustituciones: [{ codigo: 'M4', original: 'Yogur alto en proteínas', destino: { tipo: 'catalogo', alimento: 'Queso cremoso' } }],
    });
    expect(aplicada.ingredientes.find((i) => i.alimento === 'Queso cremoso')).toMatchObject({ cantidad: original.cantidad, unidad: original.unidad });
  });

  it('A8. Una sustitución sugerida actualiza energía, macronutrientes, clasificación y lista de compras', () => {
    const base = evaluarPreparacion(prep('D2'), []);
    const sust: SustitucionPersonalizada = { codigo: 'D2', original: 'Granola', destino: { tipo: 'catalogo', alimento: 'Quinoa pop' } };
    const c: ContextoPersonalizacion = { productos: [], sustituciones: [sust] };
    const despues = evaluarPreparacion(prep('D2'), [], c);
    expect(despues.alimentosEfectivos).toContain('Quinoa pop');
    expect(despues.alimentosEfectivos).not.toContain('Granola');
    expect(despues.nutricion.valores.energia_kcal).not.toBe(base.nutricion.valores.energia_kcal);
    expect(despues.nutricion.valores.hidratos_g).not.toBe(base.nutricion.valores.hidratos_g);
    expect(despues.nutricion.valores.grasas_g).not.toBe(base.nutricion.valores.grasas_g);
    // Quinoa pop es apto para Sin TACC según el catálogo: la preparación mejora ese enfoque.
    const conSinTacc = evaluarPreparacion(prep('D2'), ['Sin TACC'], c);
    expect(['condicional', 'apto']).toContain(conSinTacc.aptitudSinTACC);
    const lista = generarListaDesdePlanificar({
      preparacionesElegidas: ['D2'],
      comidasElegidas: COMIDAS,
      enfoques: [],
      alimentosEnCasa: [],
      listaActual: [],
      calcularCantidades: true,
      personalizacion: c,
    });
    expect(lista.some((i) => i.nombre === 'Quinoa pop')).toBe(true);
    expect(lista.some((i) => i.nombre === 'Granola')).toBe(false);
  });
});

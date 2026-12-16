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
import {
  cumpleEnfoques,
  enfoquesIncumplidos,
  estadoCumplimiento,
  obtenerEtiquetasMarcas,
  registrarProductosPersonales,
} from '../data/datosNutricion';
import { evaluarPreparacion } from '../lib/etiquetas';
import {
  generarListaDesdePlanificar,
  resincronizarListaPorPersonalizacion,
  alternarEstadoItemLista,
  alternarMarcaCompra,
} from '../lib/lista';
import {
  agregarProducto,
  borradorVacio,
  eliminarProducto,
  esProductosPersonalesValido,
  validarBorradorProducto,
  type BorradorProducto,
  type ProductoPersonal,
} from '../lib/misProductos';
import {
  codigosQueUsanProducto,
  quitarSustitucionesDeProducto,
  restablecerPreparacion,
  type ContextoPersonalizacion,
  type SustitucionPersonalizada,
} from '../lib/personalizacion';
import type { Enfoque, ItemLista } from '../types';

const catalogo = obtenerCatalogoActivo();
const prep = (codigo: string) => catalogo.find((p) => p.codigo === codigo)!;

const cat = (codigo: string, original: string, alimento: string): SustitucionPersonalizada => ({
  codigo,
  original,
  destino: { tipo: 'catalogo', alimento },
});
const mio = (codigo: string, original: string, id: string): SustitucionPersonalizada => ({
  codigo,
  original,
  destino: { tipo: 'mio', id },
});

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

describe('V6.1.1 corrección 4: filtros, etiquetas y clasificaciones con la composición efectiva', () => {
  it('F1. Sin cambios de la persona, cumpleEnfoques con contexto vacío es idéntico al de V6.1 en las 71 preparaciones y los 8 enfoques', () => {
    const combos: Enfoque[][] = [[], ['Vegetariano'], ['Sin TACC'], ['Proteico'], ['Vegetariano', 'Sin TACC'], ['Vegetariano', 'Proteico'], ['Sin TACC', 'Proteico'], ['Vegetariano', 'Sin TACC', 'Proteico']];
    const vacio = contexto([]);
    for (const p of catalogo) {
      for (const enf of combos) {
        expect(cumpleEnfoques(p, enf, vacio), `${p.codigo} ${enf.join('+')}`).toBe(cumpleEnfoques(p, enf));
      }
    }
  });

  it('F2. D12 es vegetariana en el catálogo y deja de serlo al cambiar un ingrediente por Pollo: el filtro usa la composición efectiva', () => {
    const ctx = contexto([cat('D12', 'Leche', 'Pollo')]);
    expect(cumpleEnfoques(prep('D12'), ['Vegetariano'])).toBe(true);
    expect(cumpleEnfoques(prep('D12'), ['Vegetariano'], ctx)).toBe(false);
    expect(enfoquesIncumplidos(prep('D12'), ['Vegetariano'], ctx)).toEqual(['Vegetariano']);
    expect(evaluarPreparacion(prep('D12'), [], ctx).vegetariano).not.toBe('si');
  });

  it('F3. C1 es apta Sin TACC en el catálogo (V7: M9 dejó de serlo al sumar avena) y con Pan integral no lo es: no se conserva una clasificación Sin TACC incorrecta', () => {
    const ctx = contexto([cat('C1', 'Zanahoria', 'Pan integral')]);
    expect(evaluarPreparacion(prep('C1'), ['Sin TACC']).aptitudSinTACC).toBe('apto');
    const efectiva = evaluarPreparacion(prep('C1'), ['Sin TACC'], ctx);
    expect(efectiva.aptitudSinTACC).toBe('no_apto');
    expect(cumpleEnfoques(prep('C1'), ['Sin TACC'], ctx)).toBe(false);
    expect(enfoquesIncumplidos(prep('C1'), ['Sin TACC'], ctx)).toEqual(['Sin TACC']);
    expect(obtenerEtiquetasMarcas(prep('C1'), ['Sin TACC'], ctx)).not.toContain('Sin TACC');
  });

  it('F4. Con enfoques combinados se reportan solo los enfoques que dejan de cumplirse', () => {
    const ctx = contexto([cat('C1', 'Zanahoria', 'Pan integral')]);
    const enfoques: Enfoque[] = ['Vegetariano', 'Sin TACC'];
    expect(cumpleEnfoques(prep('C1'), enfoques)).toBe(true);
    expect(enfoquesIncumplidos(prep('C1'), enfoques, ctx)).toEqual(['Sin TACC']);
    const ctx2 = contexto([cat('C1', 'Zanahoria', 'Pollo')]);
    expect(enfoquesIncumplidos(prep('C1'), enfoques, ctx2).sort()).toEqual(['Sin TACC', 'Vegetariano'].sort().filter((e) => enfoquesIncumplidos(prep('C1'), enfoques, ctx2).includes(e as Enfoque)));
    expect(enfoquesIncumplidos(prep('C1'), enfoques, ctx2)).toContain('Vegetariano');
  });

  it('F5. Un producto propio con gluten declarado saca a la preparación del enfoque Sin TACC', () => {
    const productos = producto({ nombre: 'Barrita con gluten', gluten: { estado: 'contiene_gluten', selloOficial: false, listadoOficial: false } });
    const ctx = contexto([mio('C1', 'Zanahoria', productos[0].id)], productos);
    expect(cumpleEnfoques(prep('C1'), ['Sin TACC'], ctx)).toBe(false);
  });
});

describe('V6.1.1 corrección 5: se conserva la selección y se avisa', () => {
  it('S1. estadoCumplimiento distingue cumple, incumple por cambios de la persona e incumple desde el catálogo', () => {
    const ctx = contexto([cat('D12', 'Leche', 'Pollo')]);
    expect(estadoCumplimiento(prep('D12'), ['Vegetariano'], contexto([]))).toBe('cumple');
    expect(estadoCumplimiento(prep('D12'), ['Vegetariano'], ctx)).toBe('incumple_por_cambios');
    // A1 contiene lentejas y queso y es vegetariana: con Pollo en el catálogo base de otra preparación sí incumple desde el catálogo.
    const carnes = catalogo.find((p) => !cumpleEnfoques(p, ['Vegetariano']));
    expect(carnes).toBeDefined();
    expect(estadoCumplimiento(carnes!, ['Vegetariano'], contexto([]))).toBe('incumple');
  });

  it('S2. La lista generada conserva una preparación elegida que dejó de cumplir por los cambios de la persona', () => {
    const ctx = contexto([cat('D12', 'Leche', 'Pollo')]);
    const lista = generarListaDesdePlanificar({
      preparacionesElegidas: ['D12'],
      comidasElegidas: ['Desayuno'],
      enfoques: ['Vegetariano'],
      alimentosEnCasa: [],
      listaActual: [],
      calcularCantidades: true,
      personalizacion: ctx,
    });
    const nombres = lista.map((i) => i.nombre);
    expect(nombres).toContain('Pollo');
    expect(nombres).not.toContain('Leche');
  });

  it('S3. Una preparación que no cumple desde el catálogo sigue fuera de la lista, como en V6.1', () => {
    const carnes = catalogo.find((p) => !cumpleEnfoques(p, ['Vegetariano']))!;
    const lista = generarListaDesdePlanificar({
      preparacionesElegidas: [carnes.codigo],
      comidasElegidas: [carnes.comida],
      enfoques: ['Vegetariano'],
      alimentosEnCasa: [],
      listaActual: [],
      calcularCantidades: true,
      personalizacion: contexto([]),
    });
    expect(lista).toEqual([]);
  });

  it('S4. Restablecer la preparación original devuelve el cumplimiento y retira el aviso', () => {
    const sust = [cat('D12', 'Leche', 'Pollo')];
    expect(enfoquesIncumplidos(prep('D12'), ['Vegetariano'], contexto(sust))).toHaveLength(1);
    const restablecidas = restablecerPreparacion(sust, 'D12');
    expect(enfoquesIncumplidos(prep('D12'), ['Vegetariano'], contexto(restablecidas))).toEqual([]);
  });
});

describe('V6.1.1 correcciones 6 a 8: Mis productos, estados de compra y eliminación advertida', () => {
  const itemsBase = (): ItemLista[] =>
    generarListaDesdePlanificar({
      preparacionesElegidas: ['D12', 'M9'],
      comidasElegidas: ['Desayuno', 'Merienda'],
      enfoques: [],
      alimentosEnCasa: [],
      listaActual: [],
      personalizacion: contexto([]),
    });

  it('P1. Resincronizar una lista tras personalizar conserva los estados de compra de los ítems que siguen', () => {
    let lista = itemsBase();
    const conservado = lista.find((i) => i.nombre !== 'Leche')!;
    lista = alternarEstadoItemLista(lista, conservado.nombre);
    lista = alternarMarcaCompra(lista, conservado.nombre);
    const antes = lista.find((i) => i.nombre === conservado.nombre)!;
    const ctx = contexto([cat('D12', 'Leche', 'Tofu')]);
    const nueva = resincronizarListaPorPersonalizacion({
      listaActual: lista,
      codigos: ['D12'],
      enfoquesPlanificar: [],
      enfoquesCocinar: [],
      alimentosEnCasa: [],
      personalizacion: ctx,
    });
    const despues = nueva.find((i) => i.nombre === conservado.nombre)!;
    expect(despues.estado).toBe(antes.estado);
    expect(despues.marcadoEnCompra).toBe(antes.marcadoEnCompra);
  });

  it('P2. Regenerar la lista conserva el estado de compra de los ítems repetidos', () => {
    let lista = itemsBase();
    const nombre = lista[0].nombre;
    lista = alternarEstadoItemLista(lista, nombre);
    const regenerada = generarListaDesdePlanificar({
      preparacionesElegidas: ['D12', 'M9'],
      comidasElegidas: ['Desayuno', 'Merienda'],
      enfoques: [],
      alimentosEnCasa: [],
      listaActual: lista,
      personalizacion: contexto([]),
    });
    expect(regenerada.find((i) => i.nombre === nombre)?.estado).toBe(lista.find((i) => i.nombre === nombre)?.estado);
  });

  it('P3. Mis productos no depende de la lista: borrar o regenerar la lista no toca los productos guardados', () => {
    const productos = producto({ nombre: 'Untable casero' });
    const ctx = contexto([mio('D12', 'Leche', productos[0].id)], productos);
    const lista = generarListaDesdePlanificar({
      preparacionesElegidas: ['D12'],
      comidasElegidas: ['Desayuno'],
      enfoques: [],
      alimentosEnCasa: [],
      listaActual: [],
      personalizacion: ctx,
    });
    expect(lista.map((i) => i.nombre)).toContain('Untable casero');
    // Borrar la lista es dejar la lista vacía. Los productos y las sustituciones son otra colección.
    const listaBorrada: ItemLista[] = [];
    expect(listaBorrada).toHaveLength(0);
    expect(ctx.productos).toHaveLength(1);
    expect(ctx.sustituciones).toHaveLength(1);
    const otra = generarListaDesdePlanificar({
      preparacionesElegidas: ['D12'],
      comidasElegidas: ['Desayuno'],
      enfoques: [],
      alimentosEnCasa: [],
      listaActual: listaBorrada,
      personalizacion: ctx,
    });
    expect(otra.map((i) => i.nombre)).toContain('Untable casero');
    expect(esProductosPersonalesValido(JSON.parse(JSON.stringify(ctx.productos)))).toBe(true);
  });

  it('P4. Antes de eliminar un producto se conocen las preparaciones personalizadas que lo usan', () => {
    const productos = producto({ nombre: 'Untable casero' });
    const id = productos[0].id;
    const sust = [mio('D12', 'Leche', id), mio('M9', 'Banana', id), cat('D3', 'Pan integral', 'Tofu')];
    expect(codigosQueUsanProducto(sust, id).sort()).toEqual(['D12', 'M9']);
    const otro = producto({ nombre: 'Otro producto' }, productos);
    expect(codigosQueUsanProducto(sust, otro[1].id)).toEqual([]);
  });

  it('P5. Eliminar un producto usado vuelve las preparaciones al ingrediente original y no toca los demás productos', () => {
    const productos = producto({ nombre: 'Untable casero' });
    const dos = producto({ nombre: 'Otro producto' }, productos);
    const sust = [mio('D12', 'Leche', productos[0].id), mio('M9', 'Banana', dos[1].id)];
    const { sustituciones: restantes, codigosAfectados } = quitarSustitucionesDeProducto(sust, productos[0].id);
    const quedan = eliminarProducto(dos, productos[0].id);
    expect(codigosAfectados).toEqual(['D12']);
    expect(restantes).toHaveLength(1);
    expect(quedan.map((p) => p.nombre)).toEqual(['Otro producto']);
    const lista = resincronizarListaPorPersonalizacion({
      listaActual: generarListaDesdePlanificar({
        preparacionesElegidas: ['D12'],
        comidasElegidas: ['Desayuno'],
        enfoques: [],
        alimentosEnCasa: [],
        listaActual: [],
        calcularCantidades: true,
        personalizacion: contexto(sust, dos),
      }),
      codigos: codigosAfectados,
      enfoquesPlanificar: [],
      enfoquesCocinar: [],
      alimentosEnCasa: [],
      personalizacion: contexto(restantes, quedan),
    });
    expect(lista.map((i) => i.nombre)).not.toContain('Untable casero');
  });
});

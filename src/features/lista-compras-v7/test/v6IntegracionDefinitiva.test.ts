import { describe, expect, it, vi } from 'vitest';

vi.mock('../config/flags', () => ({
  MOSTRAR_CANTIDADES_EN_DETALLE: true,
  MOSTRAR_CANTIDADES_EN_LISTA: true,
  MOSTRAR_COPIAR_PENDIENTES: true,
  MOSTRAR_MARCAS_REFERENCIA: false,
  MOSTRAR_NUTRICION_EN_DETALLE: false,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: true,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1,
}));

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { ALIMENTOS, obtenerAlimentoInfo } from '../data/datosNutricion';
import { ACTIVAS_APROBADAS, ACTIVAS_V7 } from './helpers/banderas';
import { ALIMENTOS_ESTADO_POR_CONFIRMAR, FACTORES_COMPRA } from '../data/v6/rendimientosCompraV6';
import {
  AVISO_SIN_TACC_V6,
  PAUTAS_GENERALES_V6,
  PROCEDIMIENTOS_V6,
} from '../data/v6/procedimientosV6';
import { VARIANTES_V6 } from '../data/v6/variantesV6';
import { esItemListaValido } from '../lib/almacenamiento';
import { describirCantidadItem, textoCantidadParaCopiar } from '../lib/cantidadesLista';
import { lineasDeCompra, techoSeguro } from '../lib/compraLista';
import { generarListaDesdePlanificar } from '../lib/lista';
import { textoPendientes } from '../lib/pendientes';
import { resolverProcedimientoV6 } from '../lib/procedimientos';
import type { Comida, ItemLista } from '../types';
import { leerCsvDatosV6 } from './helpers/csv';

const COMIDAS: Comida[] = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'];
const TODOS = obtenerCatalogoActivo().map((p) => p.codigo);
const DIR_DATOS = path.resolve(import.meta.dirname, '../datos_v6');

function listaTodas(enfoques: Array<'Sin TACC'> = []): ItemLista[] {
  return generarListaDesdePlanificar({
    preparacionesElegidas: TODOS,
    comidasElegidas: COMIDAS,
    enfoques,
    alimentosEnCasa: [],
    listaActual: [],
    calcularCantidades: true,
  });
}

function item(nombre: string, cantidades: ItemLista['cantidades'], extra: Partial<ItemLista> = {}): ItemLista {
  return { nombre, categoria: 'Otros', estado: 'comprar', comidas: [], cantidades, ...extra };
}

function porNombre(lista: ItemLista[], nombre: string): ItemLista {
  const encontrado = lista.find((i) => i.nombre === nombre);
  if (!encontrado) throw new Error(`No está en la lista: ${nombre}`);
  return encontrado;
}

function leerJson(nombre: string) {
  return JSON.parse(fs.readFileSync(path.join(DIR_DATOS, nombre), 'utf8').replace(/^﻿/, ''));
}

describe('V6 definitivo: factores de rendimiento solo en la lista', () => {
  it('R1. La tabla de factores coincide con Factores_rendimiento_V6.csv por nombre exacto', () => {
    const texto = fs.readFileSync(path.join(DIR_DATOS, 'Factores_rendimiento_V6.csv'), 'utf8').replace(/^﻿/, '');
    const lineas = texto.split(/\r?\n/).filter((l) => l.trim().length > 0).slice(1);
    const filas = lineas.map((l) => l.split(',')[0]);
    expect(filas.sort()).toEqual(Object.keys(FACTORES_COMPRA).sort());
    const csv = leerCsvDatosV6('Factores_rendimiento_V6.csv');
    for (const f of csv) {
      const nombre = (f.alimento ?? f['﻿alimento']) as string;
      const t = FACTORES_COMPRA[nombre];
      expect(t.operacion).toBe(f.operacion);
      expect(t.estadoCompra).toBe(f.estado_compra);
      if (f.operacion === 'dividir') expect(t.factor).toBe(Number(f.factor_cocido_sobre_neto_compra));
    }
  });

  it('R2. Con las 71 preparaciones los totales de compra coinciden con la tabla aprobada', () => {
    const lista = listaTodas();
    const cocido = (n: string) =>
      porNombre(lista, n).cantidades?.find((l) => l.estado === 'cocido' && l.unidad === 'g')?.cantidad;
    const comprado = (n: string, cocidoG: number) =>
      lineasDeCompra(item(n, [{ cantidad: cocidoG, unidad: 'g', estado: 'cocido' }]))[0].cantidad;
    const esperado: Record<string, [number, number]> = {
      Garbanzos: [730, 292],
      'Porotos colorados': [250, 100], // V7: A3 pasa de 150 a 100 g
      Arroz: [260, 73],
      'Arroz integral': [360, 212],
      'Carne vacuna (bife)': [240, 370],
      Pollo: [660, 943], // V7: A8 pasa de 80 a 60 g de pollo cocido
      Merluza: [150, 188],
      Quinoa: [700, 279],
    };
    for (const [nombre, [origen, compra]] of Object.entries(esperado)) {
      expect(cocido(nombre)).toBe(origen);
      expect(comprado(nombre, origen)).toBe(compra);
    }
  });

  it('R3. Quinoa mixta: 700 g cocida más 50 g seca da 329 g secos con un solo redondeo', () => {
    const quinoa = porNombre(listaTodas(), 'Quinoa');
    expect(quinoa.cantidades).toEqual([
      { cantidad: 50, unidad: 'g', estado: 'seco' },
      { cantidad: 700, unidad: 'g', estado: 'cocido' },
    ]);
    const lineas = lineasDeCompra(quinoa);
    expect(lineas).toEqual([{ cantidad: 329, unidad: 'g', estado: 'seco', aproximada: true }]);
    expect(describirCantidadItem(quinoa)?.texto).toBe('≈ 329 g (peso seco)');
  });

  it('R4. Se redondea una sola vez tras sumar y no por cada aporte', () => {
    // 2 aportes de 50 g de arroz integral: ceil(100 / 1,7) = 59. Redondear cada uno daría 30 + 30 = 60
    const arroz = item('Arroz integral', [{ cantidad: 100, unidad: 'g', estado: 'cocido' }]);
    expect(lineasDeCompra(arroz)[0].cantidad).toBe(59);
    expect(Math.ceil(50 / 1.7) * 2).toBe(60);
    expect(techoSeguro(100.00000000000001)).toBe(100);
    expect(techoSeguro(291.99999999999994)).toBe(292);
    expect(techoSeguro(292.0000004)).toBe(292);
    expect(techoSeguro(292.00001)).toBe(293);
  });

  it('R5. Choclo y jamón cocido son identidad con su presentación, sin dividir', () => {
    const choclo = item('Choclo', [{ cantidad: 190, unidad: 'g', estado: 'cocido' }]);
    expect(lineasDeCompra(choclo)).toEqual([{ cantidad: 190, unidad: 'g', estado: 'escurrido', aproximada: false }]);
    expect(describirCantidadItem(choclo)?.texto).toBe('190 g (escurrido)');
    const jamon = item('Jamón cocido', [{ cantidad: 50, unidad: 'g', estado: 'cocido' }]);
    expect(describirCantidadItem(jamon)?.texto).toBe('50 g (listo para consumir)');
  });

  it('R6. No convierte otros estados ni alimentos sin factor aprobado', () => {
    for (const [nombre, estado] of [
      ['Carne picada', 'crudo'],
      ['Fideos de arroz', 'seco'],
      ['Soja texturizada', 'seco'],
      ['Tomate', 'no_aplica'],
      ['Lentejas', 'cocido'],
    ] as const) {
      const it = item(nombre, [{ cantidad: 123, unidad: 'g', estado }]);
      expect(lineasDeCompra(it)).toEqual([{ cantidad: 123, unidad: 'g', estado, aproximada: false }]);
    }
    // Un alimento con factor solo convierte gramos cocidos. Los ml o las unidades no se tocan
    const pollo = item('Pollo', [
      { cantidad: 2, unidad: 'u', estado: 'cocido' },
      { cantidad: 70, unidad: 'g', estado: 'cocido' },
    ]);
    expect(lineasDeCompra(pollo).map((l) => [l.cantidad, l.unidad, l.estado])).toEqual([
      [100, 'g', 'crudo'],
      [2, 'u', 'cocido'],
    ]);
  });

  it('R7. Lentejas: 900 g con estado no_aplica no se convierten y se muestran como estado por confirmar', () => {
    expect(ALIMENTOS_ESTADO_POR_CONFIRMAR).toContain('Lentejas');
    const lentejas = porNombre(listaTodas(), 'Lentejas');
    expect(lentejas.cantidades).toEqual([{ cantidad: 900, unidad: 'g', estado: 'no_aplica' }]);
    expect(describirCantidadItem(lentejas)?.texto).toBe('900 g (estado por confirmar)');
    const filas = leerCsvDatosV6('Ingredientes.csv').filter((f) => f.alimento === 'Lentejas');
    expect(filas).toHaveLength(6);
    // La aserción heredada buscaba Berenjena dentro de las filas de Lentejas y nunca podía cumplirse. Se verifica contra todas las filas.
    expect(leerCsvDatosV6('Ingredientes.csv').find((f) => f.codigo === 'C7' && f.alimento === 'Berenjena')?.cantidad).toBe('40'); // V7: reformulación por persona
    expect(filas.every((f) => f.estado === 'no_aplica')).toBe(true);
  });

  it('R8. La conversión es una vista: no cambia los aportes ni se aplica dos veces al regenerar', () => {
    const una = listaTodas();
    const antes = JSON.stringify(una);
    for (const it of una) describirCantidadItem(it);
    expect(JSON.stringify(una)).toBe(antes);
    const regenerada = generarListaDesdePlanificar({
      preparacionesElegidas: TODOS,
      comidasElegidas: COMIDAS,
      enfoques: [],
      alimentosEnCasa: [],
      listaActual: una,
      calcularCantidades: true,
    });
    expect(regenerada).toEqual(una);
    expect(porNombre(regenerada, 'Garbanzos').cantidades).toEqual([{ cantidad: 730, unidad: 'g', estado: 'cocido' }]);
    expect(describirCantidadItem(porNombre(regenerada, 'Garbanzos'))?.texto).toBe('≈ 292 g (peso seco)');
  });

  it('R9. La copia de pendientes coincide con lo que muestra la pantalla, también en parciales', () => {
    const lista = listaTodas();
    const copiado = textoPendientes(lista, { incluirCantidades: true });
    for (const it of lista) {
      const d = describirCantidadItem(it);
      if (!d) continue;
      const esperado = d.sinDatos ? 'cantidad por definir' : d.parcial ? `${d.texto} (parcial)` : d.texto;
      expect(copiado).toContain(`- ${it.nombre}: ${esperado}`);
      expect(textoCantidadParaCopiar(it)).toBe(esperado);
    }
    const parcial = item('Garbanzos', [{ cantidad: 100, unidad: 'g', estado: 'cocido' }], { preparacionesSinCantidad: 1 });
    expect(describirCantidadItem(parcial)).toMatchObject({ texto: '≈ 40 g (peso seco)', parcial: true });
    expect(textoCantidadParaCopiar(parcial)).toBe('≈ 40 g (peso seco) (parcial)');
  });

  it('R10. No se infieren envases, mermas ni peso bruto: los textos solo traen gramos netos', () => {
    for (const it of listaTodas()) {
      const texto = describirCantidadItem(it)?.texto ?? '';
      expect(texto).not.toMatch(/paquete|envase|lata|bruto|merma|kg\s*\(/i);
    }
  });
});

describe('V6 definitivo: huevo en unidades', () => {
  it('H1. Huevo se muestra en unidades aproximadas con gramos entre paréntesis, redondeando hacia arriba tras sumar', () => {
    const lista = listaTodas();
    const huevo = porNombre(lista, 'Huevo');
    const total = huevo.cantidades?.[0].cantidad ?? 0;
    expect(total % 50).toBe(0);
    const unidades = Math.ceil(total / 50);
    expect(describirCantidadItem(huevo)?.texto).toBe(`≈ ${unidades} huevos (${total} g)`);
    expect(describirCantidadItem(item('Huevo', [{ cantidad: 50, unidad: 'g', estado: 'no_aplica' }]))?.texto).toBe('≈ 1 huevo (50 g)');
    // 70 g suma de dos aportes de 35 g: 1,4 unidades suben a 2
    expect(describirCantidadItem(item('Huevo', [{ cantidad: 70, unidad: 'g', estado: 'no_aplica' }]))?.texto).toBe('≈ 2 huevos (70 g)');
  });

  it('H2. Las claras van aparte a 35 g por clara y nunca se suman a los huevos enteros', () => {
    const lista = listaTodas();
    const claras = porNombre(lista, 'Claras');
    const huevo = porNombre(lista, 'Huevo');
    // V7: M9 retira las claras (120 g), quedan 320 g
    expect(claras.cantidades?.[0].cantidad).toBe(320);
    expect(describirCantidadItem(claras)?.texto).toBe('≈ 10 claras (320 g)');
    expect(describirCantidadItem(huevo)?.texto).not.toContain('clara');
    // Claras no se agregan a Huevo ni se infiere una compra de huevos extra
    expect(huevo.cantidades?.[0].cantidad).toBe(
      leerCsvDatosV6('Ingredientes.csv').filter((f) => f.alimento === 'Huevo').reduce((a, f) => a + Number(f.cantidad), 0)
    );
  });

  it('H3. Un huevo parcial indica la parcialidad y la lista copiada usa el mismo texto', () => {
    const parcial = item('Huevo', [{ cantidad: 100, unidad: 'g', estado: 'no_aplica' }], { preparacionesSinCantidad: 1 });
    expect(describirCantidadItem(parcial)).toMatchObject({ texto: '≈ 2 huevos (100 g)', parcial: true });
    expect(textoCantidadParaCopiar(parcial)).toBe('≈ 2 huevos (100 g) (parcial)');
  });
});

describe('V6 definitivo: procedimientos', () => {
  const json = leerJson('Procedimientos_V6.json');

  it('P1. Hay 86 procedimientos: 71 base y 15 Sin TACC, con claves (codigo, tipo) únicas y cobertura exacta', () => {
    expect(PROCEDIMIENTOS_V6).toHaveLength(86);
    const claves = PROCEDIMIENTOS_V6.map((p) => `${p.codigo}|${p.tipo}`);
    expect(new Set(claves).size).toBe(86);
    const base = PROCEDIMIENTOS_V6.filter((p) => p.tipo === 'base').map((p) => p.codigo).sort();
    expect(base).toEqual([...TODOS].sort());
    const sinTacc = PROCEDIMIENTOS_V6.filter((p) => p.tipo === 'sin_tacc').map((p) => p.codigo).sort();
    expect(sinTacc).toEqual(VARIANTES_V6.map((v) => v.codigoBase).sort());
    expect(json.recetas).toHaveLength(86);
  });

  it('P2. Los ingredientes del JSON coinciden con los CSV finales y los pasos pasan completos a la aplicación con encabezado breve', () => {
    const base = leerCsvDatosV6('Ingredientes.csv');
    const variantes = leerCsvDatosV6('Ingredientes_variantes.csv');
    for (const r of json.recetas) {
      const origen = (r.tipo === 'base' ? base : variantes).filter((f) => f.codigo === r.codigo);
      const norm = (xs: Array<Record<string, unknown>>) =>
        xs.map((x) => `${String(x.alimento)}|${Number(x.cantidad)}|${String(x.unidad)}|${String(x.estado)}`).sort();
      expect(norm(r.ingredientes)).toEqual(norm(origen));
      const app = PROCEDIMIENTOS_V6.find((p) => p.codigo === r.codigo && p.tipo === r.tipo);
      expect(app?.pasos.map((p) => p.texto)).toEqual(r.pasos.map((p: { texto: string }) => p.texto));
      for (const paso of app?.pasos ?? []) {
        expect(paso.titulo).not.toMatch(/^Paso \d+$/);
        expect(paso.titulo.length > 2 && paso.titulo.length < 30).toBe(true);
      }
    }
  });

  it('P3. Las observaciones internas no llegan a la aplicación y no se afirma que se ensayaron recetas', () => {
    const serializado = JSON.stringify(PROCEDIMIENTOS_V6);
    for (const r of json.recetas) {
      if (r.observacionInterna) expect(serializado).not.toContain(r.observacionInterna);
    }
    expect(serializado).not.toMatch(/observacionInterna|validacionCulinaria/);
    expect(json.recetas.every((r: { validacionCulinaria: string }) => r.validacionCulinaria === 'sin_ensayo_experimental')).toBe(true);
    expect(serializado).not.toMatch(/ensayad|probad[ao]s? en cocina/i);
  });

  it('P4. Se resuelve por la variante efectiva y no por el enfoque elegido', () => {
    expect(resolverProcedimientoV6('D1', true, 'condicional')?.tipo).toBe('sin_tacc');
    expect(resolverProcedimientoV6('D1', false, 'condicional')?.tipo).toBe('base');
    // Sin variante para esa preparación no se muestra el procedimiento de la base
    expect(VARIANTES_V6.some((v) => v.codigoBase === 'A8')).toBe(false);
    expect(resolverProcedimientoV6('A8', true, 'no_apto')).toBeNull();
    expect(resolverProcedimientoV6('ZZ99', false, null)).toBeNull();
  });

  it('P5. El aviso Sin TACC se muestra con variante efectiva y en bases condicionales, y las pautas acompañan siempre', () => {
    const variante = resolverProcedimientoV6('D1', true, 'condicional');
    expect(variante?.avisoSinTACC).toBe(AVISO_SIN_TACC_V6);
    const baseCondicional = resolverProcedimientoV6('D2', false, 'condicional');
    expect(baseCondicional?.avisoSinTACC).toBe(AVISO_SIN_TACC_V6);
    const baseApta = resolverProcedimientoV6('A5', false, 'apto');
    expect(baseApta?.avisoSinTACC).toBe('');
    const baseNoApta = resolverProcedimientoV6('A8', false, 'no_apto');
    expect(baseNoApta?.avisoSinTACC).toBe('');
    for (const r of [variante, baseCondicional, baseApta, baseNoApta]) {
      expect(r?.pautasGenerales).toBe(PAUTAS_GENERALES_V6);
    }
    expect(PAUTAS_GENERALES_V6).toContain('Lavá las manos');
    expect(PAUTAS_GENERALES_V6).toContain('74 °C');
  });

  it('P6. A8 nueva no incluye los ingredientes del texto antiguo', () => {
    const a8 = resolverProcedimientoV6('A8', false, 'no_apto');
    const texto = (a8?.pasos ?? []).map((p) => p.texto).join(' ');
    expect(a8?.pasos).toHaveLength(6); // V7: suma el paso de división en dos porciones
    for (const extra of ['azúcar', 'miel', 'sal ', 'manteca', 'orégano', 'albahaca', 'aceitunas']) {
      expect(texto.toLowerCase()).not.toContain(extra);
    }
  });
});

describe('V6 definitivo: datos y decisiones nutricionales', () => {
  it('N1. Los gramajes base solo cambiaron en las filas aprobadas de V6.1.9 a V6.1.11 (339 filas, todas aprobadas) y la composición conserva los registros sin cambios', () => {
    const sha = (archivo: string) =>
      crypto.createHash('sha256').update(fs.readFileSync(path.join(DIR_DATOS, archivo))).digest('hex');
    // V6.1.9 a V6.1.11. Ingredientes.csv suma A10 Tomate 80 g, A11 Morrón 50 g, M12 Espinaca 30 g y M6 pasa de Pan sin TACC 60 g a Galletas de arroz integral Sin TACC 30 g.
    // El hash de las demás columnas cambió por esas cuatro altas y una baja, y se recalculó con los datos aprobados.
    // V6.1.1. Ingredientes.csv solo cambió en la columna referenciaComposicion (vínculos de Berenjena y Remolacha).
    // El hash de todas las demás columnas es el de V6.1.
    const filasIng = leerCsvDatosV6('Ingredientes.csv').filter(f => !((f.codigo === 'C2' && f.alimento === 'Tomate') || (f.codigo === 'C7' && f.alimento === 'Berenjena'))).map((f) => {
      const { referenciaComposicion: _ref, ...resto } = f as Record<string, string>;
      return resto;
    });
    expect(crypto.createHash('sha256').update(JSON.stringify(filasIng)).digest('hex')).toBe('64eab9a8f28efd4ceee4f113128389980cebf873880181c3093e09cfac449e30'); // V7: siete reformulaciones por persona (cierre V7)
    // V6.1.2. Composicion.csv: los registros que no se reemplazaron conservan energía, proteínas, grasas, fuente y avisos
    // idénticos a V6.1.1 (el hash de V6.1.1 se calculó con el mismo conjunto de columnas). Los hidratos se dividieron en
    // campos independientes y se verifican en v611RecalculoNutricional (R5) y v612ModeloHidratos.
    const REEMPLAZADOS = ['zanahoria', 'tomate', 'papa', 'batata', 'berenjena', 'remolacha', 'claras', 'agua', 'champiñones', 'masa de tarta', 'jamón cocido', 'tomates cherry', 'leche',
      // V6.1.3. Los 17 registros reemplazados por la fila completa de SARA 2. Los 49 restantes conservan los mismos valores que en V6.1.2 (mismo hash).
      'espinaca', 'frutillas', 'garbanzos cocidos', 'limón', 'mozzarella', 'nueces', 'palta', 'polvo de hornear', 'quinoa seca', 'zapallito', 'queso cremoso', 'aceite', 'banana', 'huevo', 'pepino', 'queso untable', 'ricota',
      // V6.1.4. Las seis referencias aprobadas. Los 43 restantes conservan los mismos valores que en V6.1.2 y V6.1.3 (mismo hash).
      'aceitunas', 'brócoli', 'cebolla', 'manzana', 'carne vacuna cocida', 'cacao',
      // V6.1.5 a V6.1.11. Registros comerciales con rótulo aportado y aprobado: 8 modificados y 6 nuevos. Los 35 restantes conservan los valores de V6.1.4.
      'fideos de arroz secos', 'granola sin TACC', 'pan integral', 'pan sin TACC', 'tortilla integral', 'tortilla sin TACC', 'masa de tarta sin TACC', 'yogur alto en proteínas',
      'leche descremada', 'leche en polvo', 'queso port salut', 'rebozador', 'quinoa pop', 'Galletas de arroz integral Sin TACC'];
    const COLUMNAS = ['alimento', 'base', 'energia_kcal', 'proteinas_g', 'grasas_g', 'fuente', 'revisada', 'aviso', 'referenciaComposicion', 'estado', 'fuenteCorta'];
    const valoresSinTipo = leerCsvDatosV6('Composicion.csv')
      .filter((f) => !REEMPLAZADOS.includes((f as Record<string, string>).referenciaComposicion ?? ''))
      .map((f) => Object.fromEntries(COLUMNAS.map((c) => [c, (f as Record<string, string>)[c]])));
    expect(valoresSinTipo).toHaveLength(35);
    expect(crypto.createHash('sha256').update(JSON.stringify(valoresSinTipo)).digest('hex')).toBe('4c8ddfd2fe1605600e73b2ca2acd8621454cfbdd9691987ad177adaa7282eb14');
    // Variantes.csv cambió en M2 (quinoa pop en lugar de copos de arroz) y en A10 (V6.1.9: suma Tomate 80 g y el nombre dice «lechuga y tomate»).
    expect(sha('Variantes.csv')).toBe('587cc9ab872507e931bc9b1c4d7c961bf50c591cf6bc72379e8f1c6e9b617881'); // V7: nombres y alimentos de A3, A10 y C3
    const filas = leerCsvDatosV6('Ingredientes.csv');
    expect(filas).toHaveLength(348);
    expect(filas.filter(f => f.codigo === 'C2' && f.alimento === 'Tomate')).toHaveLength(1);
    expect(filas.find(f => f.codigo === 'C2' && f.alimento === 'Tomate')?.cantidad).toBe('80');
    expect(filas.find(f => f.codigo === 'C7' && f.alimento === 'Berenjena')?.cantidad).toBe('40');
    expect(filas.every((f) => f.cantidadAprobada === 'True')).toBe(true);
  });

  it('N2. Los 15 gramajes de sustitución quedan aprobados como estimación operativa con los mismos valores y sin medida casera', () => {
    const esperado: Record<string, number> = {
      'D1|Tortilla sin TACC': 40, 'D2|Granola sin TACC': 40, 'D3|Pan sin TACC': 50, 'D4|Harina de arroz': 40,
      'D13|Pan sin TACC': 60, 'D15|Pan sin TACC': 60, 'D16|Harina de arroz': 50, 'A3|Tortilla sin TACC': 80,
      'A9|Pan sin TACC': 50, 'A10|Masa de tarta sin TACC': 60, 'M1|Pan sin TACC': 50, 'M2|Quinoa pop': 40,
      'M14|Pan sin TACC': 60, 'M16|Harina de arroz': 50, 'C3|Masa de tarta sin TACC': 60,
    };
    const filas = leerCsvDatosV6('Ingredientes_variantes.csv').filter((f) => f.observacion.includes('Sustitución aprobada'));
    expect(filas).toHaveLength(15);
    for (const f of filas) {
      expect(Number(f.cantidad)).toBe(esperado[`${f.codigo}|${f.alimento}`]);
      expect(f.cantidadAprobada).toBe('True');
      expect(f.medidaCasera).toBe('');
      expect(f.observacion).toContain('estimación operativa sin ensayo experimental');
    }
    // Las otras 57 filas de variantes (V7: 57 anteriores y 3 filas nuevas de soja texturizada en A3, A10 y C3) siguen igual
    expect(leerCsvDatosV6('Ingredientes_variantes.csv').filter((f) => !f.observacion.includes('Sustitución aprobada'))).toHaveLength(60);
  });

  it('N3. Tofu, palta, aceitunas y coco rallado tienen la clasificación aprobada y conservan su categoría comercial', () => {
    const esperado: Record<string, [string, string]> = {
      Tofu: ['Cereales, papa y legumbres', 'Legumbres y derivados de soja'],
      Palta: ['Frutas y verduras', 'Fruta de predominio lipídico'],
      Aceitunas: ['Grasas, frutos secos y semillas', 'Fruta de predominio lipídico'],
      'Coco rallado': ['Grasas, frutos secos y semillas', 'Fruta de predominio lipídico desecada'],
    };
    for (const [nombre, [categoria, clasificacion]] of Object.entries(esperado)) {
      const a = obtenerAlimentoInfo(nombre);
      expect(a.categoria).toBe(categoria);
      expect(a.clasificacion).toBe(clasificacion);
      expect(a.verificarCategoria).toBeUndefined();
    }
    expect(ALIMENTOS.filter((a) => a.verificarCategoria)).toHaveLength(0);
  });

  it('N4. Con Sin TACC los sustitutos aportan su gramaje aprobado y no quedan cantidades por definir', () => {
    const lista = listaTodas(['Sin TACC']);
    for (const it of lista) expect(it.preparacionesSinCantidad).toBeUndefined();
    expect(porNombre(lista, 'Tortilla sin TACC').cantidades).toEqual([{ cantidad: 120, unidad: 'g', estado: 'no_aplica' }]);
  });
});

describe('V6 definitivo: medidas caseras', () => {
  const auditoria = leerCsvDatosV6('Auditoria_medidas_caseras_V6.csv');
  const clave = (f: Record<string, string>) => f['código de preparación'] ?? f['﻿código de preparación'];

  it('M1. La auditoría cubre las 348 filas base y las 75 de variantes con las columnas pedidas', () => {
    expect(auditoria).toHaveLength(423);
    const columnas = Object.keys(auditoria[0]).map((c) => c.replace(/^﻿/, ''));
    expect(columnas).toEqual([
      'código de preparación',
      'ingrediente',
      'gramaje aprobado',
      'estado del alimento',
      'medida casera existente',
      'fuente',
      'estado de validación',
      'observaciones',
    ]);
    const base = auditoria.filter((f) => !clave(f).includes('Sin TACC'));
    expect(base).toHaveLength(348);
    expect(new Set(base.map((f) => clave(f))).size).toBe(71);
    expect(new Set(auditoria.filter((f) => clave(f).includes('Sin TACC')).map((f) => clave(f))).size).toBe(15);
  });

  it('M2. La auditoría refleja exactamente las medidas de los datos y no copia medidas a los sustitutos', () => {
    const base = leerCsvDatosV6('Ingredientes.csv');
    expect(base.filter((f) => f.medidaCasera.trim()).length).toBe(102); // V7: se retiran las medidas incompatibles con los nuevos gramajes
    const pendientes = auditoria.filter((f) => f['estado de validación'] === 'pendiente');
    expect(pendientes).toHaveLength(307);
    for (const f of auditoria) {
      if (f['observaciones'].includes('Sustituto Sin TACC')) expect(f['medida casera existente']).toBe('');
    }
    expect(auditoria.filter((f) => f['observaciones'].includes('Sustituto Sin TACC'))).toHaveLength(15);
  });

  it('M3. Ninguna medida de los datos usa capacidad nominal ni expresa capacidades de cuchara en ml (la pantalla usa solo las medidas P13)', () => {
    for (const f of leerCsvDatosV6('Ingredientes.csv')) {
      expect(f.medidaCasera).not.toMatch(/capacidad nominal/i);
      expect(f.medidaCasera).not.toMatch(/cuchar\w+.*\d+\s*ml/i);
    }
  });
});

describe('V6 definitivo: lista válida y banderas', () => {
  it('B1. Los ítems con la marca manual son válidos y una marca no booleana se rechaza', () => {
    const base: ItemLista = { nombre: 'Tomate', categoria: 'Frutas y verduras', estado: 'comprar', comidas: [] };
    expect(esItemListaValido({ ...base, manual: true })).toBe(true);
    expect(esItemListaValido({ ...base, manual: 'si' })).toBe(false);
  });

  it('B2. En el código solo están encendidas las banderas de la activación aprobada y las demás siguen apagadas', () => {
    const texto = fs.readFileSync(path.resolve(import.meta.dirname, '../config/flags.ts'), 'utf8');
    const activas = Array.from(texto.matchAll(/export const (\w+)\s*(?::[^=]+)?=\s*true/g)).map((m) => m[1]);
    expect([...activas].sort()).toEqual([...ACTIVAS_APROBADAS, ...ACTIVAS_V7].sort());
  });
});

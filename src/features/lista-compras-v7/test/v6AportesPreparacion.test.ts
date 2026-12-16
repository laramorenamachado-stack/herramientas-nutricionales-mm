import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../config/flags', () => ({
  MOSTRAR_CANTIDADES_EN_DETALLE: false,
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

import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { resolverAlimentosPreparacion } from '../data/datosNutricion';
import { RENOMBRES } from '../data/v6/alimentosV6';
import {
  esMiListaValida,
  guardarEstadoGuardado,
  leerEstadoGuardado,
} from '../lib/almacenamiento';
import {
  aporteDeFilas,
  calcularAportesPreparacion,
  calcularCantidadesPorAlimento,
  describirCantidadOrigen,
  itemConAportes,
  totalesDeAportes,
} from '../lib/cantidadesLista';
import {
  agregarFaltantesALista,
  agregarFaltantesConAportes,
  alternarEstadoItemLista,
  generarListaDesdePlanificar,
} from '../lib/lista';
import { migrarNombresGuardados } from '../lib/renombres';
import type {
  AporteLista,
  Comida,
  Enfoque,
  IngredienteDetalle,
  ItemLista,
  Preparacion,
} from '../types';

const COMIDAS: Comida[] = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'];
const CATALOGO = obtenerCatalogoActivo();
const TODOS = CATALOGO.map((p) => p.codigo);

function prep(codigo: string): Preparacion {
  const encontrada = CATALOGO.find((p) => p.codigo === codigo);
  if (!encontrada) throw new Error(`No existe la preparación ${codigo}`);
  return encontrada;
}

function nombresDe(codigo: string, enfoques: Enfoque[] = []): string[] {
  return resolverAlimentosPreparacion(prep(codigo), enfoques).map((a) => a.nombre);
}

function planificar(codigos: string[], enfoques: Enfoque[] = [], extra = {}): ItemLista[] {
  return generarListaDesdePlanificar({
    preparacionesElegidas: codigos,
    comidasElegidas: COMIDAS,
    enfoques,
    alimentosEnCasa: [],
    listaActual: [],
    calcularCantidades: true,
    ...extra,
  });
}

function cocinar(
  lista: ItemLista[],
  codigo: string,
  enfoques: Enfoque[] = [],
  extra: { alimentosEnCasa?: string[]; faltantes?: string[]; unaPorcionPorCodigo?: boolean } = {}
): ItemLista[] {
  const alimentosEnCasa = extra.alimentosEnCasa ?? [];
  const faltantes =
    extra.faltantes ?? nombresDe(codigo, enfoques).filter((n) => !alimentosEnCasa.includes(n));
  return agregarFaltantesConAportes({
    listaActual: lista,
    faltantes,
    alimentosEnCasa,
    codigoPreparacion: codigo,
    enfoques,
    unaPorcionPorCodigo: extra.unaPorcionPorCodigo,
  });
}

function item(lista: ItemLista[], nombre: string): ItemLista {
  const encontrado = lista.find((i) => i.nombre === nombre);
  if (!encontrado) throw new Error(`No está en la lista: ${nombre}`);
  return encontrado;
}

function fila(
  alimento: string,
  cantidad: number,
  estado: IngredienteDetalle['estado'],
  aprobada: boolean | undefined,
  unidad: IngredienteDetalle['unidad'] = 'g'
): IngredienteDetalle {
  return { alimento, cantidad, unidad, estado, cantidadAprobada: aprobada };
}

function aporte(
  codigo: string,
  origen: AporteLista['origen'],
  cantidad: number | null,
  sinCantidad = false
): AporteLista {
  return {
    codigo,
    origen,
    cantidades:
      cantidad === null ? [] : [{ cantidad, unidad: 'g', estado: 'no_aplica' }],
    sinCantidad,
  };
}

// Un ítem con aportes mantiene totales iguales a los que se derivan de sus aportes.
function totalesCoinciden(it: ItemLista): boolean {
  const aportes = it.aportes ?? [];
  if (aportes.length === 0) {
    return it.cantidades === undefined && it.preparacionesSinCantidad === undefined;
  }
  const esperado = totalesDeAportes(aportes);
  const cantidadesOk =
    esperado.cantidades.length === 0
      ? it.cantidades === undefined
      : JSON.stringify(it.cantidades) === JSON.stringify(esperado.cantidades);
  const sinOk =
    esperado.preparacionesSinCantidad === 0
      ? it.preparacionesSinCantidad === undefined
      : it.preparacionesSinCantidad === esperado.preparacionesSinCantidad;
  return cantidadesOk && sinOk;
}

describe('V6 aportes por preparación: cálculo con todas las coincidencias', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('T1. Varias filas del mismo alimento y estado se suman todas', () => {
    const aporteSuma = aporteDeFilas([
      fila('Huevo', 100, 'no_aplica', true),
      fila('Huevo', 50, 'no_aplica', true),
    ]);
    expect(aporteSuma.cantidades).toEqual([
      { cantidad: 150, unidad: 'g', estado: 'no_aplica' },
    ]);
    expect(aporteSuma.sinCantidad).toBe(false);
  });

  it('T2. Varias filas con distinto estado quedan en líneas separadas, sin convertir', () => {
    const resultado = aporteDeFilas([
      fila('Quinoa', 120, 'cocido', true),
      fila('Quinoa', 50, 'seco', true),
    ]);
    expect(resultado.cantidades).toEqual([
      { cantidad: 50, unidad: 'g', estado: 'seco' },
      { cantidad: 120, unidad: 'g', estado: 'cocido' },
    ]);
    expect(resultado.sinCantidad).toBe(false);
  });

  it('T3. Si una fila aprobada va después de una sin aprobar, no se pierde y el aporte queda parcial', () => {
    const resultado = aporteDeFilas([
      fila('Pan sin TACC', 60, 'no_aplica', false),
      fila('Pan sin TACC', 100, 'no_aplica', true),
    ]);
    expect(resultado.cantidades).toEqual([
      { cantidad: 100, unidad: 'g', estado: 'no_aplica' },
    ]);
    expect(resultado.sinCantidad).toBe(true);
  });

  it('T4. Si una fila sin aprobar va después de una aprobada, el aporte queda parcial', () => {
    const resultado = aporteDeFilas([
      fila('Pan sin TACC', 100, 'no_aplica', true),
      fila('Pan sin TACC', 60, 'no_aplica', false),
    ]);
    expect(resultado.cantidades).toEqual([
      { cantidad: 100, unidad: 'g', estado: 'no_aplica' },
    ]);
    expect(resultado.sinCantidad).toBe(true);
  });

  it('T5. Dos filas sin aprobar cuentan una sola vez y sin filas también cuenta una vez', () => {
    const sinAprobar = aporteDeFilas([
      fila('Harina de arroz', 40, 'no_aplica', false),
      fila('Harina de arroz', 40, 'no_aplica', undefined),
    ]);
    expect(sinAprobar).toEqual({ cantidades: [], sinCantidad: true });
    expect(aporteDeFilas([])).toEqual({ cantidades: [], sinCantidad: true });
  });

  it('T6. Los alimentos repetidos en la lista de una preparación se procesan una sola vez', () => {
    const original = prep('D1');
    const repetida: Preparacion = {
      ...original,
      alimentos: [...original.alimentos, original.alimentos[0]],
    };
    expect(Array.from(calcularAportesPreparacion(repetida, []))).toEqual(
      Array.from(calcularAportesPreparacion(original, []))
    );
  });

  it('T7. Una preparación repetida en la entrada cuenta una sola vez', () => {
    const una = calcularCantidadesPorAlimento([prep('A11')], []);
    const repetida = calcularCantidadesPorAlimento([prep('A11'), prep('A11')], []);
    expect(Array.from(repetida)).toEqual(Array.from(una));
  });

  it('T8. Con datos reales, los totales por alimento coinciden con la suma de los aportes de cada preparación', () => {
    for (const enfoques of [[], ['Sin TACC']] as Enfoque[][]) {
      const total = calcularCantidadesPorAlimento(CATALOGO, enfoques);
      const porAlimento = new Map<string, AporteLista[]>();
      for (const p of CATALOGO) {
        for (const [nombre, a] of calcularAportesPreparacion(p, enfoques)) {
          const lista = porAlimento.get(nombre) ?? [];
          lista.push({ codigo: p.codigo, origen: 'planificar', ...a });
          porAlimento.set(nombre, lista);
        }
      }
      expect(porAlimento.size).toBe(total.size);
      for (const [nombre, aportes] of porAlimento) {
        expect(total.get(nombre)).toEqual(totalesDeAportes(aportes));
      }
    }
  });
});

describe('V6 aportes por preparación: Planificar', () => {
  it('T9. Cada ítem guarda un aporte por preparación elegida y sus totales se derivan de ellos', () => {
    const lista = planificar(['D1', 'A11', 'C9']);
    const quinoa = item(lista, 'Quinoa');
    expect(quinoa.aportes).toEqual([
      { codigo: 'A11', origen: 'planificar', cantidades: [{ cantidad: 120, unidad: 'g', estado: 'cocido' }], sinCantidad: false },
      { codigo: 'C9', origen: 'planificar', cantidades: [{ cantidad: 120, unidad: 'g', estado: 'cocido' }], sinCantidad: false },
    ]);
    expect(describirCantidadOrigen(quinoa)?.texto).toBe('240 g (peso cocido)');
    for (const it of lista) {
      expect(totalesCoinciden(it)).toBe(true);
    }
  });

  it('T10. Con las 71 preparaciones y con Sin TACC no hay aportes repetidos, los totales coinciden y la lista es válida', () => {
    for (const enfoques of [[], ['Sin TACC']] as Enfoque[][]) {
      const lista = planificar(TODOS, enfoques);
      for (const it of lista) {
        const claves = (it.aportes ?? []).map((a) => `${a.origen}:${a.codigo}`);
        expect(new Set(claves).size).toBe(claves.length);
        expect(totalesCoinciden(it)).toBe(true);
      }
      expect(esMiListaValida(lista)).toBe(true);
    }
  });

  it('T11. Sin calcularCantidades no se agrega ningún campo de cantidades ni de aportes', () => {
    const lista = generarListaDesdePlanificar({
      preparacionesElegidas: ['D1', 'A11'],
      comidasElegidas: COMIDAS,
      enfoques: [],
      alimentosEnCasa: [],
      listaActual: [],
    });
    for (const it of lista) {
      expect(Object.keys(it).sort()).toEqual(['categoria', 'comidas', 'estado', 'nombre']);
    }
  });

  it('T12. Regenerar la lista reemplaza los aportes: no suma sobre la lista anterior', () => {
    const primera = planificar(['D1', 'A11']);
    const segunda = planificar(['D1', 'A11'], [], { listaActual: primera });
    expect(segunda).toEqual(primera);
  });
});

describe('V6 aportes por preparación: Cocinar con lo que tengo', () => {
  it('T13. Cocinar una preparación deja el aporte de origen cocinar solo en los alimentos que faltan', () => {
    const lista = cocinar([], 'A11', [], { alimentosEnCasa: ['Tofu'] });
    expect(lista.map((i) => i.nombre).sort()).toEqual(['Brócoli', 'Morrón', 'Quinoa', 'Zanahoria']); // V6.1.9: A11 suma Morrón 50 g
    const quinoa = item(lista, 'Quinoa');
    expect(quinoa.estado).toBe('comprar');
    expect(quinoa.comidas).toEqual([]);
    expect(quinoa.aportes).toEqual([
      { codigo: 'A11', origen: 'cocinar', cantidades: [{ cantidad: 120, unidad: 'g', estado: 'cocido' }], sinCantidad: false },
    ]);
    expect(describirCantidadOrigen(quinoa)?.texto).toBe('120 g (peso cocido)');
    for (const it of lista) {
      expect(totalesCoinciden(it)).toBe(true);
    }
  });

  it('T14. Es idempotente: repetir la acción no duplica cantidades ni aportes', () => {
    const una = cocinar([], 'A11');
    const dos = cocinar(una, 'A11');
    const tres = cocinar(dos, 'A11');
    expect(dos).toEqual(una);
    expect(tres).toEqual(una);
    expect(describirCantidadOrigen(item(tres, 'Quinoa'))?.texto).toBe('120 g (peso cocido)');
  });

  it('T15. Cocinar preparaciones distintas suma, y repetir una de ellas no cambia el total', () => {
    const a11 = cocinar([], 'A11');
    const ambas = cocinar(a11, 'C9');
    expect(describirCantidadOrigen(item(ambas, 'Quinoa'))?.texto).toBe('240 g (peso cocido)');
    expect(item(ambas, 'Quinoa').aportes?.map((a) => a.codigo)).toEqual(['A11', 'C9']);
    const otraVez = cocinar(ambas, 'A11');
    expect(otraVez).toEqual(ambas);
  });

  it('T16. No pierde ni altera los aportes de Planificar y conserva Comprar y Ya lo tengo', () => {
    const plan = alternarEstadoItemLista(planificar(['D1', 'C9']), 'Quinoa');
    expect(item(plan, 'Quinoa').estado).toBe('tengo');
    const conCocinar = cocinar(plan, 'A11');

    const quinoa = item(conCocinar, 'Quinoa');
    expect(quinoa.estado).toBe('tengo');
    expect(quinoa.aportes?.map((a) => `${a.origen}:${a.codigo}`)).toEqual([
      'cocinar:A11',
      'planificar:C9',
    ]);
    expect(describirCantidadOrigen(quinoa)?.texto).toBe('240 g (peso cocido)');
    // Ítems que no intervienen en A11 quedan idénticos
    expect(item(conCocinar, 'Fajita')).toEqual(item(plan, 'Fajita'));
    expect(item(conCocinar, 'Pollo')).toEqual(item(plan, 'Pollo'));
    // Ítems nuevos entran en Comprar
    expect(item(conCocinar, 'Tofu').estado).toBe('comprar');
  });

  it('T17. P1. Cocinar con Sin TACC una preparación ya planificada no altera sus aportes de Planificar ni agrega una segunda porción', () => {
    const plan = planificar(['D3']);
    expect(describirCantidadOrigen(item(plan, 'Pan integral'))?.texto).toBe('50 g');
    const conCocinar = cocinar(plan, 'D3', ['Sin TACC']);
    expect(item(conCocinar, 'Pan integral')).toEqual(item(plan, 'Pan integral'));
    // El alimento sustituto entra a la lista como faltante, sin aporte propio: la porción de D3 ya está contada en el plan
    const pan = item(conCocinar, 'Pan sin TACC');
    expect(pan.estado).toBe('comprar');
    expect(pan.aportes).toBeUndefined();
    for (const it of conCocinar) expect((it.aportes ?? []).every((a) => a.origen === 'planificar')).toBe(true);
  });

  it('T17b. Cocinar con Sin TACC una preparación que no está en el plan deja el aporte del sustituto con su gramaje aprobado', () => {
    const conCocinar = cocinar([], 'D3', ['Sin TACC']);
    const pan = item(conCocinar, 'Pan sin TACC');
    expect(pan.aportes).toEqual([
      { codigo: 'D3', origen: 'cocinar', cantidades: [{ cantidad: 50, unidad: 'g', estado: 'no_aplica' }], sinCantidad: false },
    ]);
    expect(describirCantidadOrigen(pan)?.texto).toBe('50 g');
  });

  it('T18. P3. Si cambian los enfoques, el ítem que solo tenía el aporte anterior de esta preparación se retira, y el resto de la lista queda igual', () => {
    const sinEnfoque = cocinar([], 'D3');
    expect(describirCantidadOrigen(item(sinEnfoque, 'Pan integral'))?.texto).toBe('50 g');

    const conSinTacc = cocinar(sinEnfoque, 'D3', ['Sin TACC']);
    expect(conSinTacc.some((i) => i.nombre === 'Pan integral')).toBe(false);
    expect(item(conSinTacc, 'Pan sin TACC').aportes?.length).toBe(1);
    // Los alimentos comunes no se duplican
    expect(describirCantidadOrigen(item(conSinTacc, 'Huevo'))?.texto).toBe('100 g');
    expect(item(conSinTacc, 'Huevo').aportes?.length).toBe(1);
  });

  it('T18b. P3. Un ítem con otros aportes, uno manual o uno que viene de Planificar no se retira por obsolescencia', () => {
    // Pan integral también lo aporta D15 desde Cocinar: queda con ese aporte
    const dosPreps = cocinar(cocinar([], 'D3'), 'D15');
    const conOtro = cocinar(dosPreps, 'D3', ['Sin TACC']);
    const aunTiene = conOtro.find((i) => i.nombre === 'Pan integral');
    if (aunTiene) expect(aunTiene.aportes?.every((a) => a.codigo !== 'D3')).toBe(true);

    const base = cocinar([], 'D3');
    const manual = base.map((i) => (i.nombre === 'Pan integral' ? { ...i, manual: true } : i));
    const tras = cocinar(manual, 'D3', ['Sin TACC']);
    const pan = item(tras, 'Pan integral');
    expect(pan.manual).toBe(true);
    expect(pan.aportes).toBeUndefined();

    const plan = planificar(['D3']);
    const trasPlan = cocinar(plan, 'D3', ['Sin TACC']);
    expect(item(trasPlan, 'Pan integral')).toEqual(item(plan, 'Pan integral'));
  });

  it('T19. Un alimento que se tiene en casa no recibe aporte aunque la preparación lo use', () => {
    const lista = cocinar([], 'A11', [], { alimentosEnCasa: ['Quinoa'], faltantes: ['Tofu'] });
    expect(lista.map((i) => i.nombre)).toEqual(['Tofu']);
    expect(item(lista, 'Tofu').aportes?.length).toBe(1);
  });

  it('T20. P1. Una preparación que ya aporta desde Planificar no vuelve a sumar desde Cocinar (una porción por código)', () => {
    const plan = planificar(['C9']);
    const unica = cocinar(plan, 'C9');
    expect(unica).toEqual(plan);
    expect(describirCantidadOrigen(item(unica, 'Quinoa'))?.texto).toBe('120 g (peso cocido)');
    // Solo con el parámetro explícito en false se vuelve a sumar (uso de prueba)
    const separado = cocinar(plan, 'C9', [], { unaPorcionPorCodigo: false });
    expect(describirCantidadOrigen(item(separado, 'Quinoa'))?.texto).toBe('240 g (peso cocido)');
  });

  it('T21. Con una preparación desconocida se comporta igual que antes y no agrega aportes', () => {
    const anterior = agregarFaltantesALista([], ['Tofu', 'Quinoa'], []);
    const nueva = agregarFaltantesConAportes({
      listaActual: [],
      faltantes: ['Tofu', 'Quinoa'],
      alimentosEnCasa: [],
      codigoPreparacion: 'ZZ99',
      enfoques: [],
    });
    expect(nueva).toEqual(anterior);
  });

  it('T22. Una lista manual de Cocinar sin aportes (formato anterior) no cambia para los ítems ajenos a la preparación', () => {
    const manual: ItemLista = {
      nombre: 'Tomate',
      categoria: 'Frutas y verduras',
      estado: 'comprar',
      comidas: ['Almuerzo'],
    };
    const lista = cocinar([manual], 'A11');
    expect(item(lista, 'Tomate')).toEqual(manual);
  });

  it('T23. P2. Regenerar Planificar conserva los ítems y aportes de Cocinar que no están en el plan', () => {
    const conCocinar = cocinar(planificar(['D1']), 'A11');
    expect(conCocinar.some((i) => i.nombre === 'Tofu')).toBe(true);
    const regenerada = planificar(['D1'], [], { listaActual: conCocinar });
    const tofu = item(regenerada, 'Tofu');
    expect(tofu.aportes).toEqual(item(conCocinar, 'Tofu').aportes);
    expect(tofu.estado).toBe('comprar');
    expect(regenerada.map((i) => i.nombre).sort()).toEqual(conCocinar.map((i) => i.nombre).sort());
    // Regenerar otra vez no cambia nada
    expect(planificar(['D1'], [], { listaActual: regenerada })).toEqual(regenerada);
  });

  it('T23b. P1. Si la preparación cocinada pasa a estar en el plan, su aporte de Cocinar se descarta y no duplica la porción', () => {
    const conCocinar = cocinar([], 'C9');
    expect(describirCantidadOrigen(item(conCocinar, 'Quinoa'))?.texto).toBe('120 g (peso cocido)');
    const regenerada = planificar(['C9'], [], { listaActual: conCocinar });
    const quinoa = item(regenerada, 'Quinoa');
    expect(quinoa.aportes?.map((a) => `${a.origen}:${a.codigo}`)).toEqual(['planificar:C9']);
    expect(describirCantidadOrigen(quinoa)?.texto).toBe('120 g (peso cocido)');
  });

  it('T23c. P2 y P4. Los aportes de Cocinar se suman a los de Planificar de otras preparaciones y se respeta Ya lo tengo', () => {
    const plan = alternarEstadoItemLista(planificar(['C9']), 'Quinoa');
    const conCocinar = cocinar(plan, 'A11');
    const regenerada = planificar(['C9', 'D1'], [], { listaActual: conCocinar });
    const quinoa = item(regenerada, 'Quinoa');
    expect(quinoa.estado).toBe('tengo');
    expect(quinoa.aportes?.map((a) => `${a.origen}:${a.codigo}`)).toEqual(['cocinar:A11', 'planificar:C9']);
    expect(describirCantidadOrigen(quinoa)?.texto).toBe('240 g (peso cocido)');
    for (const it of regenerada) expect(totalesCoinciden(it)).toBe(true);
  });

  it('T23d. P3. Al regenerar, un ítem manual que no está en el plan se conserva', () => {
    const manual: ItemLista = { nombre: 'Tomate', categoria: 'Frutas y verduras', estado: 'comprar', comidas: [], manual: true };
    const regenerada = planificar(['D1'], [], { listaActual: [manual] });
    expect(item(regenerada, 'Tomate')).toEqual(manual);
  });
});

describe('V6 aportes por preparación: persistencia', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('T24. Los aportes sobreviven a guardar y leer', () => {
    const lista = cocinar(planificar(['D1', 'C9']), 'A11');
    guardarEstadoGuardado('mm-mi-lista', lista);
    const leida = leerEstadoGuardado<ItemLista[]>('mm-mi-lista', [], esMiListaValida);
    expect(leida).toEqual(lista);
    // Repetir Cocinar sobre la lista leída tampoco duplica
    expect(cocinar(leida, 'A11')).toEqual(lista);
  });

  it('T25. El validador acepta aportes bien formados y listas anteriores sin aportes', () => {
    const base: ItemLista = {
      nombre: 'Huevo',
      categoria: 'Carnes y huevos',
      estado: 'comprar',
      comidas: [],
    };
    expect(esMiListaValida([base])).toBe(true);
    expect(esMiListaValida([{ ...base, aportes: [] }])).toBe(true);
    expect(
      esMiListaValida([
        { ...base, aportes: [aporte('D1', 'planificar', 100), aporte('D1', 'cocinar', 100)] },
      ])
    ).toBe(true);
  });

  it('T26. El validador rechaza aportes mal formados o repetidos', () => {
    const base: ItemLista = {
      nombre: 'Huevo',
      categoria: 'Carnes y huevos',
      estado: 'comprar',
      comidas: [],
    };
    const con = (aportes: unknown) => [{ ...base, aportes }];
    expect(esMiListaValida(con('D1'))).toBe(false);
    expect(esMiListaValida(con([null]))).toBe(false);
    expect(esMiListaValida(con([{ ...aporte('D1', 'planificar', 100), codigo: '' }]))).toBe(false);
    expect(esMiListaValida(con([{ ...aporte('D1', 'planificar', 100), codigo: 5 }]))).toBe(false);
    expect(esMiListaValida(con([{ ...aporte('D1', 'planificar', 100), origen: 'manual' }]))).toBe(false);
    expect(esMiListaValida(con([{ ...aporte('D1', 'planificar', 100), sinCantidad: 'no' }]))).toBe(false);
    expect(esMiListaValida(con([{ ...aporte('D1', 'planificar', 100), cantidades: 'x' }]))).toBe(false);
    expect(
      esMiListaValida(
        con([{ ...aporte('D1', 'planificar', 100), cantidades: [{ cantidad: -1, unidad: 'g', estado: 'no_aplica' }] }])
      )
    ).toBe(false);
    // La misma preparación y el mismo origen dos veces sumaría dos veces
    expect(
      esMiListaValida(con([aporte('D1', 'cocinar', 100), aporte('D1', 'cocinar', 100)]))
    ).toBe(false);
  });

  it('T27. Un aporte repetido que llega por otra vía se normaliza y no se suma dos veces', () => {
    const base: ItemLista = {
      nombre: 'Huevo',
      categoria: 'Carnes y huevos',
      estado: 'comprar',
      comidas: [],
    };
    const resultado = itemConAportes(base, [
      aporte('D1', 'cocinar', 100),
      aporte('D1', 'cocinar', 100),
      aporte('D2', 'planificar', 50),
    ]);
    expect(resultado.aportes?.length).toBe(2);
    expect(resultado.cantidades).toEqual([{ cantidad: 150, unidad: 'g', estado: 'no_aplica' }]);
    // Sin aportes quita los tres campos
    const vacio = itemConAportes(resultado, []);
    expect(Object.keys(vacio).sort()).toEqual(['categoria', 'comidas', 'estado', 'nombre']);
  });
});

describe('V6 aportes por preparación: fusión de alimentos renombrados', () => {
  const nombresPara = (nuevo: string) =>
    RENOMBRES.filter((r) => r.nombreNuevo === nuevo).map((r) => r.nombreAnterior);

  function base(nombre: string, extra: Partial<ItemLista> = {}): ItemLista {
    return {
      nombre,
      categoria: 'Lácteos',
      estado: 'comprar',
      comidas: ['Desayuno'],
      ...extra,
    };
  }

  it('T28. Los datos tienen al menos un nombre nuevo que reúne dos nombres anteriores', () => {
    expect(nombresPara('Queso cremoso')).toEqual(['Queso fresco', 'Queso']);
    expect(nombresPara('Pollo')).toEqual(['Pechuga de pollo', 'Pollo o pavo']);
  });

  it('T29. Al fusionar ítems con aportes se conservan todos los aportes y los totales se derivan de ellos', () => {
    const a = itemConAportes(base('Queso fresco'), [aporte('D1', 'planificar', 40)]);
    const b = itemConAportes(base('Queso', { comidas: ['Almuerzo'] }), [aporte('A2', 'planificar', 50)]);
    const c = itemConAportes(base('Queso cremoso', { comidas: ['Cena'] }), [aporte('C3', 'cocinar', 60)]);

    const { lista } = migrarNombresGuardados([a, b, c], []);
    expect(lista).toHaveLength(1);
    const fusionado = lista[0];
    expect(fusionado.nombre).toBe('Queso cremoso');
    expect(fusionado.comidas).toEqual(['Desayuno', 'Almuerzo', 'Cena']);
    expect(fusionado.aportes?.map((x) => `${x.origen}:${x.codigo}`)).toEqual([
      'planificar:A2',
      'cocinar:C3',
      'planificar:D1',
    ]);
    expect(fusionado.cantidades).toEqual([{ cantidad: 150, unidad: 'g', estado: 'no_aplica' }]);
    expect(totalesCoinciden(fusionado)).toBe(true);
  });

  it('T30. Si dos ítems fusionados traen el mismo aporte, se suman sus cantidades y queda un solo aporte', () => {
    const a = itemConAportes(base('Pechuga de pollo', { categoria: 'Carnes y huevos' }), [
      aporte('C9', 'planificar', 100),
    ]);
    const b = itemConAportes(base('Pollo o pavo', { categoria: 'Carnes y huevos' }), [
      aporte('C9', 'planificar', null, true),
    ]);
    const { lista } = migrarNombresGuardados([a, b], []);
    expect(lista).toHaveLength(1);
    expect(lista[0].nombre).toBe('Pollo');
    expect(lista[0].aportes).toEqual([aporte('C9', 'planificar', 100, true)]);
    expect(lista[0].cantidades).toEqual([{ cantidad: 100, unidad: 'g', estado: 'no_aplica' }]);
    expect(lista[0].preparacionesSinCantidad).toBe(1);
  });

  it('T31. Las unidades y estados distintos no se mezclan al fusionar', () => {
    const lineaCocido = { cantidad: 100, unidad: 'g' as const, estado: 'cocido' as const };
    const lineaSeco = { cantidad: 40, unidad: 'g' as const, estado: 'seco' as const };
    const a = itemConAportes(base('Pechuga de pollo', { categoria: 'Carnes y huevos' }), [
      { codigo: 'C9', origen: 'planificar', cantidades: [lineaCocido], sinCantidad: false },
    ]);
    const b = itemConAportes(base('Pollo o pavo', { categoria: 'Carnes y huevos' }), [
      { codigo: 'A1', origen: 'planificar', cantidades: [lineaSeco], sinCantidad: false },
    ]);
    const { lista } = migrarNombresGuardados([a, b], []);
    expect(lista[0].cantidades).toEqual([lineaSeco, lineaCocido]);
  });

  it('T32. Sin aportes (solo totales) la fusión suma las cantidades y las preparaciones sin cantidad', () => {
    const a = base('Queso fresco', {
      cantidades: [{ cantidad: 40, unidad: 'g', estado: 'no_aplica' }],
      preparacionesSinCantidad: 1,
    });
    const b = base('Queso', {
      cantidades: [{ cantidad: 60, unidad: 'g', estado: 'no_aplica' }],
      preparacionesSinCantidad: 2,
    });
    const { lista } = migrarNombresGuardados([a, b], []);
    expect(lista).toHaveLength(1);
    expect(lista[0].cantidades).toEqual([{ cantidad: 100, unidad: 'g', estado: 'no_aplica' }]);
    expect(lista[0].preparacionesSinCantidad).toBe(3);
    expect(lista[0].aportes).toBeUndefined();
  });

  it('T33. Si solo uno de los ítems fusionados tiene cantidades, no se pierden', () => {
    const conDatos = itemConAportes(base('Queso fresco'), [aporte('D1', 'planificar', 40)]);
    const sinDatos = base('Queso');
    const { lista } = migrarNombresGuardados([sinDatos, conDatos], []);
    expect(lista).toHaveLength(1);
    expect(lista[0].aportes).toEqual(conDatos.aportes);
    expect(lista[0].cantidades).toEqual(conDatos.cantidades);
  });

  it('T34. Fusionar ítems sin información de cantidad no agrega campos', () => {
    const { lista } = migrarNombresGuardados([base('Queso fresco'), base('Queso')], []);
    expect(Object.keys(lista[0]).sort()).toEqual(['categoria', 'comidas', 'estado', 'nombre']);
  });

  it('T35. Migrar dos veces da el mismo resultado', () => {
    const a = itemConAportes(base('Queso fresco'), [aporte('D1', 'planificar', 40)]);
    const b = itemConAportes(base('Queso'), [aporte('A2', 'planificar', 50)]);
    const una = migrarNombresGuardados([a, b], []);
    const dos = migrarNombresGuardados(una.lista, una.alimentosEnCasa);
    expect(dos).toEqual(una);
  });
});

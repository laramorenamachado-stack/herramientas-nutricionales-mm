import { describe, expect, it, vi } from 'vitest';

// V6 integral. Escenario explícito: las ocho banderas de V6 encendidas, fotos nuevas apagadas, una porción por preparación.
// Estas pruebas no leen el estado real de flags.ts: el estado real se valida en configuracionDespliegue.test.ts.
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
  COMIDAS_ORDEN,
  cumpleEnfoques,
  obtenerAlimentoInfo,
  obtenerEtiquetasMarcas,
  resolverAlimentosPreparacion,
} from '../data/datosNutricion';
import { ESTADO_GLUTEN } from '../data/v6/alimentosV6';
import { MARCAS_V6 } from '../data/v6/marcasV6';
import { VARIANTES_V6 } from '../data/v6/variantesV6';
import { describirCantidadItem, textoCantidadParaCopiar } from '../lib/cantidadesLista';
import { estadoGlutenIngrediente, evaluarPreparacion } from '../lib/etiquetas';
import {
  agregarFaltantesConAportes,
  alternarEstadoItemLista,
  alternarMarcaCompra,
  generarListaDesdePlanificar,
  itemsListaCompra,
} from '../lib/lista';
import { datosGraficoCircular, leyendaNutricion } from '../lib/nutricion';
import { esMiListaValida } from '../lib/almacenamiento';
import { textoPendientes } from '../lib/pendientes';
import { migrarNombresGuardados } from '../lib/renombres';
import {
  clasificarProductosSinTACC,
  nombreEfectivoPreparacion,
  sustitucionesSinTACC,
} from '../lib/presentacion';
import { ACTIVAS_APROBADAS, ORDEN_ACTIVACION } from './helpers/banderas';
import type { Enfoque } from '../types';

const CATALOGO = obtenerCatalogoActivo();
const BASE_ENFOQUES: Enfoque[] = ['Vegetariano', 'Proteico', 'Sin TACC'];

function combinaciones(): Enfoque[][] {
  const resultado: Enfoque[][] = [];
  for (let mascara = 0; mascara < 1 << BASE_ENFOQUES.length; mascara += 1) {
    resultado.push(BASE_ENFOQUES.filter((_, i) => (mascara & (1 << i)) !== 0));
  }
  return resultado;
}

const estadoDe = (nombre: string) => estadoGlutenIngrediente(nombre, ESTADO_GLUTEN, MARCAS_V6);

describe('V6 integral: activación y helper de activación progresiva', () => {
  it('J1. El helper aprueba las ocho banderas de V6 en el orden de activación y ninguna de V7', () => {
    expect([...ACTIVAS_APROBADAS]).toEqual([...ORDEN_ACTIVACION]);
    expect(ACTIVAS_APROBADAS).toHaveLength(8);
    expect(ACTIVAS_APROBADAS).not.toContain('USAR_FOTOS_NUEVAS');
  });

  it('J2. El catálogo activo tiene 71 preparaciones y 15 variantes Sin TACC, repartidas en los cuatro momentos', () => {
    expect(CATALOGO).toHaveLength(71);
    expect(VARIANTES_V6).toHaveLength(15);
    expect(new Set(CATALOGO.map((p) => p.codigo)).size).toBe(71);
    expect(CATALOGO.filter((p) => p.comida === 'Desayuno')).toHaveLength(16);
    expect(CATALOGO.filter((p) => p.comida === 'Almuerzo')).toHaveLength(19);
    expect(CATALOGO.filter((p) => p.comida === 'Merienda')).toHaveLength(16);
    expect(CATALOGO.filter((p) => p.comida === 'Cena')).toHaveLength(20);
  });
});

describe('V6 integral: etiquetas de las 71 preparaciones y sus 15 variantes', () => {
  it('J3. En las 71 preparaciones y las 8 combinaciones de enfoques las etiquetas siguen los criterios aprobados', () => {
    let revisadas = 0;
    for (const prep of CATALOGO) {
      for (const enfoques of combinaciones()) {
        const evaluacion = evaluarPreparacion(prep, enfoques);
        const etiquetas = obtenerEtiquetasMarcas(prep, enfoques);
        const clave = `${prep.codigo} [${enfoques.join('+')}]`;
        expect(etiquetas.includes('Proteico'), `${clave} Proteico`).toBe(evaluacion.proteico === 'si');
        expect(etiquetas.includes('Vegetariano'), `${clave} Vegetariano`).toBe(evaluacion.vegetariano === 'si');
        // UX-10. Tres resultados posibles según los ingredientes efectivos: Sin TACC, Adaptable a Sin TACC o sin etiqueta.
        const conVariante = evaluarPreparacion(prep, [...enfoques.filter((e) => e !== 'Sin TACC'), 'Sin TACC']);
        expect(etiquetas.includes('Sin TACC'), `${clave} Sin TACC`).toBe(evaluacion.aptitudSinTACC !== 'no_apto');
        expect(etiquetas.includes('Adaptable a Sin TACC'), `${clave} Adaptable`).toBe(
          evaluacion.aptitudSinTACC === 'no_apto' &&
            !evaluacion.usaVariante &&
            conVariante.usaVariante &&
            conVariante.aptitudSinTACC !== 'no_apto'
        );
        expect(
          etiquetas.includes('Sin TACC') && etiquetas.includes('Adaptable a Sin TACC'),
          `${clave} no combina Sin TACC con Adaptable`
        ).toBe(false);
        expect(etiquetas.length, clave).toBeLessThanOrEqual(3);
        for (const etiqueta of etiquetas) {
          expect(['Proteico', 'Sin TACC', 'Adaptable a Sin TACC', 'Vegetariano'], clave).toContain(etiqueta);
          expect(etiqueta).not.toMatch(/confirmar/i);
        }
        revisadas += 1;
      }
    }
    expect(revisadas).toBe(71 * 8);
  });

  it('J4. Proteico exige al menos 25 g de proteínas por porción y Vegetariano excluye carnes y pescados', () => {
    for (const prep of CATALOGO) {
      for (const enfoques of [[], ['Sin TACC']] as Enfoque[][]) {
        const evaluacion = evaluarPreparacion(prep, enfoques);
        const proteinas = evaluacion.nutricion.valores.proteinas_g;
        if (evaluacion.proteico === 'si') {
          expect(proteinas, `${prep.codigo} proteína`).not.toBeNull();
          expect(proteinas as number, `${prep.codigo} proteína`).toBeGreaterThanOrEqual(25);
        }
        if (proteinas !== null && evaluacion.nutricion.incompletosProteina.length === 0 && proteinas < 25) {
          expect(evaluacion.proteico, `${prep.codigo} bajo el umbral`).toBe('no');
        }
        const conCarne = evaluacion.alimentosEfectivos.some((a) =>
          /carne|pollo|atún|merluza|jamón|bife|pescado|salmón/i.test(a)
        );
        if (conCarne) expect(evaluacion.vegetariano, `${prep.codigo} con carne`).toBe('no');
      }
    }
  });

  it('J5. Las preparaciones no aptas Sin TACC no se ofrecen con ese enfoque y la clasificación condicional interna no se convierte en apta', () => {
    const noAptas = CATALOGO.filter((p) => evaluarPreparacion(p, ['Sin TACC']).aptitudSinTACC === 'no_apto');
    expect(noAptas.map((p) => p.codigo).sort()).toEqual(['A8', 'C12', 'M9']); // V7: M9 suma avena
    for (const prep of noAptas) {
      expect(cumpleEnfoques(prep, ['Sin TACC']), prep.codigo).toBe(false);
    }
    for (const prep of CATALOGO) {
      const evaluacion = evaluarPreparacion(prep, ['Sin TACC']);
      // UX-10. La etiqueta pública es Sin TACC, pero la clasificación interna sigue siendo condicional: nunca pasa a apto por la etiqueta.
      if (evaluacion.aptitudSinTACC === 'condicional') {
        expect(obtenerEtiquetasMarcas(prep, ['Sin TACC'])).toContain('Sin TACC');
        expect(evaluarPreparacion(prep, ['Sin TACC']).aptitudSinTACC).toBe('condicional');
      }
    }
    // Una preparación sin gluten con productos envasados lleva Sin TACC, sin Adaptable. La clasificación interna sigue condicional.
    const condicional = CATALOGO.find((p) => p.codigo === 'M4')!;
    const sinEnfoque = obtenerEtiquetasMarcas(condicional, []);
    expect(sinEnfoque).toContain('Sin TACC');
    expect(sinEnfoque).not.toContain('Adaptable a Sin TACC');
    expect(evaluarPreparacion(condicional, []).aptitudSinTACC).toBe('condicional');
  });

  it('J6. Para las 8 combinaciones y los 4 momentos hay al menos 5 preparaciones disponibles', () => {
    for (const enfoques of combinaciones()) {
      for (const comida of COMIDAS_ORDEN) {
        const opciones = CATALOGO.filter((p) => p.comida === comida && cumpleEnfoques(p, enfoques));
        expect(opciones.length, `${comida} [${enfoques.join('+')}]`).toBeGreaterThanOrEqual(5);
      }
    }
  });
});

describe('V6 integral: adaptaciones Sin TACC', () => {
  it('J7. Cada una de las 15 variantes reemplaza exactamente un ingrediente original por un sustituto aprobado', () => {
    const pares: Record<string, string> = {};
    for (const variante of VARIANTES_V6) {
      const prep = CATALOGO.find((p) => p.codigo === variante.codigoBase)!;
      const evaluacion = evaluarPreparacion(prep, ['Sin TACC']);
      expect(evaluacion.usaVariante, variante.codigoBase).toBe(true);
      const sustituciones = sustitucionesSinTACC(prep.alimentos, evaluacion.alimentosEfectivos);
      expect(sustituciones, variante.codigoBase).toHaveLength(1);
      const [{ original, sustituto }] = sustituciones;
      expect(prep.alimentos, variante.codigoBase).toContain(original);
      expect(prep.alimentos, variante.codigoBase).not.toContain(sustituto);
      expect(variante.alimentos, variante.codigoBase).toContain(sustituto);
      expect(variante.alimentos, variante.codigoBase).not.toContain(original);
      pares[variante.codigoBase] = `${original} → ${sustituto}`;
      // Los ingredientes efectivos son los de la variante y no incluyen al original
      expect(evaluacion.ingredientesEfectivos.map((i) => i.alimento).sort(), variante.codigoBase).toEqual(
        [...evaluacion.alimentosEfectivos].sort()
      );
      expect(evaluacion.alimentosEfectivos, variante.codigoBase).not.toContain(original);
    }
    expect(pares.D3).toBe('Pan integral → Pan sin TACC');
    expect(pares.D4).toBe('Avena → Harina de arroz');
    expect(pares.D1).toBe('Fajita → Tortilla sin TACC');
    expect(Object.keys(pares)).toHaveLength(15);
  });

  it('J8. Sin elegir Sin TACC no hay sustituciones y el título y los alimentos son los de la preparación base', () => {
    for (const variante of VARIANTES_V6) {
      const prep = CATALOGO.find((p) => p.codigo === variante.codigoBase)!;
      const evaluacion = evaluarPreparacion(prep, []);
      expect(evaluacion.usaVariante, variante.codigoBase).toBe(false);
      expect(sustitucionesSinTACC(prep.alimentos, evaluacion.alimentosEfectivos)).toEqual([]);
      expect(nombreEfectivoPreparacion(prep, [])).toBe(prep.nombre);
      expect(resolverAlimentosPreparacion(prep, []).some((a) => a.esSustitutoSinTACC)).toBe(false);
    }
  });

  it('J9. sustitucionesSinTACC no inventa nada: sin cambios o con un solo lado vacío devuelve vacío y agrupa si no coinciden las cantidades', () => {
    expect(sustitucionesSinTACC(['A', 'B'], ['A', 'B'])).toEqual([]);
    expect(sustitucionesSinTACC(['A', 'B'], ['A'])).toEqual([]);
    expect(sustitucionesSinTACC(['A'], ['A', 'B'])).toEqual([]);
    expect(sustitucionesSinTACC(['Pan integral', 'Leche'], ['Pan sin TACC', 'Leche'])).toEqual([
      { original: 'Pan integral', sustituto: 'Pan sin TACC' },
    ]);
    expect(sustitucionesSinTACC(['X', 'Y', 'Z'], ['W', 'Z'])).toEqual([{ original: 'X y Y', sustituto: 'W' }]);
  });

  it('J10. En las preparaciones condicionales cada alimento efectivo se clasifica como a verificar o sin verificación, sin solaparse', () => {
    let condicionales = 0;
    for (const prep of CATALOGO) {
      const evaluacion = evaluarPreparacion(prep, ['Sin TACC']);
      if (evaluacion.aptitudSinTACC !== 'condicional') continue;
      condicionales += 1;
      const { aVerificar, sinVerificacion } = clasificarProductosSinTACC(evaluacion.alimentosEfectivos, estadoDe);
      expect(aVerificar.length, prep.codigo).toBeGreaterThan(0);
      for (const alimento of aVerificar) expect(sinVerificacion, prep.codigo).not.toContain(alimento);
      expect([...aVerificar, ...sinVerificacion].sort(), prep.codigo).toEqual(
        [...new Set(evaluacion.alimentosEfectivos)].sort()
      );
      for (const alimento of sinVerificacion) expect(estadoDe(alimento)).toBe('natural');
    }
    expect(condicionales).toBe(64);
  });

  it('J11. Yogur alto en proteínas con frutas frescas: los envasados se verifican y las frutas frescas quedan aparte', () => {
    const prep = CATALOGO.find((p) => p.codigo === 'M4')!;
    const evaluacion = evaluarPreparacion(prep, ['Sin TACC']);
    expect(evaluacion.usaVariante).toBe(false);
    expect(sustitucionesSinTACC(prep.alimentos, evaluacion.alimentosEfectivos)).toEqual([]);
    expect(clasificarProductosSinTACC(evaluacion.alimentosEfectivos, estadoDe)).toEqual({
      aVerificar: ['Yogur alto en proteínas', 'Pasta de maní sin azúcar'],
      sinVerificacion: ['Frutilla', 'Banana'],
    });
  });

  it('J12. Ningún alimento con gluten se clasifica como sin verificación', () => {
    const clasificacion = clasificarProductosSinTACC(['Harina integral', 'Rebozador', 'Banana'], estadoDe);
    expect(clasificacion.aVerificar).toEqual([]);
    expect(clasificacion.sinVerificacion).toEqual(['Banana']);
  });
});

describe('V6 integral: información nutricional', () => {
  it('J13. Un dato faltante no se presenta como cero y la leyenda declara los alimentos incompletos', () => {
    for (const prep of CATALOGO) {
      for (const enfoques of [[], ['Sin TACC']] as Enfoque[][]) {
        const { nutricion } = evaluarPreparacion(prep, enfoques);
        if (!nutricion.hayDatos) {
          expect(Object.values(nutricion.valores), prep.codigo).toEqual([null, null, null, null]);
        }
        for (const valor of Object.values(nutricion.valores)) {
          if (valor !== null) expect(Number.isFinite(valor), prep.codigo).toBe(true);
        }
        if (nutricion.incompletos.length > 0) {
          const leyenda = leyendaNutricion(nutricion);
          for (const alimento of nutricion.incompletos) expect(leyenda, prep.codigo).toContain(alimento);
        } else {
          expect(leyendaNutricion(nutricion)).toBe('Valores aproximados calculados con los datos disponibles.');
        }
      }
    }
  });

  it('J14. El gráfico de distribución energética suma 100 por ciento cuando hay datos de macronutrientes', () => {
    let conGrafico = 0;
    for (const prep of CATALOGO) {
      const { nutricion } = evaluarPreparacion(prep, []);
      const grafico = datosGraficoCircular(nutricion);
      if (!grafico) continue;
      conGrafico += 1;
      expect(grafico.proteinasPct + grafico.hidratosPct + grafico.grasasPct, prep.codigo).toBeGreaterThanOrEqual(99.9);
      expect(grafico.proteinasPct + grafico.hidratosPct + grafico.grasasPct, prep.codigo).toBeLessThanOrEqual(100.1);
    }
    expect(conGrafico).toBeGreaterThan(0);
  });
});

describe('V6 integral: lista de compras, cantidades y Copiar pendientes', () => {
  const todas = CATALOGO.map((p) => p.codigo);

  it('J15. La lista generada con Sin TACC contiene los alimentos de la variante y no los originales sustituidos', () => {
    for (const variante of VARIANTES_V6) {
      const prep = CATALOGO.find((p) => p.codigo === variante.codigoBase)!;
      const lista = generarListaDesdePlanificar({
        preparacionesElegidas: [prep.codigo],
        comidasElegidas: [prep.comida],
        enfoques: ['Sin TACC'],
        alimentosEnCasa: [],
        listaActual: [],
        calcularCantidades: true,
      });
      const nombres = lista.map((i) => i.nombre).sort();
      expect(nombres, prep.codigo).toEqual([...new Set(variante.alimentos)].sort());
      const [{ original }] = sustitucionesSinTACC(prep.alimentos, variante.alimentos);
      expect(nombres, prep.codigo).not.toContain(original);
      for (const item of lista) expect(describirCantidadItem(item), `${prep.codigo} ${item.nombre}`).not.toBeNull();
    }
  });

  it('J16. En las 71 preparaciones, con y sin Sin TACC, la lista tiene los alimentos efectivos, categoría y cantidades por aporte', () => {
    for (const prep of CATALOGO) {
      for (const enfoques of [[], ['Sin TACC']] as Enfoque[][]) {
        if (!cumpleEnfoques(prep, enfoques)) continue;
        const lista = generarListaDesdePlanificar({
          preparacionesElegidas: [prep.codigo],
          comidasElegidas: [prep.comida],
          enfoques,
          alimentosEnCasa: [],
          listaActual: [],
          calcularCantidades: true,
        });
        const esperados = [...new Set(resolverAlimentosPreparacion(prep, enfoques).map((a) => a.nombre))].sort();
        expect(lista.map((i) => i.nombre).sort(), `${prep.codigo} [${enfoques.join('+')}]`).toEqual(esperados);
        for (const item of lista) {
          expect(item.estado).toBe('comprar');
          expect(item.comidas).toEqual([prep.comida]);
          expect(item.aportes?.length, `${prep.codigo} ${item.nombre}`).toBe(1);
        }
      }
    }
  });

  it('J17. Elegir las 71 preparaciones no duplica alimentos y regenerar la lista conserva estados, marcas y cantidades', () => {
    const comidas = [...COMIDAS_ORDEN];
    const primera = generarListaDesdePlanificar({
      preparacionesElegidas: todas,
      comidasElegidas: comidas,
      enfoques: [],
      alimentosEnCasa: ['Huevo'],
      listaActual: [],
      calcularCantidades: true,
    });
    const nombres = primera.map((i) => i.nombre);
    expect(new Set(nombres).size).toBe(nombres.length);
    expect(primera.find((i) => i.nombre === 'Huevo')?.estado).toBe('tengo');

    // La persona marca un pendiente comprando y pasa otro a Ya lo tengo desde la vista general
    const pendientes = primera.filter((i) => i.estado === 'comprar');
    let lista = alternarMarcaCompra(primera, pendientes[0].nombre);
    lista = alternarEstadoItemLista(lista, pendientes[1].nombre);

    const regenerada = generarListaDesdePlanificar({
      preparacionesElegidas: todas,
      comidasElegidas: comidas,
      enfoques: [],
      alimentosEnCasa: ['Huevo'],
      listaActual: lista,
      calcularCantidades: true,
    });
    expect(regenerada).toEqual(lista);
    expect(regenerada.find((i) => i.nombre === pendientes[0].nombre)?.marcadoEnCompra).toBe(true);
    expect(regenerada.find((i) => i.nombre === pendientes[1].nombre)?.estado).toBe('tengo');
  });

  it('J18. Planificar y Cocinar no duplican la cantidad de una misma preparación', () => {
    for (const prep of CATALOGO) {
      const desdePlanificar = generarListaDesdePlanificar({
        preparacionesElegidas: [prep.codigo],
        comidasElegidas: [prep.comida],
        enfoques: [],
        alimentosEnCasa: [],
        listaActual: [],
        calcularCantidades: true,
      });
      const conCocinar = agregarFaltantesConAportes({
        listaActual: desdePlanificar,
        faltantes: desdePlanificar.map((i) => i.nombre),
        alimentosEnCasa: [],
        codigoPreparacion: prep.codigo,
        enfoques: [],
      });
      expect(conCocinar, prep.codigo).toEqual(desdePlanificar);
    }
  });

  it('J19. Copiar pendientes copia solo lo pendiente de la lista efectiva, con cantidades y sin categorías, tachados ni momentos', () => {
    const lista = generarListaDesdePlanificar({
      preparacionesElegidas: todas,
      comidasElegidas: [...COMIDAS_ORDEN],
      enfoques: [],
      alimentosEnCasa: ['Huevo', 'Banana'],
      listaActual: [],
      calcularCantidades: true,
    });
    const marcada = alternarMarcaCompra(lista, lista.find((i) => i.estado === 'comprar')!.nombre);
    const texto = textoPendientes(marcada, { incluirCantidades: true });
    const lineas = texto.split('\n');
    const esperadas = marcada.filter((i) => i.estado === 'comprar');
    expect(lineas).toHaveLength(esperadas.length);
    esperadas.forEach((item, i) => {
      const cantidad = textoCantidadParaCopiar(item);
      expect(lineas[i]).toBe(cantidad ? `- ${item.nombre}: ${cantidad}` : `- ${item.nombre}`);
    });
    // No incluye marcados, disponibles ni categorías ni momentos de comida
    for (const item of marcada.filter((i) => i.estado === 'tengo')) expect(lineas.join('\n')).not.toContain(`- ${item.nombre}`);
    for (const comida of COMIDAS_ORDEN) expect(texto).not.toContain(comida);
    for (const item of marcada) expect(texto).not.toContain(item.categoria);
    // Todo lo copiado está en la lista de compra efectiva
    const enCompra = new Set(itemsListaCompra(marcada).map((i) => i.nombre));
    for (const item of esperadas) expect(enCompra.has(item.nombre)).toBe(true);
  });

  it('J20. Una lista guardada con el formato anterior sigue siendo válida, se migra a los nombres actuales y se regenera sin perder sus ítems', () => {
    const categoria = obtenerAlimentoInfo('Huevo').categoria;
    const guardada = [
      { nombre: 'Queso fresco', categoria, estado: 'comprar', comidas: ['Desayuno'], cantidad: 2, unidad: 'u' },
      { nombre: 'Huevo', categoria, estado: 'tengo', comidas: ['Almuerzo'] },
      { nombre: 'Alimento escrito a mano', categoria: 'Otros', estado: 'comprar', comidas: [] },
    ];
    expect(esMiListaValida(guardada)).toBe(true);
    const { lista } = migrarNombresGuardados(guardada as never, []);
    expect(lista.map((i) => i.nombre)).toEqual(['Queso cremoso', 'Huevo', 'Alimento escrito a mano']);
    const regenerada = generarListaDesdePlanificar({
      preparacionesElegidas: ['D3'],
      comidasElegidas: [...COMIDAS_ORDEN],
      enfoques: [],
      alimentosEnCasa: [],
      listaActual: lista,
      calcularCantidades: true,
    });
    const huevo = regenerada.find((i) => i.nombre === 'Huevo')!;
    expect(huevo.estado).toBe('tengo');
    expect(regenerada.find((i) => i.nombre === 'Alimento escrito a mano')).toBeDefined();
    expect(new Set(regenerada.map((i) => i.nombre)).size).toBe(regenerada.length);
  });

  it('J21. Un ítem agregado a mano conserva su estado y sus marcas al regenerar con las cantidades activas', () => {
    const base = generarListaDesdePlanificar({
      preparacionesElegidas: ['D3'],
      comidasElegidas: ['Desayuno'],
      enfoques: [],
      alimentosEnCasa: [],
      listaActual: [],
      calcularCantidades: true,
    });
    const manual = {
      nombre: 'Banana',
      categoria: obtenerAlimentoInfo('Banana').categoria,
      estado: 'comprar' as const,
      comidas: [],
      manual: true,
    };
    const conManual = [...base, manual];
    const marcada = alternarMarcaCompra(conManual, 'Banana');
    const regenerada = generarListaDesdePlanificar({
      preparacionesElegidas: ['D3'],
      comidasElegidas: ['Desayuno'],
      enfoques: [],
      alimentosEnCasa: [],
      listaActual: marcada,
      calcularCantidades: true,
    });
    expect(regenerada.find((i) => i.nombre === 'Banana')).toMatchObject({ estado: 'tengo', marcadoEnCompra: true, manual: true });
  });
});

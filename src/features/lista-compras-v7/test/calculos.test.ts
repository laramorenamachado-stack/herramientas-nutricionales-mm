import { describe, expect, it } from 'vitest';
import {
  escalarPorComensales,
  formatearCantidad,
  sumarIngredientes,
} from '../lib/cantidades';
import {
  clasificarProteico,
  clasificarVegetariano,
} from '../lib/etiquetas';
import {
  calcularNutricionAproximada,
  datosGraficoCircular,
  type ResultadoNutricion,
} from '../lib/nutricion';
import { convertirPorRendimiento } from '../lib/rendimientos';
import type { Composicion, IngredienteDetalle } from '../types';

// Todos los datos de prueba en este archivo son ficticios (FIXTURE).

describe('cantidades, rendimientos, etiquetas y nutrición (FIXTURE)', () => {
  it('1. Dos ingredientes de 5 ml de aceite suman 10 ml en una sola línea', () => {
    const items: IngredienteDetalle[] = [
      {
        alimento: 'FIXTURE Aceite',
        cantidad: 5,
        unidad: 'ml',
        estado: 'no_aplica',
      },
      {
        alimento: 'FIXTURE Aceite',
        cantidad: 5,
        unidad: 'ml',
        estado: 'no_aplica',
      },
    ];

    const resultado = sumarIngredientes(items);
    expect(resultado).toHaveLength(1);
    expect(resultado[0]).toMatchObject({
      alimento: 'FIXTURE Aceite',
      cantidad: 10,
      unidad: 'ml',
      estado: 'no_aplica',
    });
  });

  it('2. g y ml del mismo alimento quedan en líneas separadas', () => {
    const items: IngredienteDetalle[] = [
      {
        alimento: 'FIXTURE Yogur',
        cantidad: 100,
        unidad: 'g',
        estado: 'no_aplica',
      },
      {
        alimento: 'FIXTURE Yogur',
        cantidad: 50,
        unidad: 'ml',
        estado: 'no_aplica',
      },
    ];

    const resultado = sumarIngredientes(items);
    expect(resultado).toHaveLength(2);
    expect(resultado.map((r) => r.unidad)).toEqual(['g', 'ml']);
  });

  it('3. Cocido y crudo del mismo alimento quedan separados sin rendimiento', () => {
    const items: IngredienteDetalle[] = [
      {
        alimento: 'FIXTURE Arroz',
        cantidad: 60,
        unidad: 'g',
        estado: 'crudo',
      },
      {
        alimento: 'FIXTURE Arroz',
        cantidad: 150,
        unidad: 'g',
        estado: 'cocido',
      },
    ];

    const resultado = sumarIngredientes(items);
    expect(resultado).toHaveLength(2);
    expect(resultado.map((r) => r.estado)).toEqual(['crudo', 'cocido']);
  });

  it('4. Escalar a 3 comensales multiplica cantidades por 3 y deja intacta la nutrición aproximada por porción', () => {
    const ingredientesPorPorcion: IngredienteDetalle[] = [
      {
        alimento: 'FIXTURE Avena',
        cantidad: 40,
        unidad: 'g',
        estado: 'seco',
        referenciaComposicion: 'fixture avena',
      },
      {
        alimento: 'FIXTURE Yogur',
        cantidad: 150,
        unidad: 'g',
        estado: 'no_aplica',
        referenciaComposicion: 'fixture yogur',
      },
    ];

    const tablaFixture: Record<string, Composicion> = {
      'fixture avena': {
        alimento: 'FIXTURE Avena',
        referencia: 'fixture avena',
        base: 'por100g',
        energia_kcal: 380,
        proteinas_g: 13,
        hidratos_g: 66,
        grasas_g: 7,
        fuente: 'FIXTURE',
        revisada: true,
      },
      'fixture yogur': {
        alimento: 'FIXTURE Yogur',
        referencia: 'fixture yogur',
        base: 'por100g',
        energia_kcal: 76,
        proteinas_g: 8.57,
        hidratos_g: 8,
        grasas_g: 1.09,
        fuente: 'FIXTURE',
        revisada: true,
      },
    };

    const nutricionAntes = calcularNutricionAproximada(
      ingredientesPorPorcion,
      tablaFixture,
      {},
      {}
    );
    const escalados = escalarPorComensales(ingredientesPorPorcion, 3);
    const nutricionDespues = calcularNutricionAproximada(
      ingredientesPorPorcion,
      tablaFixture,
      {},
      {}
    );

    expect(escalados.map((i) => i.cantidad)).toEqual([120, 450]);
    expect(ingredientesPorPorcion.map((i) => i.cantidad)).toEqual([40, 150]);
    expect(nutricionDespues).toEqual(nutricionAntes);
  });

  it('5. Comensales 0, 1.5 y -1 se rechazan', () => {
    const items: IngredienteDetalle[] = [
      { alimento: 'FIXTURE Avena', cantidad: 50, unidad: 'g', estado: 'seco' },
    ];

    expect(() => escalarPorComensales(items, 0)).toThrow();
    expect(() => escalarPorComensales(items, 1.5)).toThrow();
    expect(() => escalarPorComensales(items, -1)).toThrow();
  });

  it('6. formatearCantidad nunca devuelve fracciones impropias como 3/2', () => {
    expect(formatearCantidad(1.5, 'u', 'Clara')).toBe('1 clara y media');
    expect(formatearCantidad(1.5, 'u', 'Huevo')).toBe('1 huevo y medio');
    expect(formatearCantidad(2, 'u', 'Huevo')).toBe('2 huevos');

    const casos = [0.5, 1.25, 1.5, 1.75, 2.5, 3.5];
    for (const c of casos) {
      const formateadoU = formatearCantidad(c, 'u');
      const formateadoG = formatearCantidad(c, 'g');
      expect(formateadoU).not.toMatch(/\b[3-9]\d*\/2\b/);
      expect(formateadoU).not.toMatch(/\b[5-9]\d*\/4\b/);
      expect(formateadoG).not.toContain('/2');
    }
  });

  it('7. convertirPorRendimiento devuelve null sin factor revisado', () => {
    expect(convertirPorRendimiento(100, null)).toBeNull();
    expect(convertirPorRendimiento(100, undefined)).toBeNull();
    expect(
      convertirPorRendimiento(100, { factor: 2.5, revisado: false })
    ).toBeNull();
    expect(
      convertirPorRendimiento(100, { factor: 2.5, revisado: true })
    ).toBe(250);
  });

  it('8. clasificarProteico devuelve indeterminado con dato null y respeta el umbral de 25 g', () => {
    expect(clasificarProteico(null)).toBe('indeterminado');
    expect(clasificarProteico(undefined)).toBe('indeterminado');
    expect(clasificarProteico(24.9)).toBe('no');
    expect(clasificarProteico(25)).toBe('si');
    expect(clasificarProteico(31)).toBe('si');
  });

  it('9. clasificarVegetariano V6: queso, ricota y yogur dan si, carne/pescado/gelatina_animal dan no y lista vacía da indeterminado', () => {
    expect(
      clasificarVegetariano([
        { alimento: 'FIXTURE Huevo' },
        { alimento: 'FIXTURE Frutilla' },
      ])
    ).toBe('si');
    expect(clasificarVegetariano([{ alimento: 'FIXTURE Queso' }])).toBe('si');
    expect(clasificarVegetariano([{ alimento: 'FIXTURE Ricota' }])).toBe('si');
    expect(clasificarVegetariano([{ alimento: 'FIXTURE Yogur' }])).toBe('si');
    expect(
      clasificarVegetariano([
        { alimento: 'FIXTURE Pollo', etiquetas: ['carne'] },
      ])
    ).toBe('no');
    expect(
      clasificarVegetariano([
        { alimento: 'FIXTURE Merluza', etiquetas: ['pescado'] },
      ])
    ).toBe('no');
    expect(
      clasificarVegetariano([
        { alimento: 'FIXTURE Gelatina', etiquetas: ['gelatina_animal'] },
      ])
    ).toBe('no');
    expect(clasificarVegetariano([])).toBe('indeterminado');
  });

  it('10. calcularNutricionAproximada suma los ingredientes disponibles, registra excluidos e incompletos e ignora revisada', () => {
    const ingredientes: IngredienteDetalle[] = [
      {
        alimento: 'FIXTURE Avena',
        cantidad: 50,
        unidad: 'g',
        estado: 'seco',
        referenciaComposicion: 'fixture avena',
      },
      {
        alimento: 'FIXTURE SinDato',
        cantidad: 20,
        unidad: 'g',
        estado: 'crudo',
      },
    ];
    const tabla: Record<string, Composicion> = {
      'fixture avena': {
        alimento: 'FIXTURE Avena',
        referencia: 'fixture avena',
        base: 'por100g',
        energia_kcal: 380,
        proteinas_g: 13,
        hidratos_g: 66,
        grasas_g: null,
        fuente: 'FIXTURE',
        revisada: false,
      },
    };

    const res = calcularNutricionAproximada(ingredientes, tabla, {}, {});
    expect(res.hayDatos).toBe(true);
    expect(res.valores).toEqual({
      energia_kcal: 190,
      proteinas_g: 6.5,
      hidratos_g: 33,
      grasas_g: null,
      // V6.1.2. Campos nuevos: sin fibra ni disponibles en las composiciones de prueba, quedan en null (nunca cero).
      fibra_g: null,
      hidratosDisponibles_g: null,
    });
    expect(res.excluidos).toEqual(['FIXTURE SinDato']);
    expect(res.incompletos).toEqual(['FIXTURE Avena', 'FIXTURE SinDato']);
    expect(res.incompletosProteina).toEqual(['FIXTURE SinDato']);
  });

  it('11. datosGraficoCircular devuelve null con resultado null o excluidos y porcentajes que suman 100 con macros disponibles', () => {
    expect(datosGraficoCircular(null)).toBeNull();

    const conExcluido: ResultadoNutricion = {
      valores: {
        energia_kcal: 350,
        proteinas_g: 25,
        hidratos_g: 40,
        grasas_g: 10,
      },
      incompletos: ['FIXTURE Agua'],
      excluidos: ['FIXTURE Agua'],
      incompletosProteina: ['FIXTURE Agua'],
      hayDatos: true,
    };
    expect(datosGraficoCircular(conExcluido)).toBeNull();

    const sinExcluidos: ResultadoNutricion = {
      valores: {
        energia_kcal: 350,
        proteinas_g: 25,
        hidratos_g: 40,
        grasas_g: 10,
        // V6.1.2. El gráfico exige la fibra completa.
        fibra_g: 8,
      },
      incompletos: [],
      excluidos: [],
      incompletosProteina: [],
      hayDatos: true,
    };
    const datos = datosGraficoCircular(sinExcluidos);

    expect(datos).not.toBeNull();
    const suma =
      (datos?.proteinasPct ?? 0) +
      (datos?.hidratosPct ?? 0) +
      (datos?.grasasPct ?? 0);
    expect(suma).toBe(100);
    // V6.1.2. Por gramos: 25 + 40 + 10 = 75 g. La fibra (8 g) es parte de los 40 g de hidratos.
    expect(datos?.hidratosPct).toBe((datos?.otrosHidratosPct ?? 0) + (datos?.fibraPct ?? 0));
    expect(datos?.proteinasPct).toBe(33);
  });

  it('28. Casos completos de clasificarVegetariano V6 sin verificación de cuajo ni gelificante (FIXTURE)', () => {
    expect(
      clasificarVegetariano([
        { alimento: 'FIXTURE Huevo' },
        { alimento: 'FIXTURE Frutilla' },
      ])
    ).toBe('si');
    expect(
      clasificarVegetariano([
        { alimento: 'FIXTURE Queso' },
        { alimento: 'FIXTURE Ricota' },
        { alimento: 'FIXTURE Yogur' },
      ])
    ).toBe('si');
    expect(
      clasificarVegetariano([
        { alimento: 'FIXTURE Leche' },
        { alimento: 'FIXTURE Queso' },
      ])
    ).toBe('si');
    expect(
      clasificarVegetariano([
        { alimento: 'FIXTURE Pollo', etiquetas: ['carne'] },
        { alimento: 'FIXTURE Queso' },
      ])
    ).toBe('no');
    expect(
      clasificarVegetariano([
        { alimento: 'FIXTURE Atún', etiquetas: ['pescado'] },
      ])
    ).toBe('no');
    expect(
      clasificarVegetariano([
        { alimento: 'FIXTURE Queso' },
        { alimento: 'FIXTURE Gelatina', etiquetas: ['gelatina_animal'] },
      ])
    ).toBe('no');
    expect(clasificarVegetariano([])).toBe('indeterminado');
  });

  it('29. Medida casera eliminada al sumar o escalar cuando cambia la cantidad, y conservada si no cambia', () => {
    const items: IngredienteDetalle[] = [
      {
        alimento: 'FIXTURE Aceite',
        cantidad: 5,
        unidad: 'ml',
        estado: 'no_aplica',
        medidaCasera: '1 cucharadita',
      },
      {
        alimento: 'FIXTURE Aceite',
        cantidad: 5,
        unidad: 'ml',
        estado: 'no_aplica',
        medidaCasera: '1 cucharadita',
      },
    ];

    const sumado = sumarIngredientes(items);
    expect(sumado).toHaveLength(1);
    expect(sumado[0].cantidad).toBe(10);
    expect(sumado[0].medidaCasera).toBeUndefined();

    const sinCambio = sumarIngredientes([items[0]]);
    expect(sinCambio[0].medidaCasera).toBe('1 cucharadita');

    const escaladoPor1 = escalarPorComensales([items[0]], 1);
    expect(escaladoPor1[0].medidaCasera).toBe('1 cucharadita');

    const escaladoPor2 = escalarPorComensales([items[0]], 2);
    expect(escaladoPor2[0].cantidad).toBe(10);
    expect(escaladoPor2[0].medidaCasera).toBeUndefined();
  });

  it('30. calcularNutricionAproximada convierte unidades u y ml con densidad y exige base por100g', () => {
    const tabla: Record<string, Composicion> = {
      'fixture bebida g': {
        alimento: 'FIXTURE Bebida',
        referencia: 'fixture bebida g',
        base: 'por100g',
        energia_kcal: 45,
        proteinas_g: 3,
        hidratos_g: 5,
        grasas_g: 1.5,
        fuente: 'FIXTURE',
        revisada: false,
      },
      'fixture bebida ml': {
        alimento: 'FIXTURE Bebida',
        referencia: 'fixture bebida ml',
        base: 'por100ml',
        energia_kcal: 45,
        proteinas_g: 3,
        hidratos_g: 5,
        grasas_g: 1.5,
        fuente: 'FIXTURE',
        revisada: true,
      },
      'fixture huevo': {
        alimento: 'FIXTURE Huevo',
        referencia: 'fixture huevo',
        base: 'por100g',
        energia_kcal: 150,
        proteinas_g: 12,
        hidratos_g: 0.5,
        grasas_g: 11,
        fuente: 'FIXTURE',
        revisada: true,
      },
    };

    const sinDensidad = calcularNutricionAproximada(
      [
        {
          alimento: 'FIXTURE Bebida',
          cantidad: 200,
          unidad: 'ml',
          estado: 'no_aplica',
          referenciaComposicion: 'fixture bebida g',
        },
      ],
      tabla,
      {},
      {}
    );
    expect(sinDensidad.hayDatos).toBe(false);
    expect(sinDensidad.excluidos).toEqual(['FIXTURE Bebida']);

    const baseMl = calcularNutricionAproximada(
      [
        {
          alimento: 'FIXTURE Bebida',
          cantidad: 200,
          unidad: 'g',
          estado: 'no_aplica',
          referenciaComposicion: 'fixture bebida ml',
        },
      ],
      tabla,
      {},
      {}
    );
    expect(baseMl.hayDatos).toBe(false);
    expect(baseMl.excluidos).toEqual(['FIXTURE Bebida']);

    const unidadYSinPeso = calcularNutricionAproximada(
      [
        {
          alimento: 'FIXTURE Bebida',
          cantidad: 1,
          unidad: 'u',
          estado: 'no_aplica',
          referenciaComposicion: 'fixture bebida g',
        },
      ],
      tabla,
      {},
      {}
    );
    expect(unidadYSinPeso.excluidos).toEqual(['FIXTURE Bebida']);

    const unidadConPeso = calcularNutricionAproximada(
      [
        {
          alimento: 'FIXTURE Huevo',
          cantidad: 2,
          unidad: 'u',
          estado: 'no_aplica',
          referenciaComposicion: 'fixture huevo',
        },
      ],
      tabla,
      { 'FIXTURE Huevo': 60 },
      {}
    );
    expect(unidadConPeso.hayDatos).toBe(true);
    expect(unidadConPeso.valores).toEqual({
      energia_kcal: 180,
      proteinas_g: 14.4,
      hidratos_g: 0.6,
      grasas_g: 13.2,
      fibra_g: null,
      hidratosDisponibles_g: null,
    });
    expect(unidadConPeso.excluidos).toEqual([]);
  });
});

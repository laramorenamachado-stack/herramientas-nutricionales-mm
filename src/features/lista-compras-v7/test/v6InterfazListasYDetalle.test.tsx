import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MARCAS_V6 } from '../data/v6/marcasV6';
import { filaDeIngrediente } from './helpers/filasIngrediente';

const FLAGS_BASE = {
  MOSTRAR_CANTIDADES_EN_DETALLE: false,
  MOSTRAR_CANTIDADES_EN_LISTA: false,
  MOSTRAR_COPIAR_PENDIENTES: false,
  MOSTRAR_MARCAS_REFERENCIA: false,
  MOSTRAR_NUTRICION_EN_DETALLE: false,
  USAR_CATALOGO_REVISION: false,
  MOSTRAR_ETIQUETAS_NUEVAS: false,
  USAR_VARIANTES_SIN_TACC: false,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1 as const,
};

// Fila de la lista de ingredientes del panel: el nombre en negrita y la cantidad exacta a la derecha.
function filaIngrediente(alimento: string, cantidad: string): HTMLElement {
  const li = screen
    .getAllByText(alimento, { selector: 'span' })
    .map((el) => el.closest('li'))
    .find((el): el is HTMLLIElement => el !== null && within(el).queryByText(cantidad) !== null);
  if (!li) throw new Error(`No hay fila de ${alimento} con ${cantidad}`);
  return li;
}

describe('V6 interfaz bajo banderas individuales: listas Sin TACC, detalle y marcas', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('N11. Con USAR_CATALOGO_REVISION, USAR_VARIANTES_SIN_TACC y MOSTRAR_ETIQUETAS_NUEVAS en true, Sin TACC ordena apto antes que condicional, muestra la etiqueta Adaptable solo en condicionales y no repite el aviso general en cada tarjeta', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      ...FLAGS_BASE,
      USAR_CATALOGO_REVISION: true,
      USAR_VARIANTES_SIN_TACC: true,
      MOSTRAR_ETIQUETAS_NUEVAS: true,
    }));

    const { FlujoPlanificar } = await import('../components/FlujoPlanificar');
    const { FlujoCocinar } = await import('../components/FlujoCocinar');
    const noop = () => {};

    // FlujoPlanificar etapa 3 en Almuerzo (A5 y A7 son apto, el resto condicionales)
    render(
      <FlujoPlanificar
        etapa={3}
        onCambiarEtapa={noop}
        enfoques={['Sin TACC']}
        onCambiarEnfoques={noop}
        comidasElegidas={['Almuerzo']}
        onCambiarComidas={noop}
        preparacionesElegidas={[]}
        onCambiarPreparaciones={noop}
        onGenerarLista={noop}
        onVolverInicio={noop}
      />
    );

    const articulosPlan = screen.getAllByRole('article');
    expect(articulosPlan.length).toBe(18);
    // Primeras dos tarjetas son A5 y A7 (apto)
    expect(articulosPlan[0]).toHaveTextContent('Sin TACC');
    expect(articulosPlan[0]).not.toHaveTextContent('Adaptable a Sin TACC');
    expect(articulosPlan[0]).not.toHaveTextContent(
      'Verificá los productos envasados antes de comprar'
    );
    expect(articulosPlan[1]).toHaveTextContent('Sin TACC');
    expect(articulosPlan[1]).not.toHaveTextContent('Adaptable a Sin TACC');

    // Tercer elemento en adelante es condicional. UX-10. Sin gluten en los ingredientes efectivos se rotula «Sin TACC»,
    // y con el enfoque elegido no queda ninguna «Adaptable» porque ya se usan las variantes aprobadas.
    expect(articulosPlan[2]).toHaveTextContent('Sin TACC');
    expect(articulosPlan[2]).not.toHaveTextContent('Adaptable a Sin TACC');
    // UX01. El aviso general se muestra una sola vez al elegir el enfoque. Las tarjetas ya no lo repiten.
    expect(articulosPlan[2]).not.toHaveTextContent(
      'Verificá los productos envasados antes de comprar'
    );
    expect(
      screen.queryAllByText(/Verificá los productos envasados antes de comprar/)
    ).toHaveLength(0);
    cleanup();

    // FlujoCocinar paso 3 con Sin TACC y alimentos para A5 (apto) y D1 variante (condicional)
    render(
      <FlujoCocinar
        paso={3}
        onCambiarPaso={noop}
        enfoques={['Sin TACC']}
        onCambiarEnfoques={noop}
        alimentosEnCasa={[
          'Carne vacuna (bife)',
          'Lechuga',
          'Tomate',
          'Zanahoria',
          'Tortilla sin TACC',
          'Huevo',
          'Queso Port Salut',
          'Espinaca',
        ]}
        onCambiarAlimentosEnCasa={noop}
        codigoDetalle={null}
        onSeleccionarDetalle={noop}
        onArmarListaFaltantes={noop}
        onVolverInicio={noop}
      />
    );

    const articulosCocinar = screen.getAllByRole('article');
    expect(articulosCocinar.length).toBeGreaterThanOrEqual(2);
    // A5 (apto) aparece antes que las condicionales en "Ya podés cocinar"
    expect(articulosCocinar[0]).toHaveTextContent('Sin TACC');
    expect(articulosCocinar[0]).not.toHaveTextContent('Adaptable a Sin TACC');
    expect(screen.getAllByText('Sin TACC').length).toBeGreaterThan(0);
    expect(screen.queryAllByText('Adaptable a Sin TACC')).toHaveLength(0);
    expect(
      screen.queryAllByText(/Verificá los productos envasados antes de comprar/)
    ).toHaveLength(0);
    expect(screen.queryByText('Por confirmar')).not.toBeInTheDocument();
  });

  it('N12a. MOSTRAR_CANTIDADES_EN_DETALLE muestra Aceite y Agua en ml, el procedimiento V6 nuevo en A8, omite [COMPLETAR] cuando hay ingredientes y muestra aviso de variante Sin TACC', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      ...FLAGS_BASE,
      USAR_CATALOGO_REVISION: true,
      MOSTRAR_CANTIDADES_EN_DETALLE: true,
      USAR_VARIANTES_SIN_TACC: true,
    }));

    const { PanelDetallePreparacion } = await import(
      '../components/PanelDetallePreparacion'
    );
    const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
    const porCodigo = new Map(
      obtenerCatalogoActivo().map((p) => [p.codigo, p])
    );
    const noop = () => {};

    // D8 tiene Agua 80 ml y D9 tiene Aceite 5 ml
    const { rerender } = render(
      <PanelDetallePreparacion
        preparacion={porCodigo.get('D8')!}
        enfoques={[]}
        modo="planificar"
        onClose={noop}
      />
    );
    // UX06. Una sola sección Ingredientes, sin la sección Alimentos aparte.
    expect(screen.getByRole('heading', { name: 'Ingredientes' })).toBeInTheDocument();
    expect(screen.getByText('Cantidades para 1 persona')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Alimentos' })).not.toBeInTheDocument();
    // Agua: la cantidad y la medida casera se comprueban por separado, dentro de la fila del ingrediente
    const filaAgua = filaIngrediente('Agua', '80 ml');
    expect(within(filaAgua).getByText('80 ml')).toBeInTheDocument();
    expect(within(filaAgua).getByText('1 pocillo de café de 80 ml')).toBeInTheDocument();
    expect(
      screen.queryByText('[COMPLETAR] ingredientes con cantidades')
    ).not.toBeInTheDocument();

    rerender(
      <PanelDetallePreparacion
        preparacion={porCodigo.get('D9')!}
        enfoques={[]}
        modo="planificar"
        onClose={noop}
      />
    );
    const filaAceite = filaIngrediente('Aceite', '5 ml');
    expect(within(filaAceite).getByText('5 ml')).toBeInTheDocument();
    expect(within(filaAceite).getByText('1 cucharadita de té al ras')).toBeInTheDocument();

    // A8 con el catálogo V6 usa el procedimiento nuevo y no la receta antigua ni sus ingredientes extra
    rerender(
      <PanelDetallePreparacion
        preparacion={porCodigo.get('A8')!}
        enfoques={[]}
        modo="planificar"
        onClose={noop}
      />
    );
    expect(
      screen.queryByText('Receta base (cantidades de la receta completa)')
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/Mezclá la harina integral con la levadura seca/)
    ).toBeInTheDocument();
    expect(screen.queryByText('Activá la levadura')).not.toBeInTheDocument();

    // D1 con Sin TACC activo usa variante -> nota Adaptable a Sin TACC
    rerender(
      <PanelDetallePreparacion
        preparacion={porCodigo.get('D1')!}
        enfoques={['Sin TACC']}
        modo="planificar"
        onClose={noop}
      />
    );
    // UX-13. La nota general repetida se eliminó del detalle.
    expect(
      screen.queryByText(
        'Adaptable a Sin TACC. Verificá que los productos envasados sean aptos y evitá la contaminación cruzada durante la preparación.'
      )
    ).not.toBeInTheDocument();
  });

  it('N12b. MOSTRAR_ETIQUETAS_NUEVAS en detalle indica Verificar sello Sin TACC debajo de cada producto a verificar en una preparación condicional con Sin TACC', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      ...FLAGS_BASE,
      USAR_CATALOGO_REVISION: true,
      USAR_VARIANTES_SIN_TACC: true,
      MOSTRAR_ETIQUETAS_NUEVAS: true,
    }));

    const { PanelDetallePreparacion } = await import(
      '../components/PanelDetallePreparacion'
    );
    const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
    const d1 = obtenerCatalogoActivo().find((p) => p.codigo === 'D1')!;

    render(
      <PanelDetallePreparacion
        preparacion={d1}
        enfoques={['Sin TACC']}
        modo="planificar"
        onClose={() => {}}
      />
    );

    // Simplificación Sin TACC: sin bloque aparte. La indicación breve va debajo de cada ingrediente a verificar.
    expect(screen.queryByText(/Productos a verificar antes de comprar/)).not.toBeInTheDocument();
    const fila = (nombre: string) => filaDeIngrediente(nombre);
    expect(fila('Tortilla sin TACC')).toHaveTextContent('Verificar sello Sin TACC');
    expect(fila('Queso Port Salut')).toHaveTextContent('Verificar sello Sin TACC');
    expect(screen.getAllByText('Verificar sello Sin TACC').length).toBeGreaterThanOrEqual(2);
  });

  it('N12c. MOSTRAR_NUTRICION_EN_DETALLE plegado por defecto con aria-expanded, ≈, leyenda, gráfico SVG accesible solo con los tres macronutrientes completos (D6), sin gráfico y con su explicación en D3, energía parcial sin total en D1, sin dato si falta macro y oculto si !hayDatos', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      ...FLAGS_BASE,
      USAR_CATALOGO_REVISION: true,
      MOSTRAR_NUTRICION_EN_DETALLE: true,
    }));

    const user = userEvent.setup();
    const { PanelDetallePreparacion } = await import(
      '../components/PanelDetallePreparacion'
    );
    const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
    const porCodigo = new Map(
      obtenerCatalogoActivo().map((p) => [p.codigo, p])
    );
    const noop = () => {};

    // V6.1.11. D3: todos los nutrientes completos (el Pan integral ya tiene fibra cargada) -> gráfico con la fibra dentro de los hidratos (caso A)
    const { rerender } = render(
      <PanelDetallePreparacion
        preparacion={porCodigo.get('D3')!}
        enfoques={[]}
        modo="planificar"
        onClose={noop}
      />
    );

    const btnNutricion = screen.getByRole('button', {
      name: 'Información nutricional',
    });
    expect(btnNutricion).toHaveAttribute('aria-expanded', 'false');
    const controlsId = btnNutricion.getAttribute('aria-controls');
    expect(controlsId).toBeTruthy();

    await user.click(btnNutricion);
    expect(btnNutricion).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(controlsId!)).toBeInTheDocument();

    expect(screen.getByText('456 kcal')).toBeInTheDocument();
    expect(screen.getByText('Valores estimados a partir de tablas de composición y rótulos nutricionales')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /Distribución de macronutrientes por gramos:/ })
    ).toBeInTheDocument();
    expect(screen.queryByTestId('grafico-fibra-sin-dato')).not.toBeInTheDocument();
    expect(screen.queryByTestId('sin-grafico-motivo')).not.toBeInTheDocument();
    expect(screen.getByText('Fuentes de composición')).toBeInTheDocument();
    expect(screen.getByText(/tabla de composición/)).toBeInTheDocument();

    // V6.1.3. C4 tiene proteínas, hidratos totales, fibra y grasas completos -> muestra el gráfico por gramos con la fibra dentro de los hidratos
    rerender(
      <PanelDetallePreparacion
        preparacion={porCodigo.get('C4')!}
        enfoques={[]}
        modo="planificar"
        onClose={noop}
      />
    );
    // El panel pliega la información nutricional al cambiar de preparación. Se vuelve a desplegar.
    expect(screen.getByRole('button', { name: 'Información nutricional' })).toHaveAttribute('aria-expanded', 'false');
    await user.click(screen.getByRole('button', { name: 'Información nutricional' }));
    expect(screen.getByText('Distribución de macronutrientes')).toBeInTheDocument();
    expect(screen.getByTestId('grafico-unidad')).toHaveTextContent('Distribución por gramos');
    expect(
      screen.getByRole('img', { name: /Distribución de macronutrientes por gramos:/ })
    ).toBeInTheDocument();
    expect(screen.getByTestId('hidratos-fibra')).toHaveTextContent('De los cuales, fibra');
    expect(screen.queryByText(/hidratos disponibles|no disponibles/i)).not.toBeInTheDocument();

    // V6.1.11. D1 tiene energía completa (Tortilla integral, Port Salut y Espinaca con composición): total numérico y gráfico
    rerender(
      <PanelDetallePreparacion
        preparacion={porCodigo.get('D1')!}
        enfoques={[]}
        modo="planificar"
        onClose={noop}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Información nutricional' }));
    expect(screen.queryByText('sin total')).not.toBeInTheDocument();
    expect(screen.queryByText(/Subtotal parcial, no es el total/)).not.toBeInTheDocument();
    expect(screen.queryByTestId('hidratos-sin-total')).not.toBeInTheDocument();
    expect(screen.getByText('396 kcal')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /Distribución de macronutrientes por gramos:/ })
    ).toBeInTheDocument();

    // Preparación sin datos (hayDatos === false) -> bloque oculto
    rerender(
      <PanelDetallePreparacion
        preparacion={{
          codigo: 'FIXTURE_VACIO',
          comida: 'Desayuno',
          nombre: 'Sin datos',
          marcas: [],
          alimentos: ['Huevo'],
        }}
        enfoques={[]}
        modo="planificar"
        onClose={noop}
      />
    );
    expect(
      screen.queryByRole('button', {
        name: 'Información nutricional',
      })
    ).not.toBeInTheDocument();

    // Con un nutriente null muestra "sin dato" y sin gráfico circular
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      ...FLAGS_BASE,
      USAR_CATALOGO_REVISION: true,
      MOSTRAR_NUTRICION_EN_DETALLE: true,
    }));
    vi.doMock('../data/v6/composicionV6', async () => {
      const actual = await vi.importActual<
        typeof import('../data/v6/composicionV6')
      >('../data/v6/composicionV6');
      return {
        ...actual,
        COMPOSICIONES: {
          ...actual.COMPOSICIONES,
          espinaca: {
            ...actual.COMPOSICIONES.espinaca,
            energia_kcal: 20,
            // Faltan proteínas (se muestra «sin dato») y los hidratos totales (se muestra «sin total», regla de V6.1.2)
            proteinas_g: null,
            hidratos_g: null,
            hidratosTotales_g: null,
            grasas_g: 0.3,
          },
        },
      };
    });

    vi.doMock('../data/v6/catalogoV6', async () => {
      const actual = await vi.importActual<typeof import('../data/v6/catalogoV6')>(
        '../data/v6/catalogoV6'
      );
      return {
        ...actual,
        INGREDIENTES_POR_CODIGO: {
          ...actual.INGREDIENTES_POR_CODIGO,
          FIXTURE_SIN_HIDRATOS: [
            {
              alimento: 'Espinaca',
              cantidad: 100,
              unidad: 'g',
              estado: 'crudo',
              referenciaComposicion: 'espinaca',
            },
          ],
        },
      };
    });

    const { PanelDetallePreparacion: DetalleSinDato } = await import(
      '../components/PanelDetallePreparacion'
    );
    cleanup();
    render(
      <DetalleSinDato
        preparacion={{
          codigo: 'FIXTURE_SIN_HIDRATOS',
          comida: 'Desayuno',
          nombre: 'Espinaca sola',
          marcas: [],
          alimentos: ['Espinaca'],
        }}
        enfoques={[]}
        modo="planificar"
        onClose={noop}
      />
    );
    await user.click(
      screen.getByRole('button', { name: 'Información nutricional' })
    );
    expect(screen.getByText('sin dato')).toBeInTheDocument();
    expect(screen.getByTestId('hidratos-total')).toHaveTextContent('sin total');
    expect(screen.getByTestId('hidratos-sin-total')).toBeInTheDocument();
    expect(
      screen.queryByRole('img', { name: /Distribución de macronutrientes por gramos:/ })
    ).not.toBeInTheDocument();

    vi.doUnmock('../data/v6/catalogoV6');
    vi.doUnmock('../data/v6/composicionV6');
  });

  it('N13. MOSTRAR_MARCAS_REFERENCIA: 11 marcas cargadas, KAY (referencia vigente desde V6.1.5) y Dahí en Yogur alto en proteínas, Dos Anclas nunca se muestra, asociaciones y frase de verificación', async () => {
    expect(MARCAS_V6).toHaveLength(11);
    const porMarca = new Map(MARCAS_V6.map((m) => [m.marca, m]));
    expect(porMarca.get('Frank’s')?.alimento).toBe('Pan sin TACC');
    expect(porMarca.get('Integra')?.alimento).toBe('Granola sin TACC');
    expect(porMarca.get('Soyarroz')?.alimento).toBe('Fideos de arroz');
    expect(porMarca.get('La Salteña')?.alimento).toBe('Masa de tarta sin TACC');
    expect(porMarca.get('Dos Anclas')?.alimento).toBe('Salsa de soja sin TACC');
    expect(porMarca.get('KAY')?.alimento).toBe('Yogur alto en proteínas');
    expect(porMarca.has('Ser PRO+')).toBe(false);
    expect(porMarca.get('Dahí')?.alimento).toBe('Yogur alto en proteínas');

    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      ...FLAGS_BASE,
      USAR_CATALOGO_REVISION: true,
      USAR_VARIANTES_SIN_TACC: true,
      MOSTRAR_MARCAS_REFERENCIA: true,
    }));

    const { PanelDetallePreparacion } = await import(
      '../components/PanelDetallePreparacion'
    );
    const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
    const catalogo = obtenerCatalogoActivo();
    const porCodigo = new Map(catalogo.map((p) => [p.codigo, p]));

    // Ninguna preparación incluye Salsa de soja sin TACC -> Dos Anclas nunca se muestra
    expect(
      catalogo.some((p) => p.alimentos.includes('Salsa de soja sin TACC'))
    ).toBe(false);

    // D11 tiene Yogur alto en proteínas (sin enfoque Sin TACC: muestra KAY primero y Dahí segundo, sin frase de verificación)
    const { rerender } = render(
      <PanelDetallePreparacion
        preparacion={porCodigo.get('D11')!}
        enfoques={[]}
        modo="planificar"
        onClose={() => {}}
      />
    );
    // UX-13. Las marcas de referencia de un mismo ingrediente van en un único bloque, con sus nombres y presentaciones aprobados.
    const refsSinEnfoque = screen.getAllByTestId('marcas-referencia');
    expect(refsSinEnfoque.map((el) => el.textContent)).toEqual([
      'Marcas de referencia: KAY Yogur griego natural 170 g · Dahí yogur proteico 190 g',
    ]);
    expect(
      screen.queryByText(
        'Verificá el sello oficial y el listado oficial antes de comprar'
      )
    ).not.toBeInTheDocument();

    // UX-13. Con Sin TACC activo la frase repetida bajo cada marca tampoco se muestra.
    rerender(
      <PanelDetallePreparacion
        preparacion={porCodigo.get('D11')!}
        enfoques={['Sin TACC']}
        modo="planificar"
        onClose={() => {}}
      />
    );
    expect(
      screen.queryByText(
        'Verificá el sello oficial y el listado oficial antes de comprar'
      )
    ).not.toBeInTheDocument();
    expect(screen.getAllByTestId('marcas-referencia')).toHaveLength(1);

    // D3 con Sin TACC activo (usa variante con Pan sin TACC -> Frank’s)
    rerender(
      <PanelDetallePreparacion
        preparacion={porCodigo.get('D3')!}
        enfoques={['Sin TACC']}
        modo="planificar"
        onClose={() => {}}
      />
    );
    expect(
      screen.getByText(/^Marcas de referencia:.*Frank’s pan de molde Sin TACC/)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Dos Anclas/)).not.toBeInTheDocument();
  });
});

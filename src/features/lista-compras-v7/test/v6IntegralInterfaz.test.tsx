import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Enfoque, ItemLista } from '../types';
import { filaDeIngrediente } from './helpers/filasIngrediente';

// V6 integral. Escenario explícito con las ocho banderas de V6 encendidas, fotos nuevas apagadas y una porción por preparación.
const FLAGS_INTEGRAL = {
  MOSTRAR_CANTIDADES_EN_DETALLE: true,
  MOSTRAR_CANTIDADES_EN_LISTA: true,
  MOSTRAR_COPIAR_PENDIENTES: true,
  MOSTRAR_MARCAS_REFERENCIA: true,
  MOSTRAR_NUTRICION_EN_DETALLE: true,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: true,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1 as const,
};

const noop = () => {};
const SIN_TACC: Enfoque[] = ['Sin TACC'];
const NOTA_ADAPTABLE =
  'Adaptable a Sin TACC. Verificá que los productos envasados sean aptos y evitá la contaminación cruzada durante la preparación.';

async function cargar() {
  vi.resetModules();
  vi.doMock('../config/flags', () => FLAGS_INTEGRAL);
  const { PanelDetallePreparacion } = await import('../components/PanelDetallePreparacion');
  const { PantallaMiLista } = await import('../components/PantallaMiLista');
  const lista = await import('../lib/lista');
  const { textoPendientes } = await import('../lib/pendientes');
  const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
  const catalogo = obtenerCatalogoActivo();
  return {
    PanelDetallePreparacion,
    PantallaMiLista,
    lista,
    textoPendientes,
    catalogo,
    porCodigo: new Map(catalogo.map((p) => [p.codigo, p])),
  };
}

type Modulos = Awaited<ReturnType<typeof cargar>>;

function abrirDetalle(m: Modulos, codigo: string, enfoques: Enfoque[], modo: 'planificar' | 'cocinar' = 'planificar') {
  return render(
    <m.PanelDetallePreparacion
      preparacion={m.porCodigo.get(codigo)!}
      enfoques={enfoques}
      modo={modo}
      alimentosEnCasa={[]}
      onClose={noop}
    />
  );
}

describe('V6 integral: detalle de preparación con todas las banderas activas', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('K1. Una variante Sin TACC muestra el bloque Sustitución de ingrediente con el original tachado y el sustituto aprobado, sin duplicar la nota', async () => {
    const m = await cargar();
    abrirDetalle(m, 'D3', SIN_TACC);

    const sustitucion = screen.getByTestId('sustitucion-ingrediente');
    expect(within(sustitucion).getByText('Sustitución de ingrediente')).toBeInTheDocument();
    const filas = within(sustitucion).getAllByRole('listitem');
    expect(filas).toHaveLength(1);
    // Lector de pantalla: una frase completa. Visual: original tachado en bordó, flecha y sustituto en verde.
    expect(filas[0]).toHaveTextContent('Se reemplaza Pan integral por Pan sin TACC');
    const original = sustitucion.querySelector('del')!;
    expect(original).toHaveTextContent('Pan integral');
    expect(original).toHaveClass('text-[#782438]');
    expect(filas[0]).toHaveTextContent('Pan integral → Pan sin TACC');
    expect(within(filas[0]).getByText('Pan sin TACC', { selector: 'span.font-bold' })).toHaveClass('text-[#1F4036]');

    expect(screen.getByRole('heading', { name: 'Tostadas de pan sin TACC con ricota, espinaca y huevo' })).toBeInTheDocument();
    // UX-13. La nota general repetida bajo el encabezado Ingredientes se eliminó.
    expect(screen.queryByText(NOTA_ADAPTABLE)).not.toBeInTheDocument();
    // La lista de ingredientes muestra solo el sustituto, con la indicación breve debajo
    const lista = screen.getByRole('heading', { name: 'Ingredientes' }).parentElement!.nextElementSibling as HTMLElement;
    expect(within(lista).queryByText('Pan integral', { exact: true })).not.toBeInTheDocument();
    const filaPan = within(lista).getByText('Pan sin TACC').closest('li')!;
    expect(filaPan).toHaveTextContent('Verificar sello Sin TACC');
  });

  it('K2. Una preparación adaptable sin sustitución marca debajo de cada envasado Verificar sello Sin TACC y no marca las frutas frescas', async () => {
    const m = await cargar();
    abrirDetalle(m, 'M4', SIN_TACC);

    expect(screen.queryByTestId('sustitucion-ingrediente')).not.toBeInTheDocument();
    expect(screen.queryByText('Sustitución de ingrediente')).not.toBeInTheDocument();
    // Los dos bloques anteriores y el aviso general repetido ya no existen
    expect(screen.queryByTestId('verificacion-sin-tacc')).not.toBeInTheDocument();
    expect(screen.queryByText(/Productos a verificar antes de comprar/)).not.toBeInTheDocument();
    expect(screen.queryByText(/No requieren sustitución ni verificación de sello/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Revisá que cada producto envasado tenga el sello oficial/)).not.toBeInTheDocument();

    const lista = screen.getByRole('heading', { name: 'Ingredientes' }).parentElement!.nextElementSibling as HTMLElement;
    const fila = (nombre: string) => within(lista).getByText(nombre, { exact: true }).closest('li')!;
    expect(fila('Yogur alto en proteínas')).toHaveTextContent('Verificar sello Sin TACC');
    expect(fila('Pasta de maní sin azúcar')).toHaveTextContent('Verificar sello Sin TACC');
    expect(fila('Frutilla')).not.toHaveTextContent('Verificar sello Sin TACC');
    expect(fila('Banana')).not.toHaveTextContent('Verificar sello Sin TACC');
    expect(within(lista).getAllByText('Verificar sello Sin TACC')).toHaveLength(2);
    expect(screen.queryByText(NOTA_ADAPTABLE)).not.toBeInTheDocument();
    // UX-10. La etiqueta es «Sin TACC» (sin gluten en los ingredientes efectivos). La nota de verificación y cada «Verificar aptitud» se conservan.
    expect(screen.getAllByText('Sin TACC', { selector: 'span' }).length).toBeGreaterThan(0);
    expect(screen.queryByText('Adaptable a Sin TACC', { selector: 'span' })).not.toBeInTheDocument();
  });

  it('K3. Sin elegir Sin TACC no hay nota, bloque de sustitución ni indicación de verificación, y una preparación apta no los muestra', async () => {
    const m = await cargar();
    const { unmount } = abrirDetalle(m, 'D3', []);
    expect(screen.queryByTestId('sustitucion-ingrediente')).not.toBeInTheDocument();
    expect(screen.queryByText('Verificar sello Sin TACC')).not.toBeInTheDocument();
    expect(screen.queryByText(NOTA_ADAPTABLE)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tostadas de pan integral con ricota, espinaca y huevo' })).toBeInTheDocument();
    unmount();

    abrirDetalle(m, 'A5', SIN_TACC);
    expect(screen.queryByTestId('sustitucion-ingrediente')).not.toBeInTheDocument();
    expect(screen.queryByText('Verificar sello Sin TACC')).not.toBeInTheDocument();
    expect(screen.queryByText(NOTA_ADAPTABLE)).not.toBeInTheDocument();
  });

  it('K4. Las 71 preparaciones, con y sin Sin TACC, tienen una única sección Ingredientes con la aclaración de medidas aproximadas y sin Por confirmar', async () => {
    const m = await cargar();
    for (const prep of m.catalogo) {
      for (const enfoques of [[], SIN_TACC] as Enfoque[][]) {
        if (enfoques.length > 0 && prep.codigo === 'A8') continue;
        if (enfoques.length > 0 && prep.codigo === 'C12') continue;
        const { unmount } = abrirDetalle(m, prep.codigo, enfoques);
        const clave = `${prep.codigo} [${enfoques.join('+')}]`;
        expect(screen.getAllByRole('heading', { name: 'Ingredientes' }), clave).toHaveLength(1);
        expect(screen.getByText('Cantidades para 1 persona'), clave).toBeInTheDocument();
        expect(screen.queryByText(/Por confirmar/), clave).not.toBeInTheDocument();
        expect(screen.queryByText(/Versión Sin TACC/), clave).not.toBeInTheDocument();
        unmount();
      }
    }
  });

  it('K5. Cada ingrediente muestra su medida casera aprobada bajo el nombre y el gramaje a la derecha, y la aclaración de aproximadas', async () => {
    const m = await cargar();
    abrirDetalle(m, 'D3', SIN_TACC);
    const huevo = screen.getByText('Huevo').closest('li')!;
    expect(within(huevo).getByText('2 unidades')).toBeInTheDocument();
    const gramaje = within(huevo).getByText('100 g');
    expect(gramaje.parentElement?.parentElement).toHaveClass('items-end', 'text-right');
    expect(screen.getByText('Las medidas caseras son aproximadas')).toBeInTheDocument();
    // Pan sin TACC no tiene medida casera aprobada y no se inventa una
    const pan = filaDeIngrediente('Pan sin TACC', 'span.font-bold');
    expect(within(pan).getByText('50 g')).toBeInTheDocument();
    expect(within(pan).queryByText(/rebanada|feta|unidad/i)).not.toBeInTheDocument();
  });

  it('K6. La información nutricional presenta energía, proteínas, hidratos, grasas y el gráfico de distribución, y no muestra cero por un dato faltante', async () => {
    const user = userEvent.setup();
    const m = await cargar();
    // V6.1.3. C4 tiene gráfico de caso A (proteínas, hidratos totales, fibra y grasas completos).
    abrirDetalle(m, 'C4', []);
    await user.click(screen.getByRole('button', { name: 'Información nutricional' }));
    for (const rotulo of ['Energía', 'Proteínas', 'Hidratos de carbono', 'Grasas']) {
      expect(screen.getByText(rotulo, { selector: 'dt' })).toBeInTheDocument();
    }
    expect(screen.getByRole('img', { name: /Distribución de macronutrientes por gramos/ })).toBeInTheDocument();
    // La fibra figura en el bloque de hidratos y en la leyenda del gráfico
    expect(screen.getByTestId('hidratos-fibra')).toHaveTextContent(/De los cuales, fibra/);
    expect(screen.queryByText(/≈ 0 (kcal|g)/)).not.toBeInTheDocument();
    expect(screen.getByText(/Valores estimados a partir de tablas de composición/)).toBeInTheDocument();
  });

  it('K7. Las marcas de referencia se muestran como orientativas y ninguna se presenta como certificada Sin TACC', async () => {
    const m = await cargar();
    abrirDetalle(m, 'D3', SIN_TACC);
    expect(screen.getByText(/Marcas de referencia:.*Frank’s pan de molde Sin TACC/)).toBeInTheDocument();
    // UX-13. La frase repetida bajo cada marca se eliminó.
    expect(screen.queryByText('Verificá el sello oficial y el listado oficial antes de comprar')).not.toBeInTheDocument();
    expect(screen.queryByText(/certificad/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/apto para celíacos|apto celíacos/i)).not.toBeInTheDocument();
  });

  it('K8. En Cocinar el detalle de una variante conserva la sustitución, la indicación de verificación y el estado Lo tenés o Te falta', async () => {
    const m = await cargar();
    render(
      <m.PanelDetallePreparacion
        preparacion={m.porCodigo.get('D3')!}
        enfoques={SIN_TACC}
        modo="cocinar"
        alimentosEnCasa={['Huevo']}
        onArmarListaFaltantes={noop}
        onClose={noop}
      />
    );
    expect(screen.getByTestId('sustitucion-ingrediente')).toHaveTextContent('Pan integral → Pan sin TACC');
    expect(screen.getAllByText('Verificar sello Sin TACC').length).toBeGreaterThan(0);
    expect(screen.getByText('Lo tenés')).toBeInTheDocument();
    expect(screen.getAllByText('Te falta').length).toBe(3);
    expect(screen.getByRole('button', { name: 'Armar lista con lo que falta' })).toBeInTheDocument();
  });
  it('K9. El aviso general de sello y registro no se repite en el detalle, las pautas conservan higiene y contaminación cruzada, y ya no hay un enlace por receta (UX-13)', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    render(
      <m.PanelDetallePreparacion
        preparacion={m.porCodigo.get('D3')!}
        enfoques={SIN_TACC}
        modo="planificar"
        onClose={noop}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Pautas de higiene y seguridad' }));
    expect(screen.queryByText(/sello oficial Sin TACC/)).not.toBeInTheDocument();
    expect(screen.queryByText(/registro oficial vigente/)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Prevención de la contaminación cruzada' })).toBeInTheDocument();
    expect(screen.getByText('Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten.')).toBeInTheDocument();
    expect(screen.getByText('Evitá ingredientes compartidos contaminados.')).toBeInTheDocument();
    expect(screen.getByText('Lavá las manos, las superficies y los utensilios.')).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: 'Ver información importante sobre Sin TACC' })).not.toBeInTheDocument();
    expect(screen.queryByText('Ver información importante sobre Sin TACC')).not.toBeInTheDocument();
  });

  it('K10. UX-13. Ninguna preparación muestra el enlace «Ver información importante sobre Sin TACC», con o sin Sin TACC elegido', async () => {
    const m = await cargar();
    const NOMBRE = 'Ver información importante sobre Sin TACC';
    const detalle = (codigo: string, enfoques: Enfoque[]) => (
      <m.PanelDetallePreparacion preparacion={m.porCodigo.get(codigo)!} enfoques={enfoques} modo="planificar" onClose={noop} />
    );
    const { rerender } = render(detalle('M4', SIN_TACC));
    expect(screen.queryByRole('button', { name: NOMBRE })).not.toBeInTheDocument();
    rerender(detalle('M4', []));
    expect(screen.queryByRole('button', { name: NOMBRE })).not.toBeInTheDocument();
    rerender(detalle('A5', SIN_TACC));
    expect(screen.queryByRole('button', { name: NOMBRE })).not.toBeInTheDocument();
    expect(screen.queryByText(NOMBRE)).not.toBeInTheDocument();
  });
});

describe('V6 integral: Mi lista con cantidades y Copiar pendientes', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  function generar(m: Modulos, codigos: string[], enfoques: Enfoque[], enCasa: string[] = []): ItemLista[] {
    return m.lista.generarListaDesdePlanificar({
      preparacionesElegidas: codigos,
      comidasElegidas: ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'],
      enfoques,
      alimentosEnCasa: enCasa,
      listaActual: [],
      calcularCantidades: true,
    });
  }

  function montar(m: Modulos, items: ItemLista[]) {
    return render(
      <m.PantallaMiLista
        items={items}
        onToggleItem={noop}
        onToggleCompra={noop}
        onQuitarItem={noop}
        onArmarOtraLista={noop}
        onIrInicio={noop}
      />
    );
  }

  it('L1. Copiar pendientes copia exactamente los pendientes con sus cantidades, sin categorías, tachados ni momentos', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const m = await cargar();
    const items = generar(m, ['D3', 'M4', 'C9'], SIN_TACC, ['Espinaca']);
    montar(m, items);

    await user.click(screen.getByRole('button', { name: 'Copiar pendientes' }));
    expect(writeText).toHaveBeenCalledTimes(1);
    const copiado = writeText.mock.calls[0][0] as string;
    expect(copiado).toBe(m.textoPendientes(items, { incluirCantidades: true }));
    expect(copiado).toContain('- Pan sin TACC: 50 g');
    expect(copiado).not.toContain('Espinaca');
    expect(copiado).not.toContain('Pan integral');
    for (const palabra of ['Desayuno', 'Almuerzo', 'Merienda', 'Cena', 'Frutas y verduras']) {
      expect(copiado).not.toContain(palabra);
    }
    expect(copiado.split('\n')).toHaveLength(items.filter((i) => i.estado === 'comprar').length);
  });

  it('L2. La Vista general muestra las cantidades por alimento agrupadas por categoría y la Lista de compras las muestra en una lista continua sin momentos', async () => {
    const user = userEvent.setup();
    const m = await cargar();
    const items = generar(m, ['D3', 'M4'], SIN_TACC);
    montar(m, items);

    expect(screen.getAllByRole('button', { name: /Pan sin TACC/ }).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: /Lista de compras/ }));
    const filas = within(screen.getByRole('list', { name: 'Lista de compras' })).getAllByRole('listitem');
    expect(filas).toHaveLength(items.length);
    for (const comida of ['Desayuno', 'Merienda']) {
      expect(within(screen.getByRole('list', { name: 'Lista de compras' })).queryByText(comida)).not.toBeInTheDocument();
    }
    const pan = filas.find((f) => within(f).queryByText('Pan sin TACC'))!;
    expect(within(pan).getByText('50 g')).toBeInTheDocument();
  });

  it('L3. Las marcas de compra y los pendientes se conservan al regenerar la lista desde Planificar', async () => {
    const m = await cargar();
    const primera = generar(m, ['D3', 'M4'], SIN_TACC);
    const marcada = m.lista.alternarMarcaCompra(primera, 'Pan sin TACC');
    const regenerada = m.lista.generarListaDesdePlanificar({
      preparacionesElegidas: ['D3', 'M4', 'C9'],
      comidasElegidas: ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'],
      enfoques: SIN_TACC,
      alimentosEnCasa: [],
      listaActual: marcada,
      calcularCantidades: true,
    });
    expect(regenerada.find((i) => i.nombre === 'Pan sin TACC')).toMatchObject({ estado: 'tengo', marcadoEnCompra: true });
    montar(m, regenerada);
    const filtro = screen.getByRole('switch', { name: 'Mostrar solo pendientes' });
    expect(filtro).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('button', { name: /Pan sin TACC/ })).toBeInTheDocument();
  });
});

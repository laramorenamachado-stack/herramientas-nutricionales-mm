import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Comida, ItemLista } from '../types';

const FLAGS_BASE = {
  MOSTRAR_CANTIDADES_EN_DETALLE: false,
  MOSTRAR_CANTIDADES_EN_LISTA: false,
  MOSTRAR_COPIAR_PENDIENTES: false,
  MOSTRAR_MARCAS_REFERENCIA: false,
  MOSTRAR_NUTRICION_EN_DETALLE: false,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: false,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1 as const,
};

const COMIDAS: Comida[] = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'];
const noop = () => {};

async function cargar(flags: Partial<typeof FLAGS_BASE> = {}) {
  vi.resetModules();
  vi.doMock('../config/flags', () => ({ ...FLAGS_BASE, ...flags }));
  const { PantallaMiLista } = await import('../components/PantallaMiLista');
  const lista = await import('../lib/lista');
  const almacenamiento = await import('../lib/almacenamiento');
  const pendientes = await import('../lib/pendientes');
  // Lista real de tres preparaciones. Espinaca queda como "ya lo tenía" antes de comprar.
  const generada = lista.generarListaDesdePlanificar({
    preparacionesElegidas: ['D1', 'A11', 'C9'],
    comidasElegidas: COMIDAS,
    enfoques: [],
    alimentosEnCasa: ['Espinaca'],
    listaActual: [],
    calcularCantidades: true,
  });
  return { PantallaMiLista, lista, almacenamiento, pendientes, generada };
}

type Modulos = Awaited<ReturnType<typeof cargar>>;

// Contenedor mínimo con el mismo cableado que App: la marca de compra y el estado general alteran la lista.
function Contenedor({ modulos, inicial }: { modulos: Modulos; inicial: ItemLista[] }) {
  const [items, setItems] = useState<ItemLista[]>(inicial);
  const { PantallaMiLista, lista } = modulos;
  return (
    <PantallaMiLista
      items={items}
      onToggleItem={(nombre) => setItems((prev) => lista.alternarEstadoItemLista(prev, nombre))}
      onToggleCompra={(nombre) => setItems((prev) => lista.alternarMarcaCompra(prev, nombre))}
      onQuitarItem={noop}
      onArmarOtraLista={noop}
      onSolicitarBorrarTodo={noop}
      onIrInicio={noop}
    />
  );
}

async function abrirListaDeCompras(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /Lista de compras/ }));
}

const filasCompra = () => within(screen.getByRole('list', { name: 'Lista de compras' })).getAllByRole('listitem');
const nombreDe = (fila: HTMLElement) => within(fila).getByRole('checkbox').closest('label')!.querySelector('span.flex-1')!;

describe('V6 UX07: Mi lista con vista general y vista Lista de compras', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('M1. La vista general es la de inicio, conserva las categorías comerciales y ofrece el selector de vistas', async () => {
    const m = await cargar();
    render(<Contenedor modulos={m} inicial={m.generada} />);

    const grupo = screen.getByRole('group', { name: 'Vista de la lista' });
    expect(within(grupo).getByRole('button', { name: /Vista general/ })).toHaveAttribute('aria-pressed', 'true');
    expect(within(grupo).getByRole('button', { name: /Lista de compras/ })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Frutas y verduras')).toBeInTheDocument();
    expect(screen.getByText('Carnes y huevos')).toBeInTheDocument();
    expect(screen.getAllByText('Comprar').length).toBeGreaterThan(0);
    expect(screen.getByText('Mostrar solo pendientes')).toBeInTheDocument();
    expect(screen.getByTestId('progreso-porcentaje')).toBeInTheDocument();
  });

  it('M2. La vista Lista de compras es continua: sin categorías, sin comidas, sin botones Comprar o Ya lo tengo y solo con casilla, nombre y total', async () => {
    const m = await cargar({ MOSTRAR_CANTIDADES_EN_LISTA: true });
    const user = userEvent.setup();
    render(<Contenedor modulos={m} inicial={m.generada} />);
    await abrirListaDeCompras(user);

    expect(screen.getByRole('button', { name: /Lista de compras/ })).toHaveAttribute('aria-pressed', 'true');
    for (const categoria of ['Frutas y verduras', 'Carnes y huevos', 'Lácteos', 'Cereales, papa y legumbres']) {
      expect(screen.queryByText(categoria)).not.toBeInTheDocument();
    }
    for (const comida of COMIDAS) expect(screen.queryByText(comida)).not.toBeInTheDocument();
    expect(screen.queryByText('Comprar')).not.toBeInTheDocument();
    expect(screen.queryByText('Ya lo tengo')).not.toBeInTheDocument();
    expect(screen.queryByText('Mostrar solo pendientes')).not.toBeInTheDocument();

    // Solo figuran los alimentos para comprar. Espinaca ya estaba en casa.
    const esperados = m.generada.filter((i) => i.nombre !== 'Espinaca').map((i) => i.nombre);
    const filas = filasCompra();
    expect(filas).toHaveLength(esperados.length);
    expect(filas.map((f) => nombreDe(f).textContent)).toEqual(esperados);
    expect(screen.queryByRole('checkbox', { name: /Espinaca/ })).not.toBeInTheDocument();
    for (const fila of filas) {
      expect(within(fila).getAllByRole('checkbox')).toHaveLength(1);
      expect(within(fila).queryByRole('button')).not.toBeInTheDocument();
    }
    // El total de compra acompaña al nombre
    expect(within(filas[esperados.indexOf('Huevo')]).getByText('≈ 2 huevos (100 g)')).toBeInTheDocument();
  });

  it('M3. Marcar tacha nombre y cantidad, el ítem sigue visible en su lugar, los contadores y la barra se actualizan y se puede desmarcar', async () => {
    const m = await cargar({ MOSTRAR_CANTIDADES_EN_LISTA: true });
    const user = userEvent.setup();
    render(<Contenedor modulos={m} inicial={m.generada} />);
    await abrirListaDeCompras(user);

    const antes = filasCompra().map((f) => nombreDe(f).textContent);
    const total = antes.length;
    const huevoAntes = antes.indexOf('Huevo');
    expect(screen.getByText(`${total} pendientes`)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByTestId('progreso-porcentaje')).toHaveTextContent('0 %');

    await user.click(screen.getByRole('checkbox', { name: /Huevo/ }));

    let filas = filasCompra();
    expect(filas).toHaveLength(total);
    expect(filas.map((f) => nombreDe(f).textContent)).toEqual(antes);
    const filaHuevo = filas[huevoAntes];
    expect(within(filaHuevo).getByRole('checkbox')).toBeChecked();
    expect(nombreDe(filaHuevo)).toHaveClass('line-through');
    expect(within(filaHuevo).getByText('≈ 2 huevos (100 g)')).toHaveClass('line-through');
    expect(screen.getByText(`${total - 1} pendientes`)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', String(total));
    expect(screen.getByTestId('progreso-porcentaje')).toHaveTextContent(`${Math.round(100 / total)} % completado`);

    await user.click(screen.getByRole('checkbox', { name: /Huevo/ }));
    filas = filasCompra();
    expect(filas.map((f) => nombreDe(f).textContent)).toEqual(antes);
    expect(within(filas[huevoAntes]).getByRole('checkbox')).not.toBeChecked();
    expect(nombreDe(filas[huevoAntes])).not.toHaveClass('line-through');
    expect(screen.getByText(`${total} pendientes`)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });

  it('M4. Al marcar todo aparece un aviso discreto de compra completa y la lista sigue tachada y visible', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    render(<Contenedor modulos={m} inicial={m.generada} />);
    await abrirListaDeCompras(user);

    const aviso = screen.getByTestId('aviso-compra-completa');
    expect(aviso).toHaveAttribute('aria-live', 'polite');
    expect(screen.queryByText(/Compra completa/)).not.toBeInTheDocument();

    const total = filasCompra().length;
    for (const caja of screen.getAllByRole('checkbox')) await user.click(caja);

    expect(screen.getByText(/Compra completa/)).toBeInTheDocument();
    expect(screen.getByText('0 pendientes')).toBeInTheDocument();
    expect(screen.getByTestId('progreso-porcentaje')).toHaveTextContent('100 %');
    const filas = filasCompra();
    expect(filas).toHaveLength(total);
    for (const f of filas) expect(nombreDe(f)).toHaveClass('line-through');

    // Desmarcar uno retira el aviso sin perder el resto de las marcas
    await user.click(within(filas[0]).getByRole('checkbox'));
    expect(screen.queryByText(/Compra completa/)).not.toBeInTheDocument();
    expect(screen.getByText('1 pendiente')).toBeInTheDocument();
  });

  it('M5. Respeta MOSTRAR_CANTIDADES_EN_LISTA: apagada, la vista de compras no muestra ninguna cantidad', async () => {
    const m = await cargar({ MOSTRAR_CANTIDADES_EN_LISTA: false });
    const user = userEvent.setup();
    render(<Contenedor modulos={m} inicial={m.generada} />);
    await abrirListaDeCompras(user);
    expect(screen.queryByText(/huevos/)).not.toBeInTheDocument();
    expect(screen.queryByText(/\d+ ?g\b/)).not.toBeInTheDocument();
    expect(screen.queryByText(/parcial/)).not.toBeInTheDocument();
    expect(filasCompra().length).toBeGreaterThan(0);
  });

  it('M6. Lo que se marca comprando figura como Ya lo tengo en la vista general, y Ya lo tengo en la vista general no lo deja marcado como comprado', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    render(<Contenedor modulos={m} inicial={m.generada} />);
    expect(document.querySelectorAll('li[data-estado="comprado"]')).toHaveLength(1);

    await abrirListaDeCompras(user);
    await user.click(screen.getByRole('checkbox', { name: /Huevo/ }));
    await user.click(screen.getByRole('button', { name: /Vista general/ }));
    expect(document.querySelectorAll('li[data-estado="comprado"]')).toHaveLength(2);

    // Espinaca (ya la tenía) y Huevo (marcado) se ven como Ya lo tengo. En la vista de compras solo queda Huevo.
    await abrirListaDeCompras(user);
    expect(screen.getByRole('checkbox', { name: /Huevo/ })).toBeChecked();
    expect(screen.queryByRole('checkbox', { name: /Espinaca/ })).not.toBeInTheDocument();

    // En la vista general, tocar el Huevo lo devuelve a pendiente: ya no queda marcado como comprado
    await user.click(screen.getByRole('button', { name: /Vista general/ }));
    await user.click(screen.getByRole('button', { name: /Huevo/ }));
    await abrirListaDeCompras(user);
    expect(screen.getByRole('checkbox', { name: /Huevo/ })).not.toBeChecked();
  });

  it('M7. Copiar pendientes copia solo los alimentos sin tachar, con sus cantidades, sin categorías', async () => {
    const m = await cargar({ MOSTRAR_CANTIDADES_EN_LISTA: true, MOSTRAR_COPIAR_PENDIENTES: true });
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<Contenedor modulos={m} inicial={m.generada} />);
    await abrirListaDeCompras(user);
    await user.click(screen.getByRole('checkbox', { name: /Huevo/ }));
    await user.click(screen.getByRole('button', { name: 'Copiar pendientes' }));

    expect(writeText).toHaveBeenCalledTimes(1);
    const copiado = writeText.mock.calls[0][0] as string;
    expect(copiado).not.toContain('Huevo');
    expect(copiado).not.toContain('Espinaca');
    expect(copiado).toContain('- Quinoa: ≈ 96 g (peso seco)');
    expect(copiado).not.toMatch(/Frutas y verduras|Carnes y huevos|Almuerzo|Desayuno/);
    for (const linea of copiado.split('\n')) expect(linea).toMatch(/^- /);
  });

  it('M8. Persistencia: tras guardar y recargar la pantalla las marcas, el progreso y el orden siguen iguales', async () => {
    const m = await cargar({ MOSTRAR_CANTIDADES_EN_LISTA: true });
    const user = userEvent.setup();
    const { unmount } = render(<Contenedor modulos={m} inicial={m.generada} />);
    await abrirListaDeCompras(user);
    await user.click(screen.getByRole('checkbox', { name: /Quinoa/ }));
    await user.click(screen.getByRole('checkbox', { name: /Huevo/ }));
    const ordenAntes = filasCompra().map((f) => nombreDe(f).textContent);
    const marcadosAntes = screen.getAllByRole('checkbox').map((c) => (c as HTMLInputElement).checked);
    const porcentajeAntes = screen.getByTestId('progreso-porcentaje').textContent ?? '';
    expect(marcadosAntes.filter(Boolean)).toHaveLength(2);

    // Lo que App guarda en localStorage al cambiar la lista
    const marcada = m.lista.alternarMarcaCompra(m.lista.alternarMarcaCompra(m.generada, 'Quinoa'), 'Huevo');
    m.almacenamiento.guardarEstadoGuardado('mm-mi-lista', marcada);
    unmount();

    const recargada = m.almacenamiento.leerEstadoGuardado<ItemLista[]>(
      'mm-mi-lista',
      [],
      m.almacenamiento.esMiListaValida
    );
    render(<Contenedor modulos={m} inicial={recargada} />);
    await abrirListaDeCompras(user);
    expect(filasCompra().map((f) => nombreDe(f).textContent)).toEqual(ordenAntes);
    expect(screen.getAllByRole('checkbox').map((c) => (c as HTMLInputElement).checked)).toEqual(marcadosAntes);
    expect(screen.getByTestId('progreso-porcentaje')).toHaveTextContent(porcentajeAntes);
  });

  it('M9. Una lista vacía de compras muestra un mensaje y no una lista', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    const todoEnCasa = m.generada.map((i) => ({ ...i, estado: 'tengo' as const }));
    render(<Contenedor modulos={m} inicial={todoEnCasa} />);
    await abrirListaDeCompras(user);
    expect(screen.getByText('No tenés alimentos para comprar. Ya tenés todo lo de tu lista.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Lista de compras' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Compra completa/)).not.toBeInTheDocument();
  });

  it('M10. Móvil y escritorio: filas con área táctil mínima, texto que se parte sin desbordar y selector de vistas con botones de 44 px', async () => {
    // jsdom no calcula el diseño. Se comprueban las clases que lo gobiernan, que son las mismas en ambos tamaños.
    const m = await cargar({ MOSTRAR_CANTIDADES_EN_LISTA: true });
    const user = userEvent.setup();
    render(<Contenedor modulos={m} inicial={m.generada} />);
    const grupo = screen.getByRole('group', { name: 'Vista de la lista' });
    for (const boton of within(grupo).getAllByRole('button')) expect(boton).toHaveClass('min-h-[44px]');

    await abrirListaDeCompras(user);
    for (const fila of filasCompra()) {
      const etiqueta = within(fila).getByRole('checkbox').closest('label')!;
      expect(etiqueta).toHaveClass('min-h-[56px]');
      expect(nombreDe(fila)).toHaveClass('min-w-0');
      expect(nombreDe(fila)).toHaveClass('break-words');
    }
    const filaHuevo = filasCompra().find((f) => nombreDe(f).textContent === 'Huevo')!;
    expect(within(filaHuevo).getByText('≈ 2 huevos (100 g)')).toHaveClass('max-w-[11rem]');
  });
});

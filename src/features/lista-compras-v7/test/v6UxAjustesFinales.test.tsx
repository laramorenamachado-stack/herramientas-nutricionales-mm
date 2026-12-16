import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Comida, Enfoque, ItemLista } from '../types';

const FLAGS_BASE = {
  MOSTRAR_CANTIDADES_EN_DETALLE: false,
  MOSTRAR_CANTIDADES_EN_LISTA: true,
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
const NOTA_NUEVA =
  'Adaptable a Sin TACC. Verificá que los productos envasados sean aptos y evitá la contaminación cruzada durante la preparación.';
const NOTA_ANTERIOR =
  'Versión Sin TACC. La sustitución está aprobada en la cocina y no es una certificación.';

async function cargar(flags: Partial<typeof FLAGS_BASE> = {}) {
  vi.resetModules();
  vi.doMock('../config/flags', () => ({ ...FLAGS_BASE, ...flags }));
  const { PantallaMiLista } = await import('../components/PantallaMiLista');
  const { PanelDetallePreparacion } = await import('../components/PanelDetallePreparacion');
  const lista = await import('../lib/lista');
  const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
  const generada = lista.generarListaDesdePlanificar({
    preparacionesElegidas: ['D1', 'A11', 'C9'],
    comidasElegidas: COMIDAS,
    enfoques: [],
    alimentosEnCasa: ['Espinaca'],
    listaActual: [],
    calcularCantidades: true,
  });
  const porCodigo = new Map(obtenerCatalogoActivo().map((p) => [p.codigo, p]));
  return { PantallaMiLista, PanelDetallePreparacion, lista, generada, porCodigo };
}

type Modulos = Awaited<ReturnType<typeof cargar>>;

function Contenedor({
  modulos,
  inicial,
  onArmarOtraLista = noop,
}: {
  modulos: Modulos;
  inicial: ItemLista[];
  onArmarOtraLista?: () => void;
}) {
  const [items, setItems] = useState<ItemLista[]>(inicial);
  const { PantallaMiLista, lista } = modulos;
  return (
    <PantallaMiLista
      items={items}
      onToggleItem={(nombre) => setItems((prev) => lista.alternarEstadoItemLista(prev, nombre))}
      onToggleCompra={(nombre) => setItems((prev) => lista.alternarMarcaCompra(prev, nombre))}
      onQuitarItem={noop}
      onArmarOtraLista={onArmarOtraLista}
      onIrInicio={noop}
    />
  );
}

async function abrirListaDeCompras(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /Lista de compras/ }));
}

const filasCompra = () => within(screen.getByRole('list', { name: 'Lista de compras' })).getAllByRole('listitem');
const nombreDe = (fila: HTMLElement) => within(fila).getByRole('checkbox').closest('label')!.querySelector('span.flex-1')!;
const cajaVisual = (fila: HTMLElement) => within(fila).getByRole('checkbox').nextElementSibling as HTMLElement;

describe('V6 ajustes finales de UX/UI: Mi lista', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('R1. En la Lista de compras los pendientes van en bordó con nombre y cantidad en blanco y casilla con borde blanco', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    render(<Contenedor modulos={m} inicial={m.generada} />);
    await abrirListaDeCompras(user);

    for (const fila of filasCompra()) {
      expect(fila).toHaveAttribute('data-estado', 'pendiente');
      expect(fila).toHaveClass('bg-[#782438]');
      expect(nombreDe(fila)).toHaveClass('text-white');
      expect(nombreDe(fila)).not.toHaveClass('line-through');
      expect(cajaVisual(fila)).toHaveClass('border-white');
      expect(within(fila).getByRole('checkbox')).not.toBeChecked();
    }
    const huevo = filasCompra().find((f) => nombreDe(f).textContent === 'Huevo')!;
    expect(within(huevo).getByText('≈ 2 huevos (100 g)')).toHaveClass('text-white');
  });

  it('R2. Al marcar la fila pasa de bordó a neutro y tachada sin cambiar de lugar, y al desmarcar recupera el bordó', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    render(<Contenedor modulos={m} inicial={m.generada} />);
    await abrirListaDeCompras(user);

    const antes = filasCompra().map((f) => nombreDe(f).textContent);
    const posicion = antes.indexOf('Huevo');
    await user.click(screen.getByRole('checkbox', { name: /Huevo/ }));

    let filas = filasCompra();
    expect(filas.map((f) => nombreDe(f).textContent)).toEqual(antes);
    const marcada = filas[posicion];
    expect(marcada).toHaveAttribute('data-estado', 'comprado');
    expect(marcada).toHaveClass('bg-[#F5F2E3]');
    expect(marcada).not.toHaveClass('bg-[#782438]');
    expect(nombreDe(marcada)).toHaveClass('line-through', 'text-[#4A5A4E]');
    expect(within(marcada).getByText('≈ 2 huevos (100 g)')).toHaveClass('line-through', 'text-[#4A5A4E]');
    expect(cajaVisual(marcada)).toHaveClass('bg-[#1F4036]', 'border-[#1F4036]', 'text-white');
    expect(within(marcada).getByRole('checkbox')).toBeChecked();
    // Las demás filas siguen en bordó
    for (const [i, fila] of filas.entries()) {
      if (i !== posicion) expect(fila).toHaveClass('bg-[#782438]');
    }

    await user.click(screen.getByRole('checkbox', { name: /Huevo/ }));
    filas = filasCompra();
    expect(filas.map((f) => nombreDe(f).textContent)).toEqual(antes);
    expect(filas[posicion]).toHaveAttribute('data-estado', 'pendiente');
    expect(filas[posicion]).toHaveClass('bg-[#782438]');
    expect(nombreDe(filas[posicion])).not.toHaveClass('line-through');
    expect(within(filas[posicion]).getByRole('checkbox')).not.toBeChecked();
  });

  it('R3. En la vista general los pendientes también van en bordó, lo comprado en neutro y tachado, y la marca de compra se refleja', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    render(<Contenedor modulos={m} inicial={m.generada} />);

    const pendientes = () => document.querySelectorAll('li[data-estado="pendiente"]');
    const comprados = () => document.querySelectorAll('li[data-estado="comprado"]');
    expect(pendientes().length).toBe(m.generada.filter((i) => i.estado === 'comprar').length);
    expect(comprados()).toHaveLength(1);
    for (const li of Array.from(pendientes())) expect(li).toHaveClass('bg-[#782438]');
    const espinaca = screen.getByRole('button', { name: /Espinaca/ });
    expect(espinaca.closest('li')).toHaveClass('bg-[#F5F2E3]');
    expect(within(espinaca).getByText('Espinaca')).toHaveClass('line-through');

    // Marcar el huevo comprando lo deja como comprado también en la vista general
    await abrirListaDeCompras(user);
    await user.click(screen.getByRole('checkbox', { name: /Huevo/ }));
    await user.click(screen.getByRole('button', { name: /Vista general/ }));
    expect(comprados()).toHaveLength(2);
    const huevo = screen.getByRole('button', { name: /Huevo/ });
    expect(huevo.closest('li')).toHaveClass('bg-[#F5F2E3]');
    expect(within(huevo).getByText('Huevo')).toHaveClass('line-through');

    // Tocar el huevo en la vista general lo devuelve a pendiente y bordó
    await user.click(huevo);
    expect(screen.getByRole('button', { name: /Huevo/ }).closest('li')).toHaveClass('bg-[#782438]');
  });

  it('R4. El resumen muestra solo pendientes, porcentaje completado y barra, sin el recuento M de N ni ya los tengo', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    render(<Contenedor modulos={m} inicial={m.generada} />);
    await abrirListaDeCompras(user);

    const total = filasCompra().length;
    const pendientes = screen.getByText(`${total} pendientes`);
    expect(pendientes).toHaveClass('text-[#782438]');
    const porcentaje = screen.getByTestId('progreso-porcentaje');
    expect(porcentaje).toHaveTextContent('0 % completado');
    expect(porcentaje).toHaveClass('text-[#1F4036]');
    const barra = screen.getByRole('progressbar');
    expect(barra.firstElementChild).toHaveClass('bg-[#1F4036]');
    expect(barra.firstElementChild).toHaveStyle({ width: '0%' });
    expect(screen.queryByText(new RegExp(`0 de ${total}`))).not.toBeInTheDocument();
    expect(screen.queryByText(/ya los tengo/)).not.toBeInTheDocument();
    expect(screen.queryByText(/marcados?$/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /Huevo/ }));
    expect(screen.getByText(`${total - 1} pendientes`)).toBeInTheDocument();
    expect(screen.getByTestId('progreso-porcentaje')).toHaveTextContent(`${Math.round(100 / total)} % completado`);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', String(total));
    expect(screen.getByRole('progressbar').firstElementChild).toHaveStyle({ width: `${Math.round(100 / total)}%` });
    expect(screen.getByRole('progressbar')).toHaveAccessibleName(`Progreso de compras: 1 de ${total}`);
  });

  it('R5. Al marcar todo aparece solo Compra completa, sin role status adicional, y la lista sigue visible y tachada', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    render(<Contenedor modulos={m} inicial={m.generada} />);
    await abrirListaDeCompras(user);

    expect(screen.queryByText('Compra completa')).not.toBeInTheDocument();
    const total = filasCompra().length;
    for (const caja of screen.getAllByRole('checkbox')) await user.click(caja);

    expect(screen.getByText('Compra completa')).toBeInTheDocument();
    expect(screen.queryByText(/Marcaste todos/)).not.toBeInTheDocument();
    expect(screen.queryAllByRole('status')).toHaveLength(0);
    expect(screen.getByTestId('aviso-compra-completa')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByTestId('progreso-porcentaje')).toHaveTextContent('100 % completado');
    const filas = filasCompra();
    expect(filas).toHaveLength(total);
    for (const fila of filas) {
      expect(fila).toHaveAttribute('data-estado', 'comprado');
      expect(nombreDe(fila)).toHaveClass('line-through');
    }
  });

  it('R6. Mostrar solo pendientes es un interruptor sin textos Activado o Desactivado, filtra la vista general y no aparece en la Lista de compras', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    render(<Contenedor modulos={m} inicial={m.generada} />);

    const interruptor = screen.getByRole('switch', { name: 'Mostrar solo pendientes' });
    expect(interruptor).toHaveAttribute('aria-checked', 'false');
    expect(interruptor).toHaveClass('min-h-[44px]');
    expect(screen.queryByText('Activado')).not.toBeInTheDocument();
    expect(screen.queryByText('Desactivado')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Espinaca/ })).toBeInTheDocument();

    await user.click(interruptor);
    expect(screen.getByRole('switch', { name: 'Mostrar solo pendientes' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByText('Activado')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Espinaca/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Huevo/ })).toBeInTheDocument();

    await abrirListaDeCompras(user);
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByText('Mostrar solo pendientes')).not.toBeInTheDocument();
  });

  it('R7. Armar otra lista usa el verde institucional, conserva su acción y Mi lista ya no tiene un segundo Borrar todo', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    const armar = vi.fn();
    const { container } = render(<Contenedor modulos={m} inicial={m.generada} onArmarOtraLista={armar} />);

    const boton = screen.getByRole('button', { name: 'Armar otra lista' });
    expect(boton).toHaveClass('bg-[#1F4036]', 'text-white');
    expect(boton).not.toHaveClass('bg-[#B4500F]');
    expect(container.innerHTML).not.toContain('B4500F');
    await user.click(boton);
    expect(armar).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: /Borrar todo/ })).not.toBeInTheDocument();
  });

  it('R8. Las marcas y el estado de las filas se conservan al volver a montar la pantalla con la lista guardada', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    const primera = render(<Contenedor modulos={m} inicial={m.generada} />);
    await abrirListaDeCompras(user);
    await user.click(screen.getByRole('checkbox', { name: /Huevo/ }));
    const guardada = m.lista.alternarMarcaCompra(m.generada, 'Huevo');
    primera.unmount();

    // La lista guardada se serializa y se lee igual que lo hace el almacenamiento local
    const recargada = JSON.parse(JSON.stringify(guardada)) as ItemLista[];
    render(<Contenedor modulos={m} inicial={recargada} />);
    await abrirListaDeCompras(user);
    expect(screen.getByRole('checkbox', { name: /Huevo/ })).toBeChecked();
    const fila = screen.getByRole('checkbox', { name: /Huevo/ }).closest('li')!;
    expect(fila).toHaveAttribute('data-estado', 'comprado');
    expect(screen.getByTestId('progreso-porcentaje')).not.toHaveTextContent('0 % completado');
  });

  it('R9. El contraste y las áreas táctiles cumplen lo mínimo y el estado no depende solo del color', async () => {
    // Cálculo de contraste WCAG con los colores institucionales de la tarea
    const luminancia = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contraste = (a: string, b: string) => {
      const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
      return (x + 0.05) / (y + 0.05);
    };
    expect(contraste('#FFFFFF', '#782438')).toBeGreaterThanOrEqual(7);
    expect(contraste('#4A5A4E', '#F5F2E3')).toBeGreaterThanOrEqual(4.5);
    expect(contraste('#1F4036', '#FFFFFF')).toBeGreaterThanOrEqual(7);
    expect(contraste('#FFFFFF', '#1F4036')).toBeGreaterThanOrEqual(7);
    expect(contraste('#782438', '#FFFFFF')).toBeGreaterThanOrEqual(7);
    expect(contraste('#1F4036', '#F5F2E3')).toBeGreaterThanOrEqual(7);
    expect(contraste('#782438', '#F5F2E3')).toBeGreaterThanOrEqual(4.5);

    const m = await cargar();
    const user = userEvent.setup();
    render(<Contenedor modulos={m} inicial={m.generada} />);
    await abrirListaDeCompras(user);
    for (const fila of filasCompra()) {
      expect(within(fila).getByRole('checkbox').closest('label')).toHaveClass('min-h-[56px]');
      // La marca no es solo color: casilla con tilde, casilla nativa y tachado
      expect(within(fila).getByRole('checkbox')).toBeInTheDocument();
      expect(cajaVisual(fila).querySelector('svg')).not.toBeNull();
    }
    await user.click(screen.getAllByRole('checkbox')[0]);
    const primera = filasCompra()[0];
    expect(within(primera).getByRole('checkbox')).toBeChecked();
    expect(nombreDe(primera)).toHaveClass('line-through');
  });
});

describe('V6 ajustes finales de UX/UI: nota Sin TACC del detalle', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  const SIN_TACC: Enfoque[] = ['Sin TACC'];

  it('S1. UX-13. La nota general repetida ya no aparece en las preparaciones condicionales, y la indicación breve por producto se conserva', async () => {
    const m = await cargar();
    const { PanelDetallePreparacion, porCodigo } = m;
    const { unmount } = render(
      <PanelDetallePreparacion preparacion={porCodigo.get('D1')!} enfoques={SIN_TACC} modo="planificar" onClose={noop} />
    );
    expect(screen.queryByText(NOTA_NUEVA)).not.toBeInTheDocument();
    expect(screen.queryByText(NOTA_ANTERIOR)).not.toBeInTheDocument();
    expect(screen.queryByText(/Aviso Sin TACC/)).not.toBeInTheDocument();
    unmount();

    // C15 es condicional como base: con Sin TACC elegido muestra la nota y los productos a verificar
    render(
      <PanelDetallePreparacion preparacion={porCodigo.get('C15')!} enfoques={SIN_TACC} modo="planificar" onClose={noop} />
    );
    expect(screen.queryByText(NOTA_NUEVA)).not.toBeInTheDocument();
    expect(screen.getAllByText('Verificar sello Sin TACC').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Productos a verificar antes de comprar/)).not.toBeInTheDocument();
  });

  it('S2. La nota no aparece sin elegir Sin TACC ni en las preparaciones aptas, y las pautas de higiene siguen disponibles', async () => {
    const m = await cargar();
    const { PanelDetallePreparacion, porCodigo } = m;
    const { rerender } = render(
      <PanelDetallePreparacion preparacion={porCodigo.get('D1')!} enfoques={[]} modo="planificar" onClose={noop} />
    );
    expect(screen.queryByText(NOTA_NUEVA)).not.toBeInTheDocument();
    expect(screen.queryByText(NOTA_ANTERIOR)).not.toBeInTheDocument();

    rerender(
      <PanelDetallePreparacion preparacion={porCodigo.get('A5')!} enfoques={SIN_TACC} modo="planificar" onClose={noop} />
    );
    expect(screen.queryByText(NOTA_NUEVA)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pautas de higiene y seguridad' })).toBeInTheDocument();
  });

  it('S3. Las advertencias específicas de gluten siguen en las pautas de una preparación condicional, sin repetir el aviso general de sello y registro', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    const { PanelDetallePreparacion, porCodigo } = m;
    render(
      <PanelDetallePreparacion preparacion={porCodigo.get('D1')!} enfoques={SIN_TACC} modo="planificar" onClose={noop} />
    );
    await user.click(screen.getByRole('button', { name: 'Pautas de higiene y seguridad' }));
    expect(screen.getByText('Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten.')).toBeInTheDocument();
    expect(screen.getByText('Evitá ingredientes compartidos contaminados.')).toBeInTheDocument();
    expect(screen.queryByText(/sello oficial Sin TACC/)).not.toBeInTheDocument();
  });
});

describe('V6 ajustes finales de UX/UI: aviso de guardado local y Borrar todo único', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
    window.localStorage.clear();
  });

  // La aplicación guarda la lista dentro de un envoltorio { version, data }. La prueba siembra un arreglo simple, que se acepta como formato anterior.
  function listaGuardada(): unknown[] {
    const valor = JSON.parse(window.localStorage.getItem('mm-mi-lista') ?? '[]');
    return Array.isArray(valor) ? valor : (valor?.data ?? []);
  }

  async function montarApp(guardada: ItemLista[]) {
    window.localStorage.setItem('mm-vista', JSON.stringify('lista'));
    window.localStorage.setItem('mm-mi-lista', JSON.stringify(guardada));
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { default: App } = await import('../App');
    return render(<App />);
  }

  it('B1. Hay un único Restablecer todos los datos de la aplicación, con el texto nuevo de guardado, en bordó y con fondo neutro, y conserva la confirmación', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    await montarApp(m.generada);

    expect(screen.getAllByRole('button', { name: /Restablecer todos los datos/ })).toHaveLength(1);
    const aviso = screen.getByLabelText('Aviso de guardado en el dispositivo');
    expect(
      within(aviso).getByText(
        'Tu lista se guarda automáticamente en este dispositivo. Si cambiás de dispositivo o borrás los datos del navegador, se perderá.'
      )
    ).toBeInTheDocument();
    expect(aviso).toHaveClass('bg-[#F5F2E3]');
    const borrar = within(aviso).getByRole('button', { name: 'Restablecer todos los datos de la aplicación' });
    expect(borrar).toHaveClass('text-[#782438]', 'bg-transparent', 'min-h-[44px]');
    expect(borrar).not.toHaveClass('text-[#B3261E]');
    expect(screen.queryByText(/Lo que elegís acá se guarda solo/)).not.toBeInTheDocument();

    // Pide confirmación antes de borrar y Cancelar no borra nada
    await user.click(borrar);
    expect(screen.getByText('¿Restablecer todos los datos de la aplicación?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByText('¿Restablecer todos los datos de la aplicación?')).not.toBeInTheDocument();
    expect(listaGuardada()).toHaveLength(m.generada.length);

    // Confirmar vacía la lista
    await user.click(screen.getByRole('button', { name: 'Restablecer todos los datos de la aplicación' }));
    await user.click(screen.getByRole('button', { name: 'Sí, restablecer todo' }));
    expect(listaGuardada()).toEqual([]);
  });

  it('B2. Las marcas de compra sobreviven a cerrar y volver a abrir la aplicación', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    const primera = await montarApp(m.generada);
    await user.click(screen.getByRole('button', { name: /Lista de compras/ }));
    await user.click(screen.getByRole('checkbox', { name: /Huevo/ }));
    expect(screen.getByRole('checkbox', { name: /Huevo/ })).toBeChecked();
    primera.unmount();

    const { default: App } = await import('../App');
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Lista de compras/ }));
    expect(screen.getByRole('checkbox', { name: /Huevo/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Huevo/ }).closest('li')).toHaveAttribute('data-estado', 'comprado');
  });
});

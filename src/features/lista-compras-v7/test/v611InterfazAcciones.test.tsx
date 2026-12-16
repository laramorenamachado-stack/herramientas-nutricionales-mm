import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const FLAGS = {
  MOSTRAR_CANTIDADES_EN_DETALLE: true,
  MOSTRAR_CANTIDADES_EN_LISTA: true,
  MOSTRAR_COPIAR_PENDIENTES: false,
  MOSTRAR_NUTRICION_EN_DETALLE: true,
  MOSTRAR_MARCAS_REFERENCIA: true,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: true,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1 as const,
};

async function cargar() {
  vi.resetModules();
  vi.doMock('../config/flags', () => FLAGS);
  const lista = await import('../components/PantallaMiLista');
  const plan = await import('../components/FlujoPlanificar');
  const pers = await import('../components/PersonalizarIngredientes');
  const catalogo = await import('../data/catalogoRevision');
  const productos = await import('../lib/misProductos');
  const datos = await import('../data/datosNutricion');
  return { ...lista, ...plan, ...pers, ...catalogo, ...productos, ...datos };
}

const noop = () => {};

describe('V6.1.1 interfaz: acciones separadas, aviso de incumplimiento y eliminación de productos', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('I1. Mi lista ofrece «Borrar lista de compras» y no ofrece «Restablecer todos los datos de la aplicación»', async () => {
    const m = await cargar();
    const onBorrar = vi.fn();
    const items = [{ nombre: 'Huevo', categoria: 'Huevos', estado: 'comprar', comidas: ['Almuerzo'] }] as never[];
    render(
      <m.PantallaMiLista items={items} onToggleItem={noop} onQuitarItem={noop} onArmarOtraLista={noop} onSolicitarBorrarLista={onBorrar} onIrInicio={noop} />
    );
    const boton = screen.getByRole('button', { name: /Borrar lista de compras/ });
    await userEvent.setup().click(boton);
    expect(onBorrar).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: /Restablecer todos los datos/ })).toBeNull();
  });

  it('I2. Una preparación elegida que deja de cumplir el enfoque queda elegida y muestra el aviso', async () => {
    const m = await cargar();
    // V7: M9 pasó a no apta Sin TACC al sumar avena. Se usa C1, apta Sin TACC, con Pan integral en lugar de Zanahoria.
    const m9 = m.obtenerCatalogoActivo().find((p) => p.codigo === 'C1')!;
    const control = {
      contexto: { sustituciones: [{ codigo: 'C1', original: 'Zanahoria', destino: { tipo: 'catalogo', alimento: 'Pan integral' } }], productos: [] },
      onGuardarSustitucion: noop, onQuitarSustitucion: noop, onRestablecer: noop, onGuardarProducto: noop, onEliminarProducto: noop,
    } as never;
    render(
      <m.FlujoPlanificar etapa={4} onCambiarEtapa={noop} enfoques={['Sin TACC']} onCambiarEnfoques={noop} comidasElegidas={[m9.comida]} onCambiarComidas={noop}
        preparacionesElegidas={['C1']} onCambiarPreparaciones={noop} onGenerarLista={noop} onVolverInicio={noop} personalizador={control} />
    );
    const aviso = screen.getAllByTestId('aviso-incumple-enfoque')[0];
    expect(within(aviso).getByText(/Con tus cambios ya no cumple el enfoque Sin TACC/)).toBeInTheDocument();
    expect(aviso).toHaveAttribute('role', 'status');
  });

  it('I3. Eliminar un producto usado en preparaciones personalizadas lista cuáles se afectan y pide confirmación', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    const r = m.validarBorradorProducto(
      { ...m.borradorVacio(), nombre: 'Queso untable casero', categoria: 'Lácteos', energia: '200', proteinas: '10', hidratos: '5', grasas: '16', origenAnimal: 'ninguno' },
      { nombresCatalogo: [], productosExistentes: [] }
    );
    const productos = m.agregarProducto([], r.producto!);
    m.registrarProductosPersonales(productos);
    const onEliminar = vi.fn();
    const m1 = m.obtenerCatalogoActivo().find((p) => p.codigo === 'M1')!;
    const control = {
      contexto: { sustituciones: [{ codigo: 'M1', original: 'Queso Port Salut', destino: { tipo: 'mio', id: productos[0].id } }], productos },
      onGuardarSustitucion: noop, onQuitarSustitucion: noop, onRestablecer: noop, onGuardarProducto: noop, onEliminarProducto: onEliminar,
    } as never;
    render(<m.PersonalizarIngredientes preparacion={m1} enfoques={[]} control={control} onCerrar={noop} vistaInicial={{ tipo: 'productos' }} />);
    await user.click(screen.getByRole('button', { name: /Eliminar producto personalizado Queso untable casero/ }));
    expect(screen.getByTestId('confirmar-eliminar-producto').textContent).toMatch(/Se usa en 1 preparación personalizada/);
    expect(within(screen.getByTestId('preparaciones-afectadas')).getByText(new RegExp(m1.nombre.slice(0, 12)))).toBeInTheDocument();
    expect(onEliminar).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Sí, eliminar producto' }));
    expect(onEliminar).toHaveBeenCalledWith(productos[0].id);
  });

  it('I4. El detalle ofrece «Restablecer preparación original» solo cuando la preparación está personalizada', async () => {
    const m = await cargar();
    const { PanelDetallePreparacion } = await import('../components/PanelDetallePreparacion');
    const m1 = m.obtenerCatalogoActivo().find((p) => p.codigo === 'M1')!;
    const base = { contexto: { sustituciones: [], productos: [] }, onGuardarSustitucion: noop, onQuitarSustitucion: noop, onRestablecer: noop, onGuardarProducto: noop, onEliminarProducto: noop } as never;
    const { unmount } = render(<PanelDetallePreparacion preparacion={m1} enfoques={[]} modo="planificar" personalizador={base} onClose={noop} />);
    expect(screen.queryByRole('button', { name: /Restablecer preparación original/ })).toBeNull();
    unmount();
    const conCambio = {
      contexto: { sustituciones: [{ codigo: 'M1', original: 'Pollo', destino: { tipo: 'catalogo', alimento: 'Garbanzos' } }], productos: [] },
      onGuardarSustitucion: noop, onQuitarSustitucion: noop, onRestablecer: noop, onGuardarProducto: noop, onEliminarProducto: noop,
    } as never;
    render(<PanelDetallePreparacion preparacion={m1} enfoques={[]} modo="planificar" personalizador={conCambio} onClose={noop} />);
    expect(screen.getAllByRole('button', { name: /Restablecer preparación original/ }).length).toBeGreaterThan(0);
  });
});

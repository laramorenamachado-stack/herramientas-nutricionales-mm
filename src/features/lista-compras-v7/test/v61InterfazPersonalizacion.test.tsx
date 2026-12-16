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
  const panel = await import('../components/PanelDetallePreparacion');
  const catalogo = await import('../data/catalogoRevision');
  const productos = await import('../lib/misProductos');
  const datos = await import('../data/datosNutricion');
  return { ...panel, ...catalogo, ...productos, ...datos };
}

describe('V6.1 interfaz de personalización', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('U1. Sin controlador de personalización el detalle no muestra el botón (comportamiento de V6)', async () => {
    const m = await cargar();
    const prep = m.obtenerCatalogoActivo().find((p) => p.codigo === 'M1')!;
    render(<m.PanelDetallePreparacion preparacion={prep} enfoques={[]} modo="planificar" onClose={() => {}} />);
    expect(screen.queryByRole('button', { name: /Personalizar ingredientes/ })).toBeNull();
  });

  it('U2. Con controlador hay un único botón «Personalizar ingredientes» y no aparece «Restablecer preparación original»', async () => {
    const m = await cargar();
    const prep = m.obtenerCatalogoActivo().find((p) => p.codigo === 'M1')!;
    const control = {
      contexto: { sustituciones: [], productos: [] },
      onGuardarSustitucion: vi.fn(),
      onQuitarSustitucion: vi.fn(),
      onRestablecer: vi.fn(),
      onGuardarProducto: vi.fn(),
      onEliminarProducto: vi.fn(),
    };
    render(<m.PanelDetallePreparacion preparacion={prep} enfoques={[]} modo="planificar" personalizador={control} onClose={() => {}} />);
    expect(screen.getAllByRole('button', { name: /Personalizar ingredientes/ })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /Restablecer preparación original/ })).toBeNull();
    expect(screen.queryByText('Personalizada')).toBeNull();
  });

  it('U3. La hoja ofrece las modalidades en orden de prioridad (cargar producto, productos guardados, catálogo) y se cierra con Escape sin cerrar el detalle', async () => {
    const m = await cargar();
    const onClose = vi.fn();
    const prep = m.obtenerCatalogoActivo().find((p) => p.codigo === 'M1')!;
    const control = {
      contexto: { sustituciones: [], productos: [] },
      onGuardarSustitucion: vi.fn(),
      onQuitarSustitucion: vi.fn(),
      onRestablecer: vi.fn(),
      onGuardarProducto: vi.fn(),
      onEliminarProducto: vi.fn(),
    };
    const usuario = userEvent.setup();
    render(<m.PanelDetallePreparacion preparacion={prep} enfoques={[]} modo="planificar" personalizador={control} onClose={onClose} />);
    await usuario.click(screen.getByRole('button', { name: /Personalizar ingredientes/ }));
    const hoja = await screen.findAllByRole('dialog');
    expect(hoja.length).toBeGreaterThanOrEqual(2);
    await usuario.click(screen.getAllByRole('button', { name: /Cambiar/ })[0]);
    // Orden de prioridad. El pan integral de M1 tiene un reemplazo validado, por eso aparece la pestaña de sugeridas.
    const nombres = screen.getAllByRole('tab').map((x) => x.textContent);
    expect(nombres).toEqual([
      'Cargar un producto del supermercado',
      'Mis productos guardados (0)',
      'Alternativas sugeridas',
      'Buscar otro alimento en el catálogo',
    ]);
    await usuario.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('U4. Una preparación personalizada muestra el chip, el reemplazo y el botón para volver al original', async () => {
    const m = await cargar();
    const prep = m.obtenerCatalogoActivo().find((p) => p.codigo === 'M1')!;
    const control = {
      contexto: { sustituciones: [{ codigo: 'M1', original: 'Pollo', destino: { tipo: 'catalogo' as const, alimento: 'Garbanzos' } }], productos: [] },
      onGuardarSustitucion: vi.fn(),
      onQuitarSustitucion: vi.fn(),
      onRestablecer: vi.fn(),
      onGuardarProducto: vi.fn(),
      onEliminarProducto: vi.fn(),
    };
    const usuario = userEvent.setup();
    render(<m.PanelDetallePreparacion preparacion={prep} enfoques={[]} modo="planificar" personalizador={control} onClose={() => {}} />);
    expect(screen.getByText('Personalizada')).toBeTruthy();
    const fila = screen.getAllByText('Garbanzos', { selector: 'span' })[0].closest('li')!;
    expect(within(fila).getByText(/Reemplaza a Pollo/)).toBeTruthy();
    await usuario.click(screen.getByRole('button', { name: /Restablecer preparación original/ }));
    expect(control.onRestablecer).toHaveBeenCalledWith('M1');
  });

  it('U5. El formulario de producto valida en pantalla: sin nombre no guarda y el enlace al listado de ANMAT solo aparece con Sin TACC declarado', async () => {
    const m = await cargar();
    const prep = m.obtenerCatalogoActivo().find((p) => p.codigo === 'M1')!;
    const control = {
      contexto: { sustituciones: [], productos: [] },
      onGuardarSustitucion: vi.fn(),
      onQuitarSustitucion: vi.fn(),
      onRestablecer: vi.fn(),
      onGuardarProducto: vi.fn(),
      onEliminarProducto: vi.fn(),
    };
    const usuario = userEvent.setup();
    render(<m.PanelDetallePreparacion preparacion={prep} enfoques={[]} modo="planificar" personalizador={control} onClose={() => {}} />);
    await usuario.click(screen.getByRole('button', { name: /Personalizar ingredientes/ }));
    await usuario.click(screen.getAllByRole('button', { name: /Cambiar/ })[0]);
    await usuario.click(screen.getByRole('button', { name: 'Cargar un producto del supermercado', hidden: false }));
    await usuario.click(screen.getByRole('button', { name: /Guardar producto/ }));
    expect(control.onGuardarProducto).not.toHaveBeenCalled();
    expect(screen.queryByRole('link', { name: /ANMAT/ })).toBeNull();
  });
});

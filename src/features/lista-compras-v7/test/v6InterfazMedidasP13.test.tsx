import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';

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

const FLAGS_DETALLE = {
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_CANTIDADES_EN_DETALLE: true,
  USAR_VARIANTES_SIN_TACC: true,
};

const noop = () => {};

async function cargar(flags: Partial<typeof FLAGS_BASE>) {
  vi.resetModules();
  vi.doMock('../config/flags', () => ({ ...FLAGS_BASE, ...flags }));
  const { PanelDetallePreparacion } = await import('../components/PanelDetallePreparacion');
  const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
  const porCodigo = new Map(obtenerCatalogoActivo().map((p) => [p.codigo, p]));
  return { PanelDetallePreparacion, porCodigo };
}

// Fila de la lista de ingredientes: nombre en negrita y cantidad a la derecha.
function fila(alimento: string, cantidad: string): HTMLElement {
  const li = screen
    .getAllByText(alimento, { selector: 'span' })
    .map((el) => el.closest('li'))
    .find((el): el is HTMLLIElement => el !== null && within(el).queryByText(cantidad) !== null);
  if (!li) throw new Error(`No hay fila de ${alimento} con ${cantidad}`);
  return li;
}

function medidaDe(li: HTMLElement): string | null {
  const p = li.querySelector('p');
  return p ? (p.textContent ?? '') : null;
}

describe('P13: medidas caseras en el detalle de la preparación', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('U1. Muestra la medida visible recomendada debajo del ingrediente y deja solo el gramaje donde no hay medida', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar(FLAGS_DETALLE);
    render(<PanelDetallePreparacion preparacion={porCodigo.get('D8')!} enfoques={[]} modo="planificar" onClose={noop} />);
    expect(medidaDe(fila('Huevo', '50 g'))).toBe('1 unidad');
    expect(medidaDe(fila('Queso cremoso', '50 g'))).toBe('1½ porciones chicas (5 × 3,5 × 1 cm cada una)');
    expect(medidaDe(fila('Agua', '80 ml'))).toBe('1 pocillo de café de 80 ml');
    // Harina de garbanzos tiene solo una propuesta condicionada: no se muestra
    expect(medidaDe(fila('Harina de garbanzos', '60 g'))).toBeNull();
    expect(screen.getByText('Las medidas caseras son aproximadas')).toBeInTheDocument();
  });

  it('U2. No recupera medidas antiguas ni muestra referencias de compra en bruto', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar(FLAGS_DETALLE);
    render(<PanelDetallePreparacion preparacion={porCodigo.get('D13')!} enfoques={[]} modo="planificar" onClose={noop} />);
    expect(medidaDe(fila('Pan integral', '60 g'))).toBe('2½ rodajas de pan tipo molde');
    expect(medidaDe(fila('Aceite', '5 ml'))).toBe('1 cucharadita de té al ras');
    // Garbanzos: la medida antigua era una referencia de plato sin diámetro, y la propuesta está condicionada
    expect(medidaDe(fila('Garbanzos', '100 g'))).toBeNull();
    // Tomate: solo hay una referencia de compra en bruto
    expect(medidaDe(fila('Tomate', '80 g'))).toBeNull();
    expect(screen.queryByText(/2 y 1\/3/)).not.toBeInTheDocument();
    expect(screen.queryByText(/orientación de compra/)).not.toBeInTheDocument();
    expect(screen.queryByText(/plato playo/)).not.toBeInTheDocument();
  });

  it('U3. La versión Sin TACC usa sus propias filas: el sustituto no hereda medida y las propuestas condicionadas no aparecen', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar(FLAGS_DETALLE);
    const { unmount } = render(
      <PanelDetallePreparacion preparacion={porCodigo.get('D4')!} enfoques={[]} modo="planificar" onClose={noop} />
    );
    expect(medidaDe(fila('Huevo', '100 g'))).toBe('2 unidades');
    expect(medidaDe(fila('Leche', '50 ml'))).toBe('¼ de taza de 200 ml');
    expect(medidaDe(fila('Yogur alto en proteínas', '100 g'))).toBe('½ pote de 200 g');
    expect(medidaDe(fila('Avena', '40 g'))).toBeNull();
    unmount();

    render(<PanelDetallePreparacion preparacion={porCodigo.get('D4')!} enfoques={['Sin TACC']} modo="planificar" onClose={noop} />);
    expect(medidaDe(fila('Huevo', '100 g'))).toBe('2 unidades');
    expect(medidaDe(fila('Leche', '50 ml'))).toBe('¼ de taza de 200 ml');
    // Harina de arroz es el sustituto: tiene una propuesta condicionada en el CSV y no se muestra
    expect(medidaDe(fila('Harina de arroz', '40 g'))).toBeNull();
    expect(screen.queryByText(/⅓ taza/)).not.toBeInTheDocument();
  });

  it('U4. Una preparación sin ninguna medida visible no muestra la nota al pie', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar(FLAGS_DETALLE);
    render(<PanelDetallePreparacion preparacion={porCodigo.get('A2')!} enfoques={[]} modo="planificar" onClose={noop} />);
    expect(screen.getAllByText('Tofu', { selector: 'span' }).length).toBeGreaterThan(0);
    expect(screen.queryByText('Las medidas caseras son aproximadas')).not.toBeInTheDocument();
  });

  it('U5. Con todas las banderas apagadas no aparece ninguna medida casera ni la nota al pie', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar({});
    render(<PanelDetallePreparacion preparacion={porCodigo.get('D8')!} enfoques={[]} modo="planificar" onClose={noop} />);
    expect(screen.queryByText('Las medidas caseras son aproximadas')).not.toBeInTheDocument();
    expect(screen.queryByText('1 pocillo de café de 80 ml')).not.toBeInTheDocument();
    expect(screen.queryByText('1 unidad')).not.toBeInTheDocument();
  });

  it('U6. El gramaje queda alineado a la derecha en todas las filas, con y sin medida', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar(FLAGS_DETALLE);
    render(<PanelDetallePreparacion preparacion={porCodigo.get('D8')!} enfoques={[]} modo="planificar" onClose={noop} />);
    for (const [alimento, cantidad] of [['Huevo', '50 g'], ['Harina de garbanzos', '60 g']] as const) {
      const li = fila(alimento, cantidad);
      expect(within(li).getByText(cantidad)).toHaveClass('text-right');
    }
  });

  it('U7. Pollo: la medida se identifica como corte crudo y el gramaje cocido de 80 g no cambia, en la versión base y en Sin TACC', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar(FLAGS_DETALLE);
    const { unmount } = render(
      <PanelDetallePreparacion preparacion={porCodigo.get('D15')!} enfoques={[]} modo="planificar" onClose={noop} />
    );
    expect(medidaDe(fila('Pollo', '80 g'))).toBe('1 emincé crudo (16 × 10 cm)');
    unmount();
    render(<PanelDetallePreparacion preparacion={porCodigo.get('D15')!} enfoques={['Sin TACC']} modo="planificar" onClose={noop} />);
    expect(medidaDe(fila('Pollo', '80 g'))).toBe('1 emincé crudo (16 × 10 cm)');
  });

  it('U8. Pollo con todas las banderas apagadas: no aparece la medida del emincé', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar({});
    render(<PanelDetallePreparacion preparacion={porCodigo.get('D15')!} enfoques={[]} modo="planificar" onClose={noop} />);
    expect(screen.queryByText(/emincé/)).not.toBeInTheDocument();
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

const noop = () => {};

async function cargar(flags: Partial<typeof FLAGS_BASE>) {
  vi.resetModules();
  vi.doMock('../config/flags', () => ({ ...FLAGS_BASE, ...flags }));
  const { PanelDetallePreparacion } = await import('../components/PanelDetallePreparacion');
  const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
  const porCodigo = new Map(obtenerCatalogoActivo().map((p) => [p.codigo, p]));
  return { PanelDetallePreparacion, porCodigo };
}

describe('V6 definitivo: detalle con medidas caseras y procedimientos', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('V1. Cada ingrediente muestra el nombre, la medida casera debajo en tipografía secundaria y la cantidad alineada a la derecha, con la nota al pie', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar({
      USAR_CATALOGO_REVISION: true,
      MOSTRAR_CANTIDADES_EN_DETALLE: true,
    });
    render(
      <PanelDetallePreparacion preparacion={porCodigo.get('D8')!} enfoques={[]} modo="planificar" onClose={noop} />
    );
    const filaAgua = screen
      .getAllByText('Agua', { selector: 'span' })
      .map((el) => el.closest('li')!)
      .find((li) => within(li).queryByText('80 ml') !== null)!;
    expect(within(filaAgua).getByText('1 pocillo de café de 80 ml')).toBeInTheDocument();
    const cantidad = within(filaAgua).getByText('80 ml');
    expect(cantidad).toHaveClass('text-right');
    expect(cantidad).toHaveClass('tabular-nums');
    // La medida va dentro de la misma columna que el nombre, debajo de él
    const medida = within(filaAgua).getByText('1 pocillo de café de 80 ml');
    expect(medida.parentElement).toContainElement(within(filaAgua).getByText('Agua'));
    expect(medida).toHaveClass('text-xs');
    expect(screen.getByText('Las medidas caseras son aproximadas')).toBeInTheDocument();
    expect(screen.queryByText(/aprox\./)).not.toBeInTheDocument();
  });

  it('V2. Un ingrediente sin medida casera muestra solo el nombre y la cantidad, y no se inventa ninguna', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar({
      USAR_CATALOGO_REVISION: true,
      USAR_VARIANTES_SIN_TACC: true,
      MOSTRAR_CANTIDADES_EN_DETALLE: true,
    });
    render(
      <PanelDetallePreparacion preparacion={porCodigo.get('D1')!} enfoques={['Sin TACC']} modo="planificar" onClose={noop} />
    );
    const fila = screen
      .getAllByText('Tortilla sin TACC', { selector: 'span' })
      .map((el) => el.closest('li')!)
      .find((li) => within(li).queryByText('40 g') !== null)!;
    expect(within(fila).getByText('40 g')).toBeInTheDocument();
    expect(fila.querySelectorAll('p')).toHaveLength(0);
  });

  it('V3. Con el catálogo V6 se ven los pasos nuevos, la nota de la variante Sin TACC y las pautas de higiene plegadas en cinco bloques, sin repetir el aviso general', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar({
      USAR_CATALOGO_REVISION: true,
      USAR_VARIANTES_SIN_TACC: true,
      MOSTRAR_ETIQUETAS_NUEVAS: true,
    });
    const user = userEvent.setup();
    render(
      <PanelDetallePreparacion preparacion={porCodigo.get('D1')!} enfoques={['Sin TACC']} modo="planificar" onClose={noop} />
    );
    expect(screen.queryByText('[COMPLETAR] pasos de la preparación')).not.toBeInTheDocument();
    expect(screen.queryByText(/^Paso \d$/)).not.toBeInTheDocument();
    // UX01. El aviso general no se repite en el detalle. Queda la nota específica de la variante y los productos a verificar.
    expect(screen.queryByText(/Aviso Sin TACC/)).not.toBeInTheDocument();
    // UX-13. La nota general repetida se eliminó. Queda la indicación breve por producto.
    expect(
      screen.queryByText(
        'Adaptable a Sin TACC. Verificá que los productos envasados sean aptos y evitá la contaminación cruzada durante la preparación.'
      )
    ).not.toBeInTheDocument();
    // Simplificación Sin TACC: sin bloque aparte, la indicación breve va debajo de cada producto a verificar.
    expect(screen.queryByText(/Productos a verificar antes de comprar/)).not.toBeInTheDocument();
    for (const nombre of ['Tortilla sin TACC', 'Queso Port Salut']) {
      const filaProducto = filaDeIngrediente(nombre);
      expect(filaProducto).toHaveTextContent('Verificar sello Sin TACC');
    }

    const boton = screen.getByRole('button', { name: 'Pautas de higiene y seguridad' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText(/Lavá las manos, las superficies/)).not.toBeInTheDocument();
    await user.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    // UX02. Bloques breves con subtítulo. La preparación D1 cocina, tiene verduras y es Sin TACC.
    for (const titulo of [
      'Higiene personal y de utensilios',
      'Lavado de alimentos',
      'Prevención de la contaminación cruzada',
      'Cocción segura',
      'Conservación y recalentamiento',
    ]) {
      expect(screen.getByRole('heading', { name: titulo })).toBeInTheDocument();
    }
    expect(screen.getByText('Lavá las manos, las superficies y los utensilios.')).toBeInTheDocument();
    expect(screen.getByText('Recalentá sobras a 74 °C.')).toBeInTheDocument();
    // Las advertencias Sin TACC se conservan dentro de la prevención de la contaminación cruzada.
    expect(
      screen.getByText('Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten.')
    ).toBeInTheDocument();
    // El aviso general de sello y registro no se repite en las pautas. Vive en el selector de enfoques.
    expect(
      screen.queryByText('Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado.')
    ).not.toBeInTheDocument();
  });

  it('V4. Una preparación base condicional ya no repite el aviso general Sin TACC, las pautas de higiene siguen disponibles y una apta no lista productos a verificar', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar({
      USAR_CATALOGO_REVISION: true,
      USAR_VARIANTES_SIN_TACC: true,
      MOSTRAR_ETIQUETAS_NUEVAS: true,
    });
    // C15 (quinoa, garbanzos, queso) es condicional como preparación base. Sin elegir Sin TACC no muestra ningún aviso Sin TACC.
    const { rerender } = render(
      <PanelDetallePreparacion preparacion={porCodigo.get('C15')!} enfoques={[]} modo="planificar" onClose={noop} />
    );
    expect(screen.queryByText(/Aviso Sin TACC/)).not.toBeInTheDocument();
    expect(screen.queryByText('Verificar sello Sin TACC')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pautas de higiene y seguridad' })).toBeInTheDocument();
    // Con Sin TACC elegido sí indica los productos envasados a verificar, debajo de cada ingrediente.
    rerender(
      <PanelDetallePreparacion preparacion={porCodigo.get('C15')!} enfoques={['Sin TACC']} modo="planificar" onClose={noop} />
    );
    expect(screen.getAllByText('Verificar sello Sin TACC').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Productos a verificar antes de comprar/)).not.toBeInTheDocument();
    // A5 es apta: sin productos a verificar, y las pautas de higiene siguen disponibles
    rerender(
      <PanelDetallePreparacion preparacion={porCodigo.get('A5')!} enfoques={['Sin TACC']} modo="planificar" onClose={noop} />
    );
    expect(screen.queryByText(/Aviso Sin TACC/)).not.toBeInTheDocument();
    expect(screen.queryByText('Verificar sello Sin TACC')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pautas de higiene y seguridad' })).toBeInTheDocument();
  });

  it('V5. Con el catálogo apagado se conserva el comportamiento anterior: receta antigua de A8 y marcador [COMPLETAR] en las demás', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar({});
    const { rerender } = render(
      <PanelDetallePreparacion preparacion={porCodigo.get('A8')!} enfoques={[]} modo="planificar" onClose={noop} />
    );
    expect(screen.getByText('Activá la levadura')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pautas de higiene y seguridad' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Aviso Sin TACC/)).not.toBeInTheDocument();
    rerender(
      <PanelDetallePreparacion preparacion={porCodigo.get('D1')!} enfoques={[]} modo="planificar" onClose={noop} />
    );
    expect(screen.getByText('[COMPLETAR] pasos de la preparación')).toBeInTheDocument();
  });

  it('V6. Con el catálogo activo y las cantidades en detalle apagadas, una preparación con procedimiento nuevo no muestra grupos vacíos', async () => {
    const { PanelDetallePreparacion, porCodigo } = await cargar({ USAR_CATALOGO_REVISION: true });
    render(
      <PanelDetallePreparacion preparacion={porCodigo.get('A8')!} enfoques={[]} modo="planificar" onClose={noop} />
    );
    // UX06. Una única sección Ingredientes con los nombres y sin cantidades mientras la bandera esté apagada.
    expect(screen.queryByText('[COMPLETAR] ingredientes con cantidades')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ingredientes' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Alimentos' })).not.toBeInTheDocument();
    expect(screen.getByText('Harina integral')).toBeInTheDocument();
    expect(screen.queryByText(/\d+ ?(g|ml)\b/)).not.toBeInTheDocument();
    expect(screen.queryByText('Cantidades para 1 persona')).not.toBeInTheDocument();
    expect(screen.getByText(/Mezclá la harina integral con la levadura seca/)).toBeInTheDocument();
  });
});

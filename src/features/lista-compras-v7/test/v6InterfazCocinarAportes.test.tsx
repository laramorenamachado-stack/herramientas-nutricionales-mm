import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const FLAGS_BASE = {
  MOSTRAR_CANTIDADES_EN_DETALLE: false,
  MOSTRAR_CANTIDADES_EN_LISTA: false,
  MOSTRAR_COPIAR_PENDIENTES: false,
  MOSTRAR_MARCAS_REFERENCIA: false,
  MOSTRAR_NUTRICION_EN_DETALLE: false,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: false,
  USAR_VARIANTES_SIN_TACC: false,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1 as const,
};

describe('V6 Cocinar: el botón de armar lista informa qué preparación se decidió cocinar', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('K1. Armar lista con lo que falta entrega los alimentos faltantes y el código de la preparación', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({ ...FLAGS_BASE }));

    const { PanelDetallePreparacion } = await import(
      '../components/PanelDetallePreparacion'
    );
    const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
    const d1 = obtenerCatalogoActivo().find((p) => p.codigo === 'D1');
    if (!d1) throw new Error('No existe la preparación D1');

    const alArmar = vi.fn();
    render(
      <PanelDetallePreparacion
        preparacion={d1}
        enfoques={[]}
        modo="cocinar"
        alimentosEnCasa={['Huevo']}
        onArmarListaFaltantes={alArmar}
        onClose={() => {}}
      />
    );

    await userEvent.click(
      screen.getByRole('button', { name: /Armar lista con lo que falta/ })
    );
    expect(alArmar).toHaveBeenCalledTimes(1);
    expect(alArmar).toHaveBeenCalledWith(
      ['Fajita', 'Queso Port Salut', 'Espinaca'],
      'D1'
    );
  });
});

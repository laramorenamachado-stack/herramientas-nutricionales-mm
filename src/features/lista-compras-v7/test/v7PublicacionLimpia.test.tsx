import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PanelDetallePreparacion } from '../components/PanelDetallePreparacion';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { ALIMENTOS_REVISADOS, PENDIENTES } from '../data/datosNutricion';
import { PantallaMiLista } from '../components/PantallaMiLista';
import type { Enfoque, ItemLista } from '../types';

// Ajuste de publicación. Se usan las banderas reales de src/config/flags.ts, es decir lo que ve la persona.
// Ningún texto interno de desarrollo debe llegar a la pantalla. Los avisos nutricionales y Sin TACC se conservan.
const MARCADORES_INTERNOS = /\[COMPLETAR\]|Prototipo|revisión profesional de los platos|Comprobar en cocina|Definir la premezcla|Falta la referencia nutricional documentada|Etiqueta Vegano: confirmar|en preparación/;
const noop = () => {};
const SIN_TACC: Enfoque[] = ['Sin TACC'];

describe('V7 publicación: sin mensajes internos de desarrollo', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('P1. El encabezado de la aplicación no tiene la franja Prototipo ni el aviso de revisión profesional', async () => {
    window.localStorage.clear();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { default: App } = await import('../App');
    const { container } = render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Lista de compras digital' })).toBeInTheDocument();
    expect(screen.getByText('Lic. Morena Machado · Herramientas Nutricionales')).toBeInTheDocument();
    expect(container.textContent ?? '').not.toMatch(MARCADORES_INTERNOS);
  });

  it('P2. El código de la aplicación no contiene la franja ni el aviso general', () => {
    const app = fs.readFileSync(path.resolve(import.meta.dirname, '../App.tsx'), 'utf8');
    expect(app).not.toContain('Prototipo');
    expect(app).not.toContain('revisión profesional de los platos');
    expect(app).not.toContain('[COMPLETAR]');
  });

  it('P3. El detalle de las 71 preparaciones, con y sin Sin TACC y en Planificar y Cocinar, no muestra marcadores internos', () => {
    for (const prep of obtenerCatalogoActivo()) {
      for (const modo of ['planificar', 'cocinar'] as const) {
        for (const enfoques of [[], SIN_TACC] as Enfoque[][]) {
          const { container, unmount } = render(
            <PanelDetallePreparacion preparacion={prep} enfoques={enfoques} modo={modo} onClose={noop} />
          );
          const texto = container.textContent ?? '';
          expect(texto, `${prep.codigo} ${modo} ${enfoques.join(',') || 'sin enfoque'}`).not.toMatch(MARCADORES_INTERNOS);
          unmount();
        }
      }
    }
  });

  it('P4. Las notas de pendientes de cocina siguen en los datos pero no se muestran en el detalle', () => {
    expect(PENDIENTES.C7).toContain('premezcla');
    const c7 = obtenerCatalogoActivo().find((p) => p.codigo === 'C7')!;
    render(<PanelDetallePreparacion preparacion={c7} enfoques={[]} modo="planificar" onClose={noop} />);
    expect(screen.queryByText(/Definir la premezcla/)).not.toBeInTheDocument();
  });

  it('P5. Un ingrediente genérico como Verduras se muestra en Mi lista sin marcador de revisión', () => {
    const items: ItemLista[] = [{ nombre: 'Verduras', categoria: 'Frutas y verduras', estado: 'comprar', comidas: [] }];
    render(
      <PantallaMiLista items={items} onToggleItem={noop} onQuitarItem={noop} onArmarOtraLista={noop} onIrInicio={noop} />
    );
    expect(screen.getAllByText('Verduras').length).toBeGreaterThan(0);
    expect(screen.queryByText(/cuáles|\[COMPLETAR\]/)).not.toBeInTheDocument();
  });

  it('P6. ALIMENTOS_REVISADOS sigue en false porque hay verificaciones comerciales pendientes', () => {
    expect(ALIMENTOS_REVISADOS).toBe(false);
  });

  it('P7. Se conservan la advertencia Sin TACC, la prevención de contaminación cruzada y el aviso de aproximación', async () => {
    const user = userEvent.setup();
    const d1 = obtenerCatalogoActivo().find((p) => p.codigo === 'D1')!;
    // UX-13. La etiqueta Adaptable se conserva. El párrafo general repetido bajo Ingredientes ya no existe.
    render(<PanelDetallePreparacion preparacion={d1} enfoques={[]} modo="planificar" onClose={noop} />);
    expect(screen.getAllByText(/Adaptable a Sin TACC/).length).toBeGreaterThan(0);
    cleanup();
    render(<PanelDetallePreparacion preparacion={d1} enfoques={SIN_TACC} modo="planificar" onClose={noop} />);
    await user.click(screen.getByRole('button', { name: 'Pautas de higiene y seguridad' }));
    expect(screen.getAllByText(/contaminación cruzada/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Verificar sello Sin TACC').length).toBeGreaterThan(0);
    cleanup();
    const d3 = obtenerCatalogoActivo().find((p) => p.codigo === 'D3')!;
    render(<PanelDetallePreparacion preparacion={d3} enfoques={SIN_TACC} modo="planificar" onClose={noop} />);
    expect(screen.getByText('Las medidas caseras son aproximadas')).toBeInTheDocument();
  });
});

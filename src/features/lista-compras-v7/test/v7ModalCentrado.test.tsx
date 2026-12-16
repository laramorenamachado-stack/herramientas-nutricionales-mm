import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { PanelDetallePreparacion } from '../components/PanelDetallePreparacion';
import { PantallaMiLista } from '../components/PantallaMiLista';
import { PersonalizarIngredientes, type PersonalizadorControl, type VistaPersonalizador } from '../components/PersonalizarIngredientes';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { generarListaDesdePlanificar } from '../lib/lista';

// V7 UX-16. Los paneles son un modal centrado. No se comprobó visualmente en un navegador.
const prep = (codigo: string) => obtenerCatalogoActivo().find((p) => p.codigo === codigo)!;
const noop = () => {};
const leer = (ruta: string) => readFileSync(fileURLToPath(new URL(ruta, import.meta.url)), 'utf-8');

const control: PersonalizadorControl = {
  contexto: { sustituciones: [], productos: [] },
  onGuardarSustitucion: noop,
  onQuitarSustitucion: noop,
  onRestablecer: noop,
  onGuardarProducto: () => {
    throw new Error('no se usa');
  },
  onEliminarProducto: noop,
};

// Comprobaciones comunes a todos los diálogos.
function verificarModalCentrado(elemento: HTMLElement) {
  // En el detalle el rol dialog está en la superposición. En la personalización, en el propio modal.
  const superposicion = elemento.closest('.fixed') as HTMLElement;
  const dialogo = elemento === superposicion ? (elemento.firstElementChild as HTMLElement) : elemento;
  expect(superposicion, 'superposición fija').not.toBeNull();
  // Fijo y centrado horizontal y verticalmente. Ya no queda pegado a la derecha.
  expect(superposicion).toHaveClass('fixed', 'inset-0', 'items-center', 'justify-center');
  expect(superposicion).not.toHaveClass('justify-end');
  // Oscurece el contenido posterior.
  expect(superposicion.className).toMatch(/bg-\[#1A2B26\]\/(55|60)/);
  // Margen exterior y áreas seguras en celular.
  expect(superposicion.className).toContain('p-2');
  expect(superposicion.className).toContain('safe-area-inset-top');
  expect(superposicion.className).toContain('safe-area-inset-bottom');
  expect(superposicion).toHaveClass('sm:p-6');
  // Ancho máximo 600 px, altura máxima 90dvh en escritorio, esquinas de 16 px y fondo crema.
  expect(dialogo).toHaveClass('w-full', 'max-w-[600px]', 'sm:max-h-[90dvh]', 'rounded-2xl', 'bg-[#F8F4E4]', 'overflow-hidden', 'flex-col');
  expect(dialogo.className).not.toContain('md:border-l');
  expect(dialogo.className).not.toContain('md:max-w-xl');
  // Celular: casi toda la altura disponible.
  expect(dialogo.className).toContain('h-[calc(100dvh-1rem)]');
  // Ningún contenedor del diálogo tiene transformaciones propias.
  for (let el: HTMLElement | null = superposicion.parentElement; el; el = el.parentElement) {
    expect(el.style.transform, el.tagName).toBe('');
  }
}

describe('V7 UX-16: modal centrado', () => {
  afterEach(() => cleanup());

  it('M1. Detalle desde Planificar: modal centrado, encabezado y botón Sumar o Quitar fuera del área que se desplaza', () => {
    render(
      <PanelDetallePreparacion preparacion={prep('D3')} enfoques={[]} modo="planificar" seleccionada={false} onToggleSeleccion={noop} onClose={noop} />
    );
    const dialogo = screen.getByRole('dialog');
    verificarModalCentrado(dialogo);
    const contenido = screen.getByTestId('detalle-contenido');
    expect(contenido).toHaveClass('overflow-y-auto', 'overflow-x-hidden', 'min-w-0', 'flex-1');
    expect(contenido.className).toContain('safe-area-inset-bottom');
    const volver = screen.getByRole('button', { name: 'Volver' });
    const sumar = screen.getByRole('button', { name: /Sumar|Quitar/ });
    expect(contenido.contains(volver)).toBe(false);
    expect(contenido.contains(sumar)).toBe(false);
    expect(dialogo.contains(volver) && dialogo.contains(sumar)).toBe(true);
  });

  it('M2. Detalle desde Cocinar: mismo posicionamiento', () => {
    render(
      <PanelDetallePreparacion preparacion={prep('D3')} enfoques={[]} modo="cocinar" alimentosEnCasa={[]} onArmarListaFaltantes={noop} onClose={noop} />
    );
    verificarModalCentrado(screen.getByRole('dialog'));
  });

  it('M3. Detalle desde Tus preparaciones elegidas: mismo posicionamiento y sin sumar la preparación', async () => {
    const user = userEvent.setup();
    const items = generarListaDesdePlanificar({
      preparacionesElegidas: ['D3'],
      comidasElegidas: ['Desayuno'],
      enfoques: [],
      alimentosEnCasa: [],
      listaActual: [],
      calcularCantidades: true,
    });
    render(<PantallaMiLista items={items} onToggleItem={noop} onQuitarItem={noop} onArmarOtraLista={noop} onIrInicio={noop} />);
    await user.click(screen.getByRole('button', { name: /Ver detalle y procedimiento de/ }));
    const dialogo = screen.getByRole('dialog');
    verificarModalCentrado(dialogo);
    expect(within(dialogo).queryByRole('button', { name: /Sumar|Quitar/ })).not.toBeInTheDocument();
  });

  it('M4. Personalización, reemplazo y carga de productos usan el mismo modal centrado', () => {
    const vistas: VistaPersonalizador[] = [
      { tipo: 'ingredientes' },
      { tipo: 'elegir', original: 'Pan integral', pestana: 'catalogo' },
      { tipo: 'productos' },
      { tipo: 'formulario', original: 'Pan integral', editando: null, vuelta: 'elegir' },
    ];
    for (const vistaInicial of vistas) {
      const { unmount } = render(
        <PersonalizarIngredientes preparacion={prep('D3')} enfoques={[]} control={control} onCerrar={noop} vistaInicial={vistaInicial} />
      );
      const dialogo = screen.getByRole('dialog');
      verificarModalCentrado(dialogo);
      const contenido = screen.getByTestId('personalizar-contenido');
      expect(contenido, vistaInicial.tipo).toHaveClass('overflow-y-auto', 'overflow-x-hidden', 'min-w-0', 'flex-1');
      expect(contenido.contains(screen.getAllByRole('button', { name: /Cerrar|Volver/ })[0])).toBe(false);
      unmount();
    }
  });

  it('M5. Se conservan las correcciones de UX-09: apertura desde arriba, scroll interno y recuperación de la posición', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const original = Object.getOwnPropertyDescriptor(window, 'scrollY');
    let y = 500;
    Object.defineProperty(window, 'scrollY', { configurable: true, get: () => y });
    try {
      const { rerender, unmount } = render(
        <PanelDetallePreparacion preparacion={prep('D3')} enfoques={[]} modo="planificar" onClose={noop} />
      );
      const contenido = screen.getByTestId('detalle-contenido');
      contenido.scrollTop = 300;
      rerender(<PanelDetallePreparacion preparacion={prep('C4')} enfoques={[]} modo="planificar" onClose={noop} />);
      expect(screen.getByTestId('detalle-contenido').scrollTop).toBe(0);
      y = 0;
      unmount();
      expect(scrollTo).toHaveBeenCalledWith(0, 500);
    } finally {
      if (original) Object.defineProperty(window, 'scrollY', original);
      scrollTo.mockRestore();
    }
  });

  it('M6. El posicionamiento no depende de transformaciones ni animaciones de contenedores', () => {
    // En la plataforma la regla vive en estilos.css, aislada bajo .mm-v7-raiz.
    const css = leer('../estilos.css');
    const inicio = css.indexOf('.mm-v7-raiz .mm-enter {');
    expect(inicio).toBeGreaterThan(-1);
    const regla = css.slice(inicio, css.indexOf('}', inicio));
    expect(regla).toMatch(/\bbackwards\b/);
    expect(regla).not.toMatch(/\b(both|forwards)\b\s*;/);
    for (const archivo of ['PanelDetallePreparacion', 'PersonalizarIngredientes']) {
      const fuente = leer(`../components/${archivo}.tsx`);
      expect(fuente, archivo).not.toContain('justify-end bg-[#1A2B26]');
      expect(fuente, archivo).not.toContain('md:max-w-xl');
    }
  });
});

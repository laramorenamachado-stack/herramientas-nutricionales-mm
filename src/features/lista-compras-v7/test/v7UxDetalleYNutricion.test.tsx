import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { PanelDetallePreparacion } from '../components/PanelDetallePreparacion';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { clasificarProteico, evaluarPreparacion } from '../lib/etiquetas';
import { ACLARACION_NUTRICION, avisoDatosIncompletos, formatearEnergia, formatearMacro } from '../lib/formatoNutricion';
import { calcularNutricionAproximada, datosGraficoCircular } from '../lib/nutricion';
import { INGREDIENTES_POR_CODIGO } from '../data/v6/catalogoV6';
import { COMPOSICIONES, DENSIDADES, PESO_UNIDAD } from '../data/v6/composicionV6';
import type { IngredienteDetalle } from '../types';

// V7 UX-09 a UX-12. Panel de detalle, formato de la información nutricional y gráfico circular.
// Requieren Vitest real con jsdom. El navegador no se usó en la elaboración: la verificación visual queda a cargo de quien revise el Preview.

const catalogo = obtenerCatalogoActivo();
const prep = (codigo: string) => catalogo.find((p) => p.codigo === codigo)!;
const leer = (ruta: string) => readFileSync(fileURLToPath(new URL(ruta, import.meta.url)), 'utf-8');

function abrirPanel(codigo: string, onClose: () => void = () => {}) {
  return render(
    <PanelDetallePreparacion preparacion={prep(codigo)} enfoques={[]} modo="planificar" alimentosEnCasa={[]} onClose={onClose} />
  );
}

async function abrirNutricion(codigo: string) {
  const user = userEvent.setup();
  abrirPanel(codigo);
  await user.click(screen.getByRole('button', { name: 'Información nutricional' }));
  return user;
}

describe('V7 UX-09: panel de detalle', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('P1. Causa raíz: la animación de entrada no deja una transformación aplicada, que descolocaba los paneles fijos', () => {
    // En la plataforma la regla vive en estilos.css, aislada bajo .mm-v7-raiz y con la animación mm-v7-fade-in.
    const css = leer('../estilos.css');
    const inicio = css.indexOf('.mm-v7-raiz .mm-enter {');
    expect(inicio).toBeGreaterThan(-1);
    const regla = css.slice(inicio, css.indexOf('}', inicio));
    expect(regla).toContain('animation: mm-v7-fade-in');
    expect(regla).toMatch(/\bbackwards\b/);
    expect(regla).not.toMatch(/\b(both|forwards)\b\s*;/);
  });

  it('P2. El panel ocupa la pantalla (fixed inset-0), la barra Volver queda fuera del área que se desplaza y no hay desplazamiento horizontal', () => {
    abrirPanel('D3');
    const dialogo = screen.getByRole('dialog');
    expect(dialogo.className).toContain('fixed');
    expect(dialogo.className).toContain('inset-0');
    const contenido = screen.getByTestId('detalle-contenido');
    expect(contenido.className).toContain('overflow-y-auto');
    expect(contenido.className).toContain('overflow-x-hidden');
    expect(contenido.className).toContain('min-w-0');
    expect(contenido.className).toContain('safe-area-inset-bottom');
    const volver = screen.getByRole('button', { name: 'Volver' });
    expect(contenido.contains(volver)).toBe(false);
    expect(dialogo.contains(volver)).toBe(true);
  });

  it('P3. Cada preparación se abre desde arriba, aunque el contenido anterior estuviera desplazado', () => {
    const { rerender } = abrirPanel('D3');
    const contenido = screen.getByTestId('detalle-contenido');
    contenido.scrollTop = 480;
    expect(contenido.scrollTop).toBe(480);
    rerender(<PanelDetallePreparacion preparacion={prep('C4')} enfoques={[]} modo="planificar" alimentosEnCasa={[]} onClose={() => {}} />);
    expect(screen.getByTestId('detalle-contenido').scrollTop).toBe(0);
  });

  it('P4. El foco inicial se pasa sin desplazar la pantalla', () => {
    const foco = vi.spyOn(HTMLElement.prototype, 'focus');
    abrirPanel('D3');
    expect(foco).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('P5. Al cerrar se recupera la posición que tenía el catálogo, y no se toca si no cambió', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const original = Object.getOwnPropertyDescriptor(window, 'scrollY');
    let y = 640;
    Object.defineProperty(window, 'scrollY', { configurable: true, get: () => y });
    try {
      const { unmount } = abrirPanel('D3');
      y = 0; // el navegador salta al inicio mientras el panel está abierto
      unmount();
      expect(scrollTo).toHaveBeenCalledWith(0, 640);

      scrollTo.mockClear();
      y = 300;
      const segundo = abrirPanel('D3');
      segundo.unmount();
      expect(scrollTo).not.toHaveBeenCalled();
    } finally {
      if (original) Object.defineProperty(window, 'scrollY', original);
      else delete (window as unknown as Record<string, unknown>).scrollY;
    }
  });

  it('P6. El panel de personalización de ingredientes tiene el mismo comportamiento de desplazamiento propio', () => {
    const fuente = leer('../components/PersonalizarIngredientes.tsx');
    expect(fuente).toContain('data-testid="personalizar-contenido"');
    expect(fuente).toMatch(/overflow-y-auto overflow-x-hidden/);
    expect(fuente).toContain('scrollTop = 0');
    expect(fuente).toContain('preventScroll: true');
  });
});

describe('V7 UX-11: información nutricional', () => {
  afterEach(() => cleanup());

  it('N1. El título es «Información nutricional», el subtítulo «Por porción individual» y no queda «aproximada» ni ≈ en el bloque', async () => {
    await abrirNutricion('D3');
    const boton = screen.getByRole('button', { name: 'Información nutricional' });
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    const bloque = document.getElementById(boton.getAttribute('aria-controls')!)!;
    expect(within(bloque).getByTestId('nutricion-subtitulo')).toHaveTextContent('Por porción individual');
    expect(bloque.textContent).not.toContain('≈');
    expect(bloque.textContent).not.toMatch(/aproximad/i);
    expect(screen.queryByText(/Información nutricional aproximada/)).not.toBeInTheDocument();
  });

  it('N2. Energía sin decimales, macronutrientes con un decimal y coma decimal', async () => {
    await abrirNutricion('C4');
    expect(screen.getByTestId('hidratos-total')).toHaveTextContent('42,0 g');
    expect(screen.getByTestId('hidratos-fibra')).toHaveTextContent('De los cuales, fibra: 4,7 g');
    const energia = screen.getByText('Energía', { selector: 'dt' }).parentElement!;
    expect(energia.textContent).toMatch(/\d+ kcal/);
    expect(energia.textContent).not.toMatch(/\d[.,]\d+ kcal/);
    for (const rotulo of ['Proteínas', 'Grasas']) {
      const fila = screen.getByText(rotulo, { selector: 'dt' }).parentElement!;
      expect(fila.textContent, rotulo).toMatch(/\d+,\d g/);
    }
  });

  it('N3. Una sola aclaración discreta y fuentes de composición dentro de una sección plegable', async () => {
    await abrirNutricion('D3');
    expect(screen.getAllByText(ACLARACION_NUTRICION)).toHaveLength(1);
    expect(ACLARACION_NUTRICION).toBe('Valores estimados a partir de tablas de composición y rótulos nutricionales');
    const fuentes = screen.getByTestId('nutricion-fuentes');
    expect(fuentes.tagName).toBe('DETAILS');
    expect(fuentes).not.toHaveAttribute('open');
    expect(within(fuentes).getByText('Fuentes de composición').tagName).toBe('SUMMARY');
  });

  it('N4. El redondeo es solo de presentación: el motor conserva sus valores y el criterio Proteico usa valores sin redondear', () => {
    expect(formatearEnergia(455.86)).toBe('456');
    expect(formatearEnergia(0)).toBe('0');
    expect(formatearMacro(41.96)).toBe('42,0');
    expect(formatearMacro(4.74)).toBe('4,7');
    expect(formatearMacro(0)).toBe('0,0');
    // 24,96 g se muestra como 25,0 g pero no alcanza el mínimo de 25 g
    expect(formatearMacro(24.96)).toBe('25,0');
    expect(clasificarProteico(24.96)).toBe('no');
    expect(clasificarProteico(25)).toBe('si');
    // El motor sigue entregando el valor con dos decimales
    const motor = evaluarPreparacion(prep('C4'), []).nutricion.valores.hidratos_g as number;
    expect(motor).toBeCloseTo(41.96, 2);
    expect(String(motor)).not.toBe(formatearMacro(motor));
  });

  it('N5. Los datos incompletos se avisan con un texto específico, sin cero en su lugar y sin repetir la aclaración general', () => {
    const canela = { alimento: 'Canela', cantidad: 1, unidad: 'g', estado: 'no_aplica', referenciaComposicion: 'canela' } as unknown as IngredienteDetalle;
    const nut = calcularNutricionAproximada([...INGREDIENTES_POR_CODIGO.D2, canela], COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
    expect(avisoDatosIncompletos(nut)).toBe('Datos incompletos o ausentes de: Canela (sin datos).');
    expect(datosGraficoCircular(nut)).toBeNull();
    const completo = calcularNutricionAproximada(INGREDIENTES_POR_CODIGO.D3, COMPOSICIONES, PESO_UNIDAD, DENSIDADES);
    expect(avisoDatosIncompletos(completo)).toBeNull();
    const sinFibra = { ...COMPOSICIONES, 'pan integral': { ...COMPOSICIONES['pan integral'], fibra_g: null } } as typeof COMPOSICIONES;
    const d3 = calcularNutricionAproximada(INGREDIENTES_POR_CODIGO.D3, sinFibra, PESO_UNIDAD, DENSIDADES);
    expect(avisoDatosIncompletos(d3)).toContain('Pan integral (falta fibra)');
  });
});

describe('V7 UX-12: gráfico de macronutrientes circular', () => {
  afterEach(() => cleanup());

  const ext = (el: Element): number => {
    const trazo = Number(el.getAttribute('stroke-width') ?? 0);
    const r = el.tagName === 'circle' ? Number(el.getAttribute('r')) : Number(/A([\d.]+) /.exec(el.getAttribute('d') ?? '')?.[1]);
    return r + (el.getAttribute('stroke') ? trazo / 2 : 0);
  };

  it('G1. El lienzo es cuadrado (1:1) y ninguna figura pintada se sale del círculo del plato', async () => {
    await abrirNutricion('C4');
    const svg = screen.getByTestId('grafico-plato');
    const [, , ancho, alto] = svg.getAttribute('viewBox')!.split(' ').map(Number);
    expect(ancho).toBe(alto);
    expect(svg.getAttribute('class')).toContain('aspect-square');
    expect(svg.getAttribute('class')).toContain('h-28');
    expect(svg.getAttribute('class')).toContain('w-28');
    const mitad = ancho / 2;
    const figuras = svg.querySelectorAll('circle, path');
    expect(figuras.length).toBeGreaterThanOrEqual(4);
    for (const f of Array.from(figuras)) expect(ext(f), f.outerHTML).toBeLessThanOrEqual(mitad);
  });

  it('G2. Hay borde de plato circular y los sectores van dentro de él', async () => {
    await abrirNutricion('C4');
    const svg = screen.getByTestId('grafico-plato');
    const circulos = Array.from(svg.querySelectorAll(':scope > circle'));
    const plato = circulos[0];
    expect(plato.getAttribute('stroke')).toBe('#1F4036');
    const pocillo = circulos[1];
    for (const s of Array.from(svg.querySelectorAll('[data-sector]'))) {
      expect(ext(s)).toBeLessThan(Number(pocillo.getAttribute('r')));
    }
  });

  it('G3. Proteínas, hidratos y grasas son sectores, y la fibra es una subdivisión del sector de hidratos con otro tono del mismo color', async () => {
    await abrirNutricion('C4');
    const svg = screen.getByTestId('grafico-plato');
    const ids = Array.from(svg.querySelectorAll('[data-sector]')).map((s) => s.getAttribute('data-sector'));
    expect(ids).toEqual(['proteinas', 'hidratos', 'fibra', 'grasas']);
    const color = (id: string) => svg.querySelector(`[data-sector="${id}"]`)!.getAttribute('fill')!;
    expect(color('hidratos')).toBe('#B4500F');
    expect(color('fibra')).toBe('#E3A26F');
    expect(color('proteinas')).toBe('#1F4036');
    expect(color('grasas')).toBe('#5F6B31');
    // Los rótulos siguen igual: título, subtítulo por gramos y una imagen accesible por gramos
    expect(screen.getByText('Distribución de macronutrientes')).toBeInTheDocument();
    expect(screen.getByTestId('grafico-unidad')).toHaveTextContent('Distribución por gramos');
    expect(screen.getByRole('img', { name: /Distribución de macronutrientes por gramos:/ })).toBeInTheDocument();
  });

  it('G4. El gráfico no usa el recurso anterior de trazo grueso que llenaba todo el lienzo', async () => {
    await abrirNutricion('D3');
    const svg = screen.getByTestId('grafico-plato');
    expect(svg.outerHTML).not.toContain('31.83');
    expect(svg.getAttribute('viewBox')).not.toBe('0 0 36 36');
  });
});

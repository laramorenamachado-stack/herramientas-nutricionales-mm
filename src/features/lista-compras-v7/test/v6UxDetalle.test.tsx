import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Enfoque } from '../types';
import { filaDeIngrediente } from './helpers/filasIngrediente';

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

const SIN_TACC: Enfoque[] = ['Sin TACC'];
const CODIGOS_VARIANTES = ['D1', 'D2', 'D3', 'D4', 'D13', 'D15', 'D16', 'A3', 'A9', 'A10', 'M1', 'M2', 'M14', 'M16', 'C3'];
const noop = () => {};

async function cargar(flags: Partial<typeof FLAGS_BASE> = {}) {
  vi.resetModules();
  vi.doMock('../config/flags', () => ({ ...FLAGS_BASE, ...flags }));
  const { PanelDetallePreparacion } = await import('../components/PanelDetallePreparacion');
  const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
  const { evaluarPreparacion } = await import('../lib/etiquetas');
  const { nombreEfectivoPreparacion } = await import('../lib/presentacion');
  const porCodigo = new Map(obtenerCatalogoActivo().map((p) => [p.codigo, p]));
  return { PanelDetallePreparacion, porCodigo, evaluarPreparacion, nombreEfectivoPreparacion };
}

type Modulos = Awaited<ReturnType<typeof cargar>>;

function abrir(m: Modulos, codigo: string, enfoques: Enfoque[] = [], extra: Record<string, unknown> = {}) {
  return render(
    <m.PanelDetallePreparacion
      preparacion={m.porCodigo.get(codigo)!}
      enfoques={enfoques}
      modo="planificar"
      onClose={noop}
      {...extra}
    />
  );
}

// Nombres de los ingredientes en el orden en que se muestran: el primer span de cada fila.
function nombresDeFilas(): string[] {
  // La lista de ingredientes es el hijo directo ul del bloque. El recuadro de sustitución tiene su propia lista dentro del encabezado.
  const bloque = screen.getByRole('heading', { name: 'Ingredientes' }).closest('div')!.parentElement!;
  const lista = Array.from(bloque.children).find((el) => el.tagName === 'UL')!;
  return within(lista as HTMLElement)
    .getAllByRole('listitem')
    .map((li) => li.querySelector('span')!.textContent ?? '');
}

describe('V6 UX02 y UX06: detalle con una sola sección Ingredientes y pautas plegables', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('G1. Hay una sola sección Ingredientes, sin la sección Alimentos aparte ni el aviso general Sin TACC', async () => {
    const m = await cargar({ MOSTRAR_CANTIDADES_EN_DETALLE: true });
    abrir(m, 'D3', SIN_TACC);
    expect(screen.getAllByRole('heading', { name: 'Ingredientes' })).toHaveLength(1);
    expect(screen.queryByRole('heading', { name: 'Alimentos' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Aviso Sin TACC/)).not.toBeInTheDocument();
    expect(screen.queryByText('Información importante')).not.toBeInTheDocument();
    expect(screen.queryByText(/La adaptación es condicional/)).not.toBeInTheDocument();
    // Un solo bloque de ingredientes: cada alimento figura una vez
    const nombres = nombresDeFilas();
    expect(new Set(nombres).size).toBe(nombres.length);
  });

  it('G2. El título coincide con los ingredientes y la foto conserva el nombre de la preparación base como texto alternativo', async () => {
    const m = await cargar();
    abrir(m, 'D3', SIN_TACC);
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(
      'Tostadas de pan sin TACC con ricota, espinaca y huevo'
    );
    // La foto muestra la preparación base. Su texto alternativo la describe como es (incompatibilidad registrada para V7).
    expect(screen.getByRole('img', { name: m.porCodigo.get('D3')!.nombre })).toBeInTheDocument();
    // No se duplica la marca en un alimento que ya dice sin TACC
    expect(screen.queryByText(/^\(?sin TACC\)?$/)).not.toBeInTheDocument();
    expect(nombresDeFilas()).toEqual(['Pan sin TACC', 'Ricota', 'Espinaca', 'Huevo']);
  });

  it('G3. Las 15 variantes: el título y la lista de ingredientes salen de la misma preparación efectiva y sin repetir sin TACC', async () => {
    const m = await cargar();
    for (const codigo of CODIGOS_VARIANTES) {
      const { unmount } = abrir(m, codigo, SIN_TACC);
      const prep = m.porCodigo.get(codigo)!;
      const efectiva = m.evaluarPreparacion(prep, SIN_TACC).alimentosEfectivos;
      expect(nombresDeFilas(), codigo).toEqual(efectiva);
      expect(screen.getByRole('heading', { level: 3 }), codigo).toHaveTextContent(
        m.nombreEfectivoPreparacion(prep, SIN_TACC)
      );
      const titulo = screen.getByRole('heading', { level: 3 }).textContent ?? '';
      expect((titulo.match(/sin TACC/gi) ?? []).length, codigo).toBe(1);
      // Ninguna fila repite la marca cuando su nombre ya dice sin TACC
      for (const fila of within(screen.getByRole('heading', { name: 'Ingredientes' }).closest('div')!.parentElement!).getAllByRole('listitem')) {
        const texto = fila.textContent ?? '';
        expect(texto, `${codigo}: ${texto}`).not.toMatch(/sin TACC\s*sin TACC/i);
      }
      unmount();
    }
  });

  it('G4. Sin Sin TACC se ve el nombre base y los ingredientes base, y el código no cambia', async () => {
    const m = await cargar();
    abrir(m, 'D3', []);
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Tostadas de pan integral con ricota, espinaca y huevo');
    expect(nombresDeFilas()).toEqual(['Pan integral', 'Ricota', 'Espinaca', 'Huevo']);
    expect(screen.queryByText(/Adaptable a Sin TACC\. Verificá/)).not.toBeInTheDocument();
  });

  it('G5. Con MOSTRAR_CANTIDADES_EN_DETALLE apagada la sección no expone ninguna cantidad ni medida casera', async () => {
    const m = await cargar({ MOSTRAR_CANTIDADES_EN_DETALLE: false });
    abrir(m, 'D8', []);
    expect(screen.getByRole('heading', { name: 'Ingredientes' })).toBeInTheDocument();
    expect(screen.queryByText('Cantidades para 1 persona')).not.toBeInTheDocument();
    expect(screen.queryByText('Las medidas caseras son aproximadas')).not.toBeInTheDocument();
    expect(screen.queryByText(/\d+ ?(g|ml)\b/)).not.toBeInTheDocument();
    expect(screen.queryByText('1 pocillo de café de 80 ml')).not.toBeInTheDocument();
    expect(nombresDeFilas()).toEqual(['Harina de garbanzos', 'Huevo', 'Queso cremoso', 'Agua']);
  });

  it('G6. Con MOSTRAR_CANTIDADES_EN_DETALLE encendida muestra el estado crudo, cocido o seco junto a la cantidad y la nota de medidas aproximadas', async () => {
    const m = await cargar({ MOSTRAR_CANTIDADES_EN_DETALLE: true });
    const { unmount } = abrir(m, 'D15', SIN_TACC);
    const fila = screen
      .getAllByText('Pollo', { selector: 'span' })
      .map((el) => el.closest('li')!)[0];
    expect(within(fila).getByText('80 g')).toBeInTheDocument();
    expect(within(fila).getByText('cocido')).toBeInTheDocument();
    expect(within(fila).getByText('1 emincé crudo (16 × 10 cm)')).toBeInTheDocument();
    expect(screen.getByText('Las medidas caseras son aproximadas')).toBeInTheDocument();
    unmount();

    abrir(m, 'A2', []);
    const fideos = screen.getAllByText('Fideos de arroz', { selector: 'span' }).map((el) => el.closest('li')!)[0];
    expect(within(fideos).getByText('70 g')).toBeInTheDocument();
    expect(within(fideos).getByText('seco')).toBeInTheDocument();
  });

  it('G7. Las pautas están plegadas al inicio y al abrirlas muestran los cinco bloques con subtítulo e ícono', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    abrir(m, 'D15', SIN_TACC);
    const boton = screen.getByRole('button', { name: 'Pautas de higiene y seguridad' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('heading', { name: 'Cocción segura' })).not.toBeInTheDocument();

    await user.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    const titulos = screen.getAllByRole('heading', { level: 5 }).map((h) => h.textContent);
    expect(titulos).toEqual([
      'Higiene personal y de utensilios',
      'Lavado de alimentos',
      'Prevención de la contaminación cruzada',
      'Cocción segura',
      'Conservación y recalentamiento',
    ]);
    for (const h of screen.getAllByRole('heading', { level: 5 })) {
      expect(h.querySelector('svg')).not.toBeNull();
    }
    // Pollo crudo: aparece la indicación específica. Sin TACC con adaptación: aparecen las advertencias de gluten.
    expect(screen.getByText('No laves carnes crudas.')).toBeInTheDocument();
    expect(screen.getByText('Evitá ingredientes compartidos contaminados.')).toBeInTheDocument();
    expect(screen.getByText('Recalentá sobras a 74 °C.')).toBeInTheDocument();

    await user.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'false');
  });

  it('G8. Las indicaciones específicas dependen de la preparación: sin carne cruda no hay lavado de carnes, y una apta no repite las advertencias de gluten', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    const { unmount } = abrir(m, 'D3', []);
    await user.click(screen.getByRole('button', { name: 'Pautas de higiene y seguridad' }));
    expect(screen.queryByText('No laves carnes crudas.')).not.toBeInTheDocument();
    expect(screen.queryByText(/sello oficial Sin TACC/)).not.toBeInTheDocument();
    expect(screen.getByText('Lavá frutas y verduras con agua potable.')).toBeInTheDocument();
    unmount();

    // A5 es apta con Sin TACC: no necesita las advertencias de adaptación
    abrir(m, 'A5', SIN_TACC);
    await user.click(screen.getByRole('button', { name: 'Pautas de higiene y seguridad' }));
    expect(screen.queryByText(/sello oficial Sin TACC/)).not.toBeInTheDocument();
    expect(screen.getByText('No laves carnes crudas.')).toBeInTheDocument();
  });

  it('G9. Con las cantidades en detalle encendidas las pautas agregan la aclaración sobre pesado y agua, y apagadas no', async () => {
    const user = userEvent.setup();
    const apagadas = await cargar({ MOSTRAR_CANTIDADES_EN_DETALLE: false });
    const { unmount } = abrir(apagadas, 'D8', []);
    await user.click(screen.getByRole('button', { name: 'Pautas de higiene y seguridad' }));
    expect(screen.queryByText(/Pesá los alimentos con el estado indicado/)).not.toBeInTheDocument();
    unmount();
    cleanup();

    const encendidas = await cargar({ MOSTRAR_CANTIDADES_EN_DETALLE: true });
    abrir(encendidas, 'D8', []);
    await user.click(screen.getByRole('button', { name: 'Pautas de higiene y seguridad' }));
    expect(screen.getByText(/Pesá los alimentos con el estado indicado/)).toBeInTheDocument();
  });

  it('G10. En Cocinar cada ingrediente indica si lo tenés o te falta, sobre la misma sección única, y arma la lista de faltantes', async () => {
    const m = await cargar();
    const user = userEvent.setup();
    const alArmar = vi.fn();
    abrir(m, 'D3', SIN_TACC, {
      modo: 'cocinar',
      alimentosEnCasa: ['Huevo', 'Ricota'],
      onArmarListaFaltantes: alArmar,
    });
    expect(screen.getAllByRole('heading', { name: 'Ingredientes' })).toHaveLength(1);
    const filaHuevo = filaDeIngrediente('Huevo');
    expect(within(filaHuevo).getByText('Lo tenés')).toBeInTheDocument();
    const filaPan = filaDeIngrediente('Pan sin TACC');
    expect(within(filaPan).getByText('Te falta')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Armar lista con lo que falta/ }));
    expect(alArmar).toHaveBeenCalledWith(['Pan sin TACC', 'Espinaca'], 'D3');
  });

  it('G11. Con el catálogo apagado se conserva la estructura anterior del detalle', async () => {
    const m = await cargar({ USAR_CATALOGO_REVISION: false, USAR_VARIANTES_SIN_TACC: false });
    abrir(m, 'D1', []);
    expect(screen.queryByRole('button', { name: 'Pautas de higiene y seguridad' })).not.toBeInTheDocument();
    expect(screen.getByText('[COMPLETAR] pasos de la preparación')).toBeInTheDocument();
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ItemLista } from '../types';

const FLAGS_BASE = {
  MOSTRAR_CANTIDADES_EN_DETALLE: false,
  MOSTRAR_CANTIDADES_EN_LISTA: false,
  MOSTRAR_COPIAR_PENDIENTES: true,
  MOSTRAR_MARCAS_REFERENCIA: false,
  MOSTRAR_NUTRICION_EN_DETALLE: false,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: false,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1 as const,
};

const ITEMS: ItemLista[] = [
  {
    nombre: 'Quinoa',
    categoria: 'Cereales, papa y legumbres',
    estado: 'comprar',
    comidas: ['Almuerzo', 'Cena'],
    cantidades: [
      { cantidad: 50, unidad: 'g', estado: 'seco' },
      { cantidad: 240, unidad: 'g', estado: 'cocido' },
    ],
  },
  {
    nombre: 'Pan sin TACC',
    categoria: 'Cereales, papa y legumbres',
    estado: 'comprar',
    comidas: ['Desayuno'],
    cantidades: [{ cantidad: 180, unidad: 'g', estado: 'no_aplica' }],
    preparacionesSinCantidad: 6,
  },
  {
    nombre: 'Tortilla sin TACC',
    categoria: 'Cereales, papa y legumbres',
    estado: 'comprar',
    comidas: ['Desayuno'],
    preparacionesSinCantidad: 1,
  },
  {
    nombre: 'Huevo',
    categoria: 'Carnes y huevos',
    estado: 'tengo',
    comidas: ['Desayuno'],
    cantidades: [{ cantidad: 2450, unidad: 'g', estado: 'no_aplica' }],
  },
  {
    nombre: 'Garbanzos',
    categoria: 'Cereales, papa y legumbres',
    estado: 'comprar',
    comidas: ['Almuerzo'],
    cantidades: [{ cantidad: 730, unidad: 'g', estado: 'cocido' }],
  },
  {
    nombre: 'Lentejas',
    categoria: 'Cereales, papa y legumbres',
    estado: 'comprar',
    comidas: ['Cena'],
    cantidades: [{ cantidad: 900, unidad: 'g', estado: 'no_aplica' }],
  },
  {
    nombre: 'Tomate',
    categoria: 'Frutas y verduras',
    estado: 'comprar',
    comidas: [],
  },
];

const noop = () => {};

async function cargarPantalla(cantidadesEnLista: boolean) {
  vi.resetModules();
  vi.doMock('../config/flags', () => ({
    ...FLAGS_BASE,
    MOSTRAR_CANTIDADES_EN_LISTA: cantidadesEnLista,
  }));
  return import('../components/PantallaMiLista');
}

describe('V6 cantidades totales en la pantalla Mi lista', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('U1. Con MOSTRAR_CANTIDADES_EN_LISTA muestra el total junto a la insignia, parcial, por definir y la nota, y mantiene Comprar y Ya lo tengo', async () => {
    const { PantallaMiLista } = await cargarPantalla(true);
    const onToggleItem = vi.fn();
    render(
      <PantallaMiLista
        items={ITEMS}
        onToggleItem={onToggleItem}
        onQuitarItem={noop}
        onArmarOtraLista={noop}
        onSolicitarBorrarTodo={noop}
        onIrInicio={noop}
      />
    );

    expect(
      screen.getByText(/Cantidades para 1 persona por cada preparación elegida/)
    ).toBeInTheDocument();

    const filaQuinoa = screen.getByRole('button', { name: /Quinoa/ });
    expect(within(filaQuinoa).getByText('≈ 146 g (peso seco)')).toBeInTheDocument();
    expect(within(filaQuinoa).getByText('Comprar')).toBeInTheDocument();
    // El total y la insignia comparten una columna alineada a la derecha
    const total = within(filaQuinoa).getByText('≈ 146 g (peso seco)');
    expect(total.parentElement).toHaveClass('items-end');
    expect(total.parentElement).toHaveClass('text-right');
    expect(total.parentElement).toContainElement(within(filaQuinoa).getByText('Comprar'));

    const filaPan = screen.getByRole('button', { name: /Pan sin TACC/ });
    expect(within(filaPan).getByText('180 g (parcial)')).toBeInTheDocument();
    expect(
      within(filaPan).getByText('Parcial: en 6 preparaciones falta la cantidad.')
    ).toBeInTheDocument();

    const filaTortilla = screen.getByRole('button', { name: /Tortilla sin TACC/ });
    expect(within(filaTortilla).getByText('Cantidad por definir')).toBeInTheDocument();

    const filaHuevo = screen.getByRole('button', { name: /Huevo/ });
    expect(within(filaHuevo).getByText('≈ 49 huevos (2450 g)')).toBeInTheDocument();

    // Rendimiento: 730 g cocidos de garbanzos se compran como 292 g secos. Lentejas no se convierten
    const filaGarbanzos = screen.getByRole('button', { name: /Garbanzos/ });
    expect(within(filaGarbanzos).getByText('≈ 292 g (peso seco)')).toBeInTheDocument();
    const filaLentejas = screen.getByRole('button', { name: /Lentejas/ });
    expect(within(filaLentejas).getByText('900 g (estado por confirmar)')).toBeInTheDocument();
    expect(within(filaHuevo).getByText('Ya lo tengo')).toBeInTheDocument();

    // Un ítem sin información de cantidad queda como antes
    const filaTomate = screen.getByRole('button', { name: /Tomate/ });
    expect(within(filaTomate).queryByText(/ g/)).not.toBeInTheDocument();
    expect(within(filaTomate).getByText('Comprar')).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(filaQuinoa);
    expect(onToggleItem).toHaveBeenCalledWith('Quinoa');

    // Las categorías se mantienen
    expect(screen.getByText('Cereales, papa y legumbres')).toBeInTheDocument();
    expect(screen.getByText('Carnes y huevos')).toBeInTheDocument();
    expect(screen.getByText('Frutas y verduras')).toBeInTheDocument();
  });

  it('U2. Con MOSTRAR_CANTIDADES_EN_LISTA apagada no se ve ninguna cantidad, aunque los ítems guardados las tengan', async () => {
    const { PantallaMiLista } = await cargarPantalla(false);
    render(
      <PantallaMiLista
        items={ITEMS}
        onToggleItem={noop}
        onQuitarItem={noop}
        onArmarOtraLista={noop}
        onSolicitarBorrarTodo={noop}
        onIrInicio={noop}
      />
    );
    expect(screen.queryByText(/Cantidades para 1 persona/)).not.toBeInTheDocument();
    expect(screen.queryByText(/peso cocido/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Parcial/)).not.toBeInTheDocument();
    expect(screen.queryByText('Cantidad por definir')).not.toBeInTheDocument();
    // La categoría comercial "Carnes y huevos" se mantiene. Lo que no debe verse es la cantidad de huevos.
    expect(screen.getByText('Carnes y huevos')).toBeInTheDocument();
    const filaHuevo = screen.getByRole('button', { name: /Huevo/ });
    expect(within(filaHuevo).queryByText(/huevos/)).not.toBeInTheDocument();
    expect(within(filaHuevo).queryByText(/2450/)).not.toBeInTheDocument();
    expect(screen.queryByText(/≈ \d+ huevos/)).not.toBeInTheDocument();
    expect(screen.queryByText(/2450 g/)).not.toBeInTheDocument();
  });

  it('U3. Copiar pendientes incluye las cantidades con la bandera encendida y no las incluye con la bandera apagada', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const { PantallaMiLista } = await cargarPantalla(true);
    const { textoPendientes } = await import('../lib/pendientes');
    render(
      <PantallaMiLista
        items={ITEMS}
        onToggleItem={noop}
        onQuitarItem={noop}
        onArmarOtraLista={noop}
        onSolicitarBorrarTodo={noop}
        onIrInicio={noop}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Copiar pendientes' }));
    expect(writeText).toHaveBeenCalledWith(
      textoPendientes(ITEMS, { incluirCantidades: true })
    );
    const copiado = writeText.mock.calls[0][0] as string;
    expect(copiado).toContain('- Quinoa: ≈ 146 g (peso seco)');
    expect(copiado).toContain('- Garbanzos: ≈ 292 g (peso seco)');
    expect(copiado).toContain('- Lentejas: 900 g (estado por confirmar)');
    expect(copiado).toContain('- Pan sin TACC: 180 g (parcial)');
    expect(copiado).toContain('- Tortilla sin TACC: cantidad por definir');
    expect(copiado).toContain('- Tomate');
    expect(copiado).not.toContain('Huevo');
    cleanup();

    const apagada = await cargarPantalla(false);
    render(
      <apagada.PantallaMiLista
        items={ITEMS}
        onToggleItem={noop}
        onQuitarItem={noop}
        onArmarOtraLista={noop}
        onSolicitarBorrarTodo={noop}
        onIrInicio={noop}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Copiar pendientes' }));
    const copiadoApagada = writeText.mock.calls[1][0] as string;
    expect(copiadoApagada).toBe(textoPendientes(ITEMS));
    expect(copiadoApagada).not.toContain(' g');
  });
});

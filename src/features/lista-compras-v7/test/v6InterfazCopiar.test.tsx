import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { textoPendientes } from '../lib/pendientes';
import type { ItemLista } from '../types';

vi.mock('../config/flags', () => ({
  MOSTRAR_CANTIDADES_EN_DETALLE: false,
  MOSTRAR_CANTIDADES_EN_LISTA: false,
  MOSTRAR_COPIAR_PENDIENTES: true,
  MOSTRAR_MARCAS_REFERENCIA: false,
  MOSTRAR_NUTRICION_EN_DETALLE: false,
  USAR_CATALOGO_REVISION: false,
  MOSTRAR_ETIQUETAS_NUEVAS: false,
  USAR_VARIANTES_SIN_TACC: false,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1,
}));

import { PantallaMiLista } from '../components/PantallaMiLista';

const ITEMS_PRUEBA: ItemLista[] = [
  {
    nombre: 'Huevo',
    categoria: 'Carnes y huevos',
    estado: 'comprar',
    comidas: ['Desayuno'],
    cantidad: 2,
    unidad: 'u',
  },
  {
    nombre: 'Espinaca',
    categoria: 'Frutas y verduras',
    estado: 'comprar',
    comidas: ['Almuerzo'],
    cantidad: 100,
    unidad: 'g',
  },
  {
    nombre: 'Tomate',
    categoria: 'Frutas y verduras',
    estado: 'tengo',
    comidas: ['Cena'],
  },
];

describe('V6 Copiar pendientes en PantallaMiLista', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('N14. Copia el texto de textoPendientes con navigator.clipboard, confirma en live region y muestra aviso si falla', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const noop = () => {};
    render(
      <PantallaMiLista
        items={ITEMS_PRUEBA}
        onToggleItem={noop}
        onQuitarItem={noop}
        onArmarOtraLista={noop}
        onSolicitarBorrarTodo={noop}
        onIrInicio={noop}
      />
    );

    const botonCopiar = screen.getByRole('button', {
      name: 'Copiar pendientes',
    });
    await user.click(botonCopiar);

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(textoPendientes(ITEMS_PRUEBA));

    const estado = screen.getByRole('status');
    expect(estado).toHaveAttribute('aria-live', 'polite');
    expect(estado).toHaveTextContent('Lista copiada');

    // Simular falla de clipboard y execCommand
    writeText.mockRejectedValueOnce(new Error('Sin permiso'));
    const execOrig = document.execCommand;
    document.execCommand = vi.fn().mockReturnValue(false);

    await user.click(botonCopiar);
    expect(estado).toHaveTextContent(
      'No se pudo copiar. Seleccioná el texto y copialo a mano'
    );

    // Simular respaldo exitoso vía execCommand cuando clipboard falta
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });
    document.execCommand = vi.fn().mockReturnValue(true);

    await user.click(botonCopiar);
    expect(document.execCommand).toHaveBeenCalledWith('copy');
    expect(estado).toHaveTextContent('Lista copiada');

    document.execCommand = execOrig;
  });
});

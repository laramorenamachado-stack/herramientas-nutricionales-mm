import { screen } from '@testing-library/react';

// Fila (li) del ingrediente en la lista de ingredientes del detalle. Excluye el recuadro «Sustitución de ingrediente»,
// que repite el nombre del sustituto en otra lista.
export function filaDeIngrediente(nombre: string, selector = 'span'): HTMLElement {
  const filas = Array.from(
    new Set(
      screen
        .getAllByText(nombre, { exact: true, selector })
        .map((el) => el.closest('li'))
        .filter((li): li is HTMLLIElement => li !== null && li.closest('[data-testid="sustitucion-ingrediente"]') === null)
    )
  );
  if (filas.length !== 1) throw new Error(`Se esperaba una fila de ingrediente para "${nombre}" y hay ${filas.length}`);
  return filas[0];
}

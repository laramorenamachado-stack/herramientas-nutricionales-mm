import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';

// V6.1.2. Pruebas de interfaz del bloque nutricional: hidratos totales, fibra como subdivisión y gráfico por gramos.
// Requieren Vitest real con jsdom. En el entorno de elaboración no hay jsdom ni Vitest instalados, por lo que no se ejecutaron.
// La interfaz se verificó en ese entorno con render de servidor (react-dom/server). Ver Informe_pruebas_V6_1_2.md.
const FLAGS = {
  MOSTRAR_CANTIDADES_EN_DETALLE: true,
  MOSTRAR_CANTIDADES_EN_LISTA: true,
  MOSTRAR_COPIAR_PENDIENTES: true,
  MOSTRAR_MARCAS_REFERENCIA: true,
  MOSTRAR_NUTRICION_EN_DETALLE: true,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: true,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1,
};

async function abrir(codigo: string) {
  vi.resetModules();
  vi.doMock('../config/flags', () => FLAGS);
  const { PanelDetallePreparacion } = await import('../components/PanelDetallePreparacion');
  const { obtenerCatalogoActivo } = await import('../data/catalogoRevision');
  const prep = obtenerCatalogoActivo().find((p) => p.codigo === codigo)!;
  const user = userEvent.setup();
  render(<PanelDetallePreparacion preparacion={prep} enfoques={[]} modo="planificar" alimentosEnCasa={[]} onClose={() => {}} />);
  await user.click(screen.getByRole('button', { name: 'Información nutricional' }));
}

describe('V6.1.2 interfaz: hidratos de carbono totales, fibra y gráfico por gramos', () => {
  afterEach(() => cleanup());

  it('U1. Caso A (C4, datos completos): título «Distribución de macronutrientes», subtítulo «Distribución por gramos» y la fibra dentro de los hidratos', async () => {
    await abrir('C4');
    expect(screen.getByText('Distribución de macronutrientes')).toBeInTheDocument();
    expect(screen.getByTestId('grafico-unidad')).toHaveTextContent('Distribución por gramos');
    expect(screen.getByRole('img', { name: /Distribución de macronutrientes por gramos:/ })).toBeInTheDocument();
    expect(screen.getByTestId('hidratos-total')).toHaveTextContent('42,0 g');
    expect(screen.getByTestId('hidratos-fibra')).toHaveTextContent('De los cuales, fibra: 4,7 g');
    expect(screen.queryByTestId('grafico-fibra-sin-dato')).not.toBeInTheDocument();
    expect(screen.queryByText(/hidratos disponibles|no disponibles/i)).not.toBeInTheDocument();
  });

  it('U2. V6.1.11, D3 (Pan integral con fibra cargada): caso A, la fibra aparece dentro de los hidratos y no hay «sin dato»', async () => {
    await abrir('D3');
    expect(screen.getByTestId('hidratos-total')).toHaveTextContent('28,6 g');
    expect(screen.getByTestId('hidratos-fibra')).toHaveTextContent('De los cuales, fibra: 3,6 g');
    expect(screen.queryByTestId('hidratos-fibra-sin-dato')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Distribución de macronutrientes por gramos:/ })).toBeInTheDocument();
    expect(screen.queryByTestId('grafico-fibra-sin-dato')).not.toBeInTheDocument();
  });

  // V6.1.11: con los rótulos aportados ninguna de las 71 preparaciones queda con hidratos o fibra incompletos, así que los casos B y C
  // ya no se alcanzan con el catálogo real. Su lógica sigue cubierta en v6CalculoYRevision (N5) y v612ModeloHidratos.
  it('U2b. V6.1.11, D1 (Tortilla integral, Port Salut y Espinaca con composición): caso A, hay gráfico y no hay motivo de ausencia', async () => {
    await abrir('D1');
    expect(screen.getByRole('img', { name: /Distribución de macronutrientes por gramos:/ })).toBeInTheDocument();
    expect(screen.queryByTestId('sin-grafico-motivo')).not.toBeInTheDocument();
  });

  it('U3. V6.1.11, D1 tiene total de hidratos y subtotal de fibra, y no muestra «sin total»', async () => {
    await abrir('D1');
    expect(screen.getByTestId('hidratos-total')).toHaveTextContent('22,3 g');
    expect(screen.queryByTestId('hidratos-sin-total')).not.toBeInTheDocument();
    expect(screen.getByTestId('hidratos-fibra')).toHaveTextContent('De los cuales, fibra: 2,1 g');
  });
});

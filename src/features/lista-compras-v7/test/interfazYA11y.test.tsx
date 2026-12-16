import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FlujoCocinar } from '../components/FlujoCocinar';
import { FlujoPlanificar } from '../components/FlujoPlanificar';
import { ModalConfirmacion } from '../components/ModalConfirmacion';
import { PanelDetallePreparacion } from '../components/PanelDetallePreparacion';
import { PantallaInicio } from '../components/PantallaInicio';
import { PantallaMiLista } from '../components/PantallaMiLista';
import * as flags from '../config/flags';
import { PREPARACIONES } from '../data/datosNutricion';
import type { ItemLista } from '../types';

// Escenario explícito de esta prueba: todas las banderas apagadas (estado base anterior a V6).
// Así el resultado no depende de la activación progresiva de src/config/flags.ts.
// El estado real de despliegue se valida en configuracionDespliegue.test.ts.
vi.mock('../config/flags', async () => (await import('./helpers/banderas')).FLAGS_TODAS_APAGADAS);

describe('banderas en false, instantáneas y accesibilidad de modales y pestañas', () => {
  it('18. Con todas las banderas de flags.ts en false, ningún componente renderiza elementos nuevos', () => {
    expect(flags.MOSTRAR_CANTIDADES_EN_DETALLE).toBe(false);
    expect(flags.MOSTRAR_COPIAR_PENDIENTES).toBe(false);
    expect(flags.MOSTRAR_MARCAS_REFERENCIA).toBe(false);
    expect(flags.MOSTRAR_NUTRICION_EN_DETALLE).toBe(false);
    expect(flags.USAR_CATALOGO_REVISION).toBe(false);
    expect(flags.MOSTRAR_ETIQUETAS_NUEVAS).toBe(false);
    expect(flags.USAR_VARIANTES_SIN_TACC).toBe(false);
    expect(flags.USAR_FOTOS_NUEVAS).toBe(false);
    expect(flags.PORCIONES_POR_PREPARACION).toBe(1);

    const noop = () => {};

    const inicio = render(
      <PantallaInicio
        onIrPlanificar={noop}
        onIrCocinar={noop}
        onIrLista={noop}
        totalLista={0}
        pendientesLista={0}
      />
    );
    expect(inicio.container).toMatchSnapshot('pantalla-inicio');
    inicio.unmount();

    const planificarEtapa1 = render(
      <FlujoPlanificar
        etapa={1}
        onCambiarEtapa={noop}
        enfoques={[]}
        onCambiarEnfoques={noop}
        comidasElegidas={['Desayuno']}
        onCambiarComidas={noop}
        preparacionesElegidas={['D1']}
        onCambiarPreparaciones={noop}
        onGenerarLista={noop}
        onVolverInicio={noop}
      />
    );
    expect(planificarEtapa1.container).toMatchSnapshot('planificar-etapa-1');
    expect(screen.getByText('Vegetariano')).toBeInTheDocument();
    expect(screen.getByText('Sin TACC')).toBeInTheDocument();
    expect(screen.getByText('Proteico')).toBeInTheDocument();
    expect(screen.getByText('Sin enfoque específico')).toBeInTheDocument();
    expect(screen.queryByText('Ninguno')).not.toBeInTheDocument();
    planificarEtapa1.unmount();

    const planificarEtapa3 = render(
      <FlujoPlanificar
        etapa={3}
        onCambiarEtapa={noop}
        enfoques={[]}
        onCambiarEnfoques={noop}
        comidasElegidas={['Desayuno']}
        onCambiarComidas={noop}
        preparacionesElegidas={['D1']}
        onCambiarPreparaciones={noop}
        onGenerarLista={noop}
        onVolverInicio={noop}
      />
    );
    expect(planificarEtapa3.container).toMatchSnapshot('planificar-etapa-3');
    planificarEtapa3.unmount();

    const cocinarPaso2 = render(
      <FlujoCocinar
        paso={2}
        onCambiarPaso={noop}
        enfoques={[]}
        onCambiarEnfoques={noop}
        alimentosEnCasa={['Huevo']}
        onCambiarAlimentosEnCasa={noop}
        codigoDetalle={null}
        onSeleccionarDetalle={noop}
        onArmarListaFaltantes={noop}
        onVolverInicio={noop}
      />
    );
    expect(cocinarPaso2.container).toMatchSnapshot('cocinar-paso-2');
    cocinarPaso2.unmount();

    const miLista = render(
      <PantallaMiLista
        items={[
          {
            nombre: 'Espinaca',
            categoria: 'Frutas y verduras',
            estado: 'comprar',
            comidas: ['Desayuno'],
          },
        ]}
        onToggleItem={noop}
        onQuitarItem={noop}
        onArmarOtraLista={noop}
        onSolicitarBorrarTodo={noop}
        onIrInicio={noop}
      />
    );
    expect(miLista.container).toMatchSnapshot('pantalla-mi-lista');
    expect(screen.queryByText(/Copiar pendientes/i)).not.toBeInTheDocument();
    miLista.unmount();

    const detalle = render(
      <PanelDetallePreparacion
        preparacion={PREPARACIONES[0]}
        enfoques={[]}
        modo="planificar"
        seleccionada={false}
        onToggleSeleccion={noop}
        onClose={noop}
      />
    );
    expect(detalle.container).toMatchSnapshot('panel-detalle');
    expect(
      screen.queryByText(/Imagen ilustrativa generada con IA/i)
    ).not.toBeInTheDocument();
    detalle.unmount();
  });

  it('19. Modales: Tab no sale del diálogo, Escape devuelve el foco al botón de origen y Sumar o Quitar no mueve el foco', async () => {
    const user = userEvent.setup();

    function ContenedorModal() {
      const [abierto, setAbierto] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setAbierto(true)}>
            Abrir confirmación
          </button>
          <button type="button">Botón externo</button>
          <ModalConfirmacion
            abierto={abierto}
            titulo="Confirmar acción"
            mensaje="Mensaje de prueba"
            textoConfirmar="Confirmar"
            onConfirmar={() => setAbierto(false)}
            onCancelar={() => setAbierto(false)}
          />
        </div>
      );
    }

    const { unmount } = render(<ContenedorModal />);
    const botonOrigen = screen.getByRole('button', {
      name: 'Abrir confirmación',
    });
    await user.click(botonOrigen);

    const dialog = screen.getByRole('dialog');
    const btnCancelar = screen.getByRole('button', { name: 'Cancelar' });
    const btnConfirmar = screen.getByRole('button', { name: 'Confirmar' });
    expect(btnCancelar).toHaveFocus();

    await user.tab();
    expect(btnConfirmar).toHaveFocus();
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.tab();
    expect(btnCancelar).toHaveFocus();
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.tab({ shift: true });
    expect(btnConfirmar).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(botonOrigen).toHaveFocus();

    unmount();

    function ContenedorDetalle() {
      const [detalleAbierto, setDetalleAbierto] = useState(false);
      const [seleccionada, setSeleccionada] = useState(false);

      return (
        <div>
          <button type="button" onClick={() => setDetalleAbierto(true)}>
            Ver en detalle
          </button>
          <PanelDetallePreparacion
            preparacion={detalleAbierto ? PREPARACIONES[0] : null}
            enfoques={[]}
            modo="planificar"
            seleccionada={seleccionada}
            onToggleSeleccion={() => setSeleccionada((prev) => !prev)}
            onClose={() => setDetalleAbierto(false)}
          />
        </div>
      );
    }

    render(<ContenedorDetalle />);
    const btnDetalle = screen.getByRole('button', { name: 'Ver en detalle' });
    await user.click(btnDetalle);

    const btnVolver = screen.getByRole('button', { name: 'Volver' });
    expect(btnVolver).toHaveFocus();

    const btnSumar = screen.getByRole('button', { name: 'Sumar' });
    btnSumar.focus();
    expect(btnSumar).toHaveFocus();

    await user.click(btnSumar);
    const btnQuitar = screen.getByRole('button', { name: 'Quitar' });
    expect(btnQuitar).toHaveFocus();
    expect(btnVolver).not.toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(btnDetalle).toHaveFocus();
  });

  it('20. Pestañas: las flechas, Home y End cambian la pestaña activa', () => {
    const noop = () => {};

    render(
      <FlujoPlanificar
        etapa={3}
        onCambiarEtapa={noop}
        enfoques={[]}
        onCambiarEnfoques={noop}
        comidasElegidas={['Desayuno', 'Almuerzo', 'Merienda', 'Cena']}
        onCambiarComidas={noop}
        preparacionesElegidas={[]}
        onCambiarPreparaciones={noop}
        onGenerarLista={noop}
        onVolverInicio={noop}
      />
    );

    const tabDesayuno = screen.getByRole('tab', { name: /Desayuno/ });
    const tabAlmuerzo = screen.getByRole('tab', { name: /Almuerzo/ });
    const tabCena = screen.getByRole('tab', { name: /Cena/ });

    expect(tabDesayuno).toHaveAttribute('aria-selected', 'true');
    expect(tabDesayuno).toHaveAttribute('tabindex', '0');
    expect(tabAlmuerzo).toHaveAttribute('tabindex', '-1');

    tabDesayuno.focus();
    fireEvent.keyDown(tabDesayuno, { key: 'ArrowRight' });
    expect(tabAlmuerzo).toHaveAttribute('aria-selected', 'true');
    expect(tabAlmuerzo).toHaveFocus();

    fireEvent.keyDown(tabAlmuerzo, { key: 'End' });
    expect(tabCena).toHaveAttribute('aria-selected', 'true');
    expect(tabCena).toHaveFocus();

    fireEvent.keyDown(tabCena, { key: 'ArrowLeft' });
    const tabMerienda = screen.getByRole('tab', { name: /Merienda/ });
    expect(tabMerienda).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(tabMerienda, { key: 'Home' });
    expect(tabDesayuno).toHaveAttribute('aria-selected', 'true');
    expect(tabDesayuno).toHaveFocus();
  });

  it('26. PantallaMiLista con un ítem no reconocido lo muestra con su explicación, cuenta el total y Quitar llama a onQuitarItem sin afectar otros ítems', async () => {
    const user = userEvent.setup();
    const onToggleItem = vi.fn();
    const onQuitarItem = vi.fn();
    const noop = () => {};

    const items: ItemLista[] = [
      {
        nombre: 'Espinaca',
        categoria: 'Frutas y verduras',
        estado: 'comprar',
        comidas: ['Desayuno'],
      },
      {
        nombre: 'Queso antiguo V3',
        categoria: 'Lácteos',
        estado: 'comprar',
        comidas: ['Cena'],
      },
    ];

    render(
      <PantallaMiLista
        items={items}
        onToggleItem={onToggleItem}
        onQuitarItem={onQuitarItem}
        onArmarOtraLista={noop}
        onSolicitarBorrarTodo={noop}
        onIrInicio={noop}
      />
    );

    expect(screen.getByText('Alimentos no reconocidos')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Estos alimentos ya no figuran en el catálogo. Quedan en tu lista hasta que los quites.'
      )
    ).toBeInTheDocument();
    expect(screen.getByTestId('progreso-porcentaje')).toHaveTextContent('0 % completado');
    expect(screen.getByText('2 pendientes')).toBeInTheDocument();

    const btnQuitar = screen.getByRole('button', {
      name: 'Quitar Queso antiguo V3 de la lista',
    });
    expect(btnQuitar).toHaveTextContent('Quitar');
    await user.click(btnQuitar);

    expect(onQuitarItem).toHaveBeenCalledTimes(1);
    expect(onQuitarItem).toHaveBeenCalledWith('Queso antiguo V3');
    expect(onToggleItem).not.toHaveBeenCalled();
  });
});

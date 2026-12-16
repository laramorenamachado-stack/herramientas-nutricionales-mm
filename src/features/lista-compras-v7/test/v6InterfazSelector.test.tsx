import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FlujoCocinar } from '../components/FlujoCocinar';
import { FlujoPlanificar } from '../components/FlujoPlanificar';
import { SelectorEnfoques } from '../components/SelectorEnfoques';
import type { Enfoque } from '../types';

describe('V6 SelectorEnfoques: tarjetas, exclusividad, aviso Sin TACC y enlaces oficiales', () => {
  afterEach(() => {
    cleanup();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('N10a. Muestra las cuatro tarjetas exactas, aria-pressed, descripción de Proteico con bandera en false y exclusividad de Sin enfoque específico', async () => {
    // Escenario explícito con MOSTRAR_ETIQUETAS_NUEVAS en false, sin depender del estado de despliegue de flags.ts
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      MOSTRAR_CANTIDADES_EN_DETALLE: false,
      MOSTRAR_CANTIDADES_EN_LISTA: false,
      MOSTRAR_COPIAR_PENDIENTES: false,
      MOSTRAR_MARCAS_REFERENCIA: false,
      MOSTRAR_NUTRICION_EN_DETALLE: false,
      USAR_CATALOGO_REVISION: true,
      MOSTRAR_ETIQUETAS_NUEVAS: false,
      USAR_VARIANTES_SIN_TACC: true,
      USAR_FOTOS_NUEVAS: false,
      PORCIONES_POR_PREPARACION: 1,
    }));
    const { SelectorEnfoques } = await import('../components/SelectorEnfoques');
    const user = userEvent.setup();
    const onChange = vi.fn();

    const { rerender } = render(
      <SelectorEnfoques enfoques={[]} onChange={onChange} />
    );

    const grupo = screen.getByRole('group', { name: 'Enfoques alimentarios' });
    const botones = within(grupo).getAllByRole('button');
    expect(botones).toHaveLength(4);

    expect(screen.getByText('Vegetariano')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Preparaciones sin carnes ni pescados, que incluyen alimentos de origen vegetal, huevos y lácteos.'
      )
    ).toBeInTheDocument();

    expect(screen.getByText('Sin TACC')).toBeInTheDocument();
    expect(
      screen.getByText('Preparaciones elaboradas con ingredientes libres de gluten.')
    ).toBeInTheDocument();

    expect(screen.getByText('Proteico')).toBeInTheDocument();
    expect(
      screen.getByText('Preparaciones con alto aporte de proteínas.')
    ).toBeInTheDocument();

    expect(screen.getByText('Sin enfoque específico')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Explorá todas las preparaciones disponibles, sin aplicar filtros alimentarios.'
      )
    ).toBeInTheDocument();

    // Ninguno seleccionado -> Sin enfoque específico presionado
    expect(
      screen.getByRole('button', { name: /Sin enfoque específico/ })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Vegetariano/ })).toHaveAttribute(
      'aria-pressed',
      'false'
    );

    // Tocar Sin enfoque específico cuando ya está seleccionada no llama a onChange
    await user.click(
      screen.getByRole('button', { name: /Sin enfoque específico/ })
    );
    expect(onChange).not.toHaveBeenCalled();

    // Elegir Vegetariano agrega ['Vegetariano']
    await user.click(screen.getByRole('button', { name: /Vegetariano/ }));
    expect(onChange).toHaveBeenLastCalledWith(['Vegetariano']);

    // Quitar el último enfoque vuelve a [] (Sin enfoque específico)
    onChange.mockClear();
    rerender(<SelectorEnfoques enfoques={['Vegetariano']} onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: /Vegetariano/ }));
    expect(onChange).toHaveBeenLastCalledWith([]);

    // Exclusividad: con varios activos, tocar Sin enfoque específico limpia a []
    onChange.mockClear();
    const combinados: Enfoque[] = ['Vegetariano', 'Proteico'];
    rerender(<SelectorEnfoques enfoques={combinados} onChange={onChange} />);
    await user.click(
      screen.getByRole('button', { name: /Sin enfoque específico/ })
    );
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('N10b. Aviso Sin TACC solo con Sin TACC activo, contenido y enlaces en orden exacto sin LIAL, y mismo selector en ambos flujos', () => {
    const noop = () => {};
    const { rerender } = render(
      <SelectorEnfoques enfoques={['Vegetariano']} onChange={noop} />
    );
    expect(screen.queryByRole('note')).not.toBeInTheDocument();

    rerender(<SelectorEnfoques enfoques={['Sin TACC']} onChange={noop} />);
    const nota = screen.getByRole('note');
    expect(nota).toHaveTextContent('Información importante');
    expect(nota).toHaveTextContent(
      'Verificá que los productos envasados tengan el sello oficial Sin TACC y figuren en el listado de alimentos libres de gluten. Evitá la contaminación cruzada durante el almacenamiento y la preparación.'
    );
    expect(nota).toHaveTextContent('Información y recursos oficiales');

    const enlaces = within(nota).getAllByRole('link');
    expect(enlaces).toHaveLength(2);
    expect(enlaces[0]).toHaveTextContent(
      'ASSAl – Listado de alimentos libres de gluten'
    );
    expect(enlaces[0]).toHaveAttribute(
      'href',
      'http://assal.gov.ar/assal_principal/moduloControl/sintacc/'
    );
    expect(enlaces[0]).toHaveAttribute('target', '_blank');
    expect(enlaces[0]).toHaveAttribute('rel', 'noopener noreferrer');

    expect(enlaces[1]).toHaveTextContent(
      'ANMAT – Buenas prácticas de manipulación de alimentos libres de gluten'
    );
    expect(enlaces[1]).toHaveAttribute(
      'href',
      'https://www.argentina.gob.ar/anmat/alg/BPM'
    );
    expect(enlaces[1]).toHaveAttribute('target', '_blank');
    expect(enlaces[1]).toHaveAttribute('rel', 'noopener noreferrer');

    expect(nota.textContent).not.toContain('LIAL');
    expect(nota.innerHTML).not.toContain('inal.sifega.gob.ar');
    cleanup();

    // FlujoPlanificar y FlujoCocinar usan exactamente el mismo SelectorEnfoques
    const planificar = render(
      <FlujoPlanificar
        etapa={1}
        onCambiarEtapa={noop}
        enfoques={['Sin TACC']}
        onCambiarEnfoques={noop}
        comidasElegidas={['Desayuno']}
        onCambiarComidas={noop}
        preparacionesElegidas={[]}
        onCambiarPreparaciones={noop}
        onGenerarLista={noop}
        onVolverInicio={noop}
      />
    );
    const htmlPlanificar = within(
      screen.getByRole('group', { name: 'Enfoques alimentarios' })
    ).getAllByRole('button').length;
    expect(htmlPlanificar).toBe(4);
    expect(screen.getByRole('note')).toBeInTheDocument();
    planificar.unmount();

    const cocinar = render(
      <FlujoCocinar
        paso={1}
        onCambiarPaso={noop}
        enfoques={['Sin TACC']}
        onCambiarEnfoques={noop}
        alimentosEnCasa={[]}
        onCambiarAlimentosEnCasa={noop}
        codigoDetalle={null}
        onSeleccionarDetalle={noop}
        onArmarListaFaltantes={noop}
        onVolverInicio={noop}
      />
    );
    const htmlCocinar = within(
      screen.getByRole('group', { name: 'Enfoques alimentarios' })
    ).getAllByRole('button').length;
    expect(htmlCocinar).toBe(4);
    expect(screen.getByRole('note')).toBeInTheDocument();
    cocinar.unmount();
  });

  it('N10c. Con MOSTRAR_ETIQUETAS_NUEVAS en true, Proteico muestra la descripción con 25 g', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      MOSTRAR_CANTIDADES_EN_DETALLE: false,
      MOSTRAR_CANTIDADES_EN_LISTA: false,
      MOSTRAR_COPIAR_PENDIENTES: false,
      MOSTRAR_MARCAS_REFERENCIA: false,
      MOSTRAR_NUTRICION_EN_DETALLE: false,
      USAR_CATALOGO_REVISION: true,
      MOSTRAR_ETIQUETAS_NUEVAS: true,
      USAR_VARIANTES_SIN_TACC: true,
      USAR_FOTOS_NUEVAS: false,
      PORCIONES_POR_PREPARACION: 1,
    }));

    const { SelectorEnfoques: SelectorConEtiquetas } = await import(
      '../components/SelectorEnfoques'
    );
    render(<SelectorConEtiquetas enfoques={[]} onChange={() => {}} />);
    expect(
      screen.getByText(
        'Preparaciones que aportan al menos 25 g de proteínas por porción.'
      )
    ).toBeInTheDocument();
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import type { Comida, Enfoque } from '../types';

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

const COMIDAS: Comida[] = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'];
const SIN_TACC: Enfoque[] = ['Sin TACC'];
const noop = () => {};

async function cargar(flags: Partial<typeof FLAGS_BASE> = {}) {
  vi.resetModules();
  vi.doMock('../config/flags', () => ({ ...FLAGS_BASE, ...flags }));
  const { FlujoPlanificar } = await import('../components/FlujoPlanificar');
  const { FlujoCocinar } = await import('../components/FlujoCocinar');
  return { FlujoPlanificar, FlujoCocinar };
}

type Flujos = Awaited<ReturnType<typeof cargar>>;

function planificar(f: Flujos, etapa: number, comida: Comida, enfoques: Enfoque[]) {
  return render(
    <f.FlujoPlanificar
      etapa={etapa}
      onCambiarEtapa={noop}
      enfoques={enfoques}
      onCambiarEnfoques={noop}
      comidasElegidas={[comida]}
      onCambiarComidas={noop}
      preparacionesElegidas={[]}
      onCambiarPreparaciones={noop}
      onGenerarLista={noop}
      onVolverInicio={noop}
    />
  );
}

function cocinar(f: Flujos, paso: number, enfoques: Enfoque[], alimentosEnCasa: string[] = []) {
  return render(
    <f.FlujoCocinar
      paso={paso}
      onCambiarPaso={noop}
      enfoques={enfoques}
      onCambiarEnfoques={noop}
      alimentosEnCasa={alimentosEnCasa}
      onCambiarAlimentosEnCasa={noop}
      codigoDetalle={null}
      onSeleccionarDetalle={noop}
      onArmarListaFaltantes={noop}
      onVolverInicio={noop}
    />
  );
}

const EN_CASA_DESAYUNO = ['Huevo', 'Espinaca', 'Fajita', 'Queso Port Salut', 'Tortilla sin TACC', 'Pan sin TACC', 'Ricota'];

function revisarTarjetas(): void {
  const tarjetas = screen.queryAllByRole('article');
  for (const tarjeta of tarjetas) {
    const texto = tarjeta.textContent ?? '';
    // UX03. Sin estado interno visible
    expect(texto).not.toContain('Por confirmar');
    expect(texto).not.toContain('Vegetariana');
    // UX01. El aviso general no se repite en cada tarjeta
    expect(texto).not.toContain('Verificá los productos envasados antes de comprar');
    // UX04. No se repite la marca cuando el nombre ya dice sin TACC
    expect(texto).not.toMatch(/sin TACC\s*\(sin TACC\)/i);
    expect(texto).not.toMatch(/Adaptable a Sin TACC.*Adaptable a Sin TACC/);
    // Una tarjeta no es a la vez "Sin TACC" y "Adaptable a Sin TACC"
    const etiquetas = within(tarjeta).queryAllByText(/^(Sin TACC|Adaptable a Sin TACC)$/);
    expect(etiquetas.length).toBeLessThanOrEqual(1);
  }
  expect(screen.queryByText('Por confirmar')).not.toBeInTheDocument();
}

describe.each([
  ['etiquetas transitorias', { MOSTRAR_ETIQUETAS_NUEVAS: false }],
  ['etiquetas nuevas', { MOSTRAR_ETIQUETAS_NUEVAS: true }],
] as const)('V6 UX01, UX03, UX04 y UX05 en los flujos (%s)', (_nombre, flags) => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('F1. El aviso general Sin TACC aparece una sola vez, al elegir el enfoque, en Planificar y en Cocinar', async () => {
    const f = await cargar(flags);

    planificar(f, 1, 'Desayuno', SIN_TACC);
    expect(screen.getAllByRole('note')).toHaveLength(1);
    expect(screen.getByRole('note')).toHaveTextContent('Información importante');
    cleanup();

    planificar(f, 1, 'Desayuno', ['Vegetariano']);
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    cleanup();

    cocinar(f, 1, SIN_TACC);
    expect(screen.getAllByRole('note')).toHaveLength(1);
    cleanup();

    // Ni la selección de preparaciones ni la lista de Cocinar repiten el aviso
    for (const comida of COMIDAS) {
      planificar(f, 3, comida, SIN_TACC);
      expect(screen.queryByRole('note'), `Planificar ${comida}`).not.toBeInTheDocument();
      expect(screen.queryByText('Información importante')).not.toBeInTheDocument();
      cleanup();
    }
    cocinar(f, 3, SIN_TACC, EN_CASA_DESAYUNO);
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    expect(screen.queryByText('Información importante')).not.toBeInTheDocument();
  });

  it('F2. Las tarjetas de Planificar no muestran "Por confirmar", ni "(sin TACC)" repetido, ni etiquetas contradictorias, con y sin Sin TACC', async () => {
    const f = await cargar(flags);
    for (const enfoques of [SIN_TACC, [], ['Vegetariano'], ['Proteico']] as Enfoque[][]) {
      for (const comida of COMIDAS) {
        planificar(f, 3, comida, enfoques);
        expect(screen.queryAllByRole('article').length).toBeGreaterThan(0);
        revisarTarjetas();
        cleanup();
      }
    }
  });

  it('F3. Las tarjetas de Cocinar cumplen las mismas reglas de etiquetas y de aviso', async () => {
    const f = await cargar(flags);
    for (const enfoques of [SIN_TACC, []] as Enfoque[][]) {
      cocinar(f, 3, enfoques, EN_CASA_DESAYUNO);
      expect(screen.queryAllByRole('article').length).toBeGreaterThan(0);
      revisarTarjetas();
      cleanup();
    }
  });

  it('F4. UX05. Con Sin TACC el título de la tarjeta coincide con los ingredientes y conserva el código, y sin Sin TACC se ve el nombre base', async () => {
    const f = await cargar(flags);
    planificar(f, 3, 'Desayuno', SIN_TACC);
    expect(screen.getByText('Tostadas de pan sin TACC con ricota, espinaca y huevo')).toBeInTheDocument();
    expect(screen.queryByText('Tostadas de pan integral con ricota, espinaca y huevo')).not.toBeInTheDocument();
    expect(screen.getByText('Panqueques de harina de arroz, banana y mantequilla de maní (variante sin TACC)')).toBeInTheDocument();
    expect(screen.queryByText(/Panqueques de avena/)).not.toBeInTheDocument();
    // Nunca queda el sufijo redundante sobre un nombre que ya dice sin TACC
    expect(screen.queryByText(/pan sin TACC.*\(variante sin TACC\)/i)).not.toBeInTheDocument();
    // El alimento sustituto cuyo nombre no lo dice conserva su marca
    expect(screen.getAllByText('(sin TACC)').length).toBeGreaterThan(0);
    cleanup();

    planificar(f, 3, 'Desayuno', []);
    expect(screen.getByText('Tostadas de pan integral con ricota, espinaca y huevo')).toBeInTheDocument();
    expect(screen.queryByText(/variante sin TACC/)).not.toBeInTheDocument();
    cleanup();

    cocinar(f, 3, SIN_TACC, EN_CASA_DESAYUNO);
    expect(screen.getAllByText('Tostadas de pan sin TACC con ricota, espinaca y huevo').length).toBeGreaterThan(0);
    expect(screen.queryByText(/pan sin TACC.*\(variante sin TACC\)/i)).not.toBeInTheDocument();
  });

  it('F5. Las etiquetas públicas son solo Proteico, Sin TACC, Adaptable a Sin TACC y Vegetariano, y una preparación apta no se rotula como adaptable', async () => {
    const f = await cargar(flags);
    const permitidas = ['Proteico', 'Sin TACC', 'Adaptable a Sin TACC', 'Vegetariano'];
    planificar(f, 3, 'Almuerzo', SIN_TACC);
    const tarjetas = screen.getAllByRole('article');
    const bife = tarjetas.find((t) => t.textContent?.includes('Bife de carne con ensalada de lechuga'))!;
    expect(bife).toBeDefined();
    expect(within(bife).getByText('Sin TACC')).toBeInTheDocument();
    expect(within(bife).queryByText('Adaptable a Sin TACC')).not.toBeInTheDocument();
    const lentejas = tarjetas.find((t) => t.textContent?.includes('Medallones de lentejas'))!;
    if (flags.MOSTRAR_ETIQUETAS_NUEVAS) {
      // UX-10. Las lentejas no contienen gluten: «Sin TACC». «Adaptable» queda para las que contienen gluten y tienen variante aprobada.
      expect(within(lentejas).getByText('Sin TACC')).toBeInTheDocument();
      expect(within(lentejas).queryByText('Adaptable a Sin TACC')).not.toBeInTheDocument();
    } else {
      // Modo transitorio (bandera apagada): se conserva el comportamiento heredado.
      expect(within(lentejas).getByText('Adaptable a Sin TACC')).toBeInTheDocument();
      expect(within(lentejas).queryByText('Sin TACC')).not.toBeInTheDocument();
    }
    cleanup();

    // Con cualquier enfoque, cada chip de etiqueta pertenece a la lista aprobada
    for (const enfoques of [SIN_TACC, ['Vegetariano'], ['Proteico']] as Enfoque[][]) {
      for (const comida of COMIDAS) {
        planificar(f, 3, comida, enfoques);
        for (const chip of screen.queryAllByText(/^(Proteico|Sin TACC|Adaptable a Sin TACC|Vegetarian[oa]|Por confirmar)$/)) {
          expect(permitidas).toContain(chip.textContent);
        }
        cleanup();
      }
    }
  });
});

import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { AccesoInfoSinTACC, tieneEtiquetaSinTACC } from '../components/AccesoInfoSinTACC';
import { EtiquetaAlimentaria } from '../components/EtiquetaAlimentaria';
import { FlujoCocinar } from '../components/FlujoCocinar';
import { PanelDetallePreparacion } from '../components/PanelDetallePreparacion';
import { PantallaMiLista } from '../components/PantallaMiLista';
import { SelectorEnfoques } from '../components/SelectorEnfoques';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { resolverAlimentosPreparacion } from '../data/datosNutricion';
import { PALETA_ENFOQUE, claseEtiquetaEnfoque, esEtiquetaEnfoque } from '../lib/estilosEnfoque';
import { alternarEstadoItemLista, generarListaDesdePlanificar } from '../lib/lista';
import type { Enfoque, ItemLista } from '../types';

// V7 UX-13, UX-14 y UX-15. Requieren Vitest real con jsdom. No se comprobó visualmente en un navegador.

const catalogo = obtenerCatalogoActivo();
const prep = (codigo: string) => catalogo.find((p) => p.codigo === codigo)!;
const ST: Enfoque[] = ['Sin TACC'];
const noop = () => {};
const leer = (ruta: string) => readFileSync(fileURLToPath(new URL(ruta, import.meta.url)), 'utf-8');
const nombresDe = (codigo: string) => Array.from(new Set(resolverAlimentosPreparacion(prep(codigo), []).map((a) => a.nombre)));

function detalle(codigo: string, enfoques: Enfoque[] = [], modo: 'planificar' | 'cocinar' = 'planificar') {
  return render(<PanelDetallePreparacion preparacion={prep(codigo)} enfoques={enfoques} modo={modo} alimentosEnCasa={[]} onClose={noop} />);
}

describe('V7 UX-13: advertencias Sin TACC simplificadas', () => {
  afterEach(() => cleanup());

  it('A1. El texto visible es «Verificar sello Sin TACC» y no queda «Verificar aptitud»', () => {
    detalle('D3', ST);
    expect(screen.getAllByText('Verificar sello Sin TACC').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Verificar aptitud/)).not.toBeInTheDocument();
    cleanup();
    detalle('M4', ST, 'cocinar');
    expect(screen.getAllByText('Verificar sello Sin TACC').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Verificar aptitud/)).not.toBeInTheDocument();
  });

  it('A2. No hay frases repetidas: ni bajo cada marca, ni el párrafo bajo Ingredientes, ni el enlace por receta', () => {
    for (const codigo of ['D3', 'D1', 'D11', 'M4']) {
      for (const enfoques of [ST, []] as Enfoque[][]) {
        const { unmount } = detalle(codigo, enfoques);
        expect(screen.queryByText(/Verificá el sello oficial y el listado oficial antes de comprar/), `${codigo} marcas`).not.toBeInTheDocument();
        expect(screen.queryByText(/Verificá que los productos envasados sean aptos/), `${codigo} nota`).not.toBeInTheDocument();
        expect(screen.queryByText(/Ver información importante sobre Sin TACC/), `${codigo} enlace`).not.toBeInTheDocument();
        unmount();
      }
    }
  });

  it('A3. Las marcas de referencia de un mismo ingrediente van en un único bloque con sus nombres y presentaciones aprobados', () => {
    detalle('D11', []);
    const bloques = screen.getAllByTestId('marcas-referencia');
    expect(bloques).toHaveLength(1);
    expect(bloques[0]).toHaveTextContent('Marcas de referencia: KAY Yogur griego natural 170 g · Dahí yogur proteico 190 g');
    expect(screen.queryByText(/^Referencia:/)).not.toBeInTheDocument();
  });

  it('A4. Un ingrediente envasado muestra el nombre, la cantidad, «Verificar sello Sin TACC» y sus marcas', () => {
    detalle('M4', ST);
    const fila = screen.getByText('Yogur alto en proteínas', { exact: true }).closest('li')!;
    expect(within(fila).getByText('Verificar sello Sin TACC')).toBeInTheDocument();
    expect(within(fila).getByTestId('marcas-referencia')).toHaveTextContent(/^Marcas de referencia:/);
  });

  it('A5. Se conservan las pautas de contaminación cruzada y la etiqueta Adaptable', async () => {
    const user = userEvent.setup();
    detalle('D1', []);
    expect(screen.getByText('Adaptable a Sin TACC', { selector: 'span' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pautas de higiene y seguridad' }));
    expect(screen.getByRole('heading', { name: 'Prevención de la contaminación cruzada' })).toBeInTheDocument();
  });

  it('A6. La información completa y los enlaces oficiales siguen en el selector de enfoques con Sin TACC elegido', () => {
    render(<SelectorEnfoques enfoques={ST} onChange={noop} />);
    expect(screen.getByText(/sello oficial Sin TACC y figuren en el listado de alimentos libres de gluten/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ASSAl/ })).toHaveAttribute('href', 'http://assal.gov.ar/assal_principal/moduloControl/sintacc/');
    expect(screen.getByRole('link', { name: /ANMAT/ })).toHaveAttribute('href', 'https://www.argentina.gob.ar/anmat/alg/BPM');
    cleanup();
    render(<SelectorEnfoques enfoques={[]} onChange={noop} />);
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('A7. Un único acceso general y discreto da la misma información sin elegir el enfoque, sin ventanas emergentes', async () => {
    const user = userEvent.setup();
    render(<AccesoInfoSinTACC />);
    const boton = screen.getByRole('button', { name: 'Información sobre Sin TACC' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('note')).toHaveTextContent('Información importante');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ASSAl/ })).toHaveAttribute('href', 'http://assal.gov.ar/assal_principal/moduloControl/sintacc/');
    expect(screen.getByRole('link', { name: /ANMAT/ })).toHaveAttribute('href', 'https://www.argentina.gob.ar/anmat/alg/BPM');
    expect(tieneEtiquetaSinTACC(['Proteico', 'Sin TACC'])).toBe(true);
    expect(tieneEtiquetaSinTACC(['Adaptable a Sin TACC'])).toBe(true);
    expect(tieneEtiquetaSinTACC(['Proteico', 'Vegetariano'])).toBe(false);
  });

  it('A8. En Cocinar el acceso aparece una sola vez por lista, sin repetirse en cada receta', () => {
    render(
      <FlujoCocinar
        paso={3}
        onCambiarPaso={noop}
        enfoques={ST}
        onCambiarEnfoques={noop}
        alimentosEnCasa={['Carne vacuna (bife)', 'Lechuga', 'Tomate', 'Zanahoria']}
        onCambiarAlimentosEnCasa={noop}
        codigoDetalle={null}
        onSeleccionarDetalle={noop}
        onArmarListaFaltantes={noop}
        onVolverInicio={noop}
      />
    );
    expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('acceso-info-sin-tacc')).toHaveLength(1);
    expect(screen.queryByText(/Ver información importante sobre Sin TACC/)).not.toBeInTheDocument();
  });
});

describe('V7 UX-14: colores de los enfoques', () => {
  afterEach(() => cleanup());

  const luminancia = (hex: string) => {
    const canales = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * canales[0] + 0.7152 * canales[1] + 0.0722 * canales[2];
  };
  const contraste = (a: string, b: string) => {
    const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };

  it('C1. La paleta aprobada está definida una sola vez con sus fondos, textos y contorno', () => {
    expect(PALETA_ENFOQUE.Vegetariano).toEqual({ fondo: '#477447', texto: '#FFFFFF', contorno: null });
    expect(PALETA_ENFOQUE['Sin TACC']).toEqual({ fondo: '#35658C', texto: '#FFFFFF', contorno: null });
    expect(PALETA_ENFOQUE.Proteico).toEqual({ fondo: '#782438', texto: '#FFFFFF', contorno: null });
    expect(PALETA_ENFOQUE['Adaptable a Sin TACC']).toEqual({ fondo: '#FFFFFF', texto: '#35658C', contorno: '#35658C' });
    expect(PALETA_ENFOQUE['Sin enfoque específico']).toEqual({ fondo: '#716C62', texto: '#FFFFFF', contorno: null });
    expect(esEtiquetaEnfoque('Proteico')).toBe(true);
    expect(esEtiquetaEnfoque('Vegano (informativo)')).toBe(false);
  });

  it('C2. Contraste de lectura de cada combinación de fondo y texto: al menos 4,5 a 1', () => {
    for (const [nombre, c] of Object.entries(PALETA_ENFOQUE)) {
      expect(contraste(c.fondo, c.texto), nombre).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('C3. Sin TACC es azul sólido y Adaptable a Sin TACC es azul con contorno, y se distinguen también por el texto', () => {
    const sin = claseEtiquetaEnfoque('Sin TACC');
    const adaptable = claseEtiquetaEnfoque('Adaptable a Sin TACC');
    expect(sin).toContain('bg-[#35658C]');
    expect(sin).toContain('text-white');
    expect(adaptable).toContain('bg-white');
    expect(adaptable).toContain('text-[#35658C]');
    expect(adaptable).toContain('border-[#35658C]');
    expect(sin).not.toBe(adaptable);
    expect(claseEtiquetaEnfoque('Vegetariano')).toContain('bg-[#477447]');
    expect(claseEtiquetaEnfoque('Proteico')).toContain('bg-[#782438]');
  });

  it('C4. El componente único dibuja el texto de la etiqueta con su estilo y en dos tamaños', () => {
    render(
      <>
        <EtiquetaAlimentaria marca="Vegetariano" />
        <EtiquetaAlimentaria marca="Proteico" tamano="detalle" />
      </>
    );
    expect(screen.getByText('Vegetariano')).toHaveClass('bg-[#477447]', 'text-white', 'rounded-md');
    expect(screen.getByText('Proteico')).toHaveClass('bg-[#782438]', 'text-white', 'rounded-lg');
  });

  it('C5. Ningún componente define colores propios para las etiquetas: todos usan el componente central', () => {
    for (const archivo of ['FlujoPlanificar', 'FlujoCocinar', 'PanelDetallePreparacion', 'PreparacionesElegidas']) {
      const fuente = leer(`../components/${archivo}.tsx`);
      expect(fuente, archivo).toContain('<EtiquetaAlimentaria');
      expect(fuente, archivo).not.toContain("marca === 'Adaptable a Sin TACC'");
    }
  });

  it('C6. El detalle muestra Adaptable con contorno sin elegir el enfoque y Sin TACC sólido con la variante', () => {
    detalle('D1', []);
    expect(screen.getByText('Adaptable a Sin TACC', { selector: 'span' })).toHaveClass('border-[#35658C]', 'bg-white', 'text-[#35658C]');
    cleanup();
    detalle('D1', ST);
    expect(screen.getByText('Sin TACC', { selector: 'span' })).toHaveClass('bg-[#35658C]', 'text-white');
    expect(screen.queryByText('Adaptable a Sin TACC', { selector: 'span' })).not.toBeInTheDocument();
  });

  it('C7. Selector: seleccionados con fondo del enfoque y marca de verificación, no seleccionados en blanco con el color solo en el icono', () => {
    render(<SelectorEnfoques enfoques={['Sin TACC', 'Vegetariano']} onChange={noop} />);
    const boton = (nombre: string) => screen.getByRole('button', { name: new RegExp(nombre) });
    expect(boton('^Sin TACC')).toHaveAttribute('aria-pressed', 'true');
    expect(boton('^Sin TACC')).toHaveClass('bg-[#35658C]', 'text-white');
    expect(boton('^Vegetariano')).toHaveAttribute('aria-pressed', 'true');
    expect(boton('^Vegetariano')).toHaveClass('bg-[#477447]', 'text-white');
    expect(boton('^Proteico')).toHaveAttribute('aria-pressed', 'false');
    expect(boton('^Proteico')).toHaveClass('bg-white');
    expect(boton('^Proteico')).not.toHaveClass('bg-[#782438]');
    expect(boton('^Sin enfoque específico')).toHaveAttribute('aria-pressed', 'false');
    // La marca de verificación solo está en los seleccionados: el estado no depende solo del color.
    expect(boton('^Sin TACC').querySelector('svg.lucide-check')).not.toBeNull();
    expect(boton('^Proteico').querySelector('svg.lucide-check')).toBeNull();
  });

  it('C8. Sin enfoque específico es una opción del selector y toma el color neutro al elegirla', () => {
    render(<SelectorEnfoques enfoques={[]} onChange={noop} />);
    const ninguno = screen.getByRole('button', { name: /^Sin enfoque específico/ });
    expect(ninguno).toHaveAttribute('aria-pressed', 'true');
    expect(ninguno).toHaveClass('bg-[#716C62]', 'text-white');
    // No hay una etiqueta «Sin enfoque específico» en las preparaciones
    cleanup();
    detalle('D3', []);
    expect(screen.queryByText('Sin enfoque específico')).not.toBeInTheDocument();
  });

  it('C9. La selección múltiple se conserva', async () => {
    const user = userEvent.setup();
    const alCambiar = vi.fn();
    render(<SelectorEnfoques enfoques={['Sin TACC']} onChange={alCambiar} />);
    await user.click(screen.getByRole('button', { name: /^Proteico/ }));
    expect(alCambiar).toHaveBeenLastCalledWith(['Sin TACC', 'Proteico']);
    await user.click(screen.getByRole('button', { name: /^Sin TACC/ }));
    expect(alCambiar).toHaveBeenLastCalledWith([]);
    await user.click(screen.getByRole('button', { name: /^Sin enfoque específico/ }));
    expect(alCambiar).toHaveBeenCalledTimes(3);
  });

  it('C10. No cambian los colores del gráfico nutricional ni los de Comprar y Ya lo tengo', () => {
    const panel = leer('../components/PanelDetallePreparacion.tsx');
    for (const color of ['#1F4036', '#B4500F', '#E3A26F', '#5F6B31']) expect(panel).toContain(color);
    const lista = leer('../components/PantallaMiLista.tsx');
    expect(lista).toContain('bg-[#782438]');
    expect(lista).toContain('bg-[#1F4036]');
  });
});

function ListaConEstado({ inicial, onAbrir }: { inicial: ItemLista[]; onAbrir?: (nombre: string) => void }) {
  const [items, setItems] = useState(inicial);
  return (
    <PantallaMiLista
      items={items}
      onToggleItem={(nombre) => {
        onAbrir?.(nombre);
        setItems((prev) => alternarEstadoItemLista(prev, nombre));
      }}
      onQuitarItem={noop}
      onArmarOtraLista={noop}
      onIrInicio={noop}
    />
  );
}

function listaDe(codigos: string[], enCasa: string[] = [], enfoques: Enfoque[] = []): ItemLista[] {
  return generarListaDesdePlanificar({
    preparacionesElegidas: codigos,
    comidasElegidas: ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'],
    enfoques,
    alimentosEnCasa: enCasa,
    listaActual: [],
    calcularCantidades: true,
  });
}

describe('V7 UX-15: sección Tus preparaciones elegidas en Mi lista', () => {
  afterEach(() => cleanup());

  it('L1. Aparece en Vista general, debajo del progreso y antes de los grupos de alimentos', () => {
    render(<ListaConEstado inicial={listaDe(['D3'])} />);
    const progreso = screen.getByRole('progressbar', { name: /Progreso de compras/ });
    const seccion = screen.getByTestId('preparaciones-elegidas');
    const primerAlimento = screen.getByText(nombresDe('D3')[0], { exact: true });
    expect(screen.getByRole('heading', { name: 'Tus preparaciones elegidas' })).toBeInTheDocument();
    expect(progreso.compareDocumentPosition(seccion) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(seccion.compareDocumentPosition(primerAlimento) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('L2. La tarjeta muestra foto, nombre, momento de comida, etiquetas, progreso individual y faltantes', () => {
    render(<ListaConEstado inicial={listaDe(['D3'])} />);
    const tarjeta = screen.getByTestId('preparacion-elegida');
    const nombres = nombresDe('D3');
    expect(within(tarjeta).getByRole('heading', { name: 'Tostadas de pan integral con ricota, espinaca y huevo' })).toBeInTheDocument();
    expect(within(tarjeta).getByText('Desayuno')).toBeInTheDocument();
    expect(within(tarjeta).getByText('Adaptable a Sin TACC')).toHaveClass('border-[#35658C]');
    expect(within(tarjeta).getByText('Vegetariano')).toHaveClass('bg-[#477447]');
    expect(tarjeta.querySelector('img, [class*="border-dotted"]')).not.toBeNull();
    expect(within(tarjeta).getByTestId('elegida-disponibles')).toHaveTextContent(`Tenés 0 de ${nombres.length} ingredientes`);
    expect(within(tarjeta).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
    expect(within(tarjeta).getByTestId('elegida-estado')).toHaveTextContent(`Te faltan ${nombres.length} ingredientes: `);
    expect(within(tarjeta).getByRole('button', { name: /Ver detalle y procedimiento de/ })).toBeInTheDocument();
  });

  it('L3. Disponibilidad parcial y estado completo con el mensaje ¡Ya podés preparar esta receta!', async () => {
    const user = userEvent.setup();
    const nombres = nombresDe('D3');
    render(<ListaConEstado inicial={listaDe(['D3'], [nombres[0]])} />);
    const tarjeta = () => screen.getByTestId('preparacion-elegida');
    expect(within(tarjeta()).getByTestId('elegida-disponibles')).toHaveTextContent(`Tenés 1 de ${nombres.length} ingredientes`);
    expect(within(tarjeta()).getByTestId('elegida-estado')).toHaveTextContent(`Te faltan ${nombres.length - 1} ingredientes`);
    expect(tarjeta()).toHaveAttribute('data-completa', 'no');

    // Marcar el resto desde Vista general actualiza la tarjeta automáticamente
    for (const nombre of nombres.slice(1)) {
      await user.click(screen.getByText(nombre, { exact: true }));
    }
    expect(within(tarjeta()).getByTestId('elegida-estado')).toHaveTextContent('¡Ya podés preparar esta receta!');
    expect(within(tarjeta()).queryByText(/Te falta/)).not.toBeInTheDocument();
    expect(tarjeta()).toHaveAttribute('data-completa', 'si');
    // Desmarcar vuelve a mostrar el faltante
    await user.click(screen.getByText(nombres[1], { exact: true }));
    expect(within(tarjeta()).getByTestId('elegida-estado')).toHaveTextContent('Te falta 1 ingrediente');
  });

  it('L4. Ingredientes desplegables: cada uno indica Ya lo tengo o Comprar', async () => {
    const user = userEvent.setup();
    const nombres = nombresDe('D3');
    render(<ListaConEstado inicial={listaDe(['D3'], [nombres[0]])} />);
    const boton = screen.getByRole('button', { name: 'Ver ingredientes' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    await user.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    const filas = within(screen.getByTestId('preparacion-elegida')).getAllByRole('listitem').filter((li) => li.hasAttribute('data-disponible'));
    expect(filas).toHaveLength(nombres.length);
    expect(filas[0]).toHaveAttribute('data-disponible', 'si');
    expect(filas[0]).toHaveTextContent('Ya lo tengo');
    expect(filas[1]).toHaveAttribute('data-disponible', 'no');
    expect(filas[1]).toHaveTextContent('Comprar');
  });

  it('L5. Un ingrediente compartido marcado una vez actualiza todas las tarjetas', async () => {
    const user = userEvent.setup();
    const compartido = nombresDe('D3').find((n) => nombresDe('D1').includes(n))!;
    render(<ListaConEstado inicial={listaDe(['D3', 'D1'])} />);
    await user.click(screen.getByText(compartido, { exact: true }));
    for (const tarjeta of screen.getAllByTestId('preparacion-elegida')) {
      expect(within(tarjeta).getByTestId('elegida-disponibles')).toHaveTextContent(/^Tenés 1 de \d+ ingredientes$/);
    }
  });

  it('L6. Variante Sin TACC: la tarjeta usa el nombre y los ingredientes efectivos', async () => {
    const user = userEvent.setup();
    const items = listaDe(['D3'], [], ST);
    render(
      <PantallaMiLista
        items={items}
        onToggleItem={noop}
        onQuitarItem={noop}
        onArmarOtraLista={noop}
        onIrInicio={noop}
        enfoquesPlanificar={ST}
      />
    );
    const tarjeta = screen.getByTestId('preparacion-elegida');
    expect(within(tarjeta).getByRole('heading', { name: 'Tostadas de pan sin TACC con ricota, espinaca y huevo' })).toBeInTheDocument();
    expect(within(tarjeta).getByText('Sin TACC')).toHaveClass('bg-[#35658C]');
    await user.click(within(tarjeta).getByRole('button', { name: 'Ver ingredientes' }));
    expect(within(tarjeta).getByText('Pan sin TACC')).toBeInTheDocument();
    expect(within(tarjeta).queryByText('Pan integral')).not.toBeInTheDocument();
  });

  it('L7. Muchas preparaciones: se muestran las primeras y el resto se despliega', async () => {
    const user = userEvent.setup();
    const codigos = ['D3', 'D1', 'C4', 'A5', 'A7'];
    render(<ListaConEstado inicial={listaDe(codigos)} />);
    expect(screen.getAllByTestId('preparacion-elegida')).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: 'Ver las 5 preparaciones' }));
    expect(screen.getAllByTestId('preparacion-elegida')).toHaveLength(5);
    await user.click(screen.getByRole('button', { name: 'Ver menos' }));
    expect(screen.getAllByTestId('preparacion-elegida')).toHaveLength(3);
  });

  it('L8. Abrir el detalle reutiliza el panel, sin botón de selección y sin modificar la lista', async () => {
    const user = userEvent.setup();
    const alToggle = vi.fn();
    render(<ListaConEstado inicial={listaDe(['D3'])} onAbrir={alToggle} />);
    await user.click(screen.getByRole('button', { name: /Ver detalle y procedimiento de/ }));
    const dialogo = screen.getByRole('dialog');
    expect(within(dialogo).getByRole('heading', { name: 'Tostadas de pan integral con ricota, espinaca y huevo' })).toBeInTheDocument();
    expect(within(dialogo).getByTestId('detalle-contenido')).toBeInTheDocument();
    expect(within(dialogo).queryByText(/Sumar a mi lista|Quitar de mi lista|Agregar a mi lista/i)).not.toBeInTheDocument();
    expect(alToggle).not.toHaveBeenCalled();
    await user.click(within(dialogo).getByRole('button', { name: 'Volver' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('preparacion-elegida')).toHaveLength(1);
    expect(screen.getByTestId('elegida-disponibles')).toHaveTextContent(`Tenés 0 de ${nombresDe('D3').length} ingredientes`);
  });

  it('L9. Lista de compras queda como estaba: sin tarjetas de recetas, con sus cantidades y progreso', async () => {
    const user = userEvent.setup();
    render(<ListaConEstado inicial={listaDe(['D3'])} />);
    expect(screen.getByTestId('preparaciones-elegidas')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Lista de compras' }));
    expect(screen.queryByTestId('preparaciones-elegidas')).not.toBeInTheDocument();
    expect(screen.queryByText('Tus preparaciones elegidas')).not.toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Lista de compras' })).toBeInTheDocument();
    expect(screen.getByTestId('progreso-porcentaje')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Vista general' }));
    expect(screen.getByTestId('preparaciones-elegidas')).toBeInTheDocument();
  });

  it('L10. Sin preparaciones elegidas no hay tarjetas ni progresos vacíos', () => {
    const manual = [{ nombre: 'Aceite de oliva', categoria: 'Grasas', estado: 'comprar', comidas: [], manual: true }] as unknown as ItemLista[];
    render(<ListaConEstado inicial={manual} />);
    expect(screen.queryByTestId('preparaciones-elegidas')).not.toBeInTheDocument();
    expect(screen.queryByText('Tus preparaciones elegidas')).not.toBeInTheDocument();
    cleanup();
    render(<ListaConEstado inicial={[]} />);
    expect(screen.queryByTestId('preparaciones-elegidas')).not.toBeInTheDocument();
  });

  it('L11. Persistencia: tras recargar la lista guardada la sección es la misma', () => {
    const items = alternarEstadoItemLista(listaDe(['D3', 'D1']), nombresDe('D3')[0]);
    const { unmount } = render(<ListaConEstado inicial={items} />);
    const antes = screen.getAllByTestId('elegida-disponibles').map((e) => e.textContent);
    unmount();
    render(<ListaConEstado inicial={JSON.parse(JSON.stringify(items)) as ItemLista[]} />);
    expect(screen.getAllByTestId('elegida-disponibles').map((e) => e.textContent)).toEqual(antes);
  });
});

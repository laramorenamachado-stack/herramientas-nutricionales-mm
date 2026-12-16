import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const FLAGS = {
  MOSTRAR_CANTIDADES_EN_DETALLE: true,
  MOSTRAR_CANTIDADES_EN_LISTA: true,
  MOSTRAR_COPIAR_PENDIENTES: false,
  MOSTRAR_NUTRICION_EN_DETALLE: true,
  MOSTRAR_MARCAS_REFERENCIA: true,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: true,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1 as const,
};

async function cargar() {
  vi.resetModules();
  vi.doMock('../config/flags', () => FLAGS);
  const panel = await import('../components/PanelDetallePreparacion');
  const pers = await import('../components/PersonalizarIngredientes');
  const catalogo = await import('../data/catalogoRevision');
  const productos = await import('../lib/misProductos');
  const personalizacion = await import('../lib/personalizacion');
  const datos = await import('../data/datosNutricion');
  const hook = await import('../hooks/useLocalStorageState');
  const react = await import('react');
  return { ...panel, ...pers, ...catalogo, ...productos, ...personalizacion, ...datos, ...hook, react };
}

type Modulos = Awaited<ReturnType<typeof cargar>>;

// Reproduce el controlador de App: mismo estado persistido, mismas funciones y un solo objeto compartido por Planificar y Cocinar.
function crearArnes(m: Modulos) {
  const { useMemo } = m.react;
  return function Arnes({ modo, codigo }: { modo: 'planificar' | 'cocinar'; codigo: string }) {
    const [misProductos, setMisProductos] = m.useLocalStorageState(
      m.CLAVE_MIS_PRODUCTOS,
      [] as import('../lib/misProductos').ProductoPersonal[],
      m.esProductosPersonalesValido
    );
    const [sustituciones, setSustituciones] = m.useLocalStorageState(
      m.CLAVE_PERSONALIZACIONES,
      [] as import('../lib/personalizacion').SustitucionPersonalizada[],
      m.esSustitucionesValido
    );
    m.registrarProductosPersonales(misProductos);
    const control = useMemo(
      () => ({
        contexto: { sustituciones, productos: misProductos },
        onGuardarSustitucion: (nueva: import('../lib/personalizacion').SustitucionPersonalizada) =>
          setSustituciones(m.guardarSustitucion(sustituciones, nueva)),
        onQuitarSustitucion: (c: string, o: string) => setSustituciones(m.quitarSustitucion(sustituciones, c, o)),
        onRestablecer: (c: string) => setSustituciones(m.restablecerPreparacion(sustituciones, c)),
        onGuardarProducto: (datos: import('../components/FormularioProducto').DatosProducto, idEdicion?: string) => {
          const siguientes = idEdicion
            ? m.editarProducto(misProductos, idEdicion, datos)
            : m.agregarProducto(misProductos, datos);
          const guardado = (idEdicion
            ? siguientes.find((p) => p.id === idEdicion)
            : siguientes[siguientes.length - 1]) as import('../lib/misProductos').ProductoPersonal;
          setMisProductos(siguientes);
          return guardado;
        },
        onEliminarProducto: (id: string) => {
          const r = m.quitarSustitucionesDeProducto(sustituciones, id);
          setSustituciones(r.sustituciones);
          setMisProductos(m.eliminarProducto(misProductos, id));
        },
      }),
      [sustituciones, misProductos, setSustituciones, setMisProductos]
    );
    const prep = m.obtenerCatalogoActivo().find((p) => p.codigo === codigo)!;
    return <m.PanelDetallePreparacion preparacion={prep} enfoques={[]} modo={modo} personalizador={control} onClose={() => {}} />;
  };
}

const leerGuardado = (clave: string): unknown => {
  const crudo = window.localStorage.getItem(clave);
  if (crudo === null) return null;
  const valor = JSON.parse(crudo) as { data?: unknown };
  return valor && typeof valor === 'object' && 'data' in valor ? valor.data : valor;
};

describe('V7 interfaz: cargar un producto del supermercado y usarlo en una preparación', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
    window.localStorage.clear();
  });

  it('V1. Recorrido completo: porción declarada obligatoria, cantidad propia, guardado, recarga y Cocinar', async () => {
    const m = await cargar();
    const Arnes = crearArnes(m);
    const usuario = userEvent.setup();
    const { unmount } = render(<Arnes modo="planificar" codigo="D2" />);

    await usuario.click(screen.getByRole('button', { name: /Personalizar ingredientes/ }));
    await usuario.click(screen.getByRole('button', { name: 'Cambiar Granola' }));

    // Prioridad de opciones: primero cargar un producto, después los guardados, después alternativas validadas y la búsqueda.
    expect(screen.getAllByRole('tab').map((x) => x.textContent)).toEqual([
      'Cargar un producto del supermercado',
      'Mis productos guardados (0)',
      'Alternativas sugeridas',
      'Buscar otro alimento en el catálogo',
    ]);
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Cargar un producto del supermercado');
    // Las alternativas de la granola son solo las validadas.
    await usuario.click(screen.getByRole('tab', { name: 'Alternativas sugeridas' }));
    const sugeridas = within(screen.getByRole('tabpanel')).getAllByRole('button').map((b) => b.querySelector('span')?.textContent);
    expect(sugeridas).toEqual(['Granola sin TACC', 'Quinoa pop']);
    await usuario.click(screen.getByRole('tab', { name: 'Cargar un producto del supermercado' }));
    await usuario.click(screen.getByRole('button', { name: 'Cargar un producto del supermercado' }));

    // Formulario.
    await usuario.type(screen.getByLabelText('Nombre del producto'), 'Granola del súper');
    await usuario.type(screen.getByLabelText('Marca (opcional)'), 'Marca X');
    expect(screen.queryByLabelText(/Tamaño de la porción declarada/)).toBeNull();
    await usuario.click(screen.getByRole('radio', { name: 'Por porción' }));
    const porcion = screen.getByLabelText('Tamaño de la porción declarada en el envase (obligatorio)');
    const unidad = screen.getByLabelText('Unidad de la porción') as HTMLSelectElement;
    expect(Array.from(unidad.options).map((o) => o.value)).toEqual(['g', 'ml']);
    await usuario.type(screen.getByLabelText('Energía (kcal)'), '120');
    await usuario.type(screen.getByLabelText('Proteínas (g)'), '6');
    expect(screen.getByLabelText('Carbohidratos (g)')).toBeTruthy();
    expect(screen.getByLabelText('Fibra alimentaria (g), opcional')).toBeTruthy();
    expect(screen.getByLabelText('Grasas totales (g)')).toBeTruthy();
    // Sin tamaño de porción no guarda.
    await usuario.click(screen.getByRole('button', { name: /Guardar producto/ }));
    expect(screen.getByText(/Revisá los campos marcados antes de guardar/)).toBeTruthy();
    expect(screen.getByText(/Escribí el peso o el volumen de la porción/)).toBeTruthy();
    expect(leerGuardado(m.CLAVE_MIS_PRODUCTOS)).toEqual([]);
    // Con porción de 30 g guarda y pasa a elegir la cantidad.
    await usuario.type(porcion, '30');
    await usuario.click(screen.getByRole('button', { name: /Guardar producto/ }));
    expect(screen.getByRole('heading', { name: 'Granola por Granola del súper' })).toBeTruthy();
    expect(screen.getByText(/Por porción de 30 g: 120 kcal, 6 g prot\./)).toBeTruthy();

    // La cantidad usada se elige aparte de la porción declarada. Cero y negativos no se aplican.
    await usuario.click(screen.getByRole('radio', { name: 'Elegir otra cantidad' }));
    const cantidad = screen.getByLabelText('Cantidad');
    await usuario.type(cantidad, '0');
    expect(screen.getByText('Escribí una cantidad mayor que 0.')).toBeTruthy();
    expect((screen.getByRole('button', { name: /Aplicar/ }) as HTMLButtonElement).disabled).toBe(true);
    await usuario.clear(cantidad);
    await usuario.type(cantidad, '-5');
    expect((screen.getByRole('button', { name: /Aplicar/ }) as HTMLButtonElement).disabled).toBe(true);
    await usuario.clear(cantidad);
    await usuario.type(cantidad, '40');
    expect((screen.getByLabelText('Unidad') as HTMLSelectElement).value).toBe('g');
    // Datos faltantes del producto: la tabla lo dice y no usa cero.
    const tabla = screen.getByRole('table');
    expect(within(tabla).getAllByText(/sin dato|sin total|parcial/).length).toBeGreaterThan(0);
    await usuario.click(screen.getByRole('button', { name: /Aplicar/ }));

    expect(screen.getAllByText('Granola del súper').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/40 g/).length).toBeGreaterThan(0);

    // Persistencia: el producto con su porción y la sustitución con la cantidad elegida.
    const productos = leerGuardado(m.CLAVE_MIS_PRODUCTOS) as Array<{ nombre: string; marca?: string; porcion?: { cantidad: number; unidad: string }; energia_kcal: number; proteinas_g: number; hidratos_g: number | null }>;
    expect(productos).toHaveLength(1);
    expect(productos[0]).toMatchObject({ nombre: 'Granola del súper', marca: 'Marca X', porcion: { cantidad: 30, unidad: 'g' }, energia_kcal: 120, proteinas_g: 6 });
    // Lo que se dejó vacío no se guardó como cero.
    expect(productos[0].hidratos_g).toBeNull();
    const sust = leerGuardado(m.CLAVE_PERSONALIZACIONES) as Array<{ codigo: string; original: string; cantidad?: number; unidad?: string }>;
    expect(sust).toEqual([expect.objectContaining({ codigo: 'D2', original: 'Granola', cantidad: 40, unidad: 'g' })]);

    // Recarga: un montaje nuevo lee lo guardado. En Cocinar, con el mismo estado, el reemplazo es el mismo.
    unmount();
    cleanup();
    render(<Arnes modo="cocinar" codigo="D2" />);
    expect(screen.getAllByText('Granola del súper').length).toBeGreaterThan(0);
    // La fila del producto indica a qué ingrediente reemplaza, igual que en Planificar.
    expect(screen.getAllByText(/Reemplaza a Granola/).length).toBeGreaterThan(0);
    expect(screen.queryByText('Granola', { selector: 'span' })).toBeNull();
    await usuario.click(screen.getByRole('button', { name: /Personalizar ingredientes/ }));
    await usuario.click(screen.getByRole('button', { name: 'Cambiar Frutilla' }));
    // Con un producto guardado, la hoja abre «Mis productos guardados» para reutilizarlo.
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Mis productos guardados (1)');
    expect(screen.getByRole('button', { name: 'Usar Granola del súper' })).toBeTruthy();
  });

  it('V2. Sin alternativas validadas no hay pestaña de sugeridas, pero siguen la carga de productos y la búsqueda manual', async () => {
    const m = await cargar();
    const Arnes = crearArnes(m);
    const usuario = userEvent.setup();
    render(<Arnes modo="planificar" codigo="M4" />);
    await usuario.click(screen.getByRole('button', { name: /Personalizar ingredientes/ }));
    await usuario.click(screen.getByRole('button', { name: 'Cambiar Yogur alto en proteínas' }));
    expect(screen.getAllByRole('tab').map((x) => x.textContent)).toEqual([
      'Cargar un producto del supermercado',
      'Mis productos guardados (0)',
      'Buscar otro alimento en el catálogo',
    ]);
    // El yogur proteico no sugiere quesos.
    expect(screen.queryByText('Queso cremoso')).toBeNull();
    expect(screen.queryByText('Mozzarella')).toBeNull();
    await usuario.click(screen.getByRole('tab', { name: 'Buscar otro alimento en el catálogo' }));
    await usuario.type(screen.getByLabelText('Buscar un alimento'), 'queso');
    expect(screen.getByRole('button', { name: /Queso cremoso/ })).toBeTruthy();
    // La búsqueda manual conserva la cantidad aprobada como punto de partida editable.
    await usuario.click(screen.getByRole('button', { name: /Queso cremoso/ }));
    expect(screen.getByText(/Mantener la cantidad aprobada: /)).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Elegir otra cantidad' })).toBeTruthy();
  });

  it('V3. La granola Sin TACC no ofrece arroz, fideos, papa, choclo, legumbres ni quesos como sugeridas', async () => {
    const m = await cargar();
    const prep = m.obtenerCatalogoActivo().find((p) => p.codigo === 'D2')!;
    const control = {
      contexto: { sustituciones: [], productos: [] },
      onGuardarSustitucion: vi.fn(),
      onQuitarSustitucion: vi.fn(),
      onRestablecer: vi.fn(),
      onGuardarProducto: vi.fn(),
      onEliminarProducto: vi.fn(),
    };
    render(
      <m.PersonalizarIngredientes
        preparacion={prep}
        enfoques={['Sin TACC']}
        control={control}
        onCerrar={() => {}}
        vistaInicial={{ tipo: 'elegir', original: 'Granola sin TACC', pestana: 'sugeridas' }}
      />
    );
    const panel = screen.getByRole('tabpanel');
    expect(within(panel).getAllByRole('button').map((b) => b.querySelector('span')?.textContent)).toEqual(['Quinoa pop']);
    for (const prohibido of ['Arroz', 'Fideos de arroz', 'Papa', 'Choclo', 'Lentejas', 'Garbanzos', 'Porotos colorados', 'Mozzarella', 'Queso cremoso']) {
      expect(screen.queryByText(prohibido)).toBeNull();
    }
    expect(screen.queryByText('Mismo grupo de alimentos')).toBeNull();
  });
});

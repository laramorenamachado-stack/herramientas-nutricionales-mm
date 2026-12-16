import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fs from 'node:fs';
import path from 'node:path';

import { PreviewToolsSection } from '../components/PreviewToolsSection';
import ListaComprasV7 from '../features/lista-compras-v7/ListaComprasV7';
import { esProductoPersonalRegistrado } from '../features/lista-compras-v7/data/datosNutricion';
import { CODIGOS_FOTOS_V7 } from '../features/lista-compras-v7/data/fotosV7';
import { obtenerCatalogoActivo } from '../features/lista-compras-v7/data/catalogoRevision';
import { PanelDetallePreparacion } from '../features/lista-compras-v7/components/PanelDetallePreparacion';
import { ContextoV7, claveV7, prefijoAlmacenamientoV7 } from '../features/lista-compras-v7/contextoIntegracion';

/*
 * Integración de Lista de compras digital V7 en la sección «Probá dos herramientas antes de sumarte».
 * Las pruebas corren en jsdom. No reemplazan la revisión visual en un navegador.
 */
const RAIZ_REPO = path.resolve(import.meta.dirname, '../..');
const leerFuente = (ruta: string) => fs.readFileSync(path.join(RAIZ_REPO, ruta), 'utf8');
const noop = () => {};

function claves(prefijo: string): string[] {
  const resultado: string[] = [];
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const clave = window.localStorage.key(i);
    if (clave && clave.startsWith(prefijo)) resultado.push(clave);
  }
  return resultado.sort();
}

// Botones de la navegación del módulo. Evita confundirlos con los de las tarjetas de inicio.
function navegacion() {
  return within(screen.getByRole('navigation', { name: 'Navegación de la lista de compras' }));
}

function leerEnvoltorio(clave: string): unknown {
  const bruto = window.localStorage.getItem(clave);
  return bruto === null ? undefined : (JSON.parse(bruto) as { data: unknown }).data;
}

async function montarSeccion(props: { userScopeId?: string; embeddedMode?: boolean } = {}) {
  const vista = render(<PreviewToolsSection {...props} />);
  await screen.findByRole('heading', { name: '¿Qué querés hacer hoy?' });
  return vista;
}

const PRODUCTO = {
  id: 'p1',
  nombre: 'Granola de prueba integracion',
  categoria: 'Cereales, papa y legumbres',
  base: 'porcion',
  porcion: { cantidad: 30, unidad: 'g' },
  energia_kcal: 120,
  proteinas_g: 3,
  hidratos_g: 20,
  grasas_g: 3,
  origenAnimal: 'ninguno',
  gluten: { estado: 'sin_gluten_declarado', selloOficial: false, listadoOficial: false },
  creadoEn: '2026-12-15T00:00:00.000Z',
  actualizadoEn: '2026-12-15T00:00:00.000Z',
};

describe('Integración de Lista de compras V7 en Herramientas Nutricionales', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });
  afterEach(() => cleanup());

  it('I1. Acceso público sin sesión: la sección muestra V7 completa, sin pedir ingreso, y conserva el título y la leyenda', async () => {
    await montarSeccion();
    expect(screen.getByRole('heading', { name: 'Probá dos herramientas antes de sumarte' })).toBeInTheDocument();
    expect(screen.getByText(/Estas vistas previas funcionan dentro de la página y guardan lo que hacés en tu propio dispositivo/)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Lista de compras' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Registro de síntomas' })).toBeInTheDocument();
    expect(screen.getByTestId('lista-compras-v7')).toBeInTheDocument();
    const panel = screen.getByRole('tabpanel');
    expect(within(panel).queryByText(/Iniciar sesión|Ingresar con Google|Registrate|Creá tu cuenta/i)).not.toBeInTheDocument();
    // Sin encabezado propio de V7 que duplique el de la página
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByText('Lic. Morena Machado · Herramientas Nutricionales')).not.toBeInTheDocument();
    // La barra inferior fija de la aplicación independiente no existe
    expect(screen.queryByRole('navigation', { name: 'Navegación principal' })).not.toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Navegación de la lista de compras' })).toBeInTheDocument();
  });

  it('I2. Planificar mis comidas, Cocinar con lo que tengo y Mi lista funcionan dentro de la página', async () => {
    const user = userEvent.setup();
    const { container } = await montarSeccion();

    await user.click(screen.getByRole('button', { name: /Planificar mis comidas/ }));
    expect(container.querySelector('#planificar-titulo')).not.toBeNull();

    await user.click(navegacion().getByRole('button', { name: 'Inicio' }));
    await user.click(screen.getByRole('button', { name: /Cocinar con lo que tengo/ }));
    expect(container.querySelector('#cocinar-titulo')).not.toBeNull();

    await user.click(navegacion().getByRole('button', { name: /^Mi lista/ }));
    expect(screen.getByRole('heading', { name: 'Mi lista' })).toBeInTheDocument();
    expect(navegacion().getByRole('button', { name: /^Mi lista/ })).toHaveAttribute('aria-current', 'page');

    await user.click(navegacion().getByRole('button', { name: 'Inicio' }));
    expect(screen.getByRole('heading', { name: '¿Qué querés hacer hoy?' })).toBeInTheDocument();
  });

  it('I3. Navegación interna: Volver a las herramientas lleva el foco a la pestaña y no cambia de página', async () => {
    const user = userEvent.setup();
    await montarSeccion();
    const urlAntes = window.location.href;
    await user.click(screen.getByRole('button', { name: /Volver a las herramientas/ }));
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Lista de compras' }));
    expect(window.location.href).toBe(urlAntes);
    // La sección sigue mostrando V7 y las dos herramientas
    expect(screen.getByTestId('lista-compras-v7')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Registro de síntomas' })).toBeInTheDocument();
  });

  it('I4. Las 71 preparaciones y todas las fotos aprobadas llegan al módulo: las fotos están en public y el detalle las referencia', () => {
    expect(obtenerCatalogoActivo()).toHaveLength(71);
    const dirFotos = path.join(RAIZ_REPO, 'public/assets/fotos');
    for (const codigo of CODIGOS_FOTOS_V7) {
      expect(fs.existsSync(path.join(dirFotos, `${codigo}.webp`)), codigo).toBe(true);
    }
    const prep = obtenerCatalogoActivo().find((p) => p.codigo === 'D3')!;
    render(
      <ContextoV7.Provider value={{ integrado: true, desplazarAlInicio: noop }}>
        <PanelDetallePreparacion preparacion={prep} enfoques={[]} modo="planificar" seleccionada={false} onToggleSeleccion={noop} onClose={noop} />
      </ContextoV7.Provider>
    );
    const dialogo = screen.getByRole('dialog');
    const imagen = dialogo.querySelector('img');
    expect(imagen).not.toBeNull();
    expect(imagen!.getAttribute('src')).toMatch(/^\/assets\/fotos\/D3\.webp\?v=\d+$/);
  });

  it('I5. Los modales se montan en body, fuera de la sección animada con transform, y siguen centrados y fijos a la pantalla', async () => {
    const user = userEvent.setup();
    const { container } = await montarSeccion();
    const seccion = container.querySelector('#vista-previa') as HTMLElement;
    expect(seccion.className).toContain('section-reveal');

    await user.click(screen.getByRole('button', { name: 'Restablecer todos los datos de la aplicación' }));
    const dialogo = screen.getByRole('dialog');
    const superposicion = dialogo.closest('.fixed') as HTMLElement;
    expect(superposicion).toHaveClass('fixed', 'inset-0', 'items-center', 'justify-center');
    // Fuera de #vista-previa y de cualquier ancestro con transform
    expect(seccion.contains(dialogo)).toBe(false);
    const capa = screen.getByTestId('mm-v7-capa-modal');
    expect(capa.parentElement).toBe(document.body);
    expect(capa).toHaveClass('mm-v7-raiz');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('I6. El detalle de una preparación, integrado, también se monta fuera del contenedor con transform', () => {
    const prep = obtenerCatalogoActivo().find((p) => p.codigo === 'D3')!;
    const { container } = render(
      <div style={{ transform: 'translateY(0)' }} data-testid="con-transform">
        <ContextoV7.Provider value={{ integrado: true, desplazarAlInicio: noop }}>
          <PanelDetallePreparacion preparacion={prep} enfoques={[]} modo="cocinar" seleccionada={false} onToggleSeleccion={noop} onClose={noop} />
        </ContextoV7.Provider>
      </div>
    );
    const dialogo = screen.getByRole('dialog');
    expect(container.contains(dialogo)).toBe(false);
    const superposicion = dialogo.closest('.fixed') as HTMLElement;
    expect(superposicion).toHaveClass('fixed', 'inset-0', 'items-center', 'justify-center');
    expect(screen.getByTestId('mm-v7-capa-modal').parentElement).toBe(document.body);
  });

  it('I7. Persistencia local por persona: las claves llevan el espacio mm-v7-<usuario>- y nunca las claves sueltas de la aplicación independiente', async () => {
    const user = userEvent.setup();
    const primera = await montarSeccion({ userScopeId: 'uid-A' });
    expect(claves('mm-v7-uid-A-').length).toBeGreaterThan(5);
    expect(claves('mm-vista')).toEqual([]);
    expect(claves('mm-mi-lista')).toEqual([]);
    expect(claves('mm-planificar')).toEqual([]);
    expect(claves('mm-cocinar')).toEqual([]);
    expect(claves('mm-mis-productos')).toEqual([]);
    expect(claves('mm-personalizaciones')).toEqual([]);
    expect(claves('mm-v7-anon-')).toEqual([]);

    await user.click(screen.getByRole('button', { name: /Planificar mis comidas/ }));
    expect(leerEnvoltorio('mm-v7-uid-A-vista')).toBe('planificar');
    primera.unmount();

    // Otra persona en el mismo dispositivo no ve ese estado. La primera lo recupera.
    const otra = render(<PreviewToolsSection userScopeId="uid-B" />);
    await screen.findByRole('heading', { name: '¿Qué querés hacer hoy?' });
    expect(leerEnvoltorio('mm-v7-uid-B-vista')).toBe('inicio');
    otra.unmount();

    render(<PreviewToolsSection userScopeId="uid-A" />);
    await waitFor(() => expect(document.querySelector('#planificar-titulo')).not.toBeNull());
  });

  it('I8. Visitante anónimo y persona con sesión no comparten datos, y el cambio de sesión recarga el módulo', async () => {
    const user = userEvent.setup();
    const vista = render(<PreviewToolsSection />);
    await screen.findByRole('heading', { name: '¿Qué querés hacer hoy?' });
    await user.click(screen.getByRole('button', { name: /Cocinar con lo que tengo/ }));
    expect(leerEnvoltorio('mm-v7-anon-vista')).toBe('cocinar');

    vista.rerender(<PreviewToolsSection userScopeId="uid-C" />);
    await screen.findByRole('heading', { name: '¿Qué querés hacer hoy?' });
    expect(leerEnvoltorio('mm-v7-uid-C-vista')).toBe('inicio');
    expect(leerEnvoltorio('mm-v7-anon-vista')).toBe('cocinar');
  });

  it('I9. Mis productos y personalizaciones se leen solo del espacio de la persona y el registro de productos se vacía al salir', () => {
    const clave = claveV7('uid-D', 'mm-mis-productos');
    expect(clave).toBe('mm-v7-uid-D-mis-productos');
    expect(claveV7('uid-D', 'mm-personalizaciones')).toBe('mm-v7-uid-D-personalizaciones');
    expect(claveV7(undefined, 'mm-mis-productos')).toBe('mm-mis-productos');
    expect(prefijoAlmacenamientoV7('uid con/símbolos')).toBe('mm-v7-uid_con_s_mbolos-');

    window.localStorage.setItem(clave, JSON.stringify({ version: 1, data: [PRODUCTO] }));
    const propia = render(<ListaComprasV7 modo="integrado" ambito="uid-D" />);
    expect(esProductoPersonalRegistrado(PRODUCTO.nombre)).toBe(true);
    propia.unmount();
    expect(esProductoPersonalRegistrado(PRODUCTO.nombre)).toBe(false);

    const ajena = render(<ListaComprasV7 modo="integrado" ambito="uid-E" />);
    expect(esProductoPersonalRegistrado(PRODUCTO.nombre)).toBe(false);
    ajena.unmount();
  });

  it('I10. Con StrictMode el registro de productos propios sigue activo durante la sesión', () => {
    const clave = claveV7('uid-F', 'mm-mis-productos');
    window.localStorage.setItem(clave, JSON.stringify({ version: 1, data: [PRODUCTO] }));
    render(
      <StrictMode>
        <ListaComprasV7 modo="integrado" ambito="uid-F" />
      </StrictMode>
    );
    expect(esProductoPersonalRegistrado(PRODUCTO.nombre)).toBe(true);
  });

  it('I11. Restablecer en modo integrado borra solo los datos de V7 de esa persona y deja los de otra persona y los del registro de síntomas', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem('mm-v7-uid-H-vista', JSON.stringify({ version: 1, data: 'lista' }));
    window.localStorage.setItem('mm-v7-uid-H-mi-lista.respaldo', 'corrupto');
    window.localStorage.setItem('mm-v7-uid-G-mi-lista.respaldo', 'corrupto');
    window.localStorage.setItem('mm-uid-G-registro-sintomas', JSON.stringify([{ id: 'x', note: 'nota previa' }]));
    window.localStorage.setItem('mm-uid-G-lista-compras', '{"step":2}');

    await montarSeccion({ userScopeId: 'uid-G' });
    await user.click(screen.getByRole('button', { name: 'Restablecer todos los datos de la aplicación' }));
    await user.click(screen.getByRole('button', { name: 'Sí, restablecer todo' }));

    expect(window.localStorage.getItem('mm-v7-uid-G-mi-lista.respaldo')).toBeNull();
    expect(window.localStorage.getItem('mm-v7-uid-H-mi-lista.respaldo')).toBe('corrupto');
    expect(window.localStorage.getItem('mm-v7-uid-H-vista')).not.toBeNull();
    // No se tocan el registro de síntomas ni la lista anterior (sin migraciones destructivas)
    expect(window.localStorage.getItem('mm-uid-G-registro-sintomas')).not.toBeNull();
    expect(window.localStorage.getItem('mm-uid-G-lista-compras')).toBe('{"step":2}');
  });

  it('I12. El registro de síntomas V2 reemplaza al formulario anterior: pestaña, registro de un síntoma y guardado local en su propia clave', async () => {
    // Adaptada: el formulario anterior (campo «Nota», botón «Agregar registro», clave mm-<uid>-registro-sintomas) ya no existe.
    // La expectativa se mantiene: la pestaña funciona, se puede guardar un registro, queda en el dispositivo y volver a la lista no pierde nada.
    const user = userEvent.setup();
    await montarSeccion({ userScopeId: 'uid-S' });
    await user.click(screen.getByRole('tab', { name: 'Registro de síntomas' }));
    expect(await screen.findByTestId('registro-sintomas-v2')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Registro de síntomas' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Registrar síntoma/ }));
    await user.click(screen.getByRole('button', { name: 'Gases' }));
    await user.click(screen.getByTestId('intensidad-2'));
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    const guardado = leerEnvoltorio('mm-rs2-uid-S-registros') as { registros: Array<{ tipo: string }> };
    expect(guardado.registros).toHaveLength(1);
    expect(guardado.registros[0].tipo).toBe('sintoma');
    await user.click(screen.getByRole('tab', { name: 'Lista de compras' }));
    expect(await screen.findByTestId('lista-compras-v7')).toBeInTheDocument();
    expect((leerEnvoltorio('mm-rs2-uid-S-registros') as { registros: unknown[] }).registros).toHaveLength(1);
  });

  it('I13. Paneles privados: con embeddedMode no aparecen la lista de espera ni los enlaces públicos, y los datos son del uid del panel', async () => {
    await montarSeccion({ userScopeId: 'uid-socio', embeddedMode: true });
    expect(screen.queryByText('Sumarme a la lista de espera')).not.toBeInTheDocument();
    expect(screen.queryByText(/Mirá los cuatro pasos para acceder a tu pack/)).not.toBeInTheDocument();
    expect(claves('mm-v7-uid-socio-').length).toBeGreaterThan(5);
    expect(claves('mm-v7-anon-')).toEqual([]);
  });

  it('I14. La lista de compras de V7 no envía datos fuera del dispositivo: no usa fetch ni servicios externos', async () => {
    const fetchEspia = vi.fn();
    vi.stubGlobal('fetch', fetchEspia);
    const user = userEvent.setup();
    await montarSeccion({ userScopeId: 'uid-P' });
    await user.click(screen.getByRole('button', { name: /Planificar mis comidas/ }));
    await user.click(navegacion().getByRole('button', { name: 'Inicio' }));
    await user.click(navegacion().getByRole('button', { name: /^Mi lista/ }));
    expect(fetchEspia).not.toHaveBeenCalled();
    vi.unstubAllGlobals();

    const raiz = path.join(RAIZ_REPO, 'src/features/lista-compras-v7');
    const archivos: string[] = [];
    const recorrer = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const ruta = path.join(dir, e.name);
        if (e.isDirectory()) {
          if (e.name !== 'test') recorrer(ruta);
        } else if (/\.(ts|tsx)$/.test(e.name)) archivos.push(ruta);
      }
    };
    recorrer(raiz);
    expect(archivos.length).toBeGreaterThan(40);
    for (const archivo of archivos) {
      const texto = fs.readFileSync(archivo, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      expect(texto, archivo).not.toMatch(/firebase|firestore|@google\/genai|\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|sessionStorage|indexedDB/i);
      expect(texto, archivo).not.toMatch(/from ['"](\.\.\/)+(firebase|config|App)['"]/);
    }
    const seccion = fs.readFileSync(path.join(RAIZ_REPO, 'src/components/PreviewToolsSection.tsx'), 'utf8');
    expect(seccion).not.toMatch(/firebase|\bfetch\s*\(/i);
  });

  it('I15. Aislamiento de estilos: el CSS de V7 cuelga de .mm-v7-raiz, sin reglas globales ni nombres que choquen con la plataforma', () => {
    const css = leerFuente('src/features/lista-compras-v7/estilos.css').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).not.toMatch(/@import|@tailwind|@theme|@layer/);
    // Cada regla (fuera de @keyframes y @media) empieza con .mm-v7-raiz
    const sinKeyframes = css.replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})+[^{}]*\}/g, '');
    const selectores = [...sinKeyframes.matchAll(/(^|\})\s*([^{}@]+)\{/g)].map((m) => m[2].trim());
    expect(selectores.length).toBeGreaterThan(3);
    for (const grupo of selectores) {
      for (const selector of grupo.split(',').map((s) => s.trim()).filter(Boolean)) {
        expect(selector, selector).toMatch(/^\.mm-v7-raiz\b/);
      }
    }
    for (const nombre of [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1])) {
      expect(nombre).toMatch(/^mm-v7-/);
    }
    // La plataforma no define las clases de V7 y V7 no importa el CSS global de la plataforma
    const global = leerFuente('src/index.css');
    expect(global).not.toContain('mm-v7');
    expect(global).not.toContain('.mm-enter');
    expect(leerFuente('src/features/lista-compras-v7/ListaComprasV7.tsx')).toContain("import './estilos.css'");
    expect(leerFuente('src/features/lista-compras-v7/ListaComprasV7.tsx')).not.toMatch(/index\.css/);
  });

  it('I16. La raíz del módulo lleva la clase de aislamiento y no crea contenedor de transformación', async () => {
    await montarSeccion();
    const raiz = screen.getByTestId('lista-compras-v7');
    expect(raiz).toHaveClass('mm-v7-raiz');
    expect(raiz.style.transform).toBe('');
    expect(raiz.className).not.toMatch(/\b(transform|translate|animate|mm-enter)\b/);
  });

  it('I17. Paneles y plataforma sin regresiones: SocioPanel, ConsultantePanel y App siguen usando la sección con las mismas propiedades', () => {
    expect(leerFuente('src/components/SocioPanel.tsx')).toContain('<PreviewToolsSection userScopeId={userUid} embeddedMode />');
    expect(leerFuente('src/components/ConsultantePanel.tsx')).toContain('<PreviewToolsSection userScopeId={userUid} embeddedMode />');
    expect(leerFuente('src/App.tsx')).toContain('<PreviewToolsSection userScopeId={authUser?.uid} />');
    expect(leerFuente('src/components/SocioPanel.tsx')).toContain('hasInteractiveToolsAccess');
    expect(leerFuente('src/components/ConsultantePanel.tsx')).toContain('hasInteractiveToolsAccess');
    // main.tsx sigue montando la App de la plataforma
    expect(leerFuente('src/main.tsx')).toContain("import App from './App.tsx'");
    // La sección carga V7 de forma diferida y no usa iframe ni redirección
    const seccion = leerFuente('src/components/PreviewToolsSection.tsx');
    expect(seccion).toContain("import('../features/lista-compras-v7/ListaComprasV7')");
    expect(seccion).not.toMatch(/<iframe|window\.location\s*=|location\.href\s*=|location\.assign|location\.replace/);
  });

  it('I18. La sección ya no contiene la lista de compras anterior ni deja datos huérfanos sin tocar', () => {
    const seccion = leerFuente('src/components/PreviewToolsSection.tsx');
    expect(seccion).not.toContain('loadShoppingState');
    expect(seccion).not.toContain('adaptDishForApproaches');
    expect(seccion).not.toContain('DishDistributionPanel');
    expect(seccion).not.toContain('lista-compras`');
    // No se activa ALIMENTOS_REVISADOS
    expect(leerFuente('src/config.ts')).not.toMatch(/ALIMENTOS_REVISADOS\s*:\s*true/);
  });
});

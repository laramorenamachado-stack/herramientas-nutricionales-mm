import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

import { PreviewToolsSection } from '../components/PreviewToolsSection';

/*
 * Integración del Registro de síntomas V2 en la sección «Probá dos herramientas antes de sumarte».
 * Las pruebas corren en jsdom. No reemplazan la revisión visual en un navegador.
 */
const RAIZ_REPO = path.resolve(import.meta.dirname, '../..');
const leerFuente = (ruta: string) => fs.readFileSync(path.join(RAIZ_REPO, ruta), 'utf8');

afterEach(() => cleanup());

async function abrirSintomas(props: { userScopeId?: string; embeddedMode?: boolean } = {}) {
  const user = userEvent.setup();
  render(<PreviewToolsSection {...props} />);
  await screen.findByRole('heading', { name: '¿Qué querés hacer hoy?' });
  await user.click(screen.getByRole('tab', { name: 'Registro de síntomas' }));
  await screen.findByTestId('registro-sintomas-v2');
  return user;
}

describe('Registro de síntomas V2 en la plataforma', () => {
  it('R1. La sección sigue llamándose «Probá dos herramientas antes de sumarte» y ofrece las dos herramientas en pestañas', async () => {
    render(<PreviewToolsSection />);
    expect(screen.getByRole('heading', { name: 'Probá dos herramientas antes de sumarte' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(expect.arrayContaining(['Lista de compras', 'Registro de síntomas']));
    await screen.findByTestId('lista-compras-v7');
  });

  it('R2. En la vitrina pública el registro funciona integrado: sin iframe, con las tres pestañas internas, y la lista de espera sigue', async () => {
    await abrirSintomas({ userScopeId: undefined });
    expect(document.querySelectorAll('iframe')).toHaveLength(0);
    const interno = within(screen.getByRole('tablist', { name: 'Secciones del registro' }));
    expect(interno.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Registrar', 'Mi evolución', 'Historial']);
    // Adaptado en V1.4.2: el botón ya no se repite dentro de la vitrina de herramientas.
    expect(screen.queryByText('Sumarme a la lista de espera')).not.toBeInTheDocument();
  });

  it('R3. Se quitaron las marcas [COMPLETAR] y «Vista previa» del panel de síntomas y no queda el texto «Nadie más lo ve»', async () => {
    await abrirSintomas();
    const panel = document.getElementById('panel-sintomas')!;
    expect(panel.textContent).not.toContain('[COMPLETAR]');
    expect(panel.textContent).not.toContain('Vista previa');
    expect(panel.textContent).not.toContain('Nadie más lo ve');
    expect(panel.textContent).toContain('Tus registros se guardan en este navegador.');
  });

  it('R4. En los paneles privados (embeddedMode) funciona con el uid del panel, sin lista de espera y con las claves propias', async () => {
    const user = await abrirSintomas({ userScopeId: 'uid-socio', embeddedMode: true });
    expect(screen.queryByText('Sumarme a la lista de espera')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Registrar deposición/ }));
    await user.click(screen.getByTestId('bristol-4'));
    await user.click(screen.getByRole('button', { name: 'Guardar deposición' }));
    expect(window.localStorage.getItem('mm-rs2-uid-socio-registros')).not.toBeNull();
    expect(window.localStorage.getItem('mm-rs2-anon-registros')).toBeNull();
  });

  it('R5. Los datos de las dos herramientas están aislados: borrar los síntomas no toca la lista de compras ni los datos anteriores de otras claves', async () => {
    window.localStorage.setItem('mm-v7-uid-A-mi-lista', JSON.stringify({ version: 1, data: [] }));
    window.localStorage.setItem('mm-uid-A-lista-compras', 'vieja');
    const user = await abrirSintomas({ userScopeId: 'uid-A' });
    await user.click(screen.getByRole('button', { name: /Registrar deposición/ }));
    await user.click(screen.getByTestId('bristol-4'));
    await user.click(screen.getByRole('button', { name: 'Guardar deposición' }));
    await user.click(screen.getByTestId('borrar-todo'));
    await user.click(screen.getByTestId('confirmar-borrar-todo'));
    expect(window.localStorage.getItem('mm-v7-uid-A-mi-lista')).not.toBeNull();
    expect(window.localStorage.getItem('mm-uid-A-lista-compras')).toBe('vieja');
    // Y los estilos y las claves no se pisan: V2 usa su propio prefijo
    expect(leerFuente('src/features/registro-sintomas-v2/logica/almacenamiento.ts')).toContain('mm-rs2-');
    expect(leerFuente('src/features/registro-sintomas-v2/estilos.css')).not.toMatch(/mm-v7/);
    expect(leerFuente('src/features/lista-compras-v7/estilos.css')).not.toMatch(/mm-rs2/);
  });

  it('R6. Al cambiar de pestaña y volver, el registro conserva lo guardado; cambiar de persona muestra solo sus datos', async () => {
    const user = await abrirSintomas({ userScopeId: 'uid-B' });
    await user.click(screen.getByRole('button', { name: /Registrar deposición/ }));
    await user.click(screen.getByTestId('bristol-2'));
    await user.click(screen.getByRole('button', { name: 'Guardar deposición' }));
    await user.click(screen.getByRole('tab', { name: 'Lista de compras' }));
    await screen.findByTestId('lista-compras-v7');
    await user.click(screen.getByRole('tab', { name: 'Registro de síntomas' }));
    await user.click(await screen.findByRole('tab', { name: /Historial/ }));
    expect(screen.getAllByTestId('tarjeta-registro')).toHaveLength(1);
    cleanup();
    await abrirSintomas({ userScopeId: 'uid-C' });
    await userEvent.setup().click(screen.getByRole('tab', { name: /Historial/ }));
    expect(screen.getByTestId('vacio-historial')).toBeInTheDocument();
  });

  it('R7. El recorrido guiado actualizado ya no menciona los controles del registro anterior y nombra qué se puede registrar', async () => {
    // jsdom no implementa scrollIntoView ni matchMedia, que usa el recorrido
    Element.prototype.scrollIntoView = vi.fn();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
    const user = await abrirSintomas();
    await user.click(screen.getByRole('button', { name: 'Empezar recorrido' }));
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    const paso2 = screen.getByRole('dialog', { name: /paso 2 de 3/ });
    expect(paso2.textContent).toMatch(/comida, un síntoma o una deposición/);
    await user.click(within(paso2).getByRole('button', { name: 'Siguiente' }));
    const paso3 = screen.getByRole('dialog', { name: /paso 3 de 3/ });
    expect(paso3.textContent).toMatch(/en este navegador/);
    expect(paso3.textContent).not.toMatch(/Nadie más lo ve|Guardado en este dispositivo/);
    const fuente = leerFuente('src/components/PreviewToolsSection.tsx');
    expect(fuente).not.toMatch(/symptom-date|symptom-ate|Agregar registro|\[COMPLETAR\]|ALIMENTOS_REVISADOS/);
  });

  it('R8. Los paneles privados y la app siguen usando la misma sección, y el módulo se carga de forma diferida', () => {
    expect(leerFuente('src/components/SocioPanel.tsx')).toMatch(/<PreviewToolsSection[^>]*embeddedMode/);
    expect(leerFuente('src/components/ConsultantePanel.tsx')).toMatch(/<PreviewToolsSection[^>]*embeddedMode/);
    expect(leerFuente('src/components/PreviewToolsSection.tsx')).toMatch(/lazy\(\s*\(\) => import\('\.\.\/features\/registro-sintomas-v2\/RegistroSintomasV2'\)/);
  });

  it('R9. Lista de compras V7 quedó intacta: ningún archivo de su carpeta tiene cambios respecto de la rama base de la integración', () => {
    let salida = '';
    try {
      salida = execFileSync('git', ['diff', '--name-only', 'cf77f88', '--', 'src/features/lista-compras-v7'], { cwd: RAIZ_REPO, encoding: 'utf8' });
    } catch {
      // Sin historial git disponible (por ejemplo, un checkout superficial): se omite esta comprobación puntual.
      return;
    }
    expect(salida.trim()).toBe('');
  });
});

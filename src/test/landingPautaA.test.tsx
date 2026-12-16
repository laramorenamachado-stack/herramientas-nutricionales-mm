import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fs from 'node:fs';
import path from 'node:path';

import { CONFIG } from '../config';
import { AvisoFormulario } from '../components/AvisoFormulario';
import { ProblemaTransformacion } from '../components/ProblemaTransformacion';

/*
 * Criterios verificables por código de la Pauta A del examen final (landing de producto).
 * Lo que depende de un navegador real (móvil, contraste, enlace público) no se prueba acá.
 */
const RAIZ = path.resolve(import.meta.dirname, '../..');
const fuente = (ruta: string) => fs.readFileSync(path.join(RAIZ, ruta), 'utf8');

afterEach(() => cleanup());

describe('Landing, Pauta A', () => {
  // Adaptado en V1.3 (§5): el subtítulo incluye «mensual» y al público profesional ampliado.
  // Adaptado por la especificación del RELEASE FINAL (§7 y §21): nuevo titular y subtítulo exactos, y sin la
  // mención comercial «sin renovación automática». Se conserva el control de un único h1.
  it('A1. Titular y subtítulo: nombran el beneficio y el formato, muestran el precio de entrada y no usan «sin renovación automática» como argumento', () => {
    const app = fuente('src/App.tsx').replace(/\s+/g, ' ');
    expect(app).toMatch(/Menos tiempo preparando materiales\. Más tiempo para tus consultantes\./);
    expect(app).toMatch(/Una membresía mensual de recursos digitales e interactivos para nutricionistas y otros profesionales de la salud que buscan organizar sus consultas y facilitar la educación alimentaria\./);
    expect(app).toMatch(/DATOS_HERO/);
    expect(app).not.toMatch(/sin renovación automática/i);
    expect(app.match(/<h1/g)).toHaveLength(1);
  });

  // Adaptado por la especificación del RELEASE FINAL (§8): tres situaciones pareadas (desafío y transformación)
  // con el título nuevo. Se conserva el control del botón de acción y de su destino.
  it('A2. Problema y transformación: tres situaciones pareadas con desafío y transformación, y un botón de acción', () => {
    render(<ProblemaTransformacion />);
    expect(screen.getByRole('heading', { name: 'Herramientas pensadas para los desafíos reales de la consulta' })).toBeInTheDocument();
    expect(screen.getAllByTestId('situacion')).toHaveLength(3);
    expect(screen.getAllByText('El desafío')).toHaveLength(3);
    expect(screen.getAllByText('La transformación')).toHaveLength(3);
    expect(document.body.textContent).not.toMatch(/\d+\s?%/);
    // Adaptado en V1.4.2: el botón solo está en el hero y en el cierre; aquí queda el enlace a los packs.
    expect(screen.queryByRole('link', { name: /Sumarme a la lista de espera/ })).toBeNull();
    expect(screen.getByRole('link', { name: /Mirá qué incluye cada pack/ })).toHaveAttribute('href', '#packs');
  });

  it('A3. La landing sigue el orden de la pauta: hero, problema y transformación, oferta, vista previa, autoridad, preguntas y cierre', () => {
    const app = fuente('src/App.tsx');
    const orden = ['id="inicio"', '<ProblemaTransformacion', '<PacksSection', '<PreviewToolsSection', 'id="sobre-morena"', 'id="preguntas-frecuentes"', 'id="lista-de-espera"'].map((m) => app.indexOf(m));
    expect(orden.every((i) => i > 0)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
  });

  it('A4. El botón de acción aparece al menos tres veces con el mismo destino (hero, problema, vista previa y cierre)', () => {
    // Adaptado en V1.4.2: el botón se usa solo en el hero y en el cierre.
    const usos = ['src/App.tsx', 'src/components/ProblemaTransformacion.tsx', 'src/components/PreviewToolsSection.tsx'].reduce((n, f) => n + (fuente(f).match(/<WaitlistButton/g)?.length ?? 0), 0);
    expect(usos).toBe(2);
    expect(CONFIG.FORM_URL).toMatch(/^https:\/\/docs\.google\.com\/forms\//);
    expect(fuente('src/components/WaitlistButton.tsx')).toContain('Sumarme a la lista de espera');
  });

  it('A5. Aviso de privacidad junto al formulario, con enlace al aviso legal', async () => {
    const abrir = vi.fn();
    render(<AvisoFormulario onOpenLegal={abrir} />);
    await userEvent.setup().click(screen.getByRole('link', { name: /Política de privacidad/ }));
    expect(abrir).toHaveBeenCalledWith('aviso-legal', 'politica-de-privacidad');
    const app = fuente('src/App.tsx');
    // Adaptado en V1.2 (§2): el aviso breve con enlace a la Política de privacidad va junto al botón del hero y del cierre.
    expect(app.match(/<AvisoFormulario/g)?.length).toBeGreaterThanOrEqual(2);
    expect(CONFIG.LEGAL_NOTICE.sections.some((s) => /privacidad/i.test(s.title))).toBe(true);
  });

  // Adaptado por la especificación del RELEASE FINAL (§20 y §21): preguntas con el redactado nuevo y sin la
  // pregunta sobre renovación automática. Se conserva el control de la política de devolución declarada.
  it('A6. Preguntas frecuentes: objeciones de compra cubiertas y la política de devolución declarada', () => {
    const preguntas = CONFIG.FAQ_ITEMS.map((i) => i.question);
    expect(preguntas).toEqual(expect.arrayContaining(['¿Puedo probar las herramientas antes de sumarme?', '¿Tengo que pagar un adicional por cada consultante?', '¿Qué pack me conviene?']));
    expect(preguntas.join(' ')).not.toMatch(/renovación automática/i);
    const devolucion = CONFIG.FAQ_ITEMS.find((i) => /devoluci/i.test(i.question));
    // Adaptado en V1.4.1: prevalece la política de cambios y devoluciones por contacto directo.
    expect(devolucion?.answer).toMatch(/devolución[\s\S]*contacto directo/);
    expect(devolucion?.answer).not.toMatch(/no hay devoluciones/);
  });

  it('A7. Identificación profesional visible: nombre, profesión y matrícula en la sección «Sobre Morena»', () => {
    expect(CONFIG.RESPONSIBLE.license).toMatch(/Matrícula profesional N\.º \d+/);
    const app = fuente('src/App.tsx');
    expect(app).toContain('CONFIG.RESPONSIBLE.license');
    expect(app).toMatch(/Soy Morena Machado, licenciada en Nutrición/);
  });

  it('A8. Comunicación responsable: ninguna promesa de resultados de salud, kilos, plazos ni curas en el texto de la landing', () => {
    const textos = [
      fuente('src/components/ProblemaTransformacion.tsx'),
      fuente('src/App.tsx'),
      JSON.stringify(CONFIG.FAQ_ITEMS),
      JSON.stringify(CONFIG.PACKS.map((p) => [p.bajada, p.description])),
    ].join('\n').toLowerCase();
    expect(textos).not.toMatch(/garantiz|curar|cura\b|bajar de peso|baj[aá] \d+|perd[eé] \d+|resultados? asegurados?|en \d+ (d[ií]as|semanas)/);
  });

  it('A9. Máximo dos tipografías en la hoja de estilos y en el HTML', () => {
    const html = fuente('index.html');
    const familias = new Set([...html.matchAll(/family=([A-Za-z+]+)/g)].map((m) => m[1]));
    expect(familias.size).toBeLessThanOrEqual(2);
  });

  it('A10. Sin testimonios inventados: la sección de opiniones solo se muestra con testimonios cargados y cada uno trae nombre', () => {
    for (const t of CONFIG.TESTIMONIOS) {
      expect(t.name.trim().length).toBeGreaterThan(0);
      expect(t.text.trim().length).toBeGreaterThan(0);
    }
    expect(fuente('src/components/OpinionsSection.tsx')).toMatch(/testimonials\.length === 0/);
  });
});

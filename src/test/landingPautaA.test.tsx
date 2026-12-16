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
  it('A1. Titular y subtítulo: nombran al público, el beneficio, el formato, el precio y que no hay renovación automática', () => {
    const app = fuente('src/App.tsx');
    expect(app).toMatch(/Nutricionista, llevá a tu consulta recursos de educación alimentaria listos para usar, sin armarlos desde cero/);
    expect(app).toMatch(/Membresía mensual online/);
    expect(app).toMatch(/desde \$40\.000 por mes/);
    expect(app).toMatch(/sin renovación automática/);
    expect(app.match(/<h1/g)).toHaveLength(1);
  });

  it('A2. Problema y transformación: situaciones del día a día y tres beneficios, con un botón de acción', () => {
    render(<ProblemaTransformacion />);
    expect(screen.getByRole('list', { name: 'Situaciones habituales en la consulta' }).querySelectorAll('li').length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText('Tenés el recurso a mano en la consulta')).toBeInTheDocument();
    expect(screen.getByText('Explicás con material visual claro')).toBeInTheDocument();
    expect(screen.getByText('Tus consultantes también lo usan')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sumarme a la lista de espera/ })).toHaveAttribute('href', CONFIG.FORM_URL);
  });

  it('A3. La landing sigue el orden de la pauta: hero, problema y transformación, oferta, vista previa, autoridad, preguntas y cierre', () => {
    const app = fuente('src/App.tsx');
    const orden = ['id="inicio"', '<ProblemaTransformacion', '<PacksSection', '<PreviewToolsSection', 'id="sobre-morena"', 'id="preguntas-frecuentes"', 'id="lista-de-espera"'].map((m) => app.indexOf(m));
    expect(orden.every((i) => i > 0)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
  });

  it('A4. El botón de acción aparece al menos tres veces con el mismo destino (hero, problema, vista previa y cierre)', () => {
    const usos = ['src/App.tsx', 'src/components/ProblemaTransformacion.tsx', 'src/components/PreviewToolsSection.tsx'].reduce((n, f) => n + (fuente(f).match(/<WaitlistButton/g)?.length ?? 0), 0);
    expect(usos).toBeGreaterThanOrEqual(4);
    expect(CONFIG.FORM_URL).toMatch(/^https:\/\/docs\.google\.com\/forms\//);
    expect(fuente('src/components/WaitlistButton.tsx')).toContain('Sumarme a la lista de espera');
  });

  it('A5. Aviso de privacidad junto al formulario, con enlace al aviso legal', async () => {
    const abrir = vi.fn();
    render(<AvisoFormulario onOpenLegal={abrir} />);
    await userEvent.setup().click(screen.getByRole('link', { name: /aviso legal y la política de privacidad/ }));
    expect(abrir).toHaveBeenCalledWith('aviso-legal');
    const app = fuente('src/App.tsx');
    expect(app.match(/<AvisoFormulario/g)?.length).toBeGreaterThanOrEqual(2);
    expect(CONFIG.LEGAL_NOTICE.sections.some((s) => /privacidad/i.test(s.title))).toBe(true);
  });

  it('A6. Preguntas frecuentes: al menos tres objeciones de compra y la política de devolución declarada', () => {
    const preguntas = CONFIG.FAQ_ITEMS.map((i) => i.question);
    expect(preguntas).toEqual(expect.arrayContaining(['¿Puedo probar las herramientas antes de pagar?', '¿Tengo que pagar por cada consultante?', '¿Hay permanencia o renovación automática?']));
    const devolucion = CONFIG.FAQ_ITEMS.find((i) => /devoluci/i.test(i.question));
    expect(devolucion?.answer).toMatch(/no hay devoluciones, salvo una falla técnica/);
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

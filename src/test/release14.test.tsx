import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import App from '../App';
import { CONFIG } from '../config';

/* Release V1.4: Calendu, experiencias con herramientas y textos legales del documento «Modificaciones finales de la landing». */
beforeEach(() => {
  window.localStorage.clear();
  window.location.hash = '';
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
  window.HTMLElement.prototype.scrollTo = vi.fn() as unknown as typeof window.HTMLElement.prototype.scrollTo;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Release V1.4', () => {
  it('Y1. Calendu en el Pack Integral: título, descripción, tres beneficios y activación, sin integración', () => {
    render(<App />);
    const bloque = screen.getByTestId('bloque-calendu');
    expect(bloque).toHaveTextContent('Gestión de turnos con Calendu');
    expect(bloque).toHaveTextContent('Complementá tus herramientas nutricionales con una solución de gestión de turnos que facilite la organización cotidiana de tu consulta.');
    const items = within(bloque).getAllByRole('listitem').map((l) => l.textContent);
    expect(items).toEqual([
      'Organización de la agenda profesional.',
      'Gestión de turnos desde una plataforma digital.',
      'Complemento de las herramientas de planificación y seguimiento nutricional.',
    ]);
    expect(bloque).toHaveTextContent('Activación asociada a la adquisición del pack.');
    expect(bloque.textContent).not.toMatch(/integraci[oó]n|sincroniz|renovación automática/i);
    expect(document.querySelectorAll('#packs article [data-testid="bloque-calendu"]')).toHaveLength(1);
  });

  it('Y2. FAQ de Calendu con las condiciones, sin repetir la descripción de la tarjeta ni «no renovación automática»', () => {
    const faq = CONFIG.FAQ_ITEMS.find((f) => f.question === '¿Qué incluye la gestión de turnos con Calendu?')!;
    expect(faq.answer).toMatch(/beneficio exclusivo del Pack Integral/);
    expect(faq.answer).toMatch(/activación está asociada a la adquisición del pack/);
    expect(faq.answer).toMatch(/cargos adicionales por consultante/);
    expect(faq.answer).toMatch(/contacto directo/);
    expect(faq.answer).not.toContain('Organización de la agenda profesional');
    const comercial = JSON.stringify([CONFIG.PACKS, CONFIG.FAQ_ITEMS, CONFIG.CALENDU]);
    expect(comercial).not.toMatch(/no renovación automática|sin renovación automática/i);
    const preguntas = CONFIG.FAQ_ITEMS.map((f) => f.question);
    expect(new Set(preguntas).size).toBe(preguntas.length);
  });

  it('Y3. Sección «Experiencias con nuestras herramientas» con los textos exactos y la leyenda', () => {
    render(<App />);
    const sec = document.getElementById('experiencias-de-uso')!;
    expect(within(sec).getByRole('heading', { level: 2, name: 'Experiencias con nuestras herramientas' })).toBeInTheDocument();
    const casos = within(sec).getAllByTestId('experiencia-de-uso');
    expect(casos).toHaveLength(2);
    expect(casos[0]).toHaveTextContent('La lista de compras digital me parece un recurso muy práctico para trasladar las recomendaciones nutricionales a la vida cotidiana de los consultantes. Es intuitiva, visual y fácil de personalizar.');
    expect(casos[0]).toHaveTextContent('Valentina S.');
    expect(casos[0]).toHaveTextContent('Nutrición clínica · Rosario, Santa Fe');
    expect(casos[1]).toHaveTextContent('El registro de síntomas, junto con la escala de Bristol y los gráficos de evolución, me parece especialmente útil para organizar la información y facilitar el seguimiento en consulta.');
    expect(casos[1]).toHaveTextContent('Camila M.');
    expect(casos[1]).toHaveTextContent('Nutrición y salud digestiva · Córdoba, Argentina');
    expect(casos[0].textContent).toMatch(/VS/);
    expect(casos[1].textContent).toMatch(/CM/);
    expect(within(sec).getByText('Experiencias ilustrativas con perfiles ficticios.')).toBeInTheDocument();
    expect(CONFIG.TESTIMONIOS).toHaveLength(0);
  });

  it.each([
    ['Política de privacidad', 'politica-de-privacidad', 'Herramientas Nutricionales tiene como finalidad facilitar la planificación alimentaria'],
    ['Términos y condiciones', 'terminos-y-condiciones', 'no sustituyen la evaluación nutricional individualizada ni el criterio profesional.'],
    ['Cambios y devoluciones', 'cambios-y-devoluciones', 'Esta política representa una propuesta comercial dentro de la simulación académica.'],
    ['Aviso de responsabilidad profesional', 'responsabilidad-profesional', 'No realizan diagnósticos, no prescriben tratamientos y no sustituyen la atención de un profesional de la salud.'],
  ])('Y4. El pie enlaza «%s» y lleva al apartado con su texto', async (nombre, id, texto) => {
    const user = userEvent.setup();
    render(<App />);
    const pie = document.getElementById('pie-legal')!;
    expect(within(pie).getByRole('link', { name: 'Aviso de responsabilidad profesional' })).toBeInTheDocument();
    await user.click(within(pie).getByRole('link', { name: nombre }));
    const apartado = document.getElementById(id)!;
    expect(apartado).not.toBeNull();
    expect(apartado.textContent).toContain(texto);
    expect(window.HTMLElement.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it('Y5. Privacidad: finalidad, versión académica y Ley 25.326 en futura implementación, sin declarar cumplimiento integral', () => {
    const sec = CONFIG.LEGAL_NOTICE.sections.find((x) => x.id === 'politica-de-privacidad')!;
    const t = sec.paragraphs.join(' ');
    expect(t).toContain('En esta versión académica no deben introducirse datos personales sensibles ni información clínica identificable de pacientes reales.');
    expect(t).toContain('en una futura implementación comercial deberá adecuarse a la Ley Nacional 25.326');
    expect(t).not.toMatch(/En cumplimiento con la Ley/);
    expect(sec.bullets!.join(' ')).toMatch(/Formulario de lista de espera \(Google Forms\)/);
  });

  it('Y6. Pie: declaración de uso de inteligencia artificial discreta y el lema institucional', () => {
    render(<App />);
    const decl = screen.getByTestId('declaracion-ia');
    expect(decl).toHaveTextContent('Este proyecto fue desarrollado con asistencia de herramientas de inteligencia artificial aplicadas al diseño, la programación, la generación de recursos visuales y la documentación, bajo supervisión humana y revisión de los criterios nutricionales.');
    expect(decl.className).toMatch(/text-\[14px\]/);
    expect(CONFIG.BRAND.tagline).toBe('Hecho por y para nutricionistas');
  });
});

describe('Release V1.4.1', () => {
  it('Z1. Cambios y devoluciones: sin cláusulas que prohíban devoluciones, todo por contacto directo y sin limitar derechos', () => {
    const todo = JSON.stringify([CONFIG.FAQ_ITEMS, CONFIG.LEGAL_NOTICE, CONFIG.TERMS_OF_CONTRACT]);
    expect(todo).not.toMatch(/no se admiten cambios|no hay devoluciones|ni devoluciones de dinero|artículo 1116/i);
    expect(CONFIG.TERMS_OF_CONTRACT.bullets.join(' ')).toMatch(/contacto directo, sin limitar los derechos reconocidos legalmente al consumidor/);
    expect(CONFIG.TERMS_OF_CONTRACT.bullets.join(' ')).toMatch(/BOTÓN DE ARREPENTIMIENTO/);
  });

  it('Z2. Calendu: beneficio incluido en el Pack Integral con activación por contacto directo y sin precios ni convenio', () => {
    const t = CONFIG.LEGAL_NOTICE.sections.flatMap((x) => x.bullets ?? []).find((b) => b.startsWith('Servicios de terceros'))!;
    expect(t).toMatch(/beneficio incluido en el Pack Integral dentro del modelo comercial simulado, con activación coordinada mediante contacto directo/);
    expect(t).not.toMatch(/precios|convenio/i);
  });
});

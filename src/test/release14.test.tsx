import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import App from '../App';
import { CONFIG } from '../config';
import fs from 'node:fs';
import path from 'node:path';
const fuente = (r: string) => fs.readFileSync(path.join(path.resolve(import.meta.dirname, '../..'), r), 'utf8');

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
  // Adaptado en V1.4.5: el bloque es un desplegable («Ver más» / «Ver menos»); el contenido completo se verifica al expandirlo.
  it('Y1. Calendu en el Pack Integral: título, descripción, tres beneficios y activación, sin integración', async () => {
    render(<App />);
    const bloque = screen.getByTestId('bloque-calendu');
    expect(bloque).toHaveTextContent('Beneficio exclusivo');
    const boton = within(bloque).getByRole('button', { name: /Ver más/ });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(within(bloque).queryByRole('link', { name: /Conocé Calendu/ })).toBeNull();
    await userEvent.setup().click(boton);
    expect(within(bloque).getByRole('button', { name: /Ver menos/ })).toHaveAttribute('aria-expanded', 'true');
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

describe('Release V1.4.2', () => {
  it('Q1. Packs dentro de un contenedor visual con selector, tarjetas y franja común', () => {
    render(<App />);
    const c = screen.getByTestId('contenedor-packs');
    expect(c.className).toMatch(/rounded-2xl[\s\S]*border/);
    expect(c).toContainElement(screen.getByRole('tablist', { name: /Navegar entre packs/ }));
    expect(c).toContainElement(document.getElementById('tarjetas-packs')!);
    expect(c).toContainElement(screen.getByTestId('franja-comun'));
    expect(c.querySelectorAll('article')).toHaveLength(3);
  });

  it('Q2. Causa raíz del desborde: el carrusel es el bloque contenedor de los textos ocultos y no reserva la altura del pack más largo', () => {
    render(<App />);
    const carrusel = document.getElementById('tarjetas-packs')!;
    expect(carrusel.className).toMatch(/\brelative\b/);
    expect(carrusel.className).toMatch(/overflow-x-auto/);
    expect(carrusel.className).toMatch(/overflow-y-hidden/);
    // La altura se ajusta a la tarjeta visible (en jsdom no hay medidas, por eso no se fija aquí)
    expect(fuente('src/components/PacksSection.tsx')).toMatch(/setCarouselHeight\(activa\.offsetHeight \+ 20\)/);
  });

  it('Q3. Desafío y transformación: textos e iconos conservados, desafío en bordó y transformación en recuadro verde suave', () => {
    render(<App />);
    const items = screen.getAllByTestId('situacion');
    expect(items).toHaveLength(3);
    items.forEach((li) => {
      expect(li.querySelector('svg')).not.toBeNull();
      expect(li.textContent).toMatch(/El desafío/);
      expect(li.textContent).toMatch(/La transformación/);
      expect(li.querySelector('.bg-\\[\\#E6E8C8\\]')).not.toBeNull();
    });
    expect(items[0]).toHaveTextContent('Dedicar tiempo a preparar materiales para cada consulta.');
    expect(items[2]).toHaveTextContent('Facilitá la educación alimentaria con recursos visuales e interactivos.');
  });

  it('Q4. El botón principal solo está en el hero y en el cierre; se conservan navegación, enlaces legales y formulario', () => {
    render(<App />);
    const botones = screen.getAllByRole('link', { name: /Sumarme a la lista de espera/ });
    expect(botones).toHaveLength(2);
    expect(document.getElementById('inicio')).toContainElement(botones[0]);
    expect(document.getElementById('lista-de-espera')).toContainElement(botones[1]);
    expect(screen.getAllByRole('link', { name: /Política de privacidad/ }).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /Mirá los cuatro pasos para acceder/ })).toBeInTheDocument();
  });
});

describe('Release V1.4.6', () => {
  it('R1. Básico y Educativo tienen «Recursos incluidos» con ejemplos existentes y desplegable; Calendu queda solo en el Integral', async () => {
    render(<App />);
    const bloques = screen.getAllByTestId('bloque-recursos');
    expect(bloques).toHaveLength(2);
    const listas = [CONFIG.PACKS[0].items!, CONFIG.PACKS[1].itemGroups!.flatMap((g) => g.items)];
    const user = userEvent.setup();
    for (const [i, b] of bloques.entries()) {
      expect(b).toHaveTextContent('Recursos incluidos');
      const ejemplos = within(b).getAllByRole('listitem').map((l) => l.textContent!);
      expect(ejemplos).toHaveLength(3);
      ejemplos.forEach((e) => expect(listas[i]).toContain(e));
      await user.click(within(b).getByRole('button', { name: /Ver más/ }));
      const todos = within(b).getAllByRole('listitem').map((l) => l.textContent);
      expect(todos.sort()).toEqual([...listas[i]].sort());
      await user.click(within(b).getByRole('button', { name: /Ver menos/ }));
      expect(within(b).getAllByRole('listitem')).toHaveLength(3);
    }
    expect(screen.getAllByTestId('bloque-calendu')).toHaveLength(1);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fs from 'node:fs';
import path from 'node:path';

import App from '../App';
import { CONFIG } from '../config';
import { recomendarPackQuiz, type RespuestaQuiz } from '../utils/recomendacionQuiz';

/*
 * Release V1.3: sin recomendación predeterminada, cuestionario previo a las tarjetas con recomendación
 * personalizada, tarjetas más breves, anclajes bajo la cabecera fija y coherencia de acceso de consultantes.
 */
const RAIZ = path.resolve(import.meta.dirname, '../..');
const fuente = (ruta: string) => fs.readFileSync(path.join(RAIZ, ruta), 'utf8');

const scrollIntoViewMock = vi.fn();

beforeEach(() => {
  window.localStorage.clear();
  window.location.hash = '';
  scrollIntoViewMock.mockClear();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  window.HTMLElement.prototype.scrollIntoView = scrollIntoViewMock;
  window.HTMLElement.prototype.scrollTo = vi.fn() as unknown as typeof window.HTMLElement.prototype.scrollTo;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const tarjetas = () =>
  [...document.querySelectorAll('#packs article')].filter((a) =>
    /Pack (Básico|Educativo|Integral)/.test(a.querySelector('h3')?.textContent ?? '')
  ) as HTMLElement[];

const resp = (label: string, packId: RespuestaQuiz['packId'], peso?: number): RespuestaQuiz => ({ label, packId, peso });

const RESPUESTAS = {
  basico: [/Organizar mi consulta/, /Alimentación general y hábitos/, /No por ahora/, /quiero ordenar mi consulta/],
  educativo: [/Explicar nutrientes y patologías/, /Patologías y deficiencias/, /No por ahora/, /quiero renovar el material/],
  integral: [/Cubrir vegetarianismo/, /Vegetarianismo, embarazo/, /Sí, quiero acceder a Calendu/, /Recién me recibo/],
};

async function responder(user: ReturnType<typeof userEvent.setup>, orden: RegExp[]) {
  const quiz = within(document.getElementById('encontra-tu-pack')!);
  for (const nombre of orden) {
    await user.click(quiz.getByRole('button', { name: nombre }));
  }
}

describe('Release V1.3: sin recomendación predeterminada', () => {
  it('X1. No hay etiqueta de recomendación ni destaque: las tres tarjetas parten con la misma jerarquía', () => {
    render(<App />);
    const packs = document.getElementById('packs')!;
    expect(packs.textContent).not.toContain('Opción recomendada');
    expect(packs.textContent).not.toMatch(/más elegido|más popular|recomendado\b/i);
    expect(CONFIG.PACKS.every((p) => p.featured === false)).toBe(true);
    const cartas = tarjetas();
    expect(cartas).toHaveLength(3);
    cartas.forEach((c) => {
      expect(c.dataset.recomendado).toBeUndefined();
      expect(c.className).not.toMatch(/ring-2|bg-\[#FBE9C0\]|border-\[#932741\]/);
    });
    // Mismo estilo en las tres: solo cambia cuántas filas ocupa la del Integral por su bloque de Calendu
    // Adaptado en V1.4.3: desde lg el Integral también reparte su bloque de Calendu en dos columnas (solo cambian clases de grilla).
    expect(new Set(cartas.map((c) => c.className.replace(/lg:col-span-2|lg:row-span-\d|lg:mt-6|lg:grid-cols-2|lg:gap-x-6|xl:col-span-1|xl:mt-0/g, '').replace(/\s+/g, ' '))).size).toBe(1);
  });

  it('X2. El detalle de la escalera y el carrusel móvil no parten del Pack Educativo', () => {
    render(<App />);
    expect(screen.getByRole('tab', { name: 'Básico' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Educativo' })).toHaveAttribute('aria-selected', 'false');
  });
});

describe('Release V1.3: cuestionario previo y recomendación personalizada', () => {
  it('X3. El cuestionario está justo antes de las tarjetas, no se duplica y permite omitirlo', () => {
    render(<App />);
    const quiz = document.getElementById('encontra-tu-pack')!;
    const tarjetasEl = document.getElementById('tarjetas-packs')!;
    expect(document.querySelectorAll('#encontra-tu-pack')).toHaveLength(1);
    expect(screen.getAllByText('Encontrá tu pack')).toHaveLength(1);
    expect(quiz.compareDocumentPosition(tarjetasEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // V1.4.2: las tarjetas están dentro del contenedor de packs, que sigue al cuestionario
    const hijos = [...document.getElementById('packs')!.firstElementChild!.children];
    const contenedor = screen.getByTestId('contenedor-packs');
    expect(contenedor).toContainElement(tarjetasEl);
    expect(hijos.indexOf(contenedor) - hijos.indexOf(quiz)).toBeLessThanOrEqual(2);
    const omitir = within(quiz).getByRole('link', { name: 'Ver todos los packs' });
    expect(omitir).toHaveAttribute('href', '#tarjetas-packs');
    expect(omitir.className).toMatch(/text-\[16px\]/);
  });

  it('X4. Criterios del cuestionario: recursos, Calendu y etapa, con la etapa sin decidir por sí sola', () => {
    expect(recomendarPackQuiz([resp('a', 'basico'), resp('b', 'basico')]).packId).toBe('basico');
    expect(recomendarPackQuiz([resp('a', 'educativo'), resp('b', 'educativo')]).packId).toBe('educativo');
    expect(recomendarPackQuiz([resp('a', 'integral'), resp('b', 'integral')]).packId).toBe('integral');
    // Interés en Calendu: solo el Integral lo incluye
    expect(
      recomendarPackQuiz([resp('a', 'basico'), resp('b', 'basico'), resp('c', 'integral', 3), resp('d', 'basico', 0.5)]).packId
    ).toBe('integral');
    // Etapa sola: un pack apuntado únicamente por la etapa nunca supera a una respuesta sobre recursos
    const etapaSola = recomendarPackQuiz([resp('a', 'educativo'), resp('b', 'educativo'), resp('c', null), resp('d', 'integral', 0.5)]);
    expect(etapaSola.packId).toBe('educativo');
    const soloEtapa = recomendarPackQuiz([resp('a', 'basico'), resp('b', 'educativo'), resp('c', null), resp('d', 'integral', 0.5)]);
    expect(soloEtapa.packId).not.toBe('integral');
    // Empate: el pack más completo entre los empatados, y se marca el empate
    const empate = recomendarPackQuiz([resp('a', 'basico'), resp('b', 'educativo'), resp('c', null), resp('d', null)]);
    expect(empate).toMatchObject({ packId: 'educativo', empate: true });
    // Las coincidencias explican la sugerencia
    expect(recomendarPackQuiz([resp('x', 'basico'), resp('y', 'educativo'), resp('z', 'educativo')]).coincidencias).toEqual(['y', 'z']);
  });

  it('X5. Las preguntas cubren recursos, etapa profesional e interés en Calendu y ninguna recopila datos personales', () => {
    const textos = CONFIG.QUIZ_QUESTIONS.map((q) => q.question).join(' | ');
    expect(textos).toMatch(/necesitás resolver/);
    expect(textos).toMatch(/etapa profesional/);
    expect(textos).toMatch(/gestor de turnos/);
    render(<App />);
    expect(document.getElementById('encontra-tu-pack')!.querySelectorAll('input, textarea, form')).toHaveLength(0);
    expect(screen.getByText('Tus respuestas no se guardan ni se envían.')).toBeInTheDocument();
  });

  it('X6. Escritorio: al terminar muestra el pack, explica por qué, destaca solo esa tarjeta y se desplaza hasta ella', async () => {
    const user = userEvent.setup();
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => null);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });
    render(<App />);
    await responder(user, RESPUESTAS.educativo);
    const quiz = within(document.getElementById('encontra-tu-pack')!);
    expect(quiz.getByRole('heading', { level: 3, name: 'Pack Educativo' })).toBeInTheDocument();
    expect(quiz.getByTestId('explicacion-quiz')).toHaveTextContent('Por qué se ajusta a tus respuestas');
    expect(quiz.getByTestId('explicacion-quiz')).toHaveTextContent('Explicar nutrientes y patologías con material específico');
    const marcadas = tarjetas().filter((t) => t.dataset.recomendado === 'true');
    expect(marcadas).toHaveLength(1);
    expect(marcadas[0].querySelector('h3')).toHaveTextContent('Pack Educativo');
    expect(marcadas[0].className).toMatch(/border-\[#932741\]/);
    expect(marcadas[0].className).toMatch(/bg-\[#FBE9C0\]/);
    expect(screen.getByTestId('banner-recomendacion')).toHaveTextContent('Pack Educativo');
    await waitFor(() => expect(scrollIntoViewMock.mock.contexts).toContain(marcadas[0]));
    // No inicia compras ni abre el formulario
    expect(abrir).not.toHaveBeenCalled();
    expect(window.location.hash).toBe('');
  });

  it('X7. Celular y tablet: activa la pestaña del pack sugerido y lleva al usuario a sus controles', async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    render(<App />);
    await responder(user, RESPUESTAS.integral);
    await waitFor(() => expect(screen.getByRole('tab', { name: 'Integral' })).toHaveAttribute('aria-selected', 'true'));
    const tablist = screen.getByRole('tablist', { name: /Navegar entre packs/ });
    await waitFor(() => expect(scrollIntoViewMock.mock.contexts).toContain(tablist));
    expect(tarjetas().filter((t) => t.dataset.recomendado === 'true')).toHaveLength(1);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
  });

  it('X8. Se pueden consultar los otros packs y volver a responder: el destaque desaparece al reiniciar', async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });
    render(<App />);
    await responder(user, RESPUESTAS.basico);
    expect(tarjetas().find((t) => t.dataset.recomendado === 'true')!.querySelector('h3')).toHaveTextContent('Pack Básico');
    // Los otros packs siguen disponibles
    await user.click(tarjetas()[2]);
    expect(screen.getByRole('heading', { level: 4, name: 'Pack Integral' })).toBeInTheDocument();
    // Volver a responder desde el banner
    await user.click(screen.getByRole('button', { name: /Volver a responder/ }));
    expect(tarjetas().filter((t) => t.dataset.recomendado === 'true')).toHaveLength(0);
    expect(screen.queryByTestId('banner-recomendacion')).not.toBeInTheDocument();
    // Y desde el propio cuestionario
    await responder(user, RESPUESTAS.educativo);
    expect(tarjetas().filter((t) => t.dataset.recomendado === 'true')).toHaveLength(1);
    await user.click(within(document.getElementById('encontra-tu-pack')!).getByRole('button', { name: /Volver a empezar/ }));
    expect(tarjetas().filter((t) => t.dataset.recomendado === 'true')).toHaveLength(0);
    expect(document.getElementById('encontra-tu-pack')).toHaveTextContent('¿Qué necesitás resolver primero?');
  });

  it('X9. Cada perfil de respuestas lleva a un pack distinto (las tres recomendaciones posibles)', async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });
    render(<App />);
    const vistos: string[] = [];
    for (const perfil of ['basico', 'educativo', 'integral'] as const) {
      await responder(user, RESPUESTAS[perfil]);
      vistos.push(tarjetas().find((t) => t.dataset.recomendado === 'true')!.querySelector('h3')!.textContent!.replace(/\(.*\)/, '').trim());
      await user.click(screen.getByRole('button', { name: /Volver a responder/ }));
    }
    expect(vistos).toEqual(['Pack Básico', 'Pack Educativo', 'Pack Integral']);
  });
});

describe('Release V1.3: tarjetas, hero e identidad', () => {
  it('X10. Orden de la tarjeta, textos de la especificación y coherencia de precios y recursos', () => {
    render(<App />);
    const [b, e, i] = tarjetas();
    const esperado = [
      [b, 'Lo básico para ordenar tu consulta', '$40.000 por mes', '15 recursos digitales', 'Herramientas esenciales para organizar tus consultas y comenzar a utilizar recursos de educación alimentaria desde el primer día.'],
      [e, 'Nutrientes y patologías para explicar con material específico', '$80.000 por mes', '37 recursos digitales', 'Ampliá tus materiales de educación alimentaria con recursos específicos sobre nutrientes y patologías.'],
      [i, 'Todo para equipar tu consultorio', '$160.000 por mes', '50 recursos digitales', 'Una propuesta integral que incorpora vegetarianismo, etapas de la vida y herramientas de gestión profesional.'],
    ] as const;
    esperado.forEach(([carta, bajada, precio, recursos, descripcion]) => {
      const t = carta.textContent!;
      const orden = [t.indexOf('Pack '), t.indexOf(bajada), t.indexOf(precio), t.indexOf(recursos), t.indexOf(descripcion)];
      expect(orden.every((n) => n >= 0)).toBe(true);
      expect([...orden].sort((x, y) => x - y)).toEqual(orden);
      expect(carta.querySelector('img')?.className).toMatch(/aspect-\[4\/3\]/);
    });
    expect(e.querySelector('[data-testid="incluye-pack"]')).toHaveTextContent('Incluye todo el Pack Básico y 22 recursos propios.');
    expect(i.querySelector('[data-testid="incluye-pack"]')).toHaveTextContent('Incluye todo el Pack Educativo y 13 recursos propios.');
    // 15 + 22 = 37 y 37 + 13 = 50
    const cuentas = CONFIG.PACKS.map((p) => p.resourcesCount);
    expect(cuentas).toEqual([15, 15 + 22, 15 + 22 + 13]);
    expect(CONFIG.PACKS.map((p) => p.price)).toEqual([40000, 80000, 160000]);
    // Sin redundancias: la línea «Orientado a» ya no existe y las condiciones comunes no se repiten
    [b, e, i].forEach((c) => expect(c.textContent).not.toMatch(/Orientado a|Membresía mensual|Acceso online|no se descargan/));
  });

  // Adaptado en V1.4.5: el bloque es un desplegable; el enlace se verifica al expandirlo.
  it('X11. Calendu se conserva en el Integral, fuera de los 50 recursos y sin afirmar integración', async () => {
    render(<App />);
    const [b, e, i] = tarjetas();
    expect(b.querySelector('[data-testid="bloque-calendu"]')).toBeNull();
    expect(e.querySelector('[data-testid="bloque-calendu"]')).toBeNull();
    const bloque = i.querySelector('[data-testid="bloque-calendu"]') as HTMLElement;
    await userEvent.setup().click(within(bloque).getByRole('button', { name: /Ver más/ }));
    // Adaptado en V1.4: textos del documento «Modificaciones finales de la landing».
    expect(bloque).toHaveTextContent('Gestión de turnos con Calendu');
    expect(bloque).toHaveTextContent('Activación asociada a la adquisición del pack.');
    expect(bloque).toHaveTextContent('Aplicación externa a Herramientas Nutricionales MM.');
    expect(within(bloque).getByRole('link', { name: /Conocé Calendu/ })).toHaveAttribute('href', 'https://www.calendu.com.ar/');
    expect(CONFIG.CALENDU.appUrl).toBe('https://app.calendu.com.ar/');
    expect(bloque.textContent).not.toMatch(/integraci[oó]n|sincroniz|activaci[oó]n autom/i);
    expect(CONFIG.PACKS[2].resourcesCount).toBe(50);
  });

  it('X12. Hero: subtítulo actualizado, datos conservados y aviso de privacidad en 13 px con enlace', () => {
    render(<App />);
    const inicio = document.getElementById('inicio')!;
    expect(within(inicio).getByText(/Una membresía mensual de recursos digitales e interactivos para nutricionistas y otros profesionales de la salud/)).toBeInTheDocument();
    const lista = within(inicio).getByTestId('datos-hero');
    ['Desde $40.000 por mes', '50 recursos digitales', '3 packs acumulativos', '2 herramientas interactivas para probar'].forEach((d) => expect(lista).toHaveTextContent(d));
    expect(within(inicio).getByRole('link', { name: /Sumarme a la lista de espera/ })).toHaveAttribute('href', CONFIG.FORM_URL);
    const aviso = within(inicio).getByTestId('aviso-privacidad-secundario');
    expect(aviso.className).toMatch(/text-\[13px\]/);
    expect(within(aviso).getByRole('link', { name: /Política de privacidad/ })).toBeInTheDocument();
  });

  it('X13. Leyendas de imágenes con IA: foto profesional en 12 px y declaración del pie discreta y con peso regular', () => {
    render(<App />);
    const leyenda = screen.getByText('Imagen profesional editada mediante IA');
    expect(leyenda.className).toMatch(/text-\[12px\]/);
    const declaracion = screen.getByTestId('declaracion-ia');
    expect(declaracion.className).toMatch(/font-normal/);
    expect(declaracion).toHaveTextContent('Los contenidos y valores nutricionales visibles en las imágenes son ilustrativos');
    expect(declaracion).toHaveTextContent('representación conceptual y no una captura oficial de Calendu');
  });
});

describe('Release V1.3: anclajes bajo la cabecera fija y coherencia de consultantes', () => {
  it('X14. La hoja de estilos reserva el espacio de la cabecera y la cabecera publica su altura real', () => {
    const css = fuente('src/index.css');
    expect(css).toMatch(/scroll-padding-top:\s*calc\(var\(--altura-header/);
    const header = fuente('src/components/Header.tsx');
    expect(header).toMatch(/--altura-header/);
    expect(header).toMatch(/ResizeObserver/);
    // Sin compensaciones fijas que se sumen al desplazamiento global
    expect(fuente('src/components/PacksSection.tsx')).not.toMatch(/scroll-mt-/);
    expect(fuente('src/components/ComparacionEconomica.tsx')).not.toMatch(/scroll-mt-/);
  });

  it('X15. La altura publicada incluye el desplazamiento superior de la cabecera', () => {
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 80 });
    try {
      render(<App />);
      expect(document.documentElement.style.getPropertyValue('--altura-header')).toBe('84px');
    } finally {
      if (original) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', original);
      else delete (HTMLElement.prototype as unknown as Record<string, unknown>).offsetHeight;
    }
  });

  it('X16. Las secciones de la navegación existen como destino de los anclajes', () => {
    render(<App />);
    ['packs', 'encontra-tu-pack', 'tarjetas-packs', 'vista-previa', 'como-accedes', 'sobre-morena', 'preguntas-frecuentes', 'lista-de-espera'].forEach((id) =>
      expect(document.getElementById(id), id).not.toBeNull()
    );
    // La navegación del encabezado apunta a ellas
    const nav = fuente('src/components/Header.tsx');
    ['#packs', '#vista-previa', '#como-accedes', '#sobre-morena', '#preguntas-frecuentes'].forEach((a) => expect(nav).toContain(a));
  });

  it('X17. Sin textos contradictorios sobre consultantes: sin «sin límite de cupo» ni «cuentas adicionales gratuitas»', () => {
    const faq = CONFIG.FAQ_ITEMS.find((f) => f.question === '¿Tengo que pagar un adicional por cada consultante?')!;
    expect(faq.answer).toMatch(/^No\./);
    expect(faq.answer).toMatch(/no tiene un costo adicional/i);
    expect(faq.answer).not.toMatch(/cuentas adicionales gratuitas|acceso ilimitado de terceros/i);
    const panel = fuente('src/components/SocioPanel.tsx').replace(/\s+/g, ' ');
    expect(panel).not.toMatch(/sin límite de cupo/i);
    expect(panel).toMatch(/no son cuentas de profesional, no permiten invitar a otras personas/);
    // El cambio fue solo de texto: las reglas de autorización no se tocaron en este release
    expect(fuente('src/components/SocioPanel.tsx')).toMatch(/rol: 'consultante'/);
  });

  it('X18. La versión 7 de la lista de compras y los datos del catálogo no cambiaron de ubicación', () => {
    expect(fs.existsSync(path.join(RAIZ, 'src/features/lista-compras-v7/ListaComprasV7.tsx'))).toBe(true);
    expect(CONFIG.PACKS.map((p) => p.name)).toEqual(['Pack Básico', 'Pack Educativo', 'Pack Integral']);
  });
});

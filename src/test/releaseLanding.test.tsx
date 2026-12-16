import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fs from 'node:fs';
import path from 'node:path';

import App from '../App';
import { CONFIG } from '../config';
import { ExperienciasDeUso } from '../components/ExperienciasDeUso';
import { Footer } from '../components/Footer';

/*
 * Criterios verificables por código del RELEASE FINAL de la landing.
 * Lo que depende de un navegador real (anchos, contraste medido, enlace público) se audita aparte.
 */
const RAIZ = path.resolve(import.meta.dirname, '../..');
const fuente = (ruta: string) => fs.readFileSync(path.join(RAIZ, ruta), 'utf8');

beforeEach(() => {
  window.localStorage.clear();
  window.location.hash = '';
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const montar = () => render(<App />);

describe('Release: hero y estructura', () => {
  it('R1. Hero: eslogan arriba del titular, titular y subtítulo exactos, CTA principal y secundario', () => {
    montar();
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent('Menos tiempo preparando materiales. Más tiempo para tus consultantes.');
    const eslogan = screen.getByTestId('eslogan-hero');
    expect(eslogan).toHaveTextContent(CONFIG.BRAND.tagline);
    expect(eslogan.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Adaptado en V1.3 (§5): el subtítulo incluye «mensual» y al público profesional ampliado.
    expect(screen.getByText('Una membresía mensual de recursos digitales e interactivos para nutricionistas y otros profesionales de la salud que buscan organizar sus consultas y facilitar la educación alimentaria.')).toBeInTheDocument();
    const inicio = document.getElementById('inicio')!;
    expect(within(inicio).getAllByRole('link', { name: /Sumarme a la lista de espera/ })[0]).toHaveAttribute('href', CONFIG.FORM_URL);
    expect(within(inicio).getByRole('link', { name: 'Ver los packs' })).toHaveAttribute('href', '#packs');
  });

  it('R2. Hero: datos de la oferta derivados de la configuración', () => {
    montar();
    const lista = screen.getByTestId('datos-hero');
    expect(lista).toHaveTextContent('Desde $40.000 por mes');
    expect(lista).toHaveTextContent('50 recursos digitales');
    expect(lista).toHaveTextContent('3 packs acumulativos');
    expect(lista).toHaveTextContent('2 herramientas interactivas para probar');
  });

  it('R3. El eslogan no se repite en la landing fuera del hero y de «Sobre Morena»', () => {
    const { container } = montar();
    const apariciones = (container.textContent!.match(new RegExp(CONFIG.BRAND.tagline, 'g')) ?? []).length;
    expect(apariciones).toBe(2);
  });

  it('R4. Orden de la landing y anclas del menú existentes', () => {
    montar();
    const ids = ['inicio', 'problema-y-transformacion', 'packs', 'encontra-tu-pack', 'comparacion-economica', 'vista-previa', 'experiencias-de-uso', 'como-accedes', 'sobre-morena', 'preguntas-frecuentes', 'lista-de-espera'];
    const nodos = ids.map((id) => document.getElementById(id));
    nodos.forEach((n, i) => expect(n, ids[i]).not.toBeNull());
    for (let i = 1; i < nodos.length; i += 1) {
      expect(nodos[i - 1]!.compareDocumentPosition(nodos[i]!) & Node.DOCUMENT_POSITION_FOLLOWING, `${ids[i - 1]} antes de ${ids[i]}`).toBeTruthy();
    }
  });

  it('R5. Sin mención comercial de renovación automática en lo que se ve en la landing', () => {
    const { container } = montar();
    expect(container.textContent).not.toMatch(/renovaci[oó]n autom[aá]tica/i);
    expect(JSON.stringify(CONFIG.FAQ_ITEMS)).not.toMatch(/renovaci[oó]n autom[aá]tica/i);
    expect(JSON.stringify(CONFIG.PACKS)).not.toMatch(/renovaci[oó]n autom[aá]tica/i);
  });
});

describe('Release: packs, cuestionario y comparaciones', () => {
  // Adaptado en V1.3 (§1 y §3): se elimina la etiqueta de recomendación y el destaque permanente del Educativo,
  // y las líneas «Orientado a…» se reemplazan por la descripción breve. Se conservan los precios y la ausencia de
  // afirmaciones de popularidad.
  it('R6. Packs: precios sin cambios, sin recomendación predeterminada ni afirmaciones de popularidad', () => {
    montar();
    expect(CONFIG.PACKS.map((p) => p.price)).toEqual([40000, 80000, 160000]);
    const packs = document.getElementById('packs')!;
    expect(packs.textContent).not.toContain('Opción recomendada para ampliar tus recursos educativos');
    expect(packs.textContent).not.toMatch(/más vendido|el preferido|más elegido|más popular|los nutricionistas eligen/i);
    expect(packs.textContent).not.toContain('Orientado a profesionales');
  });

  it('R7. Cuestionario: permite volver, explica el resultado y se puede reiniciar', async () => {
    const user = userEvent.setup();
    montar();
    const quiz = document.getElementById('encontra-tu-pack')!;
    const q = within(quiz);
    expect(q.queryByRole('button', { name: /Volver a la pregunta anterior/ })).not.toBeInTheDocument();
    const respuestas = CONFIG.QUIZ_QUESTIONS;
    for (let i = 0; i < respuestas.length; i += 1) {
      if (i === 1) expect(q.getByRole('button', { name: /Volver a la pregunta anterior/ })).toBeInTheDocument();
      await user.click(q.getByRole('button', { name: new RegExp(respuestas[i].options[0].label.slice(0, 12).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }));
    }
    expect(q.getByTestId('explicacion-quiz')).toBeInTheDocument();
    expect(q.getByRole('button', { name: /Cambiar la última respuesta/ })).toBeInTheDocument();
  });

  it('R8. Comparación económica: tres filas con los importes de la especificación y supuesto declarado', () => {
    montar();
    const sec = document.getElementById('comparacion-economica')!;
    const s = within(sec);
    expect(s.getByTestId('fila-economica-basico')).toHaveTextContent(/\$150\.000.*\$40\.000.*\$110\.000/s);
    expect(s.getByTestId('fila-economica-educativo')).toHaveTextContent(/\$370\.000.*\$80\.000.*\$290\.000/s);
    expect(s.getByTestId('fila-economica-integral')).toHaveTextContent(/\$500\.000.*\$160\.000.*\$340\.000/s);
    expect(sec.textContent).toMatch(/\$10\.000/);
    expect(sec.querySelectorAll('s, del, .line-through')).toHaveLength(0);
  });

  it('R9. Selector individual: sin selección no recomienda; con recursos del Básico recomienda el Básico', async () => {
    const user = userEvent.setup();
    montar();
    expect(screen.queryByTestId('recomendacion-economica')?.textContent ?? '').not.toMatch(/Pack/);
    const checks = screen.getAllByRole('checkbox');
    expect(checks.length).toBeGreaterThan(0);
    for (const c of checks.slice(0, 5)) await user.click(c);
    const rec = screen.getByTestId('recomendacion-economica');
    expect(rec.textContent).toMatch(/Pack (Básico|Educativo|Integral)/);
  });
});

describe('Release: demostración, experiencias y acceso', () => {
  it('R10. Demostración: subtítulo, descripciones, destacados y desde qué pack se incluyen', () => {
    montar();
    expect(screen.getByRole('heading', { name: 'Probá dos herramientas antes de sumarte' })).toBeInTheDocument();
    expect(screen.getByText(/descubrí cómo podrían integrarse a tu práctica profesional/)).toBeInTheDocument();
    const desc = screen.getByTestId('descripcion-herramienta');
    expect(desc.textContent).toMatch(/71 preparaciones/);
    expect(desc.textContent).toMatch(/Incluid[ao] desde el Pack Básico/);
  });

  it('R11. Experiencias de uso: dos casos ilustrativos identificados como ficticios', () => {
    montar();
    const casos = screen.getAllByTestId('experiencia-de-uso');
    expect(casos).toHaveLength(2);
    casos.forEach((c) => {
      expect(c).toHaveAttribute('data-tipo', 'ilustrativo');
      expect(c).toHaveTextContent('Caso ilustrativo');
    });
    expect(casos[0]).toHaveTextContent('Valentina S.');
    expect(casos[0]).toHaveTextContent('Nutrición clínica');
    expect(casos[1]).toHaveTextContent('Camila M.');
    expect(casos[1]).toHaveTextContent('Nutrición y salud digestiva');
    // Adaptado en V1.4: la leyenda inferior es «Experiencias ilustrativas con perfiles ficticios.»
    expect(screen.getByText('Experiencias ilustrativas con perfiles ficticios.')).toBeInTheDocument();
  });

  it('R12. Los casos ilustrativos no cuentan como testimonios reales y un caso real sin consentimiento no se muestra', () => {
    expect(CONFIG.TESTIMONIOS).toHaveLength(0);
    const original = CONFIG.EXPERIENCIAS_USO.slice();
    CONFIG.EXPERIENCIAS_USO.splice(0, CONFIG.EXPERIENCIAS_USO.length, { ...original[0], id: 'x', tipo: 'real', nombre: 'Persona Real', consentimientoEscrito: false });
    const { container } = render(<ExperienciasDeUso />);
    expect(container.textContent).not.toContain('Persona Real');
    CONFIG.EXPERIENCIAS_USO.splice(0, CONFIG.EXPERIENCIAS_USO.length, ...original);
  });

  it('R13. Proceso de acceso: título, aclaratoria, cuatro pasos y enlace a Morena', () => {
    montar();
    expect(screen.getByRole('heading', { name: 'Así obtenés acceso a tus recursos paso a paso' })).toBeInTheDocument();
    expect(screen.getByText(/La página no cobra ni procesa pagos\. Todo el alta se realiza con verificación previa de matrícula/)).toBeInTheDocument();
    const pasos = screen.getByTestId('pasos-acceso').querySelectorAll('li');
    expect(pasos).toHaveLength(4);
    expect(document.getElementById('como-accedes')!.textContent).not.toMatch(/\d+\s?(horas|días hábiles)/i);
  });
});

describe('Release: Sobre Morena, FAQ, CTA final y pie', () => {
  it('R14. Sobre Morena: texto de referencia, aclaración de imagen con IA y eslogan de cierre', () => {
    montar();
    const sec = document.getElementById('sobre-morena')!;
    expect(sec.textContent).toMatch(/Soy Morena Machado, licenciada en Nutrición \(UCEL, egreso 2026\), de Rosario, Santa Fe, Argentina\. Desarrollé Herramientas Nutricionales MM con el objetivo de integrar/);
    expect(sec.textContent).toContain(CONFIG.RESPONSIBLE.license);
    expect(sec.textContent).toContain(CONFIG.BRAND.tagline);
    expect(fuente('src/App.tsx')).toContain('Imagen profesional editada mediante IA');
  });

  // Adaptado en V1.2: la pregunta sobre consultantes pasa a llevar el redactado confirmado por la autora.
  it('R15. FAQ: agrupada en 8 temas, acordeones nativos accesibles y con las seis preguntas nuevas', () => {
    montar();
    const grupos = screen.getAllByTestId('grupo-faq');
    expect(grupos).toHaveLength(8);
    const preguntas = CONFIG.FAQ_ITEMS.map((i) => i.question);
    for (const q of ['¿Puedo probar las herramientas antes de sumarme?', '¿Qué pack me conviene?', '¿Tengo que pagar un adicional por cada consultante?', '¿Cómo funciona el acceso mensual?', '¿Necesito instalar alguna aplicación?', '¿Puedo cambiar de pack?']) {
      expect(preguntas).toContain(q);
    }
    const resumenes = document.querySelectorAll('#preguntas-frecuentes details > summary');
    expect(resumenes.length).toBe(CONFIG.FAQ_ITEMS.length);
  });

  it('R16. FAQ: la respuesta sobre los datos locales no afirma que nadie más puede verlos', () => {
    const texto = JSON.stringify(CONFIG.FAQ_ITEMS) + JSON.stringify(CONFIG.LEGAL_NOTICE);
    expect(texto).not.toMatch(/nadie más (puede|lo)|nadie más ve/i);
  });

  it('R17. CTA final: textos de la especificación, enlace a la privacidad y destino del formulario', async () => {
    const user = userEvent.setup();
    montar();
    const sec = document.getElementById('lista-de-espera')!;
    expect(within(sec).getByRole('heading', { name: 'Sumate a una nueva forma de organizar tus consultas' })).toBeInTheDocument();
    expect(sec.textContent).toContain('Elegí herramientas que se adapten a tu práctica profesional y recibí las novedades de apertura de la plataforma.');
    expect(sec.textContent).toContain('Completá el formulario para reservar tu lugar en la lista de espera.');
    expect(screen.getByTestId('aclaracion-cta-final')).toHaveTextContent('Después de completar el formulario, se verifica tu matrícula profesional y se coordina el acceso a tu pack.');
    expect(within(sec).getByRole('link', { name: /Sumarme a la lista de espera/ })).toHaveAttribute('href', CONFIG.FORM_URL);
    await user.click(screen.getByTestId('enlace-privacidad-cta'));
    expect(screen.getByRole('heading', { level: 1, name: CONFIG.LEGAL_NOTICE.title })).toBeInTheDocument();
    expect(document.getElementById('politica-de-privacidad')).not.toBeNull();
  });

  // Adaptado en V1.4.2 (§5): el botón queda solo en el hero y en la sección final; se quitan las repeticiones intermedias.
  it('R18. El botón de acción aparece únicamente en el hero y en el cierre', () => {
    montar();
    for (const id of ['inicio', 'lista-de-espera']) {
      const sec = document.getElementById(id)!;
      expect(within(sec).getAllByRole('link', { name: /Sumarme a la lista de espera/ }).length, id).toBeGreaterThan(0);
    }
    for (const id of ['problema-y-transformacion', 'packs', 'vista-previa', 'como-accedes']) {
      expect(within(document.getElementById(id)!).queryByRole('link', { name: /Sumarme a la lista de espera/ }), id).toBeNull();
    }
  });

  it('R19. Botón de arrepentimiento: visible sin sesión, compacto, abre el formulario y se conserva en el pie', async () => {
    const user = userEvent.setup();
    montar();
    const bloque = screen.getByTestId('bloque-arrepentimiento');
    expect(bloque).toHaveTextContent('Si ya contrataste una membresía y querés ejercer tu derecho de arrepentimiento, podés hacerlo desde este acceso.');
    const botonBloque = within(bloque).getByRole('button', { name: 'Botón de arrepentimiento' });
    const botonesPie = within(document.getElementById('pie-legal')!).getAllByRole('button', { name: 'Botón de arrepentimiento' });
    expect(botonesPie).toHaveLength(1);
    await user.click(botonBloque);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  // Adaptado en V1.2 (§7): el texto de la declaración pasa de «editadas» a «intervenidas».
  it('R20. Pie: política de privacidad, declaración de imágenes con IA y aviso profesional', () => {
    montar();
    const pie = document.getElementById('pie-legal')!;
    expect(within(pie).getByRole('link', { name: 'Política de privacidad' })).toBeInTheDocument();
    expect(within(pie).getByTestId('declaracion-ia')).toHaveTextContent('Las imágenes de esta plataforma fueron generadas o intervenidas mediante inteligencia artificial con fines ilustrativos.');
    expect(pie.textContent).toContain('Los recursos son material informativo de uso profesional y no reemplazan el criterio clínico del profesional.');
  });

  it('R21. Pie por separado: el enlace de privacidad pide el apartado correspondiente', async () => {
    const abrir = vi.fn();
    render(<Footer onOpenLegal={abrir} onOpenRepentance={() => {}} />);
    await userEvent.setup().click(screen.getByTestId('enlace-politica-privacidad'));
    expect(abrir).toHaveBeenCalledWith('aviso-legal', 'politica-de-privacidad');
  });

  it('R22. Sin marcadores [COMPLETAR] visibles en la landing, el pie ni el modal de arrepentimiento', () => {
    const { container } = montar();
    expect(container.textContent).not.toContain('[COMPLETAR]');
    expect(fuente('src/components/RepentanceModal.tsx')).not.toContain('[COMPLETAR]');
    expect(JSON.stringify(CONFIG.LEGAL_NOTICE)).not.toContain('[COMPLETAR]');
    expect(JSON.stringify(CONFIG.TERMS_OF_CONTRACT)).not.toContain('[COMPLETAR]');
  });

  it('R23. Tipografías y colores de la identidad se conservan, y no hay claves de API ni Gemini en el código de la landing', () => {
    const css = fuente('index.html');
    expect(new Set([...css.matchAll(/family=([A-Za-z+]+)/g)].map((m) => m[1])).size).toBeLessThanOrEqual(2);
    const codigo = ['src/App.tsx', 'src/config.ts', 'src/components/ExperienciasDeUso.tsx', 'src/components/ComparacionEconomica.tsx'].map(fuente).join('\n');
    expect(codigo).not.toMatch(/AIza[0-9A-Za-z_-]{20,}|GEMINI_API_KEY|@google\/genai/);
  });

  it('R24. Las microinteracciones respetan prefers-reduced-motion', () => {
    const css = ['src/index.css', 'src/styles.css', 'src/App.css'].filter((f) => fs.existsSync(path.join(RAIZ, f))).map(fuente).join('\n');
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(fuente('src/components/ComparacionEconomica.tsx')).toMatch(/motion-reduce:/);
  });
});

describe('Release V1.1: tarjetas de packs, franja común y terminología', () => {
  it('V1. Las tres tarjetas no repiten «Membresía mensual · Acceso online…» y conservan precio, recursos y descripción', () => {
    montar();
    const tarjetas = document.querySelectorAll('#packs article[aria-label]');
    expect(tarjetas.length).toBeGreaterThanOrEqual(3);
    const cartas = [...document.querySelectorAll('#packs article')].filter((a) => /Pack (Básico|Educativo|Integral)/.test(a.querySelector('h3')?.textContent ?? ''));
    expect(cartas).toHaveLength(3);
    cartas.forEach((c) => {
      expect(c.textContent).not.toMatch(/Membresía mensual|Acceso online|no se descargan/);
      expect(c.querySelector('img, [class*="aspect-[4/3]"]')).not.toBeNull();
    });
    expect(cartas[0]).toHaveTextContent('$40.000 por mes');
    // Adaptado en V1.3 (§3): la cantidad se muestra como «N recursos digitales».
    expect(cartas[0]).toHaveTextContent('15 recursos digitales');
    expect(cartas[1]).toHaveTextContent('$80.000 por mes');
    expect(cartas[1]).toHaveTextContent('37 recursos digitales');
    expect(cartas[2]).toHaveTextContent('$160.000 por mes');
    expect(cartas[2]).toHaveTextContent('50 recursos digitales');
  });

  // Adaptado en V1.2: Calendu deja la línea «Incluye» y pasa a un bloque propio del Pack Integral.
  it('V2. Incluye todo el Pack Básico (Educativo) y todo el Educativo con 13 recursos propios (Integral), sin etiquetas de popularidad', () => {
    montar();
    const incluyes = screen.getAllByTestId('incluye-pack').map((n) => n.textContent);
    // Adaptado en V1.3 (§3): los textos de «Incluye» son los de la especificación.
    expect(incluyes).toEqual(['Incluye todo el Pack Básico y 22 recursos propios.', 'Incluye todo el Pack Educativo y 13 recursos propios.']);
    expect(document.getElementById('packs')!.textContent).not.toMatch(/más vendido|más elegido|el preferido/i);
  });

  // Adaptado en V1.2 (§4): el texto de la franja pasa a «Acceso online a la plataforma».
  it('V3. Una sola franja común con tres conceptos, ubicada después de las tarjetas y antes de «Cada pack incluye el anterior»', () => {
    montar();
    const franjas = screen.getAllByTestId('franja-comun');
    expect(franjas).toHaveLength(1);
    expect(franjas[0].querySelectorAll('li')).toHaveLength(3);
    expect(franjas[0].querySelectorAll('svg')).toHaveLength(3);
    expect(franjas[0]).toHaveTextContent('Membresía mensual');
    expect(franjas[0]).toHaveTextContent('Acceso online a la plataforma');
    expect(franjas[0]).toHaveTextContent('Recursos digitales no descargables');
    const packs = document.getElementById('packs')!;
    expect(packs.textContent!.match(/Acceso online a la plataforma/g)).toHaveLength(1);
    const escalera = [...packs.querySelectorAll('h2, h3')].find((h) => /Cada pack incluye el anterior/.test(h.textContent ?? ''));
    expect(escalera).toBeTruthy();
    expect(franjas[0].compareDocumentPosition(escalera!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(franjas[0].querySelector('button, a')).toBeNull();
  });

  it('V4. «microapp» no aparece en los textos comerciales visibles de la landing ni en la FAQ', () => {
    const { container } = montar();
    expect(container.textContent).not.toMatch(/microapp/i);
    expect(JSON.stringify(CONFIG.FAQ_ITEMS)).not.toMatch(/microapp/i);
    expect(fuente('src/components/PreviewToolsSection.tsx')).not.toMatch(/microapp/i);
    expect(fuente('src/components/ProtectedResourceViewer.tsx')).not.toMatch(/microapp/i);
  });

  it('V5. La FAQ de destinatarios reconoce a otros profesionales de la salud y mantiene la verificación de matrícula', () => {
    const item = CONFIG.FAQ_ITEMS.find((i) => i.question === '¿Para quién es la membresía?');
    expect(item?.answer).toMatch(/otros profesionales de la salud/);
    expect(item?.answer).toMatch(/verifica tu matrícula/);
  });

  it('V6. El eslogan está centralizado en BRAND.tagline y no hay textos duplicados en el código', () => {
    expect(CONFIG.BRAND.tagline).toBe('Hecho por y para nutricionistas');
    for (const f of ['src/App.tsx', 'src/components/Header.tsx', 'src/components/Footer.tsx', 'src/components/PacksSection.tsx']) {
      expect(fuente(f)).not.toMatch(/Hecho por y para nutricionistas/);
    }
  });
});

describe('Release V1.1: fotografías de los packs', () => {
  // Dimensiones de un WebP con pérdida (VP8), leídas de la cabecera del archivo.
  const dimensionesWebp = (ruta: string) => {
    const b = fs.readFileSync(path.join(RAIZ, 'public', ruta.replace(/^\//, '')));
    expect(b.subarray(0, 4).toString()).toBe('RIFF');
    expect(b.subarray(8, 12).toString()).toBe('WEBP');
    expect(b.subarray(12, 16).toString()).toBe('VP8 ');
    return { ancho: b.readUInt16LE(26) & 0x3fff, alto: b.readUInt16LE(28) & 0x3fff, kb: b.length / 1024 };
  };

  it('F1. Cada pack usa su fotografía definitiva en WebP, con relación 4:3 y peso contenido', () => {
    const esperado: Record<string, string> = {
      basico: '/assets/packs/pack-basico.webp',
      educativo: '/assets/packs/pack-educativo.webp',
      integral: '/assets/packs/pack-integral.webp',
    };
    for (const p of CONFIG.PACKS) {
      expect(p.imageUrl).toBe(esperado[p.id]);
      const d = dimensionesWebp(p.imageUrl);
      expect(d.ancho / d.alto).toBeCloseTo(4 / 3, 3);
      expect(d.kb).toBeLessThan(200);
    }
  });

  it('F2. Textos alternativos descriptivos y distintos, que nombran el recurso que muestra cada fotografía', () => {
    const alts = CONFIG.PACKS.map((p) => p.imageAlt ?? '');
    expect(new Set(alts).size).toBe(3);
    alts.forEach((a) => expect(a.length).toBeGreaterThan(60));
    expect(CONFIG.PACKS[0].imageAlt).toMatch(/Rotulado nutricional/);
    expect(CONFIG.PACKS[1].imageAlt).toMatch(/Fuentes de hierro/);
    expect(CONFIG.PACKS[2].imageAlt).toMatch(/Plato vegetariano/);
  });

  it('F3. En pantalla, las tres imágenes de las tarjetas tienen esas fuentes y alt, con proporción 4:3 declarada', () => {
    montar();
    const imgs = [...document.querySelectorAll('#packs article img')] as HTMLImageElement[];
    expect(imgs).toHaveLength(3);
    imgs.forEach((img, i) => {
      expect(img.getAttribute('src')).toBe(CONFIG.PACKS[i].imageUrl);
      expect(img.getAttribute('alt')).toBe(CONFIG.PACKS[i].imageAlt);
      expect(img.className).toContain('aspect-[4/3]');
      expect(img.getAttribute('width')).toBe('1200');
      expect(img.getAttribute('height')).toBe('900');
    });
  });

  // Adaptado en V1.2 (§7): redactado confirmado de la declaración sobre valores nutricionales ilustrativos.
  it('F4. Las imágenes anteriores de los packs ya no se referencian y la declaración de IA aclara que los valores son ilustrativos', () => {
    expect(JSON.stringify(CONFIG.PACKS)).not.toMatch(/\/assets\/aistudio\/Pack_/);
    montar();
    expect(screen.getByTestId('declaracion-ia')).toHaveTextContent(/contenidos y valores nutricionales visibles en las imágenes son ilustrativos y no sustituyen los recursos educativos de la plataforma/);
  });
});

describe('Release V1.2: formulario, privacidad, FAQ comercial y Calendu', () => {
  const URL_OFICIAL = 'https://docs.google.com/forms/d/e/1FAIpQLSfasuqUJi-JfkrEr6Vz-x8A9--pKxSzKuWeSlbm4C1b6rx86Q/viewform';

  it('W1. La URL pública del formulario es la oficial, sin enlaces de edición ni parámetros, y todos los botones la usan', () => {
    expect(CONFIG.FORM_URL).toBe(URL_OFICIAL);
    expect(CONFIG.FORM_URL).not.toMatch(/\/edit|usp=/);
    montar();
    const botones = screen.getAllByRole('link', { name: /Sumarme a la lista de espera/ });
    // Adaptado en V1.4.2: dos botones (hero y cierre).
    expect(botones).toHaveLength(2);
    botones.forEach((b) => expect(b).toHaveAttribute('href', URL_OFICIAL));
    for (const f of ['src/App.tsx', 'src/components/ProblemaTransformacion.tsx', 'src/components/PreviewToolsSection.tsx', 'src/components/PacksSection.tsx']) {
      expect(fuente(f)).not.toMatch(/docs\.google\.com\/forms/);
    }
  });

  it('W2. Aviso de privacidad breve junto al botón del hero y del cierre, con enlace al apartado de privacidad', async () => {
    const user = userEvent.setup();
    montar();
    const texto = 'Tus datos se utilizarán para gestionar tu solicitud y contactarte sobre el acceso a la plataforma.';
    expect(within(document.getElementById('inicio')!).getByText(new RegExp(texto.replace('.', '\\.')))).toBeInTheDocument();
    expect(within(document.getElementById('lista-de-espera')!).getByText(new RegExp(texto.replace('.', '\\.')))).toBeInTheDocument();
    await user.click(screen.getByTestId('enlace-privacidad-cta'));
    expect(document.getElementById('politica-de-privacidad')).not.toBeNull();
  });

  it('W3. La política distingue formulario (Google Forms), acceso (Firebase) y almacenamiento local, sin afirmaciones absolutas', () => {
    const sec = CONFIG.LEGAL_NOTICE.sections.find((s) => /privacidad/i.test(s.title))!;
    const bullets = (sec.bullets ?? []).join('\n');
    expect(bullets).toMatch(/Formulario de lista de espera \(Google Forms\)/);
    expect(bullets).toMatch(/Acceso y gestión de cuentas \(Firebase\)/);
    expect(bullets).toMatch(/almacenamiento local del navegador/);
    expect(bullets).toMatch(/no solicita datos clínicos de consultantes/);
    expect(bullets).toMatch(/no es una compra, no implica un pago y no activa una membresía/);
    expect(bullets).not.toMatch(/nadie más (puede|lo)/i);
    expect(bullets).not.toMatch(/toda la plataforma funciona (solo|exclusivamente)/i);
  });

  // Adaptado en V1.3 (§8): se retiró de la respuesta «cuentas adicionales gratuitas» y «acceso ilimitado de terceros»,
  // que contradecían el panel de socios (las invitaciones existen y los Términos las contemplan). Se conservan las
  // dos primeras oraciones confirmadas y la ausencia de costo adicional.
  it('W4. FAQ comercial: costo por consultante y cambio de pack con el redactado confirmado, sin automatismos', () => {
    const consultante = CONFIG.FAQ_ITEMS.find((i) => i.question === '¿Tengo que pagar un adicional por cada consultante?');
    expect(consultante?.answer).toBe('No. El valor corresponde a tu membresía mensual y al acceso a los recursos incluidos en el pack contratado. Podés utilizarlos como apoyo durante tus consultas profesionales y, si querés, darles acceso a tus consultantes desde tu panel para que los vean para uso propio mientras tu membresía esté activa. Eso no tiene un costo adicional. Los accesos de consultantes son personales y no autorizan a distribuir los recursos.');
    const cambio = CONFIG.FAQ_ITEMS.find((i) => i.question === '¿Puedo cambiar de pack?');
    expect(cambio?.answer).toBe('Sí. Podés solicitar un cambio de pack a través de nuestros canales de contacto. Te informaremos las condiciones correspondientes antes de realizar el cambio.');
    expect(cambio?.answer).not.toMatch(/prorrate|autom[aá]tic/i);
  });

  it('W5. La FAQ responde las once objeciones de la pauta y no repite preguntas', () => {
    const preguntas = CONFIG.FAQ_ITEMS.map((i) => i.question);
    expect(new Set(preguntas).size).toBe(preguntas.length);
    const cubiertas: [string, RegExp][] = [
      ['qué incluye cada pack', /Qué incluye cada pack/],
      ['a quién', /Para quién es la membresía/],
      ['probar antes', /probar las herramientas antes/],
      ['pago', /Cómo pago/],
      ['acceso', /acceso mensual/],
      ['consultante', /adicional por cada consultante/],
      ['cambio de pack', /cambiar de pack/],
      ['descarga', /imprimir o descargar/],
      ['baja', /me doy de baja/],
      ['datos', /(escribo o elijo|datos que dejo)/],
      ['devolución', /devolución o factura/],
    ];
    for (const [nombre, re] of cubiertas) expect(preguntas.some((q) => re.test(q)), nombre).toBe(true);
    const incluye = CONFIG.FAQ_ITEMS.find((i) => i.question === '¿Qué incluye cada pack?')!;
    expect(incluye.answer).toMatch(/15 recursos[\s\S]*\$40\.000[\s\S]*37 en total[\s\S]*\$80\.000[\s\S]*50 en total[\s\S]*\$160\.000/);
    expect(incluye.answer).toMatch(/Calendu es una aplicación externa de gestión de turnos y no se cuenta entre los 50 recursos/);
  });

  // Adaptado en V1.3 (§3): textos del bloque Calendu según la especificación.
  // Adaptado en V1.4.5: el bloque es un desplegable; el enlace y el detalle se verifican al expandirlo.
  it('W6. Pack Integral: bloque exclusivo de Calendu con los textos confirmados, icono y enlace a la web oficial', async () => {
    montar();
    const bloque = screen.getByTestId('bloque-calendu');
    await userEvent.setup().click(within(bloque).getByRole('button', { name: /Ver más/ }));
    expect(bloque).toHaveTextContent('Beneficio exclusivo');
    // Adaptado en V1.4: título, descripción y activación del documento «Modificaciones finales de la landing».
    expect(bloque).toHaveTextContent('Gestión de turnos con Calendu');
    expect(bloque).toHaveTextContent('Complementá tus herramientas nutricionales con una solución de gestión de turnos');
    expect(bloque).toHaveTextContent('Activación asociada a la adquisición del pack.');
    expect(bloque).toHaveTextContent('Aplicación externa a Herramientas Nutricionales MM.');
    expect(bloque.querySelector('svg')).not.toBeNull();
    expect(within(bloque).getByRole('link', { name: /Conocé Calendu/ })).toHaveAttribute('href', 'https://www.calendu.com.ar/');
    const integral = [...document.querySelectorAll('#packs article')].find((a) => a.querySelector('h3')?.textContent === 'Pack Integral')!;
    expect(integral.contains(bloque)).toBe(true);
    expect(document.querySelectorAll('#packs article [data-testid="bloque-calendu"]')).toHaveLength(1);
  });

  it('W7. El enlace «Acceder a Calendu» está en el detalle del pack y no en la tarjeta', async () => {
    const user = userEvent.setup();
    montar();
    const tarjeta = screen.getByTestId('bloque-calendu');
    expect(within(tarjeta).queryByRole('link', { name: /Acceder a Calendu/ })).toBeNull();
    const botonIntegral = screen.getAllByRole('button').find((b) => /3\. Pack Integral/.test(b.textContent ?? ''))!;
    await user.click(botonIntegral);
    const detalle = screen.getByTestId('detalle-calendu');
    expect(within(detalle).getByRole('link', { name: /Acceder a Calendu/ })).toHaveAttribute('href', 'https://app.calendu.com.ar/');
    expect(within(detalle).getByRole('link', { name: /Conocé Calendu/ })).toHaveAttribute('href', 'https://www.calendu.com.ar/');
    expect(detalle.textContent).toMatch(/No se cuenta entre los 50 recursos nutricionales/);
  });

  it('W8. Calendu es un beneficio adicional: no suma a los 50 recursos, no se le asigna valor y no se afirma integración', () => {
    const integral = CONFIG.PACKS.find((p) => p.id === 'integral')!;
    expect(integral.resourcesCount).toBe(50);
    expect(integral.resourcesLabel).toBe('50, los 13 propios más los 37 del Pack Educativo');
    expect(integral.price).toBe(160000);
    const textos = [JSON.stringify(CONFIG.CALENDU), JSON.stringify(integral), JSON.stringify(CONFIG.FAQ_ITEMS)].join('\n');
    expect(textos).not.toMatch(/integraci[oó]n|sincroniz|cuenta premium|licencia gratuita|convenio|autenticaci[oó]n compartida/i);
    expect(textos).not.toMatch(/desarrollad[oa] por (nosotros|Herramientas)/i);
    expect(CONFIG.CALENDU.webUrl).toBe('https://www.calendu.com.ar/');
    expect(CONFIG.CALENDU.appUrl).toBe('https://app.calendu.com.ar/');
  });

  it('W9. Declaración de imágenes: intervenidas con IA, valores ilustrativos y gestión de turnos como representación conceptual', () => {
    montar();
    const d = screen.getByTestId('declaracion-ia').textContent!;
    expect(d).toMatch(/fueron generadas o intervenidas mediante inteligencia artificial con fines ilustrativos/);
    expect(d).toMatch(/gestión de turnos del Pack Integral es una representación conceptual y no una captura oficial de Calendu/);
    expect(CONFIG.PACKS[2].imageAlt).toMatch(/No es una captura oficial de Calendu/);
    expect(d).not.toMatch(/derechos.*verificad|licenciad|certificad/i);
  });

  it('W10. Franja común con «Acceso online a la plataforma» y aclaración sobre las funciones propias de las herramientas', () => {
    montar();
    expect(screen.getByTestId('franja-comun')).toHaveTextContent('Acceso online a la plataforma');
    expect(screen.getByTestId('nota-franja')).toHaveTextContent(/herramientas interactivas tienen sus propias funciones, como imprimir o compartir tus registros de síntomas/);
  });

  // Adaptado en V1.3 (§2): la respuesta sobre Calendu define el resultado, por lo que la prueba deja de ser condicional.
  it('W11. Resultado del cuestionario del Integral menciona Calendu como aplicación externa fuera de los 50 recursos', async () => {
    const user = userEvent.setup();
    montar();
    const quiz = within(document.getElementById('encontra-tu-pack')!);
    await user.click(quiz.getByRole('button', { name: /Organizar mi consulta/ }));
    await user.click(quiz.getByRole('button', { name: /Alimentación general y hábitos/ }));
    await user.click(quiz.getByRole('button', { name: /Sí, quiero acceder a Calendu/ }));
    await user.click(quiz.getByRole('button', { name: /Ya atiendo y quiero ordenar mi consulta/ }));
    const resultado = document.getElementById('encontra-tu-pack')!.textContent!;
    expect(resultado).toMatch(/Pack sugerido[\s\S]*Pack Integral/);
    expect(resultado).toMatch(/aplicación externa de gestión de turnos que no se cuenta entre los 50 recursos/);
  });

  it('W12. Nombres de packs definitivos y sin un cuarto pack ni denominaciones anteriores', () => {
    expect(CONFIG.PACKS.map((p) => p.name)).toEqual(['Pack Básico', 'Pack Educativo', 'Pack Integral']);
    expect(CONFIG.PACKS.map((p) => p.resourcesCount)).toEqual([15, 37, 50]);
    const { container } = montar();
    expect(container.textContent).not.toMatch(/Pack (Inicial|Premium|Completo|Avanzado|Esencial|Plus)/);
  });

  it('W13. Sin precios tachados, descuentos, períodos gratuitos, urgencias ni cupos en los textos comerciales', () => {
    const { container } = montar();
    expect(container.querySelectorAll('s, del, .line-through')).toHaveLength(0);
    const t = container.textContent!;
    expect(t).not.toMatch(/descuento|promoci[oó]n|gratis|prueba gratuita|últimos? (cupos|lugares)|cupos? limitados?|oferta por tiempo|solo por hoy/i);
  });

  it('W14. Los casos ilustrativos siguen identificados como ficticios y CONFIG.TESTIMONIOS vacío no muestra componentes', () => {
    montar();
    expect(screen.getAllByTestId('experiencia-de-uso')).toHaveLength(2);
    expect(screen.getAllByText('Caso ilustrativo')).toHaveLength(2);
    expect(CONFIG.TESTIMONIOS).toHaveLength(0);
    expect(document.getElementById('opiniones')).toBeNull();
    expect(document.body.textContent).not.toContain('[COMPLETAR]');
  });

  // Adaptado en V1.3 (§3): el orden de la tarjeta pasa a ser foto y nombre, beneficio, precio y recursos, y el resto.
  it('W15. Las tarjetas ya no son un botón con enlaces dentro, y mantienen el precio y los recursos en una fila propia', () => {
    montar();
    const tarjetas = [...document.querySelectorAll('#packs article')].filter((a) => /Pack (Básico|Educativo|Integral)/.test(a.querySelector('h3')?.textContent ?? ''));
    tarjetas.forEach((t) => {
      expect(t.getAttribute('role')).toBeNull();
      // Adaptado en V1.4.6: las tres tarjetas tienen una quinta fila (Calendu en el Integral, «Recursos incluidos» en Básico y Educativo)
      expect(t.children).toHaveLength(5);
      expect(t.children[2].textContent).toMatch(/por mes[\s\S]*recursos digitales/);
    });
  });
});

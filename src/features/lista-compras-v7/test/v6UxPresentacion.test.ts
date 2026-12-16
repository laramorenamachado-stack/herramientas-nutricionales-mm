import { afterEach, describe, expect, it, vi } from 'vitest';

// Escenario del despliegue actual: catálogo y variantes Sin TACC encendidos, etiquetas nuevas apagadas (modo transitorio).
vi.mock('../config/flags', () => ({
  MOSTRAR_CANTIDADES_EN_DETALLE: false,
  MOSTRAR_CANTIDADES_EN_LISTA: false,
  MOSTRAR_COPIAR_PENDIENTES: false,
  MOSTRAR_MARCAS_REFERENCIA: false,
  MOSTRAR_NUTRICION_EN_DETALLE: false,
  USAR_CATALOGO_REVISION: true,
  MOSTRAR_ETIQUETAS_NUEVAS: false,
  USAR_VARIANTES_SIN_TACC: true,
  USAR_FOTOS_NUEVAS: false,
  PORCIONES_POR_PREPARACION: 1,
}));

import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import { obtenerEtiquetasMarcas } from '../data/datosNutricion';
import { obtenerVariantesActivas } from '../data/variantes';
import { evaluarPreparacion } from '../lib/etiquetas';
import {
  construirPautas,
  FRASES_PAUTAS,
  PAUTAS_APROBADAS,
} from '../lib/pautas';
import {
  estadoVisible,
  mostrarMarcaSustituto,
  nombreEfectivoPreparacion,
  nombreIndicaSinTACC,
  normalizarNombreVariante,
} from '../lib/presentacion';
import { AVISO_SIN_TACC_V6 } from '../data/v6/procedimientosV6';
import type { Enfoque } from '../types';

const SIN_TACC: Enfoque[] = ['Sin TACC'];
const CATALOGO = obtenerCatalogoActivo();
const VARIANTES = obtenerVariantesActivas().filter((v) => v.tipo === 'sin_tacc');
const CODIGOS_VARIANTES = ['D1', 'D2', 'D3', 'D4', 'D13', 'D15', 'D16', 'A3', 'A9', 'A10', 'M1', 'M2', 'M14', 'M16', 'C3'];

const contarSinTACC = (texto: string) => (texto.match(/sin\s+tacc/gi) ?? []).length;

// Parte un texto en cláusulas comparables: minúsculas, sin puntos finales, separadas por punto o punto y coma.
function clausulas(texto: string): string[] {
  return texto
    .split(/[.;]\s*/)
    .map((c) => c.trim().toLowerCase())
    .filter(Boolean);
}

describe('V6 UX04 y UX05: nombres coherentes y sin duplicaciones Sin TACC', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('X1. Hay exactamente 15 variantes Sin TACC y el catálogo conserva sus 71 preparaciones con códigos únicos', () => {
    expect(VARIANTES.map((v) => v.codigoBase).sort()).toEqual([...CODIGOS_VARIANTES].sort());
    expect(CATALOGO).toHaveLength(71);
    expect(new Set(CATALOGO.map((p) => p.codigo)).size).toBe(71);
  });

  it('X2. mostrarMarcaSustituto no agrega "(sin TACC)" cuando el nombre del alimento ya lo dice', () => {
    expect(mostrarMarcaSustituto({ nombre: 'Pan sin TACC', esSustitutoSinTACC: true })).toBe(false);
    expect(mostrarMarcaSustituto({ nombre: 'Tortilla sin TACC', esSustitutoSinTACC: true })).toBe(false);
    expect(mostrarMarcaSustituto({ nombre: 'Masa de tarta sin TACC', esSustitutoSinTACC: true })).toBe(false);
    expect(mostrarMarcaSustituto({ nombre: 'Granola sin TACC', esSustitutoSinTACC: true })).toBe(false);
    // Conserva la información de adaptación cuando el nombre no la dice
    expect(mostrarMarcaSustituto({ nombre: 'Harina de arroz', esSustitutoSinTACC: true })).toBe(true);
    expect(mostrarMarcaSustituto({ nombre: 'Quinoa pop', esSustitutoSinTACC: true })).toBe(true);
    // Un alimento que no es sustituto nunca lleva la marca
    expect(mostrarMarcaSustituto({ nombre: 'Huevo', esSustitutoSinTACC: false })).toBe(false);
    expect(nombreIndicaSinTACC('Pan SIN TACC')).toBe(true);
    expect(nombreIndicaSinTACC('Pan integral')).toBe(false);
  });

  it('X3. normalizarNombreVariante quita el sufijo solo cuando el cuerpo del nombre ya dice sin TACC', () => {
    expect(
      normalizarNombreVariante('Tostadas de pan sin TACC con ricota, espinaca y huevo (variante sin TACC)')
    ).toBe('Tostadas de pan sin TACC con ricota, espinaca y huevo');
    expect(normalizarNombreVariante('Tostadas sin TACC con hummus y tomate (variante sin TACC)')).toBe(
      'Tostadas sin TACC con hummus y tomate'
    );
    // El sufijo se conserva si es la única señal de la adaptación
    expect(normalizarNombreVariante('Wrap relleno de huevo, queso y espinaca (variante sin TACC)')).toBe(
      'Wrap relleno de huevo, queso y espinaca (variante sin TACC)'
    );
    // Sin sufijo no cambia nada
    expect(normalizarNombreVariante('Revuelto de zapallitos con queso y dos rodajas de pan sin TACC')).toBe(
      'Revuelto de zapallitos con queso y dos rodajas de pan sin TACC'
    );
    expect(normalizarNombreVariante('Bowl de yogur con granola')).toBe('Bowl de yogur con granola');
  });

  it('X4. UX05. El ejemplo aprobado: D3 con Sin TACC se llama "Tostadas de pan sin TACC con ricota, espinaca y huevo"', () => {
    const d3 = CATALOGO.find((p) => p.codigo === 'D3')!;
    expect(nombreEfectivoPreparacion(d3, SIN_TACC)).toBe(
      'Tostadas de pan sin TACC con ricota, espinaca y huevo'
    );
    // Sin elegir Sin TACC se conserva el nombre base y el código no cambia
    expect(nombreEfectivoPreparacion(d3, [])).toBe(d3.nombre);
    expect(d3.codigo).toBe('D3');
  });

  it('X5. Las 15 variantes: el nombre mostrado coincide con los ingredientes efectivos y no repite sin TACC', () => {
    for (const codigo of CODIGOS_VARIANTES) {
      const prep = CATALOGO.find((p) => p.codigo === codigo)!;
      const base = evaluarPreparacion(prep, []).alimentosEfectivos;
      const efectiva = evaluarPreparacion(prep, SIN_TACC);
      expect(efectiva.usaVariante, codigo).toBe(true);

      const nombre = nombreEfectivoPreparacion(prep, SIN_TACC);
      const minusculas = nombre.toLowerCase();

      // Ningún ingrediente que la variante reemplazó puede seguir nombrado en el título
      const reemplazados = base.filter((a) => !efectiva.alimentosEfectivos.includes(a));
      expect(reemplazados.length, `${codigo} reemplaza algún ingrediente`).toBeGreaterThan(0);
      for (const a of reemplazados) {
        // "Granola" puede seguir en el título si el ingrediente efectivo es "Granola sin TACC"
        const loExtiendeUnEfectivo = efectiva.alimentosEfectivos.some((e) =>
          e.toLowerCase().includes(a.toLowerCase())
        );
        if (loExtiendeUnEfectivo) continue;
        expect(minusculas, `${codigo}: el nombre menciona ${a}`).not.toContain(a.toLowerCase());
      }
      // Los términos de los reemplazados que suelen aparecer sueltos tampoco quedan
      if (!efectiva.alimentosEfectivos.includes('Avena')) expect(minusculas, codigo).not.toContain('avena');
      if (!efectiva.alimentosEfectivos.some((a) => /integral/i.test(a))) {
        expect(minusculas, `${codigo}: dice integral sin ingredientes integrales`).not.toContain('integral');
      }

      // La adaptación se indica una sola vez
      expect(contarSinTACC(nombre), codigo).toBe(1);
      expect(nombre, codigo).not.toMatch(/\(sin TACC\)/i);
    }
  });

  it('X6. Un nombre que ya dice sin TACC en el cuerpo nunca conserva el sufijo "(variante sin TACC)"', () => {
    for (const codigo of ['D3', 'D13', 'D15', 'A3', 'M14', 'A9']) {
      const prep = CATALOGO.find((p) => p.codigo === codigo)!;
      expect(nombreEfectivoPreparacion(prep, SIN_TACC), codigo).not.toMatch(/variante/i);
    }
    // Y los que no lo dicen en el cuerpo conservan el sufijo, que es la única señal de adaptación
    for (const codigo of ['D1', 'D2', 'A10', 'M1', 'C3', 'D4', 'D16', 'M2', 'M16']) {
      const prep = CATALOGO.find((p) => p.codigo === codigo)!;
      expect(nombreEfectivoPreparacion(prep, SIN_TACC), codigo).toMatch(/\(variante sin TACC\)$/);
    }
  });

  it('X7. Las preparaciones sin variante conservan su nombre aunque se elija Sin TACC', () => {
    for (const prep of CATALOGO) {
      if (CODIGOS_VARIANTES.includes(prep.codigo)) continue;
      expect(nombreEfectivoPreparacion(prep, SIN_TACC), prep.codigo).toBe(prep.nombre);
    }
  });

  it('X8. El conjunto de alimentos de la lista de ingredientes coincide con los efectivos, sin duplicados, en las 71 preparaciones', () => {
    for (const prep of CATALOGO) {
      for (const enfoques of [[], SIN_TACC] as Enfoque[][]) {
        const { alimentosEfectivos } = evaluarPreparacion(prep, enfoques);
        expect(new Set(alimentosEfectivos).size, `${prep.codigo} duplica ingredientes`).toBe(
          alimentosEfectivos.length
        );
      }
    }
  });

  it('X9. estadoVisible solo muestra crudo, cocido o seco', () => {
    expect(estadoVisible('crudo')).toBe('crudo');
    expect(estadoVisible('cocido')).toBe('cocido');
    expect(estadoVisible('seco')).toBe('seco');
    expect(estadoVisible('no_aplica')).toBeNull();
  });
});

describe('V6 UX03: etiquetas sin "Por confirmar" y sin presentar condicionales como aptas', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../config/flags');
  });

  it('Y1. En el modo transitorio "Sin TACC" aparece solo en preparaciones aptas y "Adaptable a Sin TACC" solo en condicionales con Sin TACC elegido', () => {
    let aptas = 0;
    let condicionales = 0;
    for (const prep of CATALOGO) {
      for (const enfoques of [[], SIN_TACC] as Enfoque[][]) {
        const aptitud = evaluarPreparacion(prep, enfoques).aptitudSinTACC;
        const etiquetas = obtenerEtiquetasMarcas(prep, enfoques);
        const clave = `${prep.codigo} ${enfoques.join(',') || 'sin enfoque'}`;

        expect(etiquetas.includes('Sin TACC'), clave).toBe(aptitud === 'apto');
        expect(etiquetas.includes('Adaptable a Sin TACC'), clave).toBe(
          enfoques.includes('Sin TACC') && aptitud === 'condicional'
        );
        // Nunca las dos a la vez ni "Sin TACC" en una preparación no apta
        expect(etiquetas.includes('Sin TACC') && etiquetas.includes('Adaptable a Sin TACC'), clave).toBe(false);
        if (aptitud === 'no_apto') {
          expect(etiquetas.some((e) => /Sin TACC/.test(e)), clave).toBe(false);
        }
        if (aptitud === 'apto') aptas += 1;
        if (aptitud === 'condicional' && enfoques.length > 0) condicionales += 1;
      }
    }
    // El control no es vacío: hay aptas y condicionales en el catálogo
    expect(aptas).toBeGreaterThan(0);
    expect(condicionales).toBeGreaterThan(0);
  });

  it('Y2. Ninguna etiqueta pública usa "Por confirmar" ni "Vegetariana"', () => {
    const permitidas = new Set(['Proteico', 'Sin TACC', 'Adaptable a Sin TACC', 'Vegetariano']);
    for (const prep of CATALOGO) {
      for (const enfoques of [[], SIN_TACC] as Enfoque[][]) {
        for (const etiqueta of obtenerEtiquetasMarcas(prep, enfoques)) {
          expect(permitidas.has(etiqueta), `${prep.codigo}: ${etiqueta}`).toBe(true);
        }
      }
    }
  });

  it('Y3. Con MOSTRAR_ETIQUETAS_NUEVAS encendida las etiquetas siguen las mismas reglas estrictas y el umbral de 25 g', async () => {
    vi.resetModules();
    vi.doMock('../config/flags', () => ({
      MOSTRAR_CANTIDADES_EN_DETALLE: false,
      MOSTRAR_CANTIDADES_EN_LISTA: false,
      MOSTRAR_COPIAR_PENDIENTES: false,
      MOSTRAR_MARCAS_REFERENCIA: false,
      MOSTRAR_NUTRICION_EN_DETALLE: false,
      USAR_CATALOGO_REVISION: true,
      MOSTRAR_ETIQUETAS_NUEVAS: true,
      USAR_VARIANTES_SIN_TACC: true,
      USAR_FOTOS_NUEVAS: false,
      PORCIONES_POR_PREPARACION: 1,
    }));
    const { obtenerCatalogoActivo: catalogo } = await import('../data/catalogoRevision');
    const { obtenerEtiquetasMarcas: etiquetasEstrictas } = await import('../data/datosNutricion');
    const { evaluarPreparacion: evaluar } = await import('../lib/etiquetas');
    for (const prep of catalogo()) {
      for (const enfoques of [[], SIN_TACC] as Enfoque[][]) {
        const ev = evaluar(prep, enfoques);
        const etiquetas = etiquetasEstrictas(prep, enfoques);
        const clave = `${prep.codigo} ${enfoques.join(',') || 'sin enfoque'}`;
        expect(etiquetas.includes('Proteico'), clave).toBe(ev.proteico === 'si');
        // UX-10. «Sin TACC» si los ingredientes efectivos no contienen gluten (apto o condicional). «Adaptable a Sin TACC» si contienen gluten
        // y existe una variante Sin TACC aprobada que no lo contiene.
        const conVariante = evaluar(prep, [...enfoques.filter((e) => e !== 'Sin TACC'), 'Sin TACC']);
        expect(etiquetas.includes('Sin TACC'), clave).toBe(ev.aptitudSinTACC !== 'no_apto');
        expect(etiquetas.includes('Adaptable a Sin TACC'), clave).toBe(
          ev.aptitudSinTACC === 'no_apto' && !ev.usaVariante && conVariante.usaVariante && conVariante.aptitudSinTACC !== 'no_apto'
        );
        expect(etiquetas.includes('Vegetariano'), clave).toBe(ev.vegetariano === 'si');
        expect(etiquetas.some((e) => /confirmar|Vegetariana/.test(e)), clave).toBe(false);
      }
    }
  });
});

describe('V6 UX02: pautas de higiene y seguridad en cinco bloques breves', () => {
  const MAXIMA = {
    alimentos: ['Pollo', 'Porotos colorados', 'Lentejas', 'Espinaca', 'Tomate'],
    hayFrutasOVerduras: true,
    textoPasos: 'Cociná el pollo hasta alcanzar 74 °C en el centro.',
    sinTACCAplica: true,
    cantidadesVisibles: true,
  };
  const TITULOS = [
    'Higiene personal y de utensilios',
    'Lavado de alimentos',
    'Prevención de la contaminación cruzada',
    'Cocción segura',
    'Conservación y recalentamiento',
  ];

  it('Z1. Una preparación con carne cruda, legumbres, verduras y Sin TACC muestra los cinco bloques en orden y con su ícono', () => {
    const { bloques } = construirPautas(MAXIMA);
    expect(bloques.map((b) => b.titulo)).toEqual(TITULOS);
    expect(bloques.map((b) => b.icono)).toEqual(['manos', 'lavado', 'cruzada', 'coccion', 'conservacion']);
    for (const b of bloques) expect(b.lineas.length).toBeGreaterThan(0);
  });

  it('Z2. Conserva cada indicación aprobada: toda cláusula de PAUTAS_GENERALES_V6 y del aviso Sin TACC aparece en algún bloque o aclaración', () => {
    const { bloques, aclaraciones } = construirPautas(MAXIMA);
    const mostradas = new Set(clausulas([...bloques.flatMap((b) => b.lineas), ...aclaraciones].join(' ')));
    for (const c of clausulas(PAUTAS_APROBADAS)) {
      expect(mostradas.has(c), `Falta la indicación aprobada: ${c}`).toBe(true);
    }
    // De la advertencia Sin TACC aprobada, la frase sobre certificación se reemplazó por la nota breve de la variante
    // y la verificación de sello y registro se informa en el selector de enfoques. Se conservan las dos pautas de contaminación cruzada.
    const aprobadasSinTacc = clausulas(AVISO_SIN_TACC_V6).filter((c) => !c.startsWith('la adaptación es condicional'));
    expect(aprobadasSinTacc).toHaveLength(3);
    const deSello = aprobadasSinTacc.filter((c) => c.startsWith('verificá sello oficial'));
    expect(deSello).toHaveLength(1);
    expect(mostradas.has(deSello[0]), 'El aviso de sello no debe repetirse en las pautas').toBe(false);
    for (const c of aprobadasSinTacc.filter((c) => !deSello.includes(c))) {
      expect(mostradas.has(c), `Falta la advertencia Sin TACC: ${c}`).toBe(true);
    }
  });

  it('Z3. No altera temperaturas, tiempos ni reglas de legumbres', () => {
    const texto = construirPautas(MAXIMA)
      .bloques.flatMap((b) => b.lineas)
      .join(' ');
    expect(texto).toContain('74 °C');
    expect(texto).toContain('2 horas');
    expect(texto).toContain('1 hora si el ambiente supera 32 °C');
    expect(texto).toContain('al menos 30 minutos');
    expect(texto).toContain('No uses solo cocción lenta');
    expect(texto).toContain('Para legumbres secas seguí el envase');
  });

  it('Z4. Las indicaciones condicionales solo aparecen cuando la preparación las necesita', () => {
    const minima = construirPautas({
      alimentos: ['Tomate', 'Lechuga'],
      hayFrutasOVerduras: true,
      textoPasos: 'Cortá y mezclá.',
      sinTACCAplica: false,
      cantidadesVisibles: false,
    });
    const textoMinimo = minima.bloques.flatMap((b) => b.lineas).join(' ');
    expect(minima.bloques.map((b) => b.titulo)).toEqual([
      'Higiene personal y de utensilios',
      'Lavado de alimentos',
      'Prevención de la contaminación cruzada',
      'Conservación y recalentamiento',
    ]);
    expect(textoMinimo).not.toContain(FRASES_PAUTAS.carnesCrudas);
    expect(textoMinimo).not.toMatch(/legumbres|porotos/);
    expect(textoMinimo).not.toMatch(/sello oficial|gluten/);
    expect(minima.aclaraciones).toEqual([]);

    const conCantidades = construirPautas({ ...MAXIMA, alimentos: ['Tomate'], cantidadesVisibles: true });
    expect(conCantidades.aclaraciones).toHaveLength(2);
    const sinPorotos = construirPautas({ ...MAXIMA, alimentos: ['Lentejas'] })
      .bloques.flatMap((b) => b.lineas)
      .join(' ');
    expect(sinPorotos).toContain('legumbres secas');
    expect(sinPorotos).not.toContain('porotos colorados');
  });

  it('Z5. Bloques breves: líneas cortas, sin repetir frases entre bloques', () => {
    const { bloques } = construirPautas(MAXIMA);
    const todas = bloques.flatMap((b) => b.lineas);
    expect(new Set(todas).size).toBe(todas.length);
    for (const linea of todas) expect(linea.length).toBeLessThanOrEqual(200);
    for (const b of bloques) expect(b.lineas.length).toBeLessThanOrEqual(4);
  });
});

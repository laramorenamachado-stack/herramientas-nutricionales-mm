import fs from 'fs';
import path from 'path';
import { createElement } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FlujoCocinar } from '../components/FlujoCocinar';
import { FlujoPlanificar } from '../components/FlujoPlanificar';
import { PanelDetallePreparacion } from '../components/PanelDetallePreparacion';
import { PantallaInicio } from '../components/PantallaInicio';
import { PantallaMiLista } from '../components/PantallaMiLista';
import * as flags from '../config/flags';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import {
  ALIMENTOS,
  PREPARACIONES,
  obtenerAlimentosActivos,
} from '../data/datosNutricion';
import { VARIANTES } from '../data/variantes';
import { textoPendientes } from '../lib/pendientes';
import { resolverVariante } from '../lib/variantes';
import type { ItemLista, Preparacion, VariantePreparacion } from '../types';

// Escenario explícito de esta prueba: todas las banderas apagadas (estado base anterior a V6).
// Así el resultado no depende de la activación progresiva de src/config/flags.ts.
// El estado real de despliegue se valida en configuracionDespliegue.test.ts.
vi.mock('../config/flags', async () => (await import('./helpers/banderas')).FLAGS_TODAS_APAGADAS);

function listarArchivosRecursivo(dir: string): string[] {
  const entradas = fs.readdirSync(dir, { withFileTypes: true });
  const resultado: string[] = [];
  for (const entrada of entradas) {
    const rutaCompleta = path.join(dir, entrada.name);
    if (entrada.isDirectory()) {
      resultado.push(...listarArchivosRecursivo(rutaCompleta));
    } else if (entrada.isFile()) {
      resultado.push(rutaCompleta);
    }
  }
  return resultado;
}

describe('reglas estructurales, pendientes, variantes y carpeta pública', () => {
  it('21. textoPendientes copia una lista plana sin categorías ni cantidades, en el orden de la lista, y omite los alimentos tildados', () => {
    const lista: ItemLista[] = [
      {
        nombre: 'Huevo',
        categoria: 'Carnes y huevos',
        estado: 'comprar',
        comidas: ['Desayuno'],
        cantidad: 2,
        unidad: 'u',
      },
      {
        nombre: 'Espinaca',
        categoria: 'Frutas y verduras',
        estado: 'comprar',
        comidas: ['Desayuno'],
        cantidad: 150,
        unidad: 'g',
      },
      {
        nombre: 'Tomate',
        categoria: 'Frutas y verduras',
        estado: 'tengo',
        comidas: ['Almuerzo'],
      },
      {
        nombre: 'Alimento no catalogado',
        categoria: 'Sin clasificar',
        estado: 'comprar',
        comidas: [],
      },
    ];

    const texto = textoPendientes(lista);
    expect(texto).toBe(
      ['- Huevo', '- Espinaca', '- Alimento no catalogado'].join('\n')
    );
    expect(texto).not.toContain('Tomate');
    expect(texto).not.toMatch(/\d/);
    expect(texto).not.toMatch(/Frutas y verduras|Carnes y huevos|no reconocidos/);
  });

  it('22. resolverVariante usa validada o aprobacionCulinaria true, devuelve base si falta o no está aprobada y no muta entradas', () => {
    const base: Preparacion = {
      codigo: 'FIXTURE_D3',
      comida: 'Desayuno',
      nombre: 'FIXTURE Base',
      marcas: ['proteico'],
      alimentos: ['Pan integral', 'Huevo'],
    };

    const variantesSinAprobar: VariantePreparacion[] = [
      {
        codigoBase: 'FIXTURE_D3',
        tipo: 'sin_tacc',
        alimentos: ['Pan sin TACC', 'Huevo'],
        estado: 'pendiente_validacion',
        aprobacionCulinaria: false,
      },
    ];

    const snapBase = JSON.stringify(base);
    const snapSinAprobar = JSON.stringify(variantesSinAprobar);

    const resSinAprobar = resolverVariante(base, 'sin_tacc', variantesSinAprobar);
    expect(resSinAprobar).toEqual({
      esVariante: false,
      codigoBase: 'FIXTURE_D3',
      alimentos: ['Pan integral', 'Huevo'],
    });
    expect(resSinAprobar.alimentos).not.toBe(base.alimentos);

    const resSinVariante = resolverVariante(base, 'sin_tacc', []);
    expect(resSinVariante.esVariante).toBe(false);
    expect(resSinVariante.alimentos).toEqual(['Pan integral', 'Huevo']);

    const variantesAprobacionCulinaria: VariantePreparacion[] = [
      {
        codigoBase: 'FIXTURE_D3',
        tipo: 'sin_tacc',
        alimentos: ['Pan sin TACC', 'Huevo'],
        ingredientes: [
          {
            alimento: 'Pan sin TACC',
            cantidad: 60,
            unidad: 'g',
            estado: 'no_aplica',
          },
        ],
        estado: 'pendiente_validacion',
        aprobacionCulinaria: true,
      },
    ];
    const snapAprobacionCulinaria = JSON.stringify(variantesAprobacionCulinaria);

    const resCulinaria = resolverVariante(
      base,
      'sin_tacc',
      variantesAprobacionCulinaria
    );
    expect(resCulinaria.esVariante).toBe(true);
    expect(resCulinaria.alimentos).toEqual(['Pan sin TACC', 'Huevo']);
    expect(resCulinaria.alimentos).not.toBe(
      variantesAprobacionCulinaria[0].alimentos
    );
    expect(resCulinaria.ingredientes?.[0]).not.toBe(
      variantesAprobacionCulinaria[0].ingredientes?.[0]
    );

    const variantesValidadas: VariantePreparacion[] = [
      {
        codigoBase: 'FIXTURE_D3',
        tipo: 'sin_tacc',
        alimentos: ['Pan sin TACC', 'Huevo'],
        ingredientes: [
          {
            alimento: 'Pan sin TACC',
            cantidad: 60,
            unidad: 'g',
            estado: 'no_aplica',
          },
        ],
        estado: 'validada',
      },
    ];
    const snapValidadas = JSON.stringify(variantesValidadas);

    const resValidada = resolverVariante(base, 'sin_tacc', variantesValidadas);
    expect(resValidada.esVariante).toBe(true);
    expect(resValidada.alimentos).toEqual(['Pan sin TACC', 'Huevo']);

    expect(JSON.stringify(base)).toBe(snapBase);
    expect(JSON.stringify(variantesSinAprobar)).toBe(snapSinAprobar);
    expect(JSON.stringify(variantesAprobacionCulinaria)).toBe(
      snapAprobacionCulinaria
    );
    expect(JSON.stringify(variantesValidadas)).toBe(snapValidadas);
  });

  it('23. Ningún componente importa escalarPorComensales y flags.ts no exporta MOSTRAR_SELECTOR_COMENSALES', () => {
    expect('MOSTRAR_SELECTOR_COMENSALES' in flags).toBe(false);

    const raiz = path.resolve(import.meta.dirname, '..');
    const componentes = listarArchivosRecursivo(path.join(raiz, 'components'));
    const archivosUi = [...componentes, path.join(raiz, 'App.tsx')];

    for (const archivo of archivosUi) {
      const contenido = fs.readFileSync(archivo, 'utf8');
      expect(contenido).not.toContain('escalarPorComensales');
    }
  });

  it('24. public contiene solo archivos .webp', () => {
    // En la plataforma, public/ contiene también las imágenes y documentos de la página. Se verifican las carpetas de fotos de V7:
    // las 12 fotos de V6 en public/assets/aistudio (foto-*.webp), y 71 fotos base más 10 de variantes Sin TACC en public/assets/fotos.
    const publicDir = path.resolve(import.meta.dirname, '../../../../public');
    const fotosV7 = listarArchivosRecursivo(path.join(publicDir, 'assets/fotos'));
    const fotosV6 = fs
      .readdirSync(path.join(publicDir, 'assets/aistudio'))
      .filter((nombre) => /^foto-.*\.webp$/.test(nombre))
      .map((nombre) => path.join(publicDir, 'assets/aistudio', nombre));
    const archivos = [...fotosV6, ...fotosV7];
    expect(archivos).toHaveLength(12 + 71 + 10);
    for (const archivo of archivos) {
      expect(path.extname(archivo).toLowerCase()).toBe('.webp');
    }
  });

  it('33. Estado base con todas las banderas forzadas en false: 39 preparaciones y 68 alimentos activos, y componentes sin elementos nuevos salvo el selector', () => {
    expect(flags.MOSTRAR_CANTIDADES_EN_DETALLE).toBe(false);
    expect(flags.MOSTRAR_CANTIDADES_EN_LISTA).toBe(false);
    expect(flags.MOSTRAR_COPIAR_PENDIENTES).toBe(false);
    expect(flags.MOSTRAR_MARCAS_REFERENCIA).toBe(false);
    expect(flags.MOSTRAR_NUTRICION_EN_DETALLE).toBe(false);
    expect(flags.USAR_CATALOGO_REVISION).toBe(false);
    expect(flags.MOSTRAR_ETIQUETAS_NUEVAS).toBe(false);
    expect(flags.USAR_VARIANTES_SIN_TACC).toBe(false);
    expect(flags.USAR_FOTOS_NUEVAS).toBe(false);
    expect(flags.PORCIONES_POR_PREPARACION).toBe(1);

    expect(VARIANTES).toEqual([]);
    const catalogoActivo = obtenerCatalogoActivo();
    expect(catalogoActivo).toHaveLength(39);
    expect(catalogoActivo).toEqual(PREPARACIONES);

    const alimentosActivos = obtenerAlimentosActivos();
    expect(alimentosActivos).toHaveLength(68);
    expect(alimentosActivos).toEqual(ALIMENTOS);

    const noop = () => {};

    const inicio = render(
      createElement(PantallaInicio, {
        onIrPlanificar: noop,
        onIrCocinar: noop,
        onIrLista: noop,
        totalLista: 0,
        pendientesLista: 0,
      })
    );
    inicio.unmount();

    const planificar1 = render(
      createElement(FlujoPlanificar, {
        etapa: 1,
        onCambiarEtapa: noop,
        enfoques: ['Sin TACC'],
        onCambiarEnfoques: noop,
        comidasElegidas: ['Desayuno'],
        onCambiarComidas: noop,
        preparacionesElegidas: ['D1'],
        onCambiarPreparaciones: noop,
        onGenerarLista: noop,
        onVolverInicio: noop,
      })
    );
    expect(screen.getByText('Sin enfoque específico')).toBeInTheDocument();
    expect(screen.getByText('Información importante')).toBeInTheDocument();
    planificar1.unmount();

    const planificar3 = render(
      createElement(FlujoPlanificar, {
        etapa: 3,
        onCambiarEtapa: noop,
        enfoques: ['Sin TACC'],
        onCambiarEnfoques: noop,
        comidasElegidas: ['Desayuno'],
        onCambiarComidas: noop,
        preparacionesElegidas: ['D1'],
        onCambiarPreparaciones: noop,
        onGenerarLista: noop,
        onVolverInicio: noop,
      })
    );
    expect(screen.queryByText('Adaptable a Sin TACC')).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Verificá los productos envasados antes de comprar/)
    ).not.toBeInTheDocument();
    planificar3.unmount();

    const cocinar2 = render(
      createElement(FlujoCocinar, {
        paso: 2,
        onCambiarPaso: noop,
        enfoques: [],
        onCambiarEnfoques: noop,
        alimentosEnCasa: ['Huevo'],
        onCambiarAlimentosEnCasa: noop,
        codigoDetalle: null,
        onSeleccionarDetalle: noop,
        onArmarListaFaltantes: noop,
        onVolverInicio: noop,
      })
    );
    expect(cocinar2.container.textContent).not.toContain('Yogur alto en proteínas');
    cocinar2.unmount();

    const miLista = render(
      createElement(PantallaMiLista, {
        items: [
          {
            nombre: 'Espinaca',
            categoria: 'Frutas y verduras',
            estado: 'comprar',
            comidas: ['Desayuno'],
          },
        ],
        onToggleItem: noop,
        onQuitarItem: noop,
        onArmarOtraLista: noop,
        onSolicitarBorrarTodo: noop,
        onIrInicio: noop,
      })
    );
    expect(screen.queryByText(/Copiar pendientes/i)).not.toBeInTheDocument();
    miLista.unmount();

    const detalle = render(
      createElement(PanelDetallePreparacion, {
        preparacion: PREPARACIONES[1],
        enfoques: [],
        modo: 'planificar',
        seleccionada: false,
        onToggleSeleccion: noop,
        onClose: noop,
      })
    );
    expect(
      screen.queryByText('Ingredientes para 1 persona')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Información nutricional')
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/^Referencia:/)).not.toBeInTheDocument();
    detalle.unmount();
  });

  it('N15. Ningún módulo fuera de la capa de datos importa PREPARACIONES ni ALIMENTOS directamente', () => {
    const raiz = path.resolve(import.meta.dirname, '..');
    const todos = listarArchivosRecursivo(raiz).filter((archivo) => {
      const rel = path.relative(raiz, archivo).replace(/\\/g, '/');
      return (
        (rel.endsWith('.ts') || rel.endsWith('.tsx')) &&
        !rel.startsWith('data/') &&
        !rel.startsWith('test/')
      );
    });

    for (const archivo of todos) {
      const contenido = fs
        .readFileSync(archivo, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '');
      expect(contenido, `Archivo: ${archivo}`).not.toMatch(/\bPREPARACIONES\b/);
      expect(contenido, `Archivo: ${archivo}`).not.toMatch(/\bALIMENTOS\b/);
    }
  });
});

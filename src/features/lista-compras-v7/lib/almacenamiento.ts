import {
  CATEGORIAS_ORDEN,
  COMIDAS_ORDEN,
  ENFOQUES_DISPONIBLES,
} from '../data/datosNutricion';
import type {
  CategoriaAlimentoResuelta,
  Comida,
  Enfoque,
  EstadoAlimento,
  ItemLista,
  UnidadCantidad,
  VistaApp,
} from '../types';

export const VERSION_ALMACENAMIENTO = 1;

export interface EnvoltorioAlmacenamiento<T> {
  version: number;
  data: T;
}

export type ValidadorEstado<T> = (valor: unknown) => valor is T;

export type MigracionVersion = (datos: unknown) => unknown;

// Tabla vacía en V5, lista para usar en V6 cuando cambie la forma de los datos (ej. 1 -> 2)
export const MIGRACIONES_POR_VERSION: Record<number, MigracionVersion> = {};

export function registrarErrorAlmacenamiento(
  operacion: 'lectura' | 'escritura' | 'migracion' | 'validacion' | 'respaldo',
  clave: string,
  detalle: unknown
): void {
  const esEntornoDesarrolloOPrueba =
    import.meta.env.MODE !== 'production' &&
    (Boolean(import.meta.env.DEV) || import.meta.env.MODE === 'test');

  if (esEntornoDesarrolloOPrueba) {
    console.warn(`[almacenamiento:${operacion}] clave "${clave}":`, detalle);
  }
}

function guardarRespaldoCorrupto(clave: string, bruto: string): void {
  const claveRespaldo = `${clave}.respaldo`;
  try {
    window.localStorage.setItem(claveRespaldo, bruto);
    registrarErrorAlmacenamiento(
      'respaldo',
      claveRespaldo,
      'Se guardó respaldo del valor original ante dato corrupto o inválido'
    );
  } catch (error) {
    registrarErrorAlmacenamiento('respaldo', claveRespaldo, error);
  }
}

function esEnvoltorioVersionado(
  valor: unknown
): valor is EnvoltorioAlmacenamiento<unknown> {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    return false;
  }
  const obj = valor as Record<string, unknown>;
  return (
    typeof obj.version === 'number' &&
    Number.isInteger(obj.version) &&
    obj.version >= 1 &&
    'data' in obj
  );
}

export function guardarEstadoGuardado<T>(clave: string, valor: T): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    const envoltorio: EnvoltorioAlmacenamiento<T> = {
      version: VERSION_ALMACENAMIENTO,
      data: valor,
    };
    window.localStorage.setItem(clave, JSON.stringify(envoltorio));
  } catch (error) {
    registrarErrorAlmacenamiento('escritura', clave, error);
  }
}

export function limpiarRespaldosAlmacenamiento(prefijo: string = 'mm-'): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    const claves: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const clave = window.localStorage.key(i);
      if (clave && clave.startsWith(prefijo) && clave.endsWith('.respaldo')) {
        claves.push(clave);
      }
    }
    for (const clave of claves) {
      window.localStorage.removeItem(clave);
    }
  } catch (error) {
    registrarErrorAlmacenamiento('respaldo', `${prefijo}*.respaldo`, error);
  }
}

export function leerEstadoGuardado<T>(
  clave: string,
  valorInicial: T,
  validador: ValidadorEstado<T>
): T {
  if (typeof window === 'undefined' || !window.localStorage) {
    return valorInicial;
  }

  let bruto: string | null = null;
  try {
    bruto = window.localStorage.getItem(clave);
  } catch (error) {
    registrarErrorAlmacenamiento('lectura', clave, error);
    return valorInicial;
  }

  if (bruto === null) {
    return valorInicial;
  }

  let parseado: unknown;
  try {
    parseado = JSON.parse(bruto);
  } catch (error) {
    registrarErrorAlmacenamiento('lectura', clave, error);
    guardarRespaldoCorrupto(clave, bruto);
    return valorInicial;
  }

  if (esEnvoltorioVersionado(parseado)) {
    let versionActual = parseado.version;
    let datosActuales = parseado.data;

    if (versionActual > VERSION_ALMACENAMIENTO) {
      registrarErrorAlmacenamiento(
        'migracion',
        clave,
        `Versión desconocida ${versionActual}`
      );
      guardarRespaldoCorrupto(clave, bruto);
      return valorInicial;
    }

    const huboMigracion = versionActual < VERSION_ALMACENAMIENTO;
    while (versionActual < VERSION_ALMACENAMIENTO) {
      const migrar = MIGRACIONES_POR_VERSION[versionActual];
      if (!migrar) {
        registrarErrorAlmacenamiento(
          'migracion',
          clave,
          `Sin migración definida desde versión ${versionActual}`
        );
        guardarRespaldoCorrupto(clave, bruto);
        return valorInicial;
      }
      try {
        datosActuales = migrar(datosActuales);
        versionActual += 1;
      } catch (error) {
        registrarErrorAlmacenamiento('migracion', clave, error);
        guardarRespaldoCorrupto(clave, bruto);
        return valorInicial;
      }
    }

    if (validador(datosActuales)) {
      if (huboMigracion) {
        guardarEstadoGuardado(clave, datosActuales);
      }
      return datosActuales;
    }

    registrarErrorAlmacenamiento(
      'validacion',
      clave,
      'El dato versionado no cumple el esquema esperado'
    );
    guardarRespaldoCorrupto(clave, bruto);
    return valorInicial;
  }

  // Migración desde formato anterior (sin envoltorio, claves mm-*)
  if (validador(parseado)) {
    guardarEstadoGuardado(clave, parseado);
    return parseado;
  }

  registrarErrorAlmacenamiento(
    'validacion',
    clave,
    'El dato heredado no cumple el esquema esperado'
  );
  guardarRespaldoCorrupto(clave, bruto);
  return valorInicial;
}

// Validadores por clave persistida

const VISTAS_VALIDAS: ReadonlySet<VistaApp> = new Set([
  'inicio',
  'planificar',
  'cocinar',
  'lista',
]);

const CATEGORIAS_VALIDAS: ReadonlySet<CategoriaAlimentoResuelta> = new Set([
  ...CATEGORIAS_ORDEN,
  'Sin clasificar',
]);

const COMIDAS_VALIDAS: ReadonlySet<Comida> = new Set(COMIDAS_ORDEN);
const ENFOQUES_VALIDOS: ReadonlySet<Enfoque> = new Set(ENFOQUES_DISPONIBLES);
const UNIDADES_VALIDAS: ReadonlySet<UnidadCantidad> = new Set(['g', 'ml', 'u']);
const ESTADOS_ALIMENTO_VALIDOS: ReadonlySet<EstadoAlimento> = new Set([
  'crudo',
  'cocido',
  'seco',
  'no_aplica',
]);

export function esVistaAppValida(valor: unknown): valor is VistaApp {
  return typeof valor === 'string' && VISTAS_VALIDAS.has(valor as VistaApp);
}

export function esEtapaPlanificarValida(valor: unknown): valor is number {
  return (
    typeof valor === 'number' &&
    Number.isInteger(valor) &&
    valor >= 1 &&
    valor <= 5
  );
}

export function esPasoCocinarValido(valor: unknown): valor is number {
  return (
    typeof valor === 'number' &&
    Number.isInteger(valor) &&
    valor >= 1 &&
    valor <= 4
  );
}

export function esEnfoquesValido(valor: unknown): valor is Enfoque[] {
  return (
    Array.isArray(valor) &&
    valor.every(
      (item) =>
        typeof item === 'string' && ENFOQUES_VALIDOS.has(item as Enfoque)
    )
  );
}

export function esComidasValido(valor: unknown): valor is Comida[] {
  return (
    Array.isArray(valor) &&
    valor.every(
      (item) => typeof item === 'string' && COMIDAS_VALIDAS.has(item as Comida)
    )
  );
}

export function esStringsValido(valor: unknown): valor is string[] {
  return (
    Array.isArray(valor) && valor.every((item) => typeof item === 'string')
  );
}

export function esDetalleCodigoValido(valor: unknown): valor is string | null {
  return valor === null || typeof valor === 'string';
}

export function esItemListaValido(valor: unknown): valor is ItemLista {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    return false;
  }
  const obj = valor as Record<string, unknown>;
  if (typeof obj.nombre !== 'string' || obj.nombre.length === 0) return false;
  if (
    typeof obj.categoria !== 'string' ||
    !CATEGORIAS_VALIDAS.has(obj.categoria as CategoriaAlimentoResuelta)
  ) {
    return false;
  }
  if (obj.estado !== 'comprar' && obj.estado !== 'tengo') return false;
  if (!esComidasValido(obj.comidas)) return false;

  if (
    obj.cantidad !== undefined &&
    (typeof obj.cantidad !== 'number' || !Number.isFinite(obj.cantidad))
  ) {
    return false;
  }
  if (
    obj.unidad !== undefined &&
    (typeof obj.unidad !== 'string' ||
      !UNIDADES_VALIDAS.has(obj.unidad as UnidadCantidad))
  ) {
    return false;
  }
  if (
    obj.estadoAlimento !== undefined &&
    (typeof obj.estadoAlimento !== 'string' ||
      !ESTADOS_ALIMENTO_VALIDOS.has(obj.estadoAlimento as EstadoAlimento))
  ) {
    return false;
  }

  if (obj.cantidades !== undefined) {
    if (
      !Array.isArray(obj.cantidades) ||
      !obj.cantidades.every(esLineaCantidadListaValida)
    ) {
      return false;
    }
  }
  if (
    obj.preparacionesSinCantidad !== undefined &&
    (typeof obj.preparacionesSinCantidad !== 'number' ||
      !Number.isInteger(obj.preparacionesSinCantidad) ||
      obj.preparacionesSinCantidad < 0)
  ) {
    return false;
  }

  if (obj.aportes !== undefined && !esAportesListaValido(obj.aportes)) {
    return false;
  }
  if (obj.manual !== undefined && typeof obj.manual !== 'boolean') {
    return false;
  }
  if (
    obj.marcadoEnCompra !== undefined &&
    typeof obj.marcadoEnCompra !== 'boolean'
  ) {
    return false;
  }

  return true;
}

function esAportesListaValido(valor: unknown): boolean {
  if (!Array.isArray(valor)) return false;
  const claves = new Set<string>();
  for (const aporte of valor) {
    if (typeof aporte !== 'object' || aporte === null || Array.isArray(aporte)) {
      return false;
    }
    const a = aporte as Record<string, unknown>;
    if (typeof a.codigo !== 'string' || a.codigo.length === 0) return false;
    if (a.origen !== 'planificar' && a.origen !== 'cocinar') return false;
    if (typeof a.sinCantidad !== 'boolean') return false;
    if (
      !Array.isArray(a.cantidades) ||
      !a.cantidades.every(esLineaCantidadListaValida)
    ) {
      return false;
    }
    // Un mismo aporte repetido sumaría dos veces la misma preparación.
    const clave = `${a.origen}:${a.codigo}`;
    if (claves.has(clave)) return false;
    claves.add(clave);
  }
  return true;
}

function esLineaCantidadListaValida(valor: unknown): boolean {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    return false;
  }
  const linea = valor as Record<string, unknown>;
  return (
    typeof linea.cantidad === 'number' &&
    Number.isFinite(linea.cantidad) &&
    linea.cantidad >= 0 &&
    typeof linea.unidad === 'string' &&
    UNIDADES_VALIDAS.has(linea.unidad as UnidadCantidad) &&
    typeof linea.estado === 'string' &&
    ESTADOS_ALIMENTO_VALIDOS.has(linea.estado as EstadoAlimento)
  );
}

export function esMiListaValida(valor: unknown): valor is ItemLista[] {
  return Array.isArray(valor) && valor.every(esItemListaValido);
}

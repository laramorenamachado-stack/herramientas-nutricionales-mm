import { DURACIONES, DURACIONES_SINTOMA, INICIOS_RELATIVOS, MOMENTOS, SINTOMAS } from '../catalogos';
import type {
  ClaveSintoma,
  DetalleSintomas,
  DuracionSintoma,
  EvaluacionComida,
  FactoresContexto,
  Intensidad,
  MomentoComida,
  Registro,
  SintomaRegistrado,
  TipoBristol,
  EsfuerzoClave,
  UrgenciaClave,
} from '../tipos';
import { esFechaIsoValida, esHoraValida, hoyIso } from './fechas';
import { MAX_OBSERVACIONES_SINTOMA, MAX_PERSONALIZADOS, claveDeSintoma, predefinidoConEseNombre } from './sintomas';

export const MAX_OBSERVACIONES = 500;
export const MAX_ALIMENTOS = 500;
export const MAX_OTRO_SINTOMA = 60;
export const MAX_FACTOR_TEXTO = 200;

/* ---------- Borradores de formulario ---------- */

export interface BorradorSintomaItem {
  clave: ClaveSintoma;
  otroTexto: string;
  /** null hasta que la persona la elige. Nunca se preselecciona. */
  intensidad: Intensidad | null;
  /** Detalles individuales y opcionales (V2.2). Ausentes o vacíos hasta que la persona los completa. */
  inicioHora?: string;
  duracion?: DuracionSintoma | null;
  observaciones?: string;
}

export const itemNuevo = (clave: ClaveSintoma, otroTexto = ''): BorradorSintomaItem => ({
  clave,
  otroTexto,
  intensidad: null,
  inicioHora: '',
  duracion: null,
  observaciones: '',
});

interface BorradorComun {
  fecha: string;
  hora: string;
  observaciones: string;
  factores: FactoresContexto;
}

export interface BorradorComida extends BorradorComun {
  momento: MomentoComida | null;
  alimentos: string;
  evaluacion: EvaluacionComida;
  sintomas: BorradorSintomaItem[];
  detalle: DetalleSintomas;
}

export interface BorradorSintoma extends BorradorComun {
  sintomas: BorradorSintomaItem[];
  detalle: DetalleSintomas;
}

export interface BorradorDeposicion extends BorradorComun {
  bristol: TipoBristol | null;
  urgencia: UrgenciaClave | null;
  esfuerzo: EsfuerzoClave | null;
  incompleta: boolean | null;
}

export type Errores = Record<string, string>;

/* ---------- Validación de borradores ---------- */

function validarFechaHora(b: BorradorComun, errores: Errores, hoy: string): void {
  if (!esFechaIsoValida(b.fecha)) errores.fecha = 'Elegí una fecha válida.';
  else if (b.fecha > hoy) errores.fecha = 'La fecha no puede ser posterior a hoy.';
  if (b.hora !== '' && !esHoraValida(b.hora)) errores.hora = 'Escribí la hora con el formato 14:30.';
  if (b.observaciones.length > MAX_OBSERVACIONES) errores.observaciones = `Las observaciones admiten hasta ${MAX_OBSERVACIONES} caracteres.`;
  for (const campo of ['actividad', 'medicacion', 'otros'] as const) {
    if ((b.factores[campo] ?? '').length > MAX_FACTOR_TEXTO) errores[`factor-${campo}`] = `Admite hasta ${MAX_FACTOR_TEXTO} caracteres.`;
  }
}

function validarSintomas(items: BorradorSintomaItem[], detalle: DetalleSintomas, errores: Errores): void {
  if (items.length === 0) {
    errores.sintomas = 'Elegí al menos un síntoma.';
    return;
  }
  const vistos = new Set<string>();
  let personalizados = 0;
  for (const item of items) {
    const personalizado = item.clave === 'otro';
    if (personalizado) {
      const texto = item.otroTexto.trim();
      personalizados += 1;
      if (texto === '') errores.otro = 'Escribí cuál es el otro síntoma.';
      else if (texto.length > MAX_OTRO_SINTOMA) errores.otro = `Admite hasta ${MAX_OTRO_SINTOMA} caracteres.`;
      else if (predefinidoConEseNombre(texto)) errores.otro = `«${predefinidoConEseNombre(texto)}» ya está entre los síntomas de la lista. Elegilo ahí.`;
    }
    const clave = claveDeSintoma(item);
    if (vistos.has(clave)) errores.sintomas = 'Hay un síntoma repetido. Quitá el duplicado.';
    vistos.add(clave);
    if (item.intensidad === null) errores[`intensidad-${clave}`] = 'Elegí la intensidad.';
    if (item.inicioHora && !esHoraValida(item.inicioHora)) errores[`inicioHora-${clave}`] = 'Escribí la hora con el formato 14:30.';
    if ((item.observaciones ?? '').length > MAX_OBSERVACIONES_SINTOMA) errores[`observaciones-${clave}`] = `Admite hasta ${MAX_OBSERVACIONES_SINTOMA} caracteres.`;
  }
  if (personalizados > MAX_PERSONALIZADOS) errores.sintomas = `Podés agregar hasta ${MAX_PERSONALIZADOS} síntomas personalizados por registro.`;
  if (detalle.inicioHora && !esHoraValida(detalle.inicioHora)) errores.inicioHora = 'Escribí la hora con el formato 14:30.';
}

export function validarComida(b: BorradorComida, hoy: string = hoyIso()): Errores {
  const errores: Errores = {};
  validarFechaHora(b, errores, hoy);
  if (b.momento === null) errores.momento = 'Elegí el momento de la comida.';
  const alimentos = b.alimentos.trim();
  if (alimentos === '') errores.alimentos = 'Escribí qué comiste.';
  else if (alimentos.length > MAX_ALIMENTOS) errores.alimentos = `Admite hasta ${MAX_ALIMENTOS} caracteres.`;
  if (b.evaluacion === 'con_sintomas') validarSintomas(b.sintomas, b.detalle, errores);
  return errores;
}

export function validarSintoma(b: BorradorSintoma, hoy: string = hoyIso()): Errores {
  const errores: Errores = {};
  validarFechaHora(b, errores, hoy);
  validarSintomas(b.sintomas, b.detalle, errores);
  return errores;
}

export function validarDeposicion(b: BorradorDeposicion, hoy: string = hoyIso()): Errores {
  const errores: Errores = {};
  validarFechaHora(b, errores, hoy);
  if (b.bristol === null) errores.bristol = 'Elegí el tipo de la escala de Bristol.';
  return errores;
}

/* ---------- Construcción de registros ---------- */

function limpiarFactores(f: FactoresContexto): FactoresContexto | undefined {
  const salida: FactoresContexto = {};
  if (f.estres) salida.estres = f.estres;
  if (f.descanso) salida.descanso = f.descanso;
  for (const campo of ['actividad', 'medicacion', 'otros'] as const) {
    const valor = (f[campo] ?? '').trim();
    if (valor) salida[campo] = valor;
  }
  return Object.keys(salida).length > 0 ? salida : undefined;
}

function aSintomas(items: BorradorSintomaItem[]): SintomaRegistrado[] {
  return items
    .filter((i): i is BorradorSintomaItem & { intensidad: Intensidad } => i.intensidad !== null)
    .map((i) => {
      const obs = (i.observaciones ?? '').trim();
      const individuales = {
        ...(i.inicioHora ? { inicioHora: i.inicioHora } : {}),
        ...(i.duracion ? { duracion: i.duracion } : {}),
        ...(obs ? { observaciones: obs } : {}),
      };
      return i.clave === 'otro'
        ? { clave: i.clave, otroTexto: i.otroTexto.trim(), intensidad: i.intensidad, ...individuales }
        : { clave: i.clave, intensidad: i.intensidad, ...individuales };
    });
}

function limpiarDetalle(d: DetalleSintomas, conComida: boolean): DetalleSintomas | undefined {
  const salida: DetalleSintomas = {};
  if (d.inicioHora) salida.inicioHora = d.inicioHora;
  if (d.duracion) salida.duracion = d.duracion;
  if (d.continua === true || d.continua === false) salida.continua = d.continua;
  if (conComida && d.inicioRelativo) salida.inicioRelativo = d.inicioRelativo;
  return Object.keys(salida).length > 0 ? salida : undefined;
}

interface OpcionesConstruccion {
  id: string;
  ahora: number;
  previo?: Registro;
}

function comunes(b: BorradorComun, o: OpcionesConstruccion) {
  const factores = limpiarFactores(b.factores);
  return {
    id: o.id,
    fecha: b.fecha,
    hora: b.hora,
    observaciones: b.observaciones.trim(),
    ...(factores ? { factores } : {}),
    creadoEn: o.previo?.creadoEn ?? o.ahora,
    actualizadoEn: o.ahora,
    ...(o.previo?.migrado ? { migrado: true as const } : {}),
  };
}

export function construirComida(b: BorradorComida, o: OpcionesConstruccion): Registro {
  const conSintomas = b.evaluacion === 'con_sintomas';
  const detalle = conSintomas ? limpiarDetalle(b.detalle, true) : undefined;
  return {
    ...comunes(b, o),
    tipo: 'comida',
    momento: b.momento ?? 'otro',
    alimentos: b.alimentos.trim(),
    evaluacion: b.evaluacion,
    sintomas: conSintomas ? aSintomas(b.sintomas) : [],
    ...(detalle ? { detalle } : {}),
  };
}

export function construirSintoma(b: BorradorSintoma, o: OpcionesConstruccion): Registro {
  const detalle = limpiarDetalle(b.detalle, false);
  return { ...comunes(b, o), tipo: 'sintoma', sintomas: aSintomas(b.sintomas), ...(detalle ? { detalle } : {}) };
}

export function construirDeposicion(b: BorradorDeposicion, o: OpcionesConstruccion): Registro {
  return {
    ...comunes(b, o),
    tipo: 'deposicion',
    bristol: b.bristol as TipoBristol,
    ...(b.urgencia ? { urgencia: b.urgencia } : {}),
    ...(b.esfuerzo ? { esfuerzo: b.esfuerzo } : {}),
    ...(b.incompleta === true || b.incompleta === false ? { incompleta: b.incompleta } : {}),
  };
}

/* ---------- Borradores iniciales y desde un registro ---------- */

const factoresVacios = (): FactoresContexto => ({});

export function borradorComidaVacio(fecha: string, hora: string): BorradorComida {
  return { fecha, hora, observaciones: '', factores: factoresVacios(), momento: null, alimentos: '', evaluacion: 'pendiente', sintomas: [], detalle: {} };
}
export function borradorSintomaVacio(fecha: string, hora: string): BorradorSintoma {
  return { fecha, hora, observaciones: '', factores: factoresVacios(), sintomas: [], detalle: {} };
}
export function borradorDeposicionVacio(fecha: string, hora: string): BorradorDeposicion {
  return { fecha, hora, observaciones: '', factores: factoresVacios(), bristol: null, urgencia: null, esfuerzo: null, incompleta: null };
}

const aItems = (sintomas: SintomaRegistrado[]): BorradorSintomaItem[] =>
  sintomas.map((s) => ({
    clave: s.clave,
    otroTexto: s.otroTexto ?? '',
    intensidad: s.intensidad,
    inicioHora: s.inicioHora ?? '',
    duracion: s.duracion ?? null,
    observaciones: s.observaciones ?? '',
  }));

export function borradorDesdeRegistro(r: Registro): BorradorComida | BorradorSintoma | BorradorDeposicion {
  const comun = { fecha: r.fecha, hora: r.hora, observaciones: r.observaciones, factores: { ...(r.factores ?? {}) } };
  if (r.tipo === 'comida') {
    return { ...comun, momento: r.momento, alimentos: r.alimentos, evaluacion: r.evaluacion, sintomas: aItems(r.sintomas), detalle: { ...(r.detalle ?? {}) } };
  }
  if (r.tipo === 'sintoma') return { ...comun, sintomas: aItems(r.sintomas), detalle: { ...(r.detalle ?? {}) } };
  return { ...comun, bristol: r.bristol, urgencia: r.urgencia ?? null, esfuerzo: r.esfuerzo ?? null, incompleta: r.incompleta ?? null };
}

/* ---------- Validez estructural de lo guardado ---------- */

const CLAVES_SINTOMA = new Set<string>(SINTOMAS.map((s) => s.clave));
const CLAVES_MOMENTO = new Set<string>(MOMENTOS.map((m) => m.clave));
const CLAVES_INICIO = new Set<string>(INICIOS_RELATIVOS.map((i) => i.clave));
const CLAVES_DURACION = new Set<string>(DURACIONES.map((d) => d.clave));
const CLAVES_DURACION_SINTOMA = new Set<string>(DURACIONES_SINTOMA.map((d) => d.clave));

function esSintomaRegistradoValido(valor: unknown): valor is SintomaRegistrado {
  if (!valor || typeof valor !== 'object') return false;
  const s = valor as Record<string, unknown>;
  return (
    typeof s.clave === 'string' &&
    CLAVES_SINTOMA.has(s.clave) &&
    typeof s.intensidad === 'number' &&
    [1, 2, 3, 4, 5].includes(s.intensidad) &&
    (s.otroTexto === undefined || typeof s.otroTexto === 'string') &&
    // Detalles individuales (V2.2). Los registros anteriores no los tienen y siguen siendo válidos.
    (s.inicioHora === undefined || esHoraValida(s.inicioHora)) &&
    (s.duracion === undefined || (typeof s.duracion === 'string' && CLAVES_DURACION_SINTOMA.has(s.duracion))) &&
    (s.observaciones === undefined || typeof s.observaciones === 'string')
  );
}

function esDetalleValido(valor: unknown): boolean {
  if (valor === undefined) return true;
  if (!valor || typeof valor !== 'object') return false;
  const d = valor as Record<string, unknown>;
  return (
    (d.inicioHora === undefined || esHoraValida(d.inicioHora)) &&
    (d.duracion === undefined || d.duracion === null || (typeof d.duracion === 'string' && CLAVES_DURACION.has(d.duracion))) &&
    (d.continua === undefined || d.continua === null || typeof d.continua === 'boolean') &&
    (d.inicioRelativo === undefined || d.inicioRelativo === null || (typeof d.inicioRelativo === 'string' && CLAVES_INICIO.has(d.inicioRelativo)))
  );
}

/** Comprueba la forma de un registro leído del dispositivo. Un registro migrado puede no tener alimentos. */
export function esRegistroValido(valor: unknown): valor is Registro {
  if (!valor || typeof valor !== 'object') return false;
  const r = valor as Record<string, unknown>;
  if (typeof r.id !== 'string' || r.id === '') return false;
  if (!esFechaIsoValida(r.fecha)) return false;
  if (typeof r.hora !== 'string' || (r.hora !== '' && !esHoraValida(r.hora))) return false;
  if (typeof r.observaciones !== 'string') return false;
  if (typeof r.creadoEn !== 'number' || typeof r.actualizadoEn !== 'number') return false;
  if (r.factores !== undefined && (typeof r.factores !== 'object' || r.factores === null)) return false;
  if (!esDetalleValido(r.detalle)) return false;
  if (r.tipo === 'comida') {
    return (
      typeof r.momento === 'string' &&
      CLAVES_MOMENTO.has(r.momento) &&
      typeof r.alimentos === 'string' &&
      (r.alimentos !== '' || r.migrado === true) &&
      (r.evaluacion === 'sin_sintomas' || r.evaluacion === 'con_sintomas' || r.evaluacion === 'pendiente') &&
      Array.isArray(r.sintomas) &&
      r.sintomas.every(esSintomaRegistradoValido) &&
      (r.evaluacion !== 'con_sintomas' || r.sintomas.length > 0)
    );
  }
  if (r.tipo === 'sintoma') return Array.isArray(r.sintomas) && r.sintomas.length > 0 && r.sintomas.every(esSintomaRegistradoValido);
  if (r.tipo === 'deposicion') return typeof r.bristol === 'number' && [1, 2, 3, 4, 5, 6, 7].includes(r.bristol);
  return false;
}

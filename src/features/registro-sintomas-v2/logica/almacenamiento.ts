import type { EstadoGuardado, Registro } from '../tipos';
import { esFechaIsoValida } from './fechas';
import { esRegistroValido } from './validacion';

/*
 * Almacenamiento local del Registro de síntomas V2.
 * Claves: mm-rs2-<ámbito>-registros (V2) y mm-<ámbito>-registro-sintomas (registro anterior, solo se lee).
 * No usa ningún servicio externo. Tampoco comparte prefijo con la Lista de compras V7 (mm-v7-<ámbito>-).
 */

export const VERSION_ESTADO = 1;

export function normalizarAmbito(ambito: string | undefined): string {
  return (ambito || 'anon').replace(/[^a-zA-Z0-9_-]/g, '_');
}

export const claveRegistros = (ambito: string | undefined) => `mm-rs2-${normalizarAmbito(ambito)}-registros`;
export const claveAnterior = (ambito: string | undefined) => `mm-${normalizarAmbito(ambito)}-registro-sintomas`;

export interface LecturaAlmacenamiento {
  estado: EstadoGuardado;
  /** El navegador no permite leer o guardar. */
  error: boolean;
}

function intensidadValida(valor: unknown): 1 | 2 | 3 | 4 | 5 | null {
  const n = Number(valor);
  return n === 1 || n === 2 || n === 3 || n === 4 || n === 5 ? n : null;
}

/**
 * Convierte los registros del Registro de síntomas anterior (fecha, hora, qué comió, síntoma libre, intensidad, nota)
 * al modelo V2 sin perder texto. Reglas:
 * - Con "qué comió": comida. Con síntoma escrito queda 'con_sintomas'. Sin síntoma queda 'pendiente', porque un campo vacío no es ausencia de síntomas.
 * - Sin "qué comió" y con síntoma: registro de síntoma independiente.
 * - Solo con nota u hora: comida sin detalle de alimentos, marcada como registro anterior.
 * El síntoma libre se conserva como "Otro" con su texto. Si la intensidad anterior no era válida, queda en 1 (Mínima) y la nota lo aclara.
 */
export function migrarRegistrosAnteriores(bruto: unknown): Registro[] {
  if (!Array.isArray(bruto)) return [];
  const resultado: Registro[] = [];
  bruto.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const r = item as Record<string, unknown>;
    const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
    const ate = texto(r.ate);
    const sintoma = texto(r.symptom);
    const nota = texto(r.note);
    const hora = typeof r.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time) ? r.time : '';
    const creado = typeof r.createdAt === 'number' ? r.createdAt : idx;
    const fecha = esFechaIsoValida(r.date) ? r.date : '1970-01-01';
    const id = `anterior-${typeof r.id === 'string' && r.id ? r.id : idx}`;
    if (!ate && !sintoma && !nota && !hora) return;

    const intensidad = intensidadValida(r.intensity);
    const sintomas = sintoma ? [{ clave: 'otro' as const, otroTexto: sintoma, intensidad: intensidad ?? (1 as const) }] : [];
    const aclaracion = sintoma && intensidad === null ? 'Registro anterior sin intensidad. Se muestra como Mínima.' : '';
    const observaciones = [nota, aclaracion].filter(Boolean).join(' ');
    const base = { id, fecha, hora, observaciones, creadoEn: creado, actualizadoEn: creado, migrado: true as const };

    if (ate) {
      resultado.push({
        ...base,
        tipo: 'comida',
        momento: 'otro',
        alimentos: ate,
        evaluacion: sintoma ? 'con_sintomas' : 'pendiente',
        sintomas,
      });
    } else if (sintoma) {
      resultado.push({ ...base, tipo: 'sintoma', sintomas });
    } else {
      resultado.push({ ...base, tipo: 'comida', momento: 'otro', alimentos: '', evaluacion: 'pendiente', sintomas: [] });
    }
  });
  return resultado;
}

function leerBruto(clave: string): { bruto: string | null; error: boolean } {
  try {
    return { bruto: window.localStorage.getItem(clave), error: false };
  } catch {
    return { bruto: null, error: true };
  }
}

export function guardarEstado(ambito: string | undefined, estado: EstadoGuardado): boolean {
  try {
    window.localStorage.setItem(claveRegistros(ambito), JSON.stringify({ version: VERSION_ESTADO, data: estado }));
    return true;
  } catch {
    return false;
  }
}

/**
 * Lee el estado de V2. Si no existe, intenta migrar el registro anterior (que no se borra ni se modifica)
 * y guarda el resultado. Un dato V2 ilegible se conserva en una clave .respaldo y no se pisa con datos migrados.
 */
export function cargarEstado(ambito: string | undefined): LecturaAlmacenamiento {
  const vacio: EstadoGuardado = { registros: [], migrado: false };
  const propio = leerBruto(claveRegistros(ambito));
  if (propio.error) return { estado: vacio, error: true };

  if (propio.bruto !== null) {
    try {
      const parsed = JSON.parse(propio.bruto) as { version?: unknown; data?: Partial<EstadoGuardado> };
      const datos = parsed && typeof parsed === 'object' ? parsed.data : undefined;
      if (parsed && parsed.version === VERSION_ESTADO && datos && Array.isArray(datos.registros)) {
        return {
          estado: { registros: datos.registros.filter(esRegistroValido), migrado: datos.migrado === true },
          error: false,
        };
      }
    } catch {
      /* se resguarda abajo */
    }
    try {
      window.localStorage.setItem(`${claveRegistros(ambito)}.respaldo`, propio.bruto);
    } catch {
      /* sin respaldo posible */
    }
    return { estado: vacio, error: false };
  }

  const anterior = leerBruto(claveAnterior(ambito));
  let migrados: Registro[] = [];
  if (anterior.bruto) {
    try {
      migrados = migrarRegistrosAnteriores(JSON.parse(anterior.bruto));
    } catch {
      migrados = [];
    }
  }
  const estado: EstadoGuardado = { registros: migrados, migrado: true };
  const guardado = guardarEstado(ambito, estado);
  return { estado, error: !guardado };
}

/** Borra solo los registros de síntomas de este ámbito: los V2 y los del registro anterior. No toca ninguna otra clave. */
export function borrarTodo(ambito: string | undefined): boolean {
  try {
    window.localStorage.removeItem(claveAnterior(ambito));
    window.localStorage.removeItem(`${claveRegistros(ambito)}.respaldo`);
  } catch {
    return false;
  }
  return guardarEstado(ambito, { registros: [], migrado: true });
}

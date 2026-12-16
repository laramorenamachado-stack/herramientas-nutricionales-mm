import { claveDeSintoma } from './sintomas';
import { nombreSintoma } from '../catalogos';
import type { Intensidad, Registro, SintomaRegistrado, TipoBristol, TipoRegistro } from '../tipos';
import { diasDeSemana, sumarDias } from './fechas';

/*
 * Cálculos descriptivos. Solo cuentan y agrupan lo que la persona registró.
 * No hay promedios de Bristol, puntuaciones, rachas ni asociaciones entre alimentos y síntomas.
 */

export interface Rango {
  desde: string;
  hasta: string;
}

export const enRango = (r: Registro, rango: Rango): boolean => r.fecha >= rango.desde && r.fecha <= rango.hasta;

export function sintomasDe(r: Registro): SintomaRegistrado[] {
  return r.tipo === 'deposicion' ? [] : r.sintomas;
}

export const tieneSintomas = (r: Registro): boolean => sintomasDe(r).length > 0;

export interface ResumenPeriodo {
  comidas: number;
  comidasSinSintomas: number;
  comidasConSintomas: number;
  comidasPendientes: number;
  /** Un episodio es un registro, de comida o de síntoma, con al menos un síntoma. */
  episodios: number;
  deposiciones: number;
}

export function resumenPeriodo(registros: Registro[], rango: Rango): ResumenPeriodo {
  const lista = registros.filter((r) => enRango(r, rango));
  const comidas = lista.filter((r) => r.tipo === 'comida');
  return {
    comidas: comidas.length,
    comidasSinSintomas: comidas.filter((r) => r.tipo === 'comida' && r.evaluacion === 'sin_sintomas').length,
    comidasConSintomas: comidas.filter((r) => r.tipo === 'comida' && r.evaluacion === 'con_sintomas').length,
    comidasPendientes: comidas.filter((r) => r.tipo === 'comida' && r.evaluacion === 'pendiente').length,
    episodios: lista.filter(tieneSintomas).length,
    deposiciones: lista.filter((r) => r.tipo === 'deposicion').length,
  };
}

/* ---------- Evolución semanal ---------- */

/**
 * sin_registros: no hay nada declarado sobre síntomas ese día. No es intensidad cero.
 * sin_sintomas: la persona declaró una comida sin síntomas.
 * con_sintomas: hay al menos un síntoma (del filtro, si hay uno elegido).
 * otros_sintomas: con un síntoma elegido, ese día hay síntomas pero no ese.
 */
export type EstadoDia = 'sin_registros' | 'sin_sintomas' | 'con_sintomas' | 'otros_sintomas';

export interface DiaEvolucion {
  fecha: string;
  estado: EstadoDia;
  maxIntensidad: Intensidad | null;
  registros: Registro[];
}

/** filtro: clave de un síntoma predefinido o de uno personalizado (`otro:<texto normalizado>`), o null para todos. */
export function evolucionSemanal(registros: Registro[], lunes: string, filtro: string | null): DiaEvolucion[] {
  return diasDeSemana(lunes).map((fecha) => {
    const delDia = registros.filter((r) => r.fecha === fecha);
    const entradas = delDia.flatMap(sintomasDe);
    const coinciden = filtro ? entradas.filter((s) => claveDeSintoma(s) === filtro) : entradas;
    if (coinciden.length > 0) {
      const max = Math.max(...coinciden.map((s) => s.intensidad)) as Intensidad;
      return { fecha, estado: 'con_sintomas' as const, maxIntensidad: max, registros: delDia };
    }
    if (filtro && entradas.length > 0) return { fecha, estado: 'otros_sintomas' as const, maxIntensidad: null, registros: delDia };
    if (delDia.some((r) => r.tipo === 'comida' && r.evaluacion === 'sin_sintomas')) {
      return { fecha, estado: 'sin_sintomas' as const, maxIntensidad: null, registros: delDia };
    }
    return { fecha, estado: 'sin_registros' as const, maxIntensidad: null, registros: delDia };
  });
}

/* ---------- Frecuencia ---------- */

export type ModoFrecuencia = 'episodios' | 'dias';

export interface ItemFrecuencia {
  clave: string;
  etiqueta: string;
  cantidad: number;
}

function etiquetaDe(s: SintomaRegistrado): { clave: string; etiqueta: string } {
  if (s.clave === 'otro') {
    const texto = (s.otroTexto ?? '').trim();
    return { clave: claveDeSintoma(s), etiqueta: texto || nombreSintoma('otro') };
  }
  return { clave: s.clave, etiqueta: nombreSintoma(s.clave) };
}

/** Episodios: registros que incluyen el síntoma. Días: fechas distintas con el síntoma. */
export function frecuenciaSintomas(registros: Registro[], rango: Rango, modo: ModoFrecuencia): ItemFrecuencia[] {
  const cuentas = new Map<string, { etiqueta: string; registros: number; dias: Set<string> }>();
  for (const r of registros.filter((x) => enRango(x, rango))) {
    const vistos = new Set<string>();
    for (const s of sintomasDe(r)) {
      const { clave, etiqueta } = etiquetaDe(s);
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      const actual = cuentas.get(clave) ?? { etiqueta, registros: 0, dias: new Set<string>() };
      actual.registros += 1;
      actual.dias.add(r.fecha);
      cuentas.set(clave, actual);
    }
  }
  return [...cuentas.entries()]
    .map(([clave, v]) => ({ clave, etiqueta: v.etiqueta, cantidad: modo === 'episodios' ? v.registros : v.dias.size }))
    .sort((a, b) => b.cantidad - a.cantidad || a.etiqueta.localeCompare(b.etiqueta, 'es'));
}

/* ---------- Deposiciones ---------- */

export interface DiaDeposiciones {
  fecha: string;
  cantidad: number;
}

export function deposicionesDe(registros: Registro[], rango: Rango) {
  return registros
    .filter((r) => r.tipo === 'deposicion' && enRango(r, rango))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora.localeCompare(b.hora) || a.creadoEn - b.creadoEn);
}

/** Cantidad por día. Con rangos de hasta 31 días se incluyen los días en cero. Con rangos más largos, solo los días con registros. */
export function deposicionesPorDia(registros: Registro[], rango: Rango): DiaDeposiciones[] {
  const lista = deposicionesDe(registros, rango);
  const cuentas = new Map<string, number>();
  for (const r of lista) cuentas.set(r.fecha, (cuentas.get(r.fecha) ?? 0) + 1);
  const dias: string[] = [];
  let cursor = rango.desde;
  let largo = 0;
  while (cursor <= rango.hasta && largo <= 32) {
    dias.push(cursor);
    cursor = sumarDias(cursor, 1);
    largo += 1;
  }
  if (largo <= 31 && rango.desde > '0001-01-01') return dias.map((fecha) => ({ fecha, cantidad: cuentas.get(fecha) ?? 0 }));
  return [...cuentas.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([fecha, cantidad]) => ({ fecha, cantidad }));
}

export function distribucionBristol(registros: Registro[], rango: Rango): Record<TipoBristol, number> {
  const base: Record<TipoBristol, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  for (const r of deposicionesDe(registros, rango)) if (r.tipo === 'deposicion') base[r.bristol] += 1;
  return base;
}

/* ---------- Historial ---------- */

export interface FiltrosHistorial {
  rango: Rango;
  tipo: TipoRegistro | 'todos';
  sintoma: string | 'todos';
}

export function filtrarRegistros(registros: Registro[], f: FiltrosHistorial): Registro[] {
  return registros.filter((r) => {
    if (!enRango(r, f.rango)) return false;
    if (f.tipo !== 'todos' && r.tipo !== f.tipo) return false;
    if (f.sintoma !== 'todos' && !sintomasDe(r).some((s) => claveDeSintoma(s) === f.sintoma)) return false;
    return true;
  });
}

export interface GrupoFecha {
  fecha: string;
  registros: Registro[];
}

/** Fechas de la más reciente a la más antigua. Dentro de cada fecha, por hora ascendente (los registros sin hora van primero). */
export function agruparPorFecha(registros: Registro[]): GrupoFecha[] {
  const mapa = new Map<string, Registro[]>();
  for (const r of registros) mapa.set(r.fecha, [...(mapa.get(r.fecha) ?? []), r]);
  return [...mapa.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([fecha, lista]) => ({
      fecha,
      registros: [...lista].sort((a, b) => a.hora.localeCompare(b.hora) || a.creadoEn - b.creadoEn),
    }));
}

/** Rango que abarca los registros, para el período "Todo". */
export function rangoDeTodo(registros: Registro[], hoy: string): Rango {
  if (registros.length === 0) return { desde: hoy, hasta: hoy };
  const fechas = registros.map((r) => r.fecha).sort();
  return { desde: fechas[0], hasta: fechas[fechas.length - 1] > hoy ? fechas[fechas.length - 1] : hoy };
}

/* Fechas locales en formato AAAA-MM-DD y horas HH:MM. Nunca se usa UTC: el día es el del dispositivo. */

const dos = (n: number) => String(n).padStart(2, '0');

export function aIso(fecha: Date): string {
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

export function hoyIso(ahora: Date = new Date()): string {
  return aIso(ahora);
}

export function horaActual(ahora: Date = new Date()): string {
  return `${dos(ahora.getHours())}:${dos(ahora.getMinutes())}`;
}

export function esFechaIsoValida(valor: unknown): valor is string {
  if (typeof valor !== 'string') return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (!m) return false;
  const f = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return aIso(f) === valor;
}

export function esHoraValida(valor: unknown): valor is string {
  return typeof valor === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(valor);
}

export function desdeIso(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function sumarDias(iso: string, dias: number): string {
  const f = desdeIso(iso);
  return aIso(new Date(f.getFullYear(), f.getMonth(), f.getDate() + dias));
}

/** Lunes de la semana de la fecha dada. */
export function lunesDeSemana(iso: string): string {
  const f = desdeIso(iso);
  const dia = f.getDay(); // 0 domingo
  return sumarDias(iso, dia === 0 ? -6 : 1 - dia);
}

export function diasDeSemana(lunes: string): string[] {
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
}

const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const diaCorto = (iso: string) => DIAS_CORTOS[desdeIso(iso).getDay()];
export const diaLargo = (iso: string) => DIAS_LARGOS[desdeIso(iso).getDay()];

export function fechaCorta(iso: string): string {
  const f = desdeIso(iso);
  return `${dos(f.getDate())}/${dos(f.getMonth() + 1)}`;
}

export function fechaLarga(iso: string): string {
  const f = desdeIso(iso);
  return `${DIAS_LARGOS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]}`;
}

export function fechaConAnio(iso: string): string {
  const f = desdeIso(iso);
  return `${dos(f.getDate())}/${dos(f.getMonth() + 1)}/${f.getFullYear()}`;
}

/** Desde y hasta (incluidos) de un período relativo a hoy. 'todo' no tiene límite inferior. */
export function rangoDePeriodo(periodo: '7' | '30' | 'todo', hoy: string): { desde: string; hasta: string } {
  if (periodo === 'todo') return { desde: '0000-01-01', hasta: hoy };
  return { desde: sumarDias(hoy, -(Number(periodo) - 1)), hasta: hoy };
}

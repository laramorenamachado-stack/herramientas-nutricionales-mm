import { SINTOMAS, nombreDuracionSintoma } from '../catalogos';
import type { Registro, SintomaRegistrado } from '../tipos';

/*
 * Identidad de un síntoma. Los predefinidos se identifican por su clave. Los personalizados («Otro síntoma»)
 * por su texto normalizado, de modo que «Hormigueo», «hormigueo » y «Hormigüeo» cuenten como el mismo síntoma
 * en la evolución, la frecuencia, los filtros y el resumen. El texto que ve la persona es el que escribió.
 */

export const MAX_PERSONALIZADOS = 10;

export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

type ConClave = { clave: SintomaRegistrado['clave']; otroTexto?: string };

export function esPersonalizado(s: ConClave): boolean {
  return s.clave === 'otro';
}

/** Clave estable para agrupar, filtrar y detectar duplicados. */
export function claveDeSintoma(s: ConClave): string {
  if (s.clave !== 'otro') return s.clave;
  const texto = normalizarTexto(s.otroTexto ?? '');
  return texto ? `otro:${texto}` : 'otro';
}

/** Si el texto coincide con el nombre de un síntoma predefinido, devuelve ese nombre. */
export function predefinidoConEseNombre(texto: string): string | null {
  const buscado = normalizarTexto(texto);
  if (!buscado) return null;
  const encontrado = SINTOMAS.find((s) => s.clave !== 'otro' && normalizarTexto(s.etiqueta) === buscado);
  return encontrado ? encontrado.etiqueta : null;
}

export interface OpcionSintoma {
  clave: string;
  etiqueta: string;
}

/** Opciones para los filtros: los predefinidos y los personalizados que aparecen en los registros. */
export function opcionesDeSintomas(registros: Registro[]): OpcionSintoma[] {
  const predefinidos = SINTOMAS.filter((s) => s.clave !== 'otro').map((s) => ({ clave: s.clave as string, etiqueta: s.etiqueta }));
  const personalizados = new Map<string, string>();
  for (const r of registros) {
    if (r.tipo === 'deposicion') continue;
    for (const s of r.sintomas) {
      if (s.clave !== 'otro') continue;
      const clave = claveDeSintoma(s);
      if (!personalizados.has(clave)) personalizados.set(clave, (s.otroTexto ?? '').trim() || 'Otro');
    }
  }
  const extra = [...personalizados.entries()]
    .map(([clave, etiqueta]) => ({ clave, etiqueta }))
    .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es'));
  return [...predefinidos, ...extra];
}

/* ---------- Detalles individuales de cada síntoma (V2.2) ---------- */

export const MAX_OBSERVACIONES_SINTOMA = 200;

type ConDetalle = Pick<SintomaRegistrado, 'inicioHora' | 'duracion' | 'observaciones'>;

export function tieneDetalleIndividual(s: ConDetalle): boolean {
  return Boolean(s.inicioHora || s.duracion || (s.observaciones ?? '').trim());
}

/** Partes del detalle de un síntoma, en texto plano. Solo incluye lo que la persona declaró. */
export function partesDeDetalle(s: ConDetalle): string[] {
  const partes: string[] = [];
  if (s.inicioHora) partes.push(`Hora de aparición: ${s.inicioHora}`);
  if (s.duracion === 'continua') partes.push('Todavía continúa');
  else if (s.duracion === 'desconocida') partes.push('Duración: no se conoce');
  else if (s.duracion) partes.push(`Duración: ${nombreDuracionSintoma(s.duracion).toLowerCase()}`);
  const obs = (s.observaciones ?? '').trim();
  if (obs) partes.push(`Observaciones: ${obs}`);
  return partes;
}

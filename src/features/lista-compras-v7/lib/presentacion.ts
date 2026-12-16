import { VARIANTES_SIN_TACC_HABILITADAS, obtenerVariantesActivas } from '../data/variantes';
import type { Enfoque, EstadoAlimento, Preparacion } from '../types';
import { resolverVariante } from './variantes';

/*
 * Reglas de presentación de nombres y marcas Sin TACC (UX04 y UX05).
 * No cambian ningún dato. Solo deciden qué texto se muestra.
 */

const RX_SIN_TACC = /sin\s+tacc/i;
const RX_SUFIJO_VARIANTE = /\s*\(\s*variante\s+sin\s+tacc\s*\)\s*$/i;

// Verdadero si el nombre ya dice que el alimento o la preparación es Sin TACC.
export function nombreIndicaSinTACC(nombre: string): boolean {
  return RX_SIN_TACC.test(nombre);
}

// La marca "sin TACC" junto a un alimento sustituto solo se agrega si el nombre no lo dice ya.
// Evita "Pan sin TACC (sin TACC)" y conserva "Harina de arroz (sin TACC)".
export function mostrarMarcaSustituto(item: {
  nombre: string;
  esSustitutoSinTACC: boolean;
}): boolean {
  return item.esSustitutoSinTACC && !nombreIndicaSinTACC(item.nombre);
}

// Si el título de la variante ya dice "sin TACC" en su cuerpo, se quita el sufijo "(variante sin TACC)" para no duplicarlo.
// Si el cuerpo no lo dice, el sufijo se conserva porque es la única señal de la adaptación en el título.
export function normalizarNombreVariante(nombre: string): string {
  if (!RX_SUFIJO_VARIANTE.test(nombre)) return nombre;
  const cuerpo = nombre.replace(RX_SUFIJO_VARIANTE, '').trim();
  return nombreIndicaSinTACC(cuerpo) ? cuerpo : nombre;
}

// Nombre que corresponde a los ingredientes efectivos. Con una variante Sin TACC vigente usa el nombre de la variante.
// El código de la preparación no cambia.
export function nombreEfectivoPreparacion(
  preparacion: Preparacion,
  enfoques: Enfoque[]
): string {
  const variante = varianteSinTACCVigente(preparacion, enfoques);
  if (!variante || !variante.nombre) return preparacion.nombre;
  return normalizarNombreVariante(variante.nombre);
}

// Variante Sin TACC vigente para la preparación y los enfoques elegidos. Devuelve null si se usa la preparación base.
export function varianteSinTACCVigente(preparacion: Preparacion, enfoques: Enfoque[]) {
  if (!VARIANTES_SIN_TACC_HABILITADAS || !enfoques.includes('Sin TACC')) return null;
  const variante = obtenerVariantesActivas().find(
    (v) =>
      v.codigoBase === preparacion.codigo &&
      v.tipo === 'sin_tacc' &&
      (v.estado === 'validada' || v.aprobacionCulinaria === true)
  );
  if (!variante || !variante.nombre) return null;
  // Misma regla de vigencia que resolverVariante.
  const resuelta = resolverVariante(preparacion, 'sin_tacc', obtenerVariantesActivas());
  return resuelta.esVariante ? variante : null;
}

const ETIQUETA_ESTADO_VISIBLE: Partial<Record<EstadoAlimento, string>> = {
  crudo: 'crudo',
  cocido: 'cocido',
  seco: 'seco',
};

// Estado que se muestra junto a la cantidad. Los ingredientes sin estado relevante no muestran nada.
export function estadoVisible(estado: EstadoAlimento): string | null {
  return ETIQUETA_ESTADO_VISIBLE[estado] ?? null;
}

export interface SustitucionSinTACC {
  original: string;
  sustituto: string;
}

// Sustituciones que aplica una variante Sin TACC aprobada. Compara los alimentos de la preparación base con los efectivos.
// No inventa nada: solo muestra qué alimento original sale y cuál entra según la variante vigente.
// Con la misma cantidad de salidas y entradas se emparejan en orden. Si no coinciden se agrupan en una sola sustitución.
export function sustitucionesSinTACC(
  alimentosBase: string[],
  alimentosEfectivos: string[]
): SustitucionSinTACC[] {
  const base = new Set(alimentosBase);
  const efectivos = new Set(alimentosEfectivos);
  const quitados = Array.from(new Set(alimentosBase.filter((a) => !efectivos.has(a))));
  const agregados = Array.from(new Set(alimentosEfectivos.filter((a) => !base.has(a))));
  if (quitados.length === 0 || agregados.length === 0) return [];
  if (quitados.length === agregados.length) {
    return quitados.map((original, i) => ({ original, sustituto: agregados[i] }));
  }
  return [{ original: quitados.join(' y '), sustituto: agregados.join(' y ') }];
}

export interface ClasificacionProductosSinTACC {
  // Productos envasados o procesados que requieren verificar sello oficial y registro vigente.
  aVerificar: string[];
  // Alimentos naturalmente sin gluten según el estado aprobado. No requieren sustitución ni verificación de sello.
  sinVerificacion: string[];
}

// Separa los alimentos efectivos según su estado de gluten aprobado. Los alimentos con gluten no se clasifican aquí.
export function clasificarProductosSinTACC(
  alimentosEfectivos: string[],
  estadoDe: (alimento: string) => string
): ClasificacionProductosSinTACC {
  const unicos = Array.from(new Set(alimentosEfectivos));
  return {
    aVerificar: unicos.filter((a) => estadoDe(a) === 'requiere_verificacion'),
    sinVerificacion: unicos.filter((a) => estadoDe(a) === 'natural'),
  };
}

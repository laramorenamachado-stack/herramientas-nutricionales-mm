import type { Registro } from '../tipos';
import { sumarDias } from './fechas';

/*
 * Datos de demostración para «Ver ejemplo». Son ficticios, se generan en memoria y nunca se guardan.
 * Los ids empiezan con "ejemplo-" para distinguirlos de cualquier registro personal.
 */
export const PREFIJO_EJEMPLO = 'ejemplo-';

export function generarEjemplo(hoy: string): Registro[] {
  const t = 1;
  const base = (n: number, dia: number, hora: string) => ({
    id: `${PREFIJO_EJEMPLO}${n}`,
    fecha: sumarDias(hoy, -dia),
    hora,
    observaciones: '',
    creadoEn: t,
    actualizadoEn: t,
  });
  return [
    { ...base(1, 6, '08:30'), tipo: 'comida', momento: 'desayuno', alimentos: 'Café con leche y tostadas', evaluacion: 'sin_sintomas', sintomas: [] },
    { ...base(2, 6, '13:15'), tipo: 'comida', momento: 'almuerzo', alimentos: 'Ensalada y pollo al horno', evaluacion: 'sin_sintomas', sintomas: [] },
    { ...base(3, 5, '13:00'), tipo: 'comida', momento: 'almuerzo', alimentos: 'Pasta con salsa', evaluacion: 'con_sintomas', sintomas: [{ clave: 'distension', intensidad: 3 }, { clave: 'gases', intensidad: 2 }], detalle: { inicioRelativo: 'entre_30_60' } },
    { ...base(4, 5, '21:00'), tipo: 'deposicion', bristol: 5 },
    { ...base(5, 4, '10:00'), tipo: 'sintoma', sintomas: [{ clave: 'acidez', intensidad: 2 }] },
    { ...base(6, 4, '20:30'), tipo: 'comida', momento: 'cena', alimentos: 'Sopa de verduras', evaluacion: 'pendiente', sintomas: [] },
    { ...base(7, 3, '08:00'), tipo: 'deposicion', bristol: 4 },
    { ...base(8, 3, '15:30'), tipo: 'comida', momento: 'merienda', alimentos: 'Yogur con frutas', evaluacion: 'con_sintomas', sintomas: [{ clave: 'distension', intensidad: 4 }, { clave: 'dolor', intensidad: 3 }], detalle: { inicioRelativo: 'menos_30', continua: false } },
    { ...base(9, 2, '09:00'), tipo: 'deposicion', bristol: 6 },
    { ...base(10, 2, '19:00'), tipo: 'deposicion', bristol: 6 },
    { ...base(11, 1, '07:45'), tipo: 'deposicion', bristol: 3 },
    { ...base(12, 1, '12:30'), tipo: 'comida', momento: 'almuerzo', alimentos: 'Arroz con verduras', evaluacion: 'sin_sintomas', sintomas: [] },
    { ...base(13, 0, '09:15'), tipo: 'sintoma', sintomas: [{ clave: 'gases', intensidad: 1 }, { clave: 'pesadez', intensidad: 2 }] },
  ] as Registro[];
}

export const esRegistroDeEjemplo = (r: Registro): boolean => r.id.startsWith(PREFIJO_EJEMPLO);

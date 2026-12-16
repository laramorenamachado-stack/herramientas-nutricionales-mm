import { BRISTOL } from '../catalogos';
import { describirRegistro, TEXTO_TIPO } from './descripcion';
import { agruparPorFecha, distribucionBristol, enRango, frecuenciaSintomas, resumenPeriodo, type Rango } from './estadisticas';
import { fechaConAnio } from './fechas';
import type { Registro } from '../tipos';

/** Resumen descriptivo de un período para llevar a la consulta. No interpreta ni recomienda. */
export interface ResumenImprimible {
  rango: Rango;
  total: number;
  cifras: ReturnType<typeof resumenPeriodo>;
  frecuencia: ReturnType<typeof frecuenciaSintomas>;
  bristol: { tipo: number; titulo: string; cantidad: number }[];
  dias: {
    fecha: string;
    fechaTexto: string;
    registros: { hora: string; tipo: string; titulo: string; lineas: string[] }[];
  }[];
}

export function generarResumen(registros: Registro[], rango: Rango): ResumenImprimible {
  const delRango = registros.filter((r) => enRango(r, rango));
  const distribucion = distribucionBristol(delRango, rango);
  return {
    rango,
    total: delRango.length,
    cifras: resumenPeriodo(delRango, rango),
    frecuencia: frecuenciaSintomas(delRango, rango, 'episodios'),
    bristol: BRISTOL.map((b) => ({ tipo: b.tipo, titulo: b.titulo, cantidad: distribucion[b.tipo] })).filter((b) => b.cantidad > 0),
    // Cronológico ascendente: de la fecha más antigua a la más reciente, como se lee un diario.
    dias: agruparPorFecha(delRango)
      .reverse()
      .map((g) => ({
        fecha: g.fecha,
        fechaTexto: fechaConAnio(g.fecha),
        registros: g.registros.map((r) => {
          const d = describirRegistro(r);
          return { hora: r.hora, tipo: TEXTO_TIPO[r.tipo], titulo: d.titulo, lineas: d.lineas };
        }),
      })),
  };
}

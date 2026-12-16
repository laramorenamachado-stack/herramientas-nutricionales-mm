import {
  nombreDuracion,
  nombreInicioRelativo,
  nombreIntensidad,
  nombreMomento,
  nombreSintoma,
  ESFUERZOS,
  NIVELES_DESCANSO,
  NIVELES_ESTRES,
  URGENCIAS,
} from '../catalogos';
import type { Registro, SintomaRegistrado } from '../tipos';
import { partesDeDetalle } from './sintomas';

export function textoSintoma(s: SintomaRegistrado): string {
  const nombre = s.clave === 'otro' && s.otroTexto ? s.otroTexto : nombreSintoma(s.clave);
  return `${nombre} (${nombreIntensidad(s.intensidad)}, ${s.intensidad} de 5)`;
}

export function nombreDeSintoma(s: SintomaRegistrado): string {
  return s.clave === 'otro' && s.otroTexto ? s.otroTexto : nombreSintoma(s.clave);
}

export const TEXTO_TIPO: Record<Registro['tipo'], string> = {
  comida: 'Comida',
  sintoma: 'Síntomas',
  deposicion: 'Deposición',
};

export function textoEvaluacion(r: Registro): string | null {
  if (r.tipo !== 'comida') return null;
  if (r.evaluacion === 'sin_sintomas') return 'Sin síntomas';
  if (r.evaluacion === 'pendiente') return 'Pendiente de evaluar';
  return 'Con síntomas';
}

/** Una línea por síntoma que tenga detalles propios. Los síntomas sin detalles no generan línea. */
export function lineasDeDetalleIndividual(sintomas: SintomaRegistrado[]): string[] {
  return sintomas.flatMap((s) => {
    const partes = partesDeDetalle(s);
    return partes.length > 0 ? [`Detalle de ${nombreDeSintoma(s)} · ${partes.join(' · ')}`] : [];
  });
}

/** Título corto y líneas de detalle, en texto plano. Lo usan las tarjetas, el detalle y el resumen para la consulta. */
export function describirRegistro(r: Registro): { titulo: string; lineas: string[] } {
  const lineas: string[] = [];
  let titulo = '';
  if (r.tipo === 'comida') {
    titulo = nombreMomento(r.momento);
    lineas.push(r.alimentos ? `Alimentos: ${r.alimentos}` : 'Registro anterior sin detalle de alimentos');
    const evaluacion = textoEvaluacion(r);
    if (evaluacion) lineas.push(`Cómo se sintió: ${evaluacion}`);
    if (r.sintomas.length > 0) lineas.push(`Síntomas: ${r.sintomas.map(textoSintoma).join(', ')}`);
    lineas.push(...lineasDeDetalleIndividual(r.sintomas));
  } else if (r.tipo === 'sintoma') {
    titulo = r.sintomas.map((s) => nombreDeSintoma(s)).join(', ');
    lineas.push(`Síntomas: ${r.sintomas.map(textoSintoma).join(', ')}`);
    lineas.push(...lineasDeDetalleIndividual(r.sintomas));
  } else {
    titulo = `Deposición, tipo ${r.bristol} de Bristol`;
    if (r.urgencia) lineas.push(`Urgencia: ${URGENCIAS.find((u) => u.clave === r.urgencia)?.etiqueta ?? ''}`);
    if (r.esfuerzo) lineas.push(`Esfuerzo: ${ESFUERZOS.find((e) => e.clave === r.esfuerzo)?.etiqueta ?? ''}`);
    if (r.incompleta === true) lineas.push('Sensación de evacuación incompleta: sí');
    if (r.incompleta === false) lineas.push('Sensación de evacuación incompleta: no');
  }
  if (r.tipo !== 'deposicion' && r.detalle) {
    if (r.detalle.inicioRelativo) lineas.push(`Cuándo comenzaron: ${nombreInicioRelativo(r.detalle.inicioRelativo)}`);
    // Datos generales de registros anteriores a V2.2. Se muestran como del registro completo, nunca como de un síntoma.
    if (r.detalle.inicioHora) lineas.push(`Hora de inicio (general del registro): ${r.detalle.inicioHora}`);
    if (r.detalle.duracion) lineas.push(`Duración aproximada (general del registro): ${nombreDuracion(r.detalle.duracion)}`);
    if (r.detalle.continua === true) lineas.push('Los síntomas continúan (dato general del registro)');
    if (r.detalle.continua === false) lineas.push('Los síntomas ya terminaron (dato general del registro)');
  }
  if (r.factores) {
    const f = r.factores;
    if (f.estres) lineas.push(`Estrés percibido: ${NIVELES_ESTRES.find((n) => n.clave === f.estres)?.etiqueta ?? ''}`);
    if (f.descanso) lineas.push(`Calidad del descanso: ${NIVELES_DESCANSO.find((n) => n.clave === f.descanso)?.etiqueta ?? ''}`);
    if (f.actividad) lineas.push(`Actividad física: ${f.actividad}`);
    if (f.medicacion) lineas.push(`Medicación o suplementos: ${f.medicacion}`);
    if (f.otros) lineas.push(`Otros acontecimientos: ${f.otros}`);
  }
  if (r.observaciones) {
    const conSintomas = r.tipo !== 'deposicion' && r.sintomas.length > 0;
    lineas.push(`${conSintomas ? 'Observaciones generales' : 'Observaciones'}: ${r.observaciones}`);
  }
  return { titulo, lineas };
}

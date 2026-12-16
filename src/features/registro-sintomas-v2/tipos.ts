/*
 * Registro de síntomas V2. Modelo de datos.
 * Los registros describen lo que la persona declara. Ningún campo implica causalidad ni diagnóstico.
 */

export type TipoRegistro = 'comida' | 'sintoma' | 'deposicion';

export type MomentoComida = 'desayuno' | 'almuerzo' | 'merienda' | 'cena' | 'colacion' | 'otro';

/** Cómo se sintió la persona después de comer. 'pendiente' es "Todavía no lo sé". Un campo vacío nunca equivale a 'sin_sintomas'. */
export type EvaluacionComida = 'sin_sintomas' | 'con_sintomas' | 'pendiente';

export type ClaveSintoma =
  | 'distension'
  | 'dolor'
  | 'gases'
  | 'acidez'
  | 'reflujo'
  | 'nauseas'
  | 'vomitos'
  | 'diarrea'
  | 'constipacion'
  | 'pesadez'
  | 'saciedad'
  | 'otro';

export type Intensidad = 1 | 2 | 3 | 4 | 5;

export type InicioRelativo =
  | 'antes'
  | 'durante'
  | 'menos_30'
  | 'entre_30_60'
  | 'entre_1_3h'
  | 'mas_3h'
  | 'no_recuerdo';

export type DuracionClave = 'menos_30' | 'entre_30_60' | 'entre_1_3h' | 'mas_3h';

export type NivelTresPasos = 'bajo' | 'medio' | 'alto';
export type DescansoClave = 'malo' | 'regular' | 'bueno';

/** Cuánto duró un síntoma. Además de los tramos, la persona puede indicar que todavía continúa o que no sabe cuánto duró. */
export type DuracionSintoma = DuracionClave | 'continua' | 'desconocida';

export interface SintomaRegistrado {
  clave: ClaveSintoma;
  /** Solo con clave 'otro'. */
  otroTexto?: string;
  intensidad: Intensidad;
  /*
   * Detalles individuales y opcionales de este síntoma (V2.2). Si faltan, no se sabe nada: nunca se completan con los
   * datos generales del registro. Describen lo que la persona declara, no una causa.
   */
  /** Hora de aparición, HH:MM. */
  inicioHora?: string;
  duracion?: DuracionSintoma;
  /** Observaciones de este síntoma. Las del registro completo están en `observaciones` del registro. */
  observaciones?: string;
}

export interface FactoresContexto {
  estres?: NivelTresPasos | null;
  descanso?: DescansoClave | null;
  actividad?: string;
  medicacion?: string;
  otros?: string;
}

/**
 * Detalle general del registro. Desde V2.2 la hora, la duración y si continúa se registran por síntoma.
 * Estos campos siguen existiendo para los registros anteriores, que se conservan tal como se guardaron y no se
 * reparten entre los síntomas. `inicioRelativo` describe cuándo comenzaron respecto de la comida.
 */
export interface DetalleSintomas {
  inicioHora?: string;
  duracion?: DuracionClave | null;
  continua?: boolean | null;
  /** Solo si los síntomas están asociados a una comida. Describe una relación temporal, no una causa. */
  inicioRelativo?: InicioRelativo | null;
}

interface RegistroBase {
  id: string;
  fecha: string; // AAAA-MM-DD
  hora: string; // HH:MM o vacío
  observaciones: string;
  factores?: FactoresContexto;
  creadoEn: number;
  actualizadoEn: number;
  /** Viene del registro de síntomas anterior a V2. */
  migrado?: boolean;
}

export interface RegistroComida extends RegistroBase {
  tipo: 'comida';
  momento: MomentoComida;
  alimentos: string;
  evaluacion: EvaluacionComida;
  /** Solo con evaluacion 'con_sintomas'. */
  sintomas: SintomaRegistrado[];
  detalle?: DetalleSintomas;
}

export interface RegistroSintoma extends RegistroBase {
  tipo: 'sintoma';
  sintomas: SintomaRegistrado[];
  detalle?: DetalleSintomas;
}

export type TipoBristol = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type UrgenciaClave = 'sin_urgencia' | 'leve' | 'marcada';
export type EsfuerzoClave = 'sin_esfuerzo' | 'leve' | 'marcado';

export interface RegistroDeposicion extends RegistroBase {
  tipo: 'deposicion';
  bristol: TipoBristol;
  urgencia?: UrgenciaClave | null;
  esfuerzo?: EsfuerzoClave | null;
  incompleta?: boolean | null;
}

export type Registro = RegistroComida | RegistroSintoma | RegistroDeposicion;

export interface EstadoGuardado {
  registros: Registro[];
  /** True cuando ya se evaluó el registro anterior a V2 de esta persona. Evita migrar dos veces. */
  migrado: boolean;
}

export type PeriodoClave = '7' | '30' | 'todo';

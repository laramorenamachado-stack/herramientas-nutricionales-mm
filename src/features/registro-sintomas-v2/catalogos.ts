import type {
  ClaveSintoma,
  DescansoClave,
  DuracionClave,
  DuracionSintoma,
  EsfuerzoClave,
  InicioRelativo,
  Intensidad,
  MomentoComida,
  NivelTresPasos,
  TipoBristol,
  UrgenciaClave,
} from './tipos';

export const MOMENTOS: ReadonlyArray<{ clave: MomentoComida; etiqueta: string }> = [
  { clave: 'desayuno', etiqueta: 'Desayuno' },
  { clave: 'almuerzo', etiqueta: 'Almuerzo' },
  { clave: 'merienda', etiqueta: 'Merienda' },
  { clave: 'cena', etiqueta: 'Cena' },
  { clave: 'colacion', etiqueta: 'Colación' },
  { clave: 'otro', etiqueta: 'Otro' },
];

export const SINTOMAS: ReadonlyArray<{ clave: ClaveSintoma; etiqueta: string }> = [
  { clave: 'distension', etiqueta: 'Distensión abdominal' },
  { clave: 'dolor', etiqueta: 'Dolor abdominal' },
  { clave: 'gases', etiqueta: 'Gases' },
  { clave: 'acidez', etiqueta: 'Acidez' },
  { clave: 'reflujo', etiqueta: 'Reflujo o regurgitación' },
  { clave: 'nauseas', etiqueta: 'Náuseas' },
  { clave: 'vomitos', etiqueta: 'Vómitos' },
  { clave: 'diarrea', etiqueta: 'Diarrea' },
  { clave: 'constipacion', etiqueta: 'Constipación' },
  { clave: 'pesadez', etiqueta: 'Pesadez' },
  { clave: 'saciedad', etiqueta: 'Saciedad precoz' },
  { clave: 'otro', etiqueta: 'Otro' },
];

/** Escala de cinco niveles. Los colores van de un tono claro a bordó. El texto de cada nivel siempre acompaña al color. */
export const INTENSIDADES: ReadonlyArray<{
  nivel: Intensidad;
  etiqueta: string;
  fondo: string;
  texto: string;
}> = [
  { nivel: 1, etiqueta: 'Mínima', fondo: '#F3E6C4', texto: '#1A2B26' },
  { nivel: 2, etiqueta: 'Leve', fondo: '#F1B85F', texto: '#1A2B26' },
  { nivel: 3, etiqueta: 'Moderada', fondo: '#E8742A', texto: '#1A2B26' },
  { nivel: 4, etiqueta: 'Fuerte', fondo: '#932741', texto: '#FFFFFF' },
  { nivel: 5, etiqueta: 'Intensa', fondo: '#782438', texto: '#FFFFFF' },
];

export const INICIOS_RELATIVOS: ReadonlyArray<{ clave: InicioRelativo; etiqueta: string }> = [
  { clave: 'antes', etiqueta: 'Antes de comer' },
  { clave: 'durante', etiqueta: 'Durante la comida' },
  { clave: 'menos_30', etiqueta: 'Menos de 30 minutos después' },
  { clave: 'entre_30_60', etiqueta: 'Entre 30 minutos y 1 hora después' },
  { clave: 'entre_1_3h', etiqueta: 'Entre 1 y 3 horas después' },
  { clave: 'mas_3h', etiqueta: 'Más de 3 horas después' },
  { clave: 'no_recuerdo', etiqueta: 'No lo recuerdo' },
];

export const DURACIONES: ReadonlyArray<{ clave: DuracionClave; etiqueta: string }> = [
  { clave: 'menos_30', etiqueta: 'Menos de 30 minutos' },
  { clave: 'entre_30_60', etiqueta: 'Entre 30 minutos y 1 hora' },
  { clave: 'entre_1_3h', etiqueta: 'Entre 1 y 3 horas' },
  { clave: 'mas_3h', etiqueta: 'Más de 3 horas' },
];

/** Duración de un síntoma individual: los tramos más «Todavía continúa» y «No sé cuánto duró». */
export const DURACIONES_SINTOMA: ReadonlyArray<{ clave: DuracionSintoma; etiqueta: string }> = [
  ...DURACIONES,
  { clave: 'continua', etiqueta: 'Todavía continúa' },
  { clave: 'desconocida', etiqueta: 'No sé cuánto duró' },
];

export const NIVELES_ESTRES: ReadonlyArray<{ clave: NivelTresPasos; etiqueta: string }> = [
  { clave: 'bajo', etiqueta: 'Bajo' },
  { clave: 'medio', etiqueta: 'Medio' },
  { clave: 'alto', etiqueta: 'Alto' },
];

export const NIVELES_DESCANSO: ReadonlyArray<{ clave: DescansoClave; etiqueta: string }> = [
  { clave: 'malo', etiqueta: 'Malo' },
  { clave: 'regular', etiqueta: 'Regular' },
  { clave: 'bueno', etiqueta: 'Bueno' },
];

export const URGENCIAS: ReadonlyArray<{ clave: UrgenciaClave; etiqueta: string }> = [
  { clave: 'sin_urgencia', etiqueta: 'Sin urgencia' },
  { clave: 'leve', etiqueta: 'Urgencia leve' },
  { clave: 'marcada', etiqueta: 'Urgencia marcada' },
];

export const ESFUERZOS: ReadonlyArray<{ clave: EsfuerzoClave; etiqueta: string }> = [
  { clave: 'sin_esfuerzo', etiqueta: 'Sin esfuerzo' },
  { clave: 'leve', etiqueta: 'Esfuerzo leve' },
  { clave: 'marcado', etiqueta: 'Esfuerzo marcado' },
];

/** Descripciones de la escala de Bristol en español, como las usa la consigna. */
export const BRISTOL: ReadonlyArray<{ tipo: TipoBristol; titulo: string; descripcion: string }> = [
  { tipo: 1, titulo: 'Tipo 1', descripcion: 'Bolas duras separadas' },
  { tipo: 2, titulo: 'Tipo 2', descripcion: 'Forma alargada con grumos' },
  { tipo: 3, titulo: 'Tipo 3', descripcion: 'Forma alargada con grietas en la superficie' },
  { tipo: 4, titulo: 'Tipo 4', descripcion: 'Forma alargada lisa y blanda' },
  { tipo: 5, titulo: 'Tipo 5', descripcion: 'Fragmentos blandos con bordes definidos' },
  { tipo: 6, titulo: 'Tipo 6', descripcion: 'Fragmentos pastosos con bordes irregulares' },
  { tipo: 7, titulo: 'Tipo 7', descripcion: 'Líquida sin partes sólidas' },
];

export const REFERENCIA_BRISTOL =
  'Lewis SJ, Heaton KW. Stool form scale as a useful guide to intestinal transit time. Scandinavian Journal of Gastroenterology. 1997;32(9):920-924. doi:10.3109/00365529709011203';

export const URL_REFERENCIA_BRISTOL = 'https://doi.org/10.3109/00365529709011203';

export const TEXTO_PRIVACIDAD = 'Tus registros se guardan en este navegador. Podés editarlos o eliminarlos cuando quieras.';
export const TEXTO_PRIVACIDAD_SECUNDARIO =
  'Si cambiás de dispositivo o borrás los datos del navegador, tus registros no estarán disponibles.';
export const TEXTO_ACLARACION =
  'Esta herramienta facilita el registro de la alimentación y los síntomas para acompañar la consulta nutricional. No establece diagnósticos ni reemplaza la evaluación profesional.';

export const SIGNOS_DE_ALARMA: ReadonlyArray<string> = [
  'Sangre en las heces, heces negras o vómitos con sangre',
  'Dolor abdominal intenso o que no cede',
  'Signos de deshidratación, como sed intensa, orina escasa o muy oscura, mareos o boca seca',
  'Vómitos o diarrea que no paran',
  'Fiebre alta con síntomas digestivos',
  'Dificultad para tragar o pérdida de peso sin explicación',
];

export const nombreMomento = (clave: MomentoComida): string => MOMENTOS.find((m) => m.clave === clave)?.etiqueta ?? 'Otro';
export const nombreSintoma = (clave: ClaveSintoma): string => SINTOMAS.find((s) => s.clave === clave)?.etiqueta ?? 'Otro';
export const nombreIntensidad = (nivel: Intensidad): string => INTENSIDADES.find((i) => i.nivel === nivel)?.etiqueta ?? '';
export const nombreInicioRelativo = (clave: InicioRelativo): string => INICIOS_RELATIVOS.find((i) => i.clave === clave)?.etiqueta ?? '';
export const nombreDuracionSintoma = (clave: DuracionSintoma): string => DURACIONES_SINTOMA.find((d) => d.clave === clave)?.etiqueta ?? '';
export const nombreDuracion = (clave: DuracionClave): string => DURACIONES.find((d) => d.clave === clave)?.etiqueta ?? '';

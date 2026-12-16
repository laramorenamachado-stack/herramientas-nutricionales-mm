/*
 * UX-14. Identificación cromática de los enfoques alimentarios. Única fuente de los colores de las etiquetas.
 * Ningún componente define colores propios para estas etiquetas: todos usan estas clases.
 * Sin TACC (azul sólido) y Adaptable a Sin TACC (azul con contorno) se distinguen también por el texto y por el contorno,
 * así que el color no es la única señal.
 */
export type EtiquetaEnfoque =
  | 'Vegetariano'
  | 'Sin TACC'
  | 'Proteico'
  | 'Adaptable a Sin TACC'
  | 'Sin enfoque específico';

export interface ColoresEnfoque {
  fondo: string;
  texto: string;
  // Solo la etiqueta Adaptable a Sin TACC lleva contorno propio.
  contorno: string | null;
}

export const PALETA_ENFOQUE: Record<EtiquetaEnfoque, ColoresEnfoque> = {
  Vegetariano: { fondo: '#477447', texto: '#FFFFFF', contorno: null },
  'Sin TACC': { fondo: '#35658C', texto: '#FFFFFF', contorno: null },
  Proteico: { fondo: '#782438', texto: '#FFFFFF', contorno: null },
  'Adaptable a Sin TACC': { fondo: '#FFFFFF', texto: '#35658C', contorno: '#35658C' },
  'Sin enfoque específico': { fondo: '#716C62', texto: '#FFFFFF', contorno: null },
};

// Clases completas y literales, para que Tailwind las detecte al compilar.
const CLASES_COLOR: Record<EtiquetaEnfoque, string> = {
  Vegetariano: 'border border-[#477447] bg-[#477447] text-white',
  'Sin TACC': 'border border-[#35658C] bg-[#35658C] text-white',
  Proteico: 'border border-[#782438] bg-[#782438] text-white',
  'Adaptable a Sin TACC': 'border border-[#35658C] bg-white text-[#35658C]',
  'Sin enfoque específico': 'border border-[#716C62] bg-[#716C62] text-white',
};

export type TamanoEtiqueta = 'compacta' | 'detalle';

const CLASES_TAMANO: Record<TamanoEtiqueta, string> = {
  compacta: 'rounded-md px-2 py-0.5 text-xs font-bold',
  detalle: 'rounded-lg px-2.5 py-1 text-xs font-bold',
};

export function esEtiquetaEnfoque(valor: string): valor is EtiquetaEnfoque {
  return Object.prototype.hasOwnProperty.call(PALETA_ENFOQUE, valor);
}

export function claseEtiquetaEnfoque(etiqueta: string, tamano: TamanoEtiqueta = 'compacta'): string {
  const color = esEtiquetaEnfoque(etiqueta)
    ? CLASES_COLOR[etiqueta]
    : 'border border-[#1F4036]/40 bg-white text-[#1F4036]';
  return `${CLASES_TAMANO[tamano]} ${color}`;
}

// Clases del selector de enfoques. Seleccionado: fondo sólido del color del enfoque con marca de verificación.
// No seleccionado: tarjeta blanca con el color solo en el icono.
export const CLASES_SELECTOR: Record<
  EtiquetaEnfoque,
  { seleccionado: string; icono: string }
> = {
  Vegetariano: {
    seleccionado: 'border-[#477447] bg-[#477447] text-white',
    icono: 'bg-[#477447] text-white',
  },
  'Sin TACC': {
    seleccionado: 'border-[#35658C] bg-[#35658C] text-white',
    icono: 'bg-[#35658C] text-white',
  },
  Proteico: {
    seleccionado: 'border-[#782438] bg-[#782438] text-white',
    icono: 'bg-[#782438] text-white',
  },
  'Adaptable a Sin TACC': {
    seleccionado: 'border-[#35658C] bg-white text-[#35658C]',
    icono: 'bg-white text-[#35658C]',
  },
  'Sin enfoque específico': {
    seleccionado: 'border-[#716C62] bg-[#716C62] text-white',
    icono: 'bg-[#716C62] text-white',
  },
};

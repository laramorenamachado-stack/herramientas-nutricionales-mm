import { claseEtiquetaEnfoque, type TamanoEtiqueta } from '../lib/estilosEnfoque';

interface EtiquetaAlimentariaProps {
  marca: string;
  tamano?: TamanoEtiqueta;
}

// UX-14. Etiqueta alimentaria con los colores aprobados. Es el único componente que las dibuja.
export function EtiquetaAlimentaria({ marca, tamano = 'compacta' }: EtiquetaAlimentariaProps) {
  return <span className={claseEtiquetaEnfoque(marca, tamano)}>{marca}</span>;
}

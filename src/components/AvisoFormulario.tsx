import React from 'react';
import type { LegalPageType } from './LegalPage';

interface AvisoFormularioProps {
  onOpenLegal: (page: LegalPageType, anchor?: string) => void;
  className?: string;
}

/** Aviso de privacidad junto al botón que lleva al formulario de lista de espera. */
export const AvisoFormulario: React.FC<AvisoFormularioProps> = ({ onOpenLegal, className = '' }) => (
  <p className={`text-[16px] leading-[1.5] ${className}`}>
    Los datos que dejes en el formulario se usan solo para contactarte y verificar tu matrícula. Más información en el{' '}
    <a
      href="#pie-legal"
      onClick={(e) => {
        e.preventDefault();
        onOpenLegal('aviso-legal', 'politica-de-privacidad');
      }}
      className="font-bold underline underline-offset-4"
    >
      aviso legal y la política de privacidad
    </a>
    .
  </p>
);

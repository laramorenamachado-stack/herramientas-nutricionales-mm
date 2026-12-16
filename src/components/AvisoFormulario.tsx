import React from 'react';
import type { LegalPageType } from './LegalPage';

interface AvisoFormularioProps {
  onOpenLegal: (page: LegalPageType, anchor?: string) => void;
  className?: string;
  testId?: string;
}

/** Aviso de privacidad junto a los botones que llevan al formulario de lista de espera. */
export const AvisoFormulario: React.FC<AvisoFormularioProps> = ({
  onOpenLegal,
  className = '',
  testId = 'enlace-privacidad',
}) => (
  <p className={`text-[16px] leading-[1.5] ${className}`}>
    Tus datos se utilizarán para gestionar tu solicitud y contactarte sobre el acceso a la plataforma.{' '}
    <a
      href="#/aviso-legal"
      data-testid={testId}
      onClick={(e) => {
        e.preventDefault();
        onOpenLegal('aviso-legal', 'politica-de-privacidad');
      }}
      className="font-bold underline underline-offset-4"
    >
      Consultá nuestra Política de privacidad
    </a>
    .
  </p>
);

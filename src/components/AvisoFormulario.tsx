import React from 'react';
import type { LegalPageType } from './LegalPage';

interface AvisoFormularioProps {
  onOpenLegal: (page: LegalPageType, anchor?: string) => void;
  className?: string;
  testId?: string;
  /** secundario: tipografía de 13 px para el aviso del hero. */
  size?: 'normal' | 'secundario';
}

/** Aviso de privacidad junto a los botones que llevan al formulario de lista de espera. */
export const AvisoFormulario: React.FC<AvisoFormularioProps> = ({
  onOpenLegal,
  className = '',
  testId = 'enlace-privacidad',
  size = 'normal',
}) => (
  <p
    data-testid={size === 'secundario' ? 'aviso-privacidad-secundario' : undefined}
    className={`${size === 'secundario' ? 'text-[13px] leading-[1.45]' : 'text-[16px] leading-[1.5]'} ${className}`}
  >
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

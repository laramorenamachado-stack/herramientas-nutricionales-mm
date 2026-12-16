import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CONFIG } from '../config';

interface WaitlistButtonProps {
  className?: string;
}

export const WaitlistButton: React.FC<WaitlistButtonProps> = ({
  className = '',
}) => {
  const formUrl = CONFIG.FORM_URL.trim();

  if (!formUrl) {
    return (
      <span
        className={`inline-flex min-h-[48px] items-center justify-center rounded-lg border-2 border-dashed border-[#1F4036] bg-[#FBE9C0] px-6 py-3 text-[17px] font-bold text-[#1A2B26] ${className}`}
      >
        [COMPLETAR] enlace del formulario
      </span>
    );
  }

  return (
    <a
      href={formUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#B4500F] px-5 py-3 text-center text-[17px] font-bold text-white shadow-sm transition-transform duration-150 hover:bg-[#9C440C] active:scale-[0.98] max-w-full sm:px-7 sm:whitespace-nowrap sm:shrink-0 motion-reduce:transition-none motion-reduce:active:scale-100 ${className}`}
    >
      <span>Sumarme a la lista de espera</span>
      <ArrowUpRight className="h-5 w-5 shrink-0" aria-hidden="true" />
    </a>
  );
};

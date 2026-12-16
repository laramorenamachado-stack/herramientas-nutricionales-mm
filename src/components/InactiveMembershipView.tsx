import React from 'react';
import { LogOut, MessageCircle } from 'lucide-react';
import { CONFIG } from '../config';

interface InactiveMembershipViewProps {
  email?: string | null;
  onSignOut: () => void;
  onBackToShowcase: () => void;
}

export const InactiveMembershipView: React.FC<InactiveMembershipViewProps> = ({
  email,
  onSignOut,
  onBackToShowcase,
}) => {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl items-center px-4 py-14 sm:px-6">
      <div className="w-full rounded-2xl border-2 border-[#1F4036] bg-[#F8F4E4] p-7 text-center shadow-sm sm:p-10">
        {email && (
          <p className="text-[17px] text-[#4A5A4E]">
            Sesión iniciada como <span className="font-bold">{email}</span>
          </p>
        )}

        <h1 className="mt-3 font-display text-[28px] font-bold leading-snug text-[#1F4036] sm:text-[32px]">
          Estado de tu acceso
        </h1>

        <p className="mt-4 rounded-xl border border-[#932741]/30 bg-[#FBE9C0] px-5 py-4 text-[18px] font-bold leading-[1.6] text-[#1A2B26]">
          Tu membresía no está activa. Escribí por WhatsApp al{' '}
          {CONFIG.WHATSAPP.display}
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href={CONFIG.WHATSAPP.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#B4500F] px-6 py-3 text-[17px] font-bold text-white transition-colors hover:bg-[#932741]"
          >
            <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Escribir por WhatsApp al {CONFIG.WHATSAPP.display}</span>
          </a>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4 border-t border-[#1F4036]/15 pt-6">
          <button
            type="button"
            onClick={onBackToShowcase}
            className="min-h-[48px] rounded-lg border border-[#1F4036]/35 bg-[#F8F4E4] px-5 py-2.5 text-[17px] font-bold text-[#1F4036] hover:bg-[#E6E8C8]"
          >
            Volver a la vitrina pública
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#932741]/40 bg-[#F8F4E4] px-5 py-2.5 text-[17px] font-bold text-[#932741] hover:bg-[#FBE9C0]"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>
    </main>
  );
};

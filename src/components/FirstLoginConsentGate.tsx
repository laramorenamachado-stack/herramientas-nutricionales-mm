import React, { useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { LogOut } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { LegalPageType } from './LegalPage';

interface FirstLoginConsentGateProps {
  userDocId: string;
  userEmail: string;
  onAccepted: () => void;
  onOpenLegal: (page: LegalPageType) => void;
  onSignOut: () => void;
}

export const FirstLoginConsentGate: React.FC<FirstLoginConsentGateProps> = ({
  userDocId,
  userEmail,
  onAccepted,
  onOpenLegal,
  onSignOut,
}) => {
  const [legalChecked, setLegalChecked] = useState(false);
  const [noticesChecked, setNoticesChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!legalChecked) {
      setErrorMsg(
        'Para ingresar a los materiales tenés que tildar la aceptación del Aviso Legal.'
      );
      return;
    }

    setErrorMsg('');
    setSaving(true);
    const nowIso = new Date().toISOString();
    const path = `usuarios/${userDocId}`;

    try {
      await updateDoc(doc(db, 'usuarios', userDocId), {
        aceptoAvisoLegal: true,
        aceptoAvisoLegalFecha: nowIso,
        aceptaAvisos: noticesChecked ? 'si' : 'no',
        aceptaAvisosFecha: nowIso,
        actualizadoEn: serverTimestamp(),
      });
      onAccepted();
    } catch (error) {
      setSaving(false);
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl items-center px-4 py-14 sm:px-6">
      <div className="w-full rounded-2xl border-2 border-[#1F4036] bg-[#F8F4E4] p-7 text-[#1A2B26] shadow-sm sm:p-10">
        <p className="text-[17px] text-[#4A5A4E]">
          Primer ingreso · <span className="font-bold">{userEmail}</span>
        </p>

        <h1 className="mt-2 font-display text-[28px] font-bold leading-snug text-[#1F4036] sm:text-[32px]">
          Antes de ver los materiales
        </h1>

        <p className="mt-3 text-[17px] leading-[1.6] text-[#1A2B26]">
          Revisá y confirmá las condiciones de acceso para habilitar tu panel.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {errorMsg && (
            <p
              role="alert"
              className="rounded-lg border-2 border-[#B3261E] bg-[#F8F4E4] px-4 py-3 text-[17px] font-bold text-[#B3261E]"
            >
              {errorMsg}
            </p>
          )}

          <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-[#1F4036]/30 bg-[#E6E8C8]/65 p-4 text-[17px] leading-[1.6]">
            <input
              type="checkbox"
              checked={legalChecked}
              onChange={(e) => setLegalChecked(e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-[#1F4036]"
            />
            <span>
              Acepto el{' '}
              <a
                href="#/aviso-legal"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegal('aviso-legal');
                }}
                className="font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741]"
              >
                Aviso Legal
              </a>{' '}
              y el uso de mi correo electrónico para acceder a los materiales.
            </span>
          </label>

          <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-[#1F4036]/20 bg-[#FBE9C0]/55 p-4 text-[17px] leading-[1.6]">
            <input
              type="checkbox"
              checked={noticesChecked}
              onChange={(e) => setNoticesChecked(e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-[#1F4036]"
            />
            <span>
              Acepto recibir por correo avisos de nuevos materiales.
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onSignOut}
              disabled={saving}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#1F4036]/35 bg-[#F8F4E4] px-5 py-2.5 text-[17px] font-bold text-[#1F4036] hover:bg-[#E6E8C8]"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Cerrar sesión</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[48px] rounded-lg bg-[#B4500F] px-7 py-2.5 text-[17px] font-bold text-white transition-colors hover:bg-[#932741] disabled:opacity-60"
            >
              {saving ? 'Guardando...' : 'Continuar'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
};

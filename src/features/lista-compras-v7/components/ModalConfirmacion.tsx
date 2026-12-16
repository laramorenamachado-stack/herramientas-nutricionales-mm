import { CapaModal } from '../contextoIntegracion';
import { useEffect, useRef } from 'react';

interface ModalConfirmacionProps {
  abierto: boolean;
  titulo: string;
  mensaje: string;
  textoConfirmar: string;
  onConfirmar: () => void;
  onCancelar: () => void;
}

const SELECTOR_ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ModalConfirmacion({
  abierto,
  titulo,
  mensaje,
  textoConfirmar,
  onConfirmar,
  onCancelar,
}: ModalConfirmacionProps) {
  const dialogoRef = useRef<HTMLDivElement>(null);
  const cancelarRef = useRef<HTMLButtonElement>(null);
  const onCancelarRef = useRef(onCancelar);
  onCancelarRef.current = onCancelar;

  useEffect(() => {
    if (!abierto) return;

    const elementoOrigen = document.activeElement as HTMLElement | null;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    cancelarRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancelarRef.current();
        return;
      }

      if (e.key === 'Tab' && dialogoRef.current) {
        const enfocables = Array.from(
          dialogoRef.current.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES)
        ).filter((el) => el.getAttribute('aria-hidden') !== 'true');

        if (enfocables.length === 0) {
          e.preventDefault();
          dialogoRef.current.focus();
          return;
        }

        const primero = enfocables[0];
        const ultimo = enfocables[enfocables.length - 1];
        const activo = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (activo === primero || !dialogoRef.current.contains(activo)) {
            e.preventDefault();
            ultimo.focus();
          }
        } else if (activo === ultimo || !dialogoRef.current.contains(activo)) {
          e.preventDefault();
          primero.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = overflowAnterior;
      if (
        elementoOrigen &&
        typeof elementoOrigen.focus === 'function' &&
        elementoOrigen.isConnected
      ) {
        elementoOrigen.focus();
      }
    };
  }, [abierto]);

  if (!abierto) return null;

  return (
    <CapaModal>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A2B26]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-conf-titulo"
      onClick={() => onCancelarRef.current()}
    >
      <div
        ref={dialogoRef}
        tabIndex={-1}
        className="mm-enter w-full max-w-sm rounded-2xl bg-[#F8F4E4] p-5 shadow-xl focus:outline-none sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3
          id="modal-conf-titulo"
          className="font-display text-xl font-semibold text-[#1F4036]"
        >
          {titulo}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#4A5A4E]">{mensaje}</p>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-end">
          <button
            ref={cancelarRef}
            type="button"
            onClick={() => onCancelarRef.current()}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1F4036]/25 bg-white px-4 py-2 text-sm font-bold text-[#1A2B26] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#B3261E] px-4 py-2 text-sm font-bold text-white hover:bg-[#941F18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
    </CapaModal>
  );
}

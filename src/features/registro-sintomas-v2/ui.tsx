import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, X } from 'lucide-react';

/* Piezas de interfaz compartidas por el módulo. */

const SELECTOR_ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Pila de modales abiertos. Solo el de arriba responde a Escape y al Tab. */
const pilaModales: string[] = [];

interface ModalCentradoProps {
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
  pie?: ReactNode;
  /** Etiqueta del botón de cierre. */
  etiquetaCerrar?: string;
}

/**
 * Modal centrado (criterio UX-16 de la Lista de compras V7): superposición fija a pantalla completa, ventana de hasta 600 px,
 * máximo 90dvh, encabezado y pie fijos, scroll interno y márgenes seguros en celular.
 * Se monta en body: la sección de la plataforma usa transform y ataría un elemento fixed a la sección.
 */
export function ModalCentrado({ titulo, onCerrar, children, pie, etiquetaCerrar = 'Cerrar' }: ModalCentradoProps) {
  const idTitulo = useId();
  const dialogoRef = useRef<HTMLDivElement>(null);
  const cerrarRef = useRef<HTMLButtonElement>(null);
  const onCerrarRef = useRef(onCerrar);
  onCerrarRef.current = onCerrar;

  useEffect(() => {
    const miId = idTitulo;
    pilaModales.push(miId);
    const origen = document.activeElement as HTMLElement | null;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cerrarRef.current?.focus({ preventScroll: true });

    const alTeclear = (e: KeyboardEvent) => {
      if (pilaModales[pilaModales.length - 1] !== miId) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onCerrarRef.current();
        return;
      }
      if (e.key === 'Tab' && dialogoRef.current) {
        const enfocables = Array.from(dialogoRef.current.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES));
        if (enfocables.length === 0) {
          e.preventDefault();
          return;
        }
        const primero = enfocables[0];
        const ultimo = enfocables[enfocables.length - 1];
        const activo = document.activeElement as HTMLElement | null;
        if (e.shiftKey && (activo === primero || !dialogoRef.current.contains(activo))) {
          e.preventDefault();
          ultimo.focus();
        } else if (!e.shiftKey && (activo === ultimo || !dialogoRef.current.contains(activo))) {
          e.preventDefault();
          primero.focus();
        }
      }
    };
    window.addEventListener('keydown', alTeclear);
    return () => {
      window.removeEventListener('keydown', alTeclear);
      const posicion = pilaModales.lastIndexOf(miId);
      if (posicion >= 0) pilaModales.splice(posicion, 1);
      if (pilaModales.length === 0) document.body.style.overflow = overflowAnterior;
      if (origen && typeof origen.focus === 'function' && origen.isConnected) origen.focus({ preventScroll: true });
    };
  }, [idTitulo]);

  return createPortal(
    <div className="mm-rs2-raiz" data-testid="mm-rs2-capa-modal">
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1A2B26]/55 p-2 pt-[max(0.5rem,env(safe-area-inset-top))] pr-[max(0.5rem,env(safe-area-inset-right))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] sm:p-6"
        onClick={() => onCerrarRef.current()}
      >
        <div
          ref={dialogoRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={idTitulo}
          tabIndex={-1}
          onClick={(e) => e.stopPropagation()}
          className="mm-rs2-entrada flex max-h-[calc(100dvh-1rem)] w-full max-w-[600px] flex-col overflow-hidden rounded-2xl bg-[#F8F4E4] text-[#1A2B26] shadow-2xl sm:max-h-[90dvh]"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#1F4036]/15 bg-[#F8F4E4] px-4 py-3 sm:px-6">
            <h3 id={idTitulo} className="font-display text-xl font-semibold text-[#1F4036]">
              {titulo}
            </h3>
            <button
              ref={cerrarRef}
              type="button"
              onClick={() => onCerrarRef.current()}
              aria-label={etiquetaCerrar}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#1F4036]/20 bg-white text-[#1F4036] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div data-testid="mm-rs2-modal-contenido" className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-6">
            {children}
          </div>
          {pie && (
            <div className="shrink-0 border-t border-[#1F4036]/15 bg-[#F8F4E4] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
              {pie}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

interface OpcionProps {
  seleccionada: boolean;
  onElegir: () => void;
  children: ReactNode;
  /** radio: una sola opción. toggle: selección múltiple. */
  modo?: 'radio' | 'toggle';
  className?: string;
  estilo?: React.CSSProperties;
  ariaLabel?: string;
  testId?: string;
}

/** Botón de opción con indicador de selección que no depende solo del color (marca de verificación y borde grueso). */
export function Opcion({ seleccionada, onElegir, children, modo = 'radio', className = '', estilo, ariaLabel, testId }: OpcionProps) {
  const atributos =
    modo === 'radio' ? { role: 'radio' as const, 'aria-checked': seleccionada } : { 'aria-pressed': seleccionada };
  return (
    <button
      type="button"
      onClick={onElegir}
      aria-label={ariaLabel}
      data-testid={testId}
      style={estilo}
      {...atributos}
      className={`relative inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-left text-[15px] font-bold transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
        seleccionada
          ? 'mm-rs2-pop border-[#1F4036] bg-[#E6E8C8] text-[#1F4036] shadow-sm'
          : 'border-[#1F4036]/20 bg-white text-[#1A2B26] hover:border-[#1F4036]/50 hover:bg-[#FBE9C0]/40'
      } ${className}`}
    >
      {children}
      {seleccionada && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
    </button>
  );
}

export function MensajeError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="mt-1.5 text-[15px] font-bold text-[#B3261E]">
      {children}
    </p>
  );
}

export const CLASE_CAMPO =
  'min-h-[48px] w-full rounded-xl border-2 border-[#1F4036]/25 bg-white px-3 py-2 text-[16px] text-[#1A2B26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]';

export const CLASE_ETIQUETA = 'mb-1.5 block text-[15px] font-bold text-[#1A2B26]';

export const BOTON_PRIMARIO =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1F4036] px-5 py-2.5 text-[16px] font-bold text-[#F8F4E4] transition-all duration-150 hover:bg-[#1A2B26] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]';

export const BOTON_SECUNDARIO =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-[#1F4036]/30 bg-white px-5 py-2.5 text-[16px] font-bold text-[#1F4036] transition-all duration-150 hover:bg-[#E6E8C8]/60 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]';

export const BOTON_PELIGRO =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#782438] px-5 py-2.5 text-[16px] font-bold text-white transition-all duration-150 hover:bg-[#932741] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#782438]';

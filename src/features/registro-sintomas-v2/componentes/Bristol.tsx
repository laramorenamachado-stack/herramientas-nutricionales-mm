import { Check } from 'lucide-react';
import { BRISTOL } from '../catalogos';
import type { TipoBristol } from '../tipos';

/*
 * Ilustraciones esquemáticas propias de la escala de Bristol. Son dibujos simples, no fotografías, y no reproducen las láminas originales.
 * Cada una describe la forma que nombra la escala. Son decorativas: el texto de la tarjeta es lo que se lee.
 */
const RELLENO = '#C9A27A';
const BORDE = '#7A5638';

export function IlustracionBristol({ tipo, className = 'h-12 w-20' }: { tipo: TipoBristol; className?: string }) {
  const comun = { fill: RELLENO, stroke: BORDE, strokeWidth: 1.5, strokeLinejoin: 'round' as const };
  let figuras;
  switch (tipo) {
    case 1:
      figuras = (
        <>
          {[[12, 14, 5], [26, 24, 5.5], [40, 12, 5], [52, 26, 5], [64, 16, 5.5], [34, 31, 4]].map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} {...comun} />
          ))}
        </>
      );
      break;
    case 2:
      figuras = (
        <>
          <path d="M8 20 C8 12 16 12 20 15 C24 10 32 11 36 15 C40 10 48 11 52 15 C56 11 66 13 68 20 C70 28 62 30 58 27 C54 31 46 30 42 27 C38 31 30 30 26 27 C22 31 14 30 12 27 C9 26 8 23 8 20 Z" {...comun} />
        </>
      );
      break;
    case 3:
      figuras = (
        <>
          <rect x="7" y="12" width="62" height="18" rx="9" {...comun} />
          {[18, 30, 42, 54].map((x) => (
            <path key={x} d={`M${x} 14 L${x + 3} 20 L${x - 1} 25`} fill="none" stroke={BORDE} strokeWidth="1.5" strokeLinecap="round" />
          ))}
        </>
      );
      break;
    case 4:
      figuras = (
        <>
          <path d="M7 24 C7 14 18 10 30 14 C44 19 52 11 63 14 C70 16 71 28 63 30 C52 33 44 26 30 30 C18 34 7 33 7 24 Z" {...comun} />
        </>
      );
      break;
    case 5:
      figuras = (
        <>
          {[[16, 22, 9, 7], [34, 14, 8, 7], [52, 24, 10, 8], [36, 31, 7, 4]].map(([x, y, rx, ry]) => (
            <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={rx} ry={ry} {...comun} />
          ))}
        </>
      );
      break;
    case 6:
      figuras = (
        <>
          <path d="M6 24 L10 16 L15 19 L19 12 L25 17 L29 11 L34 18 L40 12 L44 19 L50 14 L55 20 L61 15 L66 22 L62 28 L66 31 L56 33 L50 30 L42 34 L34 30 L26 34 L19 30 L12 33 Z" {...comun} />
        </>
      );
      break;
    default:
      figuras = (
        <>
          <path d="M5 30 C14 24 20 34 30 29 C40 24 46 34 56 29 C62 26 68 29 71 31 L71 36 L5 36 Z" {...comun} />
          <path d="M20 8 C23 12 25 14 20 17 C15 14 17 12 20 8 Z" {...comun} />
          <path d="M44 6 C47 10 49 12 44 15 C39 12 41 10 44 6 Z" {...comun} />
        </>
      );
  }
  return (
    <svg viewBox="0 0 76 40" className={className} aria-hidden="true" focusable="false">
      {figuras}
    </svg>
  );
}

interface Props {
  valor: TipoBristol | null;
  onElegir: (tipo: TipoBristol) => void;
}

/** Escala interactiva: cada tarjeta completa es el botón. No hay ningún tipo preseleccionado. */
export function EscalaBristol({ valor, onElegir }: Props) {
  return (
    <div role="radiogroup" aria-label="Escala de Bristol" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {BRISTOL.map((b) => {
        const activa = valor === b.tipo;
        return (
          <button
            key={b.tipo}
            type="button"
            role="radio"
            aria-checked={activa}
            data-testid={`bristol-${b.tipo}`}
            onClick={() => onElegir(b.tipo)}
            className={`relative flex min-h-[72px] items-center gap-3 rounded-xl border-2 p-3 text-left transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
              activa ? 'mm-rs2-pop border-[#1F4036] bg-[#E6E8C8] shadow-sm' : 'border-[#1F4036]/20 bg-white hover:border-[#1F4036]/50 hover:bg-[#FBE9C0]/40'
            }`}
          >
            <span className="flex h-14 w-[88px] shrink-0 items-center justify-center rounded-lg bg-[#F8F4E4]">
              <IlustracionBristol tipo={b.tipo} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-bold text-[#1F4036]">{b.titulo}</span>
              <span className="block text-[14px] leading-snug text-[#4A5A4E]">{b.descripcion}</span>
            </span>
            {activa && <Check className="absolute right-2 top-2 h-5 w-5 text-[#1F4036]" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

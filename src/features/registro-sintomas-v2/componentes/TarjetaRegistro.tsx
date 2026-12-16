import { Activity, CircleDot, Hourglass, Smile, Utensils } from 'lucide-react';
import { INTENSIDADES } from '../catalogos';
import { describirRegistro, nombreDeSintoma, TEXTO_TIPO } from '../logica/descripcion';
import type { Registro } from '../tipos';

export const COLOR_TIPO: Record<Registro['tipo'], string> = {
  comida: '#5F6B31',
  sintoma: '#782438',
  deposicion: '#B4500F',
};

export function IconoTipo({ tipo, className = 'h-5 w-5' }: { tipo: Registro['tipo']; className?: string }) {
  if (tipo === 'comida') return <Utensils className={className} aria-hidden="true" />;
  if (tipo === 'sintoma') return <Activity className={className} aria-hidden="true" />;
  return <CircleDot className={className} aria-hidden="true" />;
}

export function ChipIntensidad({ nivel, texto }: { nivel: 1 | 2 | 3 | 4 | 5; texto: string }) {
  const i = INTENSIDADES.find((x) => x.nivel === nivel)!;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[13px] font-bold"
      style={{ backgroundColor: i.fondo, color: i.texto, border: '1px solid rgba(26,43,38,0.25)' }}
    >
      <span>{texto}</span>
      <span aria-hidden="true">· {nivel}</span>
      <span className="sr-only">, intensidad {i.etiqueta}, nivel {nivel} de 5</span>
    </span>
  );
}

interface Props {
  registro: Registro;
  onAbrir?: (registro: Registro) => void;
  onCompletar?: (registro: Registro) => void;
}

/** Tarjeta compacta. Muestra tipo, hora y lo esencial. El detalle completo está en el modal. */
export function TarjetaRegistro({ registro, onAbrir, onCompletar }: Props) {
  const { titulo } = describirRegistro(registro);
  const color = COLOR_TIPO[registro.tipo];
  const pendiente = registro.tipo === 'comida' && registro.evaluacion === 'pendiente';
  const sintomas = registro.tipo === 'deposicion' ? [] : registro.sintomas;

  const cuerpo = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: color }}>
        <IconoTipo tipo={registro.tipo} />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="flex flex-wrap items-center gap-x-2 text-[13px] font-bold uppercase tracking-wide" style={{ color }}>
          <span>{TEXTO_TIPO[registro.tipo]}</span>
          {registro.hora && <span className="tabular-nums text-[#4A5A4E]">{registro.hora}</span>}
        </span>
        <span className="block truncate text-[16px] font-bold text-[#1A2B26]">{titulo}</span>
        {registro.tipo === 'comida' && registro.alimentos && <span className="block truncate text-[14px] text-[#4A5A4E]">{registro.alimentos}</span>}
        {registro.tipo === 'comida' && registro.evaluacion === 'sin_sintomas' && (
          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#E6E8C8] px-2 py-0.5 text-[13px] font-bold text-[#1F4036]">
            <Smile className="h-3.5 w-3.5" aria-hidden="true" />
            Sin síntomas
          </span>
        )}
        {pendiente && (
          <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#B4500F] bg-[#FBE9C0] px-2 py-0.5 text-[13px] font-bold text-[#7A3A08]">
            <Hourglass className="h-3.5 w-3.5" aria-hidden="true" />
            Pendiente de evaluar
          </span>
        )}
        {sintomas.length > 0 && registro.tipo === 'comida' && (
          <span className="mt-1 flex flex-wrap gap-1">
            {sintomas.map((s) => (
              <ChipIntensidad key={`${s.clave}-${s.otroTexto ?? ''}`} nivel={s.intensidad} texto={nombreDeSintoma(s)} />
            ))}
          </span>
        )}
        {sintomas.length > 0 && registro.tipo === 'sintoma' && (
          <span className="mt-1 flex flex-wrap gap-1">
            {sintomas.map((s) => (
              <ChipIntensidad key={`${s.clave}-${s.otroTexto ?? ''}`} nivel={s.intensidad} texto={nombreDeSintoma(s)} />
            ))}
          </span>
        )}
      </span>
    </>
  );

  return (
    <li
      data-testid="tarjeta-registro"
      data-tipo={registro.tipo}
      className="mm-rs2-entrada overflow-hidden rounded-2xl border border-[#1F4036]/15 bg-white shadow-xs"
      style={{ borderLeft: `6px solid ${color}` }}
    >
      {onAbrir ? (
        <button
          type="button"
          onClick={() => onAbrir(registro)}
          aria-label={`Ver detalle: ${TEXTO_TIPO[registro.tipo]}${registro.hora ? ` de las ${registro.hora}` : ''}, ${titulo}`}
          className="flex w-full items-start gap-3 p-3 text-left transition-colors hover:bg-[#FBE9C0]/30 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1F4036]"
        >
          {cuerpo}
        </button>
      ) : (
        <div className="flex items-start gap-3 p-3">{cuerpo}</div>
      )}
      {pendiente && onCompletar && (
        <div className="border-t border-[#1F4036]/10 px-3 pb-3 pt-2">
          <button
            type="button"
            onClick={() => onCompletar(registro)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#B4500F] bg-white px-3 py-1.5 text-[15px] font-bold text-[#7A3A08] hover:bg-[#FBE9C0]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            Completar cómo me sentí
          </button>
        </div>
      )}
    </li>
  );
}

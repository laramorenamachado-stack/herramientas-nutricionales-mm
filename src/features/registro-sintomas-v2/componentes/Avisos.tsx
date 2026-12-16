import { useId, useState } from 'react';
import { ChevronDown, HeartPulse, ShieldCheck } from 'lucide-react';
import { SIGNOS_DE_ALARMA, TEXTO_ACLARACION, TEXTO_PRIVACIDAD, TEXTO_PRIVACIDAD_SECUNDARIO } from '../catalogos';

export function AvisoPrivacidad() {
  return (
    <div className="flex items-start gap-2 rounded-xl bg-[#E6E8C8]/60 px-3 py-2" data-testid="aviso-privacidad">
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1F4036]" aria-hidden="true" />
      <div className="text-[14px] leading-snug text-[#1A2B26]">
        <p className="font-bold">{TEXTO_PRIVACIDAD}</p>
        <p className="text-[#4A5A4E]">{TEXTO_PRIVACIDAD_SECUNDARIO}</p>
      </div>
    </div>
  );
}

export function AvisoClinico() {
  const [abierto, setAbierto] = useState(false);
  const id = useId();
  return (
    <div className="text-[14px] text-[#4A5A4E]" data-testid="aviso-clinico">
      <p>{TEXTO_ACLARACION}</p>
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls={id}
        onClick={() => setAbierto(!abierto)}
        className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 font-bold text-[#782438] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
      >
        <HeartPulse className="h-4 w-4" aria-hidden="true" />
        Cuándo consultar sin esperar
        <ChevronDown className={`h-4 w-4 transition-transform ${abierto ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {abierto && (
        <div id={id} className="mm-rs2-entrada mt-1 rounded-xl border border-[#782438]/30 bg-white p-3 text-[#1A2B26]">
          <p className="font-bold">Consultá con un profesional de la salud si los síntomas son persistentes o intensos, o si aparece alguno de estos signos de alarma:</p>
          <ul className="ml-5 mt-2 list-disc space-y-1">
            {SIGNOS_DE_ALARMA.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <p className="mt-2">Ante una urgencia, no uses esta herramienta: pedí atención médica.</p>
        </div>
      )}
    </div>
  );
}

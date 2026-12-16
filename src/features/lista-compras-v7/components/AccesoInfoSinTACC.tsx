import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ETIQUETAS_NUEVAS_EFECTIVAS } from '../config/banderasEfectivas';
import { InfoSinTACC } from './SelectorEnfoques';

// UX-13. Etiquetas que remiten a la información general sobre Sin TACC.
export function tieneEtiquetaSinTACC(marcas: string[]): boolean {
  return marcas.includes('Sin TACC') || marcas.includes('Adaptable a Sin TACC');
}

// UX-13. Único acceso general y discreto a la información del sello oficial, el listado oficial y la contaminación cruzada.
// Se muestra una vez por lista de preparaciones y no se repite en cada receta. Se despliega en el lugar, sin ventanas emergentes,
// y su contenido solo está en pantalla cuando la persona lo abre. Con las etiquetas nuevas apagadas no aparece.
export function AccesoInfoSinTACC() {
  const [abierto, setAbierto] = useState(false);
  if (!ETIQUETAS_NUEVAS_EFECTIVAS) return null;
  return (
    <div data-testid="acceso-info-sin-tacc" className="mb-3">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[#35658C] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
      >
        <span>Información sobre Sin TACC</span>
        {abierto ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
      </button>
      {abierto && (
        <div className="mt-1">
          <InfoSinTACC />
        </div>
      )}
    </div>
  );
}

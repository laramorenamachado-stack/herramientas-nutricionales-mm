import { Check, Dumbbell, Leaf, Utensils, WheatOff } from 'lucide-react';
import { ETIQUETAS_NUEVAS_EFECTIVAS } from '../config/banderasEfectivas';
import { CLASES_SELECTOR, type EtiquetaEnfoque } from '../lib/estilosEnfoque';
import type { Enfoque } from '../types';

interface SelectorEnfoquesProps {
  enfoques: Enfoque[];
  onChange: (nuevos: Enfoque[]) => void;
}

interface TarjetaEnfoque {
  id: Enfoque | 'ninguno';
  titulo: string;
  descripcion: string;
  Icono: typeof Leaf;
}

// UX-14. El color de cada tarjeta es el de su etiqueta.
function claveColor(id: Enfoque | 'ninguno'): EtiquetaEnfoque {
  return id === 'ninguno' ? 'Sin enfoque específico' : id;
}

export function SelectorEnfoques({ enfoques, onChange }: SelectorEnfoquesProps) {
  const sinEnfoque = enfoques.length === 0;
  const sinTaccActivo = enfoques.includes('Sin TACC');

  const tarjetas: TarjetaEnfoque[] = [
    {
      id: 'Vegetariano',
      titulo: 'Vegetariano',
      descripcion:
        'Preparaciones sin carnes ni pescados, que incluyen alimentos de origen vegetal, huevos y lácteos.',
      Icono: Leaf,
    },
    {
      id: 'Sin TACC',
      titulo: 'Sin TACC',
      descripcion:
        'Preparaciones elaboradas con ingredientes libres de gluten.',
      Icono: WheatOff,
    },
    {
      id: 'Proteico',
      titulo: 'Proteico',
      descripcion: ETIQUETAS_NUEVAS_EFECTIVAS
        ? 'Preparaciones que aportan al menos 25 g de proteínas por porción.'
        : 'Preparaciones con alto aporte de proteínas.',
      Icono: Dumbbell,
    },
    {
      id: 'ninguno',
      titulo: 'Sin enfoque específico',
      descripcion:
        'Explorá todas las preparaciones disponibles, sin aplicar filtros alimentarios.',
      Icono: Utensils,
    },
  ];

  const handleSeleccion = (id: Enfoque | 'ninguno') => {
    if (id === 'ninguno') {
      if (enfoques.length > 0) {
        onChange([]);
      }
      return;
    }

    if (enfoques.includes(id)) {
      onChange(enfoques.filter((e) => e !== id));
    } else {
      onChange([...enfoques, id]);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-[#4A5A4E]">
        Podés combinar más de un enfoque según tus necesidades, o elegir Sin
        enfoque específico.
      </p>

      <div
        className="grid grid-cols-1 gap-3 rounded-2xl bg-[#F8F4E4] p-3 sm:p-4 md:grid-cols-2"
        role="group"
        aria-label="Enfoques alimentarios"
      >
        {tarjetas.map(({ id, titulo, descripcion, Icono }) => {
          const activo =
            id === 'ninguno' ? sinEnfoque : enfoques.includes(id);

          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSeleccion(id)}
              aria-pressed={activo}
              className={`flex min-h-[44px] w-full flex-col justify-between rounded-2xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
                activo
                  ? CLASES_SELECTOR[claveColor(id)].seleccionado
                  : 'border-[#1F4036]/20 bg-white text-[#1A2B26] hover:bg-[#E6E8C8]/45'
              }`}
            >
              <div className="flex w-full items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      activo
                        ? 'bg-white/20 text-white'
                        : CLASES_SELECTOR[claveColor(id)].icono
                    }`}
                    aria-hidden="true"
                  >
                    <Icono className="h-5 w-5" />
                  </span>
                  <span
                    className={`font-display text-base font-semibold leading-snug ${
                      activo ? 'text-white' : 'text-[#1F4036]'
                    }`}
                  >
                    {titulo}
                  </span>
                </div>

                {activo && (
                  <span
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/25 text-white"
                    aria-hidden="true"
                  >
                    <Check className="h-4 w-4" />
                  </span>
                )}
              </div>

              <p
                className={`mt-2.5 text-xs leading-relaxed sm:text-sm ${
                  activo ? 'text-white' : 'text-[#4A5A4E]'
                }`}
              >
                {descripcion}
              </p>
            </button>
          );
        })}
      </div>

      {sinTaccActivo && <InfoSinTACC />}
    </div>
  );
}


// UX-13. Información completa sobre el sello oficial, el listado oficial y la contaminación cruzada.
// Se muestra en el selector con Sin TACC elegido y, mediante un acceso general único, al consultar preparaciones Sin TACC sin ese enfoque.
export function InfoSinTACC() {
  return (
    <div
      role="note"
      className="rounded-2xl border border-[#1F4036]/20 bg-white p-4 text-sm leading-relaxed text-[#1A2B26] sm:p-5"
    >
      <p className="font-display text-base font-semibold text-[#1F4036]">
        Información importante
      </p>
      <p className="mt-1.5 text-sm leading-relaxed text-[#1A2B26]">
        Verificá que los productos envasados tengan el sello oficial Sin
        TACC y figuren en el listado de alimentos libres de gluten. Evitá la
        contaminación cruzada durante el almacenamiento y la preparación.
      </p>

      <p className="mt-4 text-xs font-bold tracking-wide text-[#4A5A4E] sm:text-sm">
        Información y recursos oficiales
      </p>
      <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-sm text-[#1F4036]">
        <li>
          <a
            href="http://assal.gov.ar/assal_principal/moduloControl/sintacc/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center break-words font-bold underline underline-offset-2 hover:text-[#B4500F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            ASSAl – Listado de alimentos libres de gluten
          </a>
        </li>
        <li>
          <a
            href="https://www.argentina.gob.ar/anmat/alg/BPM"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center break-words font-bold underline underline-offset-2 hover:text-[#B4500F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            ANMAT – Buenas prácticas de manipulación de alimentos libres de
            gluten
          </a>
        </li>
      </ol>
    </div>
  );
}

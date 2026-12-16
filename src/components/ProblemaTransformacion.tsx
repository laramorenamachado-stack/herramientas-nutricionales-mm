import React from 'react';
import { ArrowDown, Eye, LayoutGrid, Users } from 'lucide-react';
import { CONFIG } from '../config';
import { WaitlistButton } from './WaitlistButton';

/*
 * Problema y transformación. Habla con las palabras de la situación diaria del profesional de la nutrición.
 * Describe resultados para el profesional en su práctica, sin prometer resultados de salud para sus consultantes.
 */
const PROBLEMAS: ReadonlyArray<string> = [
  'Terminás la consulta y todavía tenés que buscar la imagen, armar el plato o rehacer el folleto para ese consultante.',
  'Tenés material suelto en carpetas, PDFs y fotos del celular, y cada vez perdés tiempo encontrando el que necesitás.',
  'Explicar un nutriente o una patología solo con palabras lleva más tiempo que mostrarlo en una lámina clara.',
];

const BENEFICIOS: ReadonlyArray<{ titulo: string; texto: string; icono: React.ReactNode }> = [
  {
    titulo: 'Tenés el recurso a mano en la consulta',
    texto: 'Lo abrís en tu pantalla y lo mostrás, en vez de armarlo antes o después de cada encuentro.',
    icono: <LayoutGrid className="h-6 w-6" aria-hidden="true" />,
  },
  {
    titulo: 'Explicás con material visual claro',
    texto: 'Cada tema se muestra con una lámina o una herramienta pensada para educar, no solo con palabras.',
    icono: <Eye className="h-6 w-6" aria-hidden="true" />,
  },
  {
    titulo: 'Tus consultantes también lo usan',
    texto: `Las herramientas interactivas funcionan para tus consultantes sin costo extra por consultante. ${CONFIG.BRAND.tagline}.`,
    icono: <Users className="h-6 w-6" aria-hidden="true" />,
  },
];

export const ProblemaTransformacion: React.FC = () => (
  <section
    id="problema-y-transformacion"
    aria-labelledby="problema-heading"
    className="section-reveal bg-[#F8F4E4] text-[#1A2B26]"
  >
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="mx-auto max-w-3xl text-center">
        <h2
          id="problema-heading"
          className="font-display text-[28px] font-bold leading-snug text-[#1F4036] sm:text-[32px]"
          style={{ textWrap: 'balance' }}
        >
          Preparar material para cada consulta te quita tiempo de atención
        </h2>
        <div className="mx-auto my-4 h-[2px] w-14 bg-[#E8742A]" aria-hidden="true" />
      </div>

      <ul className="mx-auto mt-6 max-w-3xl space-y-3" aria-label="Situaciones habituales en la consulta">
        {PROBLEMAS.map((p) => (
          <li key={p} className="rounded-xl border border-[#1F4036]/20 bg-white px-5 py-4 text-[17px] leading-[1.6]">
            {p}
          </li>
        ))}
      </ul>

      <div className="mx-auto mt-12 max-w-3xl text-center">
        <h3
          className="font-display text-[24px] font-bold leading-snug text-[#932741] sm:text-[28px]"
          style={{ textWrap: 'balance' }}
        >
          Con Herramientas Nutricionales, tu material ya está listo
        </h3>
      </div>

      <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {BENEFICIOS.map((b) => (
          <li key={b.titulo} className="rounded-2xl border border-[#1F4036]/25 bg-[#E6E8C8]/60 p-5">
            <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#1F4036] text-[#F8F4E4]">
              {b.icono}
            </span>
            <p className="font-display text-[20px] font-bold leading-snug text-[#1F4036]">{b.titulo}</p>
            <p className="mt-2 text-[17px] leading-[1.6]">{b.texto}</p>
          </li>
        ))}
      </ul>

      <div className="mt-10 flex flex-col items-center gap-3 text-center">
        <WaitlistButton />
        <a
          href="#packs"
          className="inline-flex min-h-[48px] items-center gap-2 text-[17px] font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741]"
        >
          <span>Mirá qué incluye cada pack y cuánto cuesta</span>
          <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </div>
  </section>
);

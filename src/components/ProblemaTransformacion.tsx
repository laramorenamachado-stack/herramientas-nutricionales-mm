import React from 'react';
import { ArrowDown, Clock, FolderOpen, Salad } from 'lucide-react';
import { WaitlistButton } from './WaitlistButton';

/*
 * Problema y transformación. Tres situaciones de la consulta, cada una con su transformación.
 * Describe resultados para el profesional en su práctica. No usa cifras de ahorro de tiempo ni promesas clínicas.
 */
export const SITUACIONES: ReadonlyArray<{ problema: string; transformacion: string; icono: React.ReactNode }> = [
  {
    problema: 'Dedicar tiempo a preparar materiales para cada consulta.',
    transformacion: 'Contá con recursos organizados y listos para utilizar.',
    icono: <Clock className="h-6 w-6" aria-hidden="true" />,
  },
  {
    problema: 'Tener guías y materiales dispersos en diferentes carpetas.',
    transformacion: 'Encontrá tus herramientas en un único espacio digital.',
    icono: <FolderOpen className="h-6 w-6" aria-hidden="true" />,
  },
  {
    problema: 'Explicar conceptos nutricionales sin suficiente apoyo visual.',
    transformacion: 'Facilitá la educación alimentaria con recursos visuales e interactivos.',
    icono: <Salad className="h-6 w-6" aria-hidden="true" />,
  },
];

export const ProblemaTransformacion: React.FC = () => (
  <section
    id="problema-y-transformacion"
    aria-labelledby="problema-heading"
    className="section-reveal bg-[#F8F4E4] text-[#1A2B26]"
  >
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-3xl text-center">
        <h2
          id="problema-heading"
          className="font-display text-[28px] font-bold leading-snug text-[#1F4036] sm:text-[32px]"
          style={{ textWrap: 'balance' }}
        >
          Herramientas pensadas para los desafíos reales de la consulta
        </h2>
        <div className="mx-auto my-4 h-[2px] w-14 bg-[#E8742A]" aria-hidden="true" />
      </div>

      <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3" aria-label="Situaciones de la consulta y su transformación">
        {SITUACIONES.map((s) => (
          <li
            key={s.problema}
            data-testid="situacion"
            className="flex flex-col overflow-hidden rounded-2xl border border-[#1F4036]/25 bg-white"
          >
            <div className="flex-1 border-b border-dashed border-[#782438]/40 p-5">
              <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#782438]/10 text-[#782438]">
                {s.icono}
              </span>
              <p className="text-[14px] font-bold uppercase tracking-wide text-[#782438]">El desafío</p>
              <p className="mt-1 text-[17px] leading-[1.55]">{s.problema}</p>
            </div>
            <div className="flex-1 bg-[#1F4036] p-5 text-[#F8F4E4]">
              <p className="flex items-center gap-1.5 text-[14px] font-bold uppercase tracking-wide text-[#FBE9C0]">
                <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                La transformación
              </p>
              <p className="mt-1 text-[17px] font-bold leading-[1.55]">{s.transformacion}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-col items-center gap-3 text-center">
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

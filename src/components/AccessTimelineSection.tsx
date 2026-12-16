import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, BadgeCheck, ClipboardList, LayoutDashboard, Wallet } from 'lucide-react';
import { CONFIG } from '../config';

const ICONOS_PASO: React.ReactNode[] = [
  <ClipboardList key="lista" className="h-6 w-6" aria-hidden="true" />,
  <BadgeCheck key="matricula" className="h-6 w-6" aria-hidden="true" />,
  <Wallet key="pago" className="h-6 w-6" aria-hidden="true" />,
  <LayoutDashboard key="panel" className="h-6 w-6" aria-hidden="true" />,
];

export const AccessTimelineSection: React.FC = () => {
  const timelineRef = useRef<HTMLOListElement | null>(null);
  const [lineProgress, setLineProgress] = useState(0);
  const [litSteps, setLitSteps] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) {
      setLineProgress(100);
      setLitSteps([true, true, true, true]);
      return;
    }

    const updateTimeline = () => {
      const container = timelineRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const viewportTrigger = window.innerHeight * 0.72;
      const elapsed = viewportTrigger - rect.top;
      const pct = Math.min(100, Math.max(0, (elapsed / rect.height) * 100));
      setLineProgress(pct);

      // Solo los pasos (li): el riel y la línea progresiva también son hijos del contenedor y no deben contarse
      const items = Array.from(container.querySelectorAll(':scope > li')) as HTMLElement[];
      const nextLit = items.map((item) => {
        const itemRect = item.getBoundingClientRect();
        return itemRect.top <= window.innerHeight * 0.76;
      });
      setLitSteps(nextLit);
    };

    updateTimeline();
    window.addEventListener('scroll', updateTimeline, { passive: true });
    window.addEventListener('resize', updateTimeline, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateTimeline);
      window.removeEventListener('resize', updateTimeline);
    };
  }, []);

  return (
    <section
      id="como-accedes"
      aria-labelledby="como-accedes-heading"
      className="section-reveal bg-[#F8F4E4] text-[#1A2B26]"
    >
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2
            id="como-accedes-heading"
            className="font-display text-[28px] font-bold leading-snug text-[#1F4036] sm:text-[32px]"
            style={{ textWrap: 'balance' }}
          >
            Así obtenés acceso a tus recursos paso a paso
          </h2>
          <p className="mt-3 text-[17px] leading-[1.6] text-[#4A5A4E]">
            La página no cobra ni procesa pagos. Todo el alta se realiza con
            verificación previa de matrícula.
          </p>
        </div>

        {/* Móvil: línea vertical que se dibuja al desplazarse. Escritorio: cuatro pasos conectados en horizontal. */}
        <ol
          ref={timelineRef}
          data-testid="pasos-acceso"
          className="relative mx-auto mt-12 max-w-2xl space-y-8 pl-12 sm:pl-14 lg:max-w-none lg:grid lg:grid-cols-4 lg:gap-6 lg:space-y-0 lg:pl-0"
        >
          {/* Riel y línea progresiva verticales (solo móvil y tablet) */}
          <span
            aria-hidden="true"
            className="absolute top-3 bottom-3 left-5 w-1 -translate-x-1/2 rounded-full bg-[#E6E8C8] lg:hidden"
          />
          <span
            aria-hidden="true"
            className="absolute top-3 left-5 w-1 -translate-x-1/2 rounded-full bg-[#932741] transition-[height] duration-150 ease-out lg:hidden"
            style={{ height: `calc(${lineProgress}% - 12px)` }}
          />
          {/* Riel y línea progresiva horizontales (solo escritorio) */}
          <span
            aria-hidden="true"
            className="absolute top-[44px] right-[12.5%] left-[12.5%] hidden h-1 rounded-full bg-[#E6E8C8] lg:block"
          />
          <span
            aria-hidden="true"
            className="absolute top-[44px] left-[12.5%] hidden h-1 rounded-full bg-[#932741] transition-[width] duration-500 ease-out motion-reduce:transition-none lg:block"
            style={{
              width: `${Math.min(75, (Math.max(0, litSteps.filter(Boolean).length - 1) / 3) * 75)}%`,
            }}
          />

          {CONFIG.ACCESS_STEPS.map((paso, idx) => {
            const isLit = litSteps[idx];
            return (
              <li
                key={paso.titulo}
                style={{ transitionDelay: `${idx * 90}ms` }}
                className={`relative rounded-xl border-2 p-6 transition-all duration-300 motion-reduce:transition-none lg:text-center ${
                  isLit
                    ? 'border-[#1F4036] bg-[#FBE9C0] shadow-sm'
                    : 'border-[#1F4036]/20 bg-[#F8F4E4]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-6 -left-12 flex h-10 w-10 items-center justify-center rounded-full border-2 font-display text-[19px] font-bold tabular-nums transition-colors duration-300 sm:-left-14 lg:static lg:mx-auto lg:mb-3 ${
                    isLit
                      ? 'border-[#932741] bg-[#932741] text-white'
                      : 'border-[#1F4036]/40 bg-[#F8F4E4] text-[#4A5A4E]'
                  }`}
                >
                  {idx + 1}
                </span>

                <span className="mb-2 flex h-6 w-6 items-center text-[#1F4036] lg:mx-auto">
                  {ICONOS_PASO[idx]}
                </span>
                <h3 className="font-display text-[20px] font-bold leading-snug text-[#1F4036]">
                  <span className="sr-only">Paso {idx + 1}: </span>
                  {paso.titulo}
                </h3>
                <p className="mt-1.5 text-[17px] leading-[1.55] text-[#1A2B26]">
                  {paso.texto}
                </p>
              </li>
            );
          })}
        </ol>

        <div className="mt-10 border-t border-[#1F4036]/15 pt-6 text-center">
          <a
            href="#sobre-morena"
            className="inline-flex min-h-[48px] items-center gap-2 text-[17px] font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741]"
          >
            <span>Conocé más sobre Morena Machado y su formación</span>
            <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { CONFIG } from '../config';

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

      const items = Array.from(container.children) as HTMLElement[];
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
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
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

        {/* Línea de tiempo vertical que se dibuja al desplazarse y enciende cada paso */}
        <ol
          ref={timelineRef}
          className="relative mx-auto mt-12 max-w-2xl space-y-8 pl-12 sm:pl-14"
        >
          {/* Riel base de la línea vertical */}
          <span
            aria-hidden="true"
            className="absolute top-3 bottom-3 left-5 w-1 -translate-x-1/2 rounded-full bg-[#E6E8C8]"
          />
          {/* Línea progresiva que se dibuja al desplazarse */}
          <span
            aria-hidden="true"
            className="absolute top-3 left-5 w-1 -translate-x-1/2 rounded-full bg-[#932741] transition-[height] duration-150 ease-out"
            style={{ height: `calc(${lineProgress}% - 12px)` }}
          />

          {CONFIG.ACCESS_STEPS.map((stepText, idx) => {
            const isLit = litSteps[idx];
            return (
              <li
                key={idx}
                className={`relative rounded-xl border-2 p-6 transition-all duration-300 ${
                  isLit
                    ? 'border-[#1F4036] bg-[#FBE9C0] shadow-sm'
                    : 'border-[#1F4036]/20 bg-[#F8F4E4]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-6 -left-12 flex h-10 w-10 items-center justify-center rounded-full border-2 font-display text-[19px] font-bold tabular-nums transition-colors duration-300 sm:-left-14 ${
                    isLit
                      ? 'border-[#932741] bg-[#932741] text-white'
                      : 'border-[#1F4036]/40 bg-[#F8F4E4] text-[#4A5A4E]'
                  }`}
                >
                  {idx + 1}
                </span>

                <p className="text-[17px] font-bold leading-[1.6] text-[#1A2B26]">
                  {stepText}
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

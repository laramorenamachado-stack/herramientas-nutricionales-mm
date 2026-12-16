import React, { useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { CONFIG } from '../config';
import { CompletarBox } from './CompletarBox';

export const OpinionsSection: React.FC = () => {
  const testimonials = CONFIG.TESTIMONIOS;
  const [activeIndex, setActiveIndex] = useState(0);

  // Si la lista TESTIMONIOS está vacía, no mostrar la sección, ni el título ni un espacio
  if (testimonials.length === 0) {
    return null;
  }

  const googleUrl = CONFIG.GOOGLE_REVIEWS_URL.trim();

  return (
    <section
      id="opiniones"
      aria-labelledby="opiniones-heading"
      className="section-reveal bg-[#F8F4E4] text-[#1A2B26]"
    >
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[17px] font-bold tracking-[0.14em] uppercase text-[#5F6B31]">
            CASOS DE ÉXITO
          </p>
          <h2
            id="opiniones-heading"
            className="mt-2 font-display text-[28px] font-bold leading-snug text-[#1F4036] sm:text-[32px]"
            style={{ textWrap: 'balance' }}
          >
            Esto no es teoría. Es lo que les pasó a colegas como vos.
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {testimonials.map((item, idx) => (
            <article
              key={item.id}
              className={`flex flex-col justify-between rounded-2xl border border-[#1F4036]/25 bg-[#F8F4E4] p-6 shadow-sm ${
                idx !== activeIndex ? 'hidden md:flex' : 'flex'
              }`}
            >
              <div>
                <span
                  aria-hidden="true"
                  className="font-display text-[44px] font-bold leading-none text-[#E6E8C8]"
                >
                  “
                </span>
                <p className="mt-2 text-[17px] leading-[1.6] text-[#1A2B26]">
                  “{item.text}”
                </p>
              </div>

              <div className="mt-6 border-t border-[#1F4036]/15 pt-4 flex items-center gap-3">
                {item.photoUrl ? (
                  <img
                    src={item.photoUrl}
                    alt={item.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-full border border-[#1F4036]/25 object-cover"
                  />
                ) : null}
                <div>
                  <p className="text-[17px] font-bold text-[#1F4036]">
                    {item.name}
                  </p>
                  <p className="text-[17px] text-[#4A5A4E]">{item.role}</p>
                </div>
              </div>
            </article>
          ))}
        </div>

        {testimonials.length > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2 md:hidden">
            {testimonials.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Ver opinión ${idx + 1}`}
                aria-pressed={activeIndex === idx}
                onClick={() => setActiveIndex(idx)}
                className={`h-3 w-3 rounded-full transition-colors ${
                  activeIndex === idx
                    ? 'bg-[#932741]'
                    : 'border border-[#1F4036] bg-[#F8F4E4]'
                }`}
              />
            ))}
          </div>
        )}

        <div className="mt-8 text-center">
          {googleUrl ? (
            <a
              href={googleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center text-[17px] font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741]"
            >
              Ver más opiniones en Google
            </a>
          ) : (
            <div className="inline-flex flex-wrap items-center justify-center gap-2 text-[17px] text-[#1A2B26]">
              <span>Ver más opiniones en Google:</span>
              <CompletarBox label="enlace de Google" />
            </div>
          )}
        </div>

        <div className="mt-10 border-t border-[#1F4036]/15 pt-6 text-center">
          <a
            href="#como-accedes"
            className="inline-flex min-h-[48px] items-center gap-2 text-[17px] font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741]"
          >
            <span>Mirá los cuatro pasos para acceder a tu pack</span>
            <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
};

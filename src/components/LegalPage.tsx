import React, { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CONFIG } from '../config';

export type LegalPageType = 'aviso-legal' | 'condiciones-de-contratacion';

interface LegalPageProps {
  page: LegalPageType;
  onBackHome: () => void;
  /** Id de un apartado al que desplazarse al abrir la página, por ejemplo la política de privacidad. */
  anchor?: string;
}

/** La dirección del sitio se toma de donde se está sirviendo, así no queda desactualizada. */
const conDireccion = (text: string): string =>
  text.replace('{{URL_DEL_SITIO}}', typeof window !== 'undefined' ? window.location.origin : '');

function renderTextWithHighlights(rawText: string): React.ReactNode {
  const text = conDireccion(rawText);
  const tokenRegex =
    /(\[COMPLETAR\][^.]*\.?|https:\/\/autogestion\.produccion\.gob\.ar\/consumidores)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('[COMPLETAR]')) {
      return (
        <span
          key={idx}
          className="inline-block rounded border-2 border-dashed border-[#1F4036] bg-[#FBE9C0] px-2 py-0.5 font-bold text-[#1A2B26]"
        >
          {part}
        </span>
      );
    }
    if (part === 'https://autogestion.produccion.gob.ar/consumidores') {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741] break-all"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const LegalPage: React.FC<LegalPageProps> = ({ page, onBackHome, anchor }) => {
  const isNotice = page === 'aviso-legal';

  useEffect(() => {
    if (!anchor) return;
    const el = document.getElementById(anchor);
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, [anchor, page]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mb-8">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-4 py-2 text-[17px] font-bold text-[#1F4036] transition-colors hover:bg-[#FBE9C0]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Volver a la página principal</span>
        </button>
      </div>

      {isNotice ? (
        <article className="rounded-2xl border border-[#1F4036]/25 bg-[#F8F4E4] p-6 sm:p-10">
          <h1 className="font-display text-[32px] font-bold leading-tight text-[#1F4036] md:text-[40px]">
            {CONFIG.LEGAL_NOTICE.title}
          </h1>
          <p className="mt-3 text-[17px] text-[#4A5A4E]">
            {CONFIG.LEGAL_NOTICE.updatedAt}
          </p>

          <div className="mt-8 space-y-8">
            {CONFIG.LEGAL_NOTICE.sections.map((sec) => (
              <section
                key={sec.title}
                id={/privacidad/i.test(sec.title) ? 'politica-de-privacidad' : undefined}
                className="scroll-mt-24 space-y-3"
              >
                <h2 className="font-display text-[24px] font-bold text-[#1F4036]">
                  {sec.title}
                </h2>
                {sec.paragraphs.map((p, pIdx) => (
                  <p
                    key={pIdx}
                    className="text-[17px] leading-[1.6] text-[#1A2B26]"
                  >
                    {renderTextWithHighlights(p)}
                  </p>
                ))}
                {sec.bullets && (
                  <ul className="list-disc space-y-2.5 pl-6 text-[17px] leading-[1.6] text-[#1A2B26]">
                    {sec.bullets.map((b, bIdx) => (
                      <li key={bIdx}>{renderTextWithHighlights(b)}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </article>
      ) : (
        <article className="rounded-2xl border border-[#1F4036]/25 bg-[#F8F4E4] p-6 sm:p-10">
          <h1 className="font-display text-[32px] font-bold leading-tight text-[#1F4036] md:text-[40px]">
            {CONFIG.TERMS_OF_CONTRACT.title}
          </h1>
          <p className="mt-3 text-[17px] text-[#4A5A4E]">
            {CONFIG.TERMS_OF_CONTRACT.updatedAt}
          </p>

          <ul className="mt-8 list-disc space-y-4 pl-6 text-[17px] leading-[1.6] text-[#1A2B26]">
            {CONFIG.TERMS_OF_CONTRACT.bullets.map((item, idx) => (
              <li key={idx}>{renderTextWithHighlights(item)}</li>
            ))}
          </ul>
        </article>
      )}
    </main>
  );
};

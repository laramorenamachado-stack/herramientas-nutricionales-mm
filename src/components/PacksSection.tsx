import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, Check, ChevronDown, RotateCcw, CalendarDays, MonitorSmartphone, LockKeyhole, CalendarCheck, ExternalLink } from 'lucide-react';
import { ComparacionEconomica } from './ComparacionEconomica';
import { mensajeRecomendacion, recomendarPack } from '../utils/comparacionPacks';
import {
  CONFIG,
  PackConfig,
  formatArsAmount,
  formatArsPrice,
} from '../config';

type PackId = PackConfig['id'];

function renderPackItemText(text: string): React.ReactNode {
  const tokenRegex =
    /(\[COMPLETAR\][^.]*\.?|www\.calendu\.com\.ar|https:\/\/app\.calendu\.com\.ar)/g;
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
    if (part === 'www.calendu.com.ar') {
      return (
        <a
          key={idx}
          href="https://www.calendu.com.ar"
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741]"
        >
          {part}
        </a>
      );
    }
    if (part === 'https://app.calendu.com.ar') {
      return (
        <a
          key={idx}
          href="https://app.calendu.com.ar"
          target="_blank"
          rel="noopener noreferrer"
          className="break-all font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741]"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const PacksSection: React.FC = () => {
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const ladderRef = useRef<HTMLDivElement | null>(null);
  const ladderDetailRef = useRef<HTMLDivElement | null>(null);
  const packRefs = useRef<Record<PackId, HTMLElement | null>>({
    basico: null,
    educativo: null,
    integral: null,
  });

  // a) Mini cuestionario Encontrá tu pack (3 preguntas, no se guarda ni se envía)
  const [quizStep, setQuizStep] = useState<number>(0);
  const [quizAnswers, setQuizAnswers] = useState<PackId[]>([]);

  // b/c) Carrusel móvil
  const [activeMobileIndex, setActiveMobileIndex] = useState(1);

  // d) Escalera de packs (al cargar muestra el Pack Educativo)
  const [activeLadderId, setActiveLadderId] = useState<PackId>('educativo');

  // e) Armá tu combinación (50 recursos, solo en memoria)
  const [selectedResourceIds, setSelectedResourceIds] = useState<string[]>([]);
  const [totalAnimKey, setTotalAnimKey] = useState(0);

  // Centrar la tarjeta del medio al cargar en celular
  useEffect(() => {
    const container = carouselRef.current;
    const middleCard = packRefs.current.educativo;
    if (!container || !middleCard) return;

    const centerMiddleCard = () => {
      if (window.innerWidth < 1024) {
        const targetScrollLeft =
          middleCard.offsetLeft -
          (container.clientWidth - middleCard.clientWidth) / 2;
        container.scrollLeft = Math.max(0, targetScrollLeft);
        setActiveMobileIndex(1);
      }
    };

    const raf = requestAnimationFrame(centerMiddleCard);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleCarouselScroll = () => {
    const container = carouselRef.current;
    if (!container || window.innerWidth >= 1024) return;
    const children = Array.from(container.children) as HTMLElement[];
    const containerCenter = container.scrollLeft + container.clientWidth / 2;

    let closestIdx = 0;
    let closestDist = Infinity;
    children.forEach((child, idx) => {
      const childCenter = child.offsetLeft + child.clientWidth / 2;
      const dist = Math.abs(containerCenter - childCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });
    setActiveMobileIndex(closestIdx);
  };

  const scrollToPackIndex = (index: number) => {
    const container = carouselRef.current;
    if (!container) return;
    const target = container.children[index] as HTMLElement | undefined;
    if (!target) return;
    const targetLeft =
      target.offsetLeft - (container.clientWidth - target.clientWidth) / 2;
    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
    setActiveMobileIndex(index);
  };

  const openPackInLadder = (packId: PackId) => {
    setActiveLadderId(packId);
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const targetEl = ladderRef.current || ladderDetailRef.current;
    targetEl?.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  // Lógica del mini cuestionario (empate => Pack Educativo)
  const handleQuizAnswer = (packId: PackId) => {
    const nextAnswers = [...quizAnswers.slice(0, quizStep), packId];
    setQuizAnswers(nextAnswers);
    if (quizStep < CONFIG.QUIZ_QUESTIONS.length - 1) {
      setQuizStep(quizStep + 1);
    } else {
      setQuizStep(CONFIG.QUIZ_QUESTIONS.length);
    }
  };

  const resetQuiz = () => {
    setQuizAnswers([]);
    setQuizStep(0);
  };

  const recommendedPack = useMemo<PackConfig>(() => {
    const scores: Record<PackId, number> = {
      basico: 0,
      educativo: 0,
      integral: 0,
    };
    quizAnswers.forEach((p) => {
      scores[p] += 1;
    });

    const maxScore = Math.max(scores.basico, scores.educativo, scores.integral);
    const winners = (['basico', 'educativo', 'integral'] as PackId[]).filter(
      (id) => scores[id] === maxScore
    );

    const winnerId: PackId = winners.length > 1 ? 'educativo' : winners[0];
    return (
      CONFIG.PACKS.find((p) => p.id === winnerId) || CONFIG.PACKS[1]
    );
  }, [quizAnswers]);

  // Explicación del resultado: qué respuestas apuntan al pack sugerido, o si hubo empate
  const quizScores = quizAnswers.reduce<Record<PackId, number>>(
    (acc, p) => ({ ...acc, [p]: acc[p] + 1 }),
    { basico: 0, educativo: 0, integral: 0 }
  );
  const quizTopScore = Math.max(...Object.values(quizScores));
  const quizTie =
    (['basico', 'educativo', 'integral'] as PackId[]).filter(
      (id) => quizScores[id] === quizTopScore
    ).length > 1;
  const quizMatches = CONFIG.QUIZ_QUESTIONS.flatMap((q, i) => {
    const opt = q.options.find(
      (o) => o.packId === quizAnswers[i] && o.packId === recommendedPack.id
    );
    return opt ? [opt.label] : [];
  });

  // e) Armá tu combinación (50 recursos)
  const toggleResource = (id: string) => {
    setSelectedResourceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setTotalAnimKey((k) => k + 1);
  };

  const clearSelection = () => {
    setSelectedResourceIds([]);
    setTotalAnimKey((k) => k + 1);
  };

  const selectedCount = selectedResourceIds.length;
  const totalMonthly = selectedCount * CONFIG.INDIVIDUAL_RESOURCE_PRICE;

  const basicoPack = CONFIG.PACKS[0];
  const educativoPack = CONFIG.PACKS[1];
  const integralPack = CONFIG.PACKS[2];

  const basicoThreshold = Math.ceil(
    basicoPack.price / CONFIG.INDIVIDUAL_RESOURCE_PRICE
  ); // 4
  const educativoThreshold = Math.ceil(
    educativoPack.price / CONFIG.INDIVIDUAL_RESOURCE_PRICE
  ); // 8
  const integralThreshold = Math.ceil(
    integralPack.price / CONFIG.INDIVIDUAL_RESOURCE_PRICE
  ); // 16

  // Recomienda el pack más barato que incluye todo lo elegido y no cuesta más que comprarlo por separado
  const recomendacion = useMemo(
    () => recomendarPack(selectedResourceIds),
    [selectedResourceIds]
  );
  const thresholdMessage = mensajeRecomendacion(recomendacion);

  const comboBarPct = Math.min(
    100,
    (selectedCount / integralThreshold) * 100
  );

  const activeLadderPack =
    CONFIG.PACKS.find((p) => p.id === activeLadderId) || CONFIG.PACKS[1];

  const isQuizResult = quizStep >= CONFIG.QUIZ_QUESTIONS.length;
  const currentQuestion = !isQuizResult
    ? CONFIG.QUIZ_QUESTIONS[quizStep]
    : null;

  return (
    <section
      id="packs"
      aria-labelledby="packs-heading"
      className="section-reveal bg-[#F8F4E4] text-[#1A2B26]"
    >
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2
            id="packs-heading"
            className="font-display text-[28px] font-bold leading-snug text-[#1F4036] sm:text-[32px]"
            style={{ textWrap: 'balance' }}
          >
            Elegí el pack que mejor acompaña tus consultas
          </h2>
          <p className="mt-3 text-[17px] leading-[1.6] text-[#4A5A4E]">
            Tres packs acumulativos con precio mensual. Cada uno incluye al anterior.
          </p>
        </div>

        {/* Controles táctiles para carrusel móvil */}
        <div
          className="mt-10 flex items-center justify-center gap-2 lg:hidden"
          role="tablist"
          aria-label="Navegar entre packs en celular"
        >
          {CONFIG.PACKS.map((pack, idx) => (
            <button
              key={pack.id}
              type="button"
              role="tab"
              aria-selected={activeMobileIndex === idx}
              onClick={() => scrollToPackIndex(idx)}
              className={`min-h-[48px] rounded-lg px-3.5 py-2 text-[17px] font-bold transition-colors ${
                activeMobileIndex === idx
                  ? 'bg-[#1F4036] text-[#F8F4E4]'
                  : 'border border-[#1F4036]/30 bg-[#F8F4E4] text-[#1F4036]'
              }`}
            >
              {pack.name.replace('Pack ', '')}
            </button>
          ))}
        </div>

        {/* b) y c) Tres tarjetas de packs (sin botón ni enlace debajo; al tocar baja a la escalera) */}
        <div
          ref={carouselRef}
          onScroll={handleCarouselScroll}
          className="no-scrollbar mt-6 flex snap-x snap-mandatory items-stretch gap-5 overflow-x-auto px-4 pb-4 pt-1 lg:mt-12 lg:grid lg:grid-cols-[1fr_1.12fr_1fr] lg:grid-rows-[1fr_auto] lg:items-stretch lg:gap-x-6 lg:gap-y-0 lg:overflow-visible lg:px-0 lg:pb-0"
        >
          {CONFIG.PACKS.map((pack) => {
            const isMiddle = pack.featured;
            const imageUrl = pack.imageUrl.trim();

            return (
              <article
                key={pack.id}
                ref={(el) => {
                  packRefs.current[pack.id] = el;
                }}
                aria-label={`${pack.name}, ${formatArsPrice(pack.price)}`}
                onClick={() => openPackInLadder(pack.id)}
                className={`pack-card-tilt flex shrink-0 cursor-pointer snap-center flex-col rounded-2xl border p-6 text-left lg:row-span-2 lg:grid lg:w-auto lg:max-w-none lg:grid-rows-subgrid lg:gap-0 ${
                  isMiddle
                    ? 'pack-float-slow w-[88vw] max-w-[384px] border-[#932741] bg-[#FBE9C0] shadow-md ring-2 ring-[#932741]'
                    : 'my-2 w-[82vw] max-w-[348px] border-[#1F4036]/30 bg-[#F8F4E4] shadow-sm lg:my-0'
                }`}
              >
                <div className="flex flex-1 flex-col">
                  <div className="mb-5 overflow-hidden rounded-xl border border-[#1F4036]/15">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={pack.imageAlt ?? pack.name}
                        width={1200}
                        height={900}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="block aspect-[4/3] w-full object-cover"
                      />
                    ) : (
                      <div className="flex aspect-[4/3] w-full items-center justify-center border-2 border-dashed border-[#1F4036]/70 bg-[#F8F4E4] p-4 text-center">
                        <span className="text-[17px] font-bold text-[#1A2B26]">
                          Imagen del pack
                        </span>
                      </div>
                    )}
                  </div>

                  {isMiddle && (
                    <p className="mb-2 inline-flex w-fit items-center rounded-full bg-[#932741] px-3 py-1 text-[14px] font-bold text-white">
                      Opción recomendada para ampliar tus recursos educativos
                    </p>
                  )}
                  <h3 className="font-display text-[25px] font-bold leading-snug text-[#1F4036]">
                    {pack.name}
                  </h3>

                  <p className="mt-2 text-[17px] leading-[1.5] text-[#4A5A4E]">
                    {pack.bajada}
                  </p>
                  {pack.orientadoA && (
                    <p className="mt-2 text-[15px] leading-[1.5] text-[#4A5A4E]">
                      {pack.orientadoA}
                    </p>
                  )}

                  <p className="mt-3 text-[15px] leading-[1.55] text-[#1A2B26]">
                    {pack.description}
                  </p>
                  {pack.incluye && (
                    <p
                      data-testid="incluye-pack"
                      className="mt-2 text-[15px] font-bold leading-[1.5] text-[#1F4036]"
                    >
                      {pack.incluye}
                    </p>
                  )}

                  {pack.id === 'integral' && (
                    <div
                      data-testid="bloque-calendu"
                      className="mt-3 rounded-xl border border-[#782438]/40 bg-[#F8F4E4] p-3.5"
                    >
                      <p className="text-[12px] font-bold uppercase tracking-wider text-[#782438]">
                        {CONFIG.CALENDU.kicker}
                      </p>
                      <div className="mt-1 flex items-start gap-2">
                        <CalendarCheck
                          className="mt-0.5 h-6 w-6 shrink-0 text-[#782438]"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <div>
                          <p className="font-display text-[18px] font-bold leading-snug text-[#1F4036]">
                            {CONFIG.CALENDU.title}
                          </p>
                          <p className="text-[14px] font-bold leading-snug text-[#1A2B26]">
                            {CONFIG.CALENDU.subtitle}
                          </p>
                        </div>
                      </div>
                      <p className="mt-1.5 text-[14px] leading-[1.45] text-[#1A2B26]">
                        {CONFIG.CALENDU.text}
                      </p>
                      <p className="mt-1.5 text-[14px] leading-[1.4] text-[#4A5A4E]">
                        {CONFIG.CALENDU.externo}
                      </p>
                      <a
                        href={CONFIG.CALENDU.webUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-bold text-[#782438] underline underline-offset-4 hover:text-[#1F4036] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#782438]"
                      >
                        {CONFIG.CALENDU.webLabel}
                        <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="sr-only">(se abre en una pestaña nueva)</span>
                      </a>
                    </div>
                  )}
                </div>

                <div className="pt-5">
                  <p className="text-[24px] font-bold tabular-nums text-[#1A2B26]">
                    {formatArsPrice(pack.price)}
                  </p>

                  <div
                    className="my-3 h-[2px] w-12 bg-[#E8742A]"
                    aria-hidden="true"
                  />

                  <p className="text-[17px] font-bold text-[#1F4036]">
                    Recursos: {pack.resourcesLabel}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {/* Franja informativa común: única aparición de las condiciones de acceso dentro de la sección de packs */}
        <ul
          data-testid="franja-comun"
          aria-label="Condiciones comunes a todos los packs"
          className="mx-auto mt-8 flex max-w-5xl flex-col items-center justify-center gap-x-10 gap-y-3 text-[#1F4036] sm:flex-row sm:flex-wrap lg:flex-nowrap"
        >
          {[
            { Icono: CalendarDays, texto: 'Membresía mensual' },
            { Icono: MonitorSmartphone, texto: 'Acceso online a la plataforma' },
            { Icono: LockKeyhole, texto: 'Recursos digitales no descargables' },
          ].map(({ Icono, texto }) => (
            <li key={texto} className="flex items-center gap-2.5 text-[16px] font-bold leading-snug sm:text-[17px]">
              <Icono className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{texto}</span>
            </li>
          ))}
        </ul>

        <p
          data-testid="nota-franja"
          className="mx-auto mt-3 max-w-3xl text-center text-[14px] leading-[1.5] text-[#4A5A4E]"
        >
          Los materiales educativos no se descargan. Las herramientas interactivas tienen sus propias funciones, como imprimir o compartir tus registros de síntomas.
        </p>

        {/* a) Mini cuestionario Encontrá tu pack */}
        <div id="encontra-tu-pack" className="mt-14 scroll-mt-24 rounded-2xl border border-[#1F4036]/20 bg-[#E6E8C8]/55 p-6 sm:p-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-[17px] font-bold text-[#5F6B31]">
              Encontrá tu pack
            </p>
            <p className="mt-1 text-[17px] text-[#4A5A4E]">
              Tus respuestas no se guardan ni se envían.
            </p>

            <div
              className="mt-4 flex items-center justify-center gap-3"
              aria-label={`Paso ${Math.min(
                quizStep + 1,
                CONFIG.QUIZ_QUESTIONS.length
              )} de ${CONFIG.QUIZ_QUESTIONS.length}`}
            >
              {CONFIG.QUIZ_QUESTIONS.map((q, idx) => {
                const isCurrent = !isQuizResult && quizStep === idx;
                const isCompleted = isQuizResult || quizStep > idx;
                return (
                  <span
                    key={q.id}
                    className={`block h-3.5 w-3.5 rounded-full transition-colors ${
                      isCurrent
                        ? 'bg-[#932741] ring-2 ring-[#FBE9C0]'
                        : isCompleted
                        ? 'bg-[#1F4036]'
                        : 'border-2 border-[#1F4036]/40 bg-[#F8F4E4]'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {!isQuizResult && currentQuestion ? (
            <div key={currentQuestion.id} className="panel-slide mt-6">
              <h3 className="text-center font-display text-[24px] font-bold text-[#1F4036]">
                {currentQuestion.question}
              </h3>

              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                {currentQuestion.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleQuizAnswer(opt.packId)}
                    className="flex min-h-[88px] flex-col justify-center rounded-xl border-2 border-[#1F4036]/25 bg-[#F8F4E4] p-5 text-left transition-colors duration-200 hover:border-[#1F4036] hover:bg-[#FBE9C0]/60 active:scale-[0.99]"
                  >
                    <span className="text-[17px] font-bold leading-[1.5] text-[#1A2B26]">
                      {opt.label}
                    </span>
                  </button>
                ))}
              </div>

              {quizStep > 0 && (
                <div className="mt-4 text-center">
                  <button
                    type="button"
                    onClick={() => setQuizStep(quizStep - 1)}
                    className="inline-flex min-h-[48px] items-center gap-2 text-[17px] font-bold text-[#932741] underline underline-offset-4 hover:text-[#1F4036]"
                  >
                    <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Volver a la pregunta anterior</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="panel-slide mx-auto mt-6 max-w-xl rounded-2xl border-2 border-[#1F4036] bg-[#F8F4E4] p-6 text-center shadow-sm">
              <p className="text-[17px] font-bold text-[#5F6B31]">
                Pack sugerido según tus respuestas
              </p>
              <h3 className="mt-1 font-display text-[26px] font-bold text-[#1F4036]">
                {recommendedPack.name}
              </h3>
              <p className="mt-2 text-[17px] text-[#4A5A4E]">
                {recommendedPack.bajada}
              </p>
              <p className="mt-3 text-[22px] font-bold tabular-nums text-[#1A2B26]">
                {formatArsPrice(recommendedPack.price)}
              </p>
              {recommendedPack.id === 'integral' && (
                <p className="mt-2 text-[16px] leading-[1.5] text-[#4A5A4E]">
                  Suma el acceso a Calendu, una aplicación externa de gestión de
                  turnos que no se cuenta entre los 50 recursos.
                </p>
              )}

              <div className="mt-4 text-left" data-testid="explicacion-quiz">
                <p className="text-[17px] font-bold text-[#1F4036]">
                  Por qué te lo sugerimos
                </p>
                {quizTie ? (
                  <p className="mt-1 text-[17px] leading-[1.55] text-[#4A5A4E]">
                    Tus respuestas se reparten entre packs distintos. Te
                    sugerimos el {recommendedPack.name}, que incluye todo el Pack
                    Básico.
                  </p>
                ) : (
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-[17px] leading-[1.55] text-[#4A5A4E]">
                    {quizMatches.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => openPackInLadder(recommendedPack.id)}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[#1F4036] px-6 py-2.5 text-[17px] font-bold text-[#F8F4E4] transition-colors hover:bg-[#1A2B26]"
                >
                  Ver este pack
                </button>

                <button
                  type="button"
                  onClick={() => setQuizStep(CONFIG.QUIZ_QUESTIONS.length - 1)}
                  className="inline-flex min-h-[48px] items-center gap-2 text-[17px] font-bold text-[#932741] underline underline-offset-4 hover:text-[#1F4036]"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Cambiar la última respuesta</span>
                </button>

                <button
                  type="button"
                  onClick={resetQuiz}
                  className="inline-flex min-h-[48px] items-center gap-2 text-[17px] font-bold text-[#932741] underline underline-offset-4 hover:text-[#1F4036]"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Volver a empezar</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* d) Escalera de packs + Panel de detalle + Tabla comparativa */}
        <div
          id="escalera-packs"
          ref={ladderRef}
          className="section-reveal mt-16 scroll-mt-24 rounded-2xl border border-[#1F4036]/20 bg-[#F8F4E4] p-6 sm:p-8"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <h3 className="font-display text-[24px] font-bold text-[#1F4036]">
                Cada pack incluye el anterior
              </h3>
              <p className="mt-2 text-[17px] leading-[1.6] text-[#4A5A4E]">
                Tocá una capa o una pestaña para ver el detalle completo de cada
                pack.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Seleccionar pack en la escalera"
              className="flex flex-wrap gap-2"
            >
              {CONFIG.PACKS.map((p) => {
                const selected = activeLadderId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveLadderId(p.id)}
                    className={`min-h-[48px] rounded-lg border px-4 py-2 text-[17px] font-bold transition-colors ${
                      selected
                        ? 'border-[#1F4036] bg-[#1F4036] text-[#F8F4E4]'
                        : 'border-[#1F4036]/30 bg-[#F8F4E4] text-[#1A2B26] hover:bg-[#E6E8C8]'
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Diagrama con tres capas encajadas (Pack Básico dentro de Pack Educativo, y este dentro de Pack Integral) */}
          <div className="mt-6 rounded-xl border-2 border-[#1F4036] bg-[#E6E8C8] p-4 sm:p-5">
            <button
              type="button"
              aria-pressed={activeLadderId === 'integral'}
              onClick={() => setActiveLadderId('integral')}
              className={`w-full min-h-[48px] rounded-lg px-3.5 py-2.5 text-left transition-colors ${
                activeLadderId === 'integral'
                  ? 'bg-[#1F4036] text-[#F8F4E4]'
                  : 'text-[#1F4036] hover:bg-[#F8F4E4]/65'
              }`}
            >
              <span className="block text-[17px] font-bold">
                3. Pack Integral · 50 recursos y acceso a Calendu ·{' '}
                {formatArsPrice(integralPack.price)}
              </span>
            </button>

            <div className="mt-3 rounded-xl border-2 border-[#932741] bg-[#FBE9C0] p-4 sm:p-5">
              <button
                type="button"
                aria-pressed={activeLadderId === 'educativo'}
                onClick={() => setActiveLadderId('educativo')}
                className={`w-full min-h-[48px] rounded-lg px-3.5 py-2.5 text-left transition-colors ${
                  activeLadderId === 'educativo'
                    ? 'bg-[#932741] text-white'
                    : 'text-[#1A2B26] hover:bg-[#F8F4E4]/75'
                }`}
              >
                <span className="block text-[17px] font-bold">
                  2. Pack Educativo · 37 recursos ·{' '}
                  {formatArsPrice(educativoPack.price)}
                </span>
              </button>

              <div className="mt-3 rounded-xl border border-[#1F4036]/40 bg-[#F8F4E4] p-3.5">
                <button
                  type="button"
                  aria-pressed={activeLadderId === 'basico'}
                  onClick={() => setActiveLadderId('basico')}
                  className={`w-full min-h-[48px] rounded-lg px-3.5 py-2.5 text-left transition-colors ${
                    activeLadderId === 'basico'
                      ? 'bg-[#5F6B31] text-white'
                      : 'text-[#1F4036] hover:bg-[#E6E8C8]/60'
                  }`}
                >
                  <span className="block text-[17px] font-bold">
                    1. Pack Básico · 15 recursos ·{' '}
                    {formatArsPrice(basicoPack.price)}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Panel debajo del diagrama con la descripción completa y la lista del pack elegido */}
          <div
            ref={ladderDetailRef}
            key={activeLadderPack.id}
            role="tabpanel"
            aria-label={`Detalle de ${activeLadderPack.name}`}
            className="panel-slide mt-6 rounded-xl border-2 border-[#1F4036]/25 bg-[#FBE9C0]/45 p-5 sm:p-7"
          >
            <div className="flex flex-col gap-2 border-b border-[#1F4036]/15 pb-4 sm:flex-row sm:items-baseline sm:justify-between">
              <div>
                <h4 className="font-display text-[26px] font-bold text-[#1F4036]">
                  {activeLadderPack.name}
                </h4>
                <p className="mt-1 text-[17px] font-bold text-[#932741]">
                  {activeLadderPack.bajada}
                </p>
              </div>

              <p className="text-[22px] font-bold tabular-nums text-[#1A2B26]">
                {formatArsPrice(activeLadderPack.price)}
              </p>
            </div>

            <p className="mt-4 text-[17px] font-bold text-[#1F4036]">
              Recursos: {activeLadderPack.resourcesLabel}
            </p>

            {activeLadderPack.orientadoA && (
              <p className="mt-2 text-[17px] leading-[1.6] text-[#1A2B26]">
                {activeLadderPack.orientadoA}
              </p>
            )}

            <p className="mt-2 text-[17px] leading-[1.6] text-[#1A2B26]">
              {activeLadderPack.description}
            </p>
            {activeLadderPack.incluye && (
              <p className="mt-2 text-[17px] font-bold leading-[1.6] text-[#1F4036]">
                {activeLadderPack.incluye}
              </p>
            )}


            {activeLadderPack.itemGroups ? (
              <div
                className={`mt-5 grid grid-cols-1 gap-6 border-t border-[#1F4036]/15 pt-5 ${
                  activeLadderPack.itemGroups.length >= 3
                    ? 'md:grid-cols-3'
                    : 'md:grid-cols-2'
                }`}
              >
                {activeLadderPack.itemGroups.map((grp) => (
                  <div key={grp.title}>
                    <p className="text-[17px] font-bold text-[#932741]">
                      {grp.title}
                    </p>
                    {grp.title === 'Gestor de turnos Calendu' ? (
                      <div
                        data-testid="detalle-calendu"
                        className="mt-3 space-y-2.5 text-[17px] leading-[1.6] text-[#1A2B26]"
                      >
                        <p className="flex items-center gap-2 font-bold text-[#782438]">
                          <CalendarCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                          {CONFIG.CALENDU.kicker}: {CONFIG.CALENDU.title}
                        </p>
                        <p>{CONFIG.CALENDU.subtitle} {CONFIG.CALENDU.text}</p>
                        <p className="text-[16px] text-[#4A5A4E]">
                          {CONFIG.CALENDU.externo} No se cuenta entre los 50
                          recursos nutricionales y las condiciones de uso son las
                          de Calendu.
                        </p>
                        <ul className="space-y-1.5 text-[16px]">
                          <li>
                            <a
                              href={CONFIG.CALENDU.webUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] items-center font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741]"
                            >
                              {CONFIG.CALENDU.webLabel}
                              <span className="sr-only"> (se abre en una pestaña nueva)</span>
                            </a>
                          </li>
                          <li>
                            <a
                              href={CONFIG.CALENDU.appUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] items-center font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741]"
                            >
                              {CONFIG.CALENDU.appCtaLabel}
                              <span className="sr-only"> (se abre en una pestaña nueva)</span>
                            </a>
                          </li>
                        </ul>
                      </div>
                    ) : (
                      <ul className="mt-3 space-y-2.5 text-[17px] leading-[1.6] text-[#1A2B26]">
                        {grp.items.map((item) => (
                          <li key={item} className="flex items-start gap-2.5">
                            <Check
                              className="mt-1 h-5 w-5 shrink-0 text-[#5F6B31]"
                              aria-hidden="true"
                            />
                            <span>{renderPackItemText(item)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <ul className="mt-5 space-y-3 border-t border-[#1F4036]/15 pt-5 text-[17px] leading-[1.6] text-[#1A2B26]">
                {activeLadderPack.items.map((item, idx) => (
                  <li
                    key={idx}
                    className="item-stagger-enter flex items-start gap-2.5"
                    style={{ animationDelay: `${Math.min(idx * 25, 300)}ms` }}
                  >
                    <Check
                      className="mt-1 h-5 w-5 shrink-0 text-[#5F6B31]"
                      aria-hidden="true"
                    />
                    <span>{renderPackItemText(item)}</span>
                  </li>
                ))}
              </ul>
            )}

            {activeLadderPack.inheritedLine && (
              <p className="mt-4 border-t border-[#1F4036]/15 pt-3 text-[16px] text-[#4A5A4E]">
                {activeLadderPack.inheritedLine}
              </p>
            )}

            {activeLadderPack.whyChooseTitle &&
              activeLadderPack.whyChooseItems && (
                <div className="mt-5 border-t border-[#1F4036]/15 pt-5">
                  <p className="text-[17px] font-bold leading-[1.6] text-[#1F4036]">
                    {activeLadderPack.whyChooseTitle}
                  </p>
                  <ul className="mt-3 space-y-2.5 text-[17px] leading-[1.6] text-[#1A2B26]">
                    {activeLadderPack.whyChooseItems.map((whyItem, wIdx) => (
                      <li key={wIdx} className="flex items-start gap-2.5">
                        <Check
                          className="mt-1 h-5 w-5 shrink-0 text-[#932741]"
                          aria-hidden="true"
                        />
                        <span>{whyItem}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

            {activeLadderPack.closingQuote && (
              <p className="mt-5 font-display text-[20px] font-bold text-[#1F4036]">
                {activeLadderPack.closingQuote}
              </p>
            )}

            {activeLadderPack.extraNotes && (
              <div className="mt-3 space-y-1 text-[17px] text-[#4A5A4E]">
                {activeLadderPack.extraNotes.map((note, idx) => (
                  <p key={idx}>{note}</p>
                ))}
              </div>
            )}
          </div>

          {/* Tabla comparativa exacta */}
          <div className="mt-8 overflow-x-auto rounded-xl border border-[#1F4036]/25">
            <table className="w-full border-collapse text-left text-[17px]">
              <thead className="bg-[#1F4036] text-[#F8F4E4]">
                <tr>
                  <th scope="col" className="px-4 py-3.5 font-bold">
                    Comparativa
                  </th>
                  <th scope="col" className="px-4 py-3.5 font-bold">
                    Pack Básico
                  </th>
                  <th scope="col" className="px-4 py-3.5 font-bold">
                    Pack Educativo
                  </th>
                  <th scope="col" className="px-4 py-3.5 font-bold">
                    Pack Integral
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F4036]/15 bg-[#F8F4E4] text-[#1A2B26]">
                <tr>
                  <th scope="row" className="px-4 py-3.5 font-bold">
                    Precio por mes
                  </th>
                  <td className="px-4 py-3.5 tabular-nums">
                    {formatArsPrice(basicoPack.price)}
                  </td>
                  <td className="px-4 py-3.5 font-bold tabular-nums">
                    {formatArsPrice(educativoPack.price)}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums">
                    {formatArsPrice(integralPack.price)}
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="px-4 py-3.5 font-bold">
                    Recursos incluidos
                  </th>
                  <td className="px-4 py-3.5 tabular-nums">
                    {basicoPack.resourcesCount}
                  </td>
                  <td className="px-4 py-3.5 font-bold tabular-nums">
                    {educativoPack.resourcesCount}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums">
                    {integralPack.resourcesCount}
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="px-4 py-3.5 font-bold">
                    Fuentes de nutrientes y patologías
                  </th>
                  <td className="px-4 py-3.5">No</td>
                  <td className="px-4 py-3.5 font-bold">Sí</td>
                  <td className="px-4 py-3.5 font-bold">Sí</td>
                </tr>
                <tr>
                  <th scope="row" className="px-4 py-3.5 font-bold">
                    Platos de vegetarianismo y guías por etapa de la vida
                  </th>
                  <td className="px-4 py-3.5">No</td>
                  <td className="px-4 py-3.5">No</td>
                  <td className="px-4 py-3.5 font-bold">Sí</td>
                </tr>
                <tr>
                  <th scope="row" className="px-4 py-3.5 font-bold">
                    Acceso a Calendu (aplicación externa)
                  </th>
                  <td className="px-4 py-3.5">No</td>
                  <td className="px-4 py-3.5">No</td>
                  <td className="px-4 py-3.5 font-bold">Sí</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* d2) Comparación económica interactiva, sobre una escala común */}
        <ComparacionEconomica />

        {/* e) Bloque Armá tu combinación (50 recursos, fondo oliva claro, sin botón propio) */}
        <div className="mt-12">
          <p className="mb-3 text-[17px] font-bold text-[#1F4036]">
            Lo que tildás acá no se guarda.
          </p>

          <div
            aria-labelledby="combo-heading"
            className="rounded-xl border border-[#1F4036]/25 bg-[#E6E8C8] p-5 sm:p-7"
          >
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-[17px] font-bold text-[#5F6B31]">
                  Armá tu combinación
                </p>
                <h3
                  id="combo-heading"
                  className="mt-1 font-display text-[24px] font-bold text-[#1F4036]"
                >
                  ¿Necesitás solo algunos recursos?
                </h3>
                <p className="mt-2 text-[17px] leading-[1.6] text-[#1A2B26]">
                  Cada recurso cuesta{' '}
                  {formatArsPrice(CONFIG.INDIVIDUAL_RESOURCE_PRICE)}. Son 50
                  recursos individuales. El acceso a Calendu no se vende
                  suelto. Comprar recursos individuales no incluye ningún pack.
                </p>
              </div>

              <div className="rounded-lg border border-[#1F4036]/30 bg-[#F8F4E4] p-4 sm:min-w-[320px]">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-[17px] text-[#4A5A4E]">
                    Recursos tildados:
                  </span>
                  <span className="text-[17px] font-bold tabular-nums text-[#1A2B26]">
                    {selectedCount}
                  </span>
                </div>

                <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-[#1F4036]/15 pt-2">
                  <span className="text-[17px] font-bold text-[#1F4036]">
                    Total por mes:
                  </span>
                  <span
                    key={totalAnimKey}
                    className="total-bump inline-block text-[22px] font-bold tabular-nums text-[#1F4036]"
                  >
                    {formatArsAmount(totalMonthly)} por mes
                  </span>
                </div>

                {/* Barra con 3 marcas que se encienden en 4, 8 y 16 recursos */}
                <div className="mt-4">
                  <div className="h-3 w-full overflow-hidden rounded-full bg-[#E6E8C8]">
                    <div
                      className="h-full bg-[#5F6B31] transition-[width] duration-300 ease-out"
                      style={{ width: `${comboBarPct}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[17px] tabular-nums">
                    {[
                      basicoThreshold,
                      educativoThreshold,
                      integralThreshold,
                    ].map((mark) => {
                      const lit = selectedCount >= mark;
                      return (
                        <span
                          key={mark}
                          className={`font-bold ${
                            lit ? 'text-[#932741]' : 'text-[#4A5A4E]'
                          }`}
                        >
                          {mark}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div role="status" aria-live="polite" data-testid="recomendacion-economica">
                  {thresholdMessage && (
                    <div className="mt-3 rounded-md border border-[#932741] bg-[#FBE9C0] px-3 py-2">
                      <p className="text-[17px] font-bold leading-[1.5] text-[#1A2B26]">
                        {thresholdMessage}
                      </p>
                      {recomendacion.tipo === 'pack' && (
                        <button
                          type="button"
                          onClick={() => openPackInLadder(recomendacion.packId)}
                          className="mt-2 inline-flex min-h-[48px] items-center gap-2 text-[17px] font-bold text-[#932741] underline underline-offset-4 hover:text-[#1F4036]"
                        >
                          <span>Ver el {recomendacion.nombre}</span>
                          <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {selectedCount > 0 && (
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="mt-3 min-h-[48px] w-full rounded-md border border-[#1F4036]/40 bg-[#F8F4E4] px-4 py-2 text-[17px] font-bold text-[#1F4036] transition-colors hover:bg-[#FBE9C0]"
                  >
                    Limpiar selección
                  </button>
                )}
              </div>
            </div>

            {/* Acordeón de los 50 recursos agrupados por pack */}
            <div className="mt-6 space-y-3">
              {CONFIG.INDIVIDUAL_RESOURCES_BY_PACK.map((group) => {
                const selectedInGroup = group.resources.filter((r) =>
                  selectedResourceIds.includes(r.id)
                ).length;

                return (
                  <details
                    key={group.id}
                    className="group rounded-lg border border-[#1F4036]/25 bg-[#F8F4E4]"
                  >
                    <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[17px] font-bold text-[#1F4036]">
                      <span>
                        {group.packName}
                        {selectedInGroup > 0 && (
                          <span className="ml-2 font-normal tabular-nums text-[#4A5A4E]">
                            · {selectedInGroup} tildados
                          </span>
                        )}
                      </span>
                      <ChevronDown
                        className="h-5 w-5 shrink-0 text-[#1F4036] transition-transform duration-200 group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>

                    <div className="grid grid-cols-1 gap-1.5 border-t border-[#1F4036]/15 px-4 py-3 sm:grid-cols-2 lg:grid-cols-3">
                      {group.resources.map((res) => {
                        const checked = selectedResourceIds.includes(res.id);
                        return (
                          <label
                            key={res.id}
                            className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-[17px] text-[#1A2B26] hover:bg-[#E6E8C8]/60"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleResource(res.id)}
                              className={`h-5 w-5 shrink-0 rounded accent-[#1F4036] ${
                                checked ? 'check-pop' : ''
                              }`}
                            />
                            <span className="leading-snug">{res.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </details>
                );
              })}
            </div>
          </div>
        </div>

        {/* Invitación a la sección siguiente */}
        <div className="mt-10 border-t border-[#1F4036]/15 pt-6 text-center">
          <a
            href="#vista-previa"
            className="inline-flex min-h-[48px] items-center gap-2 text-[17px] font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741]"
          >
            <span>Probá cómo funcionan las herramientas en la vista previa</span>
            <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
};

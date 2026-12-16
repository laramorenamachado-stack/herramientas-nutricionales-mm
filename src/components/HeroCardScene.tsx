import React, { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { CONFIG } from '../config';

interface HeroCardSceneProps {
  scrollOffset: number;
}

interface InsideCategoryCard {
  id: 'guias' | 'nutrientes' | 'patologias' | 'vegetariano-etapas';
  title: string;
  count: number;
  packName: string;
  resources: string[];
  bgClass: string;
  accentColor: string;
  secondaryColor: string;
  floatClass: string;
  scrollDirection: { x: number; y: number };
}

export const HeroCardScene: React.FC<HeroCardSceneProps> = ({
  scrollOffset,
}) => {
  const [openCardId, setOpenCardId] = useState<string | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) =>
      setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!openCardId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenCardId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openCardId]);

  const cards = useMemo<InsideCategoryCard[]>(() => {
    const basicoPack = CONFIG.PACKS.find((p) => p.id === 'basico');
    const educativoPack = CONFIG.PACKS.find((p) => p.id === 'educativo');
    const integralPack = CONFIG.PACKS.find((p) => p.id === 'integral');

    const guiasCount = basicoPack?.items.length ?? 15;
    const nutrientesGroup = educativoPack?.itemGroups?.find(
      (g) => g.title === 'Fuentes de nutrientes'
    );
    const patologiasGroup = educativoPack?.itemGroups?.find(
      (g) => g.title === 'Patologías'
    );
    const vegetarianoGroup = integralPack?.itemGroups?.find(
      (g) => g.title === 'Vegetariano'
    );
    const guiasIntegralesGroup = integralPack?.itemGroups?.find(
      (g) => g.title === 'Guías integrales'
    );

    const nutrientesCount = nutrientesGroup?.items.length ?? 10;
    const patologiasCount = patologiasGroup?.items.length ?? 12;
    const vegetarianoEtapasCount =
      (vegetarianoGroup?.items.length ?? 7) +
      (guiasIntegralesGroup?.items.length ?? 6);

    const pickByExactNames = (source: string[], names: string[]): string[] =>
      names.filter((name) => source.includes(name));

    const basicoItems = basicoPack?.items ?? [];
    const nutrientesItems = nutrientesGroup?.items ?? [];
    const patologiasItems = patologiasGroup?.items ?? [];
    const integralItems = [
      ...(vegetarianoGroup?.items ?? []),
      ...(guiasIntegralesGroup?.items ?? []),
    ];

    return [
      {
        id: 'guias',
        title: 'Guías y herramientas',
        count: guiasCount,
        packName: basicoPack?.name ?? 'Pack Básico',
        resources: pickByExactNames(basicoItems, [
          'Plato Harvard',
          'Escala de Bristol',
          'Guía de porciones y equivalencias',
          'Lista de compras digital',
        ]),
        bgClass: 'bg-[#F8F4E4] border-[#FBE9C0]/60',
        accentColor: '#1F4036',
        secondaryColor: '#5F6B31',
        floatClass: 'hero-card-float-0',
        scrollDirection: { x: -1, y: -1 },
      },
      {
        id: 'nutrientes',
        title: 'Fuentes de nutrientes',
        count: nutrientesCount,
        packName: educativoPack?.name ?? 'Pack Educativo',
        resources: pickByExactNames(nutrientesItems, [
          'Fuentes de Hierro',
          'Fuentes de Calcio',
          'Fuentes de Vitamina B12',
          'Prebióticos',
        ]),
        bgClass: 'bg-[#FBE9C0] border-[#F1B85F]',
        accentColor: '#932741',
        secondaryColor: '#B4500F',
        floatClass: 'hero-card-float-1',
        scrollDirection: { x: 1, y: -1 },
      },
      {
        id: 'patologias',
        title: 'Patologías',
        count: patologiasCount,
        packName: educativoPack?.name ?? 'Pack Educativo',
        resources: pickByExactNames(patologiasItems, [
          'Celiaquía y Premezclas sin TACC',
          'FODMAPs',
          'Diabetes',
          'Hígado graso',
        ]),
        bgClass: 'bg-[#E6E8C8] border-[#5F6B31]/50',
        accentColor: '#5F6B31',
        secondaryColor: '#1F4036',
        floatClass: 'hero-card-float-2',
        scrollDirection: { x: -1, y: 1 },
      },
      {
        id: 'vegetariano-etapas',
        title: 'Vegetarianismo y etapas de la vida',
        count: vegetarianoEtapasCount,
        packName: integralPack?.name ?? 'Pack Integral',
        resources: pickByExactNames(integralItems, [
          'Plato Vegano',
          'Plato Vegetariano',
          'Guía Integral para el abordaje nutricional en Embarazo',
          'Guía Integral para el abordaje nutricional en Pediatría',
        ]),
        bgClass: 'bg-[#F8F4E4] border-[#E8742A]/50',
        accentColor: '#E8742A',
        secondaryColor: '#932741',
        floatClass: 'hero-card-float-3',
        scrollDirection: { x: 1, y: 1 },
      },
    ];
  }, []);

  const totalResources = cards.reduce((acc, card) => acc + card.count, 0);
  const spreadFactor = prefersReducedMotion ? 0 : Math.min(1, scrollOffset / 240);

  return (
    <div
      aria-label="Qué hay adentro"
      className="flex flex-col justify-center"
    >
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="font-display text-[21px] font-bold text-[#FBE9C0]">
          Qué hay adentro
        </p>
        <span className="text-[15px] font-bold tabular-nums text-[#E6E8C8]">
          {totalResources} recursos
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {cards.map((card) => {
          const isOpen = openCardId === card.id;
          const shiftX = card.scrollDirection.x * spreadFactor * 6;
          const shiftY = card.scrollDirection.y * spreadFactor * 6;

          return (
            <div
              key={card.id}
              className={isOpen || prefersReducedMotion ? '' : card.floatClass}
              style={{
                transform:
                  spreadFactor > 0
                    ? `translate3d(${shiftX}px, ${shiftY}px, 0)`
                    : undefined,
                transition: prefersReducedMotion
                  ? undefined
                  : 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() =>
                  setOpenCardId((prev) => (prev === card.id ? null : card.id))
                }
                className={`group flex h-full w-full cursor-pointer flex-col justify-between rounded-2xl border-2 p-4 text-left shadow-md transition-colors ${card.bgClass} ${
                  isOpen ? 'ring-2 ring-[#F1B85F]' : ''
                }`}
              >
                <div>
                  {/* Formas geométricas puras con paleta de la marca */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span
                        className="block h-2.5 w-8 rounded-sm"
                        style={{ backgroundColor: card.accentColor }}
                      />
                      <span
                        className="block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: card.secondaryColor }}
                      />
                    </div>
                    <Plus
                      className={`h-5 w-5 shrink-0 text-[#1F4036] transition-transform duration-200 ${
                        isOpen ? 'rotate-45' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </div>

                  <p className="mt-3 font-display text-[18px] font-bold leading-snug text-[#1F4036]">
                    {card.title}
                  </p>
                  <p className="mt-1 text-[16px] font-bold tabular-nums text-[#932741]">
                    {card.count} recursos
                  </p>
                </div>

                {isOpen && (
                  <div className="mt-3 border-t border-[#1F4036]/15 pt-2.5 text-[#1A2B26]">
                    <p className="text-[14px] font-bold text-[#4A5A4E]">
                      {card.count} recursos · {card.packName}
                    </p>
                    <ul className="mt-2 space-y-1 text-[14px] leading-snug text-[#1A2B26]">
                      {card.resources.map((resName) => (
                        <li
                          key={resName}
                          className="flex items-start gap-2"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: card.accentColor }}
                          />
                          <span>{resName}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

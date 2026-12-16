import React, { useEffect, useRef, useState } from 'react';
import { LogIn, LogOut } from 'lucide-react';
import { CONFIG } from '../config';

export interface SectionAnchor {
  id: string;
  label: string;
}

interface HeaderProps {
  sections: SectionAnchor[];
  activeSectionId: string;
  onNavigateHome?: () => void;
  isLegalView?: boolean;
  isShowcaseView?: boolean;
  authReady?: boolean;
  userEmail?: string | null;
  onSignIn?: () => void;
  onSignOut?: () => void;
  onOpenPanel?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  sections,
  activeSectionId,
  onNavigateHome,
  isLegalView = false,
  isShowcaseView = true,
  authReady = true,
  userEmail = null,
  onSignIn,
  onSignOut,
  onOpenPanel,
}) => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isCompact, setIsCompact] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const updateScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
      } else {
        setScrollProgress(
          Math.min(100, Math.max(0, (scrollTop / docHeight) * 100))
        );
      }

      // La cabecera se compacta al bajar y vuelve al subir
      if (scrollTop <= 40) {
        setIsCompact(false);
      } else if (scrollTop > lastScrollY.current + 6) {
        setIsCompact(true);
      } else if (scrollTop < lastScrollY.current - 6) {
        setIsCompact(false);
      }
      lastScrollY.current = scrollTop;
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  // Publica la altura real de la cabecera fija para que los anclajes no queden tapados (ver index.css).
  // Se conserva la mayor altura observada: la cabecera se compacta al bajar y se expande al subir.
  const headerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    let maxima = 0;
    const publicar = () => {
      maxima = Math.max(maxima, el.offsetHeight);
      if (maxima > 0) {
        // 4 px del desplazamiento superior (top-1) de la cabecera fija
        document.documentElement.style.setProperty('--altura-header', `${maxima + 4}px`);
      }
    };
    publicar();
    if (typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(publicar);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  const logoUrl = CONFIG.BRAND.logoImageUrl.trim();

  const handleBrandClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if ((!isShowcaseView || isLegalView) && onNavigateHome) {
      e.preventDefault();
      onNavigateHome();
    }
  };

  return (
    <>
      {/* Barra fina superior de avance de lectura */}
      <div
        className="fixed top-0 left-0 right-0 z-50 h-1 bg-[#E6E8C8]"
        aria-hidden="true"
      >
        <div
          className="h-full bg-[#932741] transition-[width] duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Cabecera fija sobre fondo crema que se compacta al bajar y vuelve al subir */}
      <header
        ref={headerRef}
        className={`sticky top-1 z-40 border-b border-[#1F4036]/15 bg-[#F8F4E4] transition-[padding] duration-200 ease-out ${
          isCompact ? 'py-1.5' : 'py-3 sm:py-3.5'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
          <a
            href="#inicio"
            onClick={handleBrandClick}
            className="flex min-w-0 items-center gap-2 text-[#1F4036] no-underline rounded-md py-0.5 pr-1 sm:gap-3 sm:pr-2 sm:shrink-0"
          >
            {logoUrl ? (
              <span
                className={`relative shrink-0 overflow-hidden rounded-full border-2 border-[#1F4036] bg-[#F8F4E4] transition-all duration-200 ${
                  isCompact ? 'h-10 w-10' : 'h-12 w-12'
                }`}
              >
                <img
                  src={logoUrl}
                  alt={CONFIG.BRAND.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  style={{
                    transform: 'scale(2.85) translateY(24.5%)',
                    transformOrigin: 'center center',
                  }}
                />
              </span>
            ) : null}
            <span className="flex flex-col leading-tight">
              <span
                className={`font-display font-bold tracking-tight text-[#1F4036] transition-all duration-200 whitespace-nowrap ${
                  isCompact
                    ? 'text-[18px] sm:text-[20px]'
                    : 'text-[18px] sm:text-[23px]'
                }`}
              >
                {CONFIG.BRAND.shortTitle}
              </span>
              {!isCompact && (
                <span className="hidden text-[16px] sm:block sm:text-[17px] font-normal text-[#4A5A4E] whitespace-nowrap">
                  {CONFIG.BRAND.shortSubtitle}
                </span>
              )}
            </span>
          </a>

          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            {isShowcaseView && !isLegalView && (
              <nav
                aria-label="Navegación principal"
                className="hidden lg:flex items-center gap-5"
              >
                <a
                  href="#packs"
                  className="min-h-[48px] inline-flex items-center text-[17px] font-normal text-[#1A2B26] hover:text-[#1F4036] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Packs
                </a>
                <a
                  href="#vista-previa"
                  className="min-h-[48px] inline-flex items-center text-[17px] font-normal text-[#1A2B26] hover:text-[#1F4036] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Vista previa
                </a>
                <a
                  href="#como-accedes"
                  className="min-h-[48px] inline-flex items-center text-[17px] font-normal text-[#1A2B26] hover:text-[#1F4036] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Acceso
                </a>
                <a
                  href="#sobre-morena"
                  className="min-h-[48px] inline-flex items-center text-[17px] font-normal text-[#1A2B26] hover:text-[#1F4036] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Sobre Morena
                </a>
                <a
                  href="#preguntas-frecuentes"
                  className="min-h-[48px] inline-flex items-center text-[17px] font-normal text-[#1A2B26] hover:text-[#1F4036] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Preguntas
                </a>
              </nav>
            )}

            {authReady && !userEmail && onSignIn && (
              <button
                type="button"
                onClick={onSignIn}
                aria-label="Ingresar"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border-2 border-[#1F4036] bg-[#F8F4E4] px-4 py-2 text-[17px] font-bold text-[#1F4036] transition-colors hover:bg-[#1F4036] hover:text-[#F8F4E4] whitespace-nowrap shrink-0"
              >
                <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Ingresar</span>
              </button>
            )}

            {authReady && userEmail && (
              <div className="flex items-center gap-2">
                {(isShowcaseView || isLegalView) && onOpenPanel && (
                  <button
                    type="button"
                    onClick={onOpenPanel}
                    className="inline-flex min-h-[48px] items-center rounded-lg bg-[#1F4036] px-4 py-2 text-[17px] font-bold text-[#F8F4E4] transition-colors hover:bg-[#1A2B26] whitespace-nowrap shrink-0"
                  >
                    Mi panel
                  </button>
                )}
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    aria-label="Cerrar sesión"
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-lg border border-[#932741]/45 bg-[#F8F4E4] px-3.5 py-2 text-[17px] font-bold text-[#932741] transition-colors hover:bg-[#FBE9C0] whitespace-nowrap shrink-0"
                  >
                    <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">Salir</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Puntos de menú a un costado, accesibles con teclado */}
      {isShowcaseView && !isLegalView && (
        <nav
          aria-label="Navegación rápida por secciones"
          className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-2 xl:flex"
        >
          {sections.map((sec) => {
            const isActive = activeSectionId === sec.id;
            return (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                aria-label={`Ir a ${sec.label}`}
                aria-current={isActive ? 'location' : undefined}
                title={sec.label}
                className="group flex h-8 w-8 items-center justify-center rounded-full transition-transform hover:scale-110"
              >
                <span
                  className={`block rounded-full transition-all duration-200 ${
                    isActive
                      ? 'h-3.5 w-3.5 bg-[#932741] ring-2 ring-[#FBE9C0]'
                      : 'h-2.5 w-2.5 border border-[#1F4036] bg-[#F8F4E4] group-hover:bg-[#F1B85F]'
                  }`}
                />
              </a>
            );
          })}
        </nav>
      )}
    </>
  );
};

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowDown, Check, ChevronDown } from 'lucide-react';
import { CONFIG, formatArsPrice } from './config';
import {
  auth,
  db,
  emailToDocId,
  googleProvider,
  handleFirestoreError,
  isAdminEmail,
  isSocioActive,
  OperationType,
  testConnection,
} from './firebase';
import { UsuarioDoc } from './types/app';
import { Header, SectionAnchor } from './components/Header';
import { HeroCardScene } from './components/HeroCardScene';
import { AvisoFormulario } from './components/AvisoFormulario';
import { ProblemaTransformacion } from './components/ProblemaTransformacion';
import { WaitlistButton } from './components/WaitlistButton';
import { PacksSection } from './components/PacksSection';
import { PreviewToolsSection } from './components/PreviewToolsSection';
import { OpinionsSection } from './components/OpinionsSection';
import { ExperienciasDeUso } from './components/ExperienciasDeUso';
import { AccessTimelineSection } from './components/AccessTimelineSection';
import { LegalPage, LegalPageType } from './components/LegalPage';
import { Footer } from './components/Footer';
import { RepentanceModal } from './components/RepentanceModal';
import { InactiveMembershipView } from './components/InactiveMembershipView';
import { FirstLoginConsentGate } from './components/FirstLoginConsentGate';
import { SocioPanel } from './components/SocioPanel';
import { ConsultantePanel } from './components/ConsultantePanel';
import { AdminPanel } from './components/AdminPanel';

/*
 * Datos del hero. Salen de la configuración de los packs para no desactualizarse. Las herramientas interactivas para
 * probar son la Lista de compras digital y el Registro de síntomas.
 */
const HERRAMIENTAS_PARA_PROBAR = 2;
const DATOS_HERO: ReadonlyArray<string> = [
  `Desde ${formatArsPrice(Math.min(...CONFIG.PACKS.map((p) => p.price)))}`,
  `${Math.max(...CONFIG.PACKS.map((p) => p.resourcesCount))} recursos digitales`,
  `${CONFIG.PACKS.length} packs acumulativos`,
  `${HERRAMIENTAS_PARA_PROBAR} herramientas interactivas para probar`,
];

type RouteState =
  | { kind: 'legal'; page: LegalPageType }
  | { kind: 'panel' }
  | { kind: 'showcase' };

type AccessState =
  | 'loading'
  | 'signed-out'
  | 'admin'
  | 'socio'
  | 'consultante'
  | 'needs-consent'
  | 'inactive';

function getRouteFromLocation(): RouteState {
  const hash = window.location.hash;
  const pathname = window.location.pathname;

  if (hash === '#/aviso-legal' || pathname === '/aviso-legal') {
    return { kind: 'legal', page: 'aviso-legal' };
  }
  if (
    hash === '#/condiciones-de-contratacion' ||
    pathname === '/condiciones-de-contratacion'
  ) {
    return { kind: 'legal', page: 'condiciones-de-contratacion' };
  }
  if (
    hash === '#/panel' ||
    hash === '#/admin' ||
    hash === '#/panel-socio' ||
    hash === '#/panel-consultante' ||
    pathname === '/admin' ||
    pathname === '/panel'
  ) {
    return { kind: 'panel' };
  }
  return { kind: 'showcase' };
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() => getRouteFromLocation());
  const [activeSectionId, setActiveSectionId] = useState<string>('inicio');
  const [legalAnchor, setLegalAnchor] = useState<string | undefined>(undefined);
  const [heroScrollOffset, setHeroScrollOffset] = useState<number>(0);

  // Estado de autenticación y perfil de Firebase
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UsuarioDoc | null>(null);
  const [accessState, setAccessState] = useState<AccessState>('loading');
  const [authError, setAuthError] = useState('');

  // Modal del BOTÓN DE ARREPENTIMIENTO
  const [repentanceOpen, setRepentanceOpen] = useState(false);

  const sections = useMemo<SectionAnchor[]>(() => {
    const base: SectionAnchor[] = [
      { id: 'inicio', label: 'Inicio' },
      { id: 'problema-y-transformacion', label: 'Desafíos de la consulta' },
      { id: 'packs', label: 'Packs y recursos' },
      { id: 'vista-previa', label: 'Vista previa' },
      { id: 'experiencias-de-uso', label: 'Experiencias de uso' },
    ];
    if (CONFIG.TESTIMONIOS.length > 0) {
      base.push({ id: 'opiniones', label: 'Opiniones' });
    }
    base.push(
      { id: 'como-accedes', label: 'Cómo accedés' },
      { id: 'sobre-morena', label: 'Sobre Morena' },
      { id: 'preguntas-frecuentes', label: 'Preguntas frecuentes' },
      { id: 'lista-de-espera', label: 'Lista de espera' },
      { id: 'pie-legal', label: 'Pie legal' }
    );
    return base;
  }, []);

  // Validar conexión inicial a Firestore
  useEffect(() => {
    testConnection();
  }, []);

  const resolveUserAccess = useCallback(async (user: User | null) => {
    if (!user) {
      setUserProfile(null);
      setAccessState('signed-out');
      return;
    }

    if (!user.email || !user.emailVerified) {
      setUserProfile(null);
      setAccessState('inactive');
      return;
    }

    if (isAdminEmail(user.email)) {
      setUserProfile(null);
      setAccessState('admin');
      return;
    }

    const myId = emailToDocId(user.email);
    const myPath = `usuarios/${myId}`;
    setAccessState('loading');

    try {
      const snap = await getDoc(doc(db, 'usuarios', myId));
      if (!snap.exists()) {
        setUserProfile(null);
        setAccessState('inactive');
        return;
      }

      const loaded: UsuarioDoc = {
        id: snap.id,
        ...(snap.data() as Omit<UsuarioDoc, 'id'>),
      };
      setUserProfile(loaded);

      if (loaded.estado !== 'activo') {
        setAccessState('inactive');
        return;
      }

      if (loaded.rol === 'socio') {
        if (!isSocioActive(loaded)) {
          setAccessState('inactive');
          return;
        }
        setAccessState(loaded.aceptoAvisoLegal ? 'socio' : 'needs-consent');
        return;
      }

      if (loaded.rol === 'consultante') {
        if (!loaded.socioDocId) {
          setAccessState('inactive');
          return;
        }
        const socioPath = `usuarios/${loaded.socioDocId}`;
        try {
          const socioSnap = await getDoc(
            doc(db, 'usuarios', loaded.socioDocId)
          );
          if (!socioSnap.exists()) {
            setAccessState('inactive');
            return;
          }
          const socioData: UsuarioDoc = {
            id: socioSnap.id,
            ...(socioSnap.data() as Omit<UsuarioDoc, 'id'>),
          };
          if (!isSocioActive(socioData)) {
            setAccessState('inactive');
            return;
          }
          setAccessState(
            loaded.aceptoAvisoLegal ? 'consultante' : 'needs-consent'
          );
          return;
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, socioPath);
        }
      }

      setAccessState('inactive');
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, myPath);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setAuthUser(firebaseUser);
      setAuthReady(true);
      await resolveUserAccess(firebaseUser);
    });
    return () => unsubscribe();
  }, [resolveUserAccess]);

  useEffect(() => {
    const syncRoute = () => {
      setRoute(getRouteFromLocation());
    };

    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const openLegalPage = (page: LegalPageType, anchor?: string) => {
    window.location.hash = `#/${page}`;
    setLegalAnchor(anchor);
    setRoute({ kind: 'legal', page });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navigateHome = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
    window.location.hash = '';
    setRoute({ kind: 'showcase' });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openPanel = () => {
    window.location.hash = '#/panel';
    setRoute({ kind: 'panel' });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
      openPanel();
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (
        code !== 'auth/popup-closed-by-user' &&
        code !== 'auth/cancelled-popup-request'
      ) {
        setAuthError(
          'No se pudo iniciar sesión con Google. Verificá que las ventanas emergentes estén habilitadas e intentá de nuevo.'
        );
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    navigateHome();
  };

  const isShowcaseView =
    route.kind === 'showcase' || (route.kind === 'panel' && !authUser);
  const isLegalView = route.kind === 'legal';

  // Tres capas orgánicas detrás del hero con distinta velocidad al desplazar (desactivadas con prefers-reduced-motion)
  useEffect(() => {
    if (!isShowcaseView || isLegalView) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) {
      setHeroScrollOffset(0);
      return;
    }

    let rafId = 0;
    const handleScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (motionQuery.matches) {
          setHeroScrollOffset(0);
          return;
        }
        setHeroScrollOffset(Math.min(window.scrollY, 700));
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isLegalView, isShowcaseView]);

  useEffect(() => {
    if (!isShowcaseView || isLegalView) return;

    const revealElements = Array.from(
      document.querySelectorAll('.section-reveal')
    );

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches || !('IntersectionObserver' in window)) {
      revealElements.forEach((el) => el.classList.add('is-visible'));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.06, rootMargin: '0px 0px -30px 0px' }
      );

      revealElements.forEach((el) => revealObserver.observe(el));
      return () => revealObserver.disconnect();
    }
  }, [isLegalView, isShowcaseView]);

  useEffect(() => {
    if (!isShowcaseView || isLegalView || !('IntersectionObserver' in window))
      return;

    const sectionEls = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);

    const activeObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSectionId(entry.target.id);
          }
        });
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0.01 }
    );

    sectionEls.forEach((el) => activeObserver.observe(el));
    return () => activeObserver.disconnect();
  }, [isLegalView, isShowcaseView, sections]);

  const morenaPhotoUrl = CONFIG.BRAND.morenaPhotoUrl.trim();

  // Las preguntas frecuentes se muestran agrupadas por tema, en el orden de CONFIG.FAQ_ITEMS
  const faqGroups = CONFIG.FAQ_ITEMS.reduce<
    { group: string; items: (typeof CONFIG.FAQ_ITEMS)[number][] }[]
  >((acc, item) => {
    const last = acc[acc.length - 1];
    if (last && last.group === item.group) last.items.push(item);
    else acc.push({ group: item.group, items: [item] });
    return acc;
  }, []);

  const renderFaqAnswer = (answer: string) => {
    const url = 'https://autogestion.produccion.gob.ar/consumidores';
    if (answer.includes(url)) {
      const [before, after] = answer.split(url);
      return (
        <>
          {before}
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741] break-all"
          >
            {url}
          </a>
          {after}
        </>
      );
    }

    return answer;
  };

  const renderMainContent = () => {
    if (route.kind === 'legal') {
      return <LegalPage page={route.page} onBackHome={navigateHome} anchor={legalAnchor} />;
    }

    // Rutas protegidas por sesión y rol (nunca muestran otro rol ni contenido si no corresponde)
    if (route.kind === 'panel' && authReady && authUser) {
      if (accessState === 'loading') {
        return (
          <main className="mx-auto max-w-3xl px-4 py-16 text-center text-[17px] text-[#1A2B26]">
            Verificando tu membresía...
          </main>
        );
      }

      if (
        accessState === 'admin' &&
        authUser.email &&
        isAdminEmail(authUser.email) &&
        authUser.emailVerified
      ) {
        return (
          <AdminPanel
            adminEmail={authUser.email}
            adminUid={authUser.uid}
            onSignOut={handleSignOut}
            onBackToShowcase={navigateHome}
          />
        );
      }

      if (accessState === 'needs-consent' && userProfile && authUser.email) {
        return (
          <FirstLoginConsentGate
            userDocId={userProfile.id}
            userEmail={authUser.email}
            onAccepted={() => resolveUserAccess(authUser)}
            onOpenLegal={openLegalPage}
            onSignOut={handleSignOut}
          />
        );
      }

      if (accessState === 'socio' && userProfile) {
        return (
          <SocioPanel
            userProfile={userProfile}
            userUid={authUser.uid}
            onProfileUpdated={() => resolveUserAccess(authUser)}
            onSignOut={handleSignOut}
            onBackToShowcase={navigateHome}
          />
        );
      }

      if (accessState === 'consultante' && userProfile) {
        return (
          <ConsultantePanel
            userProfile={userProfile}
            userUid={authUser.uid}
            onSignOut={handleSignOut}
            onBackToShowcase={navigateHome}
          />
        );
      }

      return (
        <InactiveMembershipView
          email={authUser.email}
          onSignOut={handleSignOut}
          onBackToShowcase={navigateHome}
        />
      );
    }

    return (
      <main>
        {/* 1. HERO: pantalla completa en celular, sobre verde profundo con texto crema */}
        <section
          id="inicio"
          aria-labelledby="hero-heading"
          className="relative flex min-h-[calc(100svh-76px)] items-center overflow-hidden bg-[#1F4036] text-[#F8F4E4]"
        >
          {/* Tres capas de formas orgánicas en mostaza, naranja y oliva */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <svg
              viewBox="0 0 800 500"
              className="absolute -top-24 -right-28 h-[380px] w-[500px] text-[#5F6B31] opacity-40 sm:h-[520px] sm:w-[700px]"
              style={{
                transform: `translate3d(0, ${heroScrollOffset * 0.05}px, 0)`,
              }}
              fill="currentColor"
            >
              <path d="M446,38 C590,22 738,112 752,235 C767,361 638,468 486,472 C338,476 179,405 128,284 C77,162 279,56 446,38 Z" />
            </svg>

            <svg
              viewBox="0 0 700 460"
              className="absolute -bottom-24 -left-24 h-[320px] w-[420px] text-[#F1B85F] opacity-15 sm:h-[420px] sm:w-[560px]"
              style={{
                transform: `translate3d(0, ${heroScrollOffset * -0.09}px, 0)`,
              }}
              fill="currentColor"
            >
              <path d="M294,48 C435,28 594,104 624,221 C655,342 522,434 366,432 C214,430 68,365 56,245 C44,128 153,68 294,48 Z" />
            </svg>

            <svg
              viewBox="0 0 500 360"
              className="absolute top-1/3 right-1/4 h-[220px] w-[300px] text-[#E8742A] opacity-15 sm:h-[280px] sm:w-[380px]"
              style={{
                transform: `translate3d(0, ${heroScrollOffset * 0.14}px, 0)`,
              }}
              fill="currentColor"
            >
              <path d="M210,32 C320,18 442,84 460,178 C478,274 378,342 256,338 C134,334 36,274 28,176 C20,82 104,44 210,32 Z" />
            </svg>
          </div>

          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
            <div className="grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
              <div className="text-center lg:text-left">
                <p
                  data-testid="eslogan-hero"
                  className="hero-stagger-1 mb-2 font-display text-[18px] italic leading-snug text-[#FBE9C0] sm:text-[20px]"
                >
                  {CONFIG.BRAND.tagline}
                </p>
                <h1
                  id="hero-heading"
                  className="hero-stagger-1 font-display text-[28px] font-bold leading-[1.16] text-[#F8F4E4] sm:text-[34px] md:text-[40px]"
                  style={{ textWrap: 'balance' }}
                >
                  Menos tiempo preparando materiales. Más tiempo para tus consultantes.
                </h1>

                <p className="hero-stagger-2 mx-auto mt-3 max-w-2xl text-[17px] leading-[1.55] text-[#F8F4E4] sm:mt-5 sm:text-[19px] lg:mx-0">
                  Una membresía de recursos digitales e interactivos para
                  nutricionistas que buscan organizar sus consultas y facilitar
                  la educación alimentaria
                </p>

                <div className="hero-stagger-3 mt-5 flex flex-col items-center gap-3 sm:mt-7 lg:items-start">
                  <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 lg:justify-start">
                    <WaitlistButton />
                    <a
                      href="#packs"
                      className="inline-flex min-h-[48px] items-center rounded-lg border border-[#FBE9C0]/60 px-5 py-2.5 text-[17px] font-bold text-[#FBE9C0] transition-colors hover:bg-[#F8F4E4]/10 hover:text-white whitespace-nowrap shrink-0"
                    >
                      Ver los packs
                    </a>
                  </div>

                  <ul
                    aria-label="Datos de la membresía"
                    data-testid="datos-hero"
                    className="grid w-full max-w-md grid-cols-2 gap-x-4 gap-y-1.5 text-left text-[15px] font-bold text-[#F8F4E4] sm:text-[16px]"
                  >
                    {DATOS_HERO.map((d) => (
                      <li key={d} className="flex items-start gap-2">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-[#F1B85F]" aria-hidden="true" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>

                  <AvisoFormulario
                    onOpenLegal={openLegalPage}
                    className="max-w-md text-center text-[#E6E8C8] lg:text-left"
                  />
                </div>
              </div>

              {/* Escena interactiva Qué hay adentro con colores y formas de la marca */}
              <div className="hero-stagger-4">
                <HeroCardScene scrollOffset={heroScrollOffset} />
              </div>
            </div>

          </div>
        </section>

        {/* 1b. PROBLEMA Y TRANSFORMACIÓN */}
        <ProblemaTransformacion />

        {/* 2. PACKS (6 partes en orden) */}
        <PacksSection />

        {/* 3. VISTA PREVIA (guardado en dispositivo + segundo botón) */}
        <PreviewToolsSection userScopeId={authUser?.uid} />

        {/* 3b. EXPERIENCIAS DE USO (casos ilustrativos identificados; los reales requieren consentimiento) */}
        <ExperienciasDeUso />

        {/* 3c. OPINIONES (oculta mientras TESTIMONIOS esté vacía) */}
        <OpinionsSection />

        {/* 4. CÓMO ACCEDÉS (línea de tiempo vertical animada) */}
        <AccessTimelineSection />

        {/* 5. SOBRE MORENA */}
        <section
          id="sobre-morena"
          aria-labelledby="sobre-morena-heading"
          className="section-reveal bg-[#1F4036] text-[#F8F4E4]"
        >
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="rounded-2xl border border-[#FBE9C0]/30 bg-[#F8F4E4] p-6 text-[#1A2B26] sm:p-10">
              <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-[0.85fr_1.15fr]">
                <div>
                  {morenaPhotoUrl ? (
                    <figure>
                      <img
                        src={morenaPhotoUrl}
                        alt={CONFIG.BRAND.morenaPhotoAlt}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="aspect-[4/5] w-full rounded-xl border border-[#1F4036]/25 object-cover object-top"
                      />
                      <figcaption className="mt-2 text-center text-[15px] text-[#4A5A4E]">
                        Imagen profesional editada mediante IA
                      </figcaption>
                    </figure>
                  ) : (
                    <div className="flex aspect-[3/4] w-full items-center justify-center rounded-xl border-2 border-dashed border-[#1F4036] bg-[#FBE9C0]/45 p-6 text-center">
                      <span className="text-[17px] font-bold text-[#1A2B26]">
                        Foto profesional
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <h2
                    id="sobre-morena-heading"
                    className="font-display text-[28px] font-bold leading-snug text-[#1F4036] sm:text-[32px]"
                    style={{ textWrap: 'balance' }}
                  >
                    Conocé quién crea estos recursos para tu consultorio
                  </h2>

                  <div
                    className="my-4 h-[2px] w-14 bg-[#E8742A]"
                    aria-hidden="true"
                  />

                  <p className="text-[17px] leading-[1.6] text-[#1A2B26]">
                    Soy Morena Machado, licenciada en Nutrición (UCEL, egreso
                    2026), de Rosario, Santa Fe, Argentina. Desarrollé
                    Herramientas Nutricionales MM con el objetivo de integrar la
                    educación alimentaria y los recursos digitales en un espacio
                    práctico, visual y organizado, pensado para acompañar el
                    trabajo de los profesionales de la nutrición.
                  </p>

                  <p className="mt-4 text-[17px] font-bold leading-[1.6] text-[#1F4036]">
                    {CONFIG.RESPONSIBLE.license}.
                  </p>

                  <p className="mt-5 font-display text-[22px] font-bold text-[#932741]">
                    {CONFIG.BRAND.tagline}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-10 border-t border-[#FBE9C0]/25 pt-6 text-center">
              <a
                href="#preguntas-frecuentes"
                className="inline-flex min-h-[48px] items-center gap-2 text-[17px] font-bold text-[#FBE9C0] underline underline-offset-4 hover:text-white"
              >
                <span>Sacate las dudas en las preguntas frecuentes</span>
                <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        {/* 6. PREGUNTAS FRECUENTES */}
        <section
          id="preguntas-frecuentes"
          aria-labelledby="faq-heading"
          className="section-reveal bg-[#F8F4E4] text-[#1A2B26]"
        >
          <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="text-center">
              <h2
                id="faq-heading"
                className="font-display text-[28px] font-bold leading-snug text-[#1F4036] sm:text-[32px]"
                style={{ textWrap: 'balance' }}
              >
                Respuestas claras sobre el acceso y la membresía
              </h2>
            </div>

            <div className="mt-8 space-y-8">
              {faqGroups.map((g) => (
                <div key={g.group} data-testid="grupo-faq">
                  <h3 className="mb-3 font-display text-[22px] font-bold text-[#932741]">
                    {g.group}
                  </h3>
                  <div className="space-y-3">
                    {g.items.map((item) => (
                      <details
                        key={item.question}
                        className="faq-item group rounded-xl border border-[#1F4036]/25 bg-[#F8F4E4] transition-colors open:bg-[#E6E8C8]/55 focus-within:ring-2 focus-within:ring-[#1F4036]/40"
                      >
                        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-4 text-[17px] font-bold text-[#1F4036] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]">
                          <span>{item.question}</span>
                          <ChevronDown
                            className="h-5 w-5 shrink-0 text-[#1F4036] transition-transform duration-200 group-open:rotate-180"
                            aria-hidden="true"
                          />
                        </summary>
                        <div className="faq-respuesta border-t border-[#1F4036]/15 px-5 py-4 text-[17px] leading-[1.6] text-[#1A2B26]">
                          {renderFaqAnswer(item.answer)}
                        </div>
                      </details>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-10 border-t border-[#1F4036]/15 pt-6 text-center">
              <a
                href="#lista-de-espera"
                className="inline-flex min-h-[48px] items-center gap-2 text-[17px] font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741]"
              >
                <span>Ya podés sumarte a la lista de espera</span>
                <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        {/* 7. LLAMADO FINAL + BOTÓN DE ARREPENTIMIENTO */}
        <section
          id="lista-de-espera"
          aria-labelledby="llamado-final-heading"
          className="section-reveal bg-[#FBE9C0] text-[#1A2B26]"
        >
          <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="rounded-2xl border-2 border-[#1F4036] bg-[#F8F4E4] p-7 text-center shadow-sm sm:p-10">
              <h2
                id="llamado-final-heading"
                className="font-display text-[28px] font-bold leading-snug text-[#1F4036] sm:text-[32px]"
                style={{ textWrap: 'balance' }}
              >
                Sumate a una nueva forma de organizar tus consultas
              </h2>

              <p className="mx-auto mt-4 max-w-2xl text-[18px] leading-[1.6] text-[#1A2B26]">
                Elegí herramientas que se adapten a tu práctica profesional y
                recibí las novedades de apertura de la plataforma.
              </p>

              <div className="mt-7 flex justify-center">
                <WaitlistButton />
              </div>
              <p className="mx-auto mt-3 max-w-xl text-[16px] leading-[1.5] text-[#4A5A4E]">
                Completá el formulario para reservar tu lugar en la lista de
                espera.
              </p>

              <p
                data-testid="aclaracion-cta-final"
                className="mx-auto mt-5 max-w-2xl text-[17px] leading-[1.6] text-[#1A2B26]"
              >
                Después de completar el formulario, se verifica tu matrícula
                profesional y se coordina el acceso a tu pack.
              </p>

              <p className="mx-auto mt-4 max-w-xl text-[16px] leading-[1.5] text-[#4A5A4E]">
                <a
                  href="#/aviso-legal"
                  data-testid="enlace-privacidad-cta"
                  onClick={(e) => {
                    e.preventDefault();
                    openLegalPage('aviso-legal', 'politica-de-privacidad');
                  }}
                  className="font-bold underline underline-offset-4 hover:text-[#932741]"
                >
                  Consultá nuestro aviso de privacidad
                </a>
              </p>
            </div>

            {/* Acceso directo al derecho de arrepentimiento, sin inicio de sesión y separado del llamado a la acción */}
            <div
              data-testid="bloque-arrepentimiento"
              className="mx-auto mt-6 flex max-w-3xl flex-col items-center gap-3 rounded-xl border border-[#932741]/50 bg-[#F8F4E4] px-5 py-4 text-center sm:flex-row sm:justify-between sm:text-left"
            >
              <p className="text-[16px] leading-[1.5] text-[#1A2B26]">
                Si ya contrataste una membresía y querés ejercer tu derecho de
                arrepentimiento, podés hacerlo desde este acceso.
              </p>
              <button
                type="button"
                onClick={() => setRepentanceOpen(true)}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-lg border-2 border-[#932741] bg-[#932741] px-6 py-2.5 text-[17px] font-bold text-white transition-colors hover:border-[#B4500F] hover:bg-[#B4500F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#932741]"
              >
                Botón de arrepentimiento
              </button>
            </div>

            <div className="mt-10 border-t border-[#1F4036]/20 pt-6 text-center">
              <a
                href="#pie-legal"
                className="inline-flex min-h-[48px] items-center gap-2 text-[17px] font-bold text-[#1F4036] underline underline-offset-4 hover:text-[#932741]"
              >
                <span>
                  Consultá el aviso legal, las condiciones y el contacto
                </span>
                <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </main>
    );
  };

  return (
    <>
      {/* Mensaje exclusivo al imprimir o guardar como PDF */}
      <div className="print-only-message">
        Los recursos de esta página no se imprimen.
      </div>

      <div className="app-screen-content flex min-h-screen flex-col bg-[#F8F4E4] text-[#1A2B26]">
        <Header
          sections={sections}
          activeSectionId={activeSectionId}
          onNavigateHome={navigateHome}
          isLegalView={isLegalView}
          isShowcaseView={isShowcaseView}
          authReady={authReady}
          userEmail={authUser?.email ?? null}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onOpenPanel={openPanel}
        />

        {authError && (
          <div className="mx-auto mt-4 w-full max-w-4xl px-4">
            <p
              role="alert"
              className="rounded-xl border-2 border-[#B3261E] bg-[#FBE9C0] px-4 py-3 text-[17px] font-bold text-[#B3261E]"
            >
              {authError}
            </p>
          </div>
        )}

        <div className="flex-1">{renderMainContent()}</div>

        {/* 8. PIE LEGAL público en todas las páginas */}
        <Footer
          onOpenLegal={openLegalPage}
          onOpenRepentance={() => setRepentanceOpen(true)}
        />
      </div>

      <RepentanceModal
        isOpen={repentanceOpen}
        onClose={() => setRepentanceOpen(false)}
      />
    </>
  );
}

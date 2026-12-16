import React, {
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
} from 'react';
import { ArrowDown, Compass } from 'lucide-react';
import { WaitlistButton } from './WaitlistButton';

// Herramientas de la sección. Son módulos nativos de la plataforma y se cargan cuando la sección se muestra, para no sumar sus
// catálogos y su código al paquete principal de la página.
const ListaComprasV7 = lazy(
  () => import('../features/lista-compras-v7/ListaComprasV7')
);
const RegistroSintomasV2 = lazy(
  () => import('../features/registro-sintomas-v2/RegistroSintomasV2')
);

type ActiveTool = 'compras' | 'sintomas';
type TourState = null | 1 | 2 | 3 | 'done';

interface PreviewToolsSectionProps {
  userScopeId?: string;
  embeddedMode?: boolean;
}

interface TourBalloonProps {
  step: 1 | 2 | 3;
  title: string;
  body: string;
  onPrev: () => void;
  onNext: () => void;
  onExit: () => void;
}

const TourBalloon: React.FC<TourBalloonProps> = ({
  step,
  title,
  body,
  onPrev,
  onNext,
  onExit,
}) => {
  return (
    <div
      role="dialog"
      aria-label={`Recorrido guiado, paso ${step} de 3: ${title}`}
      className="panel-slide relative z-20 mt-3 rounded-xl border-2 border-[#932741] bg-[#FBE9C0] p-4 text-[#1A2B26] shadow-md sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[17px] font-bold text-[#932741]">
          Paso {step} de 3 · {title}
        </p>

        <div
          className="flex items-center gap-2"
          aria-label={`Progreso del recorrido: paso ${step} de 3`}
        >
          {[1, 2, 3].map((dot) => (
            <span
              key={dot}
              className={`block h-3 w-3 rounded-full ${
                dot === step
                  ? 'bg-[#932741] ring-2 ring-[#F8F4E4]'
                  : dot < step
                  ? 'bg-[#1F4036]'
                  : 'border border-[#1F4036]/50 bg-[#F8F4E4]'
              }`}
            />
          ))}
        </div>
      </div>

      <p className="mt-2 text-[17px] leading-[1.6] text-[#1A2B26]">{body}</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={step === 1}
            onClick={onPrev}
            className="min-h-[48px] rounded-lg border border-[#1F4036]/35 bg-[#F8F4E4] px-4 py-2 text-[17px] font-bold text-[#1F4036] transition-colors hover:bg-[#E6E8C8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Anterior
          </button>

          <button
            type="button"
            onClick={onNext}
            className="min-h-[48px] rounded-lg bg-[#1F4036] px-4 py-2 text-[17px] font-bold text-[#F8F4E4] transition-colors hover:bg-[#1A2B26]"
          >
            {step === 3 ? 'Finalizar' : 'Siguiente'}
          </button>
        </div>

        <button
          type="button"
          onClick={onExit}
          className="min-h-[48px] rounded-lg border border-[#1F4036]/35 bg-[#F8F4E4] px-4 py-2 text-[17px] font-bold text-[#932741] transition-colors hover:bg-[#E6E8C8]"
        >
          Salir
        </button>
      </div>
    </div>
  );
};
/*
 * Descripción compacta de cada herramienta. Las dos están incluidas desde el Pack Básico (ver CONFIG.PACKS).
 * El catálogo de la Lista de compras V7 tiene 71 preparaciones.
 */
const DESCRIPCIONES: Record<'compras' | 'sintomas', { descripcion: string; destacados: string[]; identificacion: string }> = {
  compras: {
    descripcion:
      'Transformá las preparaciones elegidas en una lista de compras personalizada y facilitá la organización alimentaria.',
    destacados: ['71 preparaciones', 'Filtros alimentarios', 'Personalización de ingredientes', 'Lista automática de compras'],
    identificacion: 'Incluida desde el Pack Básico',
  },
  sintomas: {
    descripcion:
      'Organizá los registros alimentarios, los síntomas y las deposiciones para facilitar su revisión durante la consulta.',
    destacados: ['Síntomas personalizados', 'Escala de Bristol interactiva', 'Gráficos de evolución', 'Resumen imprimible'],
    identificacion: 'Incluido desde el Pack Básico',
  },
};

export const PreviewToolsSection: React.FC<PreviewToolsSectionProps> = ({
  userScopeId,
  embeddedMode = false,
}) => {
  const [activeTool, setActiveTool] = useState<ActiveTool>('compras');
  const [tourState, setTourState] = useState<TourState>(null);

  const tabsRef = useRef<HTMLDivElement | null>(null);
  const shoppingStep1Ref = useRef<HTMLDivElement | null>(null);
  const symptomsStep2Ref = useRef<HTMLDivElement | null>(null);
  const savedStatusRef = useRef<HTMLDivElement | null>(null);
  const waitlistRef = useRef<HTMLDivElement | null>(null);

  // Cerrar recorrido guiado con Escape
  useEffect(() => {
    if (tourState !== 1 && tourState !== 2 && tourState !== 3) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTourState(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tourState]);

  // Desplazamiento del recorrido guiado respetando prefers-reduced-motion
  useEffect(() => {
    if (!tourState) return;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const scrollBehavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';

    if (tourState === 1 && tabsRef.current) {
      tabsRef.current.scrollIntoView({
        behavior: scrollBehavior,
        block: 'center',
      });
    } else if (tourState === 2) {
      window.requestAnimationFrame(() => {
        const destino =
          activeTool === 'compras'
            ? shoppingStep1Ref.current
            : symptomsStep2Ref.current;
        destino?.scrollIntoView({
          behavior: scrollBehavior,
          block: 'center',
        });
      });
    } else if (tourState === 3 && savedStatusRef.current) {
      savedStatusRef.current.scrollIntoView({
        behavior: scrollBehavior,
        block: 'center',
      });
    } else if (tourState === 'done' && waitlistRef.current) {
      waitlistRef.current.scrollIntoView({
        behavior: scrollBehavior,
        block: 'center',
      });
    }
  }, [tourState, activeTool]);

  // Desde el módulo de la lista de compras, vuelve a las pestañas de herramientas.
  const handleVolverHerramientas = () => {
    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    tabsRef.current?.scrollIntoView?.({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });
    document.getElementById('tab-compras')?.focus({ preventScroll: true });
  };

  return (
    <section
      id="vista-previa"
      aria-labelledby="vista-previa-heading"
      className="section-reveal bg-[#1F4036] text-[#F8F4E4]"
    >
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2
            id="vista-previa-heading"
            className="font-display text-[28px] font-bold leading-snug text-[#F8F4E4] sm:text-[32px]"
            style={{ textWrap: 'balance' }}
          >
            Probá dos herramientas antes de sumarte
          </h2>
          <p className="mt-3 text-[17px] leading-[1.6] text-[#FBE9C0]">
            Explorá cómo funcionan nuestras herramientas digitales y descubrí
            cómo podrían integrarse a tu práctica profesional.
          </p>
          <p className="mt-2 text-[15px] leading-[1.55] text-[#E6E8C8]">
            Estas vistas previas funcionan dentro de la página y guardan lo que
            hacés en tu propio dispositivo.
          </p>

          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => setTourState(1)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#FBE9C0] bg-[#1F4036] px-5 py-2.5 text-[17px] font-bold text-[#FBE9C0] transition-colors hover:bg-[#FBE9C0] hover:text-[#1A2B26]"
            >
              <Compass className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Empezar recorrido</span>
            </button>
          </div>
        </div>

        {/* Pestañas */}
        <div ref={tabsRef} className="mt-8 flex flex-col items-center">
          <div
            role="tablist"
            aria-label="Herramientas de vista previa"
            className={`relative grid w-full max-w-xl grid-cols-2 rounded-xl border bg-[#F8F4E4] p-1.5 ${
              tourState === 1
                ? 'border-[3px] border-[#F1B85F] ring-4 ring-[#F1B85F]/40'
                : 'border-[#FBE9C0]/40'
            }`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-lg bg-[#932741] shadow-sm transition-transform duration-300 ease-out"
              style={{
                transform:
                  activeTool === 'compras'
                    ? 'translateX(0%)'
                    : 'translateX(100%)',
              }}
            />

            <button
              type="button"
              role="tab"
              id="tab-compras"
              aria-selected={activeTool === 'compras'}
              aria-controls="panel-compras"
              onClick={() => setActiveTool('compras')}
              className={`relative z-10 min-h-[48px] rounded-lg px-3 py-2.5 text-[17px] font-bold transition-colors duration-200 ${
                activeTool === 'compras' ? 'text-white' : 'text-[#1A2B26]'
              }`}
            >
              Lista de compras
            </button>

            <button
              type="button"
              role="tab"
              id="tab-sintomas"
              aria-selected={activeTool === 'sintomas'}
              aria-controls="panel-sintomas"
              onClick={() => setActiveTool('sintomas')}
              className={`relative z-10 min-h-[48px] rounded-lg px-3 py-2.5 text-[17px] font-bold transition-colors duration-200 ${
                activeTool === 'sintomas' ? 'text-white' : 'text-[#1A2B26]'
              }`}
            >
              Registro de síntomas
            </button>
          </div>

          {tourState === 1 && (
            <div className="w-full max-w-xl">
              <TourBalloon
                step={1}
                title="Elegí una herramienta"
                body="Usá estas pestañas para pasar entre la Lista de compras digital y el Registro de síntomas."
                onPrev={() => setTourState(1)}
                onNext={() => setTourState(2)}
                onExit={() => setTourState(null)}
              />
            </div>
          )}
        </div>

        {/* Panel activo */}
        <div
          className="mx-auto mt-6 max-w-3xl rounded-xl border border-[#FBE9C0]/30 bg-[#1F4036] p-4 text-left"
          data-testid="descripcion-herramienta"
        >
          <p className="text-[17px] leading-[1.55] text-[#F8F4E4]">
            {DESCRIPCIONES[activeTool].descripcion}
          </p>
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Qué incluye la herramienta">
            {DESCRIPCIONES[activeTool].destacados.map((d) => (
              <li
                key={d}
                className="rounded-full border border-[#FBE9C0]/50 px-3 py-1 text-[15px] font-bold text-[#FBE9C0]"
              >
                {d}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[15px] font-bold text-[#F1B85F]">
            {DESCRIPCIONES[activeTool].identificacion}
          </p>
        </div>

        <div className="mt-6">
          {activeTool === 'compras' ? (
            <div
              key="panel-compras"
              id="panel-compras"
              role="tabpanel"
              aria-labelledby="tab-compras"
              className="panel-slide rounded-2xl border border-[#FBE9C0]/40 bg-[#F8F4E4] p-5 text-[#1A2B26] shadow-md sm:p-8"
            >
              <div className="border-b border-[#1F4036]/15 pb-4">
                <h3 className="font-display text-[24px] font-bold text-[#1F4036]">
                  Lista de compras digital
                </h3>
                <div
                  ref={savedStatusRef}
                  className={`mt-1.5 rounded-md text-[17px] font-bold text-[#5F6B31] ${
                    tourState === 3
                      ? 'border-2 border-[#932741] bg-[#FBE9C0] px-2.5 py-1'
                      : ''
                  }`}
                >
                  Se guarda solo en este dispositivo
                </div>
              </div>

              {tourState === 3 && (
                <TourBalloon
                  step={3}
                  title="Mirá cómo se guarda"
                  body="Recargá la página y vas a ver que tus elecciones y anotaciones siguen ahí."
                  onPrev={() => setTourState(2)}
                  onNext={() => setTourState('done')}
                  onExit={() => setTourState(null)}
                />
              )}

              <div
                ref={shoppingStep1Ref}
                className={`mt-6 rounded-xl ${
                  tourState === 2
                    ? 'ring-4 ring-[#932741]/60 bg-[#FBE9C0]/30 p-3'
                    : ''
                }`}
              >
                <Suspense
                  fallback={
                    <p
                      role="status"
                      className="py-10 text-center text-[17px] font-bold text-[#4A5A4E]"
                    >
                      Cargando la lista de compras…
                    </p>
                  }
                >
                  <ListaComprasV7
                    key={userScopeId || 'anon'}
                    modo="integrado"
                    ambito={userScopeId || 'anon'}
                    onVolverHerramientas={handleVolverHerramientas}
                  />
                </Suspense>

                {tourState === 2 && (
                  <TourBalloon
                    step={2}
                    title="Elegí cómo empezar"
                    body="Armá tu lista planificando tus comidas o cocinando con lo que tenés en casa. Elegí una opción, o avanzá con Siguiente."
                    onPrev={() => setTourState(1)}
                    onNext={() => setTourState(3)}
                    onExit={() => setTourState(null)}
                  />
                )}
              </div>
            </div>
          ) : (
            <div
              key="panel-sintomas"
              id="panel-sintomas"
              role="tabpanel"
              aria-labelledby="tab-sintomas"
              className="panel-slide rounded-2xl border border-[#FBE9C0]/40 bg-[#F8F4E4] p-3 text-[#1A2B26] shadow-md sm:p-5"
            >
              {tourState === 3 && (
                <div ref={savedStatusRef}>
                <TourBalloon
                  step={3}
                  title="Mirá cómo se guarda"
                  body="Recargá la página y vas a ver que tus registros siguen ahí, en este navegador. Podés editarlos o eliminarlos cuando quieras."
                  onPrev={() => setTourState(2)}
                  onNext={() => setTourState('done')}
                  onExit={() => setTourState(null)}
                />
                </div>
              )}

              <div
                ref={symptomsStep2Ref}
                className={`rounded-xl ${
                  tourState === 2
                    ? 'bg-[#FBE9C0]/30 p-2 ring-4 ring-[#932741]/60'
                    : ''
                }`}
              >
                <Suspense
                  fallback={
                    <p
                      role="status"
                      className="py-10 text-center text-[17px] font-bold text-[#4A5A4E]"
                    >
                      Cargando el registro de síntomas…
                    </p>
                  }
                >
                  <RegistroSintomasV2
                    key={userScopeId || 'anon'}
                    ambito={userScopeId || 'anon'}
                  />
                </Suspense>

                {tourState === 2 && (
                  <TourBalloon
                    step={2}
                    title="Elegí qué registrar"
                    body="Podés registrar una comida, un síntoma o una deposición. Después mirá tu evolución y llevá el resumen a la consulta. Elegí una opción, o avanzá con Siguiente."
                    onPrev={() => setTourState(1)}
                    onNext={() => setTourState(3)}
                    onExit={() => setTourState(null)}
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Segundo botón de acción e invitación (solo vitrina pública) */}
        {!embeddedMode && (
          <>
            <div
              ref={waitlistRef}
              className="mt-10 flex flex-col items-center gap-4 text-center"
            >
              {tourState === 'done' && (
                <p
                  role="status"
                  className="panel-slide max-w-xl rounded-xl border border-[#FBE9C0] bg-[#FBE9C0] px-5 py-3 text-[17px] font-bold text-[#1A2B26]"
                >
                  Recorrido terminado. Sumate a la lista de espera para acceder
                  a los recursos completos dentro de la plataforma.
                </p>
              )}
              <WaitlistButton />
            </div>

            <div className="mt-10 border-t border-[#FBE9C0]/25 pt-6 text-center">
              <a
                href="#como-accedes"
                className="inline-flex min-h-[48px] items-center gap-2 text-[17px] font-bold text-[#FBE9C0] underline underline-offset-4 hover:text-white"
              >
                <span>Mirá los cuatro pasos para acceder a tu pack</span>
                <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

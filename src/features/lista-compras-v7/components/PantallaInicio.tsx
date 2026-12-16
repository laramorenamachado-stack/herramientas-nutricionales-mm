import { ArrowRight, CalendarDays, ChefHat, ShoppingBag } from 'lucide-react';

interface PantallaInicioProps {
  onIrPlanificar: () => void;
  onIrCocinar: () => void;
  onIrLista: () => void;
  totalLista: number;
  pendientesLista: number;
}

export function PantallaInicio({
  onIrPlanificar,
  onIrCocinar,
  onIrLista,
  totalLista,
  pendientesLista,
}: PantallaInicioProps) {
  return (
    <section className="mm-enter space-y-6" aria-labelledby="inicio-titulo">
      <div className="space-y-2">
        <h2
          id="inicio-titulo"
          className="font-display text-2xl font-semibold leading-tight text-[#1F4036] sm:text-3xl"
        >
          ¿Qué querés hacer hoy?
        </h2>
        <p className="text-sm leading-relaxed text-[#4A5A4E] sm:text-base">
          Elegí una opción para organizar tus compras o aprovechar lo que ya
          tenés en casa.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
        <button
          type="button"
          onClick={onIrPlanificar}
          className="group flex min-h-[168px] w-full flex-col justify-between rounded-2xl border border-[#1F4036]/15 bg-white p-5 text-left shadow-xs transition-colors hover:border-[#1F4036]/40 hover:bg-[#FBE9C0]/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] sm:p-6"
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#E6E8C8] text-[#1F4036]">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </span>
              <span
                className="h-1.5 w-10 rounded-full bg-[#E8742A]"
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold text-[#1F4036]">
              Planificar mis comidas
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4A5A4E]">
              Elegí tu enfoque, organizá tus comidas y generá tu lista de
              compras.
            </p>
          </div>
          <div className="mt-5 inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-[#B4500F]">
            <span>Empezar a planificar</span>
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
        </button>

        <button
          type="button"
          onClick={onIrCocinar}
          className="group flex min-h-[168px] w-full flex-col justify-between rounded-2xl border border-[#1F4036]/15 bg-white p-5 text-left shadow-xs transition-colors hover:border-[#1F4036]/40 hover:bg-[#E6E8C8]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] sm:p-6"
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FBE9C0] text-[#1F4036]">
                <ChefHat className="h-5 w-5" aria-hidden="true" />
              </span>
              <span
                className="h-1.5 w-10 rounded-full bg-[#F1B85F]"
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold text-[#1F4036]">
              Cocinar con lo que tengo
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4A5A4E]">
              Indicá qué alimentos tenés y descubrí preparaciones que podés
              realizar.
            </p>
          </div>
          <div className="mt-5 inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-[#B4500F]">
            <span>Ver qué puedo cocinar</span>
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
        </button>
      </div>

      <div className="pt-1">
        <button
          type="button"
          onClick={onIrLista}
          className="inline-flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border border-[#1F4036]/20 bg-[#E6E8C8]/65 px-4 py-3 text-left text-sm font-bold text-[#1F4036] transition-colors hover:bg-[#E6E8C8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] sm:w-auto sm:min-w-[280px]"
        >
          <span className="inline-flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Mi lista</span>
          </span>
          {totalLista > 0 ? (
            <span className="tabular-nums text-xs font-bold text-[#932741]">
              {pendientesLista > 0
                ? `${pendientesLista} ${
                    pendientesLista === 1 ? 'pendiente' : 'pendientes'
                  }`
                : 'Todo comprado'}
            </span>
          ) : (
            <span className="text-xs font-normal text-[#4A5A4E]">Vacía</span>
          )}
        </button>
      </div>
    </section>
  );
}

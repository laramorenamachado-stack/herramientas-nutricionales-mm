import { useState } from 'react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { obtenerEtiquetasMarcas } from '../data/datosNutricion';
import { nombreEfectivoPreparacion, varianteSinTACCVigente } from '../lib/presentacion';
import type { ContextoPersonalizacion } from '../lib/personalizacion';
import { textoIngredientesFaltantes, type PreparacionElegida } from '../lib/preparacionesElegidas';
import { EtiquetaAlimentaria } from './EtiquetaAlimentaria';
import { FotoPreparacion } from './FotoPreparacion';

interface PreparacionesElegidasProps {
  preparaciones: PreparacionElegida[];
  personalizacion?: ContextoPersonalizacion;
  onAbrirDetalle: (codigo: string) => void;
}

// En pantallas chicas se muestran las primeras y el resto se despliega.
const VISIBLES_INICIALES = 3;

function textoDisponibles(disponibles: number, total: number): string {
  return `Tenés ${disponibles} de ${total} ${total === 1 ? 'ingrediente' : 'ingredientes'}`;
}

export function PreparacionesElegidas({ preparaciones, personalizacion, onAbrirDetalle }: PreparacionesElegidasProps) {
  const [verTodas, setVerTodas] = useState(false);
  const [desplegadas, setDesplegadas] = useState<Record<string, boolean>>({});

  if (preparaciones.length === 0) return null;
  const visibles = verTodas ? preparaciones : preparaciones.slice(0, VISIBLES_INICIALES);

  return (
    <section
      aria-labelledby="preparaciones-elegidas-titulo"
      data-testid="preparaciones-elegidas"
      className="space-y-3 rounded-2xl border border-[#1F4036]/15 bg-white p-4 sm:p-5"
    >
      <h3 id="preparaciones-elegidas-titulo" className="font-display text-lg font-semibold text-[#1F4036]">
        Tus preparaciones elegidas
      </h3>

      <ul className="space-y-3">
        {visibles.map((elegida) => {
          const { preparacion, enfoques } = elegida;
          const nombre = nombreEfectivoPreparacion(preparacion, enfoques);
          const marcas = obtenerEtiquetasMarcas(preparacion, enfoques, personalizacion);
          const porcentaje = elegida.total === 0 ? 0 : Math.round((elegida.disponibles / elegida.total) * 100);
          const abierta = desplegadas[elegida.codigo] === true;
          const idIngredientes = `ingredientes-elegida-${elegida.codigo}`;
          return (
            <li
              key={elegida.codigo}
              data-testid="preparacion-elegida"
              data-codigo={elegida.codigo}
              data-completa={elegida.completa ? 'si' : 'no'}
              className={`rounded-xl border p-3 ${
                elegida.completa ? 'border-[#1F4036]/40 bg-[#E6E8C8]/45' : 'border-[#1F4036]/15 bg-[#F8F4E4]/60'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="w-24 shrink-0 sm:w-28">
                  <FotoPreparacion
                    codigo={preparacion.codigo}
                    nombre={nombre}
                    altFoto={preparacion.nombre}
                    variante={varianteSinTACCVigente(preparacion, enfoques) !== null}
                    compacta
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#782438]">{preparacion.comida}</p>
                  <h4 className="font-display text-base font-semibold leading-snug text-[#1F4036]">{nombre}</h4>
                  {marcas.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {marcas.map((marca) => (
                        <EtiquetaAlimentaria key={marca} marca={marca} />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <p data-testid="elegida-disponibles" className="mt-3 text-sm font-bold tabular-nums text-[#1A2B26]">
                {textoDisponibles(elegida.disponibles, elegida.total)}
              </p>
              <div
                className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E6E8C8]"
                role="progressbar"
                aria-valuenow={elegida.disponibles}
                aria-valuemin={0}
                aria-valuemax={elegida.total}
                aria-label={`Ingredientes disponibles de ${nombre}: ${elegida.disponibles} de ${elegida.total}`}
              >
                <div
                  className="h-full rounded-full bg-[#1F4036] transition-[width] duration-200"
                  style={{ width: `${porcentaje}%` }}
                />
              </div>

              {elegida.completa ? (
                <p data-testid="elegida-estado" className="mt-2 text-sm font-bold text-[#1F4036]">
                  ¡Ya podés preparar esta receta!
                </p>
              ) : (
                <p data-testid="elegida-estado" className="mt-2 text-sm font-bold text-[#782438]">
                  {elegida.faltantes.length === 1
                    ? 'Te falta 1 ingrediente'
                    : `Te faltan ${elegida.faltantes.length} ingredientes`}
                  : {textoIngredientesFaltantes(elegida.faltantes)}.
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setDesplegadas((prev) => ({ ...prev, [elegida.codigo]: !abierta }))}
                  aria-expanded={abierta}
                  aria-controls={idIngredientes}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#1F4036]/30 bg-white px-3 py-2 text-sm font-bold text-[#1F4036] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                >
                  <span>{abierta ? 'Ocultar ingredientes' : 'Ver ingredientes'}</span>
                  {abierta ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  onClick={() => onAbrirDetalle(elegida.codigo)}
                  aria-label={`Ver detalle y procedimiento de ${nombre}`}
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-[#1F4036] px-3 py-2 text-sm font-bold text-white hover:bg-[#2B5446] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                >
                  Ver detalle y procedimiento
                </button>
              </div>

              {abierta && (
                <ul id={idIngredientes} className="mt-3 divide-y divide-[#1F4036]/10 rounded-xl border border-[#1F4036]/15 bg-white">
                  {elegida.ingredientes.map((ing) => (
                    <li
                      key={ing.nombre}
                      data-disponible={ing.disponible ? 'si' : 'no'}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                    >
                      <span className={ing.disponible ? 'text-[#4A5A4E] line-through' : 'font-bold text-[#1A2B26]'}>{ing.nombre}</span>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 text-xs font-bold ${
                          ing.disponible ? 'text-[#1F4036]' : 'text-[#782438]'
                        }`}
                      >
                        {ing.disponible && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        {ing.disponible ? 'Ya lo tengo' : 'Comprar'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      {preparaciones.length > VISIBLES_INICIALES && (
        <button
          type="button"
          onClick={() => setVerTodas((v) => !v)}
          aria-expanded={verTodas}
          className="inline-flex min-h-[44px] items-center text-sm font-bold text-[#1F4036] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
        >
          {verTodas ? 'Ver menos' : `Ver las ${preparaciones.length} preparaciones`}
        </button>
      )}
    </section>
  );
}

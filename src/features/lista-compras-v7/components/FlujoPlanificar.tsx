import { useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ArrowLeft, Check, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useIntegracionV7 } from '../contextoIntegracion';
import { ETIQUETAS_NUEVAS_EFECTIVAS } from '../config/banderasEfectivas';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import {
  COMIDAS_ORDEN,
  cumpleEnfoques,
  enfoquesIncumplidos,
  estadoCumplimiento,
  obtenerEtiquetasMarcas,
  resolverAlimentosPreparacion,
} from '../data/datosNutricion';
import { evaluarPreparacion } from '../lib/etiquetas';
import {
  mostrarMarcaSustituto,
  nombreEfectivoPreparacion,
  varianteSinTACCVigente,
} from '../lib/presentacion';
import type { Comida, Enfoque, Preparacion } from '../types';
import { AccesoInfoSinTACC, tieneEtiquetaSinTACC } from './AccesoInfoSinTACC';
import { EtiquetaAlimentaria } from './EtiquetaAlimentaria';
import { FotoPreparacion } from './FotoPreparacion';
import { PanelDetallePreparacion } from './PanelDetallePreparacion';
import type { PersonalizadorControl } from './PersonalizarIngredientes';
import { SelectorEnfoques } from './SelectorEnfoques';

interface FlujoPlanificarProps {
  etapa: number;
  onCambiarEtapa: (etapa: number) => void;
  enfoques: Enfoque[];
  onCambiarEnfoques: (enfoques: Enfoque[]) => void;
  comidasElegidas: Comida[];
  onCambiarComidas: (comidas: Comida[]) => void;
  preparacionesElegidas: string[];
  onCambiarPreparaciones: (codigos: string[]) => void;
  onGenerarLista: () => void;
  onVolverInicio: () => void;
  // V6.1. Sustituciones y Mis productos. Si falta, el flujo no ofrece personalizar.
  personalizador?: PersonalizadorControl;
}

// V6.1.1. Aviso de una preparación elegida que dejó de cumplir un enfoque por los cambios de la persona.
function AvisoIncumplimiento({ enfoques }: { enfoques: Enfoque[] }) {
  return (
    <p
      role="status"
      data-testid="aviso-incumple-enfoque"
      className="mt-2 rounded-lg border border-dotted border-[#932741] bg-[#FBE9C0]/60 px-2.5 py-1.5 text-xs font-bold leading-snug text-[#782438]"
    >
      Con tus cambios ya no cumple {enfoques.length === 1 ? 'el enfoque' : 'los enfoques'}{' '}
      {enfoques.join(' y ')}. La dejamos elegida. Podés volver a la preparación original o quitarla.
    </p>
  );
}

export function FlujoPlanificar({
  etapa,
  onCambiarEtapa,
  enfoques,
  onCambiarEnfoques,
  comidasElegidas,
  onCambiarComidas,
  preparacionesElegidas,
  onCambiarPreparaciones,
  onGenerarLista,
  onVolverInicio,
  personalizador,
}: FlujoPlanificarProps) {
  const { desplazarAlInicio } = useIntegracionV7();
  const contextoPersonalizacion = personalizador?.contexto;
  const [comidaActivaTab, setComidaActivaTab] = useState<Comida | null>(null);
  const [errorComidas, setErrorComidas] = useState(false);
  const [detallePrep, setDetallePrep] = useState<Preparacion | null>(null);
  const tabRefs = useRef<Partial<Record<Comida, HTMLButtonElement | null>>>(
    {}
  );

  const comidasOrdenadas = useMemo(
    () => COMIDAS_ORDEN.filter((c) => comidasElegidas.includes(c)),
    [comidasElegidas]
  );

  const tabActual: Comida | null = useMemo(() => {
    if (comidasOrdenadas.length === 0) return null;
    if (comidaActivaTab && comidasOrdenadas.includes(comidaActivaTab)) {
      return comidaActivaTab;
    }
    return comidasOrdenadas[0];
  }, [comidaActivaTab, comidasOrdenadas]);

  const catalogoActivo = useMemo(() => obtenerCatalogoActivo(), []);

  const etiquetasV6Activas = ETIQUETAS_NUEVAS_EFECTIVAS;
  const sinTaccActivo = enfoques.includes('Sin TACC');

  const preparacionesVisiblesPorComida = useMemo(() => {
    const mapa = new Map<Comida, Preparacion[]>();
    for (const comida of COMIDAS_ORDEN) {
      // V6.1.1. Los filtros usan la composición efectiva con los cambios de la persona.
      // Una preparación ya elegida que dejó de cumplir por esos cambios sigue visible, con aviso.
      const filtradas = catalogoActivo.filter(
        (p) =>
          p.comida === comida &&
          (cumpleEnfoques(p, enfoques, contextoPersonalizacion) ||
            (preparacionesElegidas.includes(p.codigo) && cumpleEnfoques(p, enfoques)))
      );
      if (etiquetasV6Activas && sinTaccActivo) {
        const ordenAptitud = { apto: 0, condicional: 1, no_apto: 2 } as const;
        filtradas.sort(
          (a, b) =>
            ordenAptitud[evaluarPreparacion(a, enfoques, contextoPersonalizacion).aptitudSinTACC] -
            ordenAptitud[evaluarPreparacion(b, enfoques, contextoPersonalizacion).aptitudSinTACC]
        );
      }
      mapa.set(comida, filtradas);
    }
    return mapa;
  }, [
    catalogoActivo,
    enfoques,
    etiquetasV6Activas,
    sinTaccActivo,
    contextoPersonalizacion,
    preparacionesElegidas,
  ]);

  const preparacionesValidasSeleccionadas = useMemo(() => {
    return preparacionesElegidas.filter((codigo) => {
      const prep = catalogoActivo.find((p) => p.codigo === codigo);
      if (!prep) return false;
      // V6.1.1. Se conserva la selección si la preparación cumple con o sin los cambios de la persona.
      return (
        comidasElegidas.includes(prep.comida) &&
        estadoCumplimiento(prep, enfoques, contextoPersonalizacion) !== 'incumple'
      );
    });
  }, [catalogoActivo, preparacionesElegidas, comidasElegidas, enfoques, contextoPersonalizacion]);

  // V6.1.1. Preparaciones elegidas que ya no cumplen algún enfoque por los cambios de la persona.
  const avisosIncumplimiento = useMemo(() => {
    const mapa = new Map<string, Enfoque[]>();
    for (const codigo of preparacionesValidasSeleccionadas) {
      const prep = catalogoActivo.find((p) => p.codigo === codigo);
      if (!prep) continue;
      const incumplidos = enfoquesIncumplidos(prep, enfoques, contextoPersonalizacion);
      if (incumplidos.length > 0) mapa.set(codigo, incumplidos);
    }
    return mapa;
  }, [catalogoActivo, preparacionesValidasSeleccionadas, enfoques, contextoPersonalizacion]);

  const toggleComida = (comida: Comida) => {
    setErrorComidas(false);
    if (comidasElegidas.includes(comida)) {
      onCambiarComidas(comidasElegidas.filter((c) => c !== comida));
    } else {
      onCambiarComidas([...comidasElegidas, comida]);
    }
  };

  const togglePreparacion = (codigo: string) => {
    if (preparacionesElegidas.includes(codigo)) {
      onCambiarPreparaciones(
        preparacionesElegidas.filter((c) => c !== codigo)
      );
    } else {
      onCambiarPreparaciones([...preparacionesElegidas, codigo]);
    }
  };

  const handleSiguiente = () => {
    if (etapa === 2 && comidasElegidas.length === 0) {
      setErrorComidas(true);
      return;
    }
    if (etapa < 5) {
      onCambiarEtapa(etapa + 1);
      desplazarAlInicio();
    }
  };

  const handleAnterior = () => {
    if (etapa > 1) {
      onCambiarEtapa(etapa - 1);
      desplazarAlInicio();
    } else {
      onVolverInicio();
    }
  };

  const handleTabKeyDown = (
    e: ReactKeyboardEvent<HTMLButtonElement>,
    indiceActual: number
  ) => {
    if (comidasOrdenadas.length === 0) return;

    let nuevoIndice: number | null = null;
    if (e.key === 'ArrowRight') {
      nuevoIndice = (indiceActual + 1) % comidasOrdenadas.length;
    } else if (e.key === 'ArrowLeft') {
      nuevoIndice =
        (indiceActual - 1 + comidasOrdenadas.length) % comidasOrdenadas.length;
    } else if (e.key === 'Home') {
      nuevoIndice = 0;
    } else if (e.key === 'End') {
      nuevoIndice = comidasOrdenadas.length - 1;
    }

    if (nuevoIndice !== null) {
      e.preventDefault();
      const nuevaComida = comidasOrdenadas[nuevoIndice];
      setComidaActivaTab(nuevaComida);
      tabRefs.current[nuevaComida]?.focus();
    }
  };

  const titulosEtapas = [
    'Elegí tu enfoque alimentario',
    'Seleccioná las comidas que querés organizar',
    'Elegí las preparaciones',
    'Mirá tu preparación',
    'Generá tu lista de compras',
  ];

  return (
    <section className="mm-enter space-y-6" aria-labelledby="planificar-titulo">
      {/* Encabezado y barra de avance de cinco puntos */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onVolverInicio}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-sm font-bold text-[#1F4036] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Inicio</span>
          </button>
          <span className="tabular-nums text-xs font-bold text-[#4A5A4E]">
            Etapa {etapa} de 5
          </span>
        </div>

        <div
          className="flex items-center gap-2"
          role="progressbar"
          aria-valuenow={etapa}
          aria-valuemin={1}
          aria-valuemax={5}
          aria-label={`Progreso de planificación: etapa ${etapa} de 5`}
        >
          {[1, 2, 3, 4, 5].map((num) => {
            const actual = num === etapa;
            const pasada = num < etapa;
            const puedeIr =
              num <= etapa || (num > 2 ? comidasElegidas.length > 0 : true);
            return (
              <button
                key={num}
                type="button"
                disabled={!puedeIr}
                onClick={() => {
                  if (num === 3 && comidasElegidas.length === 0) {
                    setErrorComidas(true);
                    onCambiarEtapa(2);
                    return;
                  }
                  onCambiarEtapa(num);
                }}
                aria-label={`Ir a etapa ${num}: ${titulosEtapas[num - 1]}`}
                className="flex min-h-[44px] flex-1 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] disabled:cursor-not-allowed"
              >
                <span
                  className={`block h-2.5 w-full rounded-full transition-colors ${
                    actual
                      ? 'bg-[#B4500F]'
                      : pasada
                        ? 'bg-[#1F4036]'
                        : 'bg-[#1F4036]/20'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <h2
          id="planificar-titulo"
          className="font-display text-2xl font-semibold leading-tight text-[#1F4036]"
        >
          {titulosEtapas[etapa - 1]}
        </h2>
      </div>

      {/* ETAPA 1: Enfoque */}
      {etapa === 1 && (
        <div className="rounded-2xl border border-[#1F4036]/15 bg-white p-5 sm:p-6">
          <SelectorEnfoques
            enfoques={enfoques}
            onChange={onCambiarEnfoques}
          />
        </div>
      )}

      {/* ETAPA 2: Comidas */}
      {etapa === 2 && (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-[#4A5A4E]">
            Tocá las comidas que querés incluir en tu planificación. Podés
            marcar una, varias o todas.
          </p>

          <div
            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            role="group"
            aria-label="Comidas para organizar"
          >
            {COMIDAS_ORDEN.map((comida) => {
              const tildada = comidasElegidas.includes(comida);
              const disponibles =
                preparacionesVisiblesPorComida.get(comida)?.length ?? 0;
              return (
                <button
                  key={comida}
                  type="button"
                  onClick={() => toggleComida(comida)}
                  aria-pressed={tildada}
                  className={`flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
                    tildada
                      ? 'border-[#1F4036] bg-[#E6E8C8] text-[#1A2B26]'
                      : 'border-[#1F4036]/20 bg-white text-[#1A2B26] hover:bg-[#FBE9C0]/35'
                  }`}
                >
                  <div>
                    <span className="block font-display text-lg font-semibold text-[#1F4036]">
                      {comida}
                    </span>
                    <span className="mt-0.5 block text-sm text-[#4A5A4E]">
                      {disponibles}{' '}
                      {disponibles === 1
                        ? 'preparación disponible'
                        : 'preparaciones disponibles'}
                    </span>
                  </div>
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${
                      tildada
                        ? 'border-[#1F4036] bg-[#1F4036] text-white'
                        : 'border-[#1F4036]/25 bg-white text-[#4A5A4E]'
                    }`}
                  >
                    {tildada ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {errorComidas && (
            <p
              role="alert"
              className="rounded-xl border border-[#B3261E]/30 bg-[#B3261E]/10 px-4 py-3 text-sm font-bold text-[#B3261E]"
            >
              Seleccioná al menos una comida para continuar.
            </p>
          )}
        </div>
      )}

      {/* ETAPA 3: Elegir preparaciones */}
      {etapa === 3 && (
        <div className="space-y-5">
          {comidasOrdenadas.length === 0 ? (
            <div className="rounded-2xl border border-[#1F4036]/15 bg-white p-5 text-sm text-[#4A5A4E]">
              Todavía no seleccionaste ninguna comida. Volvé a la etapa
              anterior para elegir cuáles querés organizar.
            </div>
          ) : (
            <>
              <div
                className="flex flex-wrap gap-2"
                role="tablist"
                aria-label="Comidas seleccionadas"
              >
                {comidasOrdenadas.map((comida, indice) => {
                  const activa = tabActual === comida;
                  const cantSeleccionadas =
                    preparacionesValidasSeleccionadas.filter((cod) => {
                      const prep = catalogoActivo.find((p) => p.codigo === cod);
                      return prep?.comida === comida;
                    }).length;
                  return (
                    <button
                      key={comida}
                      ref={(el) => {
                        tabRefs.current[comida] = el;
                      }}
                      id={`tab-comida-${comida}`}
                      type="button"
                      role="tab"
                      aria-selected={activa}
                      aria-controls={`panel-comida-${comida}`}
                      tabIndex={activa ? 0 : -1}
                      onClick={() => setComidaActivaTab(comida)}
                      onKeyDown={(e) => handleTabKeyDown(e, indice)}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
                        activa
                          ? 'border-[#1F4036] bg-[#1F4036] text-white'
                          : 'border-[#1F4036]/20 bg-white text-[#1A2B26] hover:bg-[#E6E8C8]/60'
                      }`}
                    >
                      <span>{comida}</span>
                      {cantSeleccionadas > 0 && (
                        <span
                          className={`tabular-nums rounded-md px-1.5 py-0.5 text-xs ${
                            activa
                              ? 'bg-white/20 text-white'
                              : 'bg-[#E6E8C8] text-[#1F4036]'
                          }`}
                        >
                          {cantSeleccionadas}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {tabActual && (
                <div
                  id={`panel-comida-${tabActual}`}
                  role="tabpanel"
                  aria-labelledby={`tab-comida-${tabActual}`}
                >
                  {(preparacionesVisiblesPorComida.get(tabActual) ?? []).some((prep) =>
                    tieneEtiquetaSinTACC(obtenerEtiquetasMarcas(prep, enfoques, contextoPersonalizacion))
                  ) && <AccesoInfoSinTACC />}
                  {(() => {
                    const lista =
                      preparacionesVisiblesPorComida.get(tabActual) ?? [];
                    if (lista.length === 0) {
                      return (
                        <div className="rounded-2xl border border-[#1F4036]/15 bg-white p-6 text-center text-sm leading-relaxed text-[#4A5A4E]">
                          Con estos enfoques no hay preparaciones cargadas para
                          esta comida. Probá con otra combinación.
                        </div>
                      );
                    }

                    return (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {lista.map((prep) => {
                          const sumada =
                            preparacionesValidasSeleccionadas.includes(
                              prep.codigo
                            );
                          const alimentos = resolverAlimentosPreparacion(
                            prep,
                            enfoques,
                            contextoPersonalizacion
                          );
                          const marcas = obtenerEtiquetasMarcas(
                            prep,
                            enfoques,
                            contextoPersonalizacion
                          );

                          return (
                            <article
                              key={prep.codigo}
                              className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                                sumada
                                  ? 'border-[#1F4036] bg-[#E6E8C8]/55'
                                  : 'border-[#1F4036]/15 bg-white'
                              }`}
                            >
                              <div>
                                <FotoPreparacion
                                  codigo={prep.codigo}
                                  nombre={nombreEfectivoPreparacion(prep, enfoques)}
                                  altFoto={prep.nombre}
                                  variante={varianteSinTACCVigente(prep, enfoques) !== null}
                                  compacta
                                />

                                <h3 className="mt-3 font-display text-lg font-semibold leading-snug text-[#1F4036]">
                                  {nombreEfectivoPreparacion(prep, enfoques)}
                                </h3>

                                {marcas.length > 0 && (
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {marcas.map((marca) => (
                                      <EtiquetaAlimentaria key={marca} marca={marca} />
                                    ))}
                                  </div>
                                )}

                                {sumada && avisosIncumplimiento.has(prep.codigo) && (
                                  <AvisoIncumplimiento
                                    enfoques={avisosIncumplimiento.get(prep.codigo) ?? []}
                                  />
                                )}

                                <p className="mt-2.5 select-none text-sm leading-relaxed text-[#4A5A4E]">
                                  {alimentos.map((al, i) => (
                                    <span key={`${al.nombre}-${i}`}>
                                      {i > 0 && ', '}
                                      <span className="text-[#1A2B26]">
                                        {al.nombre}
                                      </span>
                                      {mostrarMarcaSustituto(al) && (
                                        <span className="ml-1 font-bold text-[#932741]">
                                          (sin TACC)
                                        </span>
                                      )}
                                    </span>
                                  ))}
                                </p>
                              </div>

                              <div className="mt-4 flex items-center justify-between gap-2 pt-2">
                                <button
                                  type="button"
                                  onClick={() => setDetallePrep(prep)}
                                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1F4036]/25 bg-white px-4 py-2 text-sm font-bold text-[#1F4036] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                                >
                                  Ver en detalle
                                </button>

                                <button
                                  type="button"
                                  onClick={() => togglePreparacion(prep.codigo)}
                                  aria-pressed={sumada}
                                  className={`inline-flex min-h-[44px] min-w-[112px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
                                    sumada
                                      ? 'border border-[#932741] bg-white text-[#932741] hover:bg-[#FBE9C0]/50'
                                      : 'bg-[#B4500F] text-white hover:bg-[#99420B]'
                                  }`}
                                >
                                  {sumada ? (
                                    <>
                                      <Trash2
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                      />
                                      <span>Quitar</span>
                                    </>
                                  ) : (
                                    <>
                                      <Plus
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                      />
                                      <span>Sumar</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ETAPA 4: Mirá tu preparación */}
      {etapa === 4 && (
        <div className="space-y-5">
          {preparacionesValidasSeleccionadas.length === 0 ? (
            <div className="rounded-2xl border border-[#1F4036]/15 bg-white p-6 text-center">
              <p className="text-sm leading-relaxed text-[#4A5A4E]">
                Todavía no sumaste ninguna preparación a tu planificación.
              </p>
              <button
                type="button"
                onClick={() => onCambiarEtapa(3)}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#B4500F] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#99420B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
              >
                Volver a elegir preparaciones
              </button>
            </div>
          ) : (
            comidasOrdenadas.map((comida) => {
              const elegidasComida = preparacionesValidasSeleccionadas
                .map((cod) => catalogoActivo.find((p) => p.codigo === cod))
                .filter((p): p is Preparacion =>
                  Boolean(p && p.comida === comida)
                );

              if (elegidasComida.length === 0) return null;

              return (
                <div key={comida} className="space-y-3">
                  <h3 className="font-display text-xl font-semibold text-[#932741]">
                    {comida}
                  </h3>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {elegidasComida.map((prep) => {
                      const alimentos = resolverAlimentosPreparacion(
                        prep,
                        enfoques,
                        contextoPersonalizacion
                      );
                      return (
                        <article
                          key={prep.codigo}
                          className="flex flex-col justify-between rounded-2xl border border-[#1F4036]/15 bg-white p-4"
                        >
                          <div>
                            <FotoPreparacion
                              codigo={prep.codigo}
                              nombre={nombreEfectivoPreparacion(prep, enfoques)}
                                  altFoto={prep.nombre}
                                  variante={varianteSinTACCVigente(prep, enfoques) !== null}
                              compacta
                            />
                            <h4 className="mt-3 font-display text-lg font-semibold leading-snug text-[#1F4036]">
                              {nombreEfectivoPreparacion(prep, enfoques)}
                            </h4>
                            {avisosIncumplimiento.has(prep.codigo) && (
                              <AvisoIncumplimiento
                                enfoques={avisosIncumplimiento.get(prep.codigo) ?? []}
                              />
                            )}
                            <p className="mt-2 select-none text-sm leading-relaxed text-[#4A5A4E]">
                              {alimentos.map((al, i) => (
                                <span key={`${al.nombre}-${i}`}>
                                  {i > 0 && ', '}
                                  <span className="text-[#1A2B26]">
                                    {al.nombre}
                                  </span>
                                  {mostrarMarcaSustituto(al) && (
                                    <span className="ml-1 font-bold text-[#932741]">
                                      (sin TACC)
                                    </span>
                                  )}
                                </span>
                              ))}
                            </p>
                          </div>
                          <div className="mt-4 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setDetallePrep(prep)}
                              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1F4036]/25 bg-white px-4 py-2 text-sm font-bold text-[#1F4036] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                            >
                              Ver en detalle
                            </button>

                            <button
                              type="button"
                              onClick={() => togglePreparacion(prep.codigo)}
                              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#932741] bg-white px-4 py-2 text-sm font-bold text-[#932741] hover:bg-[#FBE9C0]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                              <span>Quitar</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ETAPA 5: Generar mi lista */}
      {etapa === 5 && (
        <div className="rounded-2xl border border-[#1F4036]/15 bg-white p-5 sm:p-6">
          {preparacionesValidasSeleccionadas.length === 0 ? (
            <div className="space-y-4 text-center">
              <p className="text-sm leading-relaxed text-[#4A5A4E]">
                Para generar tu lista necesitás sumar al menos una preparación.
              </p>
              <button
                type="button"
                onClick={() => onCambiarEtapa(3)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#B4500F] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#99420B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
              >
                Elegir preparaciones
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-sm leading-relaxed text-[#4A5A4E]">
                  Tenés{' '}
                  <strong className="tabular-nums text-[#1A2B26]">
                    {preparacionesValidasSeleccionadas.length}
                  </strong>{' '}
                  {preparacionesValidasSeleccionadas.length === 1
                    ? 'preparación seleccionada'
                    : 'preparaciones seleccionadas'}
                  .
                </p>
                <p className="text-sm leading-relaxed text-[#4A5A4E]">
                  Al tocar el botón, vamos a reunir todos los alimentos en{' '}
                  <strong className="text-[#1A2B26]">Mi lista</strong> sin
                  repetir ninguno y con la etiqueta de cada comida donde los
                  usás.
                </p>
              </div>

              <button
                type="button"
                onClick={onGenerarLista}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#B4500F] px-6 py-3 text-base font-bold text-white transition-colors hover:bg-[#99420B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] sm:w-auto"
              >
                <span>Generar mi lista</span>
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Botones Anterior y Siguiente */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={handleAnterior}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#1F4036]/25 bg-white px-5 py-2.5 text-sm font-bold text-[#1A2B26] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Anterior</span>
        </button>

        {etapa < 5 && (
          <button
            type="button"
            onClick={handleSiguiente}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#B4500F] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#99420B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            <span>Siguiente</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <PanelDetallePreparacion
        preparacion={detallePrep}
        enfoques={enfoques}
        modo="planificar"
        seleccionada={
          detallePrep
            ? preparacionesValidasSeleccionadas.includes(detallePrep.codigo)
            : false
        }
        onToggleSeleccion={togglePreparacion}
        personalizador={personalizador}
        onClose={() => setDetallePrep(null)}
      />
    </section>
  );
}

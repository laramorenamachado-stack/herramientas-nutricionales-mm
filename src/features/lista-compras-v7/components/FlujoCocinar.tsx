import { useMemo } from 'react';
import { ArrowLeft, Check, ChevronRight } from 'lucide-react';
import { useIntegracionV7 } from '../contextoIntegracion';
import { ETIQUETAS_NUEVAS_EFECTIVAS } from '../config/banderasEfectivas';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import {
  CATEGORIAS_ORDEN,
  cumpleEnfoques,
  obtenerAlimentoInfo,
  obtenerAlimentosActivos,
  obtenerEtiquetasMarcas,
  resolverAlimentosPreparacion,
} from '../data/datosNutricion';
import { evaluarPreparacion } from '../lib/etiquetas';
import {
  mostrarMarcaSustituto,
  nombreEfectivoPreparacion,
  varianteSinTACCVigente,
} from '../lib/presentacion';
import type {
  AlimentoResuelto,
  CategoriaAlimentoResuelta,
  Enfoque,
  Preparacion,
} from '../types';
import { AccesoInfoSinTACC, tieneEtiquetaSinTACC } from './AccesoInfoSinTACC';
import { EtiquetaAlimentaria } from './EtiquetaAlimentaria';
import { FotoPreparacion } from './FotoPreparacion';
import { PanelDetallePreparacion } from './PanelDetallePreparacion';
import type { PersonalizadorControl } from './PersonalizarIngredientes';
import { SelectorEnfoques } from './SelectorEnfoques';

interface FlujoCocinarProps {
  paso: number;
  onCambiarPaso: (paso: number) => void;
  enfoques: Enfoque[];
  onCambiarEnfoques: (enfoques: Enfoque[]) => void;
  alimentosEnCasa: string[];
  onCambiarAlimentosEnCasa: (alimentos: string[]) => void;
  codigoDetalle: string | null;
  onSeleccionarDetalle: (codigo: string | null) => void;
  onArmarListaFaltantes: (faltantes: string[], codigoPreparacion: string) => void;
  onVolverInicio: () => void;
  // V6.1. Sustituciones y Mis productos. Si falta, el flujo no ofrece personalizar.
  personalizador?: PersonalizadorControl;
}

interface PreparacionEvaluada {
  preparacion: Preparacion;
  alimentos: AlimentoResuelto[];
  faltantes: string[];
}

export function FlujoCocinar({
  paso,
  onCambiarPaso,
  enfoques,
  onCambiarEnfoques,
  alimentosEnCasa,
  onCambiarAlimentosEnCasa,
  codigoDetalle,
  onSeleccionarDetalle,
  onArmarListaFaltantes,
  onVolverInicio,
  personalizador,
}: FlujoCocinarProps) {
  const { desplazarAlInicio } = useIntegracionV7();
  const contextoPersonalizacion = personalizador?.contexto;
  const catalogoActivo = useMemo(() => obtenerCatalogoActivo(), []);
  const alimentosActivos = useMemo(() => obtenerAlimentosActivos(), []);
  const etiquetasV6Activas = ETIQUETAS_NUEVAS_EFECTIVAS;
  const sinTaccActivo = enfoques.includes('Sin TACC');

  const preparacionesVisibles = useMemo(() => {
    // V6.1.1. Los filtros usan la composición efectiva con los cambios de la persona.
    const filtradas = catalogoActivo.filter((p) =>
      cumpleEnfoques(p, enfoques, contextoPersonalizacion)
    );
    if (etiquetasV6Activas && sinTaccActivo) {
      const ordenAptitud = { apto: 0, condicional: 1, no_apto: 2 } as const;
      filtradas.sort(
        (a, b) =>
          ordenAptitud[evaluarPreparacion(a, enfoques, contextoPersonalizacion).aptitudSinTACC] -
          ordenAptitud[evaluarPreparacion(b, enfoques, contextoPersonalizacion).aptitudSinTACC]
      );
    }
    return filtradas;
  }, [catalogoActivo, enfoques, etiquetasV6Activas, sinTaccActivo, contextoPersonalizacion]);

  // Unique adapted foods appearing in visible preparations, grouped by category
  const alimentosVisiblesPorCategoria = useMemo(() => {
    const nombresPresentes = new Set<string>();
    const sustitutoSinTaccPorNombre = new Map<string, boolean>();

    for (const prep of preparacionesVisibles) {
      const resueltos = resolverAlimentosPreparacion(prep, enfoques, contextoPersonalizacion);
      for (const item of resueltos) {
        nombresPresentes.add(item.nombre);
        if (item.esSustitutoSinTACC) {
          sustitutoSinTaccPorNombre.set(item.nombre, true);
        }
      }
    }

    const ordenCatalogo = new Map<string, number>(
      alimentosActivos.map((a, idx) => [a.nombre, idx])
    );

    const grupos = new Map<
      CategoriaAlimentoResuelta,
      Array<{ nombre: string; esSustitutoSinTACC: boolean }>
    >();

    for (const cat of CATEGORIAS_ORDEN) {
      grupos.set(cat, []);
    }

    const listaOrdenada = Array.from(nombresPresentes).sort((a, b) => {
      const idxA = ordenCatalogo.get(a) ?? 9999;
      const idxB = ordenCatalogo.get(b) ?? 9999;
      return idxA - idxB;
    });

    for (const nombre of listaOrdenada) {
      const info = obtenerAlimentoInfo(nombre);
      const listaCat = grupos.get(info.categoria);
      if (listaCat) {
        listaCat.push({
          nombre,
          esSustitutoSinTACC: sustitutoSinTaccPorNombre.get(nombre) ?? false,
        });
      }
    }

    return grupos;
  }, [preparacionesVisibles, enfoques, contextoPersonalizacion]);

  const totalAlimentosVisibles = useMemo(() => {
    let count = 0;
    for (const lista of alimentosVisiblesPorCategoria.values()) {
      count += lista.length;
    }
    return count;
  }, [alimentosVisiblesPorCategoria]);

  const cantidadTildadosVisibles = useMemo(() => {
    const setCasa = new Set(alimentosEnCasa);
    let count = 0;
    for (const lista of alimentosVisiblesPorCategoria.values()) {
      for (const item of lista) {
        if (setCasa.has(item.nombre)) count += 1;
      }
    }
    return count;
  }, [alimentosVisiblesPorCategoria, alimentosEnCasa]);

  const evaluadas = useMemo(() => {
    const setCasa = new Set(alimentosEnCasa);
    const yaPodes: PreparacionEvaluada[] = [];
    const teFaltaPoco: PreparacionEvaluada[] = [];

    for (const prep of preparacionesVisibles) {
      const alimentos = resolverAlimentosPreparacion(prep, enfoques, contextoPersonalizacion);
      const faltantesSet = new Set<string>();
      for (const al of alimentos) {
        if (!setCasa.has(al.nombre)) {
          faltantesSet.add(al.nombre);
        }
      }
      const faltantes = Array.from(faltantesSet);
      if (faltantes.length === 0) {
        yaPodes.push({ preparacion: prep, alimentos, faltantes });
      } else if (faltantes.length === 1 || faltantes.length === 2) {
        teFaltaPoco.push({ preparacion: prep, alimentos, faltantes });
      }
    }

    return { yaPodes, teFaltaPoco };
  }, [preparacionesVisibles, enfoques, alimentosEnCasa, contextoPersonalizacion]);

  const detallePrep = useMemo(() => {
    if (!codigoDetalle) return null;
    return preparacionesVisibles.find((p) => p.codigo === codigoDetalle) ?? null;
  }, [codigoDetalle, preparacionesVisibles]);

  const toggleAlimento = (nombre: string) => {
    if (alimentosEnCasa.includes(nombre)) {
      onCambiarAlimentosEnCasa(alimentosEnCasa.filter((a) => a !== nombre));
    } else {
      onCambiarAlimentosEnCasa([...alimentosEnCasa, nombre]);
    }
  };

  const abrirDetalle = (codigo: string) => {
    onSeleccionarDetalle(codigo);
    onCambiarPaso(4);
  };

  const cerrarDetalle = () => {
    onSeleccionarDetalle(null);
    if (paso === 4) {
      onCambiarPaso(3);
    }
  };

  const handleAnterior = () => {
    if (paso > 1) {
      onCambiarPaso(paso - 1);
      desplazarAlInicio();
    } else {
      onVolverInicio();
    }
  };

  const handleSiguiente = () => {
    if (paso < 3) {
      onCambiarPaso(paso + 1);
      desplazarAlInicio();
    }
  };

  const titulosPasos = [
    'Elegí tu enfoque alimentario',
    'Mis alimentos',
    'Qué cocinar',
    'Detalle de la preparación',
  ];

  return (
    <section className="mm-enter space-y-6" aria-labelledby="cocinar-titulo">
      {/* Encabezado y barra de avance de cuatro puntos */}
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
            Paso {paso} de 4
          </span>
        </div>

        <div
          className="flex items-center gap-2"
          role="progressbar"
          aria-valuenow={paso}
          aria-valuemin={1}
          aria-valuemax={4}
          aria-label={`Progreso de cocinar con lo que tengo: paso ${paso} de 4`}
        >
          {[1, 2, 3, 4].map((num) => {
            const actual = num === paso;
            const pasado = num < paso;
            const puedeIr = num <= 3 || Boolean(detallePrep);
            return (
              <button
                key={num}
                type="button"
                disabled={!puedeIr}
                onClick={() => onCambiarPaso(num)}
                aria-label={`Ir al paso ${num}: ${titulosPasos[num - 1]}`}
                className="flex min-h-[44px] flex-1 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] disabled:cursor-not-allowed"
              >
                <span
                  className={`block h-2.5 w-full rounded-full transition-colors ${
                    actual
                      ? 'bg-[#B4500F]'
                      : pasado
                        ? 'bg-[#1F4036]'
                        : 'bg-[#1F4036]/20'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <h2
          id="cocinar-titulo"
          className="font-display text-2xl font-semibold leading-tight text-[#1F4036]"
        >
          {titulosPasos[paso - 1]}
        </h2>
      </div>

      {/* PASO 1: Enfoque */}
      {paso === 1 && (
        <div className="rounded-2xl border border-[#1F4036]/15 bg-white p-5 sm:p-6">
          <SelectorEnfoques
            enfoques={enfoques}
            onChange={onCambiarEnfoques}
          />
        </div>
      )}

      {/* PASO 2: Mis alimentos */}
      {paso === 2 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#E6E8C8]/70 px-4 py-3">
            <p className="text-sm text-[#1A2B26]">
              Tildá los alimentos que tenés hoy en casa.
            </p>
            <span className="tabular-nums text-sm font-bold text-[#1F4036]">
              {cantidadTildadosVisibles} de {totalAlimentosVisibles} tildados
            </span>
          </div>

          {totalAlimentosVisibles === 0 ? (
            <div className="rounded-2xl border border-[#1F4036]/15 bg-white p-6 text-center text-sm text-[#4A5A4E]">
              Con estos enfoques no hay preparaciones cargadas. Probá con otra
              combinación.
            </div>
          ) : (
            <div className="space-y-5">
              {CATEGORIAS_ORDEN.map((categoria) => {
                const items = alimentosVisiblesPorCategoria.get(categoria) ?? [];
                if (items.length === 0) return null;

                return (
                  <div
                    key={categoria}
                    className="rounded-2xl border border-[#1F4036]/15 bg-white p-4 sm:p-5"
                  >
                    <h3 className="font-display text-lg font-semibold text-[#932741]">
                      {categoria}
                    </h3>
                    <div className="mt-3 grid select-none grid-cols-1 gap-2 sm:grid-cols-2">
                      {items.map((item) => {
                        const info = obtenerAlimentoInfo(item.nombre);
                        const tildado = alimentosEnCasa.includes(item.nombre);
                        return (
                          <button
                            key={item.nombre}
                            type="button"
                            onClick={() => toggleAlimento(item.nombre)}
                            aria-pressed={tildado}
                            className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
                              tildado
                                ? 'border-[#1F4036] bg-[#E6E8C8] text-[#1A2B26]'
                                : 'border-[#1F4036]/15 bg-[#F8F4E4]/45 text-[#1A2B26] hover:bg-[#FBE9C0]/40'
                            }`}
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-bold">
                                {item.nombre}
                              </span>
                              {mostrarMarcaSustituto(item) && (
                                <span className="rounded-md bg-[#FBE9C0] px-1.5 py-0.5 text-xs font-bold text-[#932741]">
                                  sin TACC
                                </span>
                              )}
                            </div>
                            <span
                              className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                                tildado
                                  ? 'border-[#1F4036] bg-[#1F4036] text-white'
                                  : 'border-[#1F4036]/30 bg-white text-transparent'
                              }`}
                              aria-hidden="true"
                            >
                              <Check className="h-4 w-4" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PASO 3 y 4: Qué cocinar (Paso 4 abre PanelDetallePreparacion encima) */}
      {(paso === 3 || paso === 4) && (
        <div className="space-y-6">
          {[...evaluadas.yaPodes, ...evaluadas.teFaltaPoco].some(({ preparacion }) =>
            tieneEtiquetaSinTACC(obtenerEtiquetasMarcas(preparacion, enfoques, contextoPersonalizacion))
          ) && <AccesoInfoSinTACC />}
          {/* Grupo 1: Ya podés cocinar */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-xl font-semibold text-[#1F4036]">
                Ya podés cocinar
              </h3>
              <span className="tabular-nums text-xs font-bold text-[#5F6B31]">
                {evaluadas.yaPodes.length}{' '}
                {evaluadas.yaPodes.length === 1 ? 'opción' : 'opciones'}
              </span>
            </div>

            {evaluadas.yaPodes.length === 0 ? (
              <p className="rounded-2xl border border-[#1F4036]/15 bg-white p-5 text-sm leading-relaxed text-[#4A5A4E]">
                Todavía no hay preparaciones con todos los ingredientes tildados.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {evaluadas.yaPodes.map(({ preparacion }) => {
                  const marcas = obtenerEtiquetasMarcas(preparacion, enfoques, contextoPersonalizacion);
                  return (
                    <article
                      key={preparacion.codigo}
                      className="flex flex-col justify-between rounded-2xl border border-[#1F4036]/25 bg-[#E6E8C8]/45 p-4"
                    >
                      <div className="w-full">
                        <FotoPreparacion
                          codigo={preparacion.codigo}
                          nombre={nombreEfectivoPreparacion(preparacion, enfoques)}
                          altFoto={preparacion.nombre}
                          variante={varianteSinTACCVigente(preparacion, enfoques) !== null}
                          compacta
                        />
                        <p className="mt-3 text-xs font-bold text-[#932741]">
                          {preparacion.comida} · Tenés todos los alimentos
                        </p>
                        <h4 className="mt-1 font-display text-lg font-semibold leading-snug text-[#1F4036]">
                          {nombreEfectivoPreparacion(preparacion, enfoques)}
                        </h4>
                        {marcas.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {marcas.map((marca) => (
                              <EtiquetaAlimentaria key={marca} marca={marca} />
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="mt-4">
                        <button
                          type="button"
                          onClick={() => abrirDetalle(preparacion.codigo)}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#B4500F] px-4 py-2 text-sm font-bold text-white hover:bg-[#99420B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                        >
                          <span>Ver en detalle</span>
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Grupo 2: Te falta poco */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-xl font-semibold text-[#932741]">
                Te falta poco
              </h3>
              <span className="tabular-nums text-xs font-bold text-[#4A5A4E]">
                {evaluadas.teFaltaPoco.length}{' '}
                {evaluadas.teFaltaPoco.length === 1 ? 'opción' : 'opciones'}
              </span>
            </div>

            {evaluadas.teFaltaPoco.length === 0 ? (
              <p className="rounded-2xl border border-[#1F4036]/15 bg-white p-5 text-sm leading-relaxed text-[#4A5A4E]">
                No hay preparaciones a las que les falten uno o dos alimentos.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {evaluadas.teFaltaPoco.map(({ preparacion, faltantes }) => {
                  const marcas = obtenerEtiquetasMarcas(preparacion, enfoques, contextoPersonalizacion);
                  return (
                    <article
                      key={preparacion.codigo}
                      className="flex flex-col justify-between rounded-2xl border border-[#1F4036]/15 bg-white p-4"
                    >
                      <div className="w-full">
                        <FotoPreparacion
                          codigo={preparacion.codigo}
                          nombre={nombreEfectivoPreparacion(preparacion, enfoques)}
                          altFoto={preparacion.nombre}
                          variante={varianteSinTACCVigente(preparacion, enfoques) !== null}
                          compacta
                        />
                        <p className="mt-3 text-xs font-bold text-[#932741]">
                          {preparacion.comida} ·{' '}
                          {faltantes.length === 1
                            ? 'Te falta 1 alimento'
                            : 'Te faltan 2 alimentos'}
                        </p>
                        <h4 className="mt-1 font-display text-lg font-semibold leading-snug text-[#1F4036]">
                          {nombreEfectivoPreparacion(preparacion, enfoques)}
                        </h4>
                        {marcas.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {marcas.map((marca) => (
                              <EtiquetaAlimentaria key={marca} marca={marca} />
                            ))}
                          </div>
                        )}
                        <p className="mt-2.5 select-none rounded-xl bg-[#FBE9C0]/60 px-3 py-2 text-sm leading-relaxed text-[#1A2B26]">
                          <strong className="text-[#932741]">Te falta:</strong>{' '}
                          {faltantes.join(', ')}
                        </p>
                      </div>
                      <div className="mt-4">
                        <button
                          type="button"
                          onClick={() => abrirDetalle(preparacion.codigo)}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#B4500F] px-4 py-2 text-sm font-bold text-white hover:bg-[#99420B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                        >
                          <span>Ver en detalle</span>
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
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

        {paso < 3 && (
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
        preparacion={paso === 4 ? detallePrep : null}
        enfoques={enfoques}
        modo="cocinar"
        alimentosEnCasa={alimentosEnCasa}
        onArmarListaFaltantes={onArmarListaFaltantes}
        personalizador={personalizador}
        onClose={cerrarDetalle}
      />
    </section>
  );
}

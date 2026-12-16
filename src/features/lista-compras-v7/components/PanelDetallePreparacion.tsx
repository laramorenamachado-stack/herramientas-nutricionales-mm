import { CapaModal } from '../contextoIntegracion';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Droplets,
  Flame,
  Hand,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Snowflake,
  Trash2,
} from 'lucide-react';
import { ETIQUETAS_NUEVAS_EFECTIVAS } from '../config/banderasEfectivas';
import {
  MOSTRAR_CANTIDADES_EN_DETALLE,
  MOSTRAR_MARCAS_REFERENCIA,
  MOSTRAR_NUTRICION_EN_DETALLE,
  USAR_CATALOGO_REVISION,
} from '../config/flags';
import {
  RECETAS,
  TEXTO_PORCION,
  obtenerEtiquetasMarcas,
  resolverAlimentosPreparacion,
} from '../data/datosNutricion';
import {
  ACLARACION_NUTRICION,
  avisoDatosIncompletos,
  formatearEnergia,
  formatearMacro,
} from '../lib/formatoNutricion';
import { ESTADO_GLUTEN } from '../data/v6/alimentosV6';
import { COMPOSICIONES } from '../data/v6/composicionV6';
import { MARCAS_V6 } from '../data/v6/marcasV6';
import { resolverProcedimientoV6 } from '../lib/procedimientos';
import { medidaCaseraVisible } from '../lib/medidasCaseras';
import { formatearCantidad } from '../lib/cantidades';
import { construirPautas, type IconoPauta } from '../lib/pautas';
import {
  clasificarProductosSinTACC,
  estadoVisible,
  mostrarMarcaSustituto,
  nombreEfectivoPreparacion,
  varianteSinTACCVigente,
  sustitucionesSinTACC,
} from '../lib/presentacion';
import {
  estadoGlutenIngrediente,
  evaluarPreparacion,
} from '../lib/etiquetas';
import { estadoGlutenDeProducto } from '../lib/misProductos';
import { composicionesConProductos } from '../lib/personalizacion';
import { compararCompatibilidad } from '../lib/alternativasSustitucion';
import {
  PersonalizarIngredientes,
  type PersonalizadorControl,
} from './PersonalizarIngredientes';
import {
  datosGraficoCircular,
  fuentesConTipo,
  nutrienteCompleto,
  TEXTO_TIPO_REFERENCIA,
} from '../lib/nutricion';
import type {
  Enfoque,
  MarcaReferencia,
  Preparacion,
  RecetaDetalle,
} from '../types';
import { EtiquetaAlimentaria } from './EtiquetaAlimentaria';
import { FotoPreparacion } from './FotoPreparacion';

interface PanelDetallePreparacionProps {
  preparacion: Preparacion | null;
  enfoques: Enfoque[];
  modo: 'planificar' | 'cocinar';
  // Modo planificar
  seleccionada?: boolean;
  onToggleSeleccion?: (codigo: string) => void;
  // Modo cocinar
  alimentosEnCasa?: string[];
  // El segundo argumento es la preparación que el usuario decidió cocinar.
  onArmarListaFaltantes?: (faltantes: string[], codigoPreparacion: string) => void;
  // V6.1. Si falta, el panel se comporta como en V6 y no muestra el botón Personalizar ingredientes.
  personalizador?: PersonalizadorControl;
  onClose: () => void;
}

const SELECTOR_ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const ICONO_PAUTA: Record<IconoPauta, typeof Hand> = {
  manos: Hand,
  lavado: Droplets,
  cruzada: ShieldCheck,
  coccion: Flame,
  conservacion: Snowflake,
};

// UX-12. Sector circular de un gráfico de plato. Los porcentajes son sobre 100 y el primer sector parte desde arriba.
function trazoSector(desdePct: number, hastaPct: number, radio: number, centro: number): string {
  const punto = (pct: number) => {
    const angulo = (pct / 100) * 2 * Math.PI - Math.PI / 2;
    return `${(centro + radio * Math.cos(angulo)).toFixed(3)} ${(centro + radio * Math.sin(angulo)).toFixed(3)}`;
  };
  const grande = hastaPct - desdePct > 50 ? 1 : 0;
  return `M${centro} ${centro} L${punto(desdePct)} A${radio} ${radio} 0 ${grande} 1 ${punto(hastaPct)} Z`;
}

// UX-13. Las marcas de referencia de un mismo ingrediente van en un único bloque breve, con sus nombres y presentaciones aprobados.
function textoMarcasReferencia(marcas: MarcaReferencia[]): string {
  return `Marcas de referencia: ${marcas
    .map((m) => `${m.marca}${m.producto ? ` ${m.producto}` : ''}`)
    .join(' · ')}`;
}

function obtenerMarcasParaAlimento(alimento: string): MarcaReferencia[] {
  return MARCAS_V6.filter(
    (m) => m.alimento === alimento && m.aprobadaReferencia === true
  ).sort((a, b) => {
    if (a.marca === 'Ser PRO+' && b.marca !== 'Ser PRO+') return -1;
    if (b.marca === 'Ser PRO+' && a.marca !== 'Ser PRO+') return 1;
    return 0;
  });
}

export function PanelDetallePreparacion({
  preparacion,
  enfoques,
  modo,
  seleccionada = false,
  onToggleSeleccion,
  alimentosEnCasa = [],
  onArmarListaFaltantes,
  personalizador,
  onClose,
}: PanelDetallePreparacionProps) {
  const dialogoRef = useRef<HTMLDivElement>(null);
  // UX-09. Zona con desplazamiento interno propio. Cada preparación se abre desde el inicio.
  const contenidoRef = useRef<HTMLDivElement>(null);
  const volverBtnRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [personalizando, setPersonalizando] = useState(false);
  const [nutricionAbierta, setNutricionAbierta] = useState(false);
  const [pautasAbiertas, setPautasAbiertas] = useState(false);
  const idPanelNutricion = useId();
  const idPanelPautas = useId();

  const codigoPreparacion = preparacion?.codigo ?? null;

  useEffect(() => {
    setNutricionAbierta(false);
    setPautasAbiertas(false);
    setPersonalizando(false);
    if (contenidoRef.current) contenidoRef.current.scrollTop = 0;
  }, [codigoPreparacion]);

  useEffect(() => {
    if (!codigoPreparacion) return;

    const elementoOrigen = document.activeElement as HTMLElement | null;
    const overflowAnterior = document.body.style.overflow;
    // UX-09. Posición del catálogo al abrir, para recuperarla al cerrar.
    const posicionCatalogo = window.scrollY;
    document.body.style.overflow = 'hidden';

    if (contenidoRef.current) contenidoRef.current.scrollTop = 0;
    volverBtnRef.current?.focus({ preventScroll: true });

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab' && dialogoRef.current) {
        const enfocables = Array.from(
          dialogoRef.current.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES)
        ).filter((el) => el.getAttribute('aria-hidden') !== 'true');

        if (enfocables.length === 0) {
          e.preventDefault();
          dialogoRef.current.focus();
          return;
        }

        const primero = enfocables[0];
        const ultimo = enfocables[enfocables.length - 1];
        const activo = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (activo === primero || !dialogoRef.current.contains(activo)) {
            e.preventDefault();
            ultimo.focus();
          }
        } else if (activo === ultimo || !dialogoRef.current.contains(activo)) {
          e.preventDefault();
          primero.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = overflowAnterior;
      if (
        elementoOrigen &&
        typeof elementoOrigen.focus === 'function' &&
        elementoOrigen.isConnected
      ) {
        elementoOrigen.focus({ preventScroll: true });
      }
      if (window.scrollY !== posicionCatalogo) window.scrollTo(0, posicionCatalogo);
    };
  }, [codigoPreparacion]);

  const contextoPersonalizacion = personalizador?.contexto;

  const necesitaEvaluacionV6 =
    MOSTRAR_CANTIDADES_EN_DETALLE ||
    MOSTRAR_NUTRICION_EN_DETALLE ||
    ETIQUETAS_NUEVAS_EFECTIVAS ||
    USAR_CATALOGO_REVISION;

  const evaluacion = useMemo(() => {
    if (!preparacion || !necesitaEvaluacionV6) return null;
    return evaluarPreparacion(preparacion, enfoques, contextoPersonalizacion);
  }, [preparacion, enfoques, necesitaEvaluacionV6, contextoPersonalizacion]);

  // V6.1. Sin personalizar, esta es la evaluación de la preparación original. Sirve para informar qué cambió con los ingredientes de la persona.
  const evaluacionOriginal = useMemo(() => {
    if (!preparacion || !evaluacion?.personalizada) return null;
    return evaluarPreparacion(preparacion, enfoques);
  }, [preparacion, enfoques, evaluacion]);

  if (!preparacion) return null;

  const alimentos = resolverAlimentosPreparacion(preparacion, enfoques, contextoPersonalizacion);
  const marcas = obtenerEtiquetasMarcas(preparacion, enfoques, contextoPersonalizacion);
  const receta = RECETAS[preparacion.codigo];

  const tieneGlutenSustituido = alimentos.some((a) => a.esSustitutoSinTACC);
  const sinTaccActivo = enfoques.includes('Sin TACC');

  // Con el catálogo V6 activo los pasos salen de los procedimientos V6, resueltos por la variante efectiva. Con el catálogo apagado se conserva el comportamiento anterior.
  const procedimientoV6 = USAR_CATALOGO_REVISION
    ? resolverProcedimientoV6(
        preparacion.codigo,
        evaluacion?.usaVariante === true,
        evaluacion?.aptitudSinTACC ?? null
      )
    : null;

  const recetaOcultaPorSinTacc =
    !procedimientoV6 && sinTaccActivo && tieneGlutenSustituido && !receta?.sinTACC;

  const recetaActiva: RecetaDetalle | undefined = procedimientoV6
    ? { grupos: [], pasos: procedimientoV6.pasos }
    : sinTaccActivo && tieneGlutenSustituido && receta?.sinTACC
      ? receta.sinTACC
      : receta;

  const faltantesCocinar =
    modo === 'cocinar'
      ? Array.from(
          new Set(
            alimentos
              .filter((a) => !alimentosEnCasa.includes(a.nombre))
              .map((a) => a.nombre)
          )
        )
      : [];

  const mostrarCantidadesV6 =
    MOSTRAR_CANTIDADES_EN_DETALLE &&
    Boolean(evaluacion && evaluacion.ingredientesEfectivos.length > 0);

  // UX06. Con el catálogo V6 activo hay una sola sección Ingredientes. Con el catálogo apagado rige la estructura heredada.
  const unificado = USAR_CATALOGO_REVISION && evaluacion !== null;
  const nombreMostrado = nombreEfectivoPreparacion(preparacion, enfoques);

  // Simplificación Sin TACC. Con una adaptación condicional, cada producto envasado que requiere verificar sello y registro lleva una indicación breve debajo de su nombre.
  const clasificacionSinTACC =
    unificado && sinTaccActivo && evaluacion?.aptitudSinTACC === 'condicional'
      ? clasificarProductosSinTACC(
          evaluacion.alimentosEfectivos,
          (nombre) => {
            const producto = evaluacion.sustitucionesAplicadas
              .filter((a) => a.sustitucion.destino.tipo === 'mio' && a.nombreDestino === nombre)
              .map((a) =>
                contextoPersonalizacion?.productos.find(
                  (p) => a.sustitucion.destino.tipo === 'mio' && p.id === a.sustitucion.destino.id
                )
              )[0];
            return producto
              ? estadoGlutenDeProducto(producto).estado
              : estadoGlutenIngrediente(nombre, ESTADO_GLUTEN, MARCAS_V6);
          }
        )
      : null;
  const productosAVerificar = clasificacionSinTACC?.aVerificar ?? [];

  // Con una variante Sin TACC se indica qué ingrediente original se reemplaza y cuál es el sustituto aprobado.
  const sustituciones =
    unificado && sinTaccActivo && evaluacion?.usaVariante
      ? sustitucionesSinTACC(
          preparacion.alimentos,
          evaluacion.alimentosEfectivos
        )
      : [];

  const pautas = construirPautas({
    alimentos: alimentos.map((a) => a.nombre),
    hayFrutasOVerduras: alimentos.some(
      (a) => a.info.categoria === 'Frutas y verduras'
    ),
    textoPasos: (recetaActiva?.pasos ?? [])
      .map((p) => `${p.titulo} ${p.texto}`)
      .join(' '),
    sinTACCAplica:
      sinTaccActivo &&
      (evaluacion?.usaVariante === true ||
        evaluacion?.aptitudSinTACC === 'condicional'),
    cantidadesVisibles: mostrarCantidadesV6,
  });

  const nutricion = MOSTRAR_NUTRICION_EN_DETALLE
    ? (evaluacion?.nutricion ?? null)
    : null;
  const mostrarBloqueNutricion = Boolean(
    MOSTRAR_NUTRICION_EN_DETALLE && nutricion?.hayDatos
  );
  const grafico = nutricion ? datosGraficoCircular(nutricion) : null;
  const fuentes =
    mostrarBloqueNutricion && evaluacion
      ? fuentesConTipo(
          evaluacion.ingredientesEfectivos,
          composicionesConProductos(contextoPersonalizacion?.productos ?? [])
        )
      : [];

  return (
    <CapaModal>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 pt-[max(0.5rem,env(safe-area-inset-top))] pr-[max(0.5rem,env(safe-area-inset-right))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] sm:p-6 bg-[#1A2B26]/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detalle-prep-titulo"
      onClick={() => onCloseRef.current()}
    >
      <div
        ref={dialogoRef}
        tabIndex={-1}
        inert={personalizando ? true : undefined}
        className="mm-enter flex h-[calc(100dvh-1rem)] w-full max-w-[600px] flex-col overflow-hidden rounded-2xl bg-[#F8F4E4] shadow-2xl sm:h-auto sm:max-h-[90dvh] focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra superior con botón Volver */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#1F4036]/15 bg-[#F8F4E4] px-4 py-3 sm:px-6">
          <button
            ref={volverBtnRef}
            type="button"
            onClick={() => onCloseRef.current()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1F4036]/20 bg-white px-4 py-2 text-sm font-bold text-[#1F4036] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver</span>
          </button>
          <span className="text-xs font-bold tracking-wide text-[#932741]">
            {preparacion.comida}
          </span>
        </div>

        {/* Contenido desplazable no seleccionable */}
        <div
          ref={contenidoRef}
          data-testid="detalle-contenido"
          className="min-w-0 flex-1 select-none space-y-7 overflow-y-auto overflow-x-hidden overscroll-contain p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6 sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          {/* 1. Foto grande, nombre, comida y chips de marcas */}
          <div>
            <FotoPreparacion
              codigo={preparacion.codigo}
              nombre={nombreMostrado}
              altFoto={preparacion.nombre}
              variante={varianteSinTACCVigente(preparacion, enfoques) !== null}
            />

            <p className="mt-4 text-xs font-bold tracking-wide text-[#932741]">
              {preparacion.comida}
            </p>
            <h3
              id="detalle-prep-titulo"
              className="mt-1 font-display text-2xl font-semibold leading-snug text-[#1F4036]"
            >
              {nombreMostrado}
            </h3>

            {(marcas.length > 0 || evaluacion?.personalizada || evaluacion?.vegano === 'si') && (
              <div className="mt-3 flex flex-wrap gap-2">
                {/* V6.1.3. Etiqueta informativa Vegano en A2 y C2. Solo con todos los ingredientes validados. */}
                {evaluacion?.vegano === 'si' && (
                  <span
                    className="rounded-lg border border-[#1F4036]/40 bg-white px-2.5 py-1 text-xs font-bold text-[#1F4036]"
                    data-testid="etiqueta-vegano"
                  >
                    Vegano (informativo)
                  </span>
                )}
                {evaluacion?.personalizada && (
                  <span className="rounded-lg border border-[#1F4036]/40 bg-white px-2.5 py-1 text-xs font-bold text-[#1F4036]">
                    Personalizada
                  </span>
                )}
                {marcas.map((marca) => (
                  <EtiquetaAlimentaria key={marca} marca={marca} tamano="detalle" />
                ))}
              </div>
            )}
          </div>

          {unificado && evaluacion ? (
            <div className="space-y-3">
              <div>
                <h4 className="font-display text-xl font-semibold text-[#1F4036]">
                  Ingredientes
                </h4>
                {mostrarCantidadesV6 && (
                  <p className="mt-1 text-xs leading-relaxed text-[#4A5A4E] sm:text-sm">
                    Cantidades para 1 persona
                  </p>
                )}
                {sustituciones.length > 0 && (
                  <div
                    data-testid="sustitucion-ingrediente"
                    className="mt-2 space-y-1 rounded-xl border border-[#1F4036]/15 bg-white px-3 py-2"
                  >
                    <p className="text-xs font-bold tracking-wide text-[#4A5A4E] sm:text-sm">
                      Sustitución de ingrediente
                    </p>
                    <ul className="space-y-0.5">
                      {sustituciones.map((s) => (
                        <li
                          key={`${s.original}-${s.sustituto}`}
                          className="text-sm leading-relaxed"
                        >
                          <span className="sr-only">
                            Se reemplaza {s.original} por {s.sustituto}
                          </span>
                          <span aria-hidden="true">
                            <del className="text-[#782438]">{s.original}</del>
                            {' → '}
                            <span className="font-bold text-[#1F4036]">
                              {s.sustituto}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <ul className="divide-y divide-[#1F4036]/10 rounded-2xl border border-[#1F4036]/15 bg-white">
                {alimentos.map((item, idx) => {
                  const loTenes = alimentosEnCasa.includes(item.nombre);
                  const marcasAlimento = MOSTRAR_MARCAS_REFERENCIA
                    ? obtenerMarcasParaAlimento(item.nombre)
                    : [];
                  const ing = mostrarCantidadesV6
                    ? evaluacion.ingredientesEfectivos.find(
                        (i) => i.alimento === item.nombre
                      )
                    : undefined;
                  const medida = ing
                    ? medidaCaseraVisible(
                        preparacion.codigo,
                        evaluacion.usaVariante,
                        ing
                      )
                    : null;
                  const estadoTexto = ing ? estadoVisible(ing.estado) : null;

                  return (
                    <li
                      key={`${item.nombre}-${idx}`}
                      className={`flex items-start justify-between gap-3 px-4 py-3 text-sm ${
                        modo === 'cocinar' && !loTenes
                          ? 'bg-[#FBE9C0]/45'
                          : 'bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#1A2B26]">
                            {item.nombre}
                          </span>
                          {mostrarMarcaSustituto(item) && (
                            <span className="rounded-md bg-[#FBE9C0] px-2 py-0.5 text-xs font-bold text-[#932741]">
                              sin TACC
                            </span>
                          )}
                          {item.personalizado && (
                            <span className="rounded-md border border-[#1F4036]/40 bg-white px-2 py-0.5 text-xs font-bold text-[#1F4036]">
                              Personalizado
                            </span>
                          )}
                        </div>
                        {item.personalizado && (
                          <p className="text-xs leading-snug text-[#4A5A4E]">
                            Reemplaza a {item.personalizado.original}
                          </p>
                        )}
                        {medida && (
                          <p className="text-xs leading-snug text-[#4A5A4E]">
                            {medida}
                          </p>
                        )}
                        {productosAVerificar.includes(item.nombre) && (
                          <span className="block text-xs font-bold leading-snug text-[#B4500F]">
                            Verificar sello Sin TACC
                          </span>
                        )}
                        {marcasAlimento.length > 0 && (
                          <p
                            className="pt-0.5 text-xs leading-snug text-[#4A5A4E]"
                            data-testid="marcas-referencia"
                          >
                            {textoMarcasReferencia(marcasAlimento)}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1.5 text-right">
                        {ing && (
                          <div>
                            <span className="block text-right font-bold tabular-nums text-[#1A2B26]">
                              {formatearCantidad(
                                ing.cantidad,
                                ing.unidad,
                                ing.alimento
                              )}
                            </span>
                            {estadoTexto && (
                              <span className="block text-right text-xs font-normal text-[#4A5A4E]">
                                {estadoTexto}
                              </span>
                            )}
                          </div>
                        )}
                        {modo === 'cocinar' && (
                          <span
                            className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                              loTenes
                                ? 'bg-[#E6E8C8] text-[#1F4036]'
                                : 'bg-[#932741] text-white'
                            }`}
                          >
                            {loTenes ? 'Lo tenés' : 'Te falta'}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>

              {mostrarCantidadesV6 &&
                evaluacion.ingredientesEfectivos.some((ing) =>
                  Boolean(
                    medidaCaseraVisible(
                      preparacion.codigo,
                      evaluacion.usaVariante,
                      ing
                    )
                  )
                ) && (
                  <p className="text-xs leading-relaxed text-[#4A5A4E]">
                    Las medidas caseras son aproximadas
                  </p>
                )}

              {evaluacion.personalizada && evaluacionOriginal && (() => {
                const cambios = compararCompatibilidad(evaluacionOriginal, evaluacion, enfoques).filter(
                  (c) => c.empeora
                );
                return cambios.length > 0 ? (
                  <p
                    data-testid="aviso-personalizacion-enfoque"
                    className="rounded-xl border border-[#782438]/50 bg-[#782438]/10 px-3 py-2 text-sm leading-snug text-[#1A2B26]"
                  >
                    Con tus cambios, esta preparación ya no cumple:{' '}
                    {cambios.map((c) => c.enfoque).join(', ')}.
                  </p>
                ) : null;
              })()}

              {personalizador && (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setPersonalizando(true)}
                    aria-haspopup="dialog"
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#1F4036]/40 bg-white px-5 py-3 text-sm font-bold text-[#1F4036] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                  >
                    Personalizar ingredientes
                  </button>
                  {evaluacion.personalizada && (
                    <button
                      type="button"
                      onClick={() => personalizador.onRestablecer(preparacion.codigo)}
                      className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#782438]/40 bg-white px-5 py-3 text-sm font-bold text-[#782438] hover:bg-[#782438]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                    >
                      Restablecer preparación original
                    </button>
                  )}
                </div>
              )}


              {modo === 'cocinar' && onArmarListaFaltantes && (
                <div className="pt-1">
                  {faltantesCocinar.length > 0 ? (
                    <button
                      type="button"
                      onClick={() =>
                        onArmarListaFaltantes(
                          faltantesCocinar,
                          preparacion.codigo
                        )
                      }
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#B4500F] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#99420B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                    >
                      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                      <span>Armar lista con lo que falta</span>
                    </button>
                  ) : (
                    <p className="rounded-xl bg-[#E6E8C8] px-4 py-3 text-sm font-bold text-[#1F4036]">
                      Ya tenés todos los alimentos para hacer esta preparación.
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
          {/* 2. Alimentos */}
          <div className="space-y-3">
            <h4 className="font-display text-xl font-semibold text-[#1F4036]">
              Alimentos
            </h4>

            <ul className="divide-y divide-[#1F4036]/10 rounded-2xl border border-[#1F4036]/15 bg-white">
              {alimentos.map((item, idx) => {
                const loTenes = alimentosEnCasa.includes(item.nombre);
                const marcasAlimento = MOSTRAR_MARCAS_REFERENCIA
                  ? obtenerMarcasParaAlimento(item.nombre)
                  : [];

                return (
                  <li
                    key={`${item.nombre}-${idx}`}
                    className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm ${
                      modo === 'cocinar' && !loTenes
                        ? 'bg-[#FBE9C0]/45'
                        : 'bg-white'
                    }`}
                  >
                    {marcasAlimento.length > 0 ? (
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#1A2B26]">
                            {item.nombre}
                          </span>
                          {item.esSustitutoSinTACC && (
                            <span className="rounded-md bg-[#FBE9C0] px-2 py-0.5 text-xs font-bold text-[#932741]">
                              sin TACC
                            </span>
                          )}
                        </div>

                        <p
                          className="pt-0.5 text-xs leading-snug text-[#4A5A4E]"
                          data-testid="marcas-referencia"
                        >
                          {textoMarcasReferencia(marcasAlimento)}
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#1A2B26]">
                          {item.nombre}
                        </span>
                        {item.esSustitutoSinTACC && (
                          <span className="rounded-md bg-[#FBE9C0] px-2 py-0.5 text-xs font-bold text-[#932741]">
                            sin TACC
                          </span>
                        )}
                      </div>
                    )}

                    {modo === 'cocinar' && (
                      <span
                        className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                          loTenes
                            ? 'bg-[#E6E8C8] text-[#1F4036]'
                            : 'bg-[#932741] text-white'
                        }`}
                      >
                        {loTenes ? 'Lo tenés' : 'Te falta'}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>

            {modo === 'cocinar' && onArmarListaFaltantes && (
              <div className="pt-1">
                {faltantesCocinar.length > 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      onArmarListaFaltantes(faltantesCocinar, preparacion.codigo)
                    }
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#B4500F] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#99420B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    <span>Armar lista con lo que falta</span>
                  </button>
                ) : (
                  <p className="rounded-xl bg-[#E6E8C8] px-4 py-3 text-sm font-bold text-[#1F4036]">
                    Ya tenés todos los alimentos para hacer esta preparación.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 3. Ingredientes */}
          <div className="space-y-3">
            {mostrarCantidadesV6 && evaluacion ? (
              <>
                <div>
                  <h4 className="font-display text-xl font-semibold text-[#1F4036]">
                    Ingredientes para 1 persona
                  </h4>
                </div>

                <ul className="divide-y divide-[#1F4036]/10 rounded-2xl border border-[#1F4036]/15 bg-white">
                  {evaluacion.ingredientesEfectivos.map((ing, idx) => {
                    const medida = medidaCaseraVisible(
                      preparacion.codigo,
                      evaluacion.usaVariante,
                      ing
                    );
                    return (
                    <li
                      key={`${ing.alimento}-${idx}`}
                      className="flex items-start justify-between gap-3 px-4 py-3 text-sm text-[#1A2B26]"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-bold">{ing.alimento}</span>
                        {medida && (
                          <p className="mt-0.5 text-xs leading-snug text-[#4A5A4E]">
                            {medida}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-right font-bold tabular-nums text-[#1A2B26]">
                        {formatearCantidad(
                          ing.cantidad,
                          ing.unidad,
                          ing.alimento
                        )}
                      </span>
                    </li>
                    );
                  })}
                </ul>

                {evaluacion.ingredientesEfectivos.some((ing) =>
                  Boolean(
                    medidaCaseraVisible(
                      preparacion.codigo,
                      evaluacion.usaVariante,
                      ing
                    )
                  )
                ) && (
                  <p className="text-xs leading-relaxed text-[#4A5A4E]">
                    Las medidas caseras son aproximadas
                  </p>
                )}

                {recetaActiva && recetaActiva.grupos.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h5 className="font-display text-lg font-semibold text-[#1F4036]">
                      Receta base (cantidades de la receta completa)
                    </h5>
                    <div className="space-y-4">
                      {recetaActiva.grupos.map((grupo) => (
                        <div
                          key={grupo.titulo}
                          className="rounded-2xl border border-[#1F4036]/15 bg-white p-4 sm:p-5"
                        >
                          <h6 className="font-display text-base font-semibold text-[#932741]">
                            {grupo.titulo}
                          </h6>
                          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#1A2B26]">
                            {grupo.items.map((linea, idx) => (
                              <li key={idx} className="flex items-start gap-2.5">
                                <span
                                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5F6B31]"
                                  aria-hidden="true"
                                />
                                <span>{linea}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div>
                  <h4 className="font-display text-xl font-semibold text-[#1F4036]">
                    Ingredientes
                  </h4>
                  <p className="mt-1 text-sm leading-relaxed text-[#4A5A4E]">
                    {TEXTO_PORCION}
                  </p>
                </div>

                {recetaOcultaPorSinTacc ? (
                  <div className="rounded-2xl border-2 border-dotted border-[#932741]/65 bg-[#FBE9C0]/40 p-4 text-sm font-bold text-[#932741]">
                    [COMPLETAR] receta adaptada sin TACC
                  </div>
                ) : !recetaActiva || recetaActiva.grupos.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dotted border-[#932741]/65 bg-[#FBE9C0]/40 p-4 text-sm font-bold text-[#932741]">
                    [COMPLETAR] ingredientes con cantidades
                  </div>
                ) : (
                  <div className="space-y-4">
                    {recetaActiva.grupos.map((grupo) => (
                      <div
                        key={grupo.titulo}
                        className="rounded-2xl border border-[#1F4036]/15 bg-white p-4 sm:p-5"
                      >
                        <h5 className="font-display text-base font-semibold text-[#932741]">
                          {grupo.titulo}
                        </h5>
                        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#1A2B26]">
                          {grupo.items.map((linea, idx) => (
                            <li key={idx} className="flex items-start gap-2.5">
                              <span
                                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5F6B31]"
                                aria-hidden="true"
                              />
                              <span>{linea}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

            </>
          )}

          {/* 3b. Información nutricional (plegada por defecto) */}
          {mostrarBloqueNutricion && nutricion && (
            <div className="overflow-hidden rounded-2xl border border-[#1F4036]/15 bg-white">
              <button
                type="button"
                aria-expanded={nutricionAbierta}
                aria-controls={idPanelNutricion}
                onClick={() => setNutricionAbierta((prev) => !prev)}
                className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FBE9C0]/30 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1F4036]"
              >
                <span className="font-display text-lg font-semibold text-[#1F4036]">
                  Información nutricional
                </span>
                {nutricionAbierta ? (
                  <ChevronUp
                    className="h-4 w-4 shrink-0 text-[#1F4036]"
                    aria-hidden="true"
                  />
                ) : (
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-[#1F4036]"
                    aria-hidden="true"
                  />
                )}
              </button>

              {nutricionAbierta && (
                <div
                  id={idPanelNutricion}
                  className="space-y-4 border-t border-[#1F4036]/10 p-4 sm:p-5"
                >
                  <p
                    className="text-xs font-bold text-[#4A5A4E]"
                    data-testid="nutricion-subtitulo"
                  >
                    Por porción individual
                  </p>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-[#F8F4E4] p-3">
                      <dt className="text-xs font-bold text-[#4A5A4E]">
                        Energía
                      </dt>
                      <dd className="mt-0.5 tabular-nums font-bold text-[#1F4036]">
                        {nutricion.valores.energia_kcal === null
                          ? 'sin dato'
                          : nutrienteCompleto(nutricion, 'energia_kcal')
                            ? `${formatearEnergia(nutricion.valores.energia_kcal)} kcal`
                            : 'sin total'}
                      </dd>
                      {nutricion.valores.energia_kcal !== null &&
                        !nutrienteCompleto(nutricion, 'energia_kcal') && (
                          <p className="mt-1 text-xs font-normal leading-snug text-[#4A5A4E]">
                            Subtotal parcial, no es el total: {formatearMacro(
                              nutricion.valores.energia_kcal
                            )}{' '}
                            kcal solo de los ingredientes con dato de energía.
                          </p>
                        )}
                    </div>
                    <div className="rounded-xl bg-[#F8F4E4] p-3">
                      <dt className="text-xs font-bold text-[#4A5A4E]">
                        Proteínas
                      </dt>
                      <dd className="mt-0.5 tabular-nums font-bold text-[#1F4036]">
                        {nutricion.valores.proteinas_g !== null
                          ? `${formatearMacro(nutricion.valores.proteinas_g)} g`
                          : 'sin dato'}
                      </dd>
                      {nutricion.valores.proteinas_g !== null &&
                        !nutrienteCompleto(nutricion, 'proteinas_g') && (
                          <p className="mt-1 text-xs font-normal leading-snug text-[#4A5A4E]">
                            Subtotal parcial
                          </p>
                        )}
                    </div>
                    <div className="rounded-xl bg-[#F8F4E4] p-3">
                      <dt className="text-xs font-bold text-[#4A5A4E]">
                        Hidratos de carbono
                      </dt>
                      {/* V6.1.2. Solo se muestra el total completo. Un subtotal con ingredientes sin dato no se informa. */}
                      <dd
                        className="mt-0.5 tabular-nums font-bold text-[#1F4036]"
                        data-testid="hidratos-total"
                      >
                        {nutrienteCompleto(nutricion, 'hidratos_g') &&
                        nutricion.valores.hidratos_g !== null
                          ? `${formatearMacro(nutricion.valores.hidratos_g)} g`
                          : 'sin total'}
                      </dd>
                      {nutrienteCompleto(nutricion, 'hidratos_g') &&
                        nutricion.valores.hidratos_g !== null &&
                        nutrienteCompleto(nutricion, 'fibra_g') &&
                        nutricion.valores.fibra_g != null && (
                          <p
                            className="mt-1 text-xs font-normal leading-snug text-[#4A5A4E]"
                            data-testid="hidratos-fibra"
                          >
                            De los cuales, fibra: {formatearMacro(nutricion.valores.fibra_g)} g
                          </p>
                        )}
                      {/* V6.1.3. Totales completos y fibra incompleta: se informa que no hay dato y no se interpreta como cero. */}
                      {nutrienteCompleto(nutricion, 'hidratos_g') &&
                        nutricion.valores.hidratos_g !== null &&
                        !(
                          nutrienteCompleto(nutricion, 'fibra_g') &&
                          nutricion.valores.fibra_g != null
                        ) && (
                          <p
                            className="mt-1 text-xs font-normal leading-snug text-[#4A5A4E]"
                            data-testid="hidratos-fibra-sin-dato"
                          >
                            Fibra: sin dato disponible
                          </p>
                        )}
                      {!(
                        nutrienteCompleto(nutricion, 'hidratos_g') &&
                        nutricion.valores.hidratos_g !== null
                      ) && (
                        <p
                          className="mt-1 text-xs font-normal leading-snug text-[#4A5A4E]"
                          data-testid="hidratos-sin-total"
                        >
                          Falta información de hidratos de carbono en uno o más
                          ingredientes.
                        </p>
                      )}
                    </div>
                    <div className="rounded-xl bg-[#F8F4E4] p-3">
                      <dt className="text-xs font-bold text-[#4A5A4E]">
                        Grasas
                      </dt>
                      <dd className="mt-0.5 tabular-nums font-bold text-[#1F4036]">
                        {nutricion.valores.grasas_g !== null
                          ? `${formatearMacro(nutricion.valores.grasas_g)} g`
                          : 'sin dato'}
                      </dd>
                      {nutricion.valores.grasas_g !== null &&
                        !nutrienteCompleto(nutricion, 'grasas_g') && (
                          <p className="mt-1 text-xs font-normal leading-snug text-[#4A5A4E]">
                            Subtotal parcial
                          </p>
                        )}
                    </div>
                  </dl>

                  {avisoDatosIncompletos(nutricion) && (
                    <p
                      className="text-xs leading-relaxed text-[#4A5A4E]"
                      data-testid="nutricion-datos-incompletos"
                    >
                      {avisoDatosIncompletos(nutricion)}
                    </p>
                  )}
                  <p
                    className="text-xs leading-relaxed text-[#4A5A4E]"
                    data-testid="nutricion-aclaracion"
                  >
                    {ACLARACION_NUTRICION}
                  </p>

                  {grafico && (
                    <div
                      className="space-y-3 border-t border-[#1F4036]/10 pt-4"
                      data-testid="grafico-macronutrientes"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#1F4036] sm:text-sm">
                          Distribución de macronutrientes
                        </p>
                        <p
                          className="mt-0.5 text-xs leading-relaxed text-[#4A5A4E]"
                          data-testid="grafico-unidad"
                        >
                          Distribución por gramos
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <svg
                          viewBox="0 0 40 40"
                          className="aspect-square h-28 w-28 shrink-0"
                          role="img"
                          data-testid="grafico-plato"
                          aria-label={`Distribución de macronutrientes por gramos: Proteínas ${formatearMacro(grafico.proteinasG)} g (${grafico.proteinasPct}%), Hidratos de carbono ${formatearMacro(grafico.hidratosG)} g (${grafico.hidratosPct}%), ${grafico.fibraG !== null ? `de los cuales fibra ${formatearMacro(grafico.fibraG)} g` : 'fibra sin dato disponible'}, Grasas ${formatearMacro(grafico.grasasG)} g (${grafico.grasasPct}%)`}>
                          {/* Borde del plato y pocillo interior. Los sectores (r = 16) quedan dentro del pocillo (r = 16,8). */}
                          <circle cx="20" cy="20" r="19" fill="#FFFFFF" stroke="#1F4036" strokeWidth="1.2" />
                          <circle cx="20" cy="20" r="16.8" fill="#F8F4E4" stroke="#1F4036" strokeOpacity="0.25" strokeWidth="0.6" />
                          {[
                            { pct: grafico.proteinasPct, color: '#1F4036', id: 'proteinas' },
                            { pct: grafico.otrosHidratosPct, color: '#B4500F', id: 'hidratos' },
                            { pct: grafico.fibraPct, color: '#E3A26F', id: 'fibra' },
                            { pct: grafico.grasasPct, color: '#5F6B31', id: 'grasas' },
                          ].reduce<{ nodos: ReactNode[]; acumulado: number }>(
                            (acc, seg) => {
                              if (seg.pct > 0) {
                                const desde = acc.acumulado;
                                const hasta = Math.min(100, desde + seg.pct);
                                acc.nodos.push(
                                  seg.pct >= 100 ? (
                                    <circle
                                      key={seg.id}
                                      data-sector={seg.id}
                                      cx="20"
                                      cy="20"
                                      r="16"
                                      fill={seg.color}
                                    />
                                  ) : (
                                    <path
                                      key={seg.id}
                                      data-sector={seg.id}
                                      d={trazoSector(desde, hasta, 16, 20)}
                                      fill={seg.color}
                                      stroke="#F8F4E4"
                                      strokeWidth="0.5"
                                      strokeLinejoin="round"
                                    />
                                  )
                                );
                              }
                              acc.acumulado += seg.pct;
                              return acc;
                            },
                            { nodos: [], acumulado: 0 }
                          ).nodos}
                        </svg>

                        <ul className="space-y-1.5 text-xs font-bold text-[#1A2B26] sm:text-sm">
                          <li className="flex items-center gap-2">
                            <span
                              className="inline-block h-3 w-3 shrink-0 rounded-sm bg-[#1F4036]"
                              aria-hidden="true"
                            />
                            <span className="tabular-nums">
                              Proteínas: {formatearMacro(grafico.proteinasG)} g ({grafico.proteinasPct}%)
                            </span>
                          </li>
                          <li>
                            <div className="flex items-center gap-2">
                              <span
                                className="inline-block h-3 w-3 shrink-0 rounded-sm bg-[#B4500F]"
                                aria-hidden="true"
                              />
                              <span className="tabular-nums">
                                Hidratos de carbono: {formatearMacro(grafico.hidratosG)} g ({grafico.hidratosPct}%)
                              </span>
                            </div>
                            {grafico.fibraG !== null ? (
                              <div className="mt-1 flex items-center gap-2 pl-5 font-normal">
                                <span
                                  className="inline-block h-3 w-3 shrink-0 rounded-sm bg-[#E3A26F]"
                                  aria-hidden="true"
                                />
                                <span className="tabular-nums">
                                  De los cuales, fibra: {formatearMacro(grafico.fibraG)} g
                                </span>
                              </div>
                            ) : (
                              <p
                                className="mt-1 pl-5 font-normal"
                                data-testid="grafico-fibra-sin-dato"
                              >
                                Fibra: sin dato disponible
                              </p>
                            )}
                          </li>
                          <li className="flex items-center gap-2">
                            <span
                              className="inline-block h-3 w-3 shrink-0 rounded-sm bg-[#5F6B31]"
                              aria-hidden="true"
                            />
                            <span className="tabular-nums">
                              Grasas: {formatearMacro(grafico.grasasG)} g ({grafico.grasasPct}%)
                            </span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  )}

                  {!grafico && (
                    <p
                      className="border-t border-[#1F4036]/10 pt-3 text-xs leading-relaxed text-[#4A5A4E]"
                      data-testid="sin-grafico-motivo"
                    >
                      No se muestra el gráfico de macronutrientes porque falta información de proteínas, hidratos de carbono o grasas en uno o más ingredientes. Se muestran los valores completos disponibles. No se completan los datos faltantes con ceros.
                    </p>
                  )}

                  {fuentes.length > 0 && (
                    <details
                      className="border-t border-[#1F4036]/10 pt-3 text-xs leading-relaxed text-[#4A5A4E]"
                      data-testid="nutricion-fuentes"
                    >
                      <summary className="cursor-pointer font-bold text-[#1F4036] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]">
                        Fuentes de composición
                      </summary>
                      <p className="mt-2">
                        {fuentes
                          .map(
                            (f) =>
                              `${f.fuente} (${TEXTO_TIPO_REFERENCIA[f.tipo]})`
                          )
                          .join(', ')}
                      </p>
                    </details>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 4. Preparación */}
          <div className="space-y-3">
            <h4 className="font-display text-xl font-semibold text-[#1F4036]">
              Preparación
            </h4>

            {recetaOcultaPorSinTacc ? (
              <div className="rounded-2xl border-2 border-dotted border-[#932741]/65 bg-[#FBE9C0]/40 p-4 text-sm font-bold text-[#932741]">
                [COMPLETAR] receta adaptada sin TACC
              </div>
            ) : !recetaActiva ? (
              <div className="rounded-2xl border-2 border-dotted border-[#932741]/65 bg-[#FBE9C0]/40 p-4 text-sm font-bold text-[#932741]">
                [COMPLETAR] pasos de la preparación
              </div>
            ) : (
              <ol className="space-y-3">
                {recetaActiva.pasos.map((paso, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-4 rounded-2xl border border-[#1F4036]/15 bg-white p-4 sm:p-5"
                  >
                    <span
                      className="tabular-nums font-display text-2xl font-bold leading-none text-[#932741]"
                      aria-hidden="true"
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-bold text-[#1F4036] sm:text-base">
                        {paso.titulo}
                      </p>
                      <p className="text-sm leading-relaxed text-[#1A2B26] sm:text-base">
                        {paso.texto}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {procedimientoV6 && (
              <div className="overflow-hidden rounded-2xl border border-[#1F4036]/15 bg-white">
                <button
                  type="button"
                  aria-expanded={pautasAbiertas}
                  aria-controls={idPanelPautas}
                  onClick={() => setPautasAbiertas((prev) => !prev)}
                  className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FBE9C0]/30 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1F4036]"
                >
                  <span className="font-display text-base font-semibold text-[#1F4036]">
                    Pautas de higiene y seguridad
                  </span>
                  {pautasAbiertas ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-[#1F4036]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#1F4036]" aria-hidden="true" />
                  )}
                </button>
                {pautasAbiertas && (
                  <div
                    id={idPanelPautas}
                    className="space-y-4 border-t border-[#1F4036]/10 p-4"
                  >
                    {pautas.bloques.map((bloque) => {
                      const Icono = ICONO_PAUTA[bloque.icono];
                      return (
                        <section
                          key={bloque.id}
                          aria-labelledby={`${idPanelPautas}-${bloque.id}`}
                          className="space-y-1.5"
                        >
                          <h5
                            id={`${idPanelPautas}-${bloque.id}`}
                            className="flex items-center gap-2 text-sm font-bold text-[#1F4036]"
                          >
                            <Icono
                              className="h-4 w-4 shrink-0 text-[#5F6B31]"
                              aria-hidden="true"
                            />
                            <span>{bloque.titulo}</span>
                          </h5>
                          <ul className="space-y-1 pl-6 text-xs leading-relaxed text-[#1A2B26] sm:text-sm">
                            {bloque.lineas.map((linea) => (
                              <li key={linea} className="list-disc">
                                {linea}
                              </li>
                            ))}
                          </ul>
                        </section>
                      );
                    })}
                    {pautas.aclaraciones.length > 0 && (
                      <p className="border-t border-[#1F4036]/10 pt-3 text-xs leading-relaxed text-[#4A5A4E]">
                        {pautas.aclaraciones.join(' ')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

        {/* Botón fijo Sumar o Quitar en modo Planificar */}
        {modo === 'planificar' && onToggleSeleccion && (
          <div className="shrink-0 border-t border-[#1F4036]/15 bg-[#F8F4E4] px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => onToggleSeleccion(preparacion.codigo)}
              aria-pressed={seleccionada}
              className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
                seleccionada
                  ? 'border border-[#932741] bg-white text-[#932741] hover:bg-[#FBE9C0]/50'
                  : 'bg-[#B4500F] text-white hover:bg-[#99420B]'
              }`}
            >
              {seleccionada ? (
                <>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Quitar</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Sumar</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {personalizando && personalizador && (
        <PersonalizarIngredientes
          preparacion={preparacion}
          enfoques={enfoques}
          control={personalizador}
          onCerrar={() => setPersonalizando(false)}
        />
      )}
    </div>
    </CapaModal>
  );
}

import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  RotateCcw,
} from 'lucide-react';
import {
  MOSTRAR_COPIAR_PENDIENTES,
} from '../config/flags';
import { CANTIDADES_EN_LISTA_EFECTIVAS } from '../config/banderasEfectivas';
import {
  CATEGORIAS_ORDEN,
  esAlimentoConocido,
  obtenerAlimentoInfo,
} from '../data/datosNutricion';
import { describirCantidadItem } from '../lib/cantidadesLista';
import {
  estaMarcadoEnCompra,
  itemsListaCompra,
  resumenListaCompra,
  resumenListaGeneral,
} from '../lib/lista';
import { textoPendientes } from '../lib/pendientes';
import { preparacionesElegidasDeLista } from '../lib/preparacionesElegidas';
import type { CategoriaAlimento, Enfoque, ItemLista } from '../types';
import { PanelDetallePreparacion } from './PanelDetallePreparacion';
import type { PersonalizadorControl } from './PersonalizarIngredientes';
import { PreparacionesElegidas } from './PreparacionesElegidas';

interface PantallaMiListaProps {
  items: ItemLista[];
  onToggleItem: (nombre: string) => void;
  // Marca o desmarca un ítem en la vista Lista de compras. Si el padre no lo informa, se usa onToggleItem.
  onToggleCompra?: (nombre: string) => void;
  onQuitarItem: (nombre: string) => void;
  onArmarOtraLista: () => void;
  // V6.1.1. Borra solo la lista de compras. Restablecer todos los datos está en el aviso de guardado local de App.
  onSolicitarBorrarLista?: () => void;
  // Sin uso desde V6. Se conserva opcional para no romper llamadas existentes.
  onSolicitarBorrarTodo?: () => void;
  onIrInicio: () => void;
  // UX-15. Datos para mostrar la disponibilidad de ingredientes de las preparaciones elegidas. Se derivan de Mi lista, no se guardan.
  enfoquesPlanificar?: Enfoque[];
  enfoquesCocinar?: Enfoque[];
  alimentosEnCasa?: string[];
  personalizador?: PersonalizadorControl;
}

const GRUPO_NO_RECONOCIDOS = 'Alimentos no reconocidos';

export function PantallaMiLista({
  items,
  onToggleItem,
  onToggleCompra,
  onQuitarItem,
  onArmarOtraLista,
  onSolicitarBorrarLista,
  onIrInicio,
  enfoquesPlanificar = [],
  enfoquesCocinar = [],
  alimentosEnCasa = [],
  personalizador,
}: PantallaMiListaProps) {
  const [vista, setVista] = useState<'general' | 'compra'>('general');
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [gruposPlegados, setGruposPlegados] = useState<
    Record<string, boolean>
  >({});
  const [mensajeCopia, setMensajeCopia] = useState('');
  const [detalleCodigo, setDetalleCodigo] = useState<string | null>(null);

  const handleCopiarPendientes = async () => {
    const texto = textoPendientes(items, {
      incluirCantidades: CANTIDADES_EN_LISTA_EFECTIVAS,
    });
    let copiado = false;

    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      try {
        await navigator.clipboard.writeText(texto);
        copiado = true;
      } catch {
        copiado = false;
      }
    }

    if (!copiado && typeof document !== 'undefined') {
      const textarea = document.createElement('textarea');
      textarea.value = texto;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        copiado = document.execCommand('copy');
      } catch {
        copiado = false;
      }
      document.body.removeChild(textarea);
    }

    setMensajeCopia(
      copiado
        ? 'Lista copiada'
        : 'No se pudo copiar. Seleccioná el texto y copialo a mano'
    );
  };

  const hayCantidades =
    CANTIDADES_EN_LISTA_EFECTIVAS &&
    items.some((item) => describirCantidadItem(item) !== null);

  const total = items.length;
  const resumenGeneral = useMemo(() => resumenListaGeneral(items), [items]);
  const resumenCompra = useMemo(() => resumenListaCompra(items), [items]);
  const itemsCompra = useMemo(() => itemsListaCompra(items), [items]);
  const enCompra = vista === 'compra';
  const resumen = enCompra ? resumenCompra : resumenGeneral;
  const cantidadTengo = resumen.marcados;
  const cantidadPendientes = resumen.pendientes;
  const totalVista = resumen.total;
  const porcentajeProgreso = resumen.porcentaje;
  const compraCompleta = resumenCompra.total > 0 && resumenCompra.pendientes === 0;
  const marcarCompra = onToggleCompra ?? onToggleItem;

  const contextoPersonalizacion = personalizador?.contexto;
  const preparacionesElegidas = useMemo(
    () =>
      preparacionesElegidasDeLista(items, {
        enfoquesPlanificar,
        enfoquesCocinar,
        alimentosEnCasa,
        personalizacion: contextoPersonalizacion,
      }),
    [items, enfoquesPlanificar, enfoquesCocinar, alimentosEnCasa, contextoPersonalizacion]
  );
  const detalle = preparacionesElegidas.find((p) => p.codigo === detalleCodigo) ?? null;

  const { itemsPorCategoria, itemsNoReconocidos } = useMemo(() => {
    const mapa = new Map<CategoriaAlimento, ItemLista[]>();
    for (const cat of CATEGORIAS_ORDEN) {
      mapa.set(cat, []);
    }
    const noReconocidos: ItemLista[] = [];

    for (const item of items) {
      if (soloPendientes && item.estado === 'tengo') continue;

      if (!esAlimentoConocido(item.nombre)) {
        noReconocidos.push(item);
        continue;
      }

      const listaCat =
        item.categoria !== 'Sin clasificar'
          ? mapa.get(item.categoria)
          : undefined;
      if (listaCat) {
        listaCat.push(item);
      } else {
        noReconocidos.push(item);
      }
    }

    return { itemsPorCategoria: mapa, itemsNoReconocidos: noReconocidos };
  }, [items, soloPendientes]);

  const toggleGrupo = (categoria: string) => {
    setGruposPlegados((prev) => ({
      ...prev,
      [categoria]: !prev[categoria],
    }));
  };

  if (total === 0) {
    return (
      <section className="mm-enter space-y-6" aria-labelledby="lista-titulo">
        <h2
          id="lista-titulo"
          className="font-display text-2xl font-semibold text-[#1F4036]"
        >
          Mi lista
        </h2>
        <div className="rounded-2xl border border-[#1F4036]/15 bg-white p-6 text-center sm:p-8">
          <p className="text-base leading-relaxed text-[#4A5A4E]">
            Todavía no armaste ninguna lista de compras.
          </p>
          <button
            type="button"
            onClick={onIrInicio}
            className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#B4500F] px-6 py-3 text-sm font-bold text-white hover:bg-[#99420B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            Ir al Inicio
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mm-enter space-y-5" aria-labelledby="lista-titulo">
      <div className="space-y-1">
        <h2
          id="lista-titulo"
          className="font-display text-2xl font-semibold text-[#1F4036]"
        >
          Mi lista
        </h2>
        <p className="text-sm text-[#4A5A4E]">
          {enCompra
            ? 'Marcá cada alimento a medida que lo vas comprando.'
            : 'Tocá cada alimento para pasarlo de Comprar a Ya lo tengo.'}
        </p>
        {hayCantidades && (
          <p className="text-sm text-[#4A5A4E]">
            Cantidades para 1 persona por cada preparación elegida. Los pesos
            crudos, secos y cocidos se muestran por separado, sin convertir.
          </p>
        )}
      </div>

      {/* Selector de vista */}
      <div
        role="group"
        aria-label="Vista de la lista"
        className="grid grid-cols-2 gap-1 rounded-2xl bg-[#E6E8C8]/60 p-1"
      >
        <button
          type="button"
          onClick={() => setVista('general')}
          aria-pressed={!enCompra}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
            !enCompra
              ? 'bg-[#1F4036] text-[#F8F4E4]'
              : 'text-[#1F4036] hover:bg-white/70'
          }`}
        >
          <span>Vista general</span>
        </button>
        <button
          type="button"
          onClick={() => setVista('compra')}
          aria-pressed={enCompra}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
            enCompra
              ? 'bg-[#1F4036] text-[#F8F4E4]'
              : 'text-[#1F4036] hover:bg-white/70'
          }`}
        >
          <span>Lista de compras</span>
        </button>
      </div>

      {/* Resumen y barra de progreso */}
      <div className="rounded-2xl border border-[#1F4036]/15 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <span className="tabular-nums text-base font-bold text-[#782438]">
            {cantidadPendientes}{' '}
            {cantidadPendientes === 1 ? 'pendiente' : 'pendientes'}
          </span>
          <span
            data-testid="progreso-porcentaje"
            className="tabular-nums text-sm font-bold text-[#1F4036]"
          >
            {porcentajeProgreso} % completado
          </span>
        </div>

        <div
          className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#E6E8C8]"
          role="progressbar"
          aria-valuenow={cantidadTengo}
          aria-valuemin={0}
          aria-valuemax={totalVista}
          aria-valuetext={`${porcentajeProgreso} % completado, ${cantidadPendientes} ${cantidadPendientes === 1 ? 'pendiente' : 'pendientes'}`}
          aria-label={`Progreso de compras: ${cantidadTengo} de ${totalVista}`}
        >
          <div
            className="h-full rounded-full bg-[#1F4036] transition-[width] duration-200"
            style={{ width: `${porcentajeProgreso}%` }}
          />
        </div>

        {!enCompra && (
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#1F4036]/10 pt-3">
          <span
            id="switch-pendientes-label"
            className="text-sm font-bold text-[#1A2B26]"
          >
            Mostrar solo pendientes
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={soloPendientes}
            aria-labelledby="switch-pendientes-label"
            onClick={() => setSoloPendientes((prev) => !prev)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            <span
              aria-hidden="true"
              className={`relative inline-block h-6 w-11 rounded-full border transition-colors ${
                soloPendientes
                  ? 'border-[#1F4036] bg-[#1F4036]'
                  : 'border-[#4A5A4E] bg-[#F5F2E3]'
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${
                  soloPendientes
                    ? 'left-[1.375rem] bg-white'
                    : 'left-0.5 bg-[#4A5A4E]'
                }`}
              />
            </span>
          </button>
        </div>
        )}
      </div>

      <div aria-live="polite" aria-atomic="true" data-testid="aviso-compra-completa" className={compraCompleta && enCompra ? '' : 'sr-only'}>
        {compraCompleta && enCompra && (
          <p className="rounded-xl bg-[#F5F2E3] px-4 py-2.5 text-center text-sm font-bold text-[#1F4036]">
            Compra completa
          </p>
        )}
      </div>

      {/* UX-15. Solo en Vista general, debajo del progreso y antes de los grupos de alimentos. */}
      {!enCompra && preparacionesElegidas.length > 0 && (
        <PreparacionesElegidas
          preparaciones={preparacionesElegidas}
          personalizacion={contextoPersonalizacion}
          onAbrirDetalle={setDetalleCodigo}
        />
      )}

      {enCompra ? (
        itemsCompra.length === 0 ? (
          <div className="rounded-2xl border border-[#1F4036]/15 bg-white p-6 text-center text-sm font-bold text-[#1F4036]">
            No tenés alimentos para comprar. Ya tenés todo lo de tu lista.
          </div>
        ) : (
          <ul
            aria-label="Lista de compras"
            className="select-none overflow-hidden rounded-2xl border border-[#1F4036]/15"
          >
            {itemsCompra.map((item) => {
              const marcado = estaMarcadoEnCompra(item);
              const cantidad = CANTIDADES_EN_LISTA_EFECTIVAS
                ? describirCantidadItem(item)
                : null;
              return (
                <li
                  key={item.nombre}
                  data-estado={marcado ? 'comprado' : 'pendiente'}
                  className={`border-b last:border-b-0 ${
                    marcado
                      ? 'border-[#1F4036]/10 bg-[#F5F2E3]'
                      : 'border-white/20 bg-[#782438]'
                  }`}
                >
                  <label className="flex min-h-[56px] cursor-pointer items-center gap-3 px-4 py-3 transition-colors">
                    <input
                      type="checkbox"
                      checked={marcado}
                      onChange={() => marcarCompra(item.nombre)}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${
                        marcado
                          ? 'border-[#1F4036] bg-[#1F4036] text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#1F4036]'
                          : 'border-white bg-transparent text-transparent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                    </span>
                    <span
                      className={`min-w-0 flex-1 break-words text-sm font-bold ${
                        marcado
                          ? 'text-[#4A5A4E] line-through'
                          : 'text-white'
                      }`}
                    >
                      {item.nombre}
                    </span>
                    {cantidad && (
                      <span
                        className={`max-w-[11rem] shrink-0 text-right font-bold tabular-nums ${
                          cantidad.sinDatos ? 'text-xs' : 'text-sm'
                        } ${
                          marcado
                            ? 'text-[#4A5A4E] line-through'
                            : 'text-white'
                        }`}
                      >
                        {cantidad.texto}
                        {cantidad.parcial ? ' (parcial)' : ''}
                      </span>
                    )}
                  </label>
                </li>
              );
            })}
          </ul>
        )
      ) : soloPendientes && cantidadPendientes === 0 ? (
        <div className="rounded-2xl border border-[#1F4036]/15 bg-white p-6 text-center text-sm font-bold text-[#1F4036]">
          Ya tenés todos los alimentos de esta lista.
        </div>
      ) : (
        <div className="space-y-3">
          {CATEGORIAS_ORDEN.map((categoria) => {
            const itemsCategoria = itemsPorCategoria.get(categoria) ?? [];
            if (itemsCategoria.length === 0) return null;
            const plegado = Boolean(gruposPlegados[categoria]);

            return (
              <div
                key={categoria}
                className="overflow-hidden rounded-2xl border border-[#1F4036]/15 bg-white"
              >
                <button
                  type="button"
                  onClick={() => toggleGrupo(categoria)}
                  aria-expanded={!plegado}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FBE9C0]/30 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1F4036]"
                >
                  <span className="font-display text-lg font-semibold text-[#782438]">
                    {categoria}
                  </span>
                  <span className="flex items-center gap-2 text-xs font-bold text-[#4A5A4E]">
                    <span className="tabular-nums">
                      {itemsCategoria.length}
                    </span>
                    {plegado ? (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                </button>

                {!plegado && (
                  <ul className="select-none border-t border-[#1F4036]/10">
                    {itemsCategoria.map((item) => {
                      const esComprar = item.estado === 'comprar';
                      const info = obtenerAlimentoInfo(item.nombre);
                      const cantidad = CANTIDADES_EN_LISTA_EFECTIVAS
                        ? describirCantidadItem(item)
                        : null;
                      const insignia = (
                        <span
                          className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${
                            esComprar
                              ? 'bg-white text-[#782438]'
                              : 'bg-white text-[#4A5A4E]'
                          }`}
                        >
                          {esComprar ? 'Comprar' : 'Ya lo tengo'}
                        </span>
                      );
                      return (
                        <li
                          key={item.nombre}
                          data-estado={esComprar ? 'pendiente' : 'comprado'}
                          className={`border-b last:border-b-0 ${
                            esComprar
                              ? 'border-white/20 bg-[#782438]'
                              : 'border-[#1F4036]/10 bg-[#F5F2E3]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onToggleItem(item.nombre)}
                            aria-pressed={!esComprar}
                            className={`flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] ${
                              esComprar
                                ? 'text-white focus-visible:outline-white'
                                : 'text-[#4A5A4E] focus-visible:outline-[#1F4036]'
                            }`}
                          >
                            <div className="flex min-w-0 flex-1 items-start gap-3">
                              <span
                                className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${
                                  esComprar
                                    ? 'border-white bg-transparent text-transparent'
                                    : 'border-[#1F4036] bg-[#1F4036] text-white'
                                }`}
                                aria-hidden="true"
                              >
                                <Check className="h-4 w-4" />
                              </span>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`text-sm font-bold ${
                                      esComprar
                                        ? 'text-white'
                                        : 'line-through text-[#4A5A4E]'
                                    }`}
                                  >
                                    {item.nombre}
                                  </span>
                                </div>

                                {item.comidas.length > 0 && (
                                  <div className="mt-1 flex flex-wrap gap-1.5">
                                    {item.comidas.map((comida) => (
                                      <span
                                        key={comida}
                                        className={`rounded-md px-1.5 py-0.5 text-xs font-bold ${
                                          esComprar
                                            ? 'bg-white text-[#782438]'
                                            : 'bg-white text-[#4A5A4E]'
                                        }`}
                                      >
                                        {comida}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {cantidad?.aclaracion && (
                                  <p
                                    className={`mt-1 text-xs font-bold ${
                                      esComprar ? 'text-white' : 'text-[#4A5A4E]'
                                    }`}
                                  >
                                    {cantidad.aclaracion}
                                  </p>
                                )}
                              </div>
                            </div>

                            {cantidad ? (
                              <div className="flex shrink-0 flex-col items-end gap-1.5 text-right">
                                <span
                                  className={`max-w-[11rem] font-bold tabular-nums ${
                                    cantidad.sinDatos ? 'text-xs' : 'text-sm'
                                  } ${
                                    esComprar
                                      ? 'text-white'
                                      : 'text-[#4A5A4E] line-through'
                                  }`}
                                >
                                  {cantidad.texto}
                                  {cantidad.parcial ? ' (parcial)' : ''}
                                </span>
                                {insignia}
                              </div>
                            ) : (
                              insignia
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}

          {itemsNoReconocidos.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-sm leading-relaxed text-[#4A5A4E]">
                Estos alimentos ya no figuran en el catálogo. Quedan en tu lista
                hasta que los quites.
              </p>

              <div className="overflow-hidden rounded-2xl border border-[#1F4036]/15 bg-white">
                <button
                  type="button"
                  onClick={() => toggleGrupo(GRUPO_NO_RECONOCIDOS)}
                  aria-expanded={!Boolean(gruposPlegados[GRUPO_NO_RECONOCIDOS])}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FBE9C0]/30 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1F4036]"
                >
                  <span className="font-display text-lg font-semibold text-[#782438]">
                    {GRUPO_NO_RECONOCIDOS}
                  </span>
                  <span className="flex items-center gap-2 text-xs font-bold text-[#4A5A4E]">
                    <span className="tabular-nums">
                      {itemsNoReconocidos.length}
                    </span>
                    {gruposPlegados[GRUPO_NO_RECONOCIDOS] ? (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                </button>

                {!gruposPlegados[GRUPO_NO_RECONOCIDOS] && (
                  <ul className="select-none border-t border-[#1F4036]/10">
                    {itemsNoReconocidos.map((item) => {
                      const esComprar = item.estado === 'comprar';
                      return (
                        <li
                          key={item.nombre}
                          data-estado={esComprar ? 'pendiente' : 'comprado'}
                          className={`flex items-stretch justify-between gap-2 border-b transition-colors last:border-b-0 ${
                            esComprar
                              ? 'border-white/20 bg-[#782438] text-white'
                              : 'border-[#1F4036]/10 bg-[#F5F2E3] text-[#4A5A4E]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onToggleItem(item.nombre)}
                            aria-pressed={!esComprar}
                            className={`flex min-h-[56px] min-w-0 flex-1 items-center justify-between gap-2 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] ${
                              esComprar
                                ? 'focus-visible:outline-white'
                                : 'focus-visible:outline-[#1F4036]'
                            }`}
                          >
                            <div className="flex min-w-0 flex-1 items-start gap-3">
                              <span
                                className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${
                                  esComprar
                                    ? 'border-white bg-transparent text-transparent'
                                    : 'border-[#1F4036] bg-[#1F4036] text-white'
                                }`}
                                aria-hidden="true"
                              >
                                <Check className="h-4 w-4" />
                              </span>

                              <div className="min-w-0 flex-1">
                                <span
                                  className={`block break-words text-sm font-bold ${
                                    esComprar
                                      ? 'text-white'
                                      : 'line-through text-[#4A5A4E]'
                                  }`}
                                >
                                  {item.nombre}
                                </span>

                                {item.comidas.length > 0 && (
                                  <div className="mt-1 flex flex-wrap gap-1.5">
                                    {item.comidas.map((comida) => (
                                      <span
                                        key={comida}
                                        className={`rounded-md px-1.5 py-0.5 text-xs font-bold ${
                                          esComprar
                                            ? 'bg-white text-[#782438]'
                                            : 'bg-white text-[#4A5A4E]'
                                        }`}
                                      >
                                        {comida}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                            <span
                              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${
                                esComprar
                                  ? 'bg-white text-[#782438]'
                                  : 'bg-white text-[#4A5A4E]'
                              }`}
                            >
                              {esComprar ? 'Comprar' : 'Ya lo tengo'}
                            </span>
                          </button>

                          <div className="flex shrink-0 items-center pr-3">
                            <button
                              type="button"
                              onClick={() => onQuitarItem(item.nombre)}
                              aria-label={`Quitar ${item.nombre} de la lista`}
                              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#782438]/40 bg-white px-3 py-2 text-xs font-bold text-[#782438] hover:bg-[#FBE9C0]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                            >
                              Quitar
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Acciones de la lista */}
      {MOSTRAR_COPIAR_PENDIENTES && (
        <div className="space-y-2 pt-2">
          <button
            type="button"
            onClick={handleCopiarPendientes}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#1F4036]/25 bg-white px-5 py-2.5 text-sm font-bold text-[#1F4036] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] sm:w-auto"
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            <span>Copiar pendientes</span>
          </button>
          <p
            role="status"
            aria-live="polite"
            className="text-xs font-bold text-[#1F4036]"
          >
            {mensajeCopia}
          </p>
        </div>
      )}

      <div className="space-y-2 pt-2">
        {onSolicitarBorrarLista && items.length > 0 && (
          <button
            type="button"
            onClick={onSolicitarBorrarLista}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#782438]/40 bg-white px-5 py-2.5 text-sm font-bold text-[#782438] hover:bg-[#782438]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] sm:w-auto"
          >
            <span>Borrar lista de compras</span>
          </button>
        )}
        <button
          type="button"
          onClick={onArmarOtraLista}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1F4036] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#183229] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Armar otra lista</span>
        </button>
      </div>

      {/* UX-15. Reutiliza el panel de detalle. No tiene botón de selección, así que consultarlo no vuelve a sumar la preparación a la lista. */}
      <PanelDetallePreparacion
        preparacion={detalle?.preparacion ?? null}
        enfoques={detalle?.enfoques ?? []}
        modo="planificar"
        personalizador={personalizador}
        onClose={() => setDetalleCodigo(null)}
      />
    </section>
  );
}

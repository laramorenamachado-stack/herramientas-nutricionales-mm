import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { formatearCantidad } from '../lib/cantidades';
import { ACLARACION_NUTRICION, formatearEnergia, formatearMacro } from '../lib/formatoNutricion';
import {
  buscarEnCatalogo,
  sugerirAlternativas,
  vistaPreviaSustitucion,
} from '../lib/alternativasSustitucion';
import { evaluarPreparacion } from '../lib/etiquetas';
import { obtenerCatalogoActivo } from '../data/catalogoRevision';
import {
  buscarProducto,
  interpretarNumero,
  unidadBaseProducto,
  type ProductoPersonal,
} from '../lib/misProductos';
import {
  nutrienteCompleto,
  type NutrienteClave,
  type ResultadoNutricion,
} from '../lib/nutricion';
import {
  codigosQueUsanProducto,
  sustitucionesDeCodigo,
  unidadesPermitidas,
  type ContextoPersonalizacion,
  type DestinoSustitucion,
  type SustitucionPersonalizada,
} from '../lib/personalizacion';
import type { Enfoque, Preparacion, UnidadCantidad } from '../types';
import { FormularioProducto, type DatosProducto } from './FormularioProducto';

export interface PersonalizadorControl {
  contexto: ContextoPersonalizacion;
  onGuardarSustitucion: (sustitucion: SustitucionPersonalizada) => void;
  onQuitarSustitucion: (codigo: string, original: string) => void;
  onRestablecer: (codigo: string) => void;
  // Devuelve el producto guardado, para poder usarlo enseguida.
  onGuardarProducto: (datos: DatosProducto, idEdicion?: string) => ProductoPersonal;
  onEliminarProducto: (id: string) => void;
}

interface PersonalizarIngredientesProps {
  preparacion: Preparacion;
  enfoques: Enfoque[];
  control: PersonalizadorControl;
  onCerrar: () => void;
  // Solo para pruebas: abre la hoja en una vista distinta de la lista de ingredientes.
  vistaInicial?: VistaPersonalizador;
}

// Orden de prioridad: cargar un producto del supermercado, productos guardados, alternativas validadas (solo si hay) y búsqueda en el catálogo.
type Pestana = 'nuevo' | 'mio' | 'sugeridas' | 'catalogo';

export type VistaPersonalizador =
  | { tipo: 'ingredientes' }
  | { tipo: 'elegir'; original: string; pestana: Pestana }
  | { tipo: 'confirmar'; original: string; destino: DestinoSustitucion; vuelta: Pestana }
  | { tipo: 'productos' }
  | {
      tipo: 'formulario';
      original: string | null;
      editando: string | null;
      vuelta: 'elegir' | 'productos';
    };

const SELECTOR_ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const BOTON_SECUNDARIO =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#1F4036]/30 bg-white px-4 py-2 text-sm font-bold text-[#1F4036] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]';
const BOTON_PRINCIPAL =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1F4036] px-6 py-3 text-sm font-bold text-white hover:bg-[#17332A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] disabled:cursor-not-allowed disabled:opacity-50';
const BOTON_PELIGRO =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#782438]/40 bg-white px-4 py-2 text-sm font-bold text-[#782438] hover:bg-[#782438]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]';

export const AVISO_SIN_EQUIVALENCIA =
  'Un alimento distinto no es equivalente al original en lo nutricional ni en lo culinario. La cantidad aprobada se conserva como punto de partida y no se ajusta por cocción ni por rendimiento.';

const NUTRIENTES: Array<{ clave: NutrienteClave; texto: string; unidad: string }> = [
  { clave: 'energia_kcal', texto: 'Energía', unidad: 'kcal' },
  { clave: 'proteinas_g', texto: 'Proteínas', unidad: 'g' },
  { clave: 'hidratos_g', texto: 'Hidratos', unidad: 'g' },
  { clave: 'grasas_g', texto: 'Grasas', unidad: 'g' },
];

const formatear = (v: number) => String(v).replace('.', ',');

function textoNutriente(n: ResultadoNutricion, clave: NutrienteClave, unidad: string): string {
  const valor = n.valores[clave];
  if (valor === null || valor === undefined) return 'sin dato';
  const completo = nutrienteCompleto(n, clave);
  // V6.1.2. Un subtotal de hidratos de carbono no se informa.
  if (clave === 'hidratos_g' && !completo) return 'sin total';
  // UX-11. Sin símbolo de aproximación. Energía sin decimales y el resto con un decimal. El redondeo es solo visual.
  const texto = clave === 'energia_kcal' ? formatearEnergia(valor) : formatearMacro(valor);
  return completo ? `${texto} ${unidad}` : `${texto} ${unidad} (parcial)`;
}

function resumenProducto(p: ProductoPersonal): string {
  const base =
    p.base === 'porcion'
      ? `porción de ${formatear(p.porcion?.cantidad ?? 0)} ${p.porcion?.unidad ?? 'g'}`
      : p.base === 'por100ml'
        ? '100 ml'
        : '100 g';
  const partes = [
    p.energia_kcal !== null ? `${formatear(p.energia_kcal)} kcal` : null,
    p.proteinas_g !== null ? `${formatear(p.proteinas_g)} g prot.` : null,
    p.hidratos_g !== null ? `${formatear(p.hidratos_g)} g hidr.` : null,
    p.fibra_g !== undefined && p.fibra_g !== null ? `${formatear(p.fibra_g)} g fibra` : null,
    p.grasas_g !== null ? `${formatear(p.grasas_g)} g grasas` : null,
  ].filter((x): x is string => x !== null);
  return partes.length > 0 ? `Por ${base}: ${partes.join(', ')}` : 'Sin datos nutricionales';
}

function nombreDestino(destino: DestinoSustitucion, productos: ReadonlyArray<ProductoPersonal>): string {
  if (destino.tipo === 'catalogo') return destino.alimento;
  return buscarProducto(productos, destino.id)?.nombre ?? 'Producto eliminado';
}

export function PersonalizarIngredientes({
  preparacion,
  enfoques,
  control,
  onCerrar,
  vistaInicial,
}: PersonalizarIngredientesProps) {
  const [vista, setVista] = useState<VistaPersonalizador>(vistaInicial ?? { tipo: 'ingredientes' });
  const [busqueda, setBusqueda] = useState('');
  const [modoCantidad, setModoCantidad] = useState<'mantener' | 'ajustar'>('mantener');
  const [cantidadTexto, setCantidadTexto] = useState('');
  const [unidadElegida, setUnidadElegida] = useState<UnidadCantidad>('g');
  const [productoAEliminar, setProductoAEliminar] = useState<string | null>(null);
  const [anuncio, setAnuncio] = useState('');
  const dialogoRef = useRef<HTMLDivElement>(null);
  // UX-09. Cada vista de la hoja se abre desde el inicio, con desplazamiento interno propio.
  const contenidoRef = useRef<HTMLDivElement>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const idTitulo = useId();
  const idBusqueda = useId();
  const idCantidad = useId();

  const { contexto } = control;
  const codigo = preparacion.codigo;

  const base = useMemo(() => evaluarPreparacion(preparacion, enfoques), [preparacion, enfoques]);
  const conPersonalizacion = useMemo(
    () => evaluarPreparacion(preparacion, enfoques, contexto),
    [preparacion, enfoques, contexto]
  );
  const propias = sustitucionesDeCodigo(contexto, codigo);

  // El foco va al título de cada vista y regresa al botón de origen al cerrar.
  useEffect(() => {
    const origen = document.activeElement as HTMLElement | null;
    return () => {
      if (origen && origen.isConnected) origen.focus();
    };
  }, []);
  const claveVista = JSON.stringify(vista);
  useEffect(() => {
    if (contenidoRef.current) contenidoRef.current.scrollTop = 0;
    tituloRef.current?.focus({ preventScroll: true });
  }, [claveVista]);

  const volverAtras = () => {
    setProductoAEliminar(null);
    if (vista.tipo === 'ingredientes') {
      onCerrar();
    } else if (vista.tipo === 'elegir') {
      setVista({ tipo: 'ingredientes' });
    } else if (vista.tipo === 'confirmar') {
      setVista({ tipo: 'elegir', original: vista.original, pestana: vista.vuelta });
    } else if (vista.tipo === 'productos') {
      setVista({ tipo: 'ingredientes' });
    } else if (vista.vuelta === 'elegir' && vista.original) {
      setVista({
        tipo: 'elegir',
        original: vista.original,
        pestana: vista.editando !== null || contexto.productos.length > 0 ? 'mio' : 'nuevo',
      });
    } else {
      setVista({ tipo: 'productos' });
    }
  };

  const alTeclear = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // El panel de detalle escucha el teclado en toda la ventana. Esta ventana atiende el suyo y no lo deja pasar.
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      volverAtras();
      return;
    }
    if (e.key === 'Tab' && dialogoRef.current) {
      const enfocables = Array.from(
        dialogoRef.current.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES)
      );
      if (enfocables.length === 0) {
        e.preventDefault();
        return;
      }
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      const activo = document.activeElement as HTMLElement | null;
      if (e.shiftKey && (activo === primero || activo === dialogoRef.current || activo === tituloRef.current)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && activo === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    }
  };

  const filaDe = (nombre: string) => base.ingredientesEfectivos.find((i) => i.alimento === nombre);

  const abrirEleccion = (original: string) => {
    setBusqueda('');
    setProductoAEliminar(null);
    // Con productos guardados se abre esa pestaña. Sin ellos, la carga de un producto nuevo.
    setVista({ tipo: 'elegir', original, pestana: contexto.productos.length > 0 ? 'mio' : 'nuevo' });
  };

  const abrirConfirmacion = (
    original: string,
    destino: DestinoSustitucion,
    vuelta: Pestana
  ) => {
    const previa = sustitucionesDeCodigo(contexto, codigo).find((s) => s.original === original);
    const fila = filaDe(original);
    const permitidas = unidadesPermitidas(destino, contexto.productos);
    const mantenerPosible = Boolean(fila && permitidas.includes(fila.unidad));
    if (previa?.cantidad !== undefined && previa.unidad !== undefined) {
      setModoCantidad('ajustar');
      setCantidadTexto(formatear(previa.cantidad));
      setUnidadElegida(permitidas.includes(previa.unidad) ? previa.unidad : permitidas[0] ?? 'g');
    } else if (mantenerPosible) {
      setModoCantidad('mantener');
      setCantidadTexto('');
      setUnidadElegida(fila?.unidad ?? 'g');
    } else {
      setModoCantidad('ajustar');
      setCantidadTexto('');
      setUnidadElegida(permitidas[0] ?? 'g');
    }
    setVista({ tipo: 'confirmar', original, destino, vuelta });
  };

  const guardarProducto = (datos: DatosProducto) => {
    if (vista.tipo !== 'formulario') return;
    const guardado = control.onGuardarProducto(datos, vista.editando ?? undefined);
    setAnuncio(`Producto ${guardado.nombre} guardado.`);
    if (vista.editando === null && vista.vuelta === 'elegir' && vista.original) {
      abrirConfirmacion(vista.original, { tipo: 'mio', id: guardado.id }, 'mio');
    } else if (vista.vuelta === 'elegir' && vista.original) {
      setVista({ tipo: 'elegir', original: vista.original, pestana: 'mio' });
    } else {
      setVista({ tipo: 'productos' });
    }
  };

  const eliminarProducto = (id: string) => {
    const producto = buscarProducto(contexto.productos, id);
    control.onEliminarProducto(id);
    setProductoAEliminar(null);
    setAnuncio(`Producto ${producto?.nombre ?? ''} eliminado.`);
  };

  const encabezado = (titulo: string, subtitulo?: string) => (
    <div className="space-y-1">
      <h3
        id={idTitulo}
        ref={tituloRef}
        tabIndex={-1}
        className="font-display text-xl font-semibold leading-snug text-[#1F4036] focus:outline-none"
      >
        {titulo}
      </h3>
      {subtitulo && <p className="text-sm leading-relaxed text-[#4A5A4E]">{subtitulo}</p>}
    </div>
  );

  // ---------- Vista: lista de ingredientes ----------
  const vistaIngredientes = () => (
    <div className="space-y-5">
      {encabezado(
        'Personalizar ingredientes',
        `${preparacion.nombre}. Elegí el ingrediente que querés cambiar. Es opcional y se guarda en este dispositivo.`
      )}

      <ul className="divide-y divide-[#1F4036]/10 rounded-2xl border border-[#1F4036]/15 bg-white">
        {base.alimentosEfectivos.map((nombre) => {
          const fila = filaDe(nombre);
          const sust = propias.find((s) => s.original === nombre);
          const aplicada = conPersonalizacion.sustitucionesAplicadas.find(
            (a) => a.sustitucion.original === nombre
          );
          return (
            <li key={nombre} className="space-y-2 px-4 py-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-[#1A2B26]">
                    {aplicada ? (
                      <>
                        <del className="text-[#782438]">{nombre}</del>
                        <span aria-hidden="true">{' → '}</span>
                        <span className="sr-only"> reemplazado por </span>
                        <span className="text-[#1F4036]">{aplicada.nombreDestino}</span>
                      </>
                    ) : (
                      nombre
                    )}
                  </p>
                  {fila && !aplicada && (
                    <p className="text-xs text-[#4A5A4E]">
                      {formatearCantidad(fila.cantidad, fila.unidad, fila.alimento)}
                    </p>
                  )}
                  {aplicada && (
                    <p className="text-xs text-[#4A5A4E]">
                      {aplicada.cantidadPorDefinir
                        ? 'Cantidad por definir'
                        : (() => {
                            const nueva = conPersonalizacion.ingredientesEfectivos.find(
                              (i) => i.alimento === aplicada.nombreDestino
                            );
                            return nueva
                              ? formatearCantidad(nueva.cantidad, nueva.unidad, nueva.alimento)
                              : 'Cantidad por definir';
                          })()}
                      {aplicada.cantidadExplicita ? ' (ajustada por vos)' : ''}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => abrirEleccion(nombre)}
                    className={BOTON_SECUNDARIO}
                    aria-label={`${sust ? 'Cambiar de nuevo' : 'Cambiar'} ${nombre}`}
                  >
                    {sust ? 'Cambiar de nuevo' : 'Cambiar'}
                  </button>
                  {sust && (
                    <button
                      type="button"
                      onClick={() => {
                        control.onQuitarSustitucion(codigo, nombre);
                        setAnuncio(`Se restauró ${nombre}.`);
                      }}
                      className={BOTON_SECUNDARIO}
                      aria-label={`Quitar el cambio de ${nombre}`}
                    >
                      Quitar cambio
                    </button>
                  )}
                </div>
              </div>
              {aplicada?.sinComposicion && (
                <p className="text-xs leading-snug text-[#4A5A4E]">
                  No hay datos de composición de este alimento en ese estado: queda sin dato en la
                  información nutricional.
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {conPersonalizacion.sustitucionesInactivas.length > 0 && (
        <div className="space-y-1 rounded-xl border border-dotted border-[#B4500F] bg-[#FBE9C0]/45 p-3 text-sm leading-snug text-[#1A2B26]">
          <p className="font-bold">Cambios guardados que hoy no se aplican</p>
          <ul className="list-disc space-y-0.5 pl-5">
            {conPersonalizacion.sustitucionesInactivas.map(({ sustitucion, motivo }) => (
              <li key={sustitucion.original}>
                {sustitucion.original}:{' '}
                {motivo === 'producto_inexistente'
                  ? 'el producto ya no existe.'
                  : motivo === 'destino_repetido'
                    ? 'el alimento nuevo ya está en la preparación.'
                    : motivo === 'sin_cambio'
                      ? 'el alimento nuevo es el mismo.'
                      : 'ese ingrediente no está con los enfoques elegidos.'}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => setVista({ tipo: 'productos' })}
          className={BOTON_SECUNDARIO}
        >
          Mis productos guardados ({contexto.productos.length})
        </button>
        {propias.length > 0 && (
          <button
            type="button"
            onClick={() => {
              control.onRestablecer(codigo);
              setAnuncio('Se restableció la preparación original.');
            }}
            className={BOTON_PELIGRO}
          >
            Restablecer preparación original
          </button>
        )}
      </div>
    </div>
  );

  // ---------- Lista de Mis productos (gestión y elección) ----------
  const listaProductos = (original: string | null) => (
    <div className="space-y-3">
      {contexto.productos.length === 0 ? (
        <p className="rounded-xl border border-[#1F4036]/15 bg-white p-4 text-sm leading-relaxed text-[#4A5A4E]">
          Todavía no guardaste productos. Los que cargues quedan en este dispositivo y los podés
          reutilizar en cualquier preparación.
        </p>
      ) : (
        <ul className="space-y-2">
          {contexto.productos.map((p) => {
            const sustitucionesDelProducto = contexto.sustituciones.filter(
              (s) => s.destino.tipo === 'mio' && s.destino.id === p.id
            );
            const usadoPor = sustitucionesDelProducto.length;
            // V6.1.1. Nombres de las preparaciones personalizadas que usan este producto.
            const preparacionesAfectadas = codigosQueUsanProducto(contexto.sustituciones, p.id).map((cod) => {
              const prep = obtenerCatalogoActivo().find((x) => x.codigo === cod);
              return prep ? prep.nombre : cod;
            });
            const confirmando = productoAEliminar === p.id;
            return (
              <li key={p.id} className="space-y-2 rounded-2xl border border-[#1F4036]/15 bg-white p-3 text-sm">
                <div>
                  <p className="font-bold text-[#1A2B26]">
                    {p.nombre}
                    {p.marca ? <span className="font-normal text-[#4A5A4E]"> · {p.marca}</span> : null}
                  </p>
                  <p className="text-xs leading-snug text-[#4A5A4E]">{resumenProducto(p)}</p>
                  <p className="text-xs leading-snug text-[#4A5A4E]">{p.categoria}</p>
                </div>
                {confirmando ? (
                  <div role="alert" className="space-y-2 rounded-xl bg-[#782438]/10 p-3">
                    <p className="text-sm font-bold text-[#782438]" data-testid="confirmar-eliminar-producto">
                      ¿Eliminar {p.nombre}?
                      {usadoPor > 0
                        ? ` Se usa en ${preparacionesAfectadas.length} ${preparacionesAfectadas.length === 1 ? 'preparación personalizada' : 'preparaciones personalizadas'}. Si lo eliminás, vuelven al ingrediente original.`
                        : ' No se usa en ninguna preparación.'}
                    </p>
                    {preparacionesAfectadas.length > 0 && (
                      <ul
                        data-testid="preparaciones-afectadas"
                        className="list-disc space-y-0.5 pl-5 text-sm text-[#1A2B26]"
                      >
                        {preparacionesAfectadas.map((nombre) => (
                          <li key={nombre}>{nombre}</li>
                        ))}
                      </ul>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => eliminarProducto(p.id)} className={BOTON_PELIGRO}>
                        Sí, eliminar producto
                      </button>
                      <button type="button" onClick={() => setProductoAEliminar(null)} className={BOTON_SECUNDARIO}>
                        No, conservar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {original && (
                      <button
                        type="button"
                        onClick={() => abrirConfirmacion(original, { tipo: 'mio', id: p.id }, 'mio')}
                        className={BOTON_PRINCIPAL}
                        aria-label={`Usar ${p.nombre}`}
                      >
                        Usar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setVista({
                          tipo: 'formulario',
                          original,
                          editando: p.id,
                          vuelta: original ? 'elegir' : 'productos',
                        })
                      }
                      className={BOTON_SECUNDARIO}
                      aria-label={`Editar ${p.nombre}`}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProductoAEliminar(p.id)}
                      className={BOTON_PELIGRO}
                      aria-label={`Eliminar producto personalizado ${p.nombre}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <button
        type="button"
        onClick={() =>
          setVista({
            tipo: 'formulario',
            original,
            editando: null,
            vuelta: original ? 'elegir' : 'productos',
          })
        }
        className={BOTON_PRINCIPAL + ' w-full'}
      >
        Cargar un producto del supermercado
      </button>
    </div>
  );

  // ---------- Vista: elegir reemplazo ----------
  const vistaElegir = (original: string, pestanaPedida: Pestana) => {
    const fila = filaDe(original);
    // Las alternativas sugeridas solo existen si hay reemplazos validados para esta preparación. Si no, la pestaña no se ofrece.
    const sugeridas = sugerirAlternativas(preparacion, enfoques, contexto, original, base.alimentosEfectivos);
    const pestana: Pestana = pestanaPedida === 'sugeridas' && sugeridas.length === 0 ? 'nuevo' : pestanaPedida;
    const resultados = pestana === 'catalogo'
      ? buscarEnCatalogo(busqueda, preparacion, enfoques, contexto, original, base.alimentosEfectivos)
      : [];
    const pestanas: Array<{ id: Pestana; texto: string }> = [
      { id: 'nuevo', texto: 'Cargar un producto del supermercado' },
      { id: 'mio', texto: `Mis productos guardados (${contexto.productos.length})` },
      ...(sugeridas.length > 0 ? [{ id: 'sugeridas' as const, texto: 'Alternativas sugeridas' }] : []),
      { id: 'catalogo', texto: 'Buscar otro alimento en el catálogo' },
    ];
    const cambiarPestana = (id: Pestana) => setVista({ tipo: 'elegir', original, pestana: id });
    const alTeclearPestana = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const destino = (idx + (e.key === 'ArrowRight' ? 1 : pestanas.length - 1)) % pestanas.length;
      cambiarPestana(pestanas[destino].id);
      window.setTimeout(() => {
        dialogoRef.current?.querySelector<HTMLElement>(`[data-pestana="${pestanas[destino].id}"]`)?.focus();
      }, 0);
    };
    return (
      <div className="space-y-4">
        {encabezado(
          `Reemplazar ${original}`,
          fila
            ? `Cantidad actual: ${formatearCantidad(fila.cantidad, fila.unidad, fila.alimento)} para 1 persona.`
            : undefined
        )}

        <div role="tablist" aria-label="Cómo elegir el reemplazo" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {pestanas.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              id={`${idTitulo}-tab-${p.id}`}
              data-pestana={p.id}
              aria-selected={pestana === p.id}
              aria-controls={`${idTitulo}-panel`}
              tabIndex={pestana === p.id ? 0 : -1}
              onClick={() => cambiarPestana(p.id)}
              onKeyDown={(e) => alTeclearPestana(e, idx)}
              className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
                pestana === p.id
                  ? 'border-[#1F4036] bg-[#1F4036] text-white'
                  : 'border-[#1F4036]/30 bg-white text-[#1F4036] hover:bg-[#E6E8C8]/60'
              }`}
            >
              {p.texto}
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          id={`${idTitulo}-panel`}
          aria-labelledby={`${idTitulo}-tab-${pestana}`}
          className="space-y-3"
        >
          <p className="text-xs leading-relaxed text-[#4A5A4E]">{AVISO_SIN_EQUIVALENCIA}</p>

          {pestana === 'nuevo' && (
            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-[#1A2B26]">
                Usá el producto que comprás. Copiá los datos de la tabla nutricional del envase y
                elegí cuánto vas a usar en la preparación. El producto queda guardado en este
                dispositivo y lo podés reutilizar.
              </p>
              <button
                type="button"
                onClick={() =>
                  setVista({ tipo: 'formulario', original, editando: null, vuelta: 'elegir' })
                }
                className={BOTON_PRINCIPAL + ' w-full'}
              >
                Cargar un producto del supermercado
              </button>
            </div>
          )}

          {pestana === 'sugeridas' && sugeridas.length > 0 && (
            (
              <ul className="space-y-2">
                {sugeridas.map((a) => (
                  <li key={a.alimento}>
                    <button
                      type="button"
                      onClick={() => abrirConfirmacion(original, { tipo: 'catalogo', alimento: a.alimento }, 'sugeridas')}
                      className="flex min-h-[48px] w-full flex-col items-start gap-0.5 rounded-xl border border-[#1F4036]/20 bg-white px-4 py-2 text-left text-sm hover:bg-[#E6E8C8]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                    >
                      <span className="font-bold text-[#1A2B26]">{a.alimento}</span>
                      <span className="text-xs text-[#4A5A4E]">
                        {a.origen === 'variante' ? 'Reemplazo que ya usa la aplicación en esta preparación' : 'Reemplazo validado para esta preparación'}
                        {enfoques.length > 0 && !a.conservaEnfoques ? ' · cambia tu enfoque' : ''}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          )}

          {pestana === 'catalogo' && (
            <div className="space-y-3">
              <div>
                <label htmlFor={idBusqueda} className="block text-sm font-bold text-[#1F4036]">
                  Buscar un alimento
                </label>
                <input
                  id={idBusqueda}
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Por ejemplo, ricota"
                  autoComplete="off"
                  className="mt-1 block min-h-[44px] w-full rounded-xl border border-[#1F4036]/25 bg-white px-3 py-2 text-base text-[#1A2B26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                />
              </div>
              {busqueda.trim().length < 2 ? (
                <p className="text-sm text-[#4A5A4E]">Escribí al menos 2 letras.</p>
              ) : resultados.length === 0 ? (
                <p className="text-sm text-[#4A5A4E]">No hay alimentos con ese nombre en el catálogo.</p>
              ) : (
                <ul className="space-y-2" aria-label="Resultados de la búsqueda">
                  {resultados.map((r) => (
                    <li key={r.alimento}>
                      <button
                        type="button"
                        onClick={() => abrirConfirmacion(original, { tipo: 'catalogo', alimento: r.alimento }, 'catalogo')}
                        className="flex min-h-[48px] w-full flex-col items-start gap-0.5 rounded-xl border border-[#1F4036]/20 bg-white px-4 py-2 text-left text-sm hover:bg-[#E6E8C8]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                      >
                        <span className="font-bold text-[#1A2B26]">{r.alimento}</span>
                        {enfoques.length > 0 && !r.conservaEnfoques && (
                          <span className="text-xs text-[#4A5A4E]">Cambia tu enfoque</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {pestana === 'mio' && listaProductos(original)}
        </div>
      </div>
    );
  };

  // ---------- Vista: confirmar ----------
  const vistaConfirmar = (
    original: string,
    destino: DestinoSustitucion,
    vuelta: Pestana
  ) => {
    void vuelta;
    const fila = filaDe(original);
    const permitidas = unidadesPermitidas(destino, contexto.productos);
    const mantenerPosible = Boolean(fila && permitidas.includes(fila.unidad));
    const nombre = nombreDestino(destino, contexto.productos);
    const producto = destino.tipo === 'mio' ? buscarProducto(contexto.productos, destino.id) : undefined;

    const numero = interpretarNumero(cantidadTexto);
    const ajusta = modoCantidad === 'ajustar' || !mantenerPosible;
    let errorCantidad: string | null = null;
    if (ajusta) {
      if ('error' in numero) errorCantidad = numero.error;
      else if (numero.valor === null || numero.valor <= 0) errorCantidad = 'Escribí una cantidad mayor que 0.';
      else if (numero.valor > 5000) errorCantidad = 'La cantidad no puede superar 5000.';
    }

    const tentativa: SustitucionPersonalizada = {
      codigo,
      original,
      destino,
      ...(ajusta && !errorCantidad && !('error' in numero) && numero.valor !== null
        ? { cantidad: numero.valor, unidad: unidadElegida }
        : {}),
    };
    const previa = vistaPreviaSustitucion(preparacion, enfoques, contexto, tentativa);
    const empeora = previa.empeoran.length > 0;
    const puedeAplicar = !errorCantidad && previa.aplicada;

    return (
      <div className="space-y-5">
        {encabezado(
          `${original} por ${nombre}`,
          producto
            ? `${resumenProducto(producto)}. Valores escritos por vos.`
            : 'Alimento del catálogo.'
        )}

        <fieldset className="space-y-2">
          <legend className="text-sm font-bold text-[#1F4036]">Cantidad para 1 persona</legend>
          {mantenerPosible && fila ? (
            <label className="flex min-h-[44px] items-center gap-3 rounded-xl border border-[#1F4036]/15 bg-white px-3 py-2 text-sm">
              <input
                type="radio"
                name={`${idCantidad}-modo`}
                checked={modoCantidad === 'mantener'}
                onChange={() => setModoCantidad('mantener')}
                className="h-5 w-5 accent-[#1F4036]"
              />
              <span>
                Mantener la cantidad aprobada: {formatearCantidad(fila.cantidad, fila.unidad, fila.alimento)}
              </span>
            </label>
          ) : (
            <p className="rounded-xl border border-dotted border-[#B4500F] bg-[#FBE9C0]/45 p-3 text-sm leading-snug text-[#1A2B26]">
              {fila
                ? `La cantidad aprobada está en ${fila.unidad} y no hay una conversión documentada a ${permitidas.join(' o ')}. Escribí la cantidad.`
                : 'Este ingrediente no tiene cantidad aprobada. Escribí la cantidad.'}
            </p>
          )}
          <div className="rounded-xl border border-[#1F4036]/15 bg-white px-3 py-2">
            {mantenerPosible && (
              <label className="flex min-h-[44px] items-center gap-3 text-sm">
                <input
                  type="radio"
                  name={`${idCantidad}-modo`}
                  checked={modoCantidad === 'ajustar'}
                  onChange={() => setModoCantidad('ajustar')}
                  className="h-5 w-5 accent-[#1F4036]"
                />
                <span>Elegir otra cantidad</span>
              </label>
            )}
            {ajusta && (
              <div className="mt-1 flex gap-2">
                <div className="min-w-0 flex-1">
                  <label htmlFor={idCantidad} className="sr-only">
                    Cantidad
                  </label>
                  <input
                    id={idCantidad}
                    type="text"
                    inputMode="decimal"
                    value={cantidadTexto}
                    onChange={(e) => setCantidadTexto(e.target.value)}
                    aria-invalid={errorCantidad ? true : undefined}
                    aria-describedby={errorCantidad ? `${idCantidad}-error` : undefined}
                    className={`block min-h-[44px] w-full rounded-xl border bg-white px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
                      errorCantidad && cantidadTexto !== '' ? 'border-[#782438]' : 'border-[#1F4036]/25'
                    }`}
                  />
                </div>
                <select
                  aria-label="Unidad"
                  value={unidadElegida}
                  onChange={(e) => setUnidadElegida(e.target.value as UnidadCantidad)}
                  disabled={permitidas.length === 1}
                  className="min-h-[44px] w-24 shrink-0 rounded-xl border border-[#1F4036]/25 bg-white px-2 py-2 text-base"
                >
                  {permitidas.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {ajusta && errorCantidad && cantidadTexto !== '' && (
              <p id={`${idCantidad}-error`} className="mt-1 text-sm font-bold text-[#782438]">
                {errorCantidad}
              </p>
            )}
          </div>
        </fieldset>

        <div className="space-y-2">
          <h4 className="font-display text-lg font-semibold text-[#1F4036]">Cómo cambia la preparación</h4>
          <div className="overflow-x-auto rounded-2xl border border-[#1F4036]/15 bg-white">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Información nutricional por porción individual, antes y después del cambio</caption>
              <thead>
                <tr className="border-b border-[#1F4036]/10 text-xs text-[#4A5A4E]">
                  <th scope="col" className="px-3 py-2 font-bold">Por porción</th>
                  <th scope="col" className="px-3 py-2 font-bold">Antes</th>
                  <th scope="col" className="px-3 py-2 font-bold">Después</th>
                </tr>
              </thead>
              <tbody>
                {NUTRIENTES.map((n) => (
                  <tr key={n.clave} className="border-b border-[#1F4036]/10 last:border-b-0">
                    <th scope="row" className="px-3 py-2 font-bold text-[#1A2B26]">{n.texto}</th>
                    <td className="px-3 py-2 tabular-nums">{textoNutriente(previa.antes.nutricion, n.clave, n.unidad)}</td>
                    <td className="px-3 py-2 tabular-nums">{textoNutriente(previa.despues.nutricion, n.clave, n.unidad)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs leading-relaxed text-[#4A5A4E]">
            {ACLARACION_NUTRICION}. Un dato que falta no se reemplaza por cero.
          </p>
          {previa.sinComposicion && (
            <p className="text-xs leading-relaxed text-[#4A5A4E]">
              No hay datos de composición de este alimento en el estado del ingrediente original: ese ingrediente queda sin dato.
            </p>
          )}
        </div>

        {previa.cambios.length > 0 && (
          <div
            role={empeora ? 'alert' : 'status'}
            className={`space-y-2 rounded-xl border p-3 text-sm leading-snug ${
              empeora
                ? 'border-[#782438]/50 bg-[#782438]/10 text-[#1A2B26]'
                : 'border-[#1F4036]/20 bg-[#E6E8C8]/50 text-[#1A2B26]'
            }`}
          >
            <p className="font-bold text-[#1F4036]">
              {empeora ? 'Este cambio afecta un enfoque que elegiste' : 'Cambios en tus enfoques'}
            </p>
            <ul className="list-disc space-y-1 pl-5">
              {previa.cambios.map((c) => (
                <li key={c.enfoque}>
                  <span className="font-bold">{c.enfoque}:</span> {c.mensaje}
                </li>
              ))}
            </ul>
            {empeora && (
              <p className="text-xs text-[#4A5A4E]">
                La preparación sigue en tu plan y en tu lista. Podés aplicar el cambio igual o volver y elegir otro.
              </p>
            )}
          </div>
        )}

        {producto && previa.despues.aptitudSinTACCPorDeclaracion && (
          <p className="text-xs leading-relaxed text-[#4A5A4E]">
            La aptitud Sin TACC se basa en lo que declaraste del producto. La aplicación no la certifica.
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <button
            type="button"
            disabled={!puedeAplicar}
            onClick={() => {
              control.onGuardarSustitucion(tentativa);
              setAnuncio(`Se reemplazó ${original} por ${nombre}.`);
              setVista({ tipo: 'ingredientes' });
            }}
            className={`${BOTON_PRINCIPAL} flex-1 ${empeora ? '!bg-[#782438] hover:!bg-[#5F1C2D]' : ''}`}
          >
            {empeora ? 'Aplicar igual' : 'Aplicar cambio'}
          </button>
          <button type="button" onClick={volverAtras} className={`${BOTON_SECUNDARIO} flex-1`}>
            Volver
          </button>
        </div>
      </div>
    );
  };

  let contenido: React.ReactNode;
  if (vista.tipo === 'ingredientes') {
    contenido = vistaIngredientes();
  } else if (vista.tipo === 'elegir') {
    contenido = vistaElegir(vista.original, vista.pestana);
  } else if (vista.tipo === 'confirmar') {
    contenido = vistaConfirmar(vista.original, vista.destino, vista.vuelta);
  } else if (vista.tipo === 'productos') {
    contenido = (
      <div className="space-y-4">
        {encabezado('Mis productos guardados', 'Productos que cargaste a mano. Se guardan en este dispositivo.')}
        {listaProductos(null)}
      </div>
    );
  } else {
    const editando = vista.editando ? buscarProducto(contexto.productos, vista.editando) : undefined;
    contenido = (
      <div className="space-y-2">
        <h3 id={idTitulo} ref={tituloRef} tabIndex={-1} className="sr-only focus:outline-none">
          {editando ? 'Editar mi producto' : 'Cargar un producto del supermercado'}
        </h3>
        <FormularioProducto
          productos={contexto.productos}
          producto={editando}
          onGuardar={guardarProducto}
          onCancelar={volverAtras}
        />
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-2 pt-[max(0.5rem,env(safe-area-inset-top))] pr-[max(0.5rem,env(safe-area-inset-right))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] sm:p-6 bg-[#1A2B26]/60"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={alTeclear}
    >
      <div
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className="mm-enter flex h-[calc(100dvh-1rem)] w-full max-w-[600px] flex-col overflow-hidden rounded-2xl bg-[#F8F4E4] shadow-2xl sm:h-auto sm:max-h-[90dvh]"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#1F4036]/15 bg-[#F8F4E4] px-4 py-3 sm:px-6">
          <button type="button" onClick={volverAtras} className={BOTON_SECUNDARIO}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{vista.tipo === 'ingredientes' ? 'Cerrar' : 'Volver'}</span>
          </button>
          {vista.tipo !== 'ingredientes' && (
            <button type="button" onClick={onCerrar} className={BOTON_SECUNDARIO}>
              Cerrar
            </button>
          )}
        </div>
        <div
          ref={contenidoRef}
          data-testid="personalizar-contenido"
          className="min-w-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden overscroll-contain p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6 sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          {contenido}
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {anuncio}
        </p>
      </div>
    </div>
  );
}

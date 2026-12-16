import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './estilos.css';
import { ArrowLeft, Home, ShoppingBag, Trash2 } from 'lucide-react';
import { FlujoCocinar } from './components/FlujoCocinar';
import { FlujoPlanificar } from './components/FlujoPlanificar';
import { ModalConfirmacion } from './components/ModalConfirmacion';
import { PantallaInicio } from './components/PantallaInicio';
import { PantallaMiLista } from './components/PantallaMiLista';
import type { PersonalizadorControl } from './components/PersonalizarIngredientes';
import { registrarProductosPersonales } from './data/datosNutricion';
import { useLocalStorageState } from './hooks/useLocalStorageState';
import {
  esComidasValido,
  esDetalleCodigoValido,
  esEnfoquesValido,
  esEtapaPlanificarValida,
  esMiListaValida,
  esPasoCocinarValido,
  esStringsValido,
  esVistaAppValida,
  limpiarRespaldosAlmacenamiento,
} from './lib/almacenamiento';
import {
  agregarFaltantesALista,
  agregarFaltantesConAportes,
  alternarEstadoItemLista,
  alternarMarcaCompra,
  generarListaDesdePlanificar,
  quitarItemDeLista,
  resincronizarListaPorPersonalizacion,
} from './lib/lista';
import {
  CLAVE_MIS_PRODUCTOS,
  agregarProducto,
  editarProducto,
  eliminarProducto,
  esProductosPersonalesValido,
  type ProductoPersonal,
} from './lib/misProductos';
import {
  CLAVE_PERSONALIZACIONES,
  esSustitucionesValido,
  guardarSustitucion,
  quitarSustitucion,
  quitarSustitucionesDeProducto,
  restablecerPreparacion,
  type ContextoPersonalizacion,
  type SustitucionPersonalizada,
} from './lib/personalizacion';
import type { DatosProducto } from './components/FormularioProducto';
import { migrarNombresGuardados } from './lib/renombres';
import { CANTIDADES_EN_LISTA_EFECTIVAS } from './config/banderasEfectivas';
import { USAR_CATALOGO_REVISION } from './config/flags';
import type { Comida, Enfoque, ItemLista, VistaApp } from './types';
import {
  ContextoV7,
  claveV7,
  prefijoAlmacenamientoV7,
  type ContextoIntegracionV7,
} from './contextoIntegracion';

export interface ListaComprasV7Props {
  /**
   * autonomo: la aplicación original (encabezado propio y barra inferior fija).
   * integrado: módulo dentro de la página de la plataforma (sin encabezado propio, navegación en línea, modales en portal).
   */
  modo?: 'autonomo' | 'integrado';
  /** Identificador de quien usa el módulo (uid o anónimo). Separa los datos guardados en el dispositivo. Solo modo integrado. */
  ambito?: string;
  /** Vuelve a la sección de herramientas de la plataforma. Solo modo integrado. */
  onVolverHerramientas?: () => void;
}

export default function ListaComprasV7({
  modo = 'autonomo',
  ambito,
  onVolverHerramientas,
}: ListaComprasV7Props) {
  const integrado = modo === 'integrado';
  // Autónomo conserva las claves originales. Integrado usa un espacio propio por persona (mm-v7-<ambito>-...).
  const ambitoClaves = integrado ? (ambito ?? '') || 'anon' : undefined;
  const k = (claveBase: string) => claveV7(ambitoClaves, claveBase);
  const raizRef = useRef<HTMLDivElement>(null);

  const desplazarAlInicio = useCallback(() => {
    if (integrado) {
      raizRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [integrado]);
  const contextoIntegracion = useMemo<ContextoIntegracionV7>(
    () => ({ integrado, desplazarAlInicio }),
    [integrado, desplazarAlInicio]
  );

  const [almacenamientoDisponible] = useState<boolean>(() => {
    if (!integrado) return true;
    try {
      const prueba = `${prefijoAlmacenamientoV7(ambitoClaves)}prueba`;
      window.localStorage.setItem(prueba, '1');
      window.localStorage.removeItem(prueba);
      return true;
    } catch {
      return false;
    }
  });


  const [vista, setVista] = useLocalStorageState<VistaApp>(
    k('mm-vista'),
    'inicio',
    esVistaAppValida
  );

  // Estado Opción 1: Planificar mis comidas
  const [planificarEtapa, setPlanificarEtapa] = useLocalStorageState<number>(
    k('mm-planificar-etapa'),
    1,
    esEtapaPlanificarValida
  );
  const [planificarEnfoques, setPlanificarEnfoques] = useLocalStorageState<
    Enfoque[]
  >(k('mm-planificar-enfoques'), [], esEnfoquesValido);
  const [planificarComidas, setPlanificarComidas] = useLocalStorageState<
    Comida[]
  >(k('mm-planificar-comidas'), [], esComidasValido);
  const [planificarPreparaciones, setPlanificarPreparaciones] =
    useLocalStorageState<string[]>(
      k('mm-planificar-preparaciones'),
      [],
      esStringsValido
    );

  // Estado Opción 2: Cocinar con lo que tengo
  const [cocinarPaso, setCocinarPaso] = useLocalStorageState<number>(
    k('mm-cocinar-paso'),
    1,
    esPasoCocinarValido
  );
  const [cocinarEnfoques, setCocinarEnfoques] = useLocalStorageState<Enfoque[]>(
    k('mm-cocinar-enfoques'),
    [],
    esEnfoquesValido
  );
  const [cocinarAlimentos, setCocinarAlimentos] = useLocalStorageState<
    string[]
  >(k('mm-cocinar-alimentos'), [], esStringsValido, (alimentos) =>
    USAR_CATALOGO_REVISION
      ? migrarNombresGuardados([], alimentos).alimentosEnCasa
      : alimentos
  );
  const [cocinarDetalle, setCocinarDetalle] = useLocalStorageState<
    string | null
  >(k('mm-cocinar-detalle'), null, esDetalleCodigoValido);

  // Estado Mi lista
  const [miLista, setMiLista] = useLocalStorageState<ItemLista[]>(
    k('mm-mi-lista'),
    [],
    esMiListaValida,
    (lista) =>
      USAR_CATALOGO_REVISION ? migrarNombresGuardados(lista, []).lista : lista
  );

  // V6.1. Mis productos y sustituciones de ingredientes. Se guardan en este dispositivo.
  const [misProductos, setMisProductos] = useLocalStorageState<ProductoPersonal[]>(
    k(CLAVE_MIS_PRODUCTOS),
    [],
    esProductosPersonalesValido
  );
  const [sustituciones, setSustituciones] = useLocalStorageState<
    SustitucionPersonalizada[]
  >(k(CLAVE_PERSONALIZACIONES), [], esSustitucionesValido);

  // Los productos propios se reconocen por nombre en la lista, en Cocinar y en el detalle.
  useMemo(() => registrarProductosPersonales(misProductos), [misProductos]);

  // El registro de productos propios es global al módulo. Integrado, se vacía al salir para que no pase de una persona a otra.
  useEffect(() => {
    if (!integrado) return undefined;
    registrarProductosPersonales(misProductos);
    return () => registrarProductosPersonales([]);
  }, [integrado, misProductos]);

  const contextoPersonalizacion = useMemo<ContextoPersonalizacion>(
    () => ({ sustituciones, productos: misProductos }),
    [sustituciones, misProductos]
  );

  // V6.1.1. Dos confirmaciones separadas: borrar solo la lista de compras y restablecer todos los datos.
  const [modalBorrarAbierto, setModalBorrarAbierto] = useState(false);
  const [modalBorrarListaAbierto, setModalBorrarListaAbierto] = useState(false);

  const pendientesLista = useMemo(
    () => miLista.filter((item) => item.estado === 'comprar').length,
    [miLista]
  );

  // Ajusta la lista ya generada cuando cambia la personalización de una preparación. Conserva los estados de compra.
  const resincronizarLista = useCallback(
    (codigos: string[], contexto: ContextoPersonalizacion) => {
      if (!CANTIDADES_EN_LISTA_EFECTIVAS || codigos.length === 0) return;
      registrarProductosPersonales(contexto.productos);
      setMiLista((prev) =>
        resincronizarListaPorPersonalizacion({
          listaActual: prev,
          codigos,
          enfoquesPlanificar: planificarEnfoques,
          enfoquesCocinar: cocinarEnfoques,
          alimentosEnCasa: cocinarAlimentos,
          personalizacion: contexto,
        })
      );
    },
    [planificarEnfoques, cocinarEnfoques, cocinarAlimentos, setMiLista]
  );

  const personalizador = useMemo<PersonalizadorControl>(
    () => ({
      contexto: contextoPersonalizacion,
      onGuardarSustitucion: (nueva) => {
        const siguientes = guardarSustitucion(sustituciones, nueva);
        setSustituciones(siguientes);
        resincronizarLista([nueva.codigo], { sustituciones: siguientes, productos: misProductos });
      },
      onQuitarSustitucion: (codigo, original) => {
        const siguientes = quitarSustitucion(sustituciones, codigo, original);
        setSustituciones(siguientes);
        resincronizarLista([codigo], { sustituciones: siguientes, productos: misProductos });
      },
      onRestablecer: (codigo) => {
        const siguientes = restablecerPreparacion(sustituciones, codigo);
        setSustituciones(siguientes);
        resincronizarLista([codigo], { sustituciones: siguientes, productos: misProductos });
      },
      onGuardarProducto: (datos: DatosProducto, idEdicion?: string) => {
        const siguientes = idEdicion
          ? editarProducto(misProductos, idEdicion, datos)
          : agregarProducto(misProductos, datos);
        const guardado = (idEdicion
          ? siguientes.find((p) => p.id === idEdicion)
          : siguientes[siguientes.length - 1]) as ProductoPersonal;
        setMisProductos(siguientes);
        if (idEdicion) {
          // Si cambió el nombre o los valores, las preparaciones que lo usan se recalculan.
          const afectados = Array.from(
            new Set(
              sustituciones
                .filter((s) => s.destino.tipo === 'mio' && s.destino.id === idEdicion)
                .map((s) => s.codigo)
            )
          );
          resincronizarLista(afectados, { sustituciones, productos: siguientes });
        }
        return guardado;
      },
      onEliminarProducto: (id) => {
        const { sustituciones: restantes, codigosAfectados } = quitarSustitucionesDeProducto(
          sustituciones,
          id
        );
        const productos = eliminarProducto(misProductos, id);
        setSustituciones(restantes);
        setMisProductos(productos);
        resincronizarLista(codigosAfectados, { sustituciones: restantes, productos });
      },
    }),
    [
      contextoPersonalizacion,
      sustituciones,
      misProductos,
      setSustituciones,
      setMisProductos,
      resincronizarLista,
    ]
  );

  const irA = (destino: VistaApp) => {
    setVista(destino);
    desplazarAlInicio();
  };

  const handleGenerarListaPlanificar = () => {
    setMiLista((prev) =>
      generarListaDesdePlanificar({
        preparacionesElegidas: planificarPreparaciones,
        comidasElegidas: planificarComidas,
        enfoques: planificarEnfoques,
        alimentosEnCasa: cocinarAlimentos,
        listaActual: prev,
        calcularCantidades: CANTIDADES_EN_LISTA_EFECTIVAS,
        personalizacion: contextoPersonalizacion,
      })
    );
    irA('lista');
  };

  const handleArmarListaFaltantes = (
    faltantes: string[],
    codigoPreparacion: string
  ) => {
    setMiLista((prev) =>
      // Con la bandera apagada se mantiene el comportamiento anterior.
      CANTIDADES_EN_LISTA_EFECTIVAS
        ? agregarFaltantesConAportes({
            listaActual: prev,
            faltantes,
            alimentosEnCasa: cocinarAlimentos,
            codigoPreparacion,
            enfoques: cocinarEnfoques,
            personalizacion: contextoPersonalizacion,
          })
        : agregarFaltantesALista(prev, faltantes, cocinarAlimentos)
    );
    irA('lista');
  };

  const handleToggleItemLista = (nombre: string) => {
    setMiLista((prev) => alternarEstadoItemLista(prev, nombre));
  };

  const handleToggleCompraLista = (nombre: string) => {
    setMiLista((prev) => alternarMarcaCompra(prev, nombre));
  };

  const handleQuitarItemLista = (nombre: string) => {
    setMiLista((prev) => quitarItemDeLista(prev, nombre));
  };

  // V6.1.1. Borra solo la lista de compras. Conserva Mis productos, los cambios en preparaciones, las comidas elegidas y los alimentos que hay en casa.
  const handleConfirmarBorrarLista = () => {
    setMiLista([]);
    setModalBorrarListaAbierto(false);
  };

  const handleConfirmarBorrarTodo = () => {
    limpiarRespaldosAlmacenamiento(integrado ? prefijoAlmacenamientoV7(ambitoClaves) : undefined);
    setPlanificarEtapa(1);
    setPlanificarEnfoques([]);
    setPlanificarComidas([]);
    setPlanificarPreparaciones([]);
    setCocinarPaso(1);
    setCocinarEnfoques([]);
    setCocinarAlimentos([]);
    setCocinarDetalle(null);
    setMiLista([]);
    setMisProductos([]);
    setSustituciones([]);
    setModalBorrarAbierto(false);
    irA('inicio');
  };

  const handleArmarOtraLista = () => {
    setPlanificarEtapa(1);
    irA('planificar');
  };

  const vistas = (
    <>
    {vista === 'inicio' && (
      <PantallaInicio
        onIrPlanificar={() => irA('planificar')}
        onIrCocinar={() => irA('cocinar')}
        onIrLista={() => irA('lista')}
        totalLista={miLista.length}
        pendientesLista={pendientesLista}
      />
    )}

    {vista === 'planificar' && (
      <FlujoPlanificar
        etapa={planificarEtapa}
        onCambiarEtapa={setPlanificarEtapa}
        enfoques={planificarEnfoques}
        onCambiarEnfoques={setPlanificarEnfoques}
        comidasElegidas={planificarComidas}
        onCambiarComidas={setPlanificarComidas}
        preparacionesElegidas={planificarPreparaciones}
        onCambiarPreparaciones={setPlanificarPreparaciones}
        onGenerarLista={handleGenerarListaPlanificar}
        onVolverInicio={() => irA('inicio')}
        personalizador={personalizador}
      />
    )}

    {vista === 'cocinar' && (
      <FlujoCocinar
        paso={cocinarPaso}
        onCambiarPaso={setCocinarPaso}
        enfoques={cocinarEnfoques}
        onCambiarEnfoques={setCocinarEnfoques}
        alimentosEnCasa={cocinarAlimentos}
        onCambiarAlimentosEnCasa={setCocinarAlimentos}
        codigoDetalle={cocinarDetalle}
        onSeleccionarDetalle={setCocinarDetalle}
        onArmarListaFaltantes={handleArmarListaFaltantes}
        onVolverInicio={() => irA('inicio')}
        personalizador={personalizador}
      />
    )}

    {vista === 'lista' && (
      <PantallaMiLista
        items={miLista}
        onToggleItem={handleToggleItemLista}
        onToggleCompra={handleToggleCompraLista}
        onQuitarItem={handleQuitarItemLista}
        onArmarOtraLista={handleArmarOtraLista}
        onSolicitarBorrarLista={() => setModalBorrarListaAbierto(true)}
        onIrInicio={() => irA('inicio')}
        enfoquesPlanificar={planificarEnfoques}
        enfoquesCocinar={cocinarEnfoques}
        alimentosEnCasa={cocinarAlimentos}
        personalizador={personalizador}
      />
    )}

    </>
  );

  const modales = (
    <>
    <ModalConfirmacion
      abierto={modalBorrarListaAbierto}
      titulo="¿Borrar la lista de compras?"
      mensaje="Se vacía tu lista de compras. Conservás tus productos, los cambios que hiciste en las preparaciones y las comidas que elegiste."
      textoConfirmar="Sí, borrar la lista"
      onConfirmar={handleConfirmarBorrarLista}
      onCancelar={() => setModalBorrarListaAbierto(false)}
    />

    <ModalConfirmacion
      abierto={modalBorrarAbierto}
      titulo="¿Restablecer todos los datos de la aplicación?"
      mensaje="Se borran todos los datos guardados en este dispositivo: las comidas elegidas, los alimentos tildados, la lista de compras, tus productos y los cambios que hiciste en las preparaciones. Esta acción no se puede deshacer."
      textoConfirmar="Sí, restablecer todo"
      onConfirmar={handleConfirmarBorrarTodo}
      onCancelar={() => setModalBorrarAbierto(false)}
    />
    </>
  );

  if (!integrado) {
    return (
      <div className="min-h-screen bg-[#F8F4E4] pb-20 text-[#1A2B26]">
        {/* Encabezado de marca */}
        <header className="border-b border-[#1F4036]/15 bg-[#1F4036] text-[#F8F4E4]">
          <div className="mx-auto flex max-w-5xl items-start justify-between gap-3 px-4 py-4 sm:px-6">
            <div className="min-w-0">
              <h1 className="font-display text-xl font-semibold leading-tight text-[#F8F4E4] sm:text-2xl">
                Lista de compras digital
              </h1>
              <p className="mt-0.5 text-sm text-[#E6E8C8]">
                Lic. Morena Machado · Herramientas Nutricionales
              </p>
            </div>
          </div>
        </header>

        {/* Contenido principal */}
        <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {vistas}

        <aside
          aria-label="Aviso de guardado en el dispositivo"
          className="mt-8 flex flex-col gap-3 rounded-2xl border border-[#1F4036]/10 bg-[#F5F2E3] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-xs leading-relaxed text-[#4A5A4E] sm:text-sm">
            Tu lista se guarda automáticamente en este dispositivo. Si cambiás
            de dispositivo o borrás los datos del navegador, se perderá.
          </p>
          <button
            type="button"
            onClick={() => setModalBorrarAbierto(true)}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#782438]/40 bg-transparent px-4 py-2 text-sm font-bold text-[#782438] hover:bg-[#782438]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Restablecer todos los datos de la aplicación</span>
          </button>
        </aside>
        </main>

      {/* Barra inferior fija con Inicio y Mi lista */}
      <nav
        aria-label="Navegación principal"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#1F4036]/20 bg-[#F8F4E4]/95 backdrop-blur-sm"
      >
        <div className="mx-auto grid h-14 max-w-5xl grid-cols-2">
          <button
            type="button"
            onClick={() => irA('inicio')}
            aria-current={vista === 'inicio' ? 'page' : undefined}
            className={`relative flex min-h-[44px] items-center justify-center gap-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1F4036] ${
              vista !== 'lista'
                ? 'text-[#1F4036]'
                : 'text-[#4A5A4E] hover:text-[#1F4036]'
            }`}
          >
            {vista !== 'lista' && (
              <span
                className="absolute top-0 left-6 right-6 h-0.5 rounded-full bg-[#B4500F]"
                aria-hidden="true"
              />
            )}
            <Home className="h-5 w-5" aria-hidden="true" />
            <span>Inicio</span>
          </button>

          <button
            type="button"
            onClick={() => irA('lista')}
            aria-current={vista === 'lista' ? 'page' : undefined}
            className={`relative flex min-h-[44px] items-center justify-center gap-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1F4036] ${
              vista === 'lista'
                ? 'text-[#1F4036]'
                : 'text-[#4A5A4E] hover:text-[#1F4036]'
            }`}
          >
            {vista === 'lista' && (
              <span
                className="absolute top-0 left-6 right-6 h-0.5 rounded-full bg-[#B4500F]"
                aria-hidden="true"
              />
            )}
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            <span>Mi lista</span>
            {pendientesLista > 0 && (
              <span className="tabular-nums rounded-md bg-[#932741] px-1.5 py-0.5 text-xs font-bold text-white">
                {pendientesLista}
              </span>
            )}
          </button>
        </div>
      </nav>


        {modales}
      </div>
    );
  }

  // Integrado en la plataforma. Sin encabezado propio (lo da la página) y con la navegación en línea, no fija a la pantalla.
  const botonNav = (activo: boolean) =>
    `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
      activo
        ? 'border-[#1F4036] bg-[#1F4036] text-[#F8F4E4]'
        : 'border-[#1F4036]/30 bg-[#F8F4E4] text-[#1F4036] hover:bg-[#E6E8C8]/60'
    }`;

  return (
    <ContextoV7.Provider value={contextoIntegracion}>
      <div
        ref={raizRef}
        data-testid="lista-compras-v7"
        className="mm-v7-raiz scroll-mt-24 text-[#1A2B26]"
      >
        {!almacenamientoDisponible && (
          <p
            role="alert"
            className="mb-4 rounded-lg border-2 border-[#B3261E] bg-[#F8F4E4] px-4 py-3 text-base font-bold text-[#B3261E]"
          >
            Tu navegador no permite guardar acá. Lo que escribas se borra al cerrar la página.
          </p>
        )}

        <nav
          aria-label="Navegación de la lista de compras"
          className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F4036]/15 pb-4"
        >
          {onVolverHerramientas ? (
            <button
              type="button"
              onClick={onVolverHerramientas}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1F4036]/30 bg-[#F8F4E4] px-4 py-2 text-sm font-bold text-[#1F4036] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Volver a las herramientas</span>
            </button>
          ) : (
            <span aria-hidden="true" />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => irA('inicio')}
              aria-current={vista !== 'lista' ? 'page' : undefined}
              className={botonNav(vista !== 'lista')}
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Inicio</span>
            </button>
            <button
              type="button"
              onClick={() => irA('lista')}
              aria-current={vista === 'lista' ? 'page' : undefined}
              className={botonNav(vista === 'lista')}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Mi lista</span>
              {pendientesLista > 0 && (
                <span className="tabular-nums rounded-md bg-[#932741] px-1.5 py-0.5 text-xs font-bold text-white">
                  {pendientesLista}
                </span>
              )}
            </button>
          </div>
        </nav>

        <div className="pt-6">
          {vistas}

          <aside
          aria-label="Aviso de guardado en el dispositivo"
          className="mt-8 flex flex-col gap-3 rounded-2xl border border-[#1F4036]/10 bg-[#F5F2E3] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-xs leading-relaxed text-[#4A5A4E] sm:text-sm">
            Lo que hacés acá se guarda solo en este dispositivo. Nadie más lo ve. Si cambiás
            de dispositivo o borrás los datos del navegador, se pierde. Si usás un dispositivo compartido, tocá Restablecer
            todos los datos al terminar.
          </p>
          <button
            type="button"
            onClick={() => setModalBorrarAbierto(true)}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#782438]/40 bg-transparent px-4 py-2 text-sm font-bold text-[#782438] hover:bg-[#782438]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Restablecer todos los datos de la aplicación</span>
          </button>
        </aside>
        </div>
      </div>

      {modales}
    </ContextoV7.Provider>
  );
}

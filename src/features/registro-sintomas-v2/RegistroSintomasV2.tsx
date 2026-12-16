import { useCallback, useMemo, useRef, useState } from 'react';
import './estilos.css';
import { BarChart3, ClipboardPlus, History, Share2, Trash2 } from 'lucide-react';
import { AvisoClinico, AvisoPrivacidad } from './componentes/Avisos';
import { Compartir } from './componentes/Compartir';
import { Historial } from './componentes/Historial';
import { MiEvolucion } from './componentes/MiEvolucion';
import { Registrar } from './componentes/Registrar';
import { borrarTodo, cargarEstado, guardarEstado } from './logica/almacenamiento';
import type { EstadoGuardado, Registro } from './tipos';
import { BOTON_PELIGRO, BOTON_SECUNDARIO, ModalCentrado } from './ui';

export interface RegistroSintomasV2Props {
  /** Identificador de quien usa el módulo (uid o anónimo). Separa los datos guardados en este navegador. */
  ambito?: string;
  /** Reloj inyectable, solo para pruebas. */
  ahora?: () => Date;
}

type Pestania = 'registrar' | 'evolucion' | 'historial';

const PESTANIAS: ReadonlyArray<{ clave: Pestania; etiqueta: string; icono: React.ReactNode }> = [
  { clave: 'registrar', etiqueta: 'Registrar', icono: <ClipboardPlus className="h-5 w-5" aria-hidden="true" /> },
  { clave: 'evolucion', etiqueta: 'Mi evolución', icono: <BarChart3 className="h-5 w-5" aria-hidden="true" /> },
  { clave: 'historial', etiqueta: 'Historial', icono: <History className="h-5 w-5" aria-hidden="true" /> },
];

export default function RegistroSintomasV2({ ambito, ahora }: RegistroSintomasV2Props) {
  const [lectura] = useState(() => cargarEstado(ambito));
  const [estado, setEstado] = useState<EstadoGuardado>(lectura.estado);
  const [errorAlmacenamiento, setErrorAlmacenamiento] = useState(lectura.error);
  const [pestania, setPestania] = useState<Pestania>('registrar');
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [compartiendo, setCompartiendo] = useState(false);
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false);
  const refTabs = useRef<Array<HTMLButtonElement | null>>([]);

  const persistir = useCallback(
    (registros: Registro[]) => {
      const nuevo: EstadoGuardado = { registros, migrado: true };
      setEstado(nuevo);
      setErrorAlmacenamiento(!guardarEstado(ambito, nuevo));
    },
    [ambito]
  );

  const agregar = (r: Registro) => persistir([...estado.registros, r]);
  const actualizar = (r: Registro) => persistir(estado.registros.map((x) => (x.id === r.id ? r : x)));
  const eliminar = (id: string) => persistir(estado.registros.filter((x) => x.id !== id));

  const pendientes = useMemo(() => estado.registros.filter((r) => r.tipo === 'comida' && r.evaluacion === 'pendiente').length, [estado.registros]);

  const irA = (p: Pestania, pend = false) => {
    setSoloPendientes(pend);
    setPestania(p);
  };

  const alTeclear = (e: React.KeyboardEvent, indice: number) => {
    let siguiente = indice;
    if (e.key === 'ArrowRight') siguiente = (indice + 1) % PESTANIAS.length;
    else if (e.key === 'ArrowLeft') siguiente = (indice - 1 + PESTANIAS.length) % PESTANIAS.length;
    else if (e.key === 'Home') siguiente = 0;
    else if (e.key === 'End') siguiente = PESTANIAS.length - 1;
    else return;
    e.preventDefault();
    irA(PESTANIAS[siguiente].clave);
    refTabs.current[siguiente]?.focus();
  };

  const confirmarBorrado = () => {
    const ok = borrarTodo(ambito);
    setEstado({ registros: [], migrado: true });
    setErrorAlmacenamiento(!ok);
    setConfirmandoBorrado(false);
  };

  return (
    <div className="mm-rs2-raiz rounded-2xl bg-[#F8F4E4] text-[#1A2B26]" data-testid="registro-sintomas-v2">
      <header className="space-y-3 rounded-t-2xl bg-[#1F4036] px-4 py-4 text-[#F8F4E4] sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-[24px] font-bold leading-tight">Registro de síntomas</h3>
            <p className="mt-0.5 text-[15px] text-[#E6E8C8]">Anotá lo que comés y lo que sentís, y llevalo a la consulta.</p>
          </div>
          <button
            type="button"
            onClick={() => setCompartiendo(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#F8F4E4]/60 px-3 text-[15px] font-bold text-[#F8F4E4] transition-colors hover:bg-[#F8F4E4]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F8F4E4]"
          >
            <Share2 className="h-5 w-5" aria-hidden="true" />
            Compartir mis registros
          </button>
        </div>
      </header>

      <div role="tablist" aria-label="Secciones del registro" className="grid grid-cols-3 gap-1 border-b border-[#1F4036]/15 bg-white p-1.5">
        {PESTANIAS.map((p, i) => {
          const activa = pestania === p.clave;
          return (
            <button
              key={p.clave}
              ref={(el) => {
                refTabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`rs2-tab-${p.clave}`}
              aria-selected={activa}
              aria-controls={`rs2-panel-${p.clave}`}
              tabIndex={activa ? 0 : -1}
              onClick={() => irA(p.clave)}
              onKeyDown={(e) => alTeclear(e, i)}
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[14px] font-bold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] sm:flex-row sm:gap-2 sm:text-[16px] ${
                activa ? 'bg-[#1F4036] text-[#F8F4E4] shadow-sm' : 'text-[#1F4036] hover:bg-[#E6E8C8]/60'
              }`}
            >
              {p.icono}
              <span>{p.etiqueta}</span>
              {p.clave === 'historial' && pendientes > 0 && (
                <span className="absolute right-1.5 top-1 rounded-full bg-[#B4500F] px-1.5 text-[12px] font-bold leading-5 text-white" aria-label={`${pendientes} pendientes de evaluar`}>
                  {pendientes}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="space-y-4 p-4 sm:p-6">
        {errorAlmacenamiento && (
          <p role="alert" data-testid="error-almacenamiento" className="rounded-xl border-2 border-[#B3261E] bg-[#FBE9C0] px-3 py-2 text-[15px] font-bold text-[#B3261E]">
            Este navegador no permite guardar los registros. Lo que cargues se va a perder al cerrar la página.
          </p>
        )}

        <div role="tabpanel" id={`rs2-panel-${pestania}`} aria-labelledby={`rs2-tab-${pestania}`}>
          {pestania === 'registrar' && (
            <Registrar pendientes={pendientes} onGuardar={agregar} onVerPendientes={() => irA('historial', true)} onVerHistorial={() => irA('historial')} ahora={ahora} />
          )}
          {pestania === 'evolucion' && <MiEvolucion registros={estado.registros} ahora={ahora} onIrARegistrar={() => irA('registrar')} />}
          {pestania === 'historial' && (
            <Historial
              key={soloPendientes ? 'pendientes' : 'todos'}
              registros={estado.registros}
              onActualizar={actualizar}
              onEliminar={eliminar}
              onIrARegistrar={() => irA('registrar')}
              soloPendientes={soloPendientes}
              ahora={ahora}
            />
          )}
        </div>

        <AvisoPrivacidad />
        <AvisoClinico />

        {estado.registros.length > 0 && (
          <div className="flex justify-end">
            <button type="button" onClick={() => setConfirmandoBorrado(true)} className={`${BOTON_SECUNDARIO} text-[#782438]`} data-testid="borrar-todo">
              <Trash2 className="h-5 w-5" aria-hidden="true" />
              Borrar todo
            </button>
          </div>
        )}
      </div>

      {compartiendo && <Compartir registros={estado.registros} onCerrar={() => setCompartiendo(false)} ahora={ahora} />}

      {confirmandoBorrado && (
        <ModalCentrado
          titulo="Borrar todos los registros"
          onCerrar={() => setConfirmandoBorrado(false)}
          pie={
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" onClick={() => setConfirmandoBorrado(false)} className={BOTON_SECUNDARIO}>
                Cancelar
              </button>
              <button type="button" onClick={confirmarBorrado} className={BOTON_PELIGRO} data-testid="confirmar-borrar-todo">
                Sí, borrar todo
              </button>
            </div>
          }
        >
          <p className="text-[16px]">
            Vas a borrar los {estado.registros.length} registros de síntomas guardados en este navegador. Tu lista de compras y las otras herramientas no se tocan. No se puede deshacer.
          </p>
        </ModalCentrado>
      )}
    </div>
  );
}

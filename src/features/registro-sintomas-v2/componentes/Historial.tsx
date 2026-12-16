import { useMemo, useState } from 'react';
import { History, Pencil, Trash2 } from 'lucide-react';
import { claveDeSintoma, opcionesDeSintomas } from '../logica/sintomas';
import { describirRegistro, TEXTO_TIPO } from '../logica/descripcion';
import { agruparPorFecha, filtrarRegistros } from '../logica/estadisticas';
import { diaLargo, fechaCorta, hoyIso, rangoDePeriodo } from '../logica/fechas';
import type { PeriodoClave, Registro, TipoRegistro } from '../tipos';
import { BOTON_PELIGRO, BOTON_PRIMARIO, BOTON_SECUNDARIO, CLASE_CAMPO, ModalCentrado, Opcion } from '../ui';
import { FormComida, FormDeposicion, FormSintoma } from './Formularios';
import { IconoTipo, TarjetaRegistro, COLOR_TIPO } from './TarjetaRegistro';

interface Props {
  registros: Registro[];
  onActualizar: (registro: Registro) => void;
  onEliminar: (id: string) => void;
  onIrARegistrar: () => void;
  /** Si es verdadero, arranca mostrando solo las comidas pendientes. */
  soloPendientes?: boolean;
  ahora?: () => Date;
}

type Modal = { tipo: 'detalle' | 'editar' | 'eliminar' | 'completar'; registro: Registro } | null;

const PERIODOS: ReadonlyArray<{ clave: PeriodoClave; etiqueta: string }> = [
  { clave: '7', etiqueta: '7 días' },
  { clave: '30', etiqueta: '30 días' },
  { clave: 'todo', etiqueta: 'Todo' },
];

const TIPOS: ReadonlyArray<{ clave: TipoRegistro | 'todos'; etiqueta: string }> = [
  { clave: 'todos', etiqueta: 'Todos' },
  { clave: 'comida', etiqueta: 'Comidas' },
  { clave: 'sintoma', etiqueta: 'Síntomas' },
  { clave: 'deposicion', etiqueta: 'Deposiciones' },
];

export function Historial({ registros, onActualizar, onEliminar, onIrARegistrar, soloPendientes = false, ahora = () => new Date() }: Props) {
  const hoy = hoyIso(ahora());
  const [periodo, setPeriodo] = useState<PeriodoClave>('todo');
  const [tipo, setTipo] = useState<TipoRegistro | 'todos'>('todos');
  const [sintoma, setSintoma] = useState<string>('todos');
  const [pendientes, setPendientes] = useState(soloPendientes);
  const [modal, setModal] = useState<Modal>(null);

  const filtrados = useMemo(() => {
    // Si el síntoma elegido ya no aparece en ningún registro (por ejemplo, se eliminó), el filtro vuelve a «Todos»
    const existe = sintoma === 'todos' || registros.some((r) => r.tipo !== 'deposicion' && r.sintomas.some((x) => claveDeSintoma(x) === sintoma));
    const base = filtrarRegistros(registros, { rango: rangoDePeriodo(periodo, hoy), tipo, sintoma: existe ? sintoma : 'todos' });
    return pendientes ? base.filter((r) => r.tipo === 'comida' && r.evaluacion === 'pendiente') : base;
  }, [registros, periodo, tipo, sintoma, pendientes, hoy]);
  const opcionesSintomas = useMemo(() => opcionesDeSintomas(registros), [registros]);
  const grupos = agruparPorFecha(filtrados);
  const cantidadPendientes = registros.filter((r) => r.tipo === 'comida' && r.evaluacion === 'pendiente').length;

  if (registros.length === 0) {
    return (
      <section className="mm-rs2-entrada rounded-2xl border-2 border-dashed border-[#1F4036]/30 bg-white p-6 text-center" data-testid="vacio-historial">
        <span className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#E6E8C8] text-[#1F4036]">
          <History className="h-8 w-8" aria-hidden="true" />
        </span>
        <h3 className="font-display text-[22px] font-bold text-[#1F4036]">Todavía no hay registros</h3>
        <p className="mx-auto mt-2 max-w-md text-[16px] text-[#4A5A4E]">Tus comidas, síntomas y deposiciones van a aparecer acá, ordenados por día.</p>
        <button type="button" onClick={onIrARegistrar} className={`${BOTON_PRIMARIO} mt-4`}>
          Hacer mi primer registro
        </button>
      </section>
    );
  }

  const cerrar = () => setModal(null);

  return (
    <section className="mm-rs2-entrada space-y-4" aria-label="Historial">
      <div className="space-y-3 rounded-2xl border border-[#1F4036]/15 bg-white p-3">
        <div>
          <p className="mb-1.5 text-[15px] font-bold">Período</p>
          <div role="radiogroup" aria-label="Período" className="flex flex-wrap gap-2">
            {PERIODOS.map((p) => (
              <Opcion key={p.clave} seleccionada={periodo === p.clave} onElegir={() => setPeriodo(p.clave)} className="min-h-[44px]">
                {p.etiqueta}
              </Opcion>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-[15px] font-bold">Tipo de registro</p>
          <div role="radiogroup" aria-label="Tipo de registro" className="flex flex-wrap gap-2">
            {TIPOS.map((t) => (
              <Opcion key={t.clave} seleccionada={tipo === t.clave} onElegir={() => setTipo(t.clave)} className="min-h-[44px]">
                {t.etiqueta}
              </Opcion>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1">
            <label htmlFor="rs2-hist-sintoma" className="mb-1.5 block text-[15px] font-bold">
              Síntoma
            </label>
            <select id="rs2-hist-sintoma" value={sintoma} onChange={(e) => setSintoma(e.target.value)} className={CLASE_CAMPO}>
              <option value="todos">Todos</option>
              {opcionesSintomas.map((s) => (
                <option key={s.clave} value={s.clave}>
                  {s.etiqueta}
                </option>
              ))}
            </select>
          </div>
          {cantidadPendientes > 0 && (
            <Opcion modo="toggle" seleccionada={pendientes} onElegir={() => setPendientes(!pendientes)} testId="filtro-pendientes">
              Solo pendientes de evaluar ({cantidadPendientes})
            </Opcion>
          )}
        </div>
      </div>

      {grupos.length === 0 ? (
        <p className="rounded-2xl bg-white p-4 text-center text-[16px] text-[#4A5A4E]" data-testid="sin-resultados">
          No hay registros con estos filtros.
        </p>
      ) : (
        <div className="space-y-5" data-testid="lista-historial">
          {grupos.map((g) => (
            <section key={g.fecha} aria-label={`Registros del ${g.fecha}`}>
              <h4 className="mb-2 text-[16px] font-bold capitalize text-[#1F4036]">
                {diaLargo(g.fecha)} {fechaCorta(g.fecha)}
                {g.fecha === hoy && <span className="ml-2 rounded-full bg-[#1F4036] px-2 py-0.5 text-[12px] font-bold normal-case text-[#F8F4E4]">Hoy</span>}
              </h4>
              <ul className="space-y-2">
                {g.registros.map((r) => (
                  <TarjetaRegistro key={r.id} registro={r} onAbrir={(x) => setModal({ tipo: 'detalle', registro: x })} onCompletar={(x) => setModal({ tipo: 'completar', registro: x })} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {modal?.tipo === 'detalle' && <ModalDetalle registro={modal.registro} onCerrar={cerrar} onEditar={() => setModal({ tipo: 'editar', registro: modal.registro })} onEliminar={() => setModal({ tipo: 'eliminar', registro: modal.registro })} />}

      {(modal?.tipo === 'editar' || modal?.tipo === 'completar') && (
        <ModalCentrado titulo={modal.tipo === 'completar' ? 'Completar cómo me sentí' : `Editar ${TEXTO_TIPO[modal.registro.tipo].toLowerCase()}`} onCerrar={cerrar}>
          {modal.registro.tipo === 'comida' && (
            <FormComida
              inicial={modal.registro}
              ahora={ahora}
              onCancelar={cerrar}
              onGuardar={(r) => {
                onActualizar(r);
                cerrar();
              }}
            />
          )}
          {modal.registro.tipo === 'sintoma' && (
            <FormSintoma
              inicial={modal.registro}
              ahora={ahora}
              onCancelar={cerrar}
              onGuardar={(r) => {
                onActualizar(r);
                cerrar();
              }}
            />
          )}
          {modal.registro.tipo === 'deposicion' && (
            <FormDeposicion
              inicial={modal.registro}
              ahora={ahora}
              onCancelar={cerrar}
              onGuardar={(r) => {
                onActualizar(r);
                cerrar();
              }}
            />
          )}
        </ModalCentrado>
      )}

      {modal?.tipo === 'eliminar' && (
        <ModalCentrado
          titulo="Eliminar registro"
          onCerrar={cerrar}
          pie={
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" onClick={cerrar} className={BOTON_SECUNDARIO}>
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onEliminar(modal.registro.id);
                  cerrar();
                }}
                className={BOTON_PELIGRO}
              >
                Eliminar este registro
              </button>
            </div>
          }
        >
          <p className="text-[16px]">
            Vas a eliminar este registro: <strong>{describirRegistro(modal.registro).titulo}</strong>, {fechaCorta(modal.registro.fecha)} {modal.registro.hora}. No se puede deshacer.
          </p>
        </ModalCentrado>
      )}
    </section>
  );
}

function ModalDetalle({ registro, onCerrar, onEditar, onEliminar }: { registro: Registro; onCerrar: () => void; onEditar: () => void; onEliminar: () => void }) {
  const { titulo, lineas } = describirRegistro(registro);
  return (
    <ModalCentrado
      titulo="Detalle del registro"
      onCerrar={onCerrar}
      pie={
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onEliminar} className={BOTON_SECUNDARIO}>
            <Trash2 className="h-5 w-5" aria-hidden="true" />
            Eliminar
          </button>
          <button type="button" onClick={onEditar} className={BOTON_PRIMARIO}>
            <Pencil className="h-5 w-5" aria-hidden="true" />
            Editar
          </button>
        </div>
      }
    >
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: COLOR_TIPO[registro.tipo] }}>
          <IconoTipo tipo={registro.tipo} className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-bold uppercase tracking-wide" style={{ color: COLOR_TIPO[registro.tipo] }}>
            {TEXTO_TIPO[registro.tipo]}
          </p>
          <p className="font-display text-[20px] font-bold text-[#1F4036]">{titulo}</p>
          <p className="text-[15px] capitalize text-[#4A5A4E]">
            {diaLargo(registro.fecha)} {fechaCorta(registro.fecha)}
            {registro.hora ? `, ${registro.hora}` : ''}
          </p>
        </div>
      </div>
      <ul className="mt-4 space-y-2" data-testid="detalle-lineas">
        {lineas.map((l) => (
          <li key={l} className="break-words rounded-xl bg-white px-3 py-2 text-[15px]">
            {l}
          </li>
        ))}
      </ul>
    </ModalCentrado>
  );
}

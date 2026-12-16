import { useRef, useState } from 'react';
import { Frown, Hourglass, Smile } from 'lucide-react';
import { MOMENTOS } from '../catalogos';
import { ESFUERZOS, URGENCIAS } from '../catalogos';
import { horaActual, hoyIso } from '../logica/fechas';
import {
  borradorComidaVacio,
  borradorDeposicionVacio,
  borradorDesdeRegistro,
  borradorSintomaVacio,
  construirComida,
  construirDeposicion,
  construirSintoma,
  MAX_ALIMENTOS,
  validarComida,
  validarDeposicion,
  validarSintoma,
  type BorradorComida,
  type BorradorDeposicion,
  type BorradorSintoma,
  type Errores,
} from '../logica/validacion';
import type { EvaluacionComida, Registro } from '../tipos';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CLASE_CAMPO, CLASE_ETIQUETA, MensajeError, Opcion } from '../ui';
import { EscalaBristol } from './Bristol';
import { CampoObservaciones, CamposFechaHora, DetalleSintomasCampos, OtrosFactores } from './Campos';
import { SelectorSintomas } from './SelectorSintomas';

interface PropsFormulario {
  /** Registro a editar. Sin él, el formulario crea uno nuevo. */
  inicial?: Registro;
  onGuardar: (registro: Registro) => void;
  onCancelar?: () => void;
  /** Reloj inyectable para las pruebas. */
  ahora?: () => Date;
}

const nuevoId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function ResumenErrores({ errores, refResumen }: { errores: Errores; refResumen: React.RefObject<HTMLDivElement | null> }) {
  const cantidad = Object.keys(errores).length;
  return (
    <div ref={refResumen} tabIndex={-1} className="focus:outline-none">
      {cantidad > 0 && (
        <p role="alert" className="rounded-xl border-2 border-[#B3261E] bg-[#FBE9C0] px-3 py-2 text-[15px] font-bold text-[#B3261E]">
          Faltan datos para guardar. Revisá los campos marcados.
        </p>
      )}
    </div>
  );
}

function Acciones({ editando, etiqueta, onCancelar }: { editando: boolean; etiqueta: string; onCancelar?: () => void }) {
  return (
    <div className="flex flex-wrap gap-3 pt-2">
      <button type="submit" className={BOTON_PRIMARIO}>
        {editando ? 'Guardar cambios' : etiqueta}
      </button>
      {onCancelar && (
        <button type="button" onClick={onCancelar} className={BOTON_SECUNDARIO}>
          Cancelar
        </button>
      )}
    </div>
  );
}

/* ---------- Comida ---------- */

export function FormComida({ inicial, onGuardar, onCancelar, ahora = () => new Date() }: PropsFormulario) {
  const hoy = hoyIso(ahora());
  const [b, setB] = useState<BorradorComida>(() =>
    inicial && inicial.tipo === 'comida' ? (borradorDesdeRegistro(inicial) as BorradorComida) : borradorComidaVacio(hoy, horaActual(ahora()))
  );
  const [errores, setErrores] = useState<Errores>({});
  const resumenRef = useRef<HTMLDivElement>(null);

  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    const encontrados = validarComida(b, hoy);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) {
      resumenRef.current?.focus();
      return;
    }
    onGuardar(construirComida(b, { id: inicial?.id ?? nuevoId(), ahora: ahora().getTime(), previo: inicial }));
  };

  const evaluaciones: ReadonlyArray<{ clave: EvaluacionComida; etiqueta: string; icono: React.ReactNode }> = [
    { clave: 'sin_sintomas', etiqueta: 'Sin síntomas', icono: <Smile className="h-5 w-5" aria-hidden="true" /> },
    { clave: 'con_sintomas', etiqueta: 'Con síntomas', icono: <Frown className="h-5 w-5" aria-hidden="true" /> },
    { clave: 'pendiente', etiqueta: 'Todavía no lo sé', icono: <Hourglass className="h-5 w-5" aria-hidden="true" /> },
  ];

  return (
    <form onSubmit={guardar} noValidate className="space-y-5" aria-label="Registrar comida">
      <ResumenErrores errores={errores} refResumen={resumenRef} />
      <CamposFechaHora fecha={b.fecha} hora={b.hora} hoy={hoy} errores={errores} onCambiar={(p) => setB({ ...b, ...p })} />

      <div>
        <p className={CLASE_ETIQUETA}>Momento de la comida</p>
        <div role="radiogroup" aria-label="Momento de la comida" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {MOMENTOS.map((m) => (
            <Opcion key={m.clave} seleccionada={b.momento === m.clave} onElegir={() => setB({ ...b, momento: m.clave })}>
              {m.etiqueta}
            </Opcion>
          ))}
        </div>
        {errores.momento && <MensajeError>{errores.momento}</MensajeError>}
      </div>

      <div>
        <label htmlFor="rs2-alimentos" className={CLASE_ETIQUETA}>
          ¿Qué comiste?
        </label>
        <textarea
          id="rs2-alimentos"
          value={b.alimentos}
          rows={3}
          maxLength={MAX_ALIMENTOS + 100}
          placeholder="Alimentos y preparaciones, con tus palabras"
          onChange={(e) => setB({ ...b, alimentos: e.target.value })}
          aria-invalid={Boolean(errores.alimentos)}
          className={`${CLASE_CAMPO} resize-y`}
        />
        {errores.alimentos && <MensajeError>{errores.alimentos}</MensajeError>}
        <p className="mt-1 text-[14px] text-[#4A5A4E]">No hace falta anotar cantidades ni calorías.</p>
      </div>

      <div>
        <p className={CLASE_ETIQUETA}>¿Cómo te sentiste?</p>
        <div role="radiogroup" aria-label="¿Cómo te sentiste?" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {evaluaciones.map((ev) => (
            <Opcion key={ev.clave} seleccionada={b.evaluacion === ev.clave} onElegir={() => setB({ ...b, evaluacion: ev.clave })}>
              {ev.icono}
              {ev.etiqueta}
            </Opcion>
          ))}
        </div>
        {b.evaluacion === 'pendiente' && (
          <p className="mt-1.5 text-[14px] text-[#4A5A4E]">Podés guardar la comida ahora y completar cómo te sentiste más tarde, desde el Historial.</p>
        )}
      </div>

      {b.evaluacion === 'con_sintomas' && (
        <section className="mm-rs2-entrada space-y-4 rounded-2xl border border-[#782438]/25 bg-[#FBE9C0]/30 p-3" aria-label="Síntomas de esta comida">
          <SelectorSintomas items={b.sintomas} onCambiar={(sintomas) => setB({ ...b, sintomas })} errores={errores} />
          {b.sintomas.length > 0 && (
            <DetalleSintomasCampos detalle={b.detalle} onCambiar={(detalle) => setB({ ...b, detalle })} asociadoAComida errores={errores} />
          )}
        </section>
      )}

      <CampoObservaciones
        valor={b.observaciones}
        onCambiar={(observaciones) => setB({ ...b, observaciones })}
        error={errores.observaciones}
        etiqueta={b.evaluacion === 'con_sintomas' && b.sintomas.length > 0 ? 'Observaciones generales (opcional)' : undefined}
      />
      <OtrosFactores factores={b.factores} onCambiar={(factores) => setB({ ...b, factores })} errores={errores} />
      <Acciones editando={Boolean(inicial)} etiqueta="Guardar comida" onCancelar={onCancelar} />
    </form>
  );
}

/* ---------- Síntomas ---------- */

export function FormSintoma({ inicial, onGuardar, onCancelar, ahora = () => new Date() }: PropsFormulario) {
  const hoy = hoyIso(ahora());
  const [b, setB] = useState<BorradorSintoma>(() =>
    inicial && inicial.tipo === 'sintoma' ? (borradorDesdeRegistro(inicial) as BorradorSintoma) : borradorSintomaVacio(hoy, horaActual(ahora()))
  );
  const [errores, setErrores] = useState<Errores>({});
  const resumenRef = useRef<HTMLDivElement>(null);

  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    const encontrados = validarSintoma(b, hoy);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) {
      resumenRef.current?.focus();
      return;
    }
    onGuardar(construirSintoma(b, { id: inicial?.id ?? nuevoId(), ahora: ahora().getTime(), previo: inicial }));
  };

  return (
    <form onSubmit={guardar} noValidate className="space-y-5" aria-label="Registrar síntoma">
      <ResumenErrores errores={errores} refResumen={resumenRef} />
      <p className="text-[15px] text-[#4A5A4E]">Podés registrar un síntoma en cualquier momento, aunque no esté relacionado con una comida.</p>
      <CamposFechaHora fecha={b.fecha} hora={b.hora} hoy={hoy} errores={errores} onCambiar={(p) => setB({ ...b, ...p })} />
      <SelectorSintomas items={b.sintomas} onCambiar={(sintomas) => setB({ ...b, sintomas })} errores={errores} />
      {b.sintomas.length > 0 && <DetalleSintomasCampos detalle={b.detalle} onCambiar={(detalle) => setB({ ...b, detalle })} asociadoAComida={false} errores={errores} />}
      <CampoObservaciones valor={b.observaciones} onCambiar={(observaciones) => setB({ ...b, observaciones })} error={errores.observaciones} etiqueta="Observaciones generales (opcional)" />
      <OtrosFactores factores={b.factores} onCambiar={(factores) => setB({ ...b, factores })} errores={errores} />
      <Acciones editando={Boolean(inicial)} etiqueta="Guardar síntomas" onCancelar={onCancelar} />
    </form>
  );
}

/* ---------- Deposición ---------- */

export function FormDeposicion({ inicial, onGuardar, onCancelar, ahora = () => new Date() }: PropsFormulario) {
  const hoy = hoyIso(ahora());
  const [b, setB] = useState<BorradorDeposicion>(() =>
    inicial && inicial.tipo === 'deposicion' ? (borradorDesdeRegistro(inicial) as BorradorDeposicion) : borradorDeposicionVacio(hoy, horaActual(ahora()))
  );
  const [errores, setErrores] = useState<Errores>({});
  const resumenRef = useRef<HTMLDivElement>(null);

  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    const encontrados = validarDeposicion(b, hoy);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) {
      resumenRef.current?.focus();
      return;
    }
    onGuardar(construirDeposicion(b, { id: inicial?.id ?? nuevoId(), ahora: ahora().getTime(), previo: inicial }));
  };

  return (
    <form onSubmit={guardar} noValidate className="space-y-5" aria-label="Registrar deposición">
      <ResumenErrores errores={errores} refResumen={resumenRef} />
      <CamposFechaHora fecha={b.fecha} hora={b.hora} hoy={hoy} errores={errores} onCambiar={(p) => setB({ ...b, ...p })} />
      <div>
        <p className={CLASE_ETIQUETA}>Tipo según la escala de Bristol</p>
        <EscalaBristol valor={b.bristol} onElegir={(bristol) => setB({ ...b, bristol })} />
        {errores.bristol && <MensajeError>{errores.bristol}</MensajeError>}
        <p className="mt-2 text-[14px] text-[#4A5A4E]">La escala describe la forma. No indica si algo está bien o mal.</p>
      </div>
      <div>
        <p className={CLASE_ETIQUETA}>Urgencia (opcional)</p>
        <div role="radiogroup" aria-label="Urgencia" className="flex flex-wrap gap-2">
          {URGENCIAS.map((u) => (
            <Opcion key={u.clave} seleccionada={b.urgencia === u.clave} onElegir={() => setB({ ...b, urgencia: b.urgencia === u.clave ? null : u.clave })}>
              {u.etiqueta}
            </Opcion>
          ))}
        </div>
      </div>
      <div>
        <p className={CLASE_ETIQUETA}>Esfuerzo (opcional)</p>
        <div role="radiogroup" aria-label="Esfuerzo" className="flex flex-wrap gap-2">
          {ESFUERZOS.map((u) => (
            <Opcion key={u.clave} seleccionada={b.esfuerzo === u.clave} onElegir={() => setB({ ...b, esfuerzo: b.esfuerzo === u.clave ? null : u.clave })}>
              {u.etiqueta}
            </Opcion>
          ))}
        </div>
      </div>
      <div>
        <p className={CLASE_ETIQUETA}>Sensación de evacuación incompleta (opcional)</p>
        <div role="radiogroup" aria-label="Sensación de evacuación incompleta" className="flex flex-wrap gap-2">
          <Opcion seleccionada={b.incompleta === true} onElegir={() => setB({ ...b, incompleta: b.incompleta === true ? null : true })}>
            Sí
          </Opcion>
          <Opcion seleccionada={b.incompleta === false} onElegir={() => setB({ ...b, incompleta: b.incompleta === false ? null : false })}>
            No
          </Opcion>
        </div>
      </div>
      <CampoObservaciones valor={b.observaciones} onCambiar={(observaciones) => setB({ ...b, observaciones })} error={errores.observaciones} />
      <OtrosFactores factores={b.factores} onCambiar={(factores) => setB({ ...b, factores })} errores={errores} />
      <Acciones editando={Boolean(inicial)} etiqueta="Guardar deposición" onCancelar={onCancelar} />
    </form>
  );
}

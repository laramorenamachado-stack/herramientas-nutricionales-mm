import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { DURACIONES, INICIOS_RELATIVOS, NIVELES_DESCANSO, NIVELES_ESTRES } from '../catalogos';
import type { Errores } from '../logica/validacion';
import { MAX_FACTOR_TEXTO, MAX_OBSERVACIONES } from '../logica/validacion';
import type { DetalleSintomas, FactoresContexto } from '../tipos';
import { CLASE_CAMPO, CLASE_ETIQUETA, MensajeError, Opcion } from '../ui';

export function CamposFechaHora({
  fecha,
  hora,
  hoy,
  errores,
  onCambiar,
}: {
  fecha: string;
  hora: string;
  hoy: string;
  errores: Errores;
  onCambiar: (parcial: { fecha?: string; hora?: string }) => void;
}) {
  const idFecha = useId();
  const idHora = useId();
  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label htmlFor={idFecha} className={CLASE_ETIQUETA}>
          Fecha
        </label>
        <input id={idFecha} type="date" value={fecha} max={hoy} onChange={(e) => onCambiar({ fecha: e.target.value })} aria-invalid={Boolean(errores.fecha)} className={CLASE_CAMPO} />
        {errores.fecha && <MensajeError>{errores.fecha}</MensajeError>}
      </div>
      <div>
        <label htmlFor={idHora} className={CLASE_ETIQUETA}>
          Hora
        </label>
        <input id={idHora} type="time" value={hora} onChange={(e) => onCambiar({ hora: e.target.value })} aria-invalid={Boolean(errores.hora)} className={CLASE_CAMPO} />
        {errores.hora && <MensajeError>{errores.hora}</MensajeError>}
      </div>
    </div>
  );
}

export function CampoObservaciones({
  valor,
  onCambiar,
  error,
  etiqueta = 'Observaciones (opcional)',
}: {
  valor: string;
  onCambiar: (v: string) => void;
  error?: string;
  etiqueta?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={CLASE_ETIQUETA}>
        {etiqueta}
      </label>
      <textarea
        id={id}
        value={valor}
        rows={3}
        maxLength={MAX_OBSERVACIONES + 100}
        onChange={(e) => onCambiar(e.target.value)}
        aria-invalid={Boolean(error)}
        className={`${CLASE_CAMPO} resize-y`}
      />
      {error && <MensajeError>{error}</MensajeError>}
    </div>
  );
}

function Plegable({ titulo, children, testId }: { titulo: string; children: React.ReactNode; testId: string }) {
  const [abierto, setAbierto] = useState(false);
  const idPanel = useId();
  return (
    <div className="rounded-xl border border-[#1F4036]/15 bg-white">
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls={idPanel}
        data-testid={testId}
        onClick={() => setAbierto((a) => !a)}
        className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[16px] font-bold text-[#1F4036] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
      >
        <span>{titulo}</span>
        <ChevronDown className={`h-5 w-5 shrink-0 transition-transform duration-200 ${abierto ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {abierto && (
        <div id={idPanel} className="mm-rs2-entrada space-y-4 border-t border-[#1F4036]/10 px-3 pb-4 pt-3">
          {children}
        </div>
      )}
    </div>
  );
}

/** Un registro anterior a V2.2 puede traer hora, duración o «continúa» a nivel del registro completo. */
const tieneDetalleGeneral = (d: DetalleSintomas): boolean => Boolean(d.inicioHora || d.duracion || d.continua === true || d.continua === false);

/**
 * Campos generales de los síntomas del registro. La hora, la duración y las observaciones de cada síntoma se cargan
 * dentro de cada síntoma. Acá queda solo la relación con la comida y, si el registro es anterior a V2.2, los datos
 * generales que ya tenía, que se conservan tal como estaban y no se reparten entre los síntomas.
 */
export function DetalleSintomasCampos({
  detalle,
  onCambiar,
  asociadoAComida,
  errores,
}: {
  detalle: DetalleSintomas;
  onCambiar: (d: DetalleSintomas) => void;
  asociadoAComida: boolean;
  errores: Errores;
}) {
  const idInicio = useId();
  const idRelativo = useId();
  const [conservaGeneral] = useState(() => tieneDetalleGeneral(detalle));
  if (!asociadoAComida && !conservaGeneral) return null;
  return (
    <Plegable titulo={conservaGeneral ? 'Detalles generales del registro' : 'Relación con la comida (opcional)'} testId="abrir-detalle-sintomas">
      {asociadoAComida && (
        <div>
          <label htmlFor={idRelativo} className={CLASE_ETIQUETA}>
            ¿Cuándo comenzaron, respecto de la comida?
          </label>
          <select
            id={idRelativo}
            value={detalle.inicioRelativo ?? ''}
            onChange={(e) => onCambiar({ ...detalle, inicioRelativo: (e.target.value || null) as DetalleSintomas['inicioRelativo'] })}
            className={CLASE_CAMPO}
          >
            <option value="">Sin indicar</option>
            {INICIOS_RELATIVOS.map((i) => (
              <option key={i.clave} value={i.clave}>
                {i.etiqueta}
              </option>
            ))}
          </select>
          <p className="mt-1 text-[14px] text-[#4A5A4E]">Describe cuándo ocurrió, no su causa.</p>
        </div>
      )}
      {conservaGeneral && (
        <>
          <p className="text-[14px] text-[#4A5A4E]">
            Estos datos se cargaron antes de que existieran los detalles individuales. Valen para todo el registro y no se asignan a cada síntoma.
          </p>
          <div>
            <label htmlFor={idInicio} className={CLASE_ETIQUETA}>
              Hora de inicio (general del registro)
            </label>
            <input
              id={idInicio}
              type="time"
              value={detalle.inicioHora ?? ''}
              onChange={(e) => onCambiar({ ...detalle, inicioHora: e.target.value })}
              aria-invalid={Boolean(errores.inicioHora)}
              className={CLASE_CAMPO}
            />
            {errores.inicioHora && <MensajeError>{errores.inicioHora}</MensajeError>}
          </div>
          <div>
            <p className={CLASE_ETIQUETA}>Duración aproximada (general del registro)</p>
            <div role="radiogroup" aria-label="Duración aproximada" className="flex flex-wrap gap-2">
              {DURACIONES.map((d) => (
                <Opcion key={d.clave} seleccionada={detalle.duracion === d.clave} onElegir={() => onCambiar({ ...detalle, duracion: detalle.duracion === d.clave ? null : d.clave })}>
                  {d.etiqueta}
                </Opcion>
              ))}
            </div>
          </div>
          <div>
            <p className={CLASE_ETIQUETA}>¿Los síntomas continúan? (general del registro)</p>
            <div role="radiogroup" aria-label="¿Los síntomas continúan?" className="flex flex-wrap gap-2">
              <Opcion seleccionada={detalle.continua === true} onElegir={() => onCambiar({ ...detalle, continua: detalle.continua === true ? null : true })}>
                Sí, continúan
              </Opcion>
              <Opcion seleccionada={detalle.continua === false} onElegir={() => onCambiar({ ...detalle, continua: detalle.continua === false ? null : false })}>
                Ya terminaron
              </Opcion>
            </div>
          </div>
        </>
      )}
    </Plegable>
  );
}

/** Otros factores. Todo es opcional y no se interpreta: solo queda anotado junto al registro. */
export function OtrosFactores({ factores, onCambiar, errores }: { factores: FactoresContexto; onCambiar: (f: FactoresContexto) => void; errores: Errores }) {
  const ids = { actividad: useId(), medicacion: useId(), otros: useId() };
  const texto = (campo: 'actividad' | 'medicacion' | 'otros', etiqueta: string) => (
    <div>
      <label htmlFor={ids[campo]} className={CLASE_ETIQUETA}>
        {etiqueta}
      </label>
      <input
        id={ids[campo]}
        type="text"
        value={factores[campo] ?? ''}
        maxLength={MAX_FACTOR_TEXTO + 50}
        onChange={(e) => onCambiar({ ...factores, [campo]: e.target.value })}
        aria-invalid={Boolean(errores[`factor-${campo}`])}
        className={CLASE_CAMPO}
      />
      {errores[`factor-${campo}`] && <MensajeError>{errores[`factor-${campo}`]}</MensajeError>}
    </div>
  );
  return (
    <Plegable titulo="Otros factores (opcional)" testId="abrir-otros-factores">
      <p className="text-[14px] text-[#4A5A4E]">Son datos de contexto para conversar en la consulta. No hace falta completarlos.</p>
      <div>
        <p className={CLASE_ETIQUETA}>Estrés percibido</p>
        <div role="radiogroup" aria-label="Estrés percibido" className="flex flex-wrap gap-2">
          {NIVELES_ESTRES.map((n) => (
            <Opcion key={n.clave} seleccionada={factores.estres === n.clave} onElegir={() => onCambiar({ ...factores, estres: factores.estres === n.clave ? null : n.clave })}>
              {n.etiqueta}
            </Opcion>
          ))}
        </div>
      </div>
      <div>
        <p className={CLASE_ETIQUETA}>Calidad del descanso</p>
        <div role="radiogroup" aria-label="Calidad del descanso" className="flex flex-wrap gap-2">
          {NIVELES_DESCANSO.map((n) => (
            <Opcion key={n.clave} seleccionada={factores.descanso === n.clave} onElegir={() => onCambiar({ ...factores, descanso: factores.descanso === n.clave ? null : n.clave })}>
              {n.etiqueta}
            </Opcion>
          ))}
        </div>
      </div>
      {texto('actividad', 'Actividad física')}
      {texto('medicacion', 'Medicación o suplementos')}
      {texto('otros', 'Otros acontecimientos relevantes')}
    </Plegable>
  );
}

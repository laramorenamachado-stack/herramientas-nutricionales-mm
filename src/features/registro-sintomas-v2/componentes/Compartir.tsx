import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, Share2 } from 'lucide-react';
import { REFERENCIA_BRISTOL, TEXTO_ACLARACION } from '../catalogos';
import { fechaConAnio, hoyIso, rangoDePeriodo } from '../logica/fechas';
import { generarResumen } from '../logica/resumen';
import type { PeriodoClave, Registro } from '../tipos';
import { BOTON_PRIMARIO, CLASE_CAMPO, CLASE_ETIQUETA, ModalCentrado, MensajeError, Opcion } from '../ui';

interface Props {
  registros: Registro[];
  onCerrar: () => void;
  ahora?: () => Date;
}

type Preset = PeriodoClave | 'rango';

/** Documento imprimible. Se genera en el navegador, sin servicios externos. */
export function DocumentoResumen({ registros, desde, hasta }: { registros: Registro[]; desde: string; hasta: string }) {
  const r = generarResumen(registros, { desde, hasta });
  return (
    <article className="mm-rs2-documento p-6 font-sans text-[12pt] leading-snug text-black">
      <h1 className="mb-1 text-[20pt] font-bold">Resumen de registros de alimentación y síntomas</h1>
      <p className="mb-4 text-[11pt]">
        Período: {fechaConAnio(desde)} al {fechaConAnio(hasta)}
      </p>
      <h2 className="mb-1 mt-4 text-[14pt] font-bold">Resumen descriptivo</h2>
      <ul className="ml-5 list-disc text-[11pt]">
        <li>Comidas registradas: {r.cifras.comidas}</li>
        <li>Comidas sin síntomas: {r.cifras.comidasSinSintomas}</li>
        <li>Comidas con síntomas: {r.cifras.comidasConSintomas}</li>
        <li>Comidas pendientes de evaluar: {r.cifras.comidasPendientes}</li>
        <li>Episodios sintomáticos (registros con al menos un síntoma): {r.cifras.episodios}</li>
        <li>Deposiciones registradas: {r.cifras.deposiciones}</li>
      </ul>
      {r.frecuencia.length > 0 && (
        <>
          <h2 className="mb-1 mt-4 text-[14pt] font-bold">Síntomas declarados, cantidad de episodios</h2>
          <ul className="ml-5 list-disc text-[11pt]">
            {r.frecuencia.map((f) => (
              <li key={f.clave}>
                {f.etiqueta}: {f.cantidad}
              </li>
            ))}
          </ul>
        </>
      )}
      {r.bristol.length > 0 && (
        <>
          <h2 className="mb-1 mt-4 text-[14pt] font-bold">Deposiciones por tipo de Bristol</h2>
          <ul className="ml-5 list-disc text-[11pt]">
            {r.bristol.map((b) => (
              <li key={b.tipo}>
                {b.titulo}: {b.cantidad}
              </li>
            ))}
          </ul>
        </>
      )}
      <h2 className="mb-1 mt-4 text-[14pt] font-bold">Detalle por día</h2>
      {r.dias.length === 0 && <p className="text-[11pt]">No hay registros en este período.</p>}
      {r.dias.map((d) => (
        <section key={d.fecha} className="mb-3 break-inside-avoid">
          <h3 className="border-b border-black text-[12pt] font-bold capitalize">{d.fechaTexto}</h3>
          <ul className="mt-1 space-y-1.5 text-[11pt]">
            {d.registros.map((x, i) => (
              <li key={`${d.fecha}-${i}`}>
                <p className="font-bold">
                  {x.hora ? `${x.hora} · ` : ''}
                  {x.tipo}: {x.titulo}
                </p>
                <ul className="ml-5 list-disc">
                  {x.lineas.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <hr className="my-4 border-black" />
      <p className="text-[10pt]">{TEXTO_ACLARACION}</p>
      <p className="mt-1 text-[10pt]">Los datos fueron declarados por la persona. Este resumen describe lo registrado y no incluye interpretación ni recomendaciones.</p>
      <p className="mt-1 text-[10pt]">Referencia de la escala de Bristol: {REFERENCIA_BRISTOL}</p>
    </article>
  );
}

export function Compartir({ registros, onCerrar, ahora = () => new Date() }: Props) {
  const hoy = hoyIso(ahora());
  const [preset, setPreset] = useState<Preset>('30');
  const [desde, setDesde] = useState(rangoDePeriodo('30', hoy).desde);
  const [hasta, setHasta] = useState(hoy);
  const [imprimiendo, setImprimiendo] = useState(false);

  const rango = useMemo(() => {
    if (preset === 'rango') return { desde, hasta };
    if (preset === 'todo') {
      const fechas = registros.map((r) => r.fecha).sort();
      return { desde: fechas[0] ?? hoy, hasta: hoy };
    }
    return rangoDePeriodo(preset, hoy);
  }, [preset, desde, hasta, registros, hoy]);

  const invalido = !rango.desde || !rango.hasta || rango.desde > rango.hasta;
  const cantidad = invalido ? 0 : generarResumen(registros, rango).total;

  /* Limpieza del modo impresión: se apaga al terminar o si el componente se desmonta. */
  useEffect(() => {
    if (!imprimiendo) return;
    const raiz = document.documentElement;
    const apagar = () => {
      raiz.classList.remove('mm-rs2-imprimiendo');
      setImprimiendo(false);
    };
    raiz.classList.add('mm-rs2-imprimiendo');
    window.addEventListener('afterprint', apagar, { once: true });
    const espera = window.setTimeout(() => {
      try {
        window.print();
      } catch {
        apagar();
      }
    }, 50);
    return () => {
      window.clearTimeout(espera);
      window.removeEventListener('afterprint', apagar);
      raiz.classList.remove('mm-rs2-imprimiendo');
    };
  }, [imprimiendo]);

  return (
    <>
      <ModalCentrado
        titulo="Compartir mis registros"
        onCerrar={onCerrar}
        pie={
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button type="button" onClick={() => setImprimiendo(true)} disabled={invalido || cantidad === 0} className={`${BOTON_PRIMARIO} disabled:opacity-50`}>
              <Printer className="h-5 w-5" aria-hidden="true" />
              Imprimir o guardar como PDF
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="flex items-start gap-2 text-[15px] text-[#4A5A4E]">
            <Share2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1F4036]" aria-hidden="true" />
            Armamos un resumen con tus registros del período para llevar a la consulta. Se genera en tu navegador y no se envía a ningún lado.
          </p>
          <div>
            <p className={CLASE_ETIQUETA}>Período</p>
            <div role="radiogroup" aria-label="Período del resumen" className="flex flex-wrap gap-2">
              {(
                [
                  ['7', 'Últimos 7 días'],
                  ['30', 'Últimos 30 días'],
                  ['todo', 'Todo'],
                  ['rango', 'Elegir fechas'],
                ] as const
              ).map(([clave, etiqueta]) => (
                <Opcion key={clave} seleccionada={preset === clave} onElegir={() => setPreset(clave)}>
                  {etiqueta}
                </Opcion>
              ))}
            </div>
          </div>
          {preset === 'rango' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="rs2-comp-desde" className={CLASE_ETIQUETA}>
                  Desde
                </label>
                <input id="rs2-comp-desde" type="date" value={desde} max={hoy} onChange={(e) => setDesde(e.target.value)} className={CLASE_CAMPO} />
              </div>
              <div>
                <label htmlFor="rs2-comp-hasta" className={CLASE_ETIQUETA}>
                  Hasta
                </label>
                <input id="rs2-comp-hasta" type="date" value={hasta} max={hoy} onChange={(e) => setHasta(e.target.value)} className={CLASE_CAMPO} />
              </div>
            </div>
          )}
          {invalido ? (
            <MensajeError>Revisá las fechas: la fecha inicial no puede ser posterior a la final.</MensajeError>
          ) : (
            <p className="rounded-xl bg-white p-3 text-[15px]" data-testid="cantidad-resumen" role="status">
              {cantidad === 0 ? 'No hay registros en este período.' : cantidad === 1 ? 'El resumen incluye 1 registro.' : `El resumen incluye ${cantidad} registros.`}
            </p>
          )}
          <p className="text-[14px] text-[#4A5A4E]">Se abre el cuadro de impresión de tu navegador. Ahí podés elegir «Guardar como PDF».</p>
        </div>
      </ModalCentrado>
      {imprimiendo && !invalido &&
        createPortal(
          <div className="mm-rs2-capa-impresion hidden" data-testid="capa-impresion">
            <DocumentoResumen registros={registros} desde={rango.desde} hasta={rango.hasta} />
          </div>,
          document.body
        )}
    </>
  );
}

import { useMemo, useState } from 'react';
import { BarChart3, ChevronLeft, ChevronRight, FlaskConical, Hourglass, Minus, Sprout } from 'lucide-react';
import { BRISTOL, INTENSIDADES } from '../catalogos';
import { generarEjemplo } from '../logica/ejemplo';
import { diaCorto, diasDeSemana, fechaConAnio, fechaCorta, fechaLarga, hoyIso, lunesDeSemana, rangoDePeriodo, sumarDias } from '../logica/fechas';
import {
  deposicionesDe,
  deposicionesPorDia,
  distribucionBristol,
  evolucionSemanal,
  frecuenciaSintomas,
  resumenPeriodo,
  type DiaEvolucion,
  type ModoFrecuencia,
} from '../logica/estadisticas';
import { opcionesDeSintomas } from '../logica/sintomas';
import type { PeriodoClave, Registro, TipoBristol } from '../tipos';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CLASE_CAMPO, Opcion } from '../ui';
import { IlustracionBristol } from './Bristol';
import { TarjetaRegistro } from './TarjetaRegistro';

interface Props {
  registros: Registro[];
  ahora?: () => Date;
  onIrARegistrar: () => void;
}

const PERIODOS: ReadonlyArray<{ clave: PeriodoClave; etiqueta: string }> = [
  { clave: '7', etiqueta: 'Últimos 7 días' },
  { clave: '30', etiqueta: 'Últimos 30 días' },
  { clave: 'todo', etiqueta: 'Todo' },
];

function Tarjeta({ titulo, children, testId }: { titulo: string; children: React.ReactNode; testId?: string }) {
  return (
    <section data-testid={testId} className="rounded-2xl border border-[#1F4036]/15 bg-white p-4 shadow-xs">
      <h4 className="mb-3 font-display text-[19px] font-semibold text-[#1F4036]">{titulo}</h4>
      {children}
    </section>
  );
}

function Cifra({ valor, etiqueta, color }: { valor: number; etiqueta: string; color: string }) {
  return (
    <div className="rounded-xl border border-[#1F4036]/10 bg-[#F8F4E4] p-3" data-testid={`cifra-${etiqueta}`}>
      <p className="font-display text-[28px] font-bold leading-none" style={{ color }}>
        {valor}
      </p>
      <p className="mt-1 text-[14px] font-bold leading-snug text-[#1A2B26]">{etiqueta}</p>
    </div>
  );
}

/** Gráfico semanal: una columna por día en escala fija de 1 a 5. Un día sin registros nunca se dibuja como intensidad 0. */
function GraficoSemanal({ dias, onElegirDia, seleccionado }: { dias: DiaEvolucion[]; onElegirDia: (fecha: string) => void; seleccionado: string | null }) {
  const ALTO = 140;
  return (
    <div role="group" aria-label="Intensidad máxima por día, escala de 1 a 5" className="flex gap-1.5 sm:gap-2">
      <div className="flex flex-col justify-between pb-[52px] pt-0 text-right text-[12px] font-bold text-[#4A5A4E]" style={{ height: ALTO + 52 }} aria-hidden="true">
        {[5, 4, 3, 2, 1].map((n) => (
          <span key={n} className="leading-none">
            {n}
          </span>
        ))}
      </div>
      <div className="grid flex-1 grid-cols-7 gap-1 sm:gap-2">
        {dias.map((d) => {
          const nivel = d.maxIntensidad ? INTENSIDADES.find((i) => i.nivel === d.maxIntensidad)! : null;
          const activo = seleccionado === d.fecha;
          const descripcion =
            d.estado === 'con_sintomas' && nivel
              ? `intensidad máxima ${nivel.nivel}, ${nivel.etiqueta}`
              : d.estado === 'sin_sintomas'
                ? 'sin síntomas declarados'
                : d.estado === 'otros_sintomas'
                  ? 'otros síntomas, no el elegido'
                  : 'sin registros';
          return (
            <button
              key={d.fecha}
              type="button"
              data-testid={`dia-${d.fecha}`}
              data-estado={d.estado}
              aria-pressed={activo}
              aria-label={`${fechaLarga(d.fecha)}: ${descripcion}`}
              onClick={() => onElegirDia(d.fecha)}
              className={`flex flex-col items-center rounded-xl border-2 px-0.5 pb-1 pt-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
                activo ? 'border-[#1F4036] bg-[#E6E8C8]' : 'border-transparent hover:bg-[#F8F4E4]'
              }`}
            >
              <span className="relative flex w-full items-end justify-center rounded-lg bg-[#F8F4E4]" style={{ height: ALTO }}>
                {[1, 2, 3, 4].map((n) => (
                  <span key={n} aria-hidden="true" className="absolute left-0 right-0 border-t border-dashed border-[#1F4036]/10" style={{ bottom: (n / 5) * ALTO }} />
                ))}
                {d.estado === 'con_sintomas' && nivel && (
                  <span
                    aria-hidden="true"
                    className="mm-rs2-barra relative w-[70%] max-w-[36px] rounded-t-lg border border-[#1A2B26]/30"
                    style={{ height: (nivel.nivel / 5) * ALTO, backgroundColor: nivel.fondo }}
                  >
                    <span className="absolute inset-x-0 top-0.5 text-center text-[13px] font-bold" style={{ color: nivel.texto }}>
                      {nivel.nivel}
                    </span>
                  </span>
                )}
                {d.estado === 'sin_sintomas' && (
                  <span aria-hidden="true" className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#E6E8C8] text-[#1F4036] ring-1 ring-[#5F6B31]">
                    <Sprout className="h-4 w-4" />
                  </span>
                )}
                {d.estado === 'otros_sintomas' && (
                  <span aria-hidden="true" className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#4A5A4E] ring-1 ring-[#4A5A4E]/40">
                    <Minus className="h-4 w-4" />
                  </span>
                )}
                {d.estado === 'sin_registros' && (
                  <span aria-hidden="true" className="mb-3 h-1.5 w-5 rounded-full border border-dashed border-[#4A5A4E]/50" />
                )}
              </span>
              <span className="mt-1 text-[13px] font-bold capitalize text-[#1A2B26]">{diaCorto(d.fecha)}</span>
              <span className="text-[12px] tabular-nums text-[#4A5A4E]">{d.fecha.slice(8)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LeyendaSemanal() {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-[#1A2B26]">
      <li className="flex items-center gap-1.5">
        <span className="h-3 w-5 rounded-sm border border-[#1A2B26]/30" style={{ background: 'linear-gradient(90deg,#F3E6C4,#E8742A,#782438)' }} aria-hidden="true" />
        Intensidad máxima del día (1 a 5)
      </li>
      <li className="flex items-center gap-1.5">
        <Sprout className="h-4 w-4 text-[#5F6B31]" aria-hidden="true" />
        Sin síntomas declarados
      </li>
      <li className="flex items-center gap-1.5">
        <span className="h-1.5 w-5 rounded-full border border-dashed border-[#4A5A4E]/60" aria-hidden="true" />
        Sin registros (no es intensidad 0)
      </li>
    </ul>
  );
}

function BarrasFrecuencia({ items }: { items: { clave: string; etiqueta: string; cantidad: number }[] }) {
  const maximo = Math.max(1, ...items.map((i) => i.cantidad));
  return (
    <ul className="space-y-2" data-testid="lista-frecuencia">
      {items.map((i) => (
        <li key={i.clave} className="grid grid-cols-[minmax(0,9rem)_1fr_2rem] items-center gap-2 sm:grid-cols-[minmax(0,12rem)_1fr_2.5rem]">
          <span className="truncate text-[15px] font-bold text-[#1A2B26]">{i.etiqueta}</span>
          <span className="h-4 overflow-hidden rounded-full bg-[#F8F4E4]" aria-hidden="true">
            <span className="block h-full rounded-full bg-[#782438] transition-all duration-300" style={{ width: `${(i.cantidad / maximo) * 100}%` }} />
          </span>
          <span className="text-right text-[15px] font-bold tabular-nums text-[#782438]">{i.cantidad}</span>
        </li>
      ))}
    </ul>
  );
}

export function MiEvolucion({ registros: registrosPersonales, ahora = () => new Date(), onIrARegistrar }: Props) {
  const hoy = hoyIso(ahora());
  const [periodo, setPeriodo] = useState<PeriodoClave>('7');
  const [lunes, setLunes] = useState(() => lunesDeSemana(hoy));
  const [filtro, setFiltro] = useState<string | null>(null);
  const [modoFrecuencia, setModoFrecuencia] = useState<ModoFrecuencia>('episodios');
  const [diaElegido, setDiaElegido] = useState<string | null>(null);
  const [bristolElegido, setBristolElegido] = useState<TipoBristol | null>(null);
  const [diaDeposicion, setDiaDeposicion] = useState<string | null>(null);
  const [verEjemplo, setVerEjemplo] = useState(false);
  const [ejemplo, setEjemplo] = useState<Registro[]>([]);

  /* Los datos de ejemplo viven solo en memoria y nunca se mezclan con los personales. */
  const registros = verEjemplo ? ejemplo : registrosPersonales;
  const vacio = registrosPersonales.length === 0 && !verEjemplo;

  const rango = useMemo(() => {
    if (periodo === 'todo') {
      const fechas = registros.map((r) => r.fecha).sort();
      return { desde: fechas[0] ?? hoy, hasta: hoy };
    }
    return rangoDePeriodo(periodo, hoy);
  }, [periodo, registros, hoy]);

  const resumen = resumenPeriodo(registros, rango);
  const opcionesSintomas = useMemo(() => opcionesDeSintomas(registros), [registros]);
  const semana = evolucionSemanal(registros, lunes, filtro);
  const frecuencia = frecuenciaSintomas(registros, rango, modoFrecuencia);
  const porDia = deposicionesPorDia(registros, rango);
  const distribucion = distribucionBristol(registros, rango);
  const cronologia = deposicionesDe(registros, rango);
  const esSemanaActual = lunes === lunesDeSemana(hoy);
  const diasSemana = diasDeSemana(lunes);
  const maxPorDia = Math.max(1, ...porDia.map((d) => d.cantidad));
  const maxDistribucion = Math.max(1, ...Object.values(distribucion));

  const registrosDelDia = diaElegido ? registros.filter((r) => r.fecha === diaElegido) : [];
  const registrosDeposicionDia = diaDeposicion ? cronologia.filter((r) => r.fecha === diaDeposicion) : [];
  const registrosDelTipo = bristolElegido ? cronologia.filter((r) => r.tipo === 'deposicion' && r.bristol === bristolElegido) : [];

  const activarEjemplo = () => {
    setEjemplo(generarEjemplo(hoy));
    setVerEjemplo(true);
    setLunes(lunesDeSemana(hoy));
    setPeriodo('30');
    setDiaElegido(null);
    setBristolElegido(null);
    setDiaDeposicion(null);
  };

  if (vacio) {
    return (
      <section className="mm-rs2-entrada rounded-2xl border-2 border-dashed border-[#1F4036]/30 bg-white p-6 text-center" aria-labelledby="rs2-vacio-evolucion" data-testid="vacio-evolucion">
        <span className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#E6E8C8] text-[#1F4036]">
          <BarChart3 className="h-8 w-8" aria-hidden="true" />
        </span>
        <h3 id="rs2-vacio-evolucion" className="font-display text-[22px] font-bold text-[#1F4036]">
          Todavía no hay datos para mostrar
        </h3>
        <p className="mx-auto mt-2 max-w-md text-[16px] text-[#4A5A4E]">Cuando registres comidas, síntomas o deposiciones, acá vas a ver cómo evolucionan semana a semana.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onIrARegistrar} className={BOTON_PRIMARIO}>
            Hacer mi primer registro
          </button>
          <button type="button" onClick={activarEjemplo} className={BOTON_SECUNDARIO}>
            <FlaskConical className="h-5 w-5" aria-hidden="true" />
            Ver ejemplo
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mm-rs2-entrada space-y-4" aria-label="Mi evolución">
      {verEjemplo && (
        <div role="status" data-testid="banner-ejemplo" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#B4500F] bg-[#FBE9C0] p-3">
          <p className="flex items-center gap-2 text-[15px] font-bold text-[#7A3A08]">
            <FlaskConical className="h-5 w-5 shrink-0" aria-hidden="true" />
            Estás viendo datos de ejemplo. Son ficticios, no se guardan y no incluyen tus registros.
          </p>
          <button
            type="button"
            onClick={() => {
              setVerEjemplo(false);
              setEjemplo([]);
              setDiaElegido(null);
              setBristolElegido(null);
              setDiaDeposicion(null);
            }}
            className={BOTON_SECUNDARIO}
          >
            Salir del ejemplo
          </button>
        </div>
      )}

      <div role="radiogroup" aria-label="Período" className="flex flex-wrap gap-2">
        {PERIODOS.map((p) => (
          <Opcion key={p.clave} seleccionada={periodo === p.clave} onElegir={() => setPeriodo(p.clave)} className="min-h-[44px]">
            {p.etiqueta}
          </Opcion>
        ))}
      </div>

      <Tarjeta titulo="Resumen del período" testId="resumen-periodo">
        <p className="mb-3 text-[14px] text-[#4A5A4E]">
          {periodo === 'todo' ? `Desde ${fechaConAnio(rango.desde)}` : `Del ${fechaConAnio(rango.desde)}`} al {fechaConAnio(rango.hasta)}. Un episodio sintomático es un registro, de comida o de síntoma, con al menos un síntoma.
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Cifra valor={resumen.comidas} etiqueta="Comidas registradas" color="#5F6B31" />
          <Cifra valor={resumen.comidasSinSintomas} etiqueta="Comidas sin síntomas" color="#1F4036" />
          <Cifra valor={resumen.comidasConSintomas} etiqueta="Comidas con síntomas" color="#782438" />
          <Cifra valor={resumen.comidasPendientes} etiqueta="Pendientes de evaluar" color="#B4500F" />
          <Cifra valor={resumen.episodios} etiqueta="Episodios sintomáticos" color="#782438" />
          <Cifra valor={resumen.deposiciones} etiqueta="Deposiciones registradas" color="#B4500F" />
        </div>
        {resumen.comidasPendientes > 0 && (
          <p className="mt-3 flex items-center gap-2 text-[14px] text-[#7A3A08]">
            <Hourglass className="h-4 w-4 shrink-0" aria-hidden="true" />
            Las comidas pendientes no se cuentan ni como con síntomas ni como sin síntomas.
          </p>
        )}
      </Tarjeta>

      <Tarjeta titulo="Evolución semanal de síntomas" testId="grafico-semanal">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setLunes(sumarDias(lunes, -7));
              setDiaElegido(null);
            }}
            aria-label="Semana anterior"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#1F4036]/25 bg-white text-[#1F4036] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <p className="min-w-0 flex-1 text-center text-[15px] font-bold text-[#1A2B26]" data-testid="rango-semana" aria-live="polite">
            {fechaCorta(diasSemana[0])} a {fechaCorta(diasSemana[6])}
          </p>
          <button
            type="button"
            onClick={() => {
              setLunes(sumarDias(lunes, 7));
              setDiaElegido(null);
            }}
            disabled={esSemanaActual}
            aria-label="Semana siguiente"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#1F4036]/25 bg-white text-[#1F4036] hover:bg-[#E6E8C8]/60 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
          {!esSemanaActual && (
            <button
              type="button"
              onClick={() => {
                setLunes(lunesDeSemana(hoy));
                setDiaElegido(null);
              }}
              className="min-h-[44px] rounded-xl border-2 border-[#1F4036]/25 bg-white px-3 text-[15px] font-bold text-[#1F4036] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
            >
              Volver a esta semana
            </button>
          )}
        </div>
        <label htmlFor="rs2-filtro-sintoma" className="mb-1 block text-[15px] font-bold">
          Síntoma
        </label>
        <select
          id="rs2-filtro-sintoma"
          value={filtro ?? ''}
          onChange={(e) => {
            setFiltro(e.target.value || null);
            setDiaElegido(null);
          }}
          className={`${CLASE_CAMPO} mb-3 sm:max-w-xs`}
        >
          <option value="">Todos los síntomas</option>
          {opcionesSintomas.map((s) => (
            <option key={s.clave} value={s.clave}>
              {s.etiqueta}
            </option>
          ))}
        </select>
        <GraficoSemanal dias={semana} seleccionado={diaElegido} onElegirDia={(f) => setDiaElegido(diaElegido === f ? null : f)} />
        <LeyendaSemanal />
        {diaElegido && (
          <div className="mt-4" data-testid="detalle-dia">
            <p className="mb-2 text-[16px] font-bold text-[#1F4036] capitalize">{fechaLarga(diaElegido)}</p>
            {registrosDelDia.length === 0 ? (
              <p className="rounded-xl bg-[#F8F4E4] p-3 text-[15px] text-[#4A5A4E]">No hay registros este día. Eso no significa que no hayas tenido síntomas.</p>
            ) : (
              <ul className="space-y-2">
                {[...registrosDelDia]
                  .sort((a, b) => a.hora.localeCompare(b.hora))
                  .map((r) => (
                    <TarjetaRegistro key={r.id} registro={r} />
                  ))}
              </ul>
            )}
          </div>
        )}
      </Tarjeta>

      <Tarjeta titulo="Frecuencia de síntomas" testId="frecuencia-sintomas">
        <div role="radiogroup" aria-label="Qué contar" className="mb-3 flex flex-wrap gap-2">
          <Opcion seleccionada={modoFrecuencia === 'episodios'} onElegir={() => setModoFrecuencia('episodios')} className="min-h-[44px]">
            Episodios
          </Opcion>
          <Opcion seleccionada={modoFrecuencia === 'dias'} onElegir={() => setModoFrecuencia('dias')} className="min-h-[44px]">
            Días con el síntoma
          </Opcion>
        </div>
        <p className="mb-3 text-[14px] text-[#4A5A4E]">
          {modoFrecuencia === 'episodios' ? 'Cantidad de registros que incluyen cada síntoma.' : 'Cantidad de días distintos en que apareció cada síntoma.'}
        </p>
        {frecuencia.length === 0 ? <p className="rounded-xl bg-[#F8F4E4] p-3 text-[15px] text-[#4A5A4E]">No hay síntomas registrados en este período.</p> : <BarrasFrecuencia items={frecuencia} />}
      </Tarjeta>

      <Tarjeta titulo="Evolución de las deposiciones" testId="evolucion-deposiciones">
        {cronologia.length === 0 ? (
          <p className="rounded-xl bg-[#F8F4E4] p-3 text-[15px] text-[#4A5A4E]">No hay deposiciones registradas en este período.</p>
        ) : (
          <div className="space-y-5">
            <div>
              <p className="mb-2 text-[15px] font-bold">Cantidad por día</p>
              <div className="flex items-end gap-1 overflow-x-auto pb-1" role="group" aria-label="Deposiciones por día" style={{ minHeight: 96 }}>
                {porDia.map((d) => (
                  <button
                    key={d.fecha}
                    type="button"
                    data-testid={`deposiciones-${d.fecha}`}
                    aria-pressed={diaDeposicion === d.fecha}
                    aria-label={`${fechaLarga(d.fecha)}: ${d.cantidad} deposiciones`}
                    onClick={() => setDiaDeposicion(diaDeposicion === d.fecha ? null : d.fecha)}
                    className={`flex min-w-[30px] flex-1 flex-col items-center rounded-lg border-2 px-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
                      diaDeposicion === d.fecha ? 'border-[#1F4036] bg-[#E6E8C8]' : 'border-transparent hover:bg-[#F8F4E4]'
                    }`}
                  >
                    <span className="text-[12px] font-bold tabular-nums text-[#B4500F]">{d.cantidad}</span>
                    <span className="flex h-16 w-full items-end justify-center">
                      <span className="mm-rs2-barra w-[60%] rounded-t-md bg-[#B4500F]" style={{ height: d.cantidad === 0 ? 2 : (d.cantidad / maxPorDia) * 64, opacity: d.cantidad === 0 ? 0.3 : 1 }} aria-hidden="true" />
                    </span>
                    <span className="text-[11px] tabular-nums text-[#4A5A4E]">{d.fecha.slice(8)}/{d.fecha.slice(5, 7)}</span>
                  </button>
                ))}
              </div>
              {diaDeposicion && (
                <div className="mt-3" data-testid="detalle-dia-deposiciones">
                  <p className="mb-2 text-[16px] font-bold capitalize text-[#1F4036]">{fechaLarga(diaDeposicion)}</p>
                  {registrosDeposicionDia.length === 0 ? (
                    <p className="rounded-xl bg-[#F8F4E4] p-3 text-[15px] text-[#4A5A4E]">No hay deposiciones registradas este día.</p>
                  ) : (
                    <ul className="space-y-2">
                      {registrosDeposicionDia.map((r) => (
                        <TarjetaRegistro key={r.id} registro={r} />
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div>
              <p className="mb-1 text-[15px] font-bold">Distribución por tipo de Bristol</p>
              <p className="mb-2 text-[14px] text-[#4A5A4E]">Tocá un tipo o un día para ver sus registros. La escala describe formas, no se promedia.</p>
              <ul className="space-y-1.5" data-testid="distribucion-bristol">
                {BRISTOL.map((b) => (
                  <li key={b.tipo}>
                    <button
                      type="button"
                      onClick={() => setBristolElegido(bristolElegido === b.tipo ? null : b.tipo)}
                      aria-pressed={bristolElegido === b.tipo}
                      aria-label={`Tipo ${b.tipo}: ${distribucion[b.tipo]} registros`}
                      className={`grid w-full grid-cols-[2.75rem_3rem_1fr_2rem] items-center gap-2 rounded-xl border-2 p-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
                        bristolElegido === b.tipo ? 'border-[#1F4036] bg-[#E6E8C8]' : 'border-transparent hover:bg-[#F8F4E4]'
                      }`}
                    >
                      <span className="text-[15px] font-bold text-[#1F4036]">Tipo {b.tipo}</span>
                      <IlustracionBristol tipo={b.tipo} className="h-7 w-12" />
                      <span className="h-3.5 overflow-hidden rounded-full bg-[#F8F4E4]" aria-hidden="true">
                        <span className="block h-full rounded-full bg-[#B4500F] transition-all duration-300" style={{ width: `${(distribucion[b.tipo] / maxDistribucion) * 100}%` }} />
                      </span>
                      <span className="text-right text-[15px] font-bold tabular-nums text-[#B4500F]">{distribucion[b.tipo]}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {bristolElegido && (
                <div className="mt-3" data-testid="detalle-bristol">
                  <ul className="space-y-2">
                    {registrosDelTipo.length === 0 ? (
                      <li className="rounded-xl bg-[#F8F4E4] p-3 text-[15px] text-[#4A5A4E]">No hay registros de tipo {bristolElegido} en este período.</li>
                    ) : (
                      registrosDelTipo.map((r) => <TarjetaRegistro key={r.id} registro={r} />)
                    )}
                  </ul>
                </div>
              )}
            </div>

            <div>
              <p className="mb-2 text-[15px] font-bold">Evolución cronológica</p>
              <ol className="flex flex-wrap gap-1.5" data-testid="cronologia-bristol" aria-label="Tipos de Bristol en orden cronológico">
                {cronologia.map((r) =>
                  r.tipo === 'deposicion' ? (
                    <li key={r.id}>
                      <span
                        title={`${fechaCorta(r.fecha)} ${r.hora}, tipo ${r.bristol}`}
                        aria-label={`${fechaCorta(r.fecha)} ${r.hora}, tipo ${r.bristol}`}
                        role="img"
                        className="flex h-11 min-w-[44px] flex-col items-center justify-center rounded-xl border-2 border-[#B4500F]/50 bg-[#FBE9C0]/50 px-1 text-[#7A3A08]"
                      >
                        <span className="text-[15px] font-bold leading-none">{r.bristol}</span>
                        <span className="text-[10px] tabular-nums leading-none">{r.fecha.slice(8)}/{r.fecha.slice(5, 7)}</span>
                      </span>
                    </li>
                  ) : null
                )}
              </ol>
            </div>
          </div>
        )}
      </Tarjeta>

    </section>
  );
}

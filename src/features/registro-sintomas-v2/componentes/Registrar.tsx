import { useState } from 'react';
import { Activity, ArrowLeft, CheckCircle2, CircleDot, Hourglass, Utensils } from 'lucide-react';
import type { Registro } from '../tipos';
import { BOTON_SECUNDARIO } from '../ui';
import { FormComida, FormDeposicion, FormSintoma } from './Formularios';

type Vista = 'inicio' | 'comida' | 'sintoma' | 'deposicion';

interface Props {
  pendientes: number;
  onGuardar: (registro: Registro) => void;
  onVerPendientes: () => void;
  onVerHistorial: () => void;
  ahora?: () => Date;
}

const ACCIONES: ReadonlyArray<{ vista: Exclude<Vista, 'inicio'>; titulo: string; texto: string; color: string; icono: React.ReactNode }> = [
  { vista: 'comida', titulo: 'Registrar comida', texto: 'Qué comiste y cómo te sentiste. Si todavía no lo sabés, lo completás después.', color: '#5F6B31', icono: <Utensils className="h-6 w-6" aria-hidden="true" /> },
  { vista: 'sintoma', titulo: 'Registrar síntoma', texto: 'Anotá lo que sentís, con o sin relación con una comida.', color: '#782438', icono: <Activity className="h-6 w-6" aria-hidden="true" /> },
  { vista: 'deposicion', titulo: 'Registrar deposición', texto: 'Elegí el tipo en la escala de Bristol. Podés anotar varias por día.', color: '#B4500F', icono: <CircleDot className="h-6 w-6" aria-hidden="true" /> },
];

export function Registrar({ pendientes, onGuardar, onVerPendientes, onVerHistorial, ahora }: Props) {
  const [vista, setVista] = useState<Vista>('inicio');
  const [guardado, setGuardado] = useState(false);

  const alGuardar = (registro: Registro) => {
    onGuardar(registro);
    setGuardado(true);
    setVista('inicio');
  };

  if (vista !== 'inicio') {
    const accion = ACCIONES.find((a) => a.vista === vista)!;
    return (
      <section className="mm-rs2-entrada" aria-labelledby="rs2-titulo-registrar">
        <button type="button" onClick={() => setVista('inicio')} className="mb-3 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-bold text-[#1F4036] underline underline-offset-4">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver
        </button>
        <h3 id="rs2-titulo-registrar" className="mb-4 flex items-center gap-2 font-display text-[22px] font-bold text-[#1F4036]">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl text-white" style={{ backgroundColor: accion.color }}>
            {accion.icono}
          </span>
          {accion.titulo}
        </h3>
        {vista === 'comida' && <FormComida onGuardar={alGuardar} onCancelar={() => setVista('inicio')} ahora={ahora} />}
        {vista === 'sintoma' && <FormSintoma onGuardar={alGuardar} onCancelar={() => setVista('inicio')} ahora={ahora} />}
        {vista === 'deposicion' && <FormDeposicion onGuardar={alGuardar} onCancelar={() => setVista('inicio')} ahora={ahora} />}
      </section>
    );
  }

  return (
    <section className="mm-rs2-entrada space-y-4" aria-labelledby="rs2-titulo-registrar">
      <h3 id="rs2-titulo-registrar" className="font-display text-[22px] font-bold text-[#1F4036]">
        ¿Qué querés registrar?
      </h3>

      {guardado && (
        <div role="status" data-testid="registro-guardado" className="mm-rs2-pop flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#5F6B31] bg-[#E6E8C8] p-3">
          <p className="flex items-center gap-2 text-[16px] font-bold text-[#1F4036]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            Registro guardado en este navegador.
          </p>
          <button type="button" onClick={onVerHistorial} className={BOTON_SECUNDARIO}>
            Ver en el Historial
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {ACCIONES.map((a) => (
          <button
            key={a.vista}
            type="button"
            onClick={() => {
              setGuardado(false);
              setVista(a.vista);
            }}
            className="group flex min-h-[132px] flex-col justify-between rounded-2xl border-2 border-[#1F4036]/15 bg-white p-4 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#1F4036]/40 hover:shadow-md active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl text-white transition-transform duration-150 group-hover:scale-105" style={{ backgroundColor: a.color }}>
              {a.icono}
            </span>
            <span>
              <span className="mt-3 block font-display text-[19px] font-semibold text-[#1F4036]">{a.titulo}</span>
              <span className="mt-1 block text-[14px] leading-snug text-[#4A5A4E]">{a.texto}</span>
            </span>
          </button>
        ))}
      </div>

      {pendientes > 0 && (
        <button
          type="button"
          onClick={onVerPendientes}
          data-testid="ir-a-pendientes"
          className="flex w-full items-center gap-3 rounded-2xl border-2 border-[#B4500F] bg-[#FBE9C0]/60 p-3 text-left transition-colors hover:bg-[#FBE9C0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
        >
          <Hourglass className="h-6 w-6 shrink-0 text-[#7A3A08]" aria-hidden="true" />
          <span className="text-[15px] font-bold text-[#7A3A08]">
            {pendientes === 1 ? 'Tenés 1 comida pendiente de evaluar.' : `Tenés ${pendientes} comidas pendientes de evaluar.`} Tocá para completar cómo te sentiste.
          </span>
        </button>
      )}
    </section>
  );
}

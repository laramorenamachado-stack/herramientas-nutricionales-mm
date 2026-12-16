import { useId, useRef, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { INTENSIDADES, SINTOMAS } from '../catalogos';
import type { BorradorSintomaItem, Errores } from '../logica/validacion';
import { MAX_OTRO_SINTOMA } from '../logica/validacion';
import { MAX_PERSONALIZADOS, claveDeSintoma, normalizarTexto, predefinidoConEseNombre } from '../logica/sintomas';
import type { ClaveSintoma, Intensidad } from '../tipos';
import { BOTON_SECUNDARIO, CLASE_CAMPO, MensajeError, Opcion } from '../ui';

interface Props {
  items: BorradorSintomaItem[];
  onCambiar: (items: BorradorSintomaItem[]) => void;
  errores: Errores;
}

/** Escala visual de cinco niveles. Nunca llega preseleccionada. El número y el texto acompañan siempre al color. */
export function EscalaIntensidad({
  nombre,
  valor,
  onElegir,
}: {
  nombre: string;
  valor: Intensidad | null;
  onElegir: (nivel: Intensidad) => void;
}) {
  return (
    <div role="radiogroup" aria-label={`Intensidad de ${nombre}`} className="grid grid-cols-5 gap-1.5 sm:gap-2">
      {INTENSIDADES.map((i) => {
        const activa = valor === i.nivel;
        return (
          <button
            key={i.nivel}
            type="button"
            role="radio"
            aria-checked={activa}
            data-testid={`intensidad-${i.nivel}`}
            onClick={() => onElegir(i.nivel)}
            style={activa ? { backgroundColor: i.fondo, color: i.texto, borderColor: '#1A2B26' } : { borderColor: i.fondo }}
            className={`relative flex min-h-[64px] flex-col items-center justify-center rounded-xl border-2 px-0.5 py-1.5 text-center transition-all duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
              activa ? 'mm-rs2-pop border-[3px] shadow-md' : 'bg-white text-[#1A2B26] hover:brightness-95'
            }`}
          >
            <span
              aria-hidden="true"
              className="mb-0.5 h-2 w-8 rounded-full"
              style={{ backgroundColor: i.fondo, border: activa ? '1px solid rgba(0,0,0,0.25)' : '1px solid rgba(26,43,38,0.2)' }}
            />
            <span className="text-[18px] font-bold leading-none">{i.nivel}</span>
            <span className="mt-0.5 text-[12px] font-bold leading-tight sm:text-[13px]">{i.etiqueta}</span>
            {activa && <Check className="absolute right-1 top-1 h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

const PREDEFINIDOS = SINTOMAS.filter((s) => s.clave !== 'otro');

export function SelectorSintomas({ items, onCambiar, errores }: Props) {
  const personalizados = items.filter((i) => i.clave === 'otro');
  const [otroAbierto, setOtroAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const [errorOtro, setErrorOtro] = useState('');
  const [aviso, setAviso] = useState('');
  const entradaRef = useRef<HTMLInputElement>(null);
  const idPanel = useId();
  const idEntrada = useId();

  const seleccionado = (clave: ClaveSintoma) => items.some((i) => i.clave === clave);

  const alternar = (clave: ClaveSintoma) => {
    if (seleccionado(clave)) onCambiar(items.filter((i) => i.clave !== clave));
    else onCambiar([...items, { clave, otroTexto: '', intensidad: null }]);
  };
  const cambiarIntensidad = (identidad: string, intensidad: Intensidad) =>
    onCambiar(items.map((i) => (claveDeSintoma(i) === identidad ? { ...i, intensidad } : i)));
  const quitar = (identidad: string) => onCambiar(items.filter((i) => claveDeSintoma(i) !== identidad));

  const agregarPersonalizado = () => {
    const limpio = texto.replace(/\s+/g, ' ').trim();
    if (limpio === '') {
      setErrorOtro('Escribí el nombre del síntoma antes de agregarlo.');
      entradaRef.current?.focus();
      return;
    }
    if (limpio.length > MAX_OTRO_SINTOMA) {
      setErrorOtro(`Admite hasta ${MAX_OTRO_SINTOMA} caracteres.`);
      return;
    }
    const predefinido = predefinidoConEseNombre(limpio);
    if (predefinido) {
      setErrorOtro(`«${predefinido}» ya está entre los síntomas de la lista. Elegilo ahí.`);
      return;
    }
    if (personalizados.some((p) => normalizarTexto(p.otroTexto) === normalizarTexto(limpio))) {
      setErrorOtro(`«${limpio}» ya está agregado.`);
      return;
    }
    if (personalizados.length >= MAX_PERSONALIZADOS) {
      setErrorOtro(`Podés agregar hasta ${MAX_PERSONALIZADOS} síntomas personalizados.`);
      return;
    }
    onCambiar([...items, { clave: 'otro', otroTexto: limpio, intensidad: null }]);
    setTexto('');
    setErrorOtro('');
    setAviso(`Se agregó «${limpio}». Elegí su intensidad más abajo.`);
    entradaRef.current?.focus();
  };

  return (
    <div>
      <p className="mb-2 text-[15px] text-[#4A5A4E]">Podés elegir más de uno.</p>
      <div role="group" aria-label="Síntomas" className="flex flex-wrap gap-2">
        {PREDEFINIDOS.map((s) => (
          <Opcion key={s.clave} modo="toggle" seleccionada={seleccionado(s.clave)} onElegir={() => alternar(s.clave)} className="min-h-[44px]">
            {s.etiqueta}
          </Opcion>
        ))}
        <button
          type="button"
          aria-expanded={otroAbierto}
          aria-controls={idPanel}
          data-testid="tarjeta-otro-sintoma"
          onClick={() => {
            setOtroAbierto(!otroAbierto);
            setErrorOtro('');
          }}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-left text-[15px] font-bold transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036] ${
            otroAbierto || personalizados.length > 0
              ? 'border-solid border-[#782438] bg-[#782438]/10 text-[#782438]'
              : 'border-dashed border-[#782438]/60 bg-white text-[#782438] hover:bg-[#FBE9C0]/40'
          }`}
        >
          <Plus className={`h-4 w-4 shrink-0 transition-transform duration-200 ${otroAbierto ? 'rotate-45' : ''}`} aria-hidden="true" />
          Otro síntoma
          {personalizados.length > 0 && (
            <span className="rounded-full bg-[#782438] px-1.5 text-[13px] leading-5 text-white" aria-label={`${personalizados.length} agregados`}>
              {personalizados.length}
            </span>
          )}
        </button>
      </div>
      {errores.sintomas && <MensajeError>{errores.sintomas}</MensajeError>}

      <div id={idPanel} className="mm-rs2-desplegable" data-abierto={otroAbierto} data-testid="panel-otro-sintoma">
        <div className="mm-rs2-desplegable-interior" inert={!otroAbierto}>
          <div className="mt-3 rounded-xl border border-[#782438]/30 bg-white p-3">
            <label htmlFor={idEntrada} className="mb-1.5 block text-[15px] font-bold">
              ¿Qué otro síntoma experimentaste?
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id={idEntrada}
                ref={entradaRef}
                type="text"
                value={texto}
                maxLength={MAX_OTRO_SINTOMA + 20}
                onChange={(e) => {
                  setTexto(e.target.value);
                  setErrorOtro('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    agregarPersonalizado();
                  }
                }}
                aria-invalid={Boolean(errorOtro)}
                aria-describedby={errorOtro ? `${idEntrada}-error` : undefined}
                className={`${CLASE_CAMPO} sm:flex-1`}
              />
              <button type="button" onClick={agregarPersonalizado} className={`${BOTON_SECUNDARIO} shrink-0`}>
                <Plus className="h-5 w-5" aria-hidden="true" />
                Agregar otro síntoma
              </button>
            </div>
            {errorOtro && <MensajeError id={`${idEntrada}-error`}>{errorOtro}</MensajeError>}
            <p role="status" className="sr-only">
              {aviso}
            </p>
          </div>
        </div>
      </div>
      {errores.otro && !otroAbierto && <MensajeError>{errores.otro}</MensajeError>}

      {items.length > 0 && (
        <ul className="mt-4 space-y-3">
          {items.map((item) => {
            const identidad = claveDeSintoma(item);
            const personalizado = item.clave === 'otro';
            const nombre = personalizado ? item.otroTexto || 'Otro síntoma' : SINTOMAS.find((s) => s.clave === item.clave)?.etiqueta ?? 'Síntoma';
            const errorIntensidad = errores[`intensidad-${identidad}`];
            return (
              <li key={identidad} className="mm-rs2-entrada rounded-xl border border-[#1F4036]/15 bg-white p-3" data-testid={`sintoma-${identidad}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 break-words text-[16px] font-bold text-[#1F4036]">
                    {nombre}
                    {personalizado && <span className="ml-2 rounded-full bg-[#782438]/10 px-2 py-0.5 text-[12px] font-bold text-[#782438]">Personalizado</span>}
                  </p>
                  {personalizado && (
                    <button
                      type="button"
                      onClick={() => quitar(identidad)}
                      aria-label={`Quitar ${nombre}`}
                      data-testid={`quitar-${identidad}`}
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#782438]/40 text-[#782438] hover:bg-[#782438]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
                    >
                      <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <p className="mb-1.5 mt-3 text-[15px] font-bold">¿Qué intensidad tuvo?</p>
                <EscalaIntensidad nombre={nombre} valor={item.intensidad} onElegir={(nivel) => cambiarIntensidad(identidad, nivel)} />
                {errorIntensidad && <MensajeError>{errorIntensidad}</MensajeError>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

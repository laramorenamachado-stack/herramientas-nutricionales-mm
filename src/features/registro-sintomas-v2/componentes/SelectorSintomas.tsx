import { Check } from 'lucide-react';
import { INTENSIDADES, SINTOMAS } from '../catalogos';
import type { BorradorSintomaItem, Errores } from '../logica/validacion';
import { MAX_OTRO_SINTOMA } from '../logica/validacion';
import type { ClaveSintoma, Intensidad } from '../tipos';
import { CLASE_CAMPO, MensajeError, Opcion } from '../ui';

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

export function SelectorSintomas({ items, onCambiar, errores }: Props) {
  const seleccionado = (clave: ClaveSintoma) => items.some((i) => i.clave === clave);

  const alternar = (clave: ClaveSintoma) => {
    if (seleccionado(clave)) onCambiar(items.filter((i) => i.clave !== clave));
    else onCambiar([...items, { clave, otroTexto: '', intensidad: null }]);
  };
  const cambiar = (clave: ClaveSintoma, parcial: Partial<BorradorSintomaItem>) =>
    onCambiar(items.map((i) => (i.clave === clave ? { ...i, ...parcial } : i)));

  return (
    <div>
      <p className="mb-2 text-[15px] text-[#4A5A4E]">Podés elegir más de uno.</p>
      <div role="group" aria-label="Síntomas" className="flex flex-wrap gap-2">
        {SINTOMAS.map((s) => (
          <Opcion key={s.clave} modo="toggle" seleccionada={seleccionado(s.clave)} onElegir={() => alternar(s.clave)} className="min-h-[44px]">
            {s.etiqueta}
          </Opcion>
        ))}
      </div>
      {errores.sintomas && <MensajeError>{errores.sintomas}</MensajeError>}

      {items.length > 0 && (
        <ul className="mt-4 space-y-3">
          {items.map((item) => {
            const nombre = SINTOMAS.find((s) => s.clave === item.clave)?.etiqueta ?? 'Otro';
            const errorIntensidad = errores[`intensidad-${item.clave}`];
            return (
              <li key={item.clave} className="mm-rs2-entrada rounded-xl border border-[#1F4036]/15 bg-white p-3" data-testid={`sintoma-${item.clave}`}>
                <p className="text-[16px] font-bold text-[#1F4036]">{nombre}</p>
                {item.clave === 'otro' && (
                  <div className="mt-2">
                    <label htmlFor="rs2-otro-sintoma" className="mb-1 block text-[15px] font-bold">
                      ¿Cuál?
                    </label>
                    <input
                      id="rs2-otro-sintoma"
                      type="text"
                      value={item.otroTexto}
                      maxLength={MAX_OTRO_SINTOMA + 20}
                      onChange={(e) => cambiar('otro', { otroTexto: e.target.value })}
                      aria-invalid={Boolean(errores.otro)}
                      className={CLASE_CAMPO}
                    />
                    {errores.otro && <MensajeError>{errores.otro}</MensajeError>}
                  </div>
                )}
                <p className="mb-1.5 mt-3 text-[15px] font-bold">¿Qué intensidad tuvo?</p>
                <EscalaIntensidad nombre={nombre} valor={item.intensidad} onElegir={(nivel) => cambiar(item.clave, { intensidad: nivel })} />
                {errorIntensidad && <MensajeError>{errorIntensidad}</MensajeError>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

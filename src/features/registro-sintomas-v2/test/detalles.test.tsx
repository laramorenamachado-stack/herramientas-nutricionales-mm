import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RegistroSintomasV2 from '../RegistroSintomasV2';
import { claveRegistros, guardarEstado } from '../logica/almacenamiento';
import type { Registro } from '../tipos';

/* V2.2: detalles individuales de cada síntoma («Agregar detalles (opcional)»). */

const AHORA = () => new Date(2026, 11, 16, 13, 30);
const HOY = '2026-12-16';

function montar(ambito = 'u1') {
  return render(
    <StrictMode>
      <RegistroSintomasV2 ambito={ambito} ahora={AHORA} />
    </StrictMode>
  );
}
function leer(ambito = 'u1'): Registro[] {
  const bruto = window.localStorage.getItem(claveRegistros(ambito));
  return bruto ? (JSON.parse(bruto) as { data: { registros: Registro[] } }).data.registros : [];
}
const sembrar = (registros: Registro[], ambito = 'u1') => guardarEstado(ambito, { registros, migrado: true });
const sintomasDe = (r: Registro) => (r.tipo === 'deposicion' ? [] : r.sintomas);

const registroConDetalles = (): Registro => ({
  id: 'a',
  tipo: 'sintoma',
  fecha: HOY,
  hora: '10:00',
  observaciones: 'Semana de mucho trabajo',
  creadoEn: 1,
  actualizadoEn: 1,
  sintomas: [
    { clave: 'gases', intensidad: 2, inicioHora: '09:10', duracion: 'menos_30', observaciones: 'Pasó al caminar' },
    { clave: 'otro', otroTexto: 'Hormigueo', intensidad: 4, duracion: 'continua' },
  ],
});

async function irASintomas(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /Registrar síntoma/ }));
}
async function agregarPersonalizado(user: ReturnType<typeof userEvent.setup>, texto: string) {
  await user.click(screen.getByTestId('tarjeta-otro-sintoma'));
  await user.type(screen.getByLabelText('¿Qué otro síntoma experimentaste?'), texto);
  await user.click(screen.getByRole('button', { name: 'Agregar otro síntoma' }));
}
const item = (identidad: string) => screen.getByTestId(`sintoma-${identidad}`);
const intensidad = async (user: ReturnType<typeof userEvent.setup>, identidad: string, nivel: number) =>
  user.click(within(item(identidad)).getByTestId(`intensidad-${nivel}`));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('detalles individuales: formulario', () => {
  it('V1. Cada síntoma tiene un desplegable discreto «Agregar detalles (opcional)», plegado por defecto', async () => {
    const user = userEvent.setup();
    montar();
    await irASintomas(user);
    await user.click(screen.getByRole('button', { name: 'Gases' }));
    await agregarPersonalizado(user, 'Hormigueo');
    for (const id of ['gases', 'otro:hormigueo']) {
      const boton = within(item(id)).getByRole('button', { name: /Agregar detalles \(opcional\)/ });
      expect(boton).toHaveAttribute('aria-expanded', 'false');
      expect(document.getElementById(boton.getAttribute('aria-controls')!)).toHaveAttribute('data-abierto', 'false');
    }
    await user.click(within(item('gases')).getByRole('button', { name: /Agregar detalles/ }));
    expect(within(item('gases')).getByLabelText('Hora de aparición')).toBeInTheDocument();
    expect(within(item('gases')).getByRole('radiogroup', { name: 'Duración de Gases' })).toBeInTheDocument();
    expect(within(item('gases')).getByLabelText('Observaciones de este síntoma')).toBeInTheDocument();
    // El otro síntoma sigue plegado
    expect(within(item('otro:hormigueo')).getByRole('button', { name: /Agregar detalles/ })).toHaveAttribute('aria-expanded', 'false');
  });

  it('V2. No hace falta completar los detalles: se guarda solo con la intensidad', async () => {
    const user = userEvent.setup();
    montar();
    await irASintomas(user);
    await user.click(screen.getByRole('button', { name: 'Acidez' }));
    await intensidad(user, 'acidez', 3);
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    expect(leer()[0]).toMatchObject({ tipo: 'sintoma', sintomas: [{ clave: 'acidez', intensidad: 3 }] });
    expect(sintomasDe(leer()[0])[0]).toEqual({ clave: 'acidez', intensidad: 3 });
  });

  it('V3. La intensidad sigue siendo obligatoria aunque se hayan cargado detalles', async () => {
    const user = userEvent.setup();
    montar();
    await irASintomas(user);
    await user.click(screen.getByRole('button', { name: 'Gases' }));
    await user.click(within(item('gases')).getByRole('button', { name: /Agregar detalles/ }));
    await user.type(within(item('gases')).getByLabelText('Hora de aparición'), '09:10');
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    expect(within(item('gases')).getByText('Elegí la intensidad.')).toBeInTheDocument();
    expect(leer()).toHaveLength(0);
  });

  it('V4. Un síntoma predefinido y uno personalizado guardan detalles distintos e independientes', async () => {
    const user = userEvent.setup();
    montar();
    await irASintomas(user);
    await user.click(screen.getByRole('button', { name: 'Gases' }));
    await agregarPersonalizado(user, 'Hormigueo');
    await intensidad(user, 'gases', 2);
    await intensidad(user, 'otro:hormigueo', 4);
    await user.click(within(item('gases')).getByRole('button', { name: /Agregar detalles/ }));
    await user.type(within(item('gases')).getByLabelText('Hora de aparición'), '09:10');
    await user.click(within(item('gases')).getByRole('radio', { name: 'Menos de 30 minutos' }));
    await user.type(within(item('gases')).getByLabelText('Observaciones de este síntoma'), 'Pasó al caminar');
    await user.click(within(item('otro:hormigueo')).getByRole('button', { name: /Agregar detalles/ }));
    await user.type(within(item('otro:hormigueo')).getByLabelText('Hora de aparición'), '11:45');
    await user.click(within(item('otro:hormigueo')).getByRole('radio', { name: 'Más de 3 horas' }));
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    expect(sintomasDe(leer()[0])).toEqual([
      { clave: 'gases', intensidad: 2, inicioHora: '09:10', duracion: 'menos_30', observaciones: 'Pasó al caminar' },
      { clave: 'otro', otroTexto: 'Hormigueo', intensidad: 4, inicioHora: '11:45', duracion: 'mas_3h' },
    ]);
  });

  it('V5. «Todavía continúa» y «No sé cuánto duró» son opciones de la duración, excluyentes entre sí y con los tramos', async () => {
    const user = userEvent.setup();
    montar();
    await irASintomas(user);
    await user.click(screen.getByRole('button', { name: 'Dolor abdominal' }));
    await intensidad(user, 'dolor', 1);
    await user.click(within(item('dolor')).getByRole('button', { name: /Agregar detalles/ }));
    const grupo = within(item('dolor')).getByRole('radiogroup', { name: 'Duración de Dolor abdominal' });
    await user.click(within(grupo).getByRole('radio', { name: 'Entre 1 y 3 horas' }));
    await user.click(within(grupo).getByRole('radio', { name: 'Todavía continúa' }));
    expect(within(grupo).getAllByRole('radio').filter((r) => r.getAttribute('aria-checked') === 'true')).toHaveLength(1);
    expect(within(grupo).getByRole('radio', { name: 'Todavía continúa' })).toHaveAttribute('aria-checked', 'true');
    await user.click(within(grupo).getByRole('radio', { name: 'No sé cuánto duró' }));
    expect(within(grupo).getByRole('radio', { name: 'Todavía continúa' })).toHaveAttribute('aria-checked', 'false');
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    expect(sintomasDe(leer()[0])[0]).toEqual({ clave: 'dolor', intensidad: 1, duracion: 'desconocida' });
  });

  it('V6. Elegir de nuevo la opción de duración la desmarca y no queda guardada', async () => {
    const user = userEvent.setup();
    montar();
    await irASintomas(user);
    await user.click(screen.getByRole('button', { name: 'Dolor abdominal' }));
    await intensidad(user, 'dolor', 2);
    await user.click(within(item('dolor')).getByRole('button', { name: /Agregar detalles/ }));
    await user.click(within(item('dolor')).getByRole('radio', { name: 'Todavía continúa' }));
    await user.click(within(item('dolor')).getByRole('radio', { name: 'Todavía continúa' }));
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    expect(sintomasDe(leer()[0])[0]).toEqual({ clave: 'dolor', intensidad: 2 });
  });

  it('V7. Las observaciones generales del registro se conservan y se distinguen de las individuales', async () => {
    const user = userEvent.setup();
    montar();
    await irASintomas(user);
    await user.click(screen.getByRole('button', { name: 'Gases' }));
    await intensidad(user, 'gases', 2);
    await user.click(within(item('gases')).getByRole('button', { name: /Agregar detalles/ }));
    await user.type(within(item('gases')).getByLabelText('Observaciones de este síntoma'), 'Individual');
    await user.type(screen.getByLabelText('Observaciones generales (opcional)'), 'General');
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    expect(leer()[0].observaciones).toBe('General');
    expect(sintomasDe(leer()[0])[0].observaciones).toBe('Individual');
  });

  it('V8. Si un detalle tiene un error, el desplegable se abre solo y muestra el mensaje', async () => {
    const user = userEvent.setup();
    montar();
    await irASintomas(user);
    await user.click(screen.getByRole('button', { name: 'Gases' }));
    await intensidad(user, 'gases', 2);
    await user.click(within(item('gases')).getByRole('button', { name: /Agregar detalles/ }));
    await user.click(within(item('gases')).getByLabelText('Observaciones de este síntoma'));
    await user.paste('x'.repeat(201));
    await user.click(within(item('gases')).getByRole('button', { name: /Agregar detalles/ }));
    expect(within(item('gases')).getByRole('button', { name: /Agregar detalles/ })).toHaveAttribute('aria-expanded', 'false');
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    expect(within(item('gases')).getByRole('button', { name: /Agregar detalles/ })).toHaveAttribute('aria-expanded', 'true');
    expect(within(item('gases')).getByText('Admite hasta 200 caracteres.')).toBeInTheDocument();
    expect(leer()).toHaveLength(0);
  });

  it('V9. En una comida con síntomas, los detalles individuales conviven con «Relación con la comida»', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar comida/ }));
    await user.click(screen.getByRole('radio', { name: 'Almuerzo' }));
    await user.type(screen.getByLabelText('¿Qué comiste?'), 'Pasta');
    await user.click(screen.getByRole('radio', { name: 'Con síntomas' }));
    await user.click(screen.getByRole('button', { name: 'Distensión abdominal' }));
    await intensidad(user, 'distension', 3);
    await user.click(within(item('distension')).getByRole('button', { name: /Agregar detalles/ }));
    await user.type(within(item('distension')).getByLabelText('Hora de aparición'), '13:40');
    await user.click(screen.getByTestId('abrir-detalle-sintomas'));
    await user.selectOptions(screen.getByLabelText(/¿Cuándo comenzaron/), 'entre_30_60');
    await user.click(screen.getByRole('button', { name: 'Guardar comida' }));
    const r = leer()[0];
    expect(r.tipo === 'comida' && r.detalle).toEqual({ inicioRelativo: 'entre_30_60' });
    expect(sintomasDe(r)[0]).toEqual({ clave: 'distension', intensidad: 3, inicioHora: '13:40' });
  });

  it('V10. Quitar un síntoma personalizado descarta sus detalles', async () => {
    const user = userEvent.setup();
    montar();
    await irASintomas(user);
    await agregarPersonalizado(user, 'Hormigueo');
    await user.click(within(item('otro:hormigueo')).getByRole('button', { name: /Agregar detalles/ }));
    await user.type(within(item('otro:hormigueo')).getByLabelText('Hora de aparición'), '11:45');
    await user.click(screen.getByRole('button', { name: 'Quitar Hormigueo' }));
    await user.type(screen.getByLabelText('¿Qué otro síntoma experimentaste?'), 'Hormigueo');
    await user.click(screen.getByRole('button', { name: 'Agregar otro síntoma' }));
    await user.click(within(item('otro:hormigueo')).getByRole('button', { name: /Agregar detalles/ }));
    expect(within(item('otro:hormigueo')).getByLabelText('Hora de aparición')).toHaveValue('');
  });
});

describe('detalles individuales: Historial, edición e impresión', () => {
  it('V11. El detalle del registro muestra los detalles de cada síntoma y las observaciones generales por separado', async () => {
    sembrar([registroConDetalles()]);
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    await user.click(screen.getByRole('button', { name: /Ver detalle: Síntomas/ }));
    const lineas = within(screen.getByTestId('detalle-lineas'))
      .getAllByRole('listitem')
      .map((l) => l.textContent);
    expect(lineas).toContain('Detalle de Gases · Hora de aparición: 09:10 · Duración: menos de 30 minutos · Observaciones: Pasó al caminar');
    expect(lineas).toContain('Detalle de Hormigueo · Todavía continúa');
    expect(lineas).toContain('Observaciones generales: Semana de mucho trabajo');
  });

  it('V12. Editar recupera los detalles de cada síntoma, indica cuáles los tienen y guarda los cambios', async () => {
    sembrar([registroConDetalles()]);
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    await user.click(screen.getByRole('button', { name: /Ver detalle: Síntomas/ }));
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    const dialogo = screen.getByRole('dialog');
    expect(within(within(dialogo).getByTestId('sintoma-gases')).getByTestId('con-detalles-gases')).toBeInTheDocument();
    await user.click(within(within(dialogo).getByTestId('sintoma-gases')).getByRole('button', { name: /Agregar detalles/ }));
    expect(within(within(dialogo).getByTestId('sintoma-gases')).getByLabelText('Hora de aparición')).toHaveValue('09:10');
    expect(within(within(dialogo).getByTestId('sintoma-gases')).getByRole('radio', { name: 'Menos de 30 minutos' })).toHaveAttribute('aria-checked', 'true');
    await user.click(within(within(dialogo).getByTestId('sintoma-gases')).getByRole('radio', { name: 'Entre 1 y 3 horas' }));
    await user.click(within(dialogo).getByRole('button', { name: 'Guardar cambios' }));
    const r = leer()[0];
    expect(r.observaciones).toBe('Semana de mucho trabajo');
    expect(sintomasDe(r)).toEqual([
      { clave: 'gases', intensidad: 2, inicioHora: '09:10', duracion: 'entre_1_3h', observaciones: 'Pasó al caminar' },
      { clave: 'otro', otroTexto: 'Hormigueo', intensidad: 4, duracion: 'continua' },
    ]);
  });

  it('V13. Un registro anterior sin detalles individuales se edita sin que se le inventen datos', async () => {
    sembrar([
      {
        id: 'v',
        tipo: 'sintoma',
        fecha: HOY,
        hora: '10:00',
        observaciones: '',
        creadoEn: 1,
        actualizadoEn: 1,
        sintomas: [{ clave: 'gases', intensidad: 2 }],
      } as Registro,
    ]);
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    await user.click(screen.getByRole('button', { name: /Ver detalle: Síntomas/ }));
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    const dialogo = screen.getByRole('dialog');
    expect(within(dialogo).queryByTestId('con-detalles-gases')).not.toBeInTheDocument();
    expect(within(dialogo).queryByTestId('abrir-detalle-sintomas')).not.toBeInTheDocument();
    await user.click(within(dialogo).getByRole('button', { name: 'Guardar cambios' }));
    expect(sintomasDe(leer()[0])).toEqual([{ clave: 'gases', intensidad: 2 }]);
  });

  it('V14. El horario y la duración generales de un registro anterior se conservan como generales y no pasan a los síntomas', async () => {
    sembrar([
      {
        id: 'v',
        tipo: 'sintoma',
        fecha: HOY,
        hora: '10:00',
        observaciones: '',
        creadoEn: 1,
        actualizadoEn: 1,
        sintomas: [{ clave: 'gases', intensidad: 2 }, { clave: 'dolor', intensidad: 3 }],
        detalle: { inicioHora: '09:15', duracion: 'entre_1_3h', continua: false },
      } as Registro,
    ]);
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    await user.click(screen.getByRole('button', { name: /Ver detalle: Síntomas/ }));
    const lineas = within(screen.getByTestId('detalle-lineas'))
      .getAllByRole('listitem')
      .map((l) => l.textContent ?? '');
    expect(lineas.some((l) => l.startsWith('Detalle de '))).toBe(false);
    expect(lineas).toContain('Hora de inicio (general del registro): 09:15');
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    const dialogo = screen.getByRole('dialog');
    await user.click(within(dialogo).getByTestId('abrir-detalle-sintomas'));
    expect(within(dialogo).getByLabelText('Hora de inicio (general del registro)')).toHaveValue('09:15');
    await user.click(within(dialogo).getByRole('button', { name: 'Guardar cambios' }));
    const r = leer()[0];
    expect(sintomasDe(r)).toEqual([{ clave: 'gases', intensidad: 2 }, { clave: 'dolor', intensidad: 3 }]);
    expect(r.tipo === 'sintoma' && r.detalle).toEqual({ inicioHora: '09:15', duracion: 'entre_1_3h', continua: false });
  });

  it('V15. El resumen imprimible incluye los detalles individuales y no usa lenguaje causal', async () => {
    sembrar([registroConDetalles()]);
    let capa = '';
    vi.spyOn(window, 'print').mockImplementation(() => {
      capa = document.querySelector('.mm-rs2-capa-impresion')?.textContent ?? '';
      window.dispatchEvent(new Event('afterprint'));
    });
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: 'Compartir mis registros' }));
    await user.click(screen.getByRole('button', { name: 'Imprimir o guardar como PDF' }));
    await vi.waitFor(() => expect(capa).not.toBe(''));
    expect(capa).toContain('Detalle de Gases · Hora de aparición: 09:10 · Duración: menos de 30 minutos · Observaciones: Pasó al caminar');
    expect(capa).toContain('Detalle de Hormigueo · Todavía continúa');
    expect(capa).toContain('Observaciones generales: Semana de mucho trabajo');
    expect(capa.toLowerCase()).not.toMatch(/causa|provoc|debido a|por culpa/);
  });
});

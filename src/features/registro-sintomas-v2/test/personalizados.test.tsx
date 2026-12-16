import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RegistroSintomasV2 from '../RegistroSintomasV2';
import { claveRegistros, guardarEstado } from '../logica/almacenamiento';
import type { Registro } from '../tipos';

/* V2.1: síntomas personalizados («Otro síntoma»). */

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
const sint = (id: string, fecha: string, sintomas: Array<[string, number, string?]>): Registro =>
  ({
    id,
    tipo: 'sintoma',
    fecha,
    hora: '10:00',
    sintomas: sintomas.map(([clave, intensidad, otroTexto]) => ({ clave, intensidad, ...(otroTexto ? { otroTexto } : {}) })),
    observaciones: '',
    creadoEn: 1,
    actualizadoEn: 1,
  }) as Registro;

async function agregar(user: ReturnType<typeof userEvent.setup>, texto: string) {
  await user.clear(screen.getByLabelText('¿Qué otro síntoma experimentaste?'));
  await user.type(screen.getByLabelText('¿Qué otro síntoma experimentaste?'), texto);
  await user.click(screen.getByRole('button', { name: 'Agregar otro síntoma' }));
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('registro de síntomas personalizados', () => {
  it('P1. Dentro de «Con síntomas» aparece la tarjeta «Otro síntoma» con icono de suma, y el campo se despliega al elegirla', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar comida/ }));
    expect(screen.queryByTestId('tarjeta-otro-sintoma')).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Con síntomas' }));
    const tarjeta = screen.getByTestId('tarjeta-otro-sintoma');
    expect(tarjeta).toHaveTextContent('Otro síntoma');
    expect(tarjeta.querySelector('svg.lucide-plus')).not.toBeNull();
    expect(tarjeta).toHaveAttribute('aria-expanded', 'false');
    // Plegado: el contenido no es accesible ni enfocable
    expect(screen.getByTestId('panel-otro-sintoma').firstElementChild).toHaveAttribute('inert');
    await user.click(tarjeta);
    expect(tarjeta).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('panel-otro-sintoma')).toHaveAttribute('data-abierto', 'true');
    expect(screen.getByTestId('panel-otro-sintoma').firstElementChild).not.toHaveAttribute('inert');
    expect(screen.getByText('¿Qué otro síntoma experimentaste?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Agregar otro síntoma' })).toBeInTheDocument();
  });

  it('P2. Una comida con un síntoma personalizado: la intensidad es obligatoria y no viene preseleccionada', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar comida/ }));
    await user.click(screen.getByRole('radio', { name: 'Cena' }));
    await user.type(screen.getByLabelText('¿Qué comiste?'), 'Guiso');
    await user.click(screen.getByRole('radio', { name: 'Con síntomas' }));
    await user.click(screen.getByTestId('tarjeta-otro-sintoma'));
    await agregar(user, 'Hormigueo en las manos');
    const item = screen.getByTestId('sintoma-otro:hormigueo en las manos');
    expect(within(item).getByText('Personalizado')).toBeInTheDocument();
    expect(within(item).getAllByRole('radio').every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Guardar comida' }));
    expect(leer()).toHaveLength(0);
    expect(within(item).getByRole('alert')).toHaveTextContent('Elegí la intensidad');
    await user.click(within(item).getByTestId('intensidad-5'));
    await user.click(screen.getByRole('button', { name: 'Guardar comida' }));
    expect(leer()[0]).toMatchObject({ tipo: 'comida', evaluacion: 'con_sintomas', sintomas: [{ clave: 'otro', otroTexto: 'Hormigueo en las manos', intensidad: 5 }] });
  });

  it('P3. Varios personalizados combinados con predefinidos, cada uno con su intensidad independiente', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar síntoma/ }));
    await user.click(screen.getByRole('button', { name: 'Gases' }));
    await user.click(screen.getByTestId('tarjeta-otro-sintoma'));
    await agregar(user, 'Hormigueo');
    await agregar(user, 'Sabor metálico');
    await agregar(user, 'Calambre');
    await user.click(within(screen.getByTestId('sintoma-gases')).getByTestId('intensidad-1'));
    await user.click(within(screen.getByTestId('sintoma-otro:hormigueo')).getByTestId('intensidad-2'));
    await user.click(within(screen.getByTestId('sintoma-otro:sabor metalico')).getByTestId('intensidad-4'));
    await user.click(within(screen.getByTestId('sintoma-otro:calambre')).getByTestId('intensidad-5'));
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    const r = leer()[0];
    expect(r.tipo === 'sintoma' && r.sintomas.map((s) => [s.clave, s.otroTexto ?? null, s.intensidad])).toEqual([
      ['gases', null, 1],
      ['otro', 'Hormigueo', 2],
      ['otro', 'Sabor metálico', 4],
      ['otro', 'Calambre', 5],
    ]);
  });

  it('P4. Cada personalizado se puede quitar individualmente antes de guardar, y los demás se conservan', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar síntoma/ }));
    await user.click(screen.getByTestId('tarjeta-otro-sintoma'));
    await agregar(user, 'Hormigueo');
    await agregar(user, 'Calambre');
    await user.click(screen.getByRole('button', { name: 'Quitar Hormigueo' }));
    expect(screen.queryByTestId('sintoma-otro:hormigueo')).not.toBeInTheDocument();
    await user.click(within(screen.getByTestId('sintoma-otro:calambre')).getByTestId('intensidad-3'));
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    expect(leer()[0]).toMatchObject({ sintomas: [{ clave: 'otro', otroTexto: 'Calambre', intensidad: 3 }] });
  });

  it('P5. No se agregan vacíos ni duplicados accidentales (sin importar mayúsculas, espacios ni tildes) ni nombres que ya están en la lista', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar síntoma/ }));
    await user.click(screen.getByTestId('tarjeta-otro-sintoma'));
    await agregar(user, '   ');
    expect(screen.getByText(/Escribí el nombre del síntoma/)).toBeInTheDocument();
    await agregar(user, 'Hormigueo');
    await agregar(user, '  hormigüeo  ');
    expect(screen.getByText(/ya está agregado/)).toBeInTheDocument();
    await agregar(user, 'GASES');
    expect(screen.getByText(/«Gases» ya está entre los síntomas de la lista/)).toBeInTheDocument();
    expect(screen.getAllByTestId(/^sintoma-/)).toHaveLength(1);
    await agregar(user, 'x'.repeat(61));
    expect(screen.getByText(/Admite hasta 60 caracteres/)).toBeInTheDocument();
  });

  it('P6. Enter agrega el síntoma sin enviar el formulario', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar síntoma/ }));
    await user.click(screen.getByTestId('tarjeta-otro-sintoma'));
    await user.type(screen.getByLabelText('¿Qué otro síntoma experimentaste?'), 'Hormigueo{Enter}');
    expect(screen.getByTestId('sintoma-otro:hormigueo')).toBeInTheDocument();
    expect(leer()).toHaveLength(0);
    expect(screen.queryByText(/Faltan datos para guardar/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('¿Qué otro síntoma experimentaste?')).toHaveValue('');
  });

  it('P7. Los personalizados tienen las mismas posibilidades: hora de aparición, duración y observaciones, ahora individuales (adaptada en V2.2)', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar síntoma/ }));
    await user.click(screen.getByTestId('tarjeta-otro-sintoma'));
    await agregar(user, 'Hormigueo');
    await user.click(screen.getByTestId('intensidad-2'));
    await user.click(screen.getByTestId('detalles-otro:hormigueo'));
    await user.type(screen.getByLabelText('Hora de aparición'), '09:15');
    await user.click(screen.getByRole('radio', { name: /Menos de 30 minutos|Menos de 30/ }));
    await user.type(screen.getByLabelText('Observaciones de este síntoma'), 'Apareció al despertar');
    await user.type(screen.getByLabelText('Observaciones generales (opcional)'), 'Semana de mucho trabajo');
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    const r = leer()[0];
    expect(r).toMatchObject({ observaciones: 'Semana de mucho trabajo' });
    expect(r.tipo === 'sintoma' && r.sintomas[0]).toMatchObject({ otroTexto: 'Hormigueo', inicioHora: '09:15', duracion: 'menos_30', observaciones: 'Apareció al despertar' });
    expect(r.tipo === 'sintoma' && r.detalle).toBeUndefined();
  });

  it('P8. En una comida con síntomas, el personalizado convive con los predefinidos y el inicio relativo a la comida', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar comida/ }));
    await user.click(screen.getByRole('radio', { name: 'Almuerzo' }));
    await user.type(screen.getByLabelText('¿Qué comiste?'), 'Pasta');
    await user.click(screen.getByRole('radio', { name: 'Con síntomas' }));
    await user.click(screen.getByRole('button', { name: 'Acidez' }));
    await user.click(screen.getByTestId('tarjeta-otro-sintoma'));
    await agregar(user, 'Picazón');
    await user.click(within(screen.getByTestId('sintoma-acidez')).getByTestId('intensidad-2'));
    await user.click(within(screen.getByTestId('sintoma-otro:picazon')).getByTestId('intensidad-3'));
    await user.click(screen.getByTestId('abrir-detalle-sintomas'));
    await user.selectOptions(screen.getByLabelText(/¿Cuándo comenzaron/), 'menos_30');
    await user.click(screen.getByRole('button', { name: 'Guardar comida' }));
    const r = leer()[0];
    expect(r.tipo === 'comida' && r.sintomas.map((s) => [s.clave, s.intensidad])).toEqual([
      ['acidez', 2],
      ['otro', 3],
    ]);
    expect(r.tipo === 'comida' && r.detalle?.inicioRelativo).toBe('menos_30');
  });
});

describe('integración de los personalizados', () => {
  const datos = () => [
    sint('a', HOY, [['otro', 4, 'Hormigueo']]),
    sint('b', '2026-12-15', [['otro', 2, 'hormigueo'], ['gases', 1]]),
    sint('c', '2026-12-14', [['otro', 5, 'Sabor metálico']]),
  ];

  it('P9. Persisten tras recargar, y el Historial los muestra con su intensidad', async () => {
    const user = userEvent.setup();
    const vista = montar();
    await user.click(screen.getByRole('button', { name: /Registrar síntoma/ }));
    await user.click(screen.getByTestId('tarjeta-otro-sintoma'));
    await agregar(user, 'Hormigueo');
    await user.click(screen.getByTestId('intensidad-4'));
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    vista.unmount();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    const tarjeta = screen.getByTestId('tarjeta-registro');
    expect(tarjeta).toHaveTextContent('Hormigueo');
    expect(tarjeta).toHaveTextContent(/intensidad Fuerte, nivel 4 de 5/);
  });

  it('P10. Filtros del Historial y de Mi evolución incluyen los personalizados (sin repetir variantes de escritura)', async () => {
    sembrar(datos());
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    const opciones = within(screen.getByLabelText('Síntoma')).getAllByRole('option').map((o) => o.textContent);
    expect(opciones.filter((o) => /hormigueo/i.test(o ?? ''))).toHaveLength(1);
    expect(opciones).toContain('Sabor metálico');
    await user.selectOptions(screen.getByLabelText('Síntoma'), 'otro:hormigueo');
    expect(screen.getAllByTestId('tarjeta-registro')).toHaveLength(2);
    await user.selectOptions(screen.getByLabelText('Síntoma'), 'otro:sabor metalico');
    expect(screen.getAllByTestId('tarjeta-registro')).toHaveLength(1);

    await user.click(screen.getByRole('tab', { name: 'Mi evolución' }));
    await user.selectOptions(screen.getByLabelText('Síntoma'), 'otro:hormigueo');
    expect(screen.getByTestId(`dia-${HOY}`)).toHaveAttribute('data-estado', 'con_sintomas');
    expect(screen.getByTestId('dia-2026-12-15')).toHaveAttribute('data-estado', 'con_sintomas');
    // El día con otro personalizado queda como «otros síntomas», no como intensidad 0
    expect(screen.getByTestId('dia-2026-12-14')).toHaveAttribute('data-estado', 'otros_sintomas');
  });

  it('P11. La frecuencia agrupa las variantes de un mismo personalizado y cuenta episodios o días', async () => {
    sembrar(datos());
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: 'Mi evolución' }));
    await user.click(screen.getByRole('radio', { name: '30 días'.replace('30 días', 'Últimos 30 días') }));
    const items = within(screen.getByTestId('lista-frecuencia')).getAllByRole('listitem');
    const hormigueo = items.find((i) => /hormigueo/i.test(i.textContent ?? ''))!;
    expect(hormigueo).toHaveTextContent('2');
    expect(items).toHaveLength(3);
    await user.click(screen.getByRole('radio', { name: 'Días con el síntoma' }));
    expect(within(screen.getByTestId('lista-frecuencia')).getAllByRole('listitem').find((i) => /hormigueo/i.test(i.textContent ?? ''))).toHaveTextContent('2');
  });

  it('P12. Editar: cambiar la intensidad, quitar un personalizado y agregar otro; los demás datos del registro se conservan', async () => {
    sembrar([{ ...sint('a', HOY, [['otro', 4, 'Hormigueo'], ['gases', 2]]), observaciones: 'Nota previa' } as Registro]);
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    await user.click(screen.getByRole('button', { name: /Ver detalle: Síntomas/ }));
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    const dialogo = screen.getByRole('dialog');
    await user.click(within(within(dialogo).getByTestId('sintoma-otro:hormigueo')).getByTestId('intensidad-1'));
    await user.click(within(dialogo).getByTestId('tarjeta-otro-sintoma'));
    await user.type(within(dialogo).getByLabelText('¿Qué otro síntoma experimentaste?'), 'Calambre');
    await user.click(within(dialogo).getByRole('button', { name: 'Agregar otro síntoma' }));
    await user.click(within(within(dialogo).getByTestId('sintoma-otro:calambre')).getByTestId('intensidad-3'));
    await user.click(within(dialogo).getByRole('button', { name: 'Guardar cambios' }));
    const r = leer()[0];
    expect(r.id).toBe('a');
    expect(r.observaciones).toBe('Nota previa');
    expect(r.tipo === 'sintoma' && r.sintomas.map((s) => [s.clave, s.otroTexto ?? null, s.intensidad])).toEqual([
      ['otro', 'Hormigueo', 1],
      ['gases', null, 2],
      ['otro', 'Calambre', 3],
    ]);
    // Quitar el personalizado al editar
    await user.click(screen.getByRole('button', { name: /Ver detalle: Síntomas/ }));
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    await user.click(screen.getByRole('button', { name: 'Quitar Hormigueo' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Guardar cambios' }));
    expect(leer()[0].tipo === 'sintoma' && (leer()[0] as { sintomas: unknown[] }).sintomas).toHaveLength(2);
  });

  it('P13. Eliminar un registro con personalizado lo quita y el personalizado desaparece de los filtros', async () => {
    sembrar([sint('a', HOY, [['otro', 4, 'Hormigueo']]), sint('b', HOY, [['gases', 2]])]);
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    await user.selectOptions(screen.getByLabelText('Síntoma'), 'otro:hormigueo');
    await user.click(screen.getByRole('button', { name: /Ver detalle:.*Hormigueo/ }));
    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    await user.click(screen.getByRole('button', { name: 'Eliminar este registro' }));
    expect(leer().map((r) => r.id)).toEqual(['b']);
    expect(within(screen.getByLabelText('Síntoma')).queryByRole('option', { name: 'Hormigueo' })).not.toBeInTheDocument();
    // El filtro vuelve a «Todos» y no deja la lista vacía
    expect(screen.getAllByTestId('tarjeta-registro')).toHaveLength(1);
  });

  it('P14. El resumen imprimible incluye el síntoma personalizado con su intensidad, sin interpretación causal', async () => {
    sembrar([
      {
        id: 'c',
        tipo: 'comida',
        fecha: HOY,
        hora: '13:00',
        momento: 'almuerzo',
        alimentos: 'Pasta',
        evaluacion: 'con_sintomas',
        sintomas: [{ clave: 'otro', otroTexto: 'Picazón', intensidad: 3 }],
        observaciones: '',
        creadoEn: 1,
        actualizadoEn: 1,
      } as Registro,
      sint('a', HOY, [['otro', 4, 'Hormigueo']]),
    ]);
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
    expect(capa).toContain('Picazón (Moderada, 3 de 5)');
    expect(capa).toContain('Hormigueo (Fuerte, 4 de 5)');
    expect(capa).toMatch(/Hormigueo: 1/);
    expect(capa).toMatch(/Episodios sintomáticos \(registros con al menos un síntoma\): 2/);
    expect(capa.toLowerCase()).not.toMatch(/causa|provoc|debido a|por culpa/);
  });

  it('P15. Compatibilidad: un registro guardado con el formato anterior de «Otro» se lee, se filtra y se edita', async () => {
    // Formato de V2: una sola entrada 'otro' con otroTexto, sin ningún campo nuevo
    window.localStorage.setItem(
      claveRegistros('u1'),
      JSON.stringify({
        version: 1,
        data: { migrado: true, registros: [sint('viejo', HOY, [['otro', 3, 'Mareo']])] },
      })
    );
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    expect(screen.getByTestId('tarjeta-registro')).toHaveTextContent('Mareo');
    await user.selectOptions(screen.getByLabelText('Síntoma'), 'otro:mareo');
    expect(screen.getAllByTestId('tarjeta-registro')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: /Ver detalle/ }));
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    expect(within(screen.getByRole('dialog')).getByTestId('sintoma-otro:mareo')).toBeInTheDocument();
  });

  it('P16. Sin red ni consola: registrar personalizados no envía datos ni los escribe en el log', async () => {
    const fetchEspia = vi.fn();
    vi.stubGlobal('fetch', fetchEspia);
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar síntoma/ }));
    await user.click(screen.getByTestId('tarjeta-otro-sintoma'));
    await agregar(user, 'Hormigueo');
    await user.click(screen.getByTestId('intensidad-2'));
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    expect(fetchEspia).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('P17. Sin regresiones en Bristol: la escala sigue funcionando junto a los síntomas personalizados', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar síntoma/ }));
    await user.click(screen.getByTestId('tarjeta-otro-sintoma'));
    await agregar(user, 'Hormigueo');
    await user.click(screen.getByTestId('intensidad-2'));
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    await user.click(screen.getByRole('button', { name: /Registrar deposición/ }));
    const tarjetas = screen.getAllByRole('radio').filter((r) => r.getAttribute('data-testid')?.startsWith('bristol-'));
    expect(tarjetas).toHaveLength(7);
    expect(tarjetas.every((t) => t.getAttribute('aria-checked') === 'false')).toBe(true);
    await user.click(screen.getByTestId('bristol-5'));
    await user.click(screen.getByRole('button', { name: 'Guardar deposición' }));
    expect(leer().map((r) => r.tipo)).toEqual(['sintoma', 'deposicion']);
    expect(leer()[1]).toMatchObject({ bristol: 5 });
  });
});

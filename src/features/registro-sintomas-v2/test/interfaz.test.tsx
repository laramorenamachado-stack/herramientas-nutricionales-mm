import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fs from 'node:fs';
import path from 'node:path';
import RegistroSintomasV2 from '../RegistroSintomasV2';
import { TEXTO_ACLARACION, TEXTO_PRIVACIDAD, TEXTO_PRIVACIDAD_SECUNDARIO } from '../catalogos';
import { claveAnterior, claveRegistros, guardarEstado } from '../logica/almacenamiento';
import type { Registro } from '../tipos';

const AHORA = () => new Date(2026, 11, 16, 13, 30); // miércoles 16/12/2026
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

const dep = (id: string, fecha: string, bristol: number): Registro =>
  ({ id, tipo: 'deposicion', fecha, hora: '08:00', bristol, observaciones: '', creadoEn: 1, actualizadoEn: 1 }) as Registro;
const com = (id: string, fecha: string, evaluacion: string, sintomas: Array<[string, number]> = []): Registro =>
  ({
    id,
    tipo: 'comida',
    fecha,
    hora: '12:00',
    momento: 'almuerzo',
    alimentos: `Plato ${id}`,
    evaluacion,
    sintomas: sintomas.map(([clave, intensidad]) => ({ clave, intensidad })),
    observaciones: '',
    creadoEn: 1,
    actualizadoEn: 1,
  }) as Registro;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('navegación y avisos', () => {
  it('U1. Hay tres pestañas con estado activo claro: Registrar, Mi evolución e Historial', async () => {
    const user = userEvent.setup();
    montar();
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['Registrar', 'Mi evolución', 'Historial']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: 'Mi evolución' }));
    expect(screen.getByRole('tab', { name: 'Mi evolución' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Registrar' })).toHaveAttribute('aria-selected', 'false');
    // Se navega también con el teclado
    screen.getByRole('tab', { name: 'Mi evolución' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Historial' })).toHaveAttribute('aria-selected', 'true');
  });

  it('U2. Dentro de Registrar hay tres acciones y el texto de privacidad y la aclaración clínica son los acordados', () => {
    montar();
    expect(screen.getByRole('button', { name: /Registrar comida/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Registrar síntoma/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Registrar deposición/ })).toBeInTheDocument();
    expect(screen.getByText(TEXTO_PRIVACIDAD)).toBeInTheDocument();
    expect(screen.getByText(TEXTO_PRIVACIDAD_SECUNDARIO)).toBeInTheDocument();
    expect(TEXTO_PRIVACIDAD).toBe('Tus registros se guardan en este navegador. Podés editarlos o eliminarlos cuando quieras.');
    expect(screen.getByText(TEXTO_ACLARACION)).toBeInTheDocument();
    expect(screen.queryByText(/Nadie más lo ve/)).not.toBeInTheDocument();
  });

  it('U3. Las señales de alarma están disponibles en un panel desplegable accesible', async () => {
    const user = userEvent.setup();
    montar();
    const boton = screen.getByRole('button', { name: /Cuándo consultar sin esperar/ });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    await user.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/Sangre en las heces/)).toBeInTheDocument();
    expect(screen.getByText(/Dolor abdominal intenso/)).toBeInTheDocument();
    expect(screen.getByText(/deshidratación/)).toBeInTheDocument();
  });
});

describe('registrar', () => {
  it('U4. Comida sin síntomas: fecha y hora de hoy por defecto, sin gramos ni calorías, y se guarda', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar comida/ }));
    expect(screen.getByLabelText('Fecha')).toHaveValue(HOY);
    expect(screen.getByLabelText('Hora')).toHaveValue('13:30');
    expect(screen.queryByLabelText(/gramos|calor/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Almuerzo' }));
    await user.type(screen.getByLabelText('¿Qué comiste?'), 'Pollo con arroz');
    await user.click(screen.getByRole('radio', { name: 'Sin síntomas' }));
    await user.click(screen.getByRole('button', { name: 'Guardar comida' }));
    expect(await screen.findByTestId('registro-guardado')).toBeInTheDocument();
    expect(leer()).toHaveLength(1);
    expect(leer()[0]).toMatchObject({ tipo: 'comida', momento: 'almuerzo', evaluacion: 'sin_sintomas', fecha: HOY, hora: '13:30' });
  });

  it('U5. Sin datos obligatorios no se guarda y se explica qué falta', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar comida/ }));
    await user.click(screen.getByRole('button', { name: 'Guardar comida' }));
    expect(screen.getByText(/Faltan datos para guardar/)).toBeInTheDocument();
    expect(leer()).toHaveLength(0);
  });

  it('U6. «Todavía no lo sé» guarda la comida como pendiente y se completa después desde el Historial', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar comida/ }));
    await user.click(screen.getByRole('radio', { name: 'Cena' }));
    await user.type(screen.getByLabelText('¿Qué comiste?'), 'Sopa de verduras');
    expect(screen.getByRole('radio', { name: 'Todavía no lo sé' })).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('button', { name: 'Guardar comida' }));
    expect(leer()[0]).toMatchObject({ evaluacion: 'pendiente', sintomas: [] });

    await user.click(await screen.findByTestId('ir-a-pendientes'));
    expect(screen.getByRole('tab', { name: /Historial/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Pendiente de evaluar')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Completar cómo me sentí' }));
    const dialogo = screen.getByRole('dialog');
    await user.click(within(dialogo).getByRole('radio', { name: 'Sin síntomas' }));
    await user.click(within(dialogo).getByRole('button', { name: 'Guardar cambios' }));
    expect(leer()[0]).toMatchObject({ evaluacion: 'sin_sintomas' });
    expect(screen.queryByText('Pendiente de evaluar')).not.toBeInTheDocument();
  });

  it('U7. Con síntomas: se eligen varios, la intensidad nunca viene preseleccionada y cada síntoma tiene la suya', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar comida/ }));
    await user.click(screen.getByRole('radio', { name: 'Almuerzo' }));
    await user.type(screen.getByLabelText('¿Qué comiste?'), 'Pasta');
    await user.click(screen.getByRole('radio', { name: 'Con síntomas' }));
    await user.click(screen.getByRole('button', { name: 'Distensión abdominal' }));
    await user.click(screen.getByRole('button', { name: 'Gases' }));
    const distension = screen.getByTestId('sintoma-distension');
    const gases = screen.getByTestId('sintoma-gases');
    expect(within(distension).getAllByRole('radio').every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true);
    // Sin intensidad no se guarda
    await user.click(screen.getByRole('button', { name: 'Guardar comida' }));
    expect(leer()).toHaveLength(0);
    expect(within(distension).getByRole('alert')).toBeInTheDocument();
    await user.click(within(distension).getByTestId('intensidad-4'));
    await user.click(within(gases).getByTestId('intensidad-2'));
    // La escala muestra número y descripción además del color
    expect(within(distension).getByText('Fuerte')).toBeInTheDocument();
    expect(within(gases).getByText('Leve')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Guardar comida' }));
    const guardado = leer()[0];
    expect(guardado.tipo === 'comida' && guardado.sintomas.map((s) => [s.clave, s.intensidad])).toEqual([
      ['distension', 4],
      ['gases', 2],
    ]);
  });

  it('U8. Los campos extra se muestran de forma progresiva y el inicio relativo aparece solo asociado a una comida', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar comida/ }));
    await user.click(screen.getByRole('radio', { name: 'Con síntomas' }));
    expect(screen.queryByTestId('abrir-detalle-sintomas')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Acidez' }));
    await user.click(screen.getByTestId('abrir-detalle-sintomas'));
    expect(screen.getByLabelText(/¿Cuándo comenzaron, respecto de la comida\?/)).toBeInTheDocument();
    const opciones = within(screen.getByLabelText(/¿Cuándo comenzaron/)).getAllByRole('option').map((o) => o.textContent);
    expect(opciones).toEqual(
      expect.arrayContaining(['Antes de comer', 'Durante la comida', 'Menos de 30 minutos después', 'Entre 30 minutos y 1 hora después', 'Entre 1 y 3 horas después', 'Más de 3 horas después', 'No lo recuerdo'])
    );
    // En un síntoma independiente no hay relación con comida
    cleanup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar síntoma/ }));
    await user.click(screen.getByRole('button', { name: 'Náuseas' }));
    // Adaptada en V2.2: la hora de aparición ya no es un campo general del registro, se carga dentro de cada síntoma.
    expect(screen.queryByTestId('abrir-detalle-sintomas')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('detalles-nauseas'));
    expect(screen.queryByLabelText(/respecto de la comida/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Hora de aparición')).toBeInTheDocument();
  });

  it('U9. Un síntoma se registra sin comida, con «Otro síntoma» y su texto', async () => {
    // Adaptada en V2.1: el botón «Otro» con el campo «¿Cuál?» se reemplazó por la tarjeta «Otro síntoma» con el campo
    // «¿Qué otro síntoma experimentaste?» y el botón «Agregar otro síntoma». La expectativa de fondo es la misma:
    // sin intensidad no se guarda, y con texto e intensidad queda un registro de síntoma independiente.
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar síntoma/ }));
    await user.click(screen.getByTestId('tarjeta-otro-sintoma'));
    await user.type(screen.getByLabelText('¿Qué otro síntoma experimentaste?'), 'Mareo');
    await user.click(screen.getByRole('button', { name: 'Agregar otro síntoma' }));
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    expect(leer()).toHaveLength(0);
    await user.click(screen.getByTestId('intensidad-3'));
    await user.click(screen.getByRole('button', { name: 'Guardar síntomas' }));
    expect(leer()[0]).toMatchObject({ tipo: 'sintoma', sintomas: [{ clave: 'otro', otroTexto: 'Mareo', intensidad: 3 }] });
  });

  it('U10. Bristol: siete tarjetas con ilustración propia, ninguna preseleccionada, selección y varias deposiciones el mismo día', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar deposición/ }));
    const tarjetas = screen.getAllByRole('radio').filter((r) => r.getAttribute('data-testid')?.startsWith('bristol-'));
    expect(tarjetas).toHaveLength(7);
    expect(tarjetas.every((t) => t.getAttribute('aria-checked') === 'false')).toBe(true);
    expect(tarjetas.every((t) => t.querySelector('svg'))).toBe(true);
    expect(document.querySelectorAll('img')).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Guardar deposición' }));
    expect(leer()).toHaveLength(0);
    await user.click(screen.getByTestId('bristol-4'));
    expect(screen.getByTestId('bristol-4')).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('button', { name: 'Guardar deposición' }));
    await user.click(screen.getByRole('button', { name: /Registrar deposición/ }));
    await user.click(screen.getByTestId('bristol-6'));
    await user.click(screen.getByRole('button', { name: 'Guardar deposición' }));
    expect(leer().map((r) => r.tipo === 'deposicion' && r.bristol)).toEqual([4, 6]);
    expect(leer().every((r) => r.fecha === HOY)).toBe(true);
  });

  it('U11. «Otros factores» está plegado y es opcional: guardar sin abrirlo funciona', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar deposición/ }));
    const boton = screen.getByTestId('abrir-otros-factores');
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    await user.click(screen.getByTestId('bristol-3'));
    await user.click(screen.getByRole('button', { name: 'Guardar deposición' }));
    expect(leer()[0].factores).toBeUndefined();
    await user.click(screen.getByRole('button', { name: /Registrar deposición/ }));
    await user.click(screen.getByTestId('abrir-otros-factores'));
    await user.click(screen.getByRole('radio', { name: 'Alto' }));
    await user.type(screen.getByLabelText('Actividad física'), 'Caminata');
    await user.click(screen.getByTestId('bristol-3'));
    await user.click(screen.getByRole('button', { name: 'Guardar deposición' }));
    expect(leer()[1].factores).toMatchObject({ estres: 'alto', actividad: 'Caminata' });
  });
});

describe('historial', () => {
  const datos = () => [
    com('a', HOY, 'con_sintomas', [['gases', 3]]),
    com('b', HOY, 'pendiente'),
    dep('c', '2026-12-14', 5),
    com('d', '2026-12-01', 'sin_sintomas'),
  ];

  it('U12. Tarjetas agrupadas por fecha, con tipos diferenciados, y filtros por tipo, síntoma y pendientes', async () => {
    sembrar(datos());
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    const lista = screen.getByTestId('lista-historial');
    expect(within(lista).getAllByTestId('tarjeta-registro')).toHaveLength(4);
    expect(within(lista).getAllByRole('heading', { level: 4 })).toHaveLength(3);
    expect(within(lista).getAllByTestId('tarjeta-registro').map((t) => t.getAttribute('data-tipo'))).toEqual(['comida', 'comida', 'deposicion', 'comida']);
    await user.click(screen.getByRole('radio', { name: 'Deposiciones' }));
    expect(screen.getAllByTestId('tarjeta-registro')).toHaveLength(1);
    await user.click(screen.getByRole('radio', { name: 'Todos' }));
    await user.selectOptions(screen.getByLabelText('Síntoma'), 'gases');
    expect(screen.getAllByTestId('tarjeta-registro')).toHaveLength(1);
    await user.selectOptions(screen.getByLabelText('Síntoma'), 'todos');
    await user.click(screen.getByRole('radio', { name: '7 días' }));
    expect(screen.getAllByTestId('tarjeta-registro')).toHaveLength(3);
    await user.click(screen.getByTestId('filtro-pendientes'));
    expect(screen.getAllByTestId('tarjeta-registro')).toHaveLength(1);
  });

  it('U13. El detalle, la edición y la eliminación usan un modal centrado en un portal, con controles accesibles', async () => {
    sembrar(datos());
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    await user.click(screen.getByRole('button', { name: /Ver detalle: Deposición/ }));
    const dialogo = screen.getByRole('dialog');
    expect(dialogo).toHaveAttribute('aria-modal', 'true');
    // Modal fuera de la sección (portal a body), centrado, con margen seguro y scroll interno
    expect(dialogo.closest('[data-testid="registro-sintomas-v2"]')).toBeNull();
    const superposicion = dialogo.parentElement!;
    expect(superposicion.parentElement?.parentElement).toBe(document.body);
    expect(superposicion.className).toContain('fixed inset-0');
    expect(superposicion.className).toContain('items-center');
    expect(superposicion.className).toContain('justify-center');
    expect(superposicion.className).toContain('safe-area-inset');
    expect(dialogo.className).toContain('max-w-[600px]');
    expect(dialogo.className).toContain('max-h-[calc(100dvh-1rem)]');
    expect(screen.getByTestId('mm-rs2-modal-contenido').className).toContain('overflow-y-auto');
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).not.toBe('hidden');
  });

  it('U14. Editar un registro lo actualiza y eliminar uno individual no toca los demás', async () => {
    sembrar(datos());
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    await user.click(screen.getByRole('button', { name: /Ver detalle: Deposición/ }));
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    await user.click(within(screen.getByRole('dialog')).getByTestId('bristol-7'));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Guardar cambios' }));
    expect(leer().find((r) => r.id === 'c')).toMatchObject({ bristol: 7 });

    await user.click(screen.getByRole('button', { name: /Ver detalle: Deposición/ }));
    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(leer()).toHaveLength(4);
    await user.click(screen.getByRole('button', { name: 'Eliminar este registro' }));
    expect(leer().map((r) => r.id).sort()).toEqual(['a', 'b', 'd']);
  });

  it('U15. Los registros migrados del registro anterior aparecen en el Historial y la clave anterior queda intacta', async () => {
    const anterior = JSON.stringify([{ id: '1', date: '2026-12-10', time: '13:00', ate: 'Milanesa', symptom: 'Hinchazón', intensity: 3, note: '', createdAt: 1 }]);
    window.localStorage.setItem(claveAnterior('u1'), anterior);
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    expect(screen.getAllByTestId('tarjeta-registro')).toHaveLength(1);
    expect(screen.getByTestId('tarjeta-registro')).toHaveTextContent(/Hinchazón/);
    expect(screen.getByTestId('tarjeta-registro')).toHaveTextContent(/intensidad Moderada, nivel 3 de 5/);
    expect(window.localStorage.getItem(claveAnterior('u1'))).toBe(anterior);
  });

  it('U16. Persistencia: tras recargar (desmontar y volver a montar) los registros siguen', async () => {
    const user = userEvent.setup();
    const vista = montar();
    await user.click(screen.getByRole('button', { name: /Registrar deposición/ }));
    await user.click(screen.getByTestId('bristol-2'));
    await user.click(screen.getByRole('button', { name: 'Guardar deposición' }));
    vista.unmount();
    montar();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    expect(screen.getAllByTestId('tarjeta-registro')).toHaveLength(1);
  });

  it('U17. Cada persona ve solo sus registros', async () => {
    sembrar([dep('x', HOY, 3)], 'ana');
    const user = userEvent.setup();
    montar('beto');
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    expect(screen.getByTestId('vacio-historial')).toBeInTheDocument();
  });
});

describe('mi evolución', () => {
  it('U18. Sin datos hay un estado vacío con invitación y «Ver ejemplo» muestra datos ficticios rotulados, sin guardarlos ni mezclarlos', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: 'Mi evolución' }));
    expect(screen.getByTestId('vacio-evolucion')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Ver ejemplo/ }));
    expect(screen.getByTestId('banner-ejemplo')).toHaveTextContent(/datos de ejemplo/i);
    expect(screen.getByTestId('banner-ejemplo')).toHaveTextContent(/ficticios/);
    expect(screen.getByTestId('resumen-periodo')).toBeInTheDocument();
    // Los datos de ejemplo no se guardan ni se mezclan con los personales
    expect(leer()).toHaveLength(0);
    expect(window.localStorage.getItem(claveRegistros('u1')) ?? '').not.toContain('ejemplo-');
    await user.click(screen.getByRole('button', { name: 'Salir del ejemplo' }));
    expect(screen.getByTestId('vacio-evolucion')).toBeInTheDocument();
  });

  it('U19. Con datos propios no se ofrece el ejemplo y el resumen del período cuenta bien', async () => {
    sembrar([com('a', HOY, 'sin_sintomas'), com('b', HOY, 'con_sintomas', [['dolor', 4]]), com('c', HOY, 'pendiente'), dep('d', HOY, 4)]);
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: 'Mi evolución' }));
    expect(screen.queryByRole('button', { name: /Ver ejemplo/ })).not.toBeInTheDocument();
    const resumen = screen.getByTestId('resumen-periodo');
    expect(within(screen.getByTestId('cifra-Comidas registradas')).getByText('3')).toBeInTheDocument();
    expect(within(screen.getByTestId('cifra-Comidas sin síntomas')).getByText('1')).toBeInTheDocument();
    expect(within(screen.getByTestId('cifra-Comidas con síntomas')).getByText('1')).toBeInTheDocument();
    expect(within(screen.getByTestId('cifra-Pendientes de evaluar')).getByText('1')).toBeInTheDocument();
    expect(within(screen.getByTestId('cifra-Deposiciones registradas')).getByText('1')).toBeInTheDocument();
    expect(resumen).toBeInTheDocument();
  });

  it('U20. Gráfico semanal: la escala es fija, un día sin registros no es intensidad 0, y se navega entre semanas', async () => {
    sembrar([com('a', '2026-12-15', 'con_sintomas', [['gases', 5]]), com('b', '2026-12-14', 'sin_sintomas'), com('c', '2026-12-09', 'con_sintomas', [['dolor', 2]])]);
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: 'Mi evolución' }));
    expect(screen.getByTestId('rango-semana')).toHaveTextContent(/14\/12/);
    expect(screen.getByTestId('dia-2026-12-15')).toHaveAttribute('data-estado', 'con_sintomas');
    expect(screen.getByTestId('dia-2026-12-14')).toHaveAttribute('data-estado', 'sin_sintomas');
    expect(screen.getByTestId('dia-2026-12-16')).toHaveAttribute('data-estado', 'sin_registros');
    expect(screen.getByTestId('dia-2026-12-16')).toHaveAccessibleName(/sin registros/);
    expect(screen.getByTestId('dia-2026-12-14')).toHaveAccessibleName(/sin síntomas declarados/);
    expect(screen.getByRole('group', { name: /escala de 1 a 5/ })).toBeInTheDocument();
    // Tocar un día muestra sus registros
    await user.click(screen.getByTestId('dia-2026-12-15'));
    expect(within(screen.getByTestId('detalle-dia')).getAllByTestId('tarjeta-registro')).toHaveLength(1);
    // Semana siguiente deshabilitada en la actual, anterior disponible y vuelta a la actual
    expect(screen.getByRole('button', { name: 'Semana siguiente' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Semana anterior' }));
    expect(screen.getByTestId('dia-2026-12-09')).toHaveAttribute('data-estado', 'con_sintomas');
    await user.click(screen.getByRole('button', { name: 'Volver a esta semana' }));
    expect(screen.getByTestId('dia-2026-12-15')).toBeInTheDocument();
    // Filtrar por síntoma
    await user.selectOptions(screen.getByLabelText('Síntoma'), 'dolor');
    expect(screen.getByTestId('dia-2026-12-15')).toHaveAttribute('data-estado', 'otros_sintomas');
  });

  it('U21. Frecuencia en barras, con el modo (episodios o días) dicho explícitamente', async () => {
    sembrar([com('a', HOY, 'con_sintomas', [['gases', 2]]), com('b', HOY, 'con_sintomas', [['gases', 3]]), com('c', '2026-12-15', 'con_sintomas', [['dolor', 1]])]);
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: 'Mi evolución' }));
    const tarjeta = screen.getByTestId('frecuencia-sintomas');
    expect(within(tarjeta).getByText(/Cantidad de registros que incluyen cada síntoma/)).toBeInTheDocument();
    const items = within(screen.getByTestId('lista-frecuencia')).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Gases');
    expect(items[0]).toHaveTextContent('2');
    await user.click(within(tarjeta).getByRole('radio', { name: 'Días con el síntoma' }));
    expect(within(tarjeta).getByText(/días distintos/)).toBeInTheDocument();
    expect(within(screen.getByTestId('lista-frecuencia')).getAllByRole('listitem')[0]).toHaveTextContent('1');
  });

  it('U22. Deposiciones: cantidad por día, distribución por tipo con detalle al tocar y sin promedio de Bristol', async () => {
    sembrar([dep('a', HOY, 4), dep('b', HOY, 6), dep('c', '2026-12-15', 4)]);
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('tab', { name: 'Mi evolución' }));
    const tarjeta = screen.getByTestId('evolucion-deposiciones');
    expect(within(tarjeta).getByTestId(`deposiciones-${HOY}`)).toHaveAccessibleName(/2 deposiciones/);
    await user.click(within(tarjeta).getByRole('button', { name: 'Tipo 4: 2 registros' }));
    expect(within(screen.getByTestId('detalle-bristol')).getAllByTestId('tarjeta-registro')).toHaveLength(2);
    await user.click(within(tarjeta).getByTestId(`deposiciones-${HOY}`));
    expect(within(screen.getByTestId('detalle-dia-deposiciones')).getAllByTestId('tarjeta-registro')).toHaveLength(2);
    expect(within(tarjeta).getByTestId('cronologia-bristol').querySelectorAll('li')).toHaveLength(3);
    expect(tarjeta.textContent?.toLowerCase()).not.toMatch(/promedio|media de/);
  });
});

describe('compartir, borrar y seguridad', () => {
  it('U23. Compartir mis registros: elige período, muestra cuántos registros incluye y abre la impresión del navegador', async () => {
    sembrar([com('a', HOY, 'con_sintomas', [['gases', 3]]), dep('b', '2026-12-10', 5), com('c', '2026-10-01', 'sin_sintomas')]);
    const impresion = vi.spyOn(window, 'print').mockImplementation(() => {
      window.dispatchEvent(new Event('afterprint'));
    });
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: 'Compartir mis registros' }));
    expect(screen.getByRole('dialog', { name: 'Compartir mis registros' })).toBeInTheDocument();
    expect(screen.getByTestId('cantidad-resumen')).toHaveTextContent('El resumen incluye 2 registros.');
    await user.click(screen.getByRole('radio', { name: 'Todo' }));
    expect(screen.getByTestId('cantidad-resumen')).toHaveTextContent('El resumen incluye 3 registros.');
    await user.click(screen.getByRole('button', { name: 'Imprimir o guardar como PDF' }));
    await vi.waitFor(() => expect(impresion).toHaveBeenCalledTimes(1));
    // La capa de impresión queda apagada al terminar
    await vi.waitFor(() => expect(document.documentElement.classList.contains('mm-rs2-imprimiendo')).toBe(false));
  });

  it('U24. El documento imprimible incluye los datos declarados y la aclaración clínica, sin interpretación', async () => {
    sembrar([{ ...com('a', HOY, 'con_sintomas', [['gases', 3]]), observaciones: 'Comí apurada' } as Registro, dep('b', HOY, 6)]);
    let capa: HTMLElement | null = null;
    vi.spyOn(window, 'print').mockImplementation(() => {
      capa = document.querySelector<HTMLElement>('.mm-rs2-capa-impresion');
      window.dispatchEvent(new Event('afterprint'));
    });
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: 'Compartir mis registros' }));
    await user.click(screen.getByRole('button', { name: 'Imprimir o guardar como PDF' }));
    await vi.waitFor(() => expect(capa).not.toBeNull());
    const texto = capa!.textContent ?? '';
    expect(texto).toContain('Gases');
    expect(texto).toContain('Comí apurada');
    expect(texto).toContain('tipo 6 de Bristol');
    expect(texto).toContain(TEXTO_ACLARACION);
    expect(texto.toLowerCase()).not.toMatch(/intolerancia|se recomienda|evit(e|ar) /);
  });

  it('U25. Borrar todo pide confirmación y borra solo los registros de esa persona, sin tocar la lista de compras ni otras personas', async () => {
    sembrar([dep('a', HOY, 4)], 'u1');
    sembrar([dep('z', HOY, 4)], 'otra');
    window.localStorage.setItem('mm-v7-u1-mi-lista', 'lista');
    window.localStorage.setItem('mm-u1-lista-compras', 'vieja');
    const user = userEvent.setup();
    montar('u1');
    await user.click(screen.getByTestId('borrar-todo'));
    expect(screen.getByRole('dialog', { name: 'Borrar todos los registros' })).toBeInTheDocument();
    expect(leer('u1')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(leer('u1')).toHaveLength(1);
    await user.click(screen.getByTestId('borrar-todo'));
    await user.click(screen.getByTestId('confirmar-borrar-todo'));
    expect(leer('u1')).toHaveLength(0);
    expect(leer('otra')).toHaveLength(1);
    expect(window.localStorage.getItem('mm-v7-u1-mi-lista')).toBe('lista');
    expect(window.localStorage.getItem('mm-u1-lista-compras')).toBe('vieja');
  });

  it('U26. Si el navegador no deja guardar, se avisa con claridad', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('cuota');
    });
    montar();
    expect(await screen.findByTestId('error-almacenamiento')).toBeInTheDocument();
  });

  it('U27. Privacidad: el módulo no usa red ni Firebase ni analítica, ni escribe registros en la consola', async () => {
    const fetchEspia = vi.fn();
    vi.stubGlobal('fetch', fetchEspia);
    const consola = vi.spyOn(console, 'log').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar deposición/ }));
    await user.click(screen.getByTestId('bristol-3'));
    await user.click(screen.getByRole('button', { name: 'Guardar deposición' }));
    expect(fetchEspia).not.toHaveBeenCalled();
    expect(consola).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();

    const raiz = path.resolve(import.meta.dirname, '..');
    const archivos: string[] = [];
    const recorrer = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const ruta = path.join(dir, e.name);
        if (e.isDirectory()) {
          if (e.name !== 'test') recorrer(ruta);
        } else if (/\.(ts|tsx)$/.test(e.name)) archivos.push(ruta);
      }
    };
    recorrer(raiz);
    expect(archivos.length).toBeGreaterThan(10);
    for (const archivo of archivos) {
      const codigo = fs.readFileSync(archivo, 'utf8');
      expect(codigo, archivo).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|firebase|gtag|analytics|console\./);
      expect(codigo, archivo).not.toMatch(/from ['"][^'"]*(lista-compras-v7)/);
    }
  });

  it('U28. No hay diagnósticos, alimentos gatillo, rachas ni calorías en la interfaz', async () => {
    sembrar([com('a', HOY, 'con_sintomas', [['gases', 3]]), com('b', HOY, 'sin_sintomas'), dep('c', HOY, 4)]);
    const user = userEvent.setup();
    montar();
    for (const nombre of ['Registrar', 'Mi evolución', 'Historial']) {
      await user.click(screen.getByRole('tab', { name: new RegExp(nombre) }));
      const texto = (screen.getByTestId('registro-sintomas-v2').textContent ?? '').toLowerCase();
      expect(texto).not.toMatch(/tenés una intolerancia|alimento gatillo|racha|días sin síntomas seguidos|kcal|calor[ií]as diarias|evit[aá] el|deberías/);
    }
  });

  it('U29. Las fechas futuras no se pueden elegir y se rechazan al guardar', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(screen.getByRole('button', { name: /Registrar deposición/ }));
    expect(screen.getByLabelText('Fecha')).toHaveAttribute('max', HOY);
    await user.click(screen.getByTestId('bristol-3'));
    fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: '2027-01-05' } });
    await user.click(screen.getByRole('button', { name: 'Guardar deposición' }));
    expect(leer()).toHaveLength(0);
    expect(screen.getByText(/Faltan datos para guardar/)).toBeInTheDocument();
  });
});

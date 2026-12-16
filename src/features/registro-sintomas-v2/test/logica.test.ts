import { describe, expect, it } from 'vitest';
import { BRISTOL, SINTOMAS } from '../catalogos';
import { borrarTodo, cargarEstado, claveAnterior, claveRegistros, guardarEstado, migrarRegistrosAnteriores } from '../logica/almacenamiento';
import { generarEjemplo, esRegistroDeEjemplo } from '../logica/ejemplo';
import {
  agruparPorFecha,
  deposicionesPorDia,
  distribucionBristol,
  evolucionSemanal,
  filtrarRegistros,
  frecuenciaSintomas,
  resumenPeriodo,
} from '../logica/estadisticas';
import { lunesDeSemana, sumarDias } from '../logica/fechas';
import { generarResumen } from '../logica/resumen';
import {
  borradorComidaVacio,
  borradorDeposicionVacio,
  borradorSintomaVacio,
  construirComida,
  construirDeposicion,
  construirSintoma,
  validarComida,
  validarDeposicion,
  validarSintoma,
} from '../logica/validacion';
import type { Registro } from '../tipos';

const HOY = '2026-12-16'; // miércoles
const AHORA = 1_800_000_000_000;

let contador = 0;
const comida = (fecha: string, evaluacion: 'sin_sintomas' | 'con_sintomas' | 'pendiente', sintomas: Array<[string, number]> = [], hora = '12:00'): Registro =>
  ({
    id: `c${(contador += 1)}`,
    tipo: 'comida',
    fecha,
    hora,
    momento: 'almuerzo',
    alimentos: 'arroz',
    evaluacion,
    sintomas: sintomas.map(([clave, intensidad]) => ({ clave, intensidad })),
    observaciones: '',
    creadoEn: contador,
    actualizadoEn: contador,
  }) as Registro;
const sintoma = (fecha: string, sintomas: Array<[string, number]>, hora = '10:00'): Registro =>
  ({
    id: `s${(contador += 1)}`,
    tipo: 'sintoma',
    fecha,
    hora,
    sintomas: sintomas.map(([clave, intensidad]) => ({ clave, intensidad })),
    observaciones: '',
    creadoEn: contador,
    actualizadoEn: contador,
  }) as Registro;
const deposicion = (fecha: string, bristol: number, hora = '08:00'): Registro =>
  ({ id: `d${(contador += 1)}`, tipo: 'deposicion', fecha, hora, bristol, observaciones: '', creadoEn: contador, actualizadoEn: contador }) as Registro;

describe('catálogos', () => {
  it('L1. Hay doce síntomas con los nombres de la especificación y siete tipos de Bristol con la descripción pedida', () => {
    expect(SINTOMAS.map((s) => s.etiqueta)).toEqual([
      'Distensión abdominal',
      'Dolor abdominal',
      'Gases',
      'Acidez',
      'Reflujo o regurgitación',
      'Náuseas',
      'Vómitos',
      'Diarrea',
      'Constipación',
      'Pesadez',
      'Saciedad precoz',
      'Otro',
    ]);
    expect(BRISTOL.map((b) => b.tipo)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(BRISTOL[0].descripcion.toLowerCase()).toContain('bolas duras separadas');
    expect(BRISTOL[6].descripcion.toLowerCase()).toContain('líquida sin partes sólidas');
  });
});

describe('validación y construcción', () => {
  it('L2. Una comida sin síntomas se guarda sin pedir síntomas ni cantidades', () => {
    const b = { ...borradorComidaVacio(HOY, '13:00'), momento: 'almuerzo' as const, alimentos: 'Milanesa con ensalada', evaluacion: 'sin_sintomas' as const };
    expect(validarComida(b, HOY)).toEqual({});
    const r = construirComida(b, { id: 'x', ahora: AHORA });
    expect(r).toMatchObject({ tipo: 'comida', evaluacion: 'sin_sintomas', sintomas: [] });
  });

  it('L3. Una comida pendiente de evaluar es válida y no es lo mismo que sin síntomas', () => {
    const b = { ...borradorComidaVacio(HOY, '13:00'), momento: 'cena' as const, alimentos: 'Sopa' };
    expect(b.evaluacion).toBe('pendiente');
    expect(validarComida(b, HOY)).toEqual({});
    expect(construirComida(b, { id: 'x', ahora: AHORA })).toMatchObject({ evaluacion: 'pendiente', sintomas: [] });
  });

  it('L4. Con síntomas exige al menos un síntoma y una intensidad elegida para cada uno (nunca preseleccionada)', () => {
    const base = { ...borradorComidaVacio(HOY, '13:00'), momento: 'almuerzo' as const, alimentos: 'Pasta', evaluacion: 'con_sintomas' as const };
    expect(validarComida(base, HOY).sintomas).toBeTruthy();
    const sinIntensidad = { ...base, sintomas: [{ clave: 'gases' as const, otroTexto: '', intensidad: null }] };
    expect(validarComida(sinIntensidad, HOY)['intensidad-gases']).toBeTruthy();
    const ok = { ...base, sintomas: [{ clave: 'gases' as const, otroTexto: '', intensidad: 3 as const }] };
    expect(validarComida(ok, HOY)).toEqual({});
  });

  it('L5. Cada síntoma conserva su propia intensidad y se pueden elegir varios', () => {
    const b = {
      ...borradorSintomaVacio(HOY, '10:00'),
      sintomas: [
        { clave: 'distension' as const, otroTexto: '', intensidad: 4 as const },
        { clave: 'acidez' as const, otroTexto: '', intensidad: 1 as const },
      ],
    };
    const r = construirSintoma(b, { id: 'x', ahora: AHORA });
    expect(r.tipo === 'sintoma' && r.sintomas.map((s) => [s.clave, s.intensidad])).toEqual([
      ['distension', 4],
      ['acidez', 1],
    ]);
  });

  it('L6. Un síntoma se registra sin comida, y «Otro» exige texto', () => {
    const b = { ...borradorSintomaVacio(HOY, '10:00'), sintomas: [{ clave: 'otro' as const, otroTexto: '', intensidad: 2 as const }] };
    expect(validarSintoma(b, HOY).otro).toBeTruthy();
    const ok = { ...b, sintomas: [{ clave: 'otro' as const, otroTexto: 'Hormigueo', intensidad: 2 as const }] };
    expect(validarSintoma(ok, HOY)).toEqual({});
    expect(construirSintoma(ok, { id: 'x', ahora: AHORA })).toMatchObject({ tipo: 'sintoma' });
  });

  it('L7. Los siete tipos de Bristol son válidos y una deposición sin tipo no se guarda', () => {
    expect(validarDeposicion(borradorDeposicionVacio(HOY, '08:00'), HOY).bristol).toBeTruthy();
    for (const tipo of [1, 2, 3, 4, 5, 6, 7] as const) {
      const b = { ...borradorDeposicionVacio(HOY, '08:00'), bristol: tipo };
      expect(validarDeposicion(b, HOY)).toEqual({});
      expect(construirDeposicion(b, { id: `b${tipo}`, ahora: AHORA })).toMatchObject({ tipo: 'deposicion', bristol: tipo });
    }
  });

  it('L8. Valida fecha futura, hora inválida, momento faltante y alimentos vacíos', () => {
    const b = { ...borradorComidaVacio('2027-01-01', '25:99'), alimentos: '   ' };
    const e = validarComida(b, HOY);
    expect(e.fecha).toBeTruthy();
    expect(e.hora).toBeTruthy();
    expect(e.momento).toBeTruthy();
    expect(e.alimentos).toBeTruthy();
  });

  it('L9. Editar conserva el id y la fecha de creación y actualiza la de modificación', () => {
    const original = construirDeposicion({ ...borradorDeposicionVacio(HOY, '08:00'), bristol: 4 }, { id: 'abc', ahora: 100 });
    const editado = construirDeposicion({ ...borradorDeposicionVacio(HOY, '09:00'), bristol: 5 }, { id: 'abc', ahora: 200, previo: original });
    expect(editado).toMatchObject({ id: 'abc', creadoEn: 100, actualizadoEn: 200, bristol: 5, hora: '09:00' });
  });
});

describe('estadísticas', () => {
  const rango = { desde: sumarDias(HOY, -6), hasta: HOY };

  it('L10. El resumen separa comidas sin síntomas, con síntomas y pendientes, y cuenta episodios y deposiciones', () => {
    const datos = [
      comida(HOY, 'sin_sintomas'),
      comida(HOY, 'con_sintomas', [['gases', 2]]),
      comida(HOY, 'pendiente'),
      sintoma(HOY, [['acidez', 3]]),
      deposicion(HOY, 4),
      deposicion(HOY, 6),
    ];
    expect(resumenPeriodo(datos, rango)).toEqual({
      comidas: 3,
      comidasSinSintomas: 1,
      comidasConSintomas: 1,
      comidasPendientes: 1,
      episodios: 2,
      deposiciones: 2,
    });
  });

  it('L11. Semana: ausencia declarada de síntomas, presencia y falta de registros son estados distintos y la intensidad máxima es la del día', () => {
    const lunes = lunesDeSemana(HOY);
    const datos = [
      comida(lunes, 'sin_sintomas'),
      comida(sumarDias(lunes, 1), 'con_sintomas', [['gases', 2], ['dolor', 4]]),
      sintoma(sumarDias(lunes, 1), [['gases', 3]]),
      comida(sumarDias(lunes, 2), 'pendiente'),
    ];
    const semana = evolucionSemanal(datos, lunes, null);
    expect(semana).toHaveLength(7);
    expect(semana[0]).toMatchObject({ estado: 'sin_sintomas', maxIntensidad: null });
    expect(semana[1]).toMatchObject({ estado: 'con_sintomas', maxIntensidad: 4 });
    // Un día con solo una comida pendiente no es ausencia de síntomas
    expect(semana[2]).toMatchObject({ estado: 'sin_registros', maxIntensidad: null });
    expect(semana[3]).toMatchObject({ estado: 'sin_registros', maxIntensidad: null });
  });

  it('L12. Con un síntoma elegido solo cuenta ese síntoma, y los otros días con otros síntomas no se grafican como cero', () => {
    const lunes = lunesDeSemana(HOY);
    const datos = [sintoma(lunes, [['gases', 5]]), sintoma(sumarDias(lunes, 1), [['acidez', 2]])];
    const semana = evolucionSemanal(datos, lunes, 'gases');
    expect(semana[0]).toMatchObject({ estado: 'con_sintomas', maxIntensidad: 5 });
    expect(semana[1]).toMatchObject({ estado: 'otros_sintomas', maxIntensidad: null });
  });

  it('L13. La frecuencia cuenta episodios (registros) o días distintos según el modo', () => {
    const datos = [sintoma(HOY, [['gases', 2]], '08:00'), sintoma(HOY, [['gases', 3]], '15:00'), comida(sumarDias(HOY, -1), 'con_sintomas', [['gases', 1], ['dolor', 2]])];
    const ep = frecuenciaSintomas(datos, rango, 'episodios');
    const di = frecuenciaSintomas(datos, rango, 'dias');
    expect(ep.find((x) => x.clave === 'gases')?.cantidad).toBe(3);
    expect(di.find((x) => x.clave === 'gases')?.cantidad).toBe(2);
    expect(ep.find((x) => x.clave === 'dolor')?.cantidad).toBe(1);
  });

  it('L14. Deposiciones: varias por día, días en cero incluidos y distribución por tipo sin promedio', () => {
    const datos = [deposicion(HOY, 4, '08:00'), deposicion(HOY, 6, '19:00'), deposicion(sumarDias(HOY, -2), 4)];
    const porDia = deposicionesPorDia(datos, rango);
    expect(porDia).toHaveLength(7);
    expect(porDia.find((d) => d.fecha === HOY)?.cantidad).toBe(2);
    expect(porDia.find((d) => d.fecha === sumarDias(HOY, -1))?.cantidad).toBe(0);
    expect(distribucionBristol(datos, rango)).toEqual({ 1: 0, 2: 0, 3: 0, 4: 2, 5: 0, 6: 1, 7: 0 });
  });

  it('L15. El historial se agrupa por fecha (la más reciente primero), ordena por hora y filtra por tipo, período y síntoma', () => {
    const datos = [
      comida(HOY, 'sin_sintomas', [], '20:00'),
      sintoma(HOY, [['gases', 2]], '09:00'),
      deposicion(sumarDias(HOY, -3), 3),
      comida(sumarDias(HOY, -40), 'con_sintomas', [['dolor', 3]]),
    ];
    const grupos = agruparPorFecha(datos);
    expect(grupos.map((g) => g.fecha)).toEqual([HOY, sumarDias(HOY, -3), sumarDias(HOY, -40)]);
    expect(grupos[0].registros.map((r) => r.hora)).toEqual(['09:00', '20:00']);
    const todo = { desde: '0000-01-01', hasta: HOY };
    expect(filtrarRegistros(datos, { rango: todo, tipo: 'deposicion', sintoma: 'todos' })).toHaveLength(1);
    expect(filtrarRegistros(datos, { rango, tipo: 'todos', sintoma: 'todos' })).toHaveLength(3);
    expect(filtrarRegistros(datos, { rango: todo, tipo: 'todos', sintoma: 'dolor' })).toHaveLength(1);
  });
});

describe('almacenamiento y migración', () => {
  it('L16. La migración conserva el texto anterior: con comida y síntoma, solo síntoma, sin síntoma y solo nota', () => {
    const anteriores = [
      { id: '1', date: '2026-12-01', time: '13:00', ate: 'Pizza', symptom: 'Hinchazón', intensity: 3, note: 'Nota 1', createdAt: 1 },
      { id: '2', date: '2026-12-02', time: '', ate: '', symptom: 'Dolor de cabeza', intensity: 2, note: '', createdAt: 2 },
      { id: '3', date: '2026-12-03', time: '20:00', ate: 'Sopa', symptom: '', intensity: null, note: '', createdAt: 3 },
      { id: '4', date: '2026-12-04', time: '', ate: '', symptom: '', intensity: null, note: 'Solo nota', createdAt: 4 },
    ];
    const r = migrarRegistrosAnteriores(anteriores);
    expect(r).toHaveLength(4);
    expect(r[0]).toMatchObject({ tipo: 'comida', evaluacion: 'con_sintomas', alimentos: 'Pizza', observaciones: 'Nota 1', migrado: true });
    expect(r[0].tipo === 'comida' && r[0].sintomas[0]).toMatchObject({ clave: 'otro', otroTexto: 'Hinchazón', intensidad: 3 });
    expect(r[1]).toMatchObject({ tipo: 'sintoma' });
    // Sin síntoma escrito queda pendiente: un campo vacío nunca significa «sin síntomas»
    expect(r[2]).toMatchObject({ tipo: 'comida', evaluacion: 'pendiente' });
    expect(r[3]).toMatchObject({ tipo: 'comida', evaluacion: 'pendiente', observaciones: 'Solo nota' });
  });

  it('L17. Cargar migra una sola vez, no modifica la clave anterior y guarda en la clave nueva', () => {
    const anterior = JSON.stringify([{ id: '1', date: '2026-12-01', time: '13:00', ate: 'Pizza', symptom: '', intensity: null, note: '', createdAt: 1 }]);
    window.localStorage.setItem(claveAnterior('u1'), anterior);
    const primera = cargarEstado('u1');
    expect(primera.estado.registros).toHaveLength(1);
    expect(window.localStorage.getItem(claveAnterior('u1'))).toBe(anterior);
    expect(window.localStorage.getItem(claveRegistros('u1'))).not.toBeNull();
    // Si la persona borra el registro migrado, no reaparece
    guardarEstado('u1', { registros: [], migrado: true });
    expect(cargarEstado('u1').estado.registros).toHaveLength(0);
  });

  it('L18. Un dato V2 corrupto se resguarda en .respaldo y no se pisa con datos migrados', () => {
    window.localStorage.setItem(claveAnterior('u2'), JSON.stringify([{ id: '1', date: '2026-12-01', ate: 'X', symptom: '', note: '' }]));
    window.localStorage.setItem(claveRegistros('u2'), '{no es json');
    const r = cargarEstado('u2');
    expect(r.estado.registros).toEqual([]);
    expect(window.localStorage.getItem(`${claveRegistros('u2')}.respaldo`)).toBe('{no es json');
  });

  it('L19. Guardar y recargar devuelve los mismos registros (persistencia)', () => {
    const datos = [comida(HOY, 'sin_sintomas'), deposicion(HOY, 5)];
    expect(guardarEstado('u3', { registros: datos, migrado: true })).toBe(true);
    expect(cargarEstado('u3').estado.registros).toEqual(datos);
  });

  it('L20. Cada persona tiene su espacio y Borrar todo no toca otras claves ni otras personas', () => {
    guardarEstado('ana', { registros: [comida(HOY, 'sin_sintomas')], migrado: true });
    guardarEstado('beto', { registros: [comida(HOY, 'sin_sintomas')], migrado: true });
    window.localStorage.setItem('mm-v7-ana-mi-lista', 'lista');
    window.localStorage.setItem('mm-ana-lista-compras', 'vieja');
    window.localStorage.setItem(claveAnterior('ana'), '[]');
    expect(borrarTodo('ana')).toBe(true);
    expect(cargarEstado('ana').estado.registros).toHaveLength(0);
    expect(window.localStorage.getItem(claveAnterior('ana'))).toBeNull();
    expect(cargarEstado('beto').estado.registros).toHaveLength(1);
    expect(window.localStorage.getItem('mm-v7-ana-mi-lista')).toBe('lista');
    expect(window.localStorage.getItem('mm-ana-lista-compras')).toBe('vieja');
  });

  it('L21. Los datos de ejemplo son ficticios, se identifican como tales y no se guardan', () => {
    const ejemplo = generarEjemplo(HOY);
    expect(ejemplo.length).toBeGreaterThan(5);
    expect(ejemplo.every(esRegistroDeEjemplo)).toBe(true);
    expect(window.localStorage.length).toBe(0);
  });
});

describe('resumen para la consulta', () => {
  it('L22. El resumen incluye fechas, comidas, síntomas con intensidad, deposiciones con Bristol y observaciones, y no interpreta', () => {
    const datos: Registro[] = [
      { ...comida(HOY, 'con_sintomas', [['distension', 3]], '13:00'), observaciones: 'Comí apurada' } as Registro,
      deposicion(HOY, 6, '19:00'),
      comida(sumarDias(HOY, -60), 'sin_sintomas'),
    ];
    const r = generarResumen(datos, { desde: sumarDias(HOY, -6), hasta: HOY });
    expect(r.total).toBe(2);
    expect(r.cifras.episodios).toBe(1);
    const texto = JSON.stringify(r);
    expect(texto).toContain('Distensión abdominal');
    expect(texto).toContain('Moderada');
    expect(texto).toContain('Comí apurada');
    expect(texto).toContain('tipo 6 de Bristol');
    expect(texto.toLowerCase()).not.toMatch(/diagn[oó]stic|recomend|intoleran/);
  });
});

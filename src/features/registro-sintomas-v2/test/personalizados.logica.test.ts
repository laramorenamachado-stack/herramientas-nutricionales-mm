import { describe, expect, it } from 'vitest';
import { evolucionSemanal, filtrarRegistros, frecuenciaSintomas, resumenPeriodo } from '../logica/estadisticas';
import { lunesDeSemana } from '../logica/fechas';
import { claveDeSintoma, normalizarTexto, opcionesDeSintomas, predefinidoConEseNombre } from '../logica/sintomas';
import { generarResumen } from '../logica/resumen';
import { borradorSintomaVacio, construirSintoma, validarSintoma } from '../logica/validacion';
import { esRegistroValido } from '../logica/validacion';
import type { Registro } from '../tipos';

const HOY = '2026-12-16';
let n = 0;
const sint = (fecha: string, sintomas: Array<[string, number, string?]>): Registro =>
  ({
    id: `s${(n += 1)}`,
    tipo: 'sintoma',
    fecha,
    hora: '10:00',
    sintomas: sintomas.map(([clave, intensidad, otroTexto]) => ({ clave, intensidad, ...(otroTexto ? { otroTexto } : {}) })),
    observaciones: '',
    creadoEn: n,
    actualizadoEn: n,
  }) as Registro;

describe('identidad de los síntomas personalizados', () => {
  it('L23. Se normaliza por mayúsculas, tildes y espacios, y los predefinidos conservan su clave', () => {
    expect(normalizarTexto('  Hormigüeo   en  las MANOS ')).toBe('hormigueo en las manos');
    expect(claveDeSintoma({ clave: 'otro', otroTexto: 'Hormigüeo' })).toBe('otro:hormigueo');
    expect(claveDeSintoma({ clave: 'otro', otroTexto: ' hormigueo ' })).toBe('otro:hormigueo');
    expect(claveDeSintoma({ clave: 'gases' })).toBe('gases');
    expect(claveDeSintoma({ clave: 'otro' })).toBe('otro');
  });

  it('L24. Un nombre que ya está entre los predefinidos se detecta sin importar tildes ni mayúsculas', () => {
    expect(predefinidoConEseNombre('distension abdominal')).toBe('Distensión abdominal');
    expect(predefinidoConEseNombre('GASES')).toBe('Gases');
    expect(predefinidoConEseNombre('Hormigueo')).toBeNull();
    expect(predefinidoConEseNombre('Otro')).toBeNull();
  });
});

describe('validación de personalizados', () => {
  const item = (otroTexto: string, intensidad: 1 | 2 | 3 | 4 | 5 | null = 2) => ({ clave: 'otro' as const, otroTexto, intensidad });

  it('L25. Rechaza vacíos, duplicados, nombres de predefinidos, textos largos y más de diez personalizados', () => {
    const base = borradorSintomaVacio(HOY, '10:00');
    expect(validarSintoma({ ...base, sintomas: [item('  ')] }, HOY).otro).toBeTruthy();
    expect(validarSintoma({ ...base, sintomas: [item('Hormigueo'), item('hormigüeo')] }, HOY).sintomas).toBeTruthy();
    expect(validarSintoma({ ...base, sintomas: [item('Gases')] }, HOY).otro).toMatch(/ya está entre los síntomas/);
    expect(validarSintoma({ ...base, sintomas: [item('x'.repeat(61))] }, HOY).otro).toBeTruthy();
    const once = Array.from({ length: 11 }, (_, i) => item(`Síntoma ${i}`));
    expect(validarSintoma({ ...base, sintomas: once }, HOY).sintomas).toMatch(/hasta 10/);
    expect(validarSintoma({ ...base, sintomas: [item('Hormigueo'), item('Calambre', 4)] }, HOY)).toEqual({});
  });

  it('L26. Cada personalizado exige su propia intensidad y el error se asocia a ese síntoma', () => {
    const base = borradorSintomaVacio(HOY, '10:00');
    const e = validarSintoma({ ...base, sintomas: [item('Hormigueo', 3), item('Calambre', null)] }, HOY);
    expect(e['intensidad-otro:calambre']).toBeTruthy();
    expect(e['intensidad-otro:hormigueo']).toBeUndefined();
  });

  it('L27. Se construyen varios personalizados con texto recortado y se mantiene el orden', () => {
    const base = borradorSintomaVacio(HOY, '10:00');
    const r = construirSintoma({ ...base, sintomas: [item('  Hormigueo  ', 2), { clave: 'gases', otroTexto: '', intensidad: 1 }, item('Calambre', 5)] }, { id: 'x', ahora: 1 });
    expect(esRegistroValido(r)).toBe(true);
    expect(r.tipo === 'sintoma' && r.sintomas).toEqual([
      { clave: 'otro', otroTexto: 'Hormigueo', intensidad: 2 },
      { clave: 'gases', intensidad: 1 },
      { clave: 'otro', otroTexto: 'Calambre', intensidad: 5 },
    ]);
  });
});

describe('estadísticas con personalizados', () => {
  const datos = [sint('2026-12-14', [['otro', 4, 'Hormigueo']]), sint('2026-12-15', [['otro', 2, 'hormigüeo'], ['gases', 1]]), sint('2026-12-16', [['otro', 5, 'Calambre']])];

  it('L28. La frecuencia agrupa variantes de escritura y distingue personalizados distintos', () => {
    const r = frecuenciaSintomas(datos, { desde: '2026-12-10', hasta: HOY }, 'episodios');
    expect(r.find((x) => x.clave === 'otro:hormigueo')).toMatchObject({ cantidad: 2, etiqueta: 'Hormigueo' });
    expect(r.find((x) => x.clave === 'otro:calambre')?.cantidad).toBe(1);
    expect(r.find((x) => x.clave === 'gases')?.cantidad).toBe(1);
  });

  it('L29. El gráfico semanal filtra por un personalizado y usa su intensidad máxima del día', () => {
    const lunes = lunesDeSemana(HOY);
    const semana = evolucionSemanal(datos, lunes, 'otro:hormigueo');
    const dia = (f: string) => semana.find((d) => d.fecha === f)!;
    expect(dia('2026-12-14')).toMatchObject({ estado: 'con_sintomas', maxIntensidad: 4 });
    expect(dia('2026-12-15')).toMatchObject({ estado: 'con_sintomas', maxIntensidad: 2 });
    expect(dia('2026-12-16')).toMatchObject({ estado: 'otros_sintomas', maxIntensidad: null });
  });

  it('L30. El filtro del historial, el resumen y las opciones reconocen los personalizados', () => {
    const rango = { desde: '2026-12-10', hasta: HOY };
    expect(filtrarRegistros(datos, { rango, tipo: 'todos', sintoma: 'otro:hormigueo' })).toHaveLength(2);
    expect(resumenPeriodo(datos, rango).episodios).toBe(3);
    const opciones = opcionesDeSintomas(datos);
    expect(opciones.filter((o) => o.clave.startsWith('otro:')).map((o) => o.etiqueta)).toEqual(['Calambre', 'Hormigueo']);
    expect(opciones.some((o) => o.clave === 'otro')).toBe(false);
    expect(generarResumen(datos, rango).frecuencia.map((f) => f.etiqueta)).toEqual(expect.arrayContaining(['Hormigueo', 'Calambre', 'Gases']));
  });
});

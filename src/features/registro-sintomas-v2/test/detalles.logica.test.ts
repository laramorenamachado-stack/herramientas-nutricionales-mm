import { describe, expect, it } from 'vitest';
import { describirRegistro } from '../logica/descripcion';
import { frecuenciaSintomas } from '../logica/estadisticas';
import { generarResumen } from '../logica/resumen';
import { partesDeDetalle, tieneDetalleIndividual } from '../logica/sintomas';
import {
  borradorComidaVacio,
  borradorDesdeRegistro,
  borradorSintomaVacio,
  construirComida,
  construirSintoma,
  esRegistroValido,
  itemNuevo,
  validarSintoma,
  type BorradorSintoma,
} from '../logica/validacion';
import type { Registro } from '../tipos';

/* V2.2: detalles individuales de cada síntoma (hora de aparición, duración y observaciones). */

const HOY = '2026-12-16';
const base = (): BorradorSintoma => borradorSintomaVacio(HOY, '10:00');
const opc = { id: 'x', ahora: 1 };

describe('detalles individuales: construcción y validación', () => {
  it('D1. Cada síntoma, predefinido o personalizado, guarda sus propios detalles', () => {
    const r = construirSintoma(
      {
        ...base(),
        sintomas: [
          { ...itemNuevo('gases'), intensidad: 2, inicioHora: '09:10', duracion: 'menos_30', observaciones: '  Pasó al caminar  ' },
          { ...itemNuevo('otro', 'Hormigueo'), intensidad: 4, inicioHora: '11:45', duracion: 'continua' },
        ],
      },
      opc
    );
    expect(r.tipo === 'sintoma' && r.sintomas).toEqual([
      { clave: 'gases', intensidad: 2, inicioHora: '09:10', duracion: 'menos_30', observaciones: 'Pasó al caminar' },
      { clave: 'otro', otroTexto: 'Hormigueo', intensidad: 4, inicioHora: '11:45', duracion: 'continua' },
    ]);
  });

  it('D2. Los detalles son opcionales: sin completarlos el síntoma queda solo con clave e intensidad', () => {
    const b = { ...base(), sintomas: [{ ...itemNuevo('acidez'), intensidad: 3 as const }, { ...itemNuevo('otro', 'Mareo'), intensidad: 1 as const }] };
    expect(validarSintoma(b, HOY)).toEqual({});
    const r = construirSintoma(b, opc);
    expect(r.tipo === 'sintoma' && r.sintomas).toEqual([
      { clave: 'acidez', intensidad: 3 },
      { clave: 'otro', otroTexto: 'Mareo', intensidad: 1 },
    ]);
  });

  it('D3. La intensidad individual sigue siendo obligatoria aunque haya detalles cargados', () => {
    const b = { ...base(), sintomas: [{ ...itemNuevo('gases'), inicioHora: '09:10', duracion: 'continua' as const, observaciones: 'Algo' }] };
    expect(validarSintoma(b, HOY)['intensidad-gases']).toBeTruthy();
  });

  it('D4. Una hora o unas observaciones inválidas se señalan en el síntoma que las tiene', () => {
    const b = {
      ...base(),
      sintomas: [
        { ...itemNuevo('gases'), intensidad: 2 as const, inicioHora: '25:99' },
        { ...itemNuevo('otro', 'Calambre'), intensidad: 3 as const, observaciones: 'x'.repeat(201) },
        { ...itemNuevo('acidez'), intensidad: 1 as const, observaciones: 'x'.repeat(200) },
      ],
    };
    const e = validarSintoma(b, HOY);
    expect(e['inicioHora-gases']).toBeTruthy();
    expect(e['observaciones-otro:calambre']).toBeTruthy();
    expect(e['observaciones-acidez']).toBeUndefined();
  });

  it('D5. Editar: el borrador recupera los detalles individuales y los guarda sin pérdida', () => {
    const original: Registro = {
      id: 'r',
      tipo: 'sintoma',
      fecha: HOY,
      hora: '10:00',
      observaciones: 'General',
      creadoEn: 1,
      actualizadoEn: 1,
      sintomas: [
        { clave: 'dolor', intensidad: 4, inicioHora: '08:00', duracion: 'desconocida', observaciones: 'Punzante' },
        { clave: 'gases', intensidad: 1 },
      ],
    };
    const b = borradorDesdeRegistro(original) as BorradorSintoma;
    expect(b.sintomas[0]).toMatchObject({ inicioHora: '08:00', duracion: 'desconocida', observaciones: 'Punzante' });
    expect(construirSintoma(b, { id: 'r', ahora: 2, previo: original })).toMatchObject({ sintomas: original.tipo === 'sintoma' ? original.sintomas : [], observaciones: 'General' });
  });

  it('D6. Una comida con síntomas guarda los detalles por síntoma y conserva el inicio relativo a la comida', () => {
    const r = construirComida(
      {
        ...borradorComidaVacio(HOY, '13:00'),
        momento: 'almuerzo',
        alimentos: 'Pasta',
        evaluacion: 'con_sintomas',
        sintomas: [{ ...itemNuevo('distension'), intensidad: 3, inicioHora: '13:40', duracion: 'entre_30_60' }],
        detalle: { inicioRelativo: 'entre_30_60' },
      },
      opc
    );
    expect(r.tipo === 'comida' && r.sintomas[0]).toMatchObject({ inicioHora: '13:40', duracion: 'entre_30_60' });
    expect(r.tipo === 'comida' && r.detalle).toEqual({ inicioRelativo: 'entre_30_60' });
  });
});

describe('detalles individuales: compatibilidad con registros anteriores', () => {
  const anterior = (extra: object = {}): Registro =>
    ({
      id: 'a',
      tipo: 'sintoma',
      fecha: HOY,
      hora: '10:00',
      observaciones: 'Nota',
      creadoEn: 1,
      actualizadoEn: 1,
      sintomas: [{ clave: 'gases', intensidad: 2 }, { clave: 'dolor', intensidad: 3 }],
      ...extra,
    }) as Registro;

  it('D7. Un registro sin detalles individuales sigue siendo válido', () => {
    expect(esRegistroValido(anterior())).toBe(true);
    expect(esRegistroValido(anterior({ detalle: { inicioHora: '09:15', duracion: 'menos_30', continua: true } }))).toBe(true);
  });

  it('D8. Los detalles individuales con forma inválida no se aceptan', () => {
    const conSintoma = (s: object) => anterior({ sintomas: [{ clave: 'gases', intensidad: 2, ...s }] });
    expect(esRegistroValido(conSintoma({ inicioHora: '09:15', duracion: 'continua', observaciones: 'ok' }))).toBe(true);
    expect(esRegistroValido(conSintoma({ duracion: 'desconocida' }))).toBe(true);
    expect(esRegistroValido(conSintoma({ inicioHora: '99:99' }))).toBe(false);
    expect(esRegistroValido(conSintoma({ duracion: 'siempre' }))).toBe(false);
    expect(esRegistroValido(conSintoma({ observaciones: 5 }))).toBe(false);
  });

  it('D9. El detalle general de un registro anterior no se atribuye a ningún síntoma, ni al mostrarlo ni al editarlo', () => {
    const r = anterior({ detalle: { inicioHora: '09:15', duracion: 'entre_1_3h', continua: false } });
    const lineas = describirRegistro(r).lineas;
    expect(lineas.some((l) => l.startsWith('Detalle de '))).toBe(false);
    expect(lineas).toEqual(expect.arrayContaining(['Hora de inicio (general del registro): 09:15']));
    const b = borradorDesdeRegistro(r) as BorradorSintoma;
    expect(b.sintomas.every((s) => !s.inicioHora && !s.duracion && !s.observaciones)).toBe(true);
    const guardado = construirSintoma(b, { id: 'a', ahora: 2, previo: r });
    expect(guardado.tipo === 'sintoma' && guardado.sintomas).toEqual([{ clave: 'gases', intensidad: 2 }, { clave: 'dolor', intensidad: 3 }]);
    expect(guardado.tipo === 'sintoma' && guardado.detalle).toEqual({ inicioHora: '09:15', duracion: 'entre_1_3h', continua: false });
  });
});

describe('detalles individuales: presentación', () => {
  const registro = (): Registro => ({
    id: 'r',
    tipo: 'sintoma',
    fecha: HOY,
    hora: '10:00',
    observaciones: 'Semana de mucho trabajo',
    creadoEn: 1,
    actualizadoEn: 1,
    sintomas: [
      { clave: 'distension', intensidad: 3, inicioHora: '13:40', duracion: 'entre_30_60', observaciones: 'Con presión en la panza' },
      { clave: 'otro', otroTexto: 'Hormigueo', intensidad: 2, duracion: 'continua' },
      { clave: 'gases', intensidad: 1, duracion: 'desconocida' },
      { clave: 'acidez', intensidad: 1 },
    ],
  });

  it('D10. Cada síntoma con detalles genera su propia línea, y los que no tienen detalles no generan ninguna', () => {
    const lineas = describirRegistro(registro()).lineas;
    expect(lineas).toContain('Detalle de Distensión abdominal · Hora de aparición: 13:40 · Duración: entre 30 minutos y 1 hora · Observaciones: Con presión en la panza');
    expect(lineas).toContain('Detalle de Hormigueo · Todavía continúa');
    expect(lineas).toContain('Detalle de Gases · Duración: no se conoce');
    expect(lineas.filter((l) => l.startsWith('Detalle de '))).toHaveLength(3);
  });

  it('D11. Las observaciones generales se distinguen de las individuales', () => {
    const lineas = describirRegistro(registro()).lineas;
    expect(lineas).toContain('Observaciones generales: Semana de mucho trabajo');
    expect(lineas.filter((l) => l.includes('Observaciones: Con presión'))).toHaveLength(1);
  });

  it('D12. El resumen imprimible incluye los detalles individuales', () => {
    const resumen = generarResumen([registro()], { desde: HOY, hasta: HOY });
    const lineas = resumen.dias[0].registros[0].lineas;
    expect(lineas.some((l) => l.startsWith('Detalle de Hormigueo'))).toBe(true);
    expect(lineas).toContain('Observaciones generales: Semana de mucho trabajo');
  });

  it('D13. Los detalles no cambian los conteos: la frecuencia cuenta episodios por síntoma como antes', () => {
    const con = registro();
    const sin = { ...con, sintomas: (con.tipo === 'sintoma' ? con.sintomas : []).map((s) => ({ clave: s.clave, otroTexto: s.otroTexto, intensidad: s.intensidad })) } as Registro;
    const rango = { desde: HOY, hasta: HOY };
    expect(frecuenciaSintomas([con], rango, 'episodios')).toEqual(frecuenciaSintomas([sin], rango, 'episodios'));
  });

  it('D14. Los textos describen lo declarado y no establecen relaciones entre alimentos y síntomas', () => {
    const texto = describirRegistro(registro()).lineas.join(' ').toLowerCase();
    expect(texto).not.toMatch(/causa|provoc|debido a|por culpa|gener[óo] el|produjo/);
    expect(partesDeDetalle({ inicioHora: '08:00', duracion: 'mas_3h' }).join(' ')).toBe('Hora de aparición: 08:00 Duración: más de 3 horas');
  });

  it('D15. tieneDetalleIndividual ignora espacios y valores vacíos', () => {
    expect(tieneDetalleIndividual({})).toBe(false);
    expect(tieneDetalleIndividual({ observaciones: '   ' })).toBe(false);
    expect(tieneDetalleIndividual({ duracion: 'continua' })).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config';
import { comparacionEconomica, costoIndividual, mensajeRecomendacion, recomendarPack, recursosIncluidos } from '../utils/comparacionPacks';

/* Comparación económica y recomendación de pack del selector de recursos individuales. */

const grupos = CONFIG.INDIVIDUAL_RESOURCES_BY_PACK.map((g) => g.resources.map((r) => r.id));
const [basico, educativo, integral] = grupos;
const tomar = (...partes: Array<[string[], number]>) => partes.flatMap(([ids, n]) => ids.slice(0, n));

describe('listados y precios', () => {
  it('C1. Los 50 recursos individuales son únicos, se reparten 15, 22 y 13, y coinciden con los packs', () => {
    expect(grupos.map((g) => g.length)).toEqual([15, 22, 13]);
    const todos = grupos.flat();
    expect(new Set(todos).size).toBe(50);
    const nombres = CONFIG.INDIVIDUAL_RESOURCES_BY_PACK.flatMap((g) => g.resources.map((r) => r.name));
    expect(new Set(nombres).size).toBe(50);
    expect(CONFIG.PACKS.map((p) => p.resourcesCount)).toEqual([15, 37, 50]);
    const incluidos = recursosIncluidos();
    expect([incluidos.basico.length, incluidos.educativo.length, incluidos.integral.length]).toEqual([15, 37, 50]);
  });

  it('C2. Los precios vigentes no cambiaron', () => {
    expect(CONFIG.PACKS.map((p) => p.price)).toEqual([40000, 80000, 160000]);
    expect(CONFIG.INDIVIDUAL_RESOURCE_PRICE).toBe(10000);
  });

  it('C3. La comparación económica usa los precios vigentes y no inventa descuentos', () => {
    const filas = comparacionEconomica();
    expect(filas.map((f) => [f.id, f.recursos, f.costoIndividual, f.precioPack, f.diferencia])).toEqual([
      ['basico', 15, 150000, 40000, 110000],
      ['educativo', 37, 370000, 80000, 290000],
      ['integral', 50, 500000, 160000, 340000],
    ]);
    expect(costoIndividual(3)).toBe(30000);
  });
});

describe('recomendación de pack', () => {
  it('C4. Sin recursos seleccionados no recomienda nada', () => {
    expect(recomendarPack([])).toEqual({ tipo: 'ninguna' });
    expect(mensajeRecomendacion(recomendarPack([]))).toBeNull();
  });

  it('C5. Cinco recursos del Básico: recomienda el Básico, con la diferencia y los 10 adicionales', () => {
    const r = recomendarPack(tomar([basico, 5]));
    expect(r).toMatchObject({ tipo: 'pack', packId: 'basico', costoIndividual: 50000, precioPack: 40000, diferencia: 10000, adicionales: 10, ahorra: true });
    expect(mensajeRecomendacion(r)).toBe('Con el Pack Básico accederías a todos los recursos que elegiste, sumarías 10 herramientas más y pagarías $10.000 menos por mes.');
  });

  it('C6. Con igualdad de precio informa los recursos adicionales y no afirma que hay ahorro', () => {
    const r = recomendarPack(tomar([basico, 4]));
    expect(r).toMatchObject({ tipo: 'pack', packId: 'basico', diferencia: 0, adicionales: 11, ahorra: false });
    const mensaje = mensajeRecomendacion(r)!;
    expect(mensaje).toBe('Con el Pack Básico accederías a todos los recursos que elegiste y sumarías 11 herramientas más por el mismo precio mensual.');
    expect(mensaje).not.toMatch(/menos|ahorr/i);
  });

  it('C7. Si el costo individual es menor que el pack, mantiene la opción individual', () => {
    const r = recomendarPack(tomar([basico, 3]));
    expect(r).toMatchObject({ tipo: 'individual', seleccionados: 3, costoIndividual: 30000 });
    expect(mensajeRecomendacion(r)).toMatch(/opción individual.*\$30\.000 por mes/);
  });

  it('C8. Recursos propios del Educativo: recomienda el Educativo solo si el costo alcanza', () => {
    expect(recomendarPack(tomar([educativo, 7])).tipo).toBe('individual');
    const igual = recomendarPack(tomar([educativo, 8]));
    expect(igual).toMatchObject({ tipo: 'pack', packId: 'educativo', diferencia: 0, adicionales: 29, ahorra: false });
    const ahorra = recomendarPack(tomar([educativo, 12]));
    expect(ahorra).toMatchObject({ tipo: 'pack', packId: 'educativo', costoIndividual: 120000, diferencia: 40000, adicionales: 25, ahorra: true });
  });

  it('C9. Recursos de distintas categorías: elige el pack más barato que los incluye a todos', () => {
    const r = recomendarPack(tomar([basico, 3], [educativo, 6]));
    expect(r).toMatchObject({ tipo: 'pack', packId: 'educativo', costoIndividual: 90000, diferencia: 10000, adicionales: 28 });
    // Con un recurso propio del Integral, solo el Integral los incluye todos
    expect(recomendarPack(tomar([basico, 14], [integral, 1])).tipo).toBe('individual');
    expect(recomendarPack(tomar([basico, 3], [integral, 13]))).toMatchObject({ tipo: 'pack', packId: 'integral', diferencia: 0, adicionales: 34, ahorra: false });
  });

  it('C10. No recomienda un pack solo por la cantidad: diez recursos del Integral no justifican el Educativo', () => {
    expect(recomendarPack(tomar([integral, 10]))).toMatchObject({ tipo: 'individual', costoIndividual: 100000 });
    // Muchos recursos del Básico siguen apuntando al Básico, el más barato que los incluye
    expect(recomendarPack(tomar([basico, 12]))).toMatchObject({ tipo: 'pack', packId: 'basico', diferencia: 80000 });
  });

  it('C11. Los 50 recursos: recomienda el Integral sin adicionales', () => {
    const r = recomendarPack(grupos.flat());
    expect(r).toMatchObject({ tipo: 'pack', packId: 'integral', costoIndividual: 500000, diferencia: 340000, adicionales: 0 });
    expect(mensajeRecomendacion(r)).toBe('Con el Pack Integral accederías a todos los recursos que elegiste y pagarías $340.000 menos por mes.');
  });

  it('C12. Los ids repetidos o desconocidos se ignoran', () => {
    const ids = [...tomar([basico, 5]), ...tomar([basico, 5]), 'no-existe'];
    expect(recomendarPack(ids)).toEqual(recomendarPack(tomar([basico, 5])));
    expect(recomendarPack(['no-existe'])).toEqual({ tipo: 'ninguna' });
  });

  it('C13. La recomendación cambia al quitar recursos y no depende del orden', () => {
    const cinco = tomar([basico, 5]);
    expect(recomendarPack([...cinco].reverse())).toEqual(recomendarPack(cinco));
    expect(recomendarPack(cinco.slice(0, 3)).tipo).toBe('individual');
    expect(recomendarPack(cinco.slice(0, 4)).tipo).toBe('pack');
  });

  it('C14. El Pack Integral no le asigna valor económico a Calendu', () => {
    const filas = comparacionEconomica();
    expect(filas[2].costoIndividual).toBe(50 * CONFIG.INDIVIDUAL_RESOURCE_PRICE);
    expect(CONFIG.INDIVIDUAL_RESOURCES_BY_PACK.flatMap((g) => g.resources.map((r) => r.name.toLowerCase())).some((n) => n.includes('calendu'))).toBe(false);
  });
});

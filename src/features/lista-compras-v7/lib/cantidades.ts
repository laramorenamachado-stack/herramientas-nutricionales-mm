import type { IngredienteDetalle, UnidadCantidad } from '../types';

function redondearCantidad(valor: number): number {
  return Math.round(valor * 1000) / 1000;
}

export function sumarIngredientes(
  items: IngredienteDetalle[]
): IngredienteDetalle[] {
  const agrupados = new Map<string, IngredienteDetalle>();

  for (const item of items) {
    if (!Number.isFinite(item.cantidad) || item.cantidad < 0) {
      throw new Error(
        `Cantidad inválida para "${item.alimento}": ${item.cantidad}`
      );
    }
    // Solo suma cuando coinciden alimento, unidad y estado.
    // Nunca mezcla g con ml ni crudo/seco con cocido.
    const clave = `${item.alimento}::${item.unidad}::${item.estado}`;
    const existente = agrupados.get(clave);

    if (existente) {
      const nuevaCantidad = redondearCantidad(
        existente.cantidad + item.cantidad
      );
      if (nuevaCantidad !== existente.cantidad) {
        const { medidaCasera: _omit, ...resto } = existente;
        agrupados.set(clave, {
          ...resto,
          cantidad: nuevaCantidad,
        });
      }
    } else {
      agrupados.set(clave, {
        ...item,
        cantidad: redondearCantidad(item.cantidad),
      });
    }
  }

  return Array.from(agrupados.values());
}

export function escalarPorComensales(
  items: IngredienteDetalle[],
  comensales: number
): IngredienteDetalle[] {
  if (!Number.isInteger(comensales) || comensales < 1) {
    throw new Error(
      'La cantidad de comensales debe ser un entero mayor o igual a 1.'
    );
  }

  return items.map((item) => {
    const nuevaCantidad = redondearCantidad(item.cantidad * comensales);
    if (nuevaCantidad !== item.cantidad) {
      const { medidaCasera: _omit, ...resto } = item;
      return {
        ...resto,
        cantidad: nuevaCantidad,
      };
    }
    return { ...item };
  });
}

export function formatearCantidad(
  cantidad: number,
  unidad: UnidadCantidad,
  alimento?: string
): string {
  if (!Number.isFinite(cantidad) || cantidad < 0) {
    throw new Error(`Cantidad inválida: ${cantidad}`);
  }

  const valor = redondearCantidad(cantidad);

  if (unidad === 'u') {
    const entero = Math.floor(valor + 1e-9);
    const fraccion = redondearCantidad(valor - entero);

    let singular = 'u';
    let plural = 'u';
    let femenino = true;
    let tieneSustantivo = false;

    if (alimento) {
      if (/clara/i.test(alimento)) {
        singular = 'clara';
        plural = 'claras';
        femenino = true;
        tieneSustantivo = true;
      } else if (/yema/i.test(alimento)) {
        singular = 'yema';
        plural = 'yemas';
        femenino = true;
        tieneSustantivo = true;
      } else if (/huevo/i.test(alimento)) {
        singular = 'huevo';
        plural = 'huevos';
        femenino = false;
        tieneSustantivo = true;
      }
    }

    const etiquetaEntero = entero === 1 ? singular : plural;

    if (Math.abs(fraccion) < 0.001) {
      return `${entero} ${etiquetaEntero}`;
    }

    if (Math.abs(fraccion - 0.5) < 0.001) {
      if (tieneSustantivo) {
        if (entero === 0) {
          return `${femenino ? 'media' : 'medio'} ${singular}`;
        }
        return `${entero} ${etiquetaEntero} y ${femenino ? 'media' : 'medio'}`;
      }
      return entero === 0 ? '1/2 u' : `${entero} y 1/2 u`;
    }

    if (Math.abs(fraccion - 0.25) < 0.001) {
      return entero === 0 ? `1/4 ${plural}` : `${entero} y 1/4 ${plural}`;
    }

    if (Math.abs(fraccion - 0.75) < 0.001) {
      return entero === 0 ? `3/4 ${plural}` : `${entero} y 3/4 ${plural}`;
    }

    return `${String(valor).replace('.', ',')} ${etiquetaEntero}`;
  }

  return `${String(valor).replace('.', ',')} ${unidad}`;
}

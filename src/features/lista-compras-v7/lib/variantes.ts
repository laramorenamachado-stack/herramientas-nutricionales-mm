import type {
  Preparacion,
  ResultadoVariante,
  VariantePreparacion,
} from '../types';

export function resolverVariante(
  preparacion: Preparacion,
  tipo: 'sin_tacc',
  variantes: VariantePreparacion[]
): ResultadoVariante {
  const varianteUsable = variantes.find(
    (v) =>
      v.codigoBase === preparacion.codigo &&
      v.tipo === tipo &&
      (v.estado === 'validada' || v.aprobacionCulinaria === true)
  );

  if (varianteUsable) {
    const resultado: ResultadoVariante = {
      esVariante: true,
      codigoBase: preparacion.codigo,
      alimentos: [...varianteUsable.alimentos],
    };
    if (varianteUsable.ingredientes !== undefined) {
      resultado.ingredientes = varianteUsable.ingredientes.map((ing) => ({
        ...ing,
      }));
    }
    return resultado;
  }

  return {
    esVariante: false,
    codigoBase: preparacion.codigo,
    alimentos: [...preparacion.alimentos],
  };
}

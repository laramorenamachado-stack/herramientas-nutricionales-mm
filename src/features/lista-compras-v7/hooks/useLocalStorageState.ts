import { useEffect, useState } from 'react';
import {
  guardarEstadoGuardado,
  leerEstadoGuardado,
  type ValidadorEstado,
} from '../lib/almacenamiento';

export function useLocalStorageState<T>(
  key: string,
  defaultValue: T,
  validator: ValidadorEstado<T>,
  transformarAlCargar?: (valor: T) => T
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    const leido = leerEstadoGuardado(key, defaultValue, validator);
    return transformarAlCargar ? transformarAlCargar(leido) : leido;
  });

  useEffect(() => {
    guardarEstadoGuardado(key, state);
  }, [key, state]);

  return [state, setState];
}

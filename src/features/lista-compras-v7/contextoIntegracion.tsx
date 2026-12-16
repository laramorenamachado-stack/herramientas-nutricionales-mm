import { createContext, useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/*
 * Integración de Lista de compras digital V7 en la plataforma.
 * Fuera de la plataforma (aplicación independiente y pruebas de V7) el contexto vale lo predeterminado y nada cambia.
 * Dentro de la plataforma, el módulo recibe un contexto con integrado en true y su propia función de desplazamiento.
 */
export interface ContextoIntegracionV7 {
  /** True cuando el módulo vive dentro de la página de la plataforma. */
  integrado: boolean;
  /** Lleva la vista al inicio del módulo. En la aplicación independiente es el inicio de la página. */
  desplazarAlInicio: () => void;
}

const POR_DEFECTO: ContextoIntegracionV7 = {
  integrado: false,
  desplazarAlInicio: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
};

export const ContextoV7 = createContext<ContextoIntegracionV7>(POR_DEFECTO);

export function useIntegracionV7(): ContextoIntegracionV7 {
  return useContext(ContextoV7);
}

/*
 * Capa para los modales (detalle, personalización y confirmaciones).
 * La sección de la plataforma se anima con transform. Un elemento position: fixed dentro de un ancestro con transform se
 * ancla a ese ancestro y no a la pantalla (el mismo problema de UX-09). Integrado, los modales se montan en body,
 * dentro de un contenedor con la clase de aislamiento de estilos. Independiente, se renderizan donde están.
 */
export function CapaModal({ children }: { children: ReactNode }) {
  const { integrado } = useIntegracionV7();
  if (!integrado || typeof document === 'undefined') return <>{children}</>;
  return createPortal(
    <div className="mm-v7-raiz" data-testid="mm-v7-capa-modal">
      {children}
    </div>,
    document.body
  );
}

/* Claves de almacenamiento. Independiente: las claves originales de V7. Integrado: un espacio propio por persona y por dispositivo. */
export function normalizarAmbito(ambito: string | undefined): string {
  return (ambito || 'anon').replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function prefijoAlmacenamientoV7(ambito: string | undefined): string {
  return `mm-v7-${normalizarAmbito(ambito)}-`;
}

export function claveV7(ambito: string | undefined, claveBase: string): string {
  if (ambito === undefined) return claveBase;
  return `${prefijoAlmacenamientoV7(ambito)}${claveBase.replace(/^mm-/, '')}`;
}

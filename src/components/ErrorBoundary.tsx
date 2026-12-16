import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Error en la aplicación:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8F4E4] px-4 py-12 text-[#1A2B26]">
          <div className="w-full max-w-lg rounded-2xl border-2 border-[#B3261E] bg-[#F8F4E4] p-8 text-center shadow-sm">
            <h1 className="font-display text-[28px] font-bold text-[#1F4036]">
              No pudimos completar esta acción
            </h1>
            <p className="mt-4 text-[17px] leading-[1.6] text-[#1A2B26]">
              Ocurrió un inconveniente al cargar la información. Podés recargar
              la página o escribir por WhatsApp al +54 9 341 601 6149 si el
              problema sigue.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[48px] rounded-lg bg-[#1F4036] px-6 py-2.5 text-[17px] font-bold text-[#F8F4E4] transition-colors hover:bg-[#1A2B26]"
              >
                Recargar página
              </button>
              <a
                href="https://wa.me/5493416016149"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center rounded-lg border border-[#1F4036] px-5 py-2.5 text-[17px] font-bold text-[#1F4036] hover:bg-[#FBE9C0]"
              >
                Escribir por WhatsApp
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

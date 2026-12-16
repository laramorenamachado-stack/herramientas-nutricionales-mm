import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  RotateCcw,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { RecursoDoc } from '../types/app';

interface ProtectedResourceViewerProps {
  resources: RecursoDoc[];
  userEmail: string;
  loading?: boolean;
  pendingTitles?: string[];
}

function buildWatermarkSvgDataUrl(email: string): string {
  const safeEmail = email.replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="210" viewBox="0 0 340 210">
    <g transform="rotate(-28 170 105)">
      <text x="20" y="95" fill="#1A2B26" fill-opacity="0.18" font-family="Lato, Arial, sans-serif" font-size="14" font-weight="700">${safeEmail}</text>
      <text x="60" y="175" fill="#1A2B26" fill-opacity="0.16" font-family="Lato, Arial, sans-serif" font-size="14" font-weight="700">${safeEmail}</text>
    </g>
  </svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

export const ProtectedResourceViewer: React.FC<
  ProtectedResourceViewerProps
> = ({ resources, userEmail, loading = false, pendingTitles = [] }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [shortcutAlert, setShortcutAlert] = useState('');

  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const panStartRef = useRef<{ x: number; y: number } | null>(null);

  const watermarkBg = useMemo(
    () => buildWatermarkSvgDataUrl(userEmail),
    [userEmail]
  );

  const filteredResources = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return resources.filter((r) => !q || r.titulo.toLowerCase().includes(q));
  }, [resources, searchTerm]);

  const activeResource =
    activeIndex !== null && filteredResources[activeIndex]
      ? filteredResources[activeIndex]
      : null;

  // Bloquear Ctrl+P / Cmd+P y Ctrl+S / Cmd+S con mensaje visible
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && (key === 'p' || key === 's')) {
        e.preventDefault();
        setShortcutAlert(
          key === 'p'
            ? 'Los recursos de esta página no se imprimen.'
            : 'Los recursos de esta página no se descargan ni se guardan fuera de la plataforma.'
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!shortcutAlert) return;
    const t = window.setTimeout(() => setShortcutAlert(''), 4000);
    return () => window.clearTimeout(t);
  }, [shortcutAlert]);

  const resetZoomAndPan = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const openViewerAt = (index: number) => {
    setActiveIndex(index);
    resetZoomAndPan();
  };

  const closeViewer = () => {
    setActiveIndex(null);
    resetZoomAndPan();
  };

  const goPrev = () => {
    if (activeIndex === null || filteredResources.length === 0) return;
    setActiveIndex((prev) =>
      prev === null
        ? null
        : (prev - 1 + filteredResources.length) % filteredResources.length
    );
    resetZoomAndPan();
  };

  const goNext = () => {
    if (activeIndex === null || filteredResources.length === 0) return;
    setActiveIndex((prev) =>
      prev === null ? null : (prev + 1) % filteredResources.length
    );
    resetZoomAndPan();
  };

  // Navegación con teclado dentro del visor inmersivo
  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeViewer();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      } else if (e.key === 'ArrowRight') {
        goNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Gestos táctiles: pellizco para zoom y deslizamiento para cambiar de recurso
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartZoomRef.current = zoom;
      swipeStartRef.current = null;
      panStartRef.current = null;
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      if (zoom > 1.05) {
        panStartRef.current = {
          x: t.clientX - pan.x,
          y: t.clientY - pan.y,
        };
        swipeStartRef.current = null;
      } else {
        swipeStartRef.current = { x: t.clientX, y: t.clientY };
        panStartRef.current = null;
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / pinchStartDistRef.current;
      const nextZoom = Math.min(
        3.5,
        Math.max(1, Number((pinchStartZoomRef.current * ratio).toFixed(2)))
      );
      setZoom(nextZoom);
      if (nextZoom <= 1.02) {
        setPan({ x: 0, y: 0 });
      }
    } else if (e.touches.length === 1 && panStartRef.current && zoom > 1.05) {
      const t = e.touches[0];
      setPan({
        x: t.clientX - panStartRef.current.x,
        y: t.clientY - panStartRef.current.y,
      });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchStartDistRef.current = null;
    }
    if (swipeStartRef.current && e.changedTouches.length === 1 && zoom <= 1.05) {
      const endX = e.changedTouches[0].clientX;
      const endY = e.changedTouches[0].clientY;
      const dx = endX - swipeStartRef.current.x;
      const dy = endY - swipeStartRef.current.y;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (dx > 0) {
          goPrev();
        } else {
          goNext();
        }
      }
    }
    swipeStartRef.current = null;
    panStartRef.current = null;
  };

  return (
    <div className="space-y-6">
      {shortcutAlert && (
        <div
          role="alert"
          className="rounded-xl border-2 border-[#B3261E] bg-[#FBE9C0] px-5 py-3.5 text-[17px] font-bold text-[#1A2B26]"
        >
          {shortcutAlert}
        </div>
      )}

      {/* Aviso de trazabilidad y límites técnicos sin exagerar */}
      <div className="rounded-xl border border-[#1F4036]/25 bg-[#FBE9C0]/65 px-4 py-3 text-[17px] leading-[1.6] text-[#1A2B26]">
        Los materiales se visualizan únicamente dentro de esta pantalla con
        marca de agua de tu correo ({userEmail}). Estas medidas frenan el uso
        casual y dejan trazabilidad, aunque no impiden una captura de pantalla,
        que también está prohibida.
      </div>

      {/* Buscador por título */}
      <div className="space-y-4">
        <div className="relative max-w-md">
          <label
            htmlFor="viewer-resource-search"
            className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
          >
            Buscar recurso por título
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-[#4A5A4E]"
              aria-hidden="true"
            />
            <input
              id="viewer-resource-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Escribí el nombre de un recurso"
              className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/35 bg-[#F8F4E4] py-2 pr-4 pl-11 text-[17px] text-[#1A2B26] placeholder:text-[#4A5A4E]"
            />
          </div>
        </div>
      </div>

      {/* Grilla de tarjetas protegidas */}
      {loading ? (
        <div className="rounded-2xl border border-[#1F4036]/20 bg-[#E6E8C8]/45 p-8 text-center text-[17px] text-[#1A2B26]">
          Cargando tus recursos habilitados...
        </div>
      ) : filteredResources.length === 0 ? (
        <div className="rounded-2xl border border-[#1F4036]/20 bg-[#E6E8C8]/45 p-8 text-center text-[17px] text-[#4A5A4E]">
          {resources.length === 0
            ? 'Todavía no hay láminas cargadas para mostrar en esta biblioteca.'
            : 'No hay recursos que coincidan con esa búsqueda.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredResources.map((res, idx) => (
            <article
              key={res.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#1F4036]/30 bg-[#F8F4E4] shadow-sm"
            >
              <button
                type="button"
                onClick={() => openViewerAt(idx)}
                onContextMenu={(e) => e.preventDefault()}
                className="group relative block w-full overflow-hidden bg-[#E6E8C8]/40 text-left select-none"
                aria-label={`Abrir ${res.titulo} a pantalla completa`}
              >
                <img
                  src={res.imagenBase64}
                  alt={res.titulo}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  className="pointer-events-none aspect-[3/4] w-full object-contain select-none"
                  style={{ WebkitUserSelect: 'none' }}
                />

                {/* Marca de agua diagonal con correo del usuario */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 select-none"
                  style={{
                    backgroundImage: watermarkBg,
                    backgroundRepeat: 'repeat',
                  }}
                />

                <span className="absolute right-3 bottom-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1F4036]/90 px-3 py-1.5 text-[15px] font-bold text-[#F8F4E4]">
                  <Maximize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Ampliar</span>
                </span>
              </button>

              <div className="flex flex-1 flex-col justify-between p-4">
                <h3 className="font-display text-[21px] font-bold leading-snug text-[#1F4036]">
                  {res.titulo}
                </h3>
              </div>
            </article>
          ))}
        </div>
      )}

      {pendingTitles.length > 0 && (
        <div className="rounded-xl border border-[#1F4036]/20 bg-[#E6E8C8]/45 p-5">
          <p className="text-[17px] font-bold text-[#1F4036]">
            Títulos habilitados pendientes de carga de lámina en biblioteca (
            {pendingTitles.length})
          </p>
          <p className="mt-1 text-[17px] text-[#4A5A4E]">
            {pendingTitles.join(' · ')}
          </p>
        </div>
      )}

      {/* Visor inmersivo a pantalla completa */}
      {activeResource && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Visor de recurso: ${activeResource.titulo}`}
          onContextMenu={(e) => e.preventDefault()}
          className="fixed inset-0 z-50 flex flex-col bg-[#1A2B26] text-[#F8F4E4] select-none"
        >
          {/* Barra superior */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#FBE9C0]/20 bg-[#1F4036] px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-display text-[20px] font-bold text-[#F8F4E4]">
                {activeResource.titulo}
              </p>
              <p className="text-[15px] text-[#FBE9C0]">
                {activeIndex + 1} de {filteredResources.length}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))))
                }
                aria-label="Alejar zoom"
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border border-[#FBE9C0]/40 bg-[#1A2B26] px-3 text-[#F8F4E4] hover:bg-[#5F6B31]"
              >
                <ZoomOut className="h-5 w-5" aria-hidden="true" />
              </button>

              <span className="min-w-[60px] text-center text-[17px] font-bold tabular-nums text-[#FBE9C0]">
                {Math.round(zoom * 100)}%
              </span>

              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.min(3.5, Number((z + 0.35).toFixed(2))))
                }
                aria-label="Acercar zoom"
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border border-[#FBE9C0]/40 bg-[#1A2B26] px-3 text-[#F8F4E4] hover:bg-[#5F6B31]"
              >
                <ZoomIn className="h-5 w-5" aria-hidden="true" />
              </button>

              {zoom > 1 && (
                <button
                  type="button"
                  onClick={resetZoomAndPan}
                  aria-label="Restablecer tamaño"
                  className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border border-[#FBE9C0]/40 bg-[#1A2B26] px-3 text-[#F8F4E4] hover:bg-[#5F6B31]"
                >
                  <RotateCcw className="h-5 w-5" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={closeViewer}
                aria-label="Cerrar visor"
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg bg-[#932741] px-4 text-[17px] font-bold text-white hover:bg-[#B4500F]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Lienzo interactivo táctil (pellizco y swipe) */}
          <div
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onContextMenu={(e) => e.preventDefault()}
            className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#F8F4E4] touch-none"
          >
            <div
              className="relative flex h-full w-full items-center justify-center p-4 transition-transform duration-150 ease-out"
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              }}
            >
              <img
                src={activeResource.imagenBase64}
                alt={activeResource.titulo}
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                className="pointer-events-none max-h-full max-w-full object-contain select-none"
                style={{ WebkitUserSelect: 'none' }}
              />
            </div>

            {/* Marca de agua fija diagonal por encima de la lámina */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 select-none"
              style={{
                backgroundImage: watermarkBg,
                backgroundRepeat: 'repeat',
              }}
            />

            {filteredResources.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Recurso anterior"
                  className="absolute top-1/2 left-3 z-10 inline-flex min-h-[48px] min-w-[48px] -translate-y-1/2 items-center justify-center rounded-full border border-[#FBE9C0] bg-[#1F4036]/90 text-[#F8F4E4] shadow-md hover:bg-[#1A2B26]"
                >
                  <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Recurso siguiente"
                  className="absolute top-1/2 right-3 z-10 inline-flex min-h-[48px] min-w-[48px] -translate-y-1/2 items-center justify-center rounded-full border border-[#FBE9C0] bg-[#1F4036]/90 text-[#F8F4E4] shadow-md hover:bg-[#1A2B26]"
                >
                  <ChevronRight className="h-6 w-6" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          <div className="border-t border-[#FBE9C0]/20 bg-[#1F4036] px-4 py-2.5 text-center text-[15px] text-[#FBE9C0]">
            Deslizá hacia los costados para cambiar de lámina o usá dos dedos
            para acercar.
          </div>
        </div>
      )}
    </div>
  );
};

import { useEffect, useState } from 'react';
import { FOTOS, MOSTRAR_ETIQUETA_IA } from '../data/datosNutricion';
import { USAR_FOTOS_NUEVAS } from '../config/flags';
import { FOTOS_VARIANTES_V7, VARIANTES_CON_FOTO_PROPIA_REQUERIDA } from '../data/fotosV7';

interface FotoPreparacionProps {
  codigo: string;
  nombre: string;
  // Descripción de la foto cuando difiere del nombre mostrado. Una foto de la preparación base no muestra la variante Sin TACC.
  altFoto?: string;
  compacta?: boolean;
  // Verdadero si se muestra la variante Sin TACC. Con una sustitución que cambia el aspecto del plato no se muestra la foto base.
  variante?: boolean;
}

export function FotoPreparacion({
  codigo,
  nombre,
  altFoto,
  compacta = false,
  variante = false,
}: FotoPreparacionProps) {
  const rutaVariante = USAR_FOTOS_NUEVAS && variante ? FOTOS_VARIANTES_V7[codigo] : undefined;
  const fotoDeVariantePendiente =
    USAR_FOTOS_NUEVAS && variante && !rutaVariante && VARIANTES_CON_FOTO_PROPIA_REQUERIDA.includes(codigo);
  const ruta = rutaVariante ?? (fotoDeVariantePendiente ? undefined : FOTOS[codigo]);
  const [errorCarga, setErrorCarga] = useState(false);

  useEffect(() => {
    setErrorCarga(false);
  }, [codigo, ruta]);

  if (ruta && !errorCarga) {
    // V7: USAR_FOTOS_NUEVAS
    return (
      <div className="w-full">
        <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#FBE9C0]/40">
          <img
            src={ruta}
            alt={(rutaVariante ? undefined : altFoto) ?? nombre}
            referrerPolicy="no-referrer"
            width={USAR_FOTOS_NUEVAS ? 800 : undefined}
            height={USAR_FOTOS_NUEVAS ? 600 : undefined}
            loading={USAR_FOTOS_NUEVAS && compacta ? 'lazy' : undefined}
            decoding={USAR_FOTOS_NUEVAS ? 'async' : undefined}
            onError={() => setErrorCarga(true)}
            className="h-full w-full object-cover"
          />
        </div>
        {MOSTRAR_ETIQUETA_IA && !compacta && (
          <p className="mt-1.5 text-xs leading-snug text-[#4A5A4E]">
            Imagen ilustrativa generada con IA
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex w-full flex-col items-center justify-center rounded-xl border-2 border-dotted border-[#5F6B31]/60 bg-[#FBE9C0]/35 px-3 text-center ${
        compacta ? 'aspect-[4/3] py-3' : 'aspect-[4/3] py-5'
      }`}
    >
      <span className="text-sm font-bold tracking-wide text-[#932741]">
        {fotoDeVariantePendiente ? 'Foto de la variante Sin TACC en preparación' : 'Foto no disponible'}
      </span>
      <span className="mt-1.5 line-clamp-2 text-sm leading-snug text-[#4A5A4E]">
        {nombre}
      </span>
    </div>
  );
}

// Fotografías de V7. Candidatas generadas con IA. Se muestran solo con USAR_FOTOS_NUEVAS en true.
// Archivos: public/assets/fotos/CODIGO.webp, 800 x 600 px, WebP, hasta 120 KB.
// El número de versión de la ruta evita que el navegador conserve una foto anterior al reemplazar un archivo.

export const VERSION_FOTOS_V7 = '10';

// Fotos revisadas visualmente contra la receta. Para sumar una foto nueva: copiar el archivo a public/assets/fotos,
// agregar su código acá y quitarlo de FOTOS_V7_A_REGENERAR.
export const CODIGOS_FOTOS_V7: readonly string[] = [
  'A1', 'A2', 'A3', 'A4', 'A4B', 'A5', 'A5B', 'A6', 'A7', 'A8',
  'A9', 'A9B', 'A10', 'A11', 'A12', 'A13', 'A14', 'A15', 'A16', 'C1',
  'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C9B', 'C10',
  'C11', 'C11B', 'C12', 'C12B', 'C13', 'C13B', 'C14', 'C15', 'C16', 'D1',
  'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12',
  'D13', 'D14', 'D15', 'D16', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6',
  'M7', 'M8', 'M9', 'M10', 'M11', 'M12', 'M13', 'M14', 'M15', 'M16',
];

// Fotos recibidas que no se muestran porque no coinciden con la receta o traen texto incrustado.
// Mientras estén en esta lista la preparación muestra el marcador de foto existente.
export const FOTOS_V7_A_REGENERAR: readonly string[] = [];

export const FOTOS_V7: Record<string, string> = Object.fromEntries(
  CODIGOS_FOTOS_V7.map((codigo) => [codigo, `/assets/fotos/${codigo}.webp?v=${VERSION_FOTOS_V7}`])
);

// Variantes Sin TACC cuya sustitución cambia el aspecto del plato. La foto de la preparación base mostraría un
// alimento con gluten (pan integral, avena) o un ingrediente que la variante no usa. Con la variante vigente
// no se muestra la foto base. Pueden volver a mostrar foto cuando exista una foto propia de la variante.
export const VARIANTES_CON_FOTO_PROPIA_REQUERIDA: readonly string[] = [
  'D3', 'D13', 'D15', 'A9', 'M1', 'M14', 'D4', 'D16', 'M16', 'M2',
];

// Fotos propias de variantes Sin TACC: public/assets/fotos/sin_tacc/CODIGO.webp. Se muestran con la variante vigente.
// Para sumar una foto de variante: copiar el archivo, agregar el código acá y subir VERSION_FOTOS_V7 si reemplaza uno existente.
export const CODIGOS_FOTOS_VARIANTES_V7: readonly string[] = ['A9', 'D13', 'D15', 'D16', 'D3', 'D4', 'M1', 'M14', 'M16', 'M2'];

export const FOTOS_VARIANTES_V7: Record<string, string> = Object.fromEntries(
  CODIGOS_FOTOS_VARIANTES_V7.map((codigo) => [codigo, `/assets/fotos/sin_tacc/${codigo}.webp?v=${VERSION_FOTOS_V7}`])
);

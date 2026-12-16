import type { IngredienteDetalle } from '../types';
import { MEDIDAS_CASERAS_P13 } from '../data/v6/medidasCaserasP13V6';

// Medidas caseras visibles (P13).
// Única fuente: MEDIDAS_CASERAS_P13, generada desde datos_v6/P13_medidas_caseras_consolidado.csv.
// La medida casera que traen los datos de ingredientes (campo medidaCasera) NO se usa en pantalla:
// era ambigua o repetía el gramaje, y las propuestas condicionadas quedan solo en auditoría.
// Solo se genera una entrada para las filas "Aprobada operativamente para visualización" (125 de 407).
// La medida se muestra únicamente si coinciden la clave (preparación, versión, alimento y estado)
// y el gramaje. Si falta algo, se muestra solo el gramaje.

function claveMedida(
  codigo: string,
  sinTacc: boolean,
  alimento: string,
  estado: string
): string {
  return `${codigo}|${sinTacc ? 'sin_tacc' : 'base'}|${alimento}|${estado}`;
}

const INDICE = new Map<string, (typeof MEDIDAS_CASERAS_P13)[number]>(
  MEDIDAS_CASERAS_P13.map((m) => [
    claveMedida(m.codigo, m.sinTacc, m.alimento, m.estado),
    m,
  ])
);

export function medidaCaseraVisible(
  codigo: string,
  usaVarianteSinTacc: boolean,
  ingrediente: Pick<
    IngredienteDetalle,
    'alimento' | 'estado' | 'cantidad' | 'unidad'
  >
): string {
  const medida = INDICE.get(
    claveMedida(
      codigo,
      usaVarianteSinTacc,
      ingrediente.alimento,
      ingrediente.estado
    )
  );
  if (!medida) return '';
  if (
    medida.cantidad !== ingrediente.cantidad ||
    medida.unidad !== ingrediente.unidad
  ) {
    return '';
  }
  return medida.medida;
}

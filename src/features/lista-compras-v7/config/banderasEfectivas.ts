import {
  MOSTRAR_CANTIDADES_EN_LISTA,
  MOSTRAR_ETIQUETAS_NUEVAS,
  USAR_CATALOGO_REVISION,
  USAR_VARIANTES_SIN_TACC,
} from './flags';

/*
 * Banderas que dependen de otras. Cada una vale solo si las banderas de las que depende también valen.
 * El código consulta estas constantes, no la combinación de banderas por separado, para que ninguna pantalla ni función quede a medias.
 *
 * - USAR_CATALOGO_REVISION: catálogo de 71 preparaciones y alimentos de V6. Es la base de las demás.
 * - USAR_VARIANTES_SIN_TACC: sus alimentos (por ejemplo Pan sin TACC) solo existen en el catálogo de revisión.
 * - MOSTRAR_ETIQUETAS_NUEVAS: las etiquetas nuevas se calculan sobre los ingredientes del catálogo de revisión.
 * - MOSTRAR_CANTIDADES_EN_LISTA: los totales salen de los ingredientes del catálogo de revisión.
 *
 * Con USAR_CATALOGO_REVISION apagada rigen las reglas heredadas de V5.1, sin importar las otras banderas.
 */
export const VARIANTES_SIN_TACC_EFECTIVAS =
  USAR_VARIANTES_SIN_TACC && USAR_CATALOGO_REVISION;

export const ETIQUETAS_NUEVAS_EFECTIVAS =
  MOSTRAR_ETIQUETAS_NUEVAS && USAR_CATALOGO_REVISION;

export const CANTIDADES_EN_LISTA_EFECTIVAS =
  MOSTRAR_CANTIDADES_EN_LISTA && USAR_CATALOGO_REVISION;

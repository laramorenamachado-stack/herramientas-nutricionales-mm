import type {
  CategoriaAlimento,
  Composicion,
  EstadoGluten,
  EtiquetaAlimento,
} from '../types';

/*
 * V6.1. Mis productos: productos que la persona carga a mano y guarda en este dispositivo.
 * - Los valores nutricionales son los que la persona escribe. La aplicación no los verifica ni los completa.
 * - Un dato que falta queda en null. Nunca se reemplaza por cero.
 * - La declaración Sin TACC es de la persona. La aplicación no la certifica.
 */

export const CLAVE_MIS_PRODUCTOS = 'mm-mis-productos';
export const PREFIJO_REFERENCIA_PRODUCTO = 'mp:';
export const ENLACE_LISTADO_ANMAT = 'https://www.argentina.gob.ar/anmat/alg';
export const MAX_PRODUCTOS = 200;
export const MAX_LARGO_NOMBRE = 60;
export const MAX_LARGO_MARCA = 40;

export type BaseNutricionalProducto = 'por100g' | 'por100ml' | 'porcion';
export type UnidadPorcion = 'g' | 'ml';
export type OrigenAnimalProducto =
  | 'ninguno'
  | 'carne'
  | 'pescado'
  | 'gelatina_animal'
  | 'no_se';
export type EstadoGlutenDeclarado =
  | 'contiene_gluten'
  | 'sin_gluten_declarado'
  | 'no_se';

export interface GlutenDeclarado {
  estado: EstadoGlutenDeclarado;
  // Declaración de la persona: revisó el sello oficial en el envase.
  selloOficial: boolean;
  // Declaración de la persona: encontró el producto en el listado oficial.
  listadoOficial: boolean;
}

export interface ProductoPersonal {
  id: string;
  nombre: string;
  marca?: string;
  categoria: CategoriaAlimento;
  base: BaseNutricionalProducto;
  // Solo con base 'porcion': peso o volumen de la porción a la que se refieren los valores.
  porcion?: { cantidad: number; unidad: UnidadPorcion };
  energia_kcal: number | null;
  proteinas_g: number | null;
  // V6.1.3. Carbohidratos del rótulo. Según el CAA (Capítulo V, Anexo II, Res. GMC 46/03, numeral 2.5) no incluyen la fibra alimentaria.
  hidratos_g: number | null;
  // V6.1.3. Fibra alimentaria del rótulo. Opcional. Los productos guardados antes de V6.1.3 no tienen este campo y se leen como sin dato.
  fibra_g?: number | null;
  grasas_g: number | null;
  origenAnimal: OrigenAnimalProducto;
  gluten: GlutenDeclarado;
  creadoEn: string;
  actualizadoEn: string;
}

export interface BorradorProducto {
  nombre: string;
  marca: string;
  categoria: CategoriaAlimento;
  base: BaseNutricionalProducto;
  porcionCantidad: string;
  porcionUnidad: UnidadPorcion;
  energia: string;
  proteinas: string;
  hidratos: string;
  // V6.1.3. Opcional. Ausente o vacío significa sin dato.
  fibra?: string;
  grasas: string;
  origenAnimal: OrigenAnimalProducto;
  gluten: GlutenDeclarado;
}

export const CATEGORIAS_PRODUCTO: CategoriaAlimento[] = [
  'Frutas y verduras',
  'Carnes y huevos',
  'Lácteos',
  'Cereales, papa y legumbres',
  'Grasas, frutos secos y semillas',
  'Otros',
];

export function borradorVacio(): BorradorProducto {
  return {
    nombre: '',
    marca: '',
    categoria: 'Otros',
    base: 'por100g',
    porcionCantidad: '',
    porcionUnidad: 'g',
    energia: '',
    proteinas: '',
    hidratos: '',
    fibra: '',
    grasas: '',
    origenAnimal: 'no_se',
    gluten: { estado: 'no_se', selloOficial: false, listadoOficial: false },
  };
}

const formatoNumero = (n: number): string => String(n).replace('.', ',');

export function borradorDesdeProducto(p: ProductoPersonal): BorradorProducto {
  const texto = (v: number | null) => (v === null ? '' : formatoNumero(v));
  return {
    nombre: p.nombre,
    marca: p.marca ?? '',
    categoria: p.categoria,
    base: p.base,
    porcionCantidad: p.porcion ? formatoNumero(p.porcion.cantidad) : '',
    porcionUnidad: p.porcion?.unidad ?? 'g',
    energia: texto(p.energia_kcal),
    proteinas: texto(p.proteinas_g),
    hidratos: texto(p.hidratos_g),
    fibra: texto(p.fibra_g ?? null),
    grasas: texto(p.grasas_g),
    origenAnimal: p.origenAnimal,
    gluten: { ...p.gluten },
  };
}

// Texto escrito por la persona. Vacío significa que el dato falta. Acepta coma o punto decimal.
export type NumeroInterpretado =
  | { ok: true; valor: number | null }
  | { ok: false; error: string };

export function interpretarNumero(texto: string): NumeroInterpretado {
  const limpio = texto.trim().replace(',', '.');
  if (limpio === '') return { ok: true, valor: null };
  if (!/^(\d+(\.\d+)?|\.\d+)$/.test(limpio)) {
    return { ok: false, error: 'Escribí un número mayor o igual a 0, con coma o punto decimal.' };
  }
  const valor = Number(limpio);
  if (!Number.isFinite(valor)) {
    return { ok: false, error: 'El número no es válido.' };
  }
  return { ok: true, valor };
}

export function normalizarNombre(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export type CampoProducto =
  | 'nombre'
  | 'marca'
  | 'porcion'
  | 'energia'
  | 'proteinas'
  | 'hidratos'
  | 'fibra'
  | 'grasas'
  | 'gluten';

export interface ResultadoValidacionProducto {
  errores: Partial<Record<CampoProducto, string>>;
  // Avisos que no impiden guardar.
  advertencias: string[];
  // Presente solo si no hay errores.
  producto?: Omit<ProductoPersonal, 'id' | 'creadoEn' | 'actualizadoEn'>;
}

export interface OpcionesValidacion {
  // Nombres de alimentos del catálogo, para no repetirlos.
  nombresCatalogo: ReadonlyArray<string>;
  productosExistentes: ReadonlyArray<ProductoPersonal>;
  // Producto que se está editando: su nombre actual no cuenta como repetido.
  idEnEdicion?: string;
}

// Tolerancia para la suma de macronutrientes y para la coherencia de energía.
const TOLERANCIA_MASA_G = 0.5;
const MAX_KCAL_POR_100 = 900;
const TOLERANCIA_ENERGIA = 0.3;

/*
 * Normaliza un valor de la tabla del envase a 100 g o 100 ml.
 * Para una porción multiplica por 100 y divide por el peso o volumen de la porción.
 */
export function valorPor100(
  valor: number | null,
  base: BaseNutricionalProducto,
  porcion?: { cantidad: number; unidad: UnidadPorcion }
): number | null {
  if (valor === null) return null;
  if (base !== 'porcion') return valor;
  if (!porcion || !(porcion.cantidad > 0)) return null;
  return (valor * 100) / porcion.cantidad;
}

export function unidadBaseProducto(p: Pick<ProductoPersonal, 'base' | 'porcion'>): UnidadPorcion {
  if (p.base === 'por100ml') return 'ml';
  if (p.base === 'porcion') return p.porcion?.unidad ?? 'g';
  return 'g';
}

export function validarBorradorProducto(
  borrador: BorradorProducto,
  opciones: OpcionesValidacion
): ResultadoValidacionProducto {
  const errores: ResultadoValidacionProducto['errores'] = {};
  const advertencias: string[] = [];

  const nombre = borrador.nombre.trim().replace(/\s+/g, ' ');
  if (nombre === '') {
    errores.nombre = 'Escribí el nombre del producto.';
  } else if (nombre.length > MAX_LARGO_NOMBRE) {
    errores.nombre = `El nombre puede tener hasta ${MAX_LARGO_NOMBRE} caracteres.`;
  } else {
    const clave = normalizarNombre(nombre);
    if (opciones.nombresCatalogo.some((n) => normalizarNombre(n) === clave)) {
      errores.nombre = 'Ese nombre ya existe en el catálogo. Usá la opción de buscar en el catálogo o escribí otro nombre.';
    } else if (
      opciones.productosExistentes.some(
        (p) => p.id !== opciones.idEnEdicion && normalizarNombre(p.nombre) === clave
      )
    ) {
      errores.nombre = 'Ya tenés un producto con ese nombre.';
    }
  }

  const marca = borrador.marca.trim().replace(/\s+/g, ' ');
  if (marca.length > MAX_LARGO_MARCA) {
    errores.marca = `La marca puede tener hasta ${MAX_LARGO_MARCA} caracteres.`;
  }

  let porcion: ProductoPersonal['porcion'];
  if (borrador.base === 'porcion') {
    const cantidad = interpretarNumero(borrador.porcionCantidad);
    if ('error' in cantidad) {
      errores.porcion = cantidad.error;
    } else if (cantidad.valor === null || cantidad.valor <= 0) {
      errores.porcion = 'Escribí el peso o el volumen de la porción, mayor que 0.';
    } else if (cantidad.valor > 5000) {
      errores.porcion = 'La porción no puede superar 5000.';
    } else {
      porcion = { cantidad: cantidad.valor, unidad: borrador.porcionUnidad };
    }
  }

  const campos: Array<[CampoProducto, string, string]> = [
    ['energia', borrador.energia, 'energía'],
    ['proteinas', borrador.proteinas, 'proteínas'],
    ['hidratos', borrador.hidratos, 'hidratos de carbono'],
    ['fibra', borrador.fibra ?? '', 'fibra alimentaria'],
    ['grasas', borrador.grasas, 'grasas totales'],
  ];
  const valores: Record<string, number | null> = {};
  for (const [campo, texto] of campos) {
    const r = interpretarNumero(texto);
    if ('error' in r) {
      errores[campo] = r.error;
    } else {
      valores[campo] = r.valor;
    }
  }

  const g = borrador.gluten;
  if (g.estado !== 'sin_gluten_declarado' && (g.selloOficial || g.listadoOficial)) {
    // Las casillas solo tienen sentido con la declaración Sin TACC.
    errores.gluten = 'Las casillas del sello y del listado corresponden solo a «Sin TACC según mi verificación».';
  }

  if (Object.keys(errores).length === 0) {
    const normalizar = (v: number | null) => valorPor100(v, borrador.base, porcion);
    const e100 = normalizar(valores.energia);
    const p100 = normalizar(valores.proteinas);
    const h100 = normalizar(valores.hidratos);
    const f100 = normalizar(valores.fibra ?? null);
    const g100 = normalizar(valores.grasas);

    if (e100 !== null && e100 > MAX_KCAL_POR_100) {
      errores.energia = 'La energía supera 900 kcal por 100 g o 100 ml. Revisá el dato y la base elegida.';
    }
    // Los carbohidratos del rótulo no incluyen la fibra: los cuatro valores son partes distintas del mismo producto.
    const masa = (p100 ?? 0) + (h100 ?? 0) + (f100 ?? 0) + (g100 ?? 0);
    if (masa > 100 + TOLERANCIA_MASA_G) {
      const campoExcedido: CampoProducto = 'grasas';
      errores[campoExcedido] =
        'La suma de proteínas, hidratos, fibra y grasas supera 100 g por 100 g o 100 ml. Revisá los datos y la base elegida.';
    }

    if (
      Object.keys(errores).length === 0 &&
      e100 !== null &&
      p100 !== null &&
      h100 !== null &&
      g100 !== null
    ) {
      const estimada = 4 * p100 + 4 * h100 + 9 * g100;
      if (estimada > 0 && Math.abs(e100 - estimada) / estimada > TOLERANCIA_ENERGIA) {
        advertencias.push(
          'La energía no coincide con lo que suman los macronutrientes. Puede deberse a fibra o edulcorantes. Revisá que copiaste bien el rótulo.'
        );
      }
    }
    if (e100 === null && p100 === null && h100 === null && g100 === null) {
      advertencias.push(
        'No cargaste valores nutricionales. El producto se puede usar, pero la preparación queda sin datos de ese ingrediente.'
      );
    } else if (e100 === null || p100 === null || h100 === null || g100 === null) {
      advertencias.push(
        'Faltan algunos valores. No se reemplazan por cero: la preparación mostrará solo lo que tenga dato.'
      );
    }
  }

  if (Object.keys(errores).length > 0) return { errores, advertencias };

  const confirmadoSinTACC =
    g.estado === 'sin_gluten_declarado' && g.selloOficial && g.listadoOficial;
  if (g.estado === 'sin_gluten_declarado' && !confirmadoSinTACC) {
    advertencias.push(
      'Sin marcar el sello y el listado, el producto se trata como «requiere verificación» y no como Sin TACC.'
    );
  }

  return {
    errores,
    advertencias,
    producto: {
      nombre,
      ...(marca !== '' ? { marca } : {}),
      categoria: borrador.categoria,
      base: borrador.base,
      ...(porcion ? { porcion } : {}),
      energia_kcal: valores.energia ?? null,
      proteinas_g: valores.proteinas ?? null,
      hidratos_g: valores.hidratos ?? null,
      ...(valores.fibra !== null && valores.fibra !== undefined ? { fibra_g: valores.fibra } : {}),
      grasas_g: valores.grasas ?? null,
      origenAnimal: borrador.origenAnimal,
      gluten: {
        estado: g.estado,
        selloOficial: g.estado === 'sin_gluten_declarado' ? g.selloOficial : false,
        listadoOficial: g.estado === 'sin_gluten_declarado' ? g.listadoOficial : false,
      },
    },
  };
}

// Identificador estable y único dentro del dispositivo.
export function generarIdProducto(
  existentes: ReadonlyArray<Pick<ProductoPersonal, 'id'>>,
  ahora: Date = new Date()
): string {
  const usados = new Set(existentes.map((p) => p.id));
  const base = `p${ahora.getTime().toString(36)}`;
  let id = base;
  let n = 1;
  while (usados.has(id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  return id;
}

export function agregarProducto(
  productos: ReadonlyArray<ProductoPersonal>,
  datos: NonNullable<ResultadoValidacionProducto['producto']>,
  ahora: Date = new Date()
): ProductoPersonal[] {
  const marca = ahora.toISOString();
  return [
    ...productos,
    { ...datos, id: generarIdProducto(productos, ahora), creadoEn: marca, actualizadoEn: marca },
  ];
}

export function editarProducto(
  productos: ReadonlyArray<ProductoPersonal>,
  id: string,
  datos: NonNullable<ResultadoValidacionProducto['producto']>,
  ahora: Date = new Date()
): ProductoPersonal[] {
  return productos.map((p) =>
    p.id === id
      ? { ...datos, id: p.id, creadoEn: p.creadoEn, actualizadoEn: ahora.toISOString() }
      : p
  );
}

export function eliminarProducto(
  productos: ReadonlyArray<ProductoPersonal>,
  id: string
): ProductoPersonal[] {
  return productos.filter((p) => p.id !== id);
}

export function buscarProducto(
  productos: ReadonlyArray<ProductoPersonal>,
  id: string
): ProductoPersonal | undefined {
  return productos.find((p) => p.id === id);
}

export function referenciaDeProducto(id: string): string {
  return `${PREFIJO_REFERENCIA_PRODUCTO}${id}`;
}

// Etiqueta con la que el producto se muestra y se guarda en la lista de compras: nombre y, si hay, marca.
export function nombreVisibleProducto(p: Pick<ProductoPersonal, 'nombre' | 'marca'>): string {
  return p.nombre;
}

function hidratosDeProducto(
  rotulo: number | null,
  fibra: number | null
): Pick<
  Composicion,
  'hidratos_g' | 'hidratosTotales_g' | 'hidratosDisponibles_g' | 'fibra_g' | 'hidratosRotulo_g' | 'hidratosEstado'
> {
  if (rotulo !== null && fibra !== null) {
    const totales = Math.round((rotulo + fibra) * 1e6) / 1e6;
    return {
      hidratos_g: totales,
      hidratosTotales_g: totales,
      hidratosDisponibles_g: rotulo,
      fibra_g: fibra,
      hidratosRotulo_g: rotulo,
      hidratosEstado: 'completo',
    };
  }
  return {
    hidratos_g: null,
    hidratosTotales_g: null,
    hidratosDisponibles_g: null,
    fibra_g: fibra,
    hidratosRotulo_g: rotulo,
    hidratosEstado: rotulo !== null ? 'rotulo_carbohidratos' : 'pendiente',
  };
}

/*
 * Composición normalizada a 100 g o 100 ml, con el mismo formato que el catálogo.
 * Un valor que falta queda en null.
 */
export function composicionDeProducto(p: ProductoPersonal): Composicion {
  const por100 = (v: number | null) => {
    const r = valorPor100(v, p.base, p.porcion);
    return r === null ? null : Math.round(r * 1e6) / 1e6;
  };
  const unidad = unidadBaseProducto(p);
  return {
    alimento: p.nombre,
    referencia: referenciaDeProducto(p.id),
    base: unidad === 'ml' ? 'por100ml' : 'por100g',
    energia_kcal: por100(p.energia_kcal),
    proteinas_g: por100(p.proteinas_g),
    // V6.1.3. El rótulo declara carbohidratos sin fibra (CAA, Capítulo V, Anexo II, Res. GMC 46/03, numerales 2.5 y 3.3.3).
    // Los hidratos totales existen solo si la persona cargó también la fibra del mismo rótulo: totales = carbohidratos + fibra.
    // Sin fibra, el valor del rótulo se guarda aparte y no entra al total ni al gráfico. Nunca se supone fibra cero.
    ...hidratosDeProducto(por100(p.hidratos_g), por100(p.fibra_g ?? null)),
    grasas_g: por100(p.grasas_g),
    fuente: 'Valores escritos por la persona. La aplicación no los verifica.',
    fuenteCorta: 'Mis productos',
    estado: 'no_aplica',
    tipoReferencia: 'declarada_por_usuario',
    revisada: false,
  };
}

export function composicionesDeProductos(
  productos: ReadonlyArray<ProductoPersonal>
): Record<string, Composicion> {
  const resultado: Record<string, Composicion> = {};
  for (const p of productos) {
    resultado[referenciaDeProducto(p.id)] = composicionDeProducto(p);
  }
  return resultado;
}

export function etiquetasDeProducto(p: ProductoPersonal): EtiquetaAlimento[] {
  const etiquetas: EtiquetaAlimento[] = [];
  if (p.origenAnimal === 'carne') etiquetas.push('carne');
  if (p.origenAnimal === 'pescado') etiquetas.push('pescado');
  if (p.origenAnimal === 'gelatina_animal') etiquetas.push('gelatina_animal');
  if (p.gluten.estado === 'contiene_gluten') etiquetas.push('gluten');
  return etiquetas;
}

export interface EstadoGlutenProducto {
  estado: EstadoGluten;
  // El estado «natural» sale solo de la declaración de la persona.
  basadoEnDeclaracion: boolean;
}

export function estadoGlutenDeProducto(p: ProductoPersonal): EstadoGlutenProducto {
  if (p.gluten.estado === 'contiene_gluten') {
    return { estado: 'contiene_gluten', basadoEnDeclaracion: false };
  }
  if (
    p.gluten.estado === 'sin_gluten_declarado' &&
    p.gluten.selloOficial &&
    p.gluten.listadoOficial
  ) {
    return { estado: 'natural', basadoEnDeclaracion: true };
  }
  return { estado: 'requiere_verificacion', basadoEnDeclaracion: false };
}

// ¿Se puede saber si el producto es vegetariano? Con origen animal desconocido, no.
export function origenAnimalDesconocido(p: ProductoPersonal): boolean {
  return p.origenAnimal === 'no_se';
}

/*
 * Validadores para el almacenamiento. Aceptan solo lo que la aplicación escribió.
 * Un registro con un campo fuera de rango invalida el conjunto, y useLocalStorageState lo guarda como respaldo.
 */
const ESTADOS_GLUTEN_DECLARADO: EstadoGlutenDeclarado[] = [
  'contiene_gluten',
  'sin_gluten_declarado',
  'no_se',
];
const ORIGENES_ANIMAL: OrigenAnimalProducto[] = [
  'ninguno',
  'carne',
  'pescado',
  'gelatina_animal',
  'no_se',
];

const esNumeroNoNegativoONulo = (v: unknown): v is number | null =>
  v === null || (typeof v === 'number' && Number.isFinite(v) && v >= 0);

export function esProductoPersonalValido(valor: unknown): valor is ProductoPersonal {
  if (typeof valor !== 'object' || valor === null) return false;
  const p = valor as Record<string, unknown>;
  if (typeof p.id !== 'string' || p.id === '') return false;
  if (typeof p.nombre !== 'string' || p.nombre.trim() === '' || p.nombre.length > MAX_LARGO_NOMBRE) return false;
  if (p.marca !== undefined && (typeof p.marca !== 'string' || p.marca.length > MAX_LARGO_MARCA)) return false;
  if (!CATEGORIAS_PRODUCTO.includes(p.categoria as CategoriaAlimento)) return false;
  if (p.base !== 'por100g' && p.base !== 'por100ml' && p.base !== 'porcion') return false;
  if (p.base === 'porcion') {
    const por = p.porcion as Record<string, unknown> | undefined;
    if (
      typeof por !== 'object' ||
      por === null ||
      typeof por.cantidad !== 'number' ||
      !Number.isFinite(por.cantidad) ||
      por.cantidad <= 0 ||
      (por.unidad !== 'g' && por.unidad !== 'ml')
    ) {
      return false;
    }
  } else if (p.porcion !== undefined) {
    return false;
  }
  if (
    !esNumeroNoNegativoONulo(p.energia_kcal) ||
    !esNumeroNoNegativoONulo(p.proteinas_g) ||
    !esNumeroNoNegativoONulo(p.hidratos_g) ||
    (p.fibra_g !== undefined && !esNumeroNoNegativoONulo(p.fibra_g)) ||
    !esNumeroNoNegativoONulo(p.grasas_g)
  ) {
    return false;
  }
  if (!ORIGENES_ANIMAL.includes(p.origenAnimal as OrigenAnimalProducto)) return false;
  const g = p.gluten as Record<string, unknown> | undefined;
  if (
    typeof g !== 'object' ||
    g === null ||
    !ESTADOS_GLUTEN_DECLARADO.includes(g.estado as EstadoGlutenDeclarado) ||
    typeof g.selloOficial !== 'boolean' ||
    typeof g.listadoOficial !== 'boolean'
  ) {
    return false;
  }
  return typeof p.creadoEn === 'string' && typeof p.actualizadoEn === 'string';
}

export function esProductosPersonalesValido(valor: unknown): valor is ProductoPersonal[] {
  if (!Array.isArray(valor) || valor.length > MAX_PRODUCTOS) return false;
  if (!valor.every(esProductoPersonalValido)) return false;
  const ids = new Set(valor.map((p) => p.id));
  const nombres = new Set(valor.map((p) => normalizarNombre(p.nombre)));
  return ids.size === valor.length && nombres.size === valor.length;
}

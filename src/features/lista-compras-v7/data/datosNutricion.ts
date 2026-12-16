import { ETIQUETAS_NUEVAS_EFECTIVAS } from '../config/banderasEfectivas';
import { USAR_CATALOGO_REVISION, USAR_FOTOS_NUEVAS } from '../config/flags';
import { FOTOS_V7 } from './fotosV7';
import { evaluarPreparacion } from '../lib/etiquetas';
import { resolverVariante } from '../lib/variantes';
import { etiquetasDeProducto, type ProductoPersonal } from '../lib/misProductos';
import {
  aplicarSustitucionesANombres,
  type ContextoPersonalizacion,
} from '../lib/personalizacion';
import type {
  Alimento,
  AlimentoResuelto,
  CategoriaAlimento,
  Comida,
  Enfoque,
  Preparacion,
  RecetaDetalle,
} from '../types';
import { ALIMENTOS_NUEVOS, RENOMBRES } from './v6/alimentosV6';
import {
  VARIANTES_SIN_TACC_HABILITADAS,
  obtenerVariantesActivas,
} from './variantes';

// Sigue en false: quedan verificaciones comerciales pendientes. Ya no controla ningún texto visible para la persona.
export const ALIMENTOS_REVISADOS = false;
export const MOSTRAR_ETIQUETA_IA = false;

export const TEXTO_PORCION =
  'Cantidades para 1 persona [COMPLETAR] confirmar para cada receta';

// Fotos de V6. Se conservan para volver atrás apagando USAR_FOTOS_NUEVAS. Retirarlas cuando V7 quede aprobada.
const FOTOS_V6: Record<string, string> = {
  D1: '/assets/aistudio/foto-D1_e16fe718.webp',
  D2: '/assets/aistudio/foto-D2_c1e9b408.webp',
  D3: '/assets/aistudio/foto-D3_ff3a4ad5.webp',
  D4: '/assets/aistudio/foto-D4_ff01aa7a.webp',
  A5: '/assets/aistudio/foto-A5_42a51ecf.webp',
  A7: '/assets/aistudio/foto-A7_75f48ee6.webp',
  A8: '/assets/aistudio/foto-A8_f0b10ece.webp',
  M1: '/assets/aistudio/foto-M1_894c539b.webp',
  M2: '/assets/aistudio/foto-M2_2d7b8e90.webp',
  C5: '/assets/aistudio/foto-C5_df79e374.webp',
  C6: '/assets/aistudio/foto-C6_d84f9515.webp',
  C14: '/assets/aistudio/foto-C14_fb6b01a1.webp',
};

export const FOTOS: Record<string, string> = USAR_FOTOS_NUEVAS ? FOTOS_V7 : FOTOS_V6;

export const CATEGORIAS_ORDEN: CategoriaAlimento[] = [
  'Frutas y verduras',
  'Carnes y huevos',
  'Lácteos',
  'Cereales, papa y legumbres',
  'Grasas, frutos secos y semillas',
  'Otros',
];

export const COMIDAS_ORDEN: Comida[] = [
  'Desayuno',
  'Almuerzo',
  'Merienda',
  'Cena',
];

export const ENFOQUES_DISPONIBLES: Enfoque[] = [
  'Vegetariano',
  'Sin TACC',
  'Proteico',
];

export const ALIMENTOS: Alimento[] = [
  // Frutas y verduras
  { nombre: 'Espinaca', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Frutas frescas', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Banana', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Frutilla', categoria: 'Frutas y verduras', etiquetas: [] },
  {
    nombre: 'Palta',
    categoria: 'Frutas y verduras',
    etiquetas: [],
    clasificacion: 'Fruta de predominio lipídico',
  },
  { nombre: 'Tomate', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Tomates cherry', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Hojas verdes', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Lechuga', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Zanahoria', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Cebolla', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Morrón', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Brócoli', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Zucchini', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Zapallito', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Acelga', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Champiñones', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Calabaza', categoria: 'Frutas y verduras', etiquetas: [] },
  {
    nombre: 'Verduras',
    categoria: 'Frutas y verduras',
    etiquetas: [],
    completarCuales: true,
  },
  { nombre: 'Berenjena', categoria: 'Frutas y verduras', etiquetas: [] },
  { nombre: 'Remolacha', categoria: 'Frutas y verduras', etiquetas: [] },
  {
    nombre: 'Verduras para asar',
    categoria: 'Frutas y verduras',
    etiquetas: [],
    completarCuales: true,
  },

  // Carnes y huevos
  { nombre: 'Huevo', categoria: 'Carnes y huevos', etiquetas: [] },
  { nombre: 'Pollo', categoria: 'Carnes y huevos', etiquetas: ['carne'] },
  {
    nombre: 'Pollo o pavo',
    categoria: 'Carnes y huevos',
    etiquetas: ['carne'],
  },
  {
    nombre: 'Pechuga de pollo',
    categoria: 'Carnes y huevos',
    etiquetas: ['carne'],
  },
  {
    nombre: 'Carne vacuna (bife)',
    categoria: 'Carnes y huevos',
    etiquetas: ['carne'],
  },
  {
    nombre: 'Carne picada',
    categoria: 'Carnes y huevos',
    etiquetas: ['carne'],
  },
  { nombre: 'Lomito', categoria: 'Carnes y huevos', etiquetas: ['carne'] },
  { nombre: 'Pescado', categoria: 'Carnes y huevos', etiquetas: ['pescado'] },
  { nombre: 'Atún', categoria: 'Carnes y huevos', etiquetas: ['pescado'] },

  // Lácteos
  { nombre: 'Yogur griego', categoria: 'Lácteos', etiquetas: [] },
  { nombre: 'Leche', categoria: 'Lácteos', etiquetas: [] },
  { nombre: 'Leche descremada', categoria: 'Lácteos', etiquetas: [] },
  { nombre: 'Leche en polvo', categoria: 'Lácteos', etiquetas: [] },
  { nombre: 'Queso Port Salut', categoria: 'Lácteos', etiquetas: [] },
  { nombre: 'Queso', categoria: 'Lácteos', etiquetas: [] },
  { nombre: 'Queso fresco', categoria: 'Lácteos', etiquetas: [] },
  { nombre: 'Ricota', categoria: 'Lácteos', etiquetas: [] },

  // Cereales, papa y legumbres
  {
    nombre: 'Fajita',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: ['gluten'],
  },
  {
    nombre: 'Pan integral',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: ['gluten'],
  },
  {
    nombre: 'Pan',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: ['gluten'],
  },
  {
    nombre: 'Harina de avena',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: ['gluten'],
  },
  {
    nombre: 'Avena',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: ['gluten'],
  },
  {
    nombre: 'Granola',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: ['gluten'],
  },
  {
    nombre: 'Masa de pizza integral',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: ['gluten'],
  },
  {
    nombre: 'Masa de tarta',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: ['gluten'],
  },
  {
    nombre: 'Tacos integrales',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: ['gluten'],
  },
  {
    nombre: 'Arroz integral',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: [],
  },
  { nombre: 'Arroz', categoria: 'Cereales, papa y legumbres', etiquetas: [] },
  {
    nombre: 'Fideos de arroz',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: [],
  },
  { nombre: 'Quinoa', categoria: 'Cereales, papa y legumbres', etiquetas: [] },
  { nombre: 'Papa', categoria: 'Cereales, papa y legumbres', etiquetas: [] },
  { nombre: 'Choclo', categoria: 'Cereales, papa y legumbres', etiquetas: [] },
  { nombre: 'Lentejas', categoria: 'Cereales, papa y legumbres', etiquetas: [] },
  {
    nombre: 'Garbanzos',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: [],
  },
  {
    nombre: 'Porotos colorados',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: [],
  },
  {
    nombre: 'Legumbres',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: [],
    completarCuales: true,
  },
  {
    nombre: 'Soja texturizada',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: [],
  },
  {
    nombre: 'Tofu',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: [],
    clasificacion: 'Legumbres y derivados de soja',
  },
  {
    nombre: 'Premezcla sin TACC',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: [],
  },
  {
    nombre: 'Granola sin TACC',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: [],
  },
  {
    nombre: 'Avena sin TACC',
    categoria: 'Cereales, papa y legumbres',
    etiquetas: [],
  },

  // Grasas, frutos secos y semillas
  {
    nombre: 'Coco rallado',
    categoria: 'Grasas, frutos secos y semillas',
    etiquetas: [],
    clasificacion: 'Fruta de predominio lipídico desecada',
  },
  {
    nombre: 'Pasta de maní sin azúcar',
    categoria: 'Grasas, frutos secos y semillas',
    etiquetas: [],
  },
  {
    nombre: 'Pasta de maní sin azúcar o frutos secos',
    categoria: 'Grasas, frutos secos y semillas',
    etiquetas: [],
  },
  {
    nombre: 'Aceitunas',
    categoria: 'Grasas, frutos secos y semillas',
    etiquetas: [],
    clasificacion: 'Fruta de predominio lipídico',
  },

  // Otros
  { nombre: 'Salsa de tomate', categoria: 'Otros', etiquetas: [] },
];

export const SUSTITUTOS_SIN_TACC: Record<string, string> = {
  'Fajita': 'Premezcla sin TACC',
  'Pan integral': 'Premezcla sin TACC',
  'Pan': 'Premezcla sin TACC',
  'Harina de avena': 'Premezcla sin TACC',
  'Masa de pizza integral': 'Premezcla sin TACC',
  'Masa de tarta': 'Premezcla sin TACC',
  'Granola': 'Granola sin TACC',
  'Avena': 'Avena sin TACC',
};

export const PREPARACIONES: Preparacion[] = [
  // Desayuno (4)
  {
    codigo: 'D1',
    comida: 'Desayuno',
    nombre: 'Wrap relleno de huevo, queso y espinaca',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Fajita', 'Huevo', 'Queso Port Salut', 'Espinaca'],
  },
  {
    codigo: 'D2',
    comida: 'Desayuno',
    nombre: 'Bowl de yogur con granola',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Yogur griego', 'Granola', 'Leche en polvo', 'Frutas frescas'],
  },
  {
    codigo: 'D3',
    comida: 'Desayuno',
    nombre: 'Tostadas de pan integral con ricota, espinaca y huevo',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Pan integral', 'Ricota', 'Espinaca', 'Huevo'],
  },
  {
    codigo: 'D4',
    comida: 'Desayuno',
    nombre: 'Panqueques de avena, banana y mantequilla de maní',
    marcas: ['proteico', 'sinTACC'],
    alimentos: [
      'Harina de avena',
      'Huevo',
      'Leche',
      'Yogur griego',
      'Pasta de maní sin azúcar o frutos secos',
      'Banana',
      'Frutas frescas',
    ],
  },

  // Almuerzo (14)
  {
    codigo: 'A1',
    comida: 'Almuerzo',
    nombre:
      'Medallones de lentejas con queso, con ensalada de hojas verdes, tomate y zanahoria',
    marcas: ['sinTACC'],
    alimentos: ['Lentejas', 'Queso', 'Hojas verdes', 'Tomate', 'Zanahoria'],
  },
  {
    codigo: 'A2',
    comida: 'Almuerzo',
    nombre: 'Fideos de arroz salteados con tofu, brócoli, zanahoria y cebolla',
    marcas: [],
    alimentos: ['Fideos de arroz', 'Tofu', 'Brócoli', 'Zanahoria', 'Cebolla'],
  },
  {
    codigo: 'A3',
    comida: 'Almuerzo',
    nombre:
      'Tacos integrales rellenos de porotos colorados con cebolla, morrón y zanahoria',
    marcas: [],
    alimentos: [
      'Tacos integrales',
      'Porotos colorados',
      'Cebolla',
      'Morrón',
      'Zanahoria',
    ],
  },
  {
    codigo: 'A4',
    comida: 'Almuerzo',
    nombre: 'Arroz integral con atún, huevo duro, zanahoria, cebolla y morrón',
    marcas: ['sinTACC'],
    alimentos: [
      'Arroz integral',
      'Atún',
      'Huevo',
      'Zanahoria',
      'Cebolla',
      'Morrón',
    ],
  },
  {
    codigo: 'A5',
    comida: 'Almuerzo',
    nombre: 'Bife de carne con ensalada de lechuga, tomate y zanahoria',
    marcas: ['sinTACC'],
    alimentos: ['Carne vacuna (bife)', 'Lechuga', 'Tomate', 'Zanahoria'],
  },
  {
    codigo: 'A6',
    comida: 'Almuerzo',
    nombre: 'Wok de fideos de arroz con tofu, brócoli, morrón y cebolla',
    marcas: ['sinTACC'],
    alimentos: ['Fideos de arroz', 'Tofu', 'Brócoli', 'Morrón', 'Cebolla'],
  },
  {
    codigo: 'A7',
    comida: 'Almuerzo',
    nombre: 'Pescado al horno con ensalada de verduras grilladas',
    marcas: ['proteico'],
    alimentos: ['Pescado', 'Zucchini', 'Morrón', 'Berenjena'],
  },
  {
    codigo: 'A8',
    comida: 'Almuerzo',
    nombre:
      'Pizza de masa integral con pollo desmenuzado, salsa de tomate y queso',
    marcas: ['proteico'],
    alimentos: ['Masa de pizza integral', 'Pollo', 'Salsa de tomate', 'Queso'],
  },
  {
    codigo: 'A9',
    comida: 'Almuerzo',
    nombre: 'Revuelto de zapallitos con queso y dos rodajas de pan integral',
    marcas: ['proteico'],
    alimentos: ['Zapallito', 'Queso', 'Pan integral'],
  },
  {
    codigo: 'A10',
    comida: 'Almuerzo',
    nombre: 'Tarta de ricota y acelga con ensalada verde',
    marcas: ['proteico'],
    alimentos: ['Masa de tarta', 'Ricota', 'Acelga', 'Hojas verdes'],
  },
  {
    codigo: 'A11',
    comida: 'Almuerzo',
    nombre: 'Tofu salteado con quinoa, brócoli y zanahoria',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Tofu', 'Quinoa', 'Brócoli', 'Zanahoria'],
  },
  {
    codigo: 'A12',
    comida: 'Almuerzo',
    nombre: 'Ensalada tibia de garbanzos con huevo duro, tomate y hojas verdes',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Garbanzos', 'Huevo', 'Tomate', 'Hojas verdes'],
  },
  {
    codigo: 'A13',
    comida: 'Almuerzo',
    nombre:
      'Tortilla de papa y zucchini con queso y ensalada de lechuga y tomate',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Papa', 'Zucchini', 'Huevo', 'Queso', 'Lechuga', 'Tomate'],
  },
  {
    codigo: 'A14',
    comida: 'Almuerzo',
    nombre: 'Bowl de quinoa con porotos colorados, huevo duro, choclo y palta',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Quinoa', 'Porotos colorados', 'Huevo', 'Choclo', 'Palta'],
  },

  // Merienda (6)
  {
    codigo: 'M1',
    comida: 'Merienda',
    nombre: 'Sándwich de pollo con queso, palta y tomate',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Pan', 'Pollo o pavo', 'Queso Port Salut', 'Palta', 'Tomate'],
  },
  {
    codigo: 'M2',
    comida: 'Merienda',
    nombre: 'Porridge de avena con frutillas y coco rallado',
    marcas: ['proteico', 'sinTACC'],
    alimentos: [
      'Avena',
      'Leche en polvo',
      'Leche descremada',
      'Pasta de maní sin azúcar',
      'Frutilla',
      'Coco rallado',
    ],
  },
  {
    codigo: 'M3',
    comida: 'Merienda',
    nombre: 'Omelet de jamón, queso, tomate y palta',
    marcas: ['proteico'],
    alimentos: ['Huevo', 'Lomito', 'Palta', 'Tomate', 'Queso Port Salut'],
  },
  {
    codigo: 'M4',
    comida: 'Merienda',
    nombre: 'Yogur griego con frutas frescas y pasta de maní',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Yogur griego', 'Frutilla', 'Pasta de maní sin azúcar'],
  },
  {
    codigo: 'M5',
    comida: 'Merienda',
    nombre: 'Ensalada de huevo duro, queso fresco, tomates cherry y remolacha',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Huevo', 'Queso fresco', 'Tomates cherry', 'Remolacha'],
  },
  {
    codigo: 'M6',
    comida: 'Merienda',
    nombre: 'Tostadas de pan sin TACC con ricota y tomate',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Premezcla sin TACC', 'Ricota', 'Tomate'],
  },

  // Cena (15)
  {
    codigo: 'C1',
    comida: 'Cena',
    nombre: 'Omelet de huevo con espinaca, champiñones, zanahoria y cebolla',
    marcas: ['sinTACC'],
    alimentos: ['Huevo', 'Espinaca', 'Champiñones', 'Zanahoria', 'Cebolla'],
  },
  {
    codigo: 'C2',
    comida: 'Cena',
    nombre:
      'Bowl de arroz integral con tofu salteado, brócoli, zanahoria y zucchini',
    marcas: [],
    alimentos: ['Arroz integral', 'Tofu', 'Brócoli', 'Zanahoria', 'Zucchini'],
  },
  {
    codigo: 'C3',
    comida: 'Cena',
    nombre: 'Tarta de verduras con queso gratinado y tomates cherry',
    marcas: ['sinTACC'],
    alimentos: ['Masa de tarta', 'Verduras', 'Queso', 'Tomates cherry'],
  },
  {
    codigo: 'C4',
    comida: 'Cena',
    nombre:
      'Albóndigas de carne picada con arroz, zanahoria, zucchini y salsa de tomate',
    marcas: ['sinTACC'],
    alimentos: [
      'Carne picada',
      'Arroz',
      'Zanahoria',
      'Zucchini',
      'Salsa de tomate',
    ],
  },
  {
    codigo: 'C5',
    comida: 'Cena',
    nombre: 'Pechuga de pollo grillé con puré mixto de papa y calabaza',
    marcas: ['sinTACC'],
    alimentos: ['Pechuga de pollo', 'Papa', 'Calabaza'],
  },
  {
    codigo: 'C6',
    comida: 'Cena',
    nombre: 'Garbanzos salteados con cebolla, papas y brócoli al horno',
    marcas: ['sinTACC'],
    alimentos: ['Garbanzos', 'Cebolla', 'Papa', 'Brócoli'],
  },
  {
    codigo: 'C7',
    comida: 'Cena',
    nombre: 'Pizza con masa sin TACC, queso, tomate y aceitunas',
    marcas: ['sinTACC'],
    alimentos: ['Premezcla sin TACC', 'Queso', 'Tomate', 'Aceitunas'],
  },
  {
    codigo: 'C8',
    comida: 'Cena',
    nombre: 'Omelette de dos huevos con queso fresco y rodajas de tomate',
    marcas: ['proteico'],
    alimentos: ['Huevo', 'Queso fresco', 'Tomate'],
  },
  {
    codigo: 'C9',
    comida: 'Cena',
    nombre:
      'Ensalada de pollo desmenuzado con quinoa, arroz, queso en cubos y verduras asadas',
    marcas: ['proteico'],
    alimentos: ['Pollo', 'Quinoa', 'Arroz', 'Queso', 'Verduras para asar'],
  },
  {
    codigo: 'C10',
    comida: 'Cena',
    nombre:
      'Ensalada completa de lentejas con tofu, huevo duro y zanahoria rallada',
    marcas: ['proteico'],
    alimentos: ['Lentejas', 'Tofu', 'Huevo', 'Zanahoria'],
  },
  {
    codigo: 'C11',
    comida: 'Cena',
    nombre:
      'Hamburguesas caseras de legumbres con soja texturizada y ensalada de choclo, huevo y zanahoria',
    marcas: ['proteico'],
    alimentos: [
      'Legumbres',
      'Soja texturizada',
      'Choclo',
      'Huevo',
      'Zanahoria',
    ],
  },
  {
    codigo: 'C12',
    comida: 'Cena',
    nombre:
      'Milanesa de berenjena y espinaca gratinadas con queso, con ensalada de choclo y tomates cherry',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Berenjena', 'Ricota', 'Espinaca', 'Queso'],
  },
  {
    codigo: 'C13',
    comida: 'Cena',
    nombre:
      'Guiso de lentejas con zanahoria en cubos, puré de calabaza y cebolla salteada',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Lentejas', 'Zanahoria', 'Cebolla', 'Huevo'],
  },
  {
    codigo: 'C14',
    comida: 'Cena',
    nombre: 'Salteado de tofu con zucchini, morrón y choclo',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Tofu', 'Zucchini', 'Morrón', 'Choclo'],
  },
  {
    codigo: 'C15',
    comida: 'Cena',
    nombre:
      'Ensalada de quinoa con garbanzos, queso fresco en cubos, tomates cherry y zanahoria',
    marcas: ['proteico', 'sinTACC'],
    alimentos: ['Quinoa', 'Lentejas', 'Queso fresco', 'Tomates cherry'],
  },
];

const PENDIENTES_V5: Record<string, string> = {
  D1: 'Confirmar queso Port Salut',
  D2: 'Qué frutas',
  D4: 'Cómo se muestra la alternativa maní o frutos secos. Confirmar alimentos con el nuevo nombre',
  A1: 'Qué queso. Con qué se ligan los medallones (harina o pan rallado con gluten la sacan de Sin TACC)',
  A2: 'Etiqueta Vegano: confirmar si se agrega como informativa',
  A3: 'Sin TACC solo con mezcla de harinas aptas y semillas aptas. Falta cargar ese sustituto',
  A6: 'La salsa de soja suele llevar trigo',
  A8: 'Qué queso',
  A9: 'Falta listar el huevo',
  A10: 'Falta listar el huevo',
  A11: 'Sin TACC propuesto, falta la aprobación de Morena',
  A13: 'Qué queso',
  A14: 'Sin TACC propuesto, falta la aprobación de Morena',
  M1: 'Tipo de pan',
  M3: 'El título dice jamón y el detalle lomito. Definir cuál es',
  M4: 'Título dice frutas frescas y la lista dice Frutilla. Definir cuál',
  M6: 'Sin TACC propuesto, falta la aprobación de Morena',
  C2: 'Etiqueta Vegano: confirmar si se agrega como informativa',
  C3: 'Qué verduras y qué queso',
  C4: 'Con qué se ligan las albóndigas',
  C5: 'Confirmar que es una opción aparte de C4',
  C7: 'Qué queso',
  C9: 'Qué verduras y qué queso',
  C11: 'Qué legumbres. Con qué se ligan',
  C12: 'Una milanesa lleva rebozador: definir uno sin gluten o no entra a Sin TACC. El título nombra choclo y tomates cherry que no están en la lista. Sin TACC propuesto, falta la aprobación de Morena',
  C13: 'El título nombra calabaza y la lista no. La lista tiene huevo y el título no. Sin TACC propuesto, falta la aprobación de Morena',
  C14: 'Sin TACC propuesto, falta la aprobación de Morena',
  C15: 'El título dice garbanzos y la lista dice lentejas. Falta zanahoria en la lista. Sin TACC propuesto, falta la aprobación de Morena',
};

// Pendientes que los datos de V6 y las decisiones del 14 de diciembre de 2026 ya resolvieron. Con el catálogo de revisión activo:
// - A9 y A10 incluyen Huevo, y M1 usa Pan integral.
// - A3 conserva la tortilla Sin TACC, M3 conserva jamón (el nombre Lomito se retiró), C12 conserva el rebozador actual sin variante nueva, C13 conserva calabaza y excluye huevo, C15 conserva los ingredientes aprobados.
// Con el catálogo apagado siguen vigentes, porque la lista heredada de V5 no tiene esos datos.
export const PENDIENTES_RESUELTOS_EN_V6: readonly string[] = [
  'A9',
  'A10',
  'M1',
  'A3',
  'M3',
  'C12',
  'C13',
  'C15',
];

// Cierre nutricional de V6 (15/12/2026). Con el catálogo de revisión activo solo se muestran los pendientes reales.
// Se retiraron las notas que los datos de V6 ya respondieron: D2 (Frutilla), D4 (Pasta de maní sin azúcar),
// A8, A13, C3, C7, C9 (Queso cremoso y verduras definidos), C5 (lista propia), M4 (Frutilla y Banana) y las notas «Sin TACC propuesto, falta la aprobación»
// de A11, A14, M6 y C14, que quedaron obsoletas porque la etiqueta se calcula con los ingredientes. A6 tampoco incluye salsa de soja.
// Lo que queda abierto de A1, C4, C7, C11 y M2 se reescribió como pendiente real. D1 pasa a ser la falta de referencia nutricional del Port Salut.
export const PENDIENTES_ACTIVOS_V6: Record<string, string> = {
  D1: 'Falta la referencia nutricional documentada del queso Port Salut (común y light)',
  A1: 'Comprobar en cocina que los medallones se sostienen sin aglutinante',
  A2: 'Etiqueta Vegano: confirmar si se agrega como informativa',
  C2: 'Etiqueta Vegano: confirmar si se agrega como informativa',
  C4: 'Comprobar en cocina que las albóndigas se sostienen sin aglutinante',
  C7: 'Definir la premezcla sin TACC: tiene que prepararse solo con agua',
  C11: 'Comprobar en cocina que las hamburguesas se sostienen sin aglutinante',
  M2: 'Variante Sin TACC con quinoa pop: comprobar la textura en cocina',
};

export const PENDIENTES: Record<string, string> = USAR_CATALOGO_REVISION
  ? PENDIENTES_ACTIVOS_V6
  : PENDIENTES_V5;

export const RECETAS: Record<string, RecetaDetalle> = {
  A8: {
    grupos: [
      {
        titulo: 'Para la masa integral',
        items: [
          '150 g de harina integral (podés mezclar mitad integral y mitad harina común para que quede más tierna)',
          '15 g de levadura fresca (o 5 g de levadura seca)',
          '1 cdta de azúcar o miel',
          '1 cdta de sal',
          '2 cucharadas de aceite de oliva (o manteca pomada)',
          '120–140 cc de agua tibia (cantidad necesaria)',
        ],
      },
      {
        titulo: 'Para el armado',
        items: [
          '1 pechuga de pollo cocida (hervida, al horno o a la plancha) y desmenuzada',
          '150–200 g de puré o salsa natural de tomate condimentada (con orégano, ajo, sal y un chorito de aceite)',
          '150–200 g de queso muzzarella o queso cremoso',
          'Condimentos a gusto: orégano, pimienta, albahaca fresca o aceitunas',
        ],
      },
    ],
    pasos: [
      {
        titulo: 'Activá la levadura',
        texto:
          'Disolvé la levadura y el azúcar en un poco de agua tibia. Dejá reposar unos minutos hasta que espume.',
      },
      {
        titulo: 'Formá la masa',
        texto:
          'En un bowl, mezclá la harina y la sal. Agregá la levadura activada, el aceite y el resto del agua tibia de a poco hasta formar un bollo suave.',
      },
      {
        titulo: 'Amasá y leudá',
        texto:
          'Amasá unos 8 a 10 minutos sobre la mesada. Tapá el bollo y dejalo leudar en un lugar cálido durante unos 30 a 45 minutos hasta que duplique su tamaño.',
      },
      {
        titulo: 'Estirá y prehorneá',
        texto:
          'Estirá la masa en una pizzera aceitada o con rocío vegetal. Llevála a horno precalentado a 200 °C durante unos 8 a 10 minutos para hacer una pre-pizza.',
      },
      {
        titulo: 'Armá y gratiná',
        texto:
          'Retirá la base, cubrí con la salsa de tomate, sumá el pollo desmenuzado y el queso por encima, y terminá con orégano. Volvé a llevar al horno hasta que el queso se derrita y se dore.',
      },
    ],
  },
};

const NOMBRES_REEMPLAZADOS = new Set(RENOMBRES.map((r) => r.nombreAnterior));
const ALIMENTOS_CON_REVISION: Alimento[] = [
  ...ALIMENTOS.filter((a) => !NOMBRES_REEMPLAZADOS.has(a.nombre)),
  ...ALIMENTOS_NUEVOS,
];
const MAPA_ALIMENTOS_BASE = new Map<string, Alimento>(
  ALIMENTOS.map((a) => [a.nombre, a])
);
const MAPA_ALIMENTOS_REVISION = new Map<string, Alimento>(
  ALIMENTOS_CON_REVISION.map((a) => [a.nombre, a])
);

export function obtenerAlimentosActivos(): Alimento[] {
  return USAR_CATALOGO_REVISION ? ALIMENTOS_CON_REVISION : ALIMENTOS;
}

function obtenerMapaAlimentosActivos(): Map<string, Alimento> {
  return USAR_CATALOGO_REVISION
    ? MAPA_ALIMENTOS_REVISION
    : MAPA_ALIMENTOS_BASE;
}

const AVISOS_ALIMENTOS_EMITIDOS = new Set<string>();

/*
 * V6.1. Mis productos como alimentos conocidos.
 * La aplicación registra los productos de la persona para que la lista, Cocinar y el detalle los reconozcan por nombre.
 * Un producto nunca tiene el nombre de un alimento del catálogo (lo valida el alta), así que el catálogo siempre tiene prioridad.
 */
let REGISTRO_PRODUCTOS_PERSONALES = new Map<string, Alimento>();

export function registrarProductosPersonales(productos: ReadonlyArray<ProductoPersonal>): void {
  REGISTRO_PRODUCTOS_PERSONALES = new Map(
    productos.map((p) => [
      p.nombre,
      { nombre: p.nombre, categoria: p.categoria, etiquetas: etiquetasDeProducto(p) } as Alimento,
    ])
  );
}

export function esProductoPersonalRegistrado(nombre: string): boolean {
  return REGISTRO_PRODUCTOS_PERSONALES.has(nombre) && !obtenerMapaAlimentosActivos().has(nombre);
}

export function esAlimentoConocido(nombre: string): boolean {
  return (
    obtenerMapaAlimentosActivos().has(nombre) ||
    REGISTRO_PRODUCTOS_PERSONALES.has(nombre)
  );
}

export function obtenerAlimentoInfo(nombre: string): Alimento {
  const encontrado =
    obtenerMapaAlimentosActivos().get(nombre) ??
    REGISTRO_PRODUCTOS_PERSONALES.get(nombre);
  if (encontrado) return encontrado;

  const esEntornoDesarrolloOPrueba =
    import.meta.env.MODE !== 'production' &&
    (Boolean(import.meta.env.DEV) || import.meta.env.MODE === 'test');

  if (esEntornoDesarrolloOPrueba) {
    throw new Error(`Alimento inexistente en el catálogo: "${nombre}"`);
  }

  if (!AVISOS_ALIMENTOS_EMITIDOS.has(nombre)) {
    AVISOS_ALIMENTOS_EMITIDOS.add(nombre);
    console.warn(
      `[datosNutricion] Alimento inexistente en producción: "${nombre}". Se asigna "Sin clasificar".`
    );
  }

  return {
    nombre,
    categoria: 'Sin clasificar',
    etiquetas: [],
  };
}

export function esVegetariana(preparacion: Preparacion): boolean {
  return !preparacion.alimentos.some((nombre) => {
    const info = obtenerAlimentoInfo(nombre);
    return info.etiquetas.includes('carne') || info.etiquetas.includes('pescado');
  });
}

// V6.1.1. Enfoques elegidos que la preparación no cumple, evaluados con la composición efectiva (con los cambios personalizados si los hay).
// Con las etiquetas nuevas apagadas no hay evaluación por ingrediente y la lista queda vacía.
export function enfoquesIncumplidos(
  preparacion: Preparacion,
  enfoques: Enfoque[],
  personalizacion?: ContextoPersonalizacion
): Enfoque[] {
  if (!ETIQUETAS_NUEVAS_EFECTIVAS) return [];
  const evaluacion = evaluarPreparacion(preparacion, enfoques, personalizacion);
  const incumplidos: Enfoque[] = [];
  if (enfoques.includes('Vegetariano') && evaluacion.vegetariano !== 'si') {
    incumplidos.push('Vegetariano');
  }
  if (enfoques.includes('Proteico') && evaluacion.proteico !== 'si') {
    incumplidos.push('Proteico');
  }
  if (enfoques.includes('Sin TACC') && evaluacion.aptitudSinTACC === 'no_apto') {
    incumplidos.push('Sin TACC');
  }
  return incumplidos;
}

// V6.1.1. Estado de una preparación elegida frente a los enfoques:
// cumple, deja de cumplir solo por los cambios de la persona (se conserva y se avisa) o no cumple desde el catálogo.
export type EstadoCumplimiento = 'cumple' | 'incumple_por_cambios' | 'incumple';

export function estadoCumplimiento(
  preparacion: Preparacion,
  enfoques: Enfoque[],
  personalizacion?: ContextoPersonalizacion
): EstadoCumplimiento {
  if (cumpleEnfoques(preparacion, enfoques, personalizacion)) return 'cumple';
  return cumpleEnfoques(preparacion, enfoques) ? 'incumple_por_cambios' : 'incumple';
}

export function cumpleEnfoques(
  preparacion: Preparacion,
  enfoques: Enfoque[],
  personalizacion?: ContextoPersonalizacion
): boolean {
  if (ETIQUETAS_NUEVAS_EFECTIVAS) {
    return enfoquesIncumplidos(preparacion, enfoques, personalizacion).length === 0;
  }

  if (enfoques.includes('Vegetariano') && !esVegetariana(preparacion)) {
    return false;
  }
  if (enfoques.includes('Proteico') && !preparacion.marcas.includes('proteico')) {
    return false;
  }
  if (enfoques.includes('Sin TACC')) {
    if (!preparacion.marcas.includes('sinTACC')) {
      return false;
    }
    const tieneGlutenSinSustituto = preparacion.alimentos.some((nombre) => {
      const info = obtenerAlimentoInfo(nombre);
      return info.etiquetas.includes('gluten') && !SUSTITUTOS_SIN_TACC[nombre];
    });
    if (tieneGlutenSinSustituto) {
      return false;
    }
  }
  return true;
}

export function resolverAlimentosPreparacion(
  preparacion: Preparacion,
  enfoques: Enfoque[],
  personalizacion?: ContextoPersonalizacion
): AlimentoResuelto[] {
  const base = resolverAlimentosBase(preparacion, enfoques);
  if (!personalizacion || personalizacion.sustituciones.length === 0) return base;

  // V6.1. Las sustituciones de la persona reemplazan al alimento original en el mismo lugar.
  const { nombres, reemplazos } = aplicarSustitucionesANombres(
    preparacion.codigo,
    base.map((a) => a.nombre),
    personalizacion
  );
  if (reemplazos.size === 0) return base;
  const porNombre = new Map(base.map((a) => [a.nombre, a]));
  return nombres.map((nombre): AlimentoResuelto => {
    const reemplazo = reemplazos.get(nombre);
    if (!reemplazo) return porNombre.get(nombre) as AlimentoResuelto;
    const producto = personalizacion.productos.find((p) => p.nombre === nombre);
    const info: Alimento =
      reemplazo.tipo === 'mio' && producto
        ? { nombre, categoria: producto.categoria, etiquetas: etiquetasDeProducto(producto) }
        : obtenerAlimentoInfo(nombre);
    return {
      nombre,
      esSustitutoSinTACC: false,
      info,
      personalizado: reemplazo,
    };
  });
}

function resolverAlimentosBase(
  preparacion: Preparacion,
  enfoques: Enfoque[]
): AlimentoResuelto[] {
  const sinTaccActivo = enfoques.includes('Sin TACC');

  if (VARIANTES_SIN_TACC_HABILITADAS && sinTaccActivo) {
    const resultadoVariante = resolverVariante(
      preparacion,
      'sin_tacc',
      obtenerVariantesActivas()
    );
    if (resultadoVariante.esVariante) {
      const baseSet = new Set(preparacion.alimentos);
      return resultadoVariante.alimentos.map((nombre) => ({
        nombre,
        esSustitutoSinTACC: !baseSet.has(nombre),
        info: obtenerAlimentoInfo(nombre),
      }));
    }
    return preparacion.alimentos.map((nombreOriginal) => ({
      nombre: nombreOriginal,
      esSustitutoSinTACC: false,
      info: obtenerAlimentoInfo(nombreOriginal),
    }));
  }

  return preparacion.alimentos.map((nombreOriginal) => {
    const infoOriginal = obtenerAlimentoInfo(nombreOriginal);
    if (sinTaccActivo && infoOriginal.etiquetas.includes('gluten')) {
      const sustituto = SUSTITUTOS_SIN_TACC[nombreOriginal];
      if (sustituto) {
        return {
          nombre: sustituto,
          esSustitutoSinTACC: true,
          info: obtenerAlimentoInfo(sustituto),
        };
      }
    }
    return {
      nombre: nombreOriginal,
      esSustitutoSinTACC: false,
      info: infoOriginal,
    };
  });
}

/*
 * UX-10. Etiqueta Sin TACC para la persona. Solo hay tres resultados y salen de los ingredientes efectivos de la preparación
 * que se está viendo (con la variante Sin TACC elegida y las sustituciones de la persona):
 * - «Sin TACC»: ningún ingrediente efectivo contiene gluten. Incluye las variantes Sin TACC y los productos envasados
 *   que tienen indicación breve «Verificar aptitud Sin TACC».
 * - «Adaptable a Sin TACC»: los ingredientes efectivos contienen gluten y existe una variante Sin TACC aprobada que no lo contiene.
 * - Sin etiqueta: contiene gluten sin variante disponible, o la compatibilidad no se puede establecer (producto propio con gluten «No lo sé»).
 * La clasificación interna (apto, condicional, indeterminado, no apto) no cambia: condicional nunca pasa a apto.
 */
function etiquetaSinTACCDePreparacion(
  preparacion: Preparacion,
  enfoques: Enfoque[],
  personalizacion: ContextoPersonalizacion | undefined,
  evaluacion: ReturnType<typeof evaluarPreparacion>
): 'Sin TACC' | 'Adaptable a Sin TACC' | null {
  const hayProductoConGlutenSinSaber = (e: ReturnType<typeof evaluarPreparacion>) =>
    e.sustitucionesAplicadas.some((a) => {
      if (a.sustitucion.destino.tipo !== 'mio') return false;
      const destino = a.sustitucion.destino;
      const producto = personalizacion?.productos.find((p) => p.id === destino.id);
      return producto?.gluten.estado === 'no_se';
    });
  if (evaluacion.aptitudSinTACC === 'apto' || evaluacion.aptitudSinTACC === 'condicional') {
    return hayProductoConGlutenSinSaber(evaluacion) ? null : 'Sin TACC';
  }
  if (evaluacion.aptitudSinTACC !== 'no_apto' || evaluacion.usaVariante) return null;
  // Contiene gluten y todavía no se está viendo la variante: se mira cómo queda con la variante Sin TACC aprobada.
  const enfoquesConVariante: Enfoque[] = enfoques.includes('Sin TACC') ? enfoques : [...enfoques, 'Sin TACC'];
  const conVariante = evaluarPreparacion(preparacion, enfoquesConVariante, personalizacion);
  if (!conVariante.usaVariante) return null;
  if (conVariante.aptitudSinTACC !== 'apto' && conVariante.aptitudSinTACC !== 'condicional') return null;
  return hayProductoConGlutenSinSaber(conVariante) ? null : 'Adaptable a Sin TACC';
}

/*
 * Etiquetas visibles de una preparación.
 * - Con ETIQUETAS_NUEVAS_EFECTIVAS rigen las etiquetas de V6 calculadas con los datos.
 * - Sin ellas, Proteico y Vegetariano siguen las marcas heredadas.
 * - La etiqueta Sin TACC nunca sale de la marca heredada cuando el catálogo de V6 está activo. Una preparación solo se muestra como
 *   Sin TACC si todos sus ingredientes son naturalmente sin gluten o tienen validación documental. Si depende de productos
 *   envasados sin verificar, y la persona eligió Sin TACC, se muestra como Adaptable a Sin TACC. Si no eligió Sin TACC no lleva etiqueta.
 *   La marca heredada no distingue entre ambos casos y habría presentado como aptas preparaciones condicionales.
 */
export function obtenerEtiquetasMarcas(
  preparacion: Preparacion,
  enfoques: Enfoque[] = [],
  personalizacion?: ContextoPersonalizacion
): string[] {
  if (ETIQUETAS_NUEVAS_EFECTIVAS) {
    const evaluacion = evaluarPreparacion(preparacion, enfoques, personalizacion);
    const etiquetas: string[] = [];
    if (evaluacion.proteico === 'si') {
      etiquetas.push('Proteico');
    }
    const etiquetaSinTACC = etiquetaSinTACCDePreparacion(preparacion, enfoques, personalizacion, evaluacion);
    if (etiquetaSinTACC) etiquetas.push(etiquetaSinTACC);
    if (evaluacion.vegetariano === 'si') {
      etiquetas.push('Vegetariano');
    }
    return etiquetas.slice(0, 3);
  }

  const etiquetas: string[] = [];
  if (preparacion.marcas.includes('proteico')) {
    etiquetas.push('Proteico');
  }
  if (USAR_CATALOGO_REVISION) {
    const aptitud = evaluarPreparacion(preparacion, enfoques).aptitudSinTACC;
    if (aptitud === 'apto') {
      etiquetas.push('Sin TACC');
    } else if (enfoques.includes('Sin TACC') && aptitud === 'condicional') {
      etiquetas.push('Adaptable a Sin TACC');
    }
  } else if (preparacion.marcas.includes('sinTACC')) {
    etiquetas.push('Sin TACC');
  }
  if (esVegetariana(preparacion)) {
    etiquetas.push('Vegetariano');
  }
  return etiquetas;
}

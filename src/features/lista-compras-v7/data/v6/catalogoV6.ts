// Archivo generado automáticamente por scripts/generarDatosV6.mjs a partir de datos_v6/*.csv.
// No editar manualmente.

import type { IngredienteDetalle } from '../../types';
import type { CatalogoRevisionItem } from '../catalogoRevision';

export interface OriginalConciliado {
  codigo: string;
  nombre: string;
  alimentos: string[];
}

export const ORIGINALES_CONCILIADOS: Record<string, OriginalConciliado> = {
  "D1": {
    "codigo": "D1",
    "nombre": "Wrap relleno de huevo, queso y espinaca",
    "alimentos": [
      "Fajita",
      "Huevo",
      "Queso Port Salut",
      "Espinaca"
    ]
  },
  "D2": {
    "codigo": "D2",
    "nombre": "Bowl de yogur con granola",
    "alimentos": [
      "Yogur alto en proteínas",
      "Granola",
      "Leche en polvo",
      "Frutilla"
    ]
  },
  "D3": {
    "codigo": "D3",
    "nombre": "Tostadas de pan integral con ricota, espinaca y huevo",
    "alimentos": [
      "Pan integral",
      "Ricota",
      "Espinaca",
      "Huevo"
    ]
  },
  "D4": {
    "codigo": "D4",
    "nombre": "Panqueques de avena, banana y mantequilla de maní",
    "alimentos": [
      "Avena",
      "Huevo",
      "Leche",
      "Yogur alto en proteínas",
      "Pasta de maní sin azúcar",
      "Banana"
    ]
  },
  "A1": {
    "codigo": "A1",
    "nombre": "Medallones de lentejas con queso, con ensalada de hojas verdes, tomate y zanahoria",
    "alimentos": [
      "Lentejas",
      "Queso cremoso",
      "Lechuga",
      "Tomate",
      "Zanahoria"
    ]
  },
  "A2": {
    "codigo": "A2",
    "nombre": "Fideos de arroz salteados con tofu, brócoli, zanahoria y cebolla",
    "alimentos": [
      "Fideos de arroz",
      "Tofu",
      "Brócoli",
      "Zanahoria",
      "Cebolla"
    ]
  },
  "A3": {
    "codigo": "A3",
    "nombre": "Tacos integrales rellenos de porotos colorados y soja texturizada con cebolla, morrón y zanahoria",
    "alimentos": [
      "Fajita",
      "Porotos colorados",
      "Soja texturizada",
      "Cebolla",
      "Morrón",
      "Zanahoria"
    ]
  },
  "A4": {
    "codigo": "A4",
    "nombre": "Arroz integral con atún, huevo duro, zanahoria, cebolla y morrón",
    "alimentos": [
      "Arroz integral",
      "Atún",
      "Huevo",
      "Zanahoria",
      "Cebolla",
      "Morrón"
    ]
  },
  "A5": {
    "codigo": "A5",
    "nombre": "Bife de carne con ensalada de lechuga, tomate y zanahoria",
    "alimentos": [
      "Carne vacuna (bife)",
      "Lechuga",
      "Tomate",
      "Zanahoria"
    ]
  },
  "A6": {
    "codigo": "A6",
    "nombre": "Wok de fideos de arroz con tofu, brócoli, morrón y cebolla",
    "alimentos": [
      "Fideos de arroz",
      "Tofu",
      "Brócoli",
      "Morrón",
      "Cebolla"
    ]
  },
  "A7": {
    "codigo": "A7",
    "nombre": "Pescado al horno con ensalada de verduras grilladas",
    "alimentos": [
      "Merluza",
      "Zucchini",
      "Morrón",
      "Berenjena"
    ]
  },
  "A8": {
    "codigo": "A8",
    "nombre": "Pizza de masa integral con pollo desmenuzado, salsa de tomate y queso",
    "alimentos": [
      "Harina integral",
      "Pollo",
      "Salsa de tomate",
      "Queso cremoso",
      "Levadura seca",
      "Agua",
      "Aceite"
    ]
  },
  "A9": {
    "codigo": "A9",
    "nombre": "Revuelto de zapallitos con queso y dos rodajas de pan integral",
    "alimentos": [
      "Zapallito",
      "Queso cremoso",
      "Pan integral",
      "Huevo"
    ]
  },
  "A10": {
    "codigo": "A10",
    "nombre": "Tarta de ricota, acelga y soja texturizada con ensalada de lechuga y tomate",
    "alimentos": [
      "Masa de tarta",
      "Ricota",
      "Acelga",
      "Huevo",
      "Lechuga",
      "Tomate",
      "Soja texturizada"
    ]
  },
  "A11": {
    "codigo": "A11",
    "nombre": "Tofu salteado con quinoa, brócoli, zanahoria y morrón",
    "alimentos": [
      "Tofu",
      "Quinoa",
      "Brócoli",
      "Zanahoria",
      "Morrón"
    ]
  },
  "A12": {
    "codigo": "A12",
    "nombre": "Ensalada tibia de garbanzos con huevo duro, tomate y hojas verdes",
    "alimentos": [
      "Garbanzos",
      "Huevo",
      "Tomate",
      "Lechuga"
    ]
  },
  "A13": {
    "codigo": "A13",
    "nombre": "Tortilla de papa y zucchini con queso y ensalada de lechuga y tomate",
    "alimentos": [
      "Papa",
      "Zucchini",
      "Huevo",
      "Queso cremoso",
      "Lechuga",
      "Tomate"
    ]
  },
  "A14": {
    "codigo": "A14",
    "nombre": "Bowl de quinoa con porotos colorados, huevo duro, choclo y palta",
    "alimentos": [
      "Quinoa",
      "Porotos colorados",
      "Huevo",
      "Choclo",
      "Palta"
    ]
  },
  "M1": {
    "codigo": "M1",
    "nombre": "Sándwich de pollo con queso, palta y tomate",
    "alimentos": [
      "Pan integral",
      "Pollo",
      "Queso Port Salut",
      "Palta",
      "Tomate"
    ]
  },
  "M2": {
    "codigo": "M2",
    "nombre": "Porridge de avena con frutillas y coco rallado",
    "alimentos": [
      "Avena",
      "Leche en polvo",
      "Leche descremada",
      "Pasta de maní sin azúcar",
      "Frutilla",
      "Coco rallado"
    ]
  },
  "M3": {
    "codigo": "M3",
    "nombre": "Omelet de jamón, queso, tomate y palta",
    "alimentos": [
      "Huevo",
      "Jamón cocido",
      "Palta",
      "Tomate",
      "Queso Port Salut"
    ]
  },
  "M4": {
    "codigo": "M4",
    "nombre": "Yogur alto en proteínas con frutas frescas y pasta de maní",
    "alimentos": [
      "Yogur alto en proteínas",
      "Frutilla",
      "Banana",
      "Pasta de maní sin azúcar"
    ]
  },
  "M5": {
    "codigo": "M5",
    "nombre": "Ensalada de huevo duro, queso cremoso, tomates cherry y remolacha",
    "alimentos": [
      "Huevo",
      "Queso cremoso",
      "Tomates cherry",
      "Remolacha"
    ]
  },
  "M6": {
    "codigo": "M6",
    "nombre": "Galletas de arroz integral con ricota y tomate",
    "alimentos": [
      "Galletas de arroz integral Sin TACC",
      "Ricota",
      "Tomate"
    ]
  },
  "C1": {
    "codigo": "C1",
    "nombre": "Omelet de huevo con espinaca, champiñones, zanahoria y cebolla",
    "alimentos": [
      "Huevo",
      "Espinaca",
      "Champiñones",
      "Zanahoria",
      "Cebolla"
    ]
  },
  "C2": {
    "codigo": "C2",
    "nombre": "Bowl de arroz integral con tofu salteado, brócoli, zanahoria, zucchini y tomate",
    "alimentos": [
      "Arroz integral",
      "Tofu",
      "Brócoli",
      "Zanahoria",
      "Zucchini",
      "Tomate"
    ]
  },
  "C3": {
    "codigo": "C3",
    "nombre": "Tarta de verduras con soja texturizada, queso gratinado y tomates cherry",
    "alimentos": [
      "Masa de tarta",
      "Zucchini",
      "Zanahoria",
      "Cebolla",
      "Queso cremoso",
      "Soja texturizada",
      "Tomates cherry"
    ]
  },
  "C4": {
    "codigo": "C4",
    "nombre": "Albóndigas de carne picada con arroz, zanahoria, zucchini y salsa de tomate",
    "alimentos": [
      "Carne picada",
      "Arroz",
      "Zanahoria",
      "Zucchini",
      "Salsa de tomate"
    ]
  },
  "C5": {
    "codigo": "C5",
    "nombre": "Pechuga de pollo grillé con puré mixto de papa y calabaza",
    "alimentos": [
      "Pollo",
      "Papa",
      "Calabaza"
    ]
  },
  "C6": {
    "codigo": "C6",
    "nombre": "Garbanzos salteados con cebolla, papas y brócoli al horno",
    "alimentos": [
      "Garbanzos",
      "Cebolla",
      "Papa",
      "Brócoli"
    ]
  },
  "C7": {
    "codigo": "C7",
    "nombre": "Pizza con masa sin TACC, mozzarella, tomate, berenjena asada, aceitunas verdes, huevo duro y soja texturizada",
    "alimentos": [
      "Premezcla sin TACC",
      "Mozzarella",
      "Berenjena",
      "Tomate",
      "Aceitunas",
      "Huevo",
      "Soja texturizada"
    ]
  },
  "C8": {
    "codigo": "C8",
    "nombre": "Omelette de dos huevos con queso cremoso y rodajas de tomate",
    "alimentos": [
      "Huevo",
      "Queso cremoso",
      "Tomate"
    ]
  },
  "C9": {
    "codigo": "C9",
    "nombre": "Ensalada de pollo desmenuzado con quinoa, arroz, queso en cubos y verduras asadas",
    "alimentos": [
      "Pollo",
      "Quinoa",
      "Arroz",
      "Queso cremoso",
      "Zucchini",
      "Morrón",
      "Berenjena"
    ]
  },
  "C10": {
    "codigo": "C10",
    "nombre": "Ensalada completa de lentejas con tofu, huevo duro y zanahoria rallada",
    "alimentos": [
      "Lentejas",
      "Tofu",
      "Huevo",
      "Zanahoria"
    ]
  },
  "C11": {
    "codigo": "C11",
    "nombre": "Hamburguesas caseras de legumbres con soja texturizada y ensalada de choclo, huevo y zanahoria",
    "alimentos": [
      "Lentejas",
      "Soja texturizada",
      "Choclo",
      "Huevo",
      "Zanahoria"
    ]
  },
  "C12": {
    "codigo": "C12",
    "nombre": "Milanesa de berenjena y espinaca gratinadas con queso, con ensalada de choclo y tomates cherry",
    "alimentos": [
      "Berenjena",
      "Espinaca",
      "Queso cremoso",
      "Choclo",
      "Tomates cherry",
      "Huevo",
      "Rebozador"
    ]
  },
  "C13": {
    "codigo": "C13",
    "nombre": "Guiso de lentejas con zanahoria en cubos, puré de calabaza y cebolla salteada",
    "alimentos": [
      "Lentejas",
      "Zanahoria",
      "Calabaza",
      "Cebolla"
    ]
  },
  "C14": {
    "codigo": "C14",
    "nombre": "Salteado de tofu con zucchini, morrón y choclo",
    "alimentos": [
      "Tofu",
      "Zucchini",
      "Morrón",
      "Choclo"
    ]
  },
  "C15": {
    "codigo": "C15",
    "nombre": "Ensalada de quinoa con garbanzos, queso cremoso en cubos, tomates cherry y zanahoria",
    "alimentos": [
      "Quinoa",
      "Garbanzos",
      "Queso cremoso",
      "Tomates cherry",
      "Zanahoria"
    ]
  }
};

export const CATALOGO_REVISION: CatalogoRevisionItem[] = [
  {
    "codigo": "D5",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Desayuno",
    "nombre": "Omelette de huevo, claras, queso y tomate",
    "marcas": [],
    "alimentos": [
      "Huevo",
      "Claras",
      "Queso cremoso",
      "Tomate"
    ]
  },
  {
    "codigo": "D6",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Desayuno",
    "nombre": "Bowl de ricota, banana y nueces",
    "marcas": [],
    "alimentos": [
      "Ricota",
      "Banana",
      "Nueces"
    ]
  },
  {
    "codigo": "D7",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Desayuno",
    "nombre": "Tostadas sin TACC con huevo revuelto y palta",
    "marcas": [],
    "alimentos": [
      "Pan sin TACC",
      "Huevo",
      "Claras",
      "Palta"
    ]
  },
  {
    "codigo": "D8",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Desayuno",
    "nombre": "Panqueques de harina de garbanzos rellenos de queso",
    "marcas": [],
    "alimentos": [
      "Harina de garbanzos",
      "Huevo",
      "Queso cremoso",
      "Agua"
    ]
  },
  {
    "codigo": "D9",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Desayuno",
    "nombre": "Revuelto de tofu con tomate y espinaca",
    "marcas": [],
    "alimentos": [
      "Tofu",
      "Tomate",
      "Espinaca",
      "Aceite"
    ]
  },
  {
    "codigo": "D10",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Desayuno",
    "nombre": "Galletas de arroz con ricota y frutillas",
    "marcas": [],
    "alimentos": [
      "Galletas de arroz",
      "Ricota",
      "Frutilla"
    ]
  },
  {
    "codigo": "D11",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Desayuno",
    "nombre": "Pudding de chía con yogur alto en proteínas y frutas",
    "marcas": [],
    "alimentos": [
      "Yogur alto en proteínas",
      "Chía",
      "Frutilla"
    ]
  },
  {
    "codigo": "D12",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Desayuno",
    "nombre": "Licuado de banana, leche, yogur alto en proteínas y cacao",
    "marcas": [],
    "alimentos": [
      "Leche",
      "Yogur alto en proteínas",
      "Banana",
      "Cacao"
    ]
  },
  {
    "codigo": "D13",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Desayuno",
    "nombre": "Tostadas integrales con hummus y tomate",
    "marcas": [],
    "alimentos": [
      "Pan integral",
      "Garbanzos",
      "Pasta de maní sin azúcar",
      "Tomate",
      "Aceite"
    ]
  },
  {
    "codigo": "D14",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Desayuno",
    "nombre": "Porridge de quinoa con leche, manzana y nueces",
    "marcas": [],
    "alimentos": [
      "Quinoa",
      "Leche",
      "Manzana",
      "Nueces"
    ]
  },
  {
    "codigo": "D15",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Desayuno",
    "nombre": "Tostadas integrales con pollo, queso y tomate",
    "marcas": [],
    "alimentos": [
      "Pan integral",
      "Pollo",
      "Queso cremoso",
      "Tomate"
    ]
  },
  {
    "codigo": "D16",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Desayuno",
    "nombre": "Panqueques de manzana y avena",
    "marcas": [],
    "alimentos": [
      "Avena",
      "Manzana",
      "Huevo",
      "Leche",
      "Aceite"
    ]
  },
  {
    "codigo": "A4B",
    "origen": {
      "tipo": "alternativa",
      "idOriginal": "A4"
    },
    "estado": "pendiente_validacion",
    "comida": "Almuerzo",
    "nombre": "Bowl de arroz integral, atún y huevo",
    "marcas": [],
    "alimentos": [
      "Arroz integral",
      "Atún",
      "Huevo",
      "Tomate",
      "Pepino",
      "Aceite"
    ]
  },
  {
    "codigo": "A5B",
    "origen": {
      "tipo": "alternativa",
      "idOriginal": "A5"
    },
    "estado": "pendiente_validacion",
    "comida": "Almuerzo",
    "nombre": "Bife de carne con ensalada de huevo, zanahoria, tomate y choclo",
    "marcas": [],
    "alimentos": [
      "Carne vacuna (bife)",
      "Huevo",
      "Zanahoria",
      "Tomate",
      "Choclo",
      "Aceite"
    ]
  },
  {
    "codigo": "A9B",
    "origen": {
      "tipo": "alternativa",
      "idOriginal": "A9"
    },
    "estado": "pendiente_validacion",
    "comida": "Almuerzo",
    "nombre": "Revuelto de zapallitos con queso, huevo, cebolla y morrón",
    "marcas": [],
    "alimentos": [
      "Zapallito",
      "Huevo",
      "Queso cremoso",
      "Cebolla",
      "Morrón",
      "Aceite"
    ]
  },
  {
    "codigo": "A15",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Almuerzo",
    "nombre": "Pollo grillé con quinoa y vegetales asados",
    "marcas": [],
    "alimentos": [
      "Pollo",
      "Quinoa",
      "Zucchini",
      "Morrón",
      "Zanahoria",
      "Aceite"
    ]
  },
  {
    "codigo": "A16",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Almuerzo",
    "nombre": "Morrones rellenos de soja texturizada, arroz y queso",
    "marcas": [],
    "alimentos": [
      "Morrón",
      "Soja texturizada",
      "Arroz",
      "Queso cremoso",
      "Cebolla",
      "Salsa de tomate",
      "Aceite"
    ]
  },
  {
    "codigo": "M7",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Merienda",
    "nombre": "Muffins de ricota, huevo y harina de arroz",
    "marcas": [],
    "alimentos": [
      "Ricota",
      "Huevo",
      "Harina de arroz",
      "Polvo de hornear"
    ]
  },
  {
    "codigo": "M8",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Merienda",
    "nombre": "Licuado de banana, yogur alto en proteínas y cacao",
    "marcas": [],
    "alimentos": [
      "Yogur alto en proteínas",
      "Banana",
      "Leche",
      "Cacao"
    ]
  },
  {
    "codigo": "M9",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Merienda",
    "nombre": "Panqueques de banana, huevo y avena con yogur alto en proteínas",
    "marcas": [],
    "alimentos": [
      "Banana",
      "Huevo",
      "Yogur alto en proteínas",
      "Avena",
      "Aceite"
    ]
  },
  {
    "codigo": "M10",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Merienda",
    "nombre": "Hummus con bastones de zanahoria y pepino",
    "marcas": [],
    "alimentos": [
      "Garbanzos",
      "Pasta de maní sin azúcar",
      "Zanahoria",
      "Pepino",
      "Aceite"
    ]
  },
  {
    "codigo": "M11",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Merienda",
    "nombre": "Galletas de arroz con huevo y queso untable",
    "marcas": [],
    "alimentos": [
      "Galletas de arroz",
      "Huevo",
      "Claras",
      "Queso untable"
    ]
  },
  {
    "codigo": "M12",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Merienda",
    "nombre": "Crepes de harina de garbanzos y espinaca rellenos de ricota",
    "marcas": [],
    "alimentos": [
      "Harina de garbanzos",
      "Ricota",
      "Huevo",
      "Agua",
      "Aceite",
      "Espinaca"
    ]
  },
  {
    "codigo": "M13",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Merienda",
    "nombre": "Bowl de yogur alto en proteínas, manzana y almendras",
    "marcas": [],
    "alimentos": [
      "Yogur alto en proteínas",
      "Manzana",
      "Almendras"
    ]
  },
  {
    "codigo": "M14",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Merienda",
    "nombre": "Tostadas integrales con pasta de maní y banana",
    "marcas": [],
    "alimentos": [
      "Pan integral",
      "Pasta de maní sin azúcar",
      "Banana"
    ]
  },
  {
    "codigo": "M15",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Merienda",
    "nombre": "Tostadas sin TACC con atún y palta",
    "marcas": [],
    "alimentos": [
      "Pan sin TACC",
      "Atún",
      "Palta"
    ]
  },
  {
    "codigo": "M16",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Merienda",
    "nombre": "Muffins de avena y manzana",
    "marcas": [],
    "alimentos": [
      "Avena",
      "Manzana",
      "Huevo",
      "Leche",
      "Polvo de hornear"
    ]
  },
  {
    "codigo": "C9B",
    "origen": {
      "tipo": "alternativa",
      "idOriginal": "C9"
    },
    "estado": "pendiente_validacion",
    "comida": "Cena",
    "nombre": "Ensalada de pollo, quinoa y vegetales",
    "marcas": [],
    "alimentos": [
      "Pollo",
      "Quinoa",
      "Tomate",
      "Rúcula",
      "Zanahoria",
      "Palta",
      "Aceite"
    ]
  },
  {
    "codigo": "C11B",
    "origen": {
      "tipo": "alternativa",
      "idOriginal": "C11"
    },
    "estado": "pendiente_validacion",
    "comida": "Cena",
    "nombre": "Hamburguesas de lentejas y soja texturizada con batatas al horno",
    "marcas": [],
    "alimentos": [
      "Lentejas",
      "Soja texturizada",
      "Huevo",
      "Harina de garbanzos",
      "Batata",
      "Lechuga",
      "Aceite"
    ]
  },
  {
    "codigo": "C12B",
    "origen": {
      "tipo": "alternativa",
      "idOriginal": "C12"
    },
    "estado": "pendiente_validacion",
    "comida": "Cena",
    "nombre": "Zucchini rellenos de ricota y espinaca, gratinados con queso",
    "marcas": [],
    "alimentos": [
      "Zucchini",
      "Ricota",
      "Espinaca",
      "Queso cremoso",
      "Huevo",
      "Aceite"
    ]
  },
  {
    "codigo": "C13B",
    "origen": {
      "tipo": "alternativa",
      "idOriginal": "C13"
    },
    "estado": "pendiente_validacion",
    "comida": "Cena",
    "nombre": "Lentejas guisadas con zanahoria, cebolla y huevo duro",
    "marcas": [],
    "alimentos": [
      "Lentejas",
      "Huevo",
      "Zanahoria",
      "Cebolla",
      "Salsa de tomate",
      "Aceite"
    ]
  },
  {
    "codigo": "C16",
    "origen": {
      "tipo": "adicional"
    },
    "estado": "pendiente_validacion",
    "comida": "Cena",
    "nombre": "Pizza con base de harina de garbanzos, ricota, espinaca, queso y soja texturizada",
    "marcas": [],
    "alimentos": [
      "Harina de garbanzos",
      "Ricota",
      "Queso cremoso",
      "Espinaca",
      "Salsa de tomate",
      "Soja texturizada",
      "Agua",
      "Aceite"
    ]
  }
];

export const INGREDIENTES_POR_CODIGO: Record<string, IngredienteDetalle[]> = {
  "D1": [
    {
      "alimento": "Fajita",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad (40 g)",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tortilla integral",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso Port Salut",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso port salut",
      "cantidadAprobada": true
    },
    {
      "alimento": "Espinaca",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "3/4 plato playo de hojas crudas aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "espinaca",
      "cantidadAprobada": true
    }
  ],
  "D2": [
    {
      "alimento": "Yogur alto en proteínas",
      "cantidad": 200,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "yogur alto en proteínas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Granola",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "granola sin TACC",
      "cantidadAprobada": true
    },
    {
      "alimento": "Leche en polvo",
      "cantidad": 20,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "leche en polvo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Frutilla",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "frutillas",
      "cantidadAprobada": true
    }
  ],
  "D3": [
    {
      "alimento": "Pan integral",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 rodajas (50 g)",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pan integral",
      "cantidadAprobada": true
    },
    {
      "alimento": "Ricota",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "ricota",
      "cantidadAprobada": true
    },
    {
      "alimento": "Espinaca",
      "cantidad": 30,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2/3 plato playo de hojas crudas aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "espinaca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    }
  ],
  "D4": [
    {
      "alimento": "Avena",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "avena",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Leche",
      "cantidad": 50,
      "unidad": "ml",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "leche",
      "cantidadAprobada": true
    },
    {
      "alimento": "Yogur alto en proteínas",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "yogur alto en proteínas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Pasta de maní sin azúcar",
      "cantidad": 20,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pasta de maní",
      "cantidadAprobada": true
    },
    {
      "alimento": "Banana",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "banana",
      "cantidadAprobada": true
    }
  ],
  "D5": [
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Claras",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 y 3/4 claras aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "claras",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    }
  ],
  "D6": [
    {
      "alimento": "Ricota",
      "cantidad": 200,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "ricota",
      "cantidadAprobada": true
    },
    {
      "alimento": "Banana",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "banana",
      "cantidadAprobada": true
    },
    {
      "alimento": "Nueces",
      "cantidad": 20,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "nueces",
      "cantidadAprobada": true
    }
  ],
  "D7": [
    {
      "alimento": "Pan sin TACC",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pan sin TACC",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Claras",
      "cantidad": 120,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "3 y 1/2 claras aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "claras",
      "cantidadAprobada": true
    },
    {
      "alimento": "Palta",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "palta",
      "cantidadAprobada": true
    }
  ],
  "D8": [
    {
      "alimento": "Harina de garbanzos",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "harina de garbanzos",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Agua",
      "cantidad": 80,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1/3 taza de té aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "agua",
      "cantidadAprobada": true
    }
  ],
  "D9": [
    {
      "alimento": "Tofu",
      "cantidad": 220,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tofu firme",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    },
    {
      "alimento": "Espinaca",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 plato playo de hojas crudas aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "espinaca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "D10": [
    {
      "alimento": "Galletas de arroz",
      "cantidad": 30,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "galletas de arroz",
      "cantidadAprobada": true
    },
    {
      "alimento": "Ricota",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "ricota",
      "cantidadAprobada": true
    },
    {
      "alimento": "Frutilla",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "frutillas",
      "cantidadAprobada": true
    }
  ],
  "D11": [
    {
      "alimento": "Yogur alto en proteínas",
      "cantidad": 200,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "yogur alto en proteínas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Chía",
      "cantidad": 20,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "chía",
      "cantidadAprobada": true
    },
    {
      "alimento": "Frutilla",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "frutillas",
      "cantidadAprobada": true
    }
  ],
  "D12": [
    {
      "alimento": "Leche",
      "cantidad": 200,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 taza de té aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "leche",
      "cantidadAprobada": true
    },
    {
      "alimento": "Yogur alto en proteínas",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "yogur alto en proteínas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Banana",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "banana",
      "cantidadAprobada": true
    },
    {
      "alimento": "Cacao",
      "cantidad": 5,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "cacao",
      "cantidadAprobada": true
    }
  ],
  "D13": [
    {
      "alimento": "Pan integral",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 y 1/3 rodajas estándar tipo molde aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pan integral",
      "cantidadAprobada": true
    },
    {
      "alimento": "Garbanzos",
      "cantidad": 100,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "1/2 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "garbanzos cocidos",
      "cantidadAprobada": true
    },
    {
      "alimento": "Pasta de maní sin azúcar",
      "cantidad": 10,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pasta de maní",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "D14": [
    {
      "alimento": "Quinoa",
      "cantidad": 50,
      "unidad": "g",
      "estado": "seco",
      "rendimientoRevisado": false,
      "referenciaComposicion": "quinoa seca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Leche",
      "cantidad": 200,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 taza de té aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "leche",
      "cantidadAprobada": true
    },
    {
      "alimento": "Manzana",
      "cantidad": 120,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "manzana",
      "cantidadAprobada": true
    },
    {
      "alimento": "Nueces",
      "cantidad": 15,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "nueces",
      "cantidadAprobada": true
    }
  ],
  "D15": [
    {
      "alimento": "Pan integral",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 y 1/3 rodajas estándar tipo molde aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pan integral",
      "cantidadAprobada": true
    },
    {
      "alimento": "Pollo",
      "cantidad": 80,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pollo cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 30,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    }
  ],
  "D16": [
    {
      "alimento": "Avena",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "avena",
      "cantidadAprobada": true
    },
    {
      "alimento": "Manzana",
      "cantidad": 120,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "manzana",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Leche",
      "cantidad": 50,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1/4 taza de té aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "leche",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "A1": [
    {
      "alimento": "Lentejas",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "3/4 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "lentejas cocidas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Lechuga",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 plato playo de hojas crudas aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "lechuga",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    }
  ],
  "A2": [
    {
      "alimento": "Fideos de arroz",
      "cantidad": 70,
      "unidad": "g",
      "estado": "seco",
      "rendimientoRevisado": false,
      "referenciaComposicion": "fideos de arroz secos",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tofu",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tofu firme",
      "cantidadAprobada": true
    },
    {
      "alimento": "Brócoli",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "brócoli",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    },
    {
      "alimento": "Cebolla",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "cebolla",
      "cantidadAprobada": true
    }
  ],
  "A3": [
    {
      "alimento": "Fajita",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tortilla integral",
      "cantidadAprobada": true
    },
    {
      "alimento": "Porotos colorados",
      "cantidad": 100,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "porotos cocidos",
      "cantidadAprobada": true
    },
    {
      "alimento": "Soja texturizada",
      "cantidad": 30,
      "unidad": "g",
      "estado": "seco",
      "rendimientoRevisado": false,
      "referenciaComposicion": "soja texturizada seca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Cebolla",
      "cantidad": 20,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "cebolla",
      "cantidadAprobada": true
    },
    {
      "alimento": "Morrón",
      "cantidad": 20,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "morrón",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 20,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    }
  ],
  "A4": [
    {
      "alimento": "Arroz integral",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "1 y 1/4 medios platos aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "arroz integral cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Atún",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "3/4 lata chica escurrida aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "atún escurrido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    },
    {
      "alimento": "Cebolla",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "cebolla",
      "cantidadAprobada": true
    },
    {
      "alimento": "Morrón",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "morrón",
      "cantidadAprobada": true
    }
  ],
  "A4B": [
    {
      "alimento": "Arroz integral",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "1 y 1/4 medios platos aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "arroz integral cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Atún",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "3/4 lata chica escurrida aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "atún escurrido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    },
    {
      "alimento": "Pepino",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pepino",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "A5": [
    {
      "alimento": "Carne vacuna (bife)",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "carne vacuna cocida",
      "cantidadAprobada": true
    },
    {
      "alimento": "Lechuga",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "lechuga",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    }
  ],
  "A5B": [
    {
      "alimento": "Carne vacuna (bife)",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "carne vacuna cocida",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    },
    {
      "alimento": "Choclo",
      "cantidad": 60,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "1/3 taza de desayuno de granos aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "choclo cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "A6": [
    {
      "alimento": "Fideos de arroz",
      "cantidad": 60,
      "unidad": "g",
      "estado": "seco",
      "rendimientoRevisado": false,
      "referenciaComposicion": "fideos de arroz secos",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tofu",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tofu firme",
      "cantidadAprobada": true
    },
    {
      "alimento": "Brócoli",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "brócoli",
      "cantidadAprobada": true
    },
    {
      "alimento": "Morrón",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "morrón",
      "cantidadAprobada": true
    },
    {
      "alimento": "Cebolla",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "cebolla",
      "cantidadAprobada": true
    }
  ],
  "A7": [
    {
      "alimento": "Merluza",
      "cantidad": 150,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "merluza cocida",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zucchini",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zucchini",
      "cantidadAprobada": true
    },
    {
      "alimento": "Morrón",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "morrón",
      "cantidadAprobada": true
    },
    {
      "alimento": "Berenjena",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "berenjena",
      "cantidadAprobada": true
    }
  ],
  "A8": [
    {
      "alimento": "Harina integral",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "harina integral",
      "cantidadAprobada": true
    },
    {
      "alimento": "Pollo",
      "cantidad": 60,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pollo cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Salsa de tomate",
      "cantidad": 30,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate triturado",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 25,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Levadura seca",
      "cantidad": 1,
      "unidad": "g",
      "estado": "seco",
      "rendimientoRevisado": false,
      "referenciaComposicion": "levadura seca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Agua",
      "cantidad": 26,
      "unidad": "ml",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "agua",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 3,
      "unidad": "ml",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "A9": [
    {
      "alimento": "Zapallito",
      "cantidad": 200,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zapallito",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Pan integral",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 rodajas (25 g cada una)",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pan integral",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    }
  ],
  "A9B": [
    {
      "alimento": "Zapallito",
      "cantidad": 200,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zapallito",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Cebolla",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "cebolla",
      "cantidadAprobada": true
    },
    {
      "alimento": "Morrón",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "morrón",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "A10": [
    {
      "alimento": "Masa de tarta",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "masa de tarta",
      "cantidadAprobada": true
    },
    {
      "alimento": "Ricota",
      "cantidad": 120,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "ricota",
      "cantidadAprobada": true
    },
    {
      "alimento": "Acelga",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "acelga",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Lechuga",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 plato playo de hojas crudas aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "lechuga",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    },
    {
      "alimento": "Soja texturizada",
      "cantidad": 10,
      "unidad": "g",
      "estado": "seco",
      "rendimientoRevisado": false,
      "referenciaComposicion": "soja texturizada seca",
      "cantidadAprobada": true
    }
  ],
  "A11": [
    {
      "alimento": "Tofu",
      "cantidad": 180,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tofu firme",
      "cantidadAprobada": true
    },
    {
      "alimento": "Quinoa",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "quinoa cocida",
      "cantidadAprobada": true
    },
    {
      "alimento": "Brócoli",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "brócoli",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    },
    {
      "alimento": "Morrón",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "morrón",
      "cantidadAprobada": true
    }
  ],
  "A12": [
    {
      "alimento": "Garbanzos",
      "cantidad": 180,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "1 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "garbanzos cocidos",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    },
    {
      "alimento": "Lechuga",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 plato playo de hojas crudas aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "lechuga",
      "cantidadAprobada": true
    }
  ],
  "A13": [
    {
      "alimento": "Papa",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "papa",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zucchini",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zucchini",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Lechuga",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "lechuga",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    }
  ],
  "A14": [
    {
      "alimento": "Quinoa",
      "cantidad": 100,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "quinoa cocida",
      "cantidadAprobada": true
    },
    {
      "alimento": "Porotos colorados",
      "cantidad": 150,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "3/4 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "porotos cocidos",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Choclo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "1/3 taza de desayuno de granos aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "choclo cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Palta",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "palta",
      "cantidadAprobada": true
    }
  ],
  "A15": [
    {
      "alimento": "Pollo",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pollo cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Quinoa",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "quinoa cocida",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zucchini",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zucchini",
      "cantidadAprobada": true
    },
    {
      "alimento": "Morrón",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "morrón",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "A16": [
    {
      "alimento": "Morrón",
      "cantidad": 180,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "morrón",
      "cantidadAprobada": true
    },
    {
      "alimento": "Soja texturizada",
      "cantidad": 50,
      "unidad": "g",
      "estado": "seco",
      "rendimientoRevisado": false,
      "referenciaComposicion": "soja texturizada seca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Arroz",
      "cantidad": 80,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "3/4 medio plato aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "arroz cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Cebolla",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "cebolla",
      "cantidadAprobada": true
    },
    {
      "alimento": "Salsa de tomate",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate triturado",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "M1": [
    {
      "alimento": "Pan integral",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 rodajas (50 g)",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pan integral",
      "cantidadAprobada": true
    },
    {
      "alimento": "Pollo",
      "cantidad": 80,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pollo cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso Port Salut",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso port salut",
      "cantidadAprobada": true
    },
    {
      "alimento": "Palta",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "palta",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    }
  ],
  "M2": [
    {
      "alimento": "Avena",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "avena",
      "cantidadAprobada": true
    },
    {
      "alimento": "Leche en polvo",
      "cantidad": 20,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "leche en polvo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Leche descremada",
      "cantidad": 200,
      "unidad": "ml",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "leche descremada",
      "cantidadAprobada": true
    },
    {
      "alimento": "Pasta de maní sin azúcar",
      "cantidad": 15,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pasta de maní",
      "cantidadAprobada": true
    },
    {
      "alimento": "Frutilla",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "frutillas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Coco rallado",
      "cantidad": 10,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "coco rallado",
      "cantidadAprobada": true
    }
  ],
  "M3": [
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Jamón cocido",
      "cantidad": 50,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "2 y 1/2 fetas aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "jamón cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Palta",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "palta",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso Port Salut",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso port salut",
      "cantidadAprobada": true
    }
  ],
  "M4": [
    {
      "alimento": "Yogur alto en proteínas",
      "cantidad": 200,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "yogur alto en proteínas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Frutilla",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "frutillas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Banana",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "banana",
      "cantidadAprobada": true
    },
    {
      "alimento": "Pasta de maní sin azúcar",
      "cantidad": 20,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pasta de maní",
      "cantidadAprobada": true
    }
  ],
  "M5": [
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 70,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomates cherry",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomates cherry",
      "cantidadAprobada": true
    },
    {
      "alimento": "Remolacha",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "remolacha",
      "cantidadAprobada": true
    }
  ],
  "M6": [
    {
      "alimento": "Galletas de arroz integral Sin TACC",
      "cantidad": 30,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "4 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "Galletas de arroz integral Sin TACC",
      "cantidadAprobada": true
    },
    {
      "alimento": "Ricota",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "ricota",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    }
  ],
  "M7": [
    {
      "alimento": "Ricota",
      "cantidad": 120,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "ricota",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Harina de arroz",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "harina de arroz",
      "cantidadAprobada": true
    },
    {
      "alimento": "Polvo de hornear",
      "cantidad": 3,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "polvo de hornear",
      "cantidadAprobada": true
    }
  ],
  "M8": [
    {
      "alimento": "Yogur alto en proteínas",
      "cantidad": 200,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "yogur alto en proteínas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Banana",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "banana",
      "cantidadAprobada": true
    },
    {
      "alimento": "Leche",
      "cantidad": 100,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1/2 taza de té aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "leche",
      "cantidadAprobada": true
    },
    {
      "alimento": "Cacao",
      "cantidad": 5,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "cacao",
      "cantidadAprobada": true
    }
  ],
  "M9": [
    {
      "alimento": "Banana",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "banana",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Yogur alto en proteínas",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "yogur alto en proteínas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Avena",
      "cantidad": 30,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "avena",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "M10": [
    {
      "alimento": "Garbanzos",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "2/3 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "garbanzos cocidos",
      "cantidadAprobada": true
    },
    {
      "alimento": "Pasta de maní sin azúcar",
      "cantidad": 15,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pasta de maní",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    },
    {
      "alimento": "Pepino",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pepino",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "M11": [
    {
      "alimento": "Galletas de arroz",
      "cantidad": 30,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "galletas de arroz",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Claras",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 y 3/4 claras aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "claras",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso untable",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 y 2/3 cucharadas soperas colmadas aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso untable",
      "cantidadAprobada": true
    }
  ],
  "M12": [
    {
      "alimento": "Harina de garbanzos",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "harina de garbanzos",
      "cantidadAprobada": true
    },
    {
      "alimento": "Ricota",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "ricota",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Agua",
      "cantidad": 80,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1/3 taza de té aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "agua",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    },
    {
      "alimento": "Espinaca",
      "cantidad": 30,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "espinaca",
      "cantidadAprobada": true
    }
  ],
  "M13": [
    {
      "alimento": "Yogur alto en proteínas",
      "cantidad": 200,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "yogur alto en proteínas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Manzana",
      "cantidad": 120,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "manzana",
      "cantidadAprobada": true
    },
    {
      "alimento": "Almendras",
      "cantidad": 20,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "almendras",
      "cantidadAprobada": true
    }
  ],
  "M14": [
    {
      "alimento": "Pan integral",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 y 1/3 rodajas estándar tipo molde aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pan integral",
      "cantidadAprobada": true
    },
    {
      "alimento": "Pasta de maní sin azúcar",
      "cantidad": 20,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pasta de maní",
      "cantidadAprobada": true
    },
    {
      "alimento": "Banana",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "banana",
      "cantidadAprobada": true
    }
  ],
  "M15": [
    {
      "alimento": "Pan sin TACC",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pan sin TACC",
      "cantidadAprobada": true
    },
    {
      "alimento": "Atún",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "3/4 lata chica escurrida aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "atún escurrido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Palta",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "palta",
      "cantidadAprobada": true
    }
  ],
  "M16": [
    {
      "alimento": "Avena",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "avena",
      "cantidadAprobada": true
    },
    {
      "alimento": "Manzana",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "manzana",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Leche",
      "cantidad": 50,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1/4 taza de té aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "leche",
      "cantidadAprobada": true
    },
    {
      "alimento": "Polvo de hornear",
      "cantidad": 3,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "polvo de hornear",
      "cantidadAprobada": true
    }
  ],
  "C1": [
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Espinaca",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 plato playo de hojas crudas aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "espinaca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Champiñones",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "champiñones",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    },
    {
      "alimento": "Cebolla",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "cebolla",
      "cantidadAprobada": true
    }
  ],
  "C2": [
    {
      "alimento": "Arroz integral",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "1 y 1/4 medios platos aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "arroz integral cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tofu",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tofu firme",
      "cantidadAprobada": true
    },
    {
      "alimento": "Brócoli",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "brócoli",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zucchini",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zucchini",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    }
  ],
  "C3": [
    {
      "alimento": "Masa de tarta",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "masa de tarta",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zucchini",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zucchini",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    },
    {
      "alimento": "Cebolla",
      "cantidad": 30,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "cebolla",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Soja texturizada",
      "cantidad": 30,
      "unidad": "g",
      "estado": "seco",
      "rendimientoRevisado": false,
      "referenciaComposicion": "soja texturizada seca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomates cherry",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomates cherry",
      "cantidadAprobada": true
    }
  ],
  "C4": [
    {
      "alimento": "Carne picada",
      "cantidad": 150,
      "unidad": "g",
      "estado": "crudo",
      "rendimientoRevisado": false,
      "referenciaComposicion": "carne picada cruda",
      "cantidadAprobada": true
    },
    {
      "alimento": "Arroz",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "1 y 1/4 medios platos aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "arroz cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zucchini",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zucchini",
      "cantidadAprobada": true
    },
    {
      "alimento": "Salsa de tomate",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate triturado",
      "cantidadAprobada": true
    }
  ],
  "C5": [
    {
      "alimento": "Pollo",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pollo cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Papa",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "papa",
      "cantidadAprobada": true
    },
    {
      "alimento": "Calabaza",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "calabaza",
      "cantidadAprobada": true
    }
  ],
  "C6": [
    {
      "alimento": "Garbanzos",
      "cantidad": 180,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "1 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "garbanzos cocidos",
      "cantidadAprobada": true
    },
    {
      "alimento": "Cebolla",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "cebolla",
      "cantidadAprobada": true
    },
    {
      "alimento": "Papa",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "papa",
      "cantidadAprobada": true
    },
    {
      "alimento": "Brócoli",
      "cantidad": 120,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "brócoli",
      "cantidadAprobada": true
    }
  ],
  "C7": [
    {
      "alimento": "Premezcla sin TACC",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "premezcla sin TACC",
      "cantidadAprobada": true
    },
    {
      "alimento": "Mozzarella",
      "cantidad": 30,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "mozzarella",
      "cantidadAprobada": true
    },
    {
      "alimento": "Berenjena",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "berenjena",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 30,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceitunas",
      "cantidad": 10,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceitunas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Soja texturizada",
      "cantidad": 20,
      "unidad": "g",
      "estado": "seco",
      "rendimientoRevisado": false,
      "referenciaComposicion": "soja texturizada seca",
      "cantidadAprobada": true
    }
  ],
  "C8": [
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    }
  ],
  "C9": [
    {
      "alimento": "Pollo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pollo cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Quinoa",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "quinoa cocida",
      "cantidadAprobada": true
    },
    {
      "alimento": "Arroz",
      "cantidad": 60,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "arroz cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zucchini",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zucchini",
      "cantidadAprobada": true
    },
    {
      "alimento": "Morrón",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "morrón",
      "cantidadAprobada": true
    },
    {
      "alimento": "Berenjena",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "berenjena",
      "cantidadAprobada": true
    }
  ],
  "C9B": [
    {
      "alimento": "Pollo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "pollo cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Quinoa",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "quinoa cocida",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomate",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate",
      "cantidadAprobada": true
    },
    {
      "alimento": "Rúcula",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 plato playo de hojas crudas aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "rúcula",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    },
    {
      "alimento": "Palta",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "palta",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "C10": [
    {
      "alimento": "Lentejas",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "3/4 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "lentejas cocidas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tofu",
      "cantidad": 120,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tofu firme",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    }
  ],
  "C11": [
    {
      "alimento": "Lentejas",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1/2 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "lentejas cocidas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Soja texturizada",
      "cantidad": 30,
      "unidad": "g",
      "estado": "seco",
      "rendimientoRevisado": false,
      "referenciaComposicion": "soja texturizada seca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Choclo",
      "cantidad": 80,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "choclo cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    }
  ],
  "C11B": [
    {
      "alimento": "Lentejas",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1/2 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "lentejas cocidas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Soja texturizada",
      "cantidad": 30,
      "unidad": "g",
      "estado": "seco",
      "rendimientoRevisado": false,
      "referenciaComposicion": "soja texturizada seca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Harina de garbanzos",
      "cantidad": 20,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "harina de garbanzos",
      "cantidadAprobada": true
    },
    {
      "alimento": "Batata",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "batata",
      "cantidadAprobada": true
    },
    {
      "alimento": "Lechuga",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "lechuga",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "C12": [
    {
      "alimento": "Berenjena",
      "cantidad": 200,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "berenjena",
      "cantidadAprobada": true
    },
    {
      "alimento": "Espinaca",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 y 2/3 platos playos de hojas crudas aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "espinaca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Choclo",
      "cantidad": 80,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "choclo cocido",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomates cherry",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomates cherry",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Rebozador",
      "cantidad": 30,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "rebozador",
      "cantidadAprobada": true
    }
  ],
  "C12B": [
    {
      "alimento": "Zucchini",
      "cantidad": 250,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zucchini",
      "cantidadAprobada": true
    },
    {
      "alimento": "Ricota",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "ricota",
      "cantidadAprobada": true
    },
    {
      "alimento": "Espinaca",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 y 2/3 platos playos de hojas crudas aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "espinaca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 50,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 unidad aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "C13": [
    {
      "alimento": "Lentejas",
      "cantidad": 200,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "lentejas cocidas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    },
    {
      "alimento": "Calabaza",
      "cantidad": 150,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "calabaza",
      "cantidadAprobada": true
    },
    {
      "alimento": "Cebolla",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "cebolla",
      "cantidadAprobada": true
    }
  ],
  "C13B": [
    {
      "alimento": "Lentejas",
      "cantidad": 200,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "1 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "lentejas cocidas",
      "cantidadAprobada": true
    },
    {
      "alimento": "Huevo",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "medidaCasera": "2 unidades aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "huevo",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    },
    {
      "alimento": "Cebolla",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "cebolla",
      "cantidadAprobada": true
    },
    {
      "alimento": "Salsa de tomate",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate triturado",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 5,
      "unidad": "ml",
      "estado": "no_aplica",
      "medidaCasera": "1 cucharadita de té",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ],
  "C14": [
    {
      "alimento": "Tofu",
      "cantidad": 220,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tofu firme",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zucchini",
      "cantidad": 120,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zucchini",
      "cantidadAprobada": true
    },
    {
      "alimento": "Morrón",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "morrón",
      "cantidadAprobada": true
    },
    {
      "alimento": "Choclo",
      "cantidad": 80,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "1/2 taza de desayuno de granos aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "choclo cocido",
      "cantidadAprobada": true
    }
  ],
  "C15": [
    {
      "alimento": "Quinoa",
      "cantidad": 120,
      "unidad": "g",
      "estado": "cocido",
      "rendimientoRevisado": false,
      "referenciaComposicion": "quinoa cocida",
      "cantidadAprobada": true
    },
    {
      "alimento": "Garbanzos",
      "cantidad": 150,
      "unidad": "g",
      "estado": "cocido",
      "medidaCasera": "3/4 plato playo aprox.",
      "rendimientoRevisado": false,
      "referenciaComposicion": "garbanzos cocidos",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Tomates cherry",
      "cantidad": 100,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomates cherry",
      "cantidadAprobada": true
    },
    {
      "alimento": "Zanahoria",
      "cantidad": 80,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "zanahoria",
      "cantidadAprobada": true
    }
  ],
  "C16": [
    {
      "alimento": "Harina de garbanzos",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "harina de garbanzos",
      "cantidadAprobada": true
    },
    {
      "alimento": "Ricota",
      "cantidad": 60,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "ricota",
      "cantidadAprobada": true
    },
    {
      "alimento": "Queso cremoso",
      "cantidad": 25,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "queso cremoso",
      "cantidadAprobada": true
    },
    {
      "alimento": "Espinaca",
      "cantidad": 40,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "espinaca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Salsa de tomate",
      "cantidad": 30,
      "unidad": "g",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "tomate triturado",
      "cantidadAprobada": true
    },
    {
      "alimento": "Soja texturizada",
      "cantidad": 10,
      "unidad": "g",
      "estado": "seco",
      "rendimientoRevisado": false,
      "referenciaComposicion": "soja texturizada seca",
      "cantidadAprobada": true
    },
    {
      "alimento": "Agua",
      "cantidad": 57,
      "unidad": "ml",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "agua",
      "cantidadAprobada": true
    },
    {
      "alimento": "Aceite",
      "cantidad": 3,
      "unidad": "ml",
      "estado": "no_aplica",
      "rendimientoRevisado": false,
      "referenciaComposicion": "aceite",
      "cantidadAprobada": true
    }
  ]
};

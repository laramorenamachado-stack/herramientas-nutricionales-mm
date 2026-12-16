// Archivo generado automáticamente por scripts/generarDatosV6.mjs a partir de datos_v6/*.csv.
// No editar manualmente.

import type { Alimento, EstadoGluten } from '../../types';

export interface RenombreAlimento {
  nombreAnterior: string;
  nombreNuevo: string;
  origen: string;
}

export interface RegistroEstadoGluten {
  alimento: string;
  estadoGluten: EstadoGluten;
}

export const ALIMENTOS_NUEVOS: Alimento[] = [
  {
    "nombre": "Aceite",
    "categoria": "Grasas, frutos secos y semillas",
    "etiquetas": []
  },
  {
    "nombre": "Agua",
    "categoria": "Otros",
    "etiquetas": []
  },
  {
    "nombre": "Almendras",
    "categoria": "Grasas, frutos secos y semillas",
    "etiquetas": []
  },
  {
    "nombre": "Batata",
    "categoria": "Cereales, papa y legumbres",
    "etiquetas": []
  },
  {
    "nombre": "Cacao",
    "categoria": "Otros",
    "etiquetas": []
  },
  {
    "nombre": "Chía",
    "categoria": "Grasas, frutos secos y semillas",
    "etiquetas": []
  },
  {
    "nombre": "Claras",
    "categoria": "Carnes y huevos",
    "etiquetas": []
  },
  {
    "nombre": "Galletas de arroz",
    "categoria": "Cereales, papa y legumbres",
    "etiquetas": []
  },
  {
    "nombre": "Harina de arroz",
    "categoria": "Cereales, papa y legumbres",
    "etiquetas": []
  },
  {
    "nombre": "Harina de garbanzos",
    "categoria": "Cereales, papa y legumbres",
    "etiquetas": []
  },
  {
    "nombre": "Harina integral",
    "categoria": "Cereales, papa y legumbres",
    "etiquetas": [
      "gluten"
    ]
  },
  {
    "nombre": "Jamón cocido",
    "categoria": "Carnes y huevos",
    "etiquetas": [
      "carne"
    ]
  },
  {
    "nombre": "Levadura seca",
    "categoria": "Otros",
    "etiquetas": []
  },
  {
    "nombre": "Manzana",
    "categoria": "Frutas y verduras",
    "etiquetas": []
  },
  {
    "nombre": "Masa de tarta sin TACC",
    "categoria": "Cereales, papa y legumbres",
    "etiquetas": []
  },
  {
    "nombre": "Merluza",
    "categoria": "Carnes y huevos",
    "etiquetas": [
      "pescado"
    ]
  },
  {
    "nombre": "Nueces",
    "categoria": "Grasas, frutos secos y semillas",
    "etiquetas": []
  },
  {
    "nombre": "Pan sin TACC",
    "categoria": "Cereales, papa y legumbres",
    "etiquetas": []
  },
  {
    "nombre": "Pepino",
    "categoria": "Frutas y verduras",
    "etiquetas": []
  },
  {
    "nombre": "Polvo de hornear",
    "categoria": "Otros",
    "etiquetas": []
  },
  {
    "nombre": "Queso cremoso",
    "categoria": "Lácteos",
    "etiquetas": []
  },
  {
    "nombre": "Queso untable",
    "categoria": "Lácteos",
    "etiquetas": []
  },
  {
    "nombre": "Rebozador",
    "categoria": "Cereales, papa y legumbres",
    "etiquetas": [
      "gluten"
    ]
  },
  {
    "nombre": "Rúcula",
    "categoria": "Frutas y verduras",
    "etiquetas": []
  },
  {
    "nombre": "Tortilla sin TACC",
    "categoria": "Cereales, papa y legumbres",
    "etiquetas": []
  },
  {
    "nombre": "Quinoa pop",
    "categoria": "Cereales, papa y legumbres",
    "etiquetas": []
  },
  {
    "nombre": "Yogur alto en proteínas",
    "categoria": "Lácteos",
    "etiquetas": []
  },
  {
    "nombre": "Salsa de soja sin TACC",
    "categoria": "Otros",
    "etiquetas": []
  },
  {
    "nombre": "Galletas de arroz integral Sin TACC",
    "categoria": "Cereales, papa y legumbres",
    "etiquetas": []
  },
  {
    "nombre": "Mozzarella",
    "categoria": "Lácteos",
    "etiquetas": []
  }
];

export const RENOMBRES: RenombreAlimento[] = [
  {
    "nombreAnterior": "Queso fresco",
    "nombreNuevo": "Queso cremoso",
    "origen": "paquete"
  },
  {
    "nombreAnterior": "Hojas verdes",
    "nombreNuevo": "Lechuga",
    "origen": "paquete"
  },
  {
    "nombreAnterior": "Pan",
    "nombreNuevo": "Pan integral",
    "origen": "paquete"
  },
  {
    "nombreAnterior": "Lomito",
    "nombreNuevo": "Jamón cocido",
    "origen": "paquete"
  },
  {
    "nombreAnterior": "Queso",
    "nombreNuevo": "Queso cremoso",
    "origen": "auditoría"
  },
  {
    "nombreAnterior": "Pechuga de pollo",
    "nombreNuevo": "Pollo",
    "origen": "auditoría"
  },
  {
    "nombreAnterior": "Pollo o pavo",
    "nombreNuevo": "Pollo",
    "origen": "auditoría"
  },
  {
    "nombreAnterior": "Pescado",
    "nombreNuevo": "Merluza",
    "origen": "auditoría"
  },
  {
    "nombreAnterior": "Harina de avena",
    "nombreNuevo": "Avena",
    "origen": "auditoría"
  },
  {
    "nombreAnterior": "Tacos integrales",
    "nombreNuevo": "Fajita",
    "origen": "auditoría"
  },
  {
    "nombreAnterior": "Pasta de maní sin azúcar o frutos secos",
    "nombreNuevo": "Pasta de maní sin azúcar",
    "origen": "auditoría"
  },
  {
    "nombreAnterior": "Legumbres",
    "nombreNuevo": "Lentejas",
    "origen": "auditoría"
  },
  {
    "nombreAnterior": "Masa de pizza integral",
    "nombreNuevo": "Harina integral",
    "origen": "auditoría"
  },
  {
    "nombreAnterior": "Yogur griego",
    "nombreNuevo": "Yogur alto en proteínas",
    "origen": "decisión 13/12/2026 22:48"
  }
];

export const ESTADO_GLUTEN: RegistroEstadoGluten[] = [
  {
    "alimento": "Aceite",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Aceitunas",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Acelga",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Agua",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Almendras",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Arroz",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Arroz integral",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Atún",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Avena",
    "estadoGluten": "contiene_gluten"
  },
  {
    "alimento": "Avena sin TACC",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Banana",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Batata",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Berenjena",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Brócoli",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Cacao",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Calabaza",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Carne picada",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Carne vacuna (bife)",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Cebolla",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Champiñones",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Choclo",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Chía",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Claras",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Coco rallado",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Quinoa pop",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Espinaca",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Fajita",
    "estadoGluten": "contiene_gluten"
  },
  {
    "alimento": "Fideos de arroz",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Frutas frescas",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Frutilla",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Galletas de arroz",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Garbanzos",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Granola",
    "estadoGluten": "contiene_gluten"
  },
  {
    "alimento": "Granola sin TACC",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Harina de arroz",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Harina de garbanzos",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Harina integral",
    "estadoGluten": "contiene_gluten"
  },
  {
    "alimento": "Huevo",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Jamón cocido",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Leche",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Leche descremada",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Leche en polvo",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Lechuga",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Lentejas",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Levadura seca",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Manzana",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Masa de tarta",
    "estadoGluten": "contiene_gluten"
  },
  {
    "alimento": "Masa de tarta sin TACC",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Merluza",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Morrón",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Nueces",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Palta",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Pan integral",
    "estadoGluten": "contiene_gluten"
  },
  {
    "alimento": "Pan sin TACC",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Papa",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Pasta de maní sin azúcar",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Pepino",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Pollo",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Polvo de hornear",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Porotos colorados",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Premezcla sin TACC",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Queso Port Salut",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Queso cremoso",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Queso untable",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Quinoa",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Rebozador",
    "estadoGluten": "contiene_gluten"
  },
  {
    "alimento": "Remolacha",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Ricota",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Rúcula",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Salsa de soja sin TACC",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Salsa de tomate",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Soja texturizada",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Tofu",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Tomate",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Tomates cherry",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Tortilla sin TACC",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Verduras",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Verduras para asar",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Yogur alto en proteínas",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Zanahoria",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Zapallito",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Zucchini",
    "estadoGluten": "natural"
  },
  {
    "alimento": "Galletas de arroz integral Sin TACC",
    "estadoGluten": "requiere_verificacion"
  },
  {
    "alimento": "Mozzarella",
    "estadoGluten": "requiere_verificacion"
  }
];

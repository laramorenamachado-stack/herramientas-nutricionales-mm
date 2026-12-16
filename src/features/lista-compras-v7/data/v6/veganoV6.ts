// Archivo generado automáticamente por scripts/generarDatosV6.mjs a partir de datos_v6/*.csv.
// No editar manualmente.

export type EstadoVeganoAlimento = 'si' | 'no' | 'verificar';

export const VEGANO_VALIDACION: Record<string, { estado: EstadoVeganoAlimento; motivo: string }> = {
  "Aceite": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Aceitunas": {
    "estado": "verificar",
    "motivo": "Encurtido envasado: falta la lista de ingredientes del producto."
  },
  "Acelga": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Agua": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Almendras": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Arroz": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Arroz integral": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Atún": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Avena": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Avena sin TACC": {
    "estado": "verificar",
    "motivo": "Producto envasado: falta la lista de ingredientes."
  },
  "Banana": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Batata": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Berenjena": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Brócoli": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Cacao": {
    "estado": "verificar",
    "motivo": "La identidad del cacao (amargo o con azúcar) y su lista de ingredientes no están verificadas."
  },
  "Calabaza": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Carne picada": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Carne vacuna (bife)": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Cebolla": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Champiñones": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Choclo": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Chía": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Claras": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Coco rallado": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Quinoa pop": {
    "estado": "verificar",
    "motivo": "Producto envasado: falta la lista de ingredientes."
  },
  "Espinaca": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Fajita": {
    "estado": "verificar",
    "motivo": "Receta propuesta sin validar."
  },
  "Fideos de arroz": {
    "estado": "verificar",
    "motivo": "Producto comercial: la lista de ingredientes del rótulo no está registrada en el catálogo."
  },
  "Frutas frescas": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Frutilla": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Galletas de arroz": {
    "estado": "verificar",
    "motivo": "Producto envasado: falta la lista de ingredientes."
  },
  "Garbanzos": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Granola": {
    "estado": "verificar",
    "motivo": "Producto envasado: puede contener miel, lácteos o huevo."
  },
  "Granola sin TACC": {
    "estado": "verificar",
    "motivo": "Producto envasado: puede contener miel, lácteos o huevo."
  },
  "Harina de arroz": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Harina de garbanzos": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Harina integral": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Huevo": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Jamón cocido": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Leche": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Leche descremada": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Leche en polvo": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Lechuga": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Lentejas": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Levadura seca": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Manzana": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Masa de tarta": {
    "estado": "verificar",
    "motivo": "Producto envasado: puede contener grasa láctea o huevo."
  },
  "Masa de tarta sin TACC": {
    "estado": "verificar",
    "motivo": "Producto envasado: puede contener grasa láctea o huevo."
  },
  "Merluza": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Morrón": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Nueces": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Palta": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Pan integral": {
    "estado": "verificar",
    "motivo": "Producto de panadería: puede contener leche, huevo o miel."
  },
  "Pan sin TACC": {
    "estado": "verificar",
    "motivo": "Producto envasado: puede contener leche o huevo."
  },
  "Papa": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Pasta de maní sin azúcar": {
    "estado": "verificar",
    "motivo": "Producto envasado: falta la lista de ingredientes."
  },
  "Pepino": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Pollo": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Polvo de hornear": {
    "estado": "verificar",
    "motivo": "Producto envasado: falta la lista de ingredientes."
  },
  "Porotos colorados": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Premezcla sin TACC": {
    "estado": "verificar",
    "motivo": "Producto envasado: pendiente de verificar sus instrucciones y su lista de ingredientes."
  },
  "Queso Port Salut": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Queso cremoso": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Queso untable": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Quinoa": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Rebozador": {
    "estado": "verificar",
    "motivo": "Producto envasado: puede contener huevo o leche."
  },
  "Remolacha": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Ricota": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Rúcula": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Salsa de soja sin TACC": {
    "estado": "verificar",
    "motivo": "Producto envasado: falta la lista de ingredientes."
  },
  "Salsa de tomate": {
    "estado": "verificar",
    "motivo": "Producto envasado: falta la lista de ingredientes."
  },
  "Soja texturizada": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Tofu": {
    "estado": "si",
    "motivo": "Alimento a base de soja y agua con coagulante mineral. Se asume que la marca elegida no agrega ingredientes animales."
  },
  "Tomate": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Tomates cherry": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Tortilla sin TACC": {
    "estado": "verificar",
    "motivo": "Producto comercial sin referencia verificada."
  },
  "Verduras": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Verduras para asar": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Yogur alto en proteínas": {
    "estado": "no",
    "motivo": "Ingrediente de origen animal (carne, pescado, huevo o lácteo)."
  },
  "Zanahoria": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Zapallito": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Zucchini": {
    "estado": "si",
    "motivo": "Alimento vegetal de un solo ingrediente o con un procesamiento mínimo."
  },
  "Galletas de arroz integral Sin TACC": {
    "estado": "verificar",
    "motivo": "Referencia comercial pendiente cotejo directo."
  }
};

// Archivo generado automáticamente por scripts/generarDatosV6.mjs a partir de datos_v6/P13_medidas_caseras_consolidado.csv.
// No editar manualmente.
// Solo contiene la "medida visible recomendada" de las filas con estado "Propuesta documentada".
// Las propuestas condicionadas y las filas sin medida visible quedan fuera: se muestra solo el gramaje.

import type { EstadoAlimento, UnidadCantidad } from '../../types';

export interface MedidaCaseraP13 {
  codigo: string;
  sinTacc: boolean;
  alimento: string;
  estado: EstadoAlimento;
  cantidad: number;
  unidad: UnidadCantidad;
  medida: string;
}

export const MEDIDAS_CASERAS_P13: readonly MedidaCaseraP13[] = [
  {
    "codigo": "D1",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "D2",
    "sinTacc": false,
    "alimento": "Yogur alto en proteínas",
    "estado": "no_aplica",
    "cantidad": 200,
    "unidad": "g",
    "medida": "1 pote de 200 g"
  },
  {
    "codigo": "D2",
    "sinTacc": false,
    "alimento": "Leche en polvo",
    "estado": "no_aplica",
    "cantidad": 20,
    "unidad": "g",
    "medida": "3 cucharadas soperas y 1 cucharadita de té al ras"
  },
  {
    "codigo": "D3",
    "sinTacc": false,
    "alimento": "Pan integral",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "2 rodajas de pan tipo molde"
  },
  {
    "codigo": "D3",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "D4",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "D4",
    "sinTacc": false,
    "alimento": "Leche",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "ml",
    "medida": "¼ de taza de 200 ml"
  },
  {
    "codigo": "D4",
    "sinTacc": false,
    "alimento": "Yogur alto en proteínas",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "½ pote de 200 g"
  },
  {
    "codigo": "D5",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "D5",
    "sinTacc": false,
    "alimento": "Claras",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "3 claras aproximadamente"
  },
  {
    "codigo": "D7",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "D7",
    "sinTacc": false,
    "alimento": "Claras",
    "estado": "no_aplica",
    "cantidad": 120,
    "unidad": "g",
    "medida": "3½ claras aproximadamente"
  },
  {
    "codigo": "D8",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "D8",
    "sinTacc": false,
    "alimento": "Queso cremoso",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1½ porciones chicas (5 × 3,5 × 1 cm cada una)"
  },
  {
    "codigo": "D8",
    "sinTacc": false,
    "alimento": "Agua",
    "estado": "no_aplica",
    "cantidad": 80,
    "unidad": "ml",
    "medida": "1 pocillo de café de 80 ml"
  },
  {
    "codigo": "D9",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "D11",
    "sinTacc": false,
    "alimento": "Yogur alto en proteínas",
    "estado": "no_aplica",
    "cantidad": 200,
    "unidad": "g",
    "medida": "1 pote de 200 g"
  },
  {
    "codigo": "D12",
    "sinTacc": false,
    "alimento": "Leche",
    "estado": "no_aplica",
    "cantidad": 200,
    "unidad": "ml",
    "medida": "1 taza de 200 ml"
  },
  {
    "codigo": "D12",
    "sinTacc": false,
    "alimento": "Yogur alto en proteínas",
    "estado": "no_aplica",
    "cantidad": 150,
    "unidad": "g",
    "medida": "¾ de pote de 200 g"
  },
  {
    "codigo": "D12",
    "sinTacc": false,
    "alimento": "Cacao",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "g",
    "medida": "½ cucharada sopera al ras"
  },
  {
    "codigo": "D13",
    "sinTacc": false,
    "alimento": "Pan integral",
    "estado": "no_aplica",
    "cantidad": 60,
    "unidad": "g",
    "medida": "2½ rodajas de pan tipo molde"
  },
  {
    "codigo": "D13",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "D14",
    "sinTacc": false,
    "alimento": "Leche",
    "estado": "no_aplica",
    "cantidad": 200,
    "unidad": "ml",
    "medida": "1 taza de 200 ml"
  },
  {
    "codigo": "D15",
    "sinTacc": false,
    "alimento": "Pan integral",
    "estado": "no_aplica",
    "cantidad": 60,
    "unidad": "g",
    "medida": "2½ rodajas de pan tipo molde"
  },
  {
    "codigo": "D15",
    "sinTacc": false,
    "alimento": "Pollo",
    "estado": "cocido",
    "cantidad": 80,
    "unidad": "g",
    "medida": "1 emincé crudo (16 × 10 cm)"
  },
  {
    "codigo": "D16",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "D16",
    "sinTacc": false,
    "alimento": "Leche",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "ml",
    "medida": "¼ de taza de 200 ml"
  },
  {
    "codigo": "D16",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "A1",
    "sinTacc": false,
    "alimento": "Queso cremoso",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1½ porciones chicas (5 × 3,5 × 1 cm cada una)"
  },
  {
    "codigo": "A4",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "A4B",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "A4B",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "A5B",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "A5B",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "A9",
    "sinTacc": false,
    "alimento": "Queso cremoso",
    "estado": "no_aplica",
    "cantidad": 60,
    "unidad": "g",
    "medida": "1¾ porciones chicas (5 × 3,5 × 1 cm cada una)"
  },
  {
    "codigo": "A9",
    "sinTacc": false,
    "alimento": "Pan integral",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "2 rodajas de pan tipo molde"
  },
  {
    "codigo": "A9",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "A9B",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "A9B",
    "sinTacc": false,
    "alimento": "Queso cremoso",
    "estado": "no_aplica",
    "cantidad": 60,
    "unidad": "g",
    "medida": "1¾ porciones chicas (5 × 3,5 × 1 cm cada una)"
  },
  {
    "codigo": "A9B",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "A10",
    "sinTacc": false,
    "alimento": "Masa de tarta",
    "estado": "no_aplica",
    "cantidad": 60,
    "unidad": "g",
    "medida": "½ tapa de tarta chica"
  },
  {
    "codigo": "A10",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "A12",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "A13",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "A13",
    "sinTacc": false,
    "alimento": "Queso cremoso",
    "estado": "no_aplica",
    "cantidad": 60,
    "unidad": "g",
    "medida": "1¾ porciones chicas (5 × 3,5 × 1 cm cada una)"
  },
  {
    "codigo": "A14",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "A15",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "A16",
    "sinTacc": false,
    "alimento": "Arroz",
    "estado": "cocido",
    "cantidad": 80,
    "unidad": "g",
    "medida": "1½ pocillos de café de 80 ml de arroz cocido"
  },
  {
    "codigo": "A16",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "M1",
    "sinTacc": false,
    "alimento": "Pan integral",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "2 rodajas de pan tipo molde"
  },
  {
    "codigo": "M1",
    "sinTacc": false,
    "alimento": "Pollo",
    "estado": "cocido",
    "cantidad": 80,
    "unidad": "g",
    "medida": "1 emincé crudo (16 × 10 cm)"
  },
  {
    "codigo": "M2",
    "sinTacc": false,
    "alimento": "Leche en polvo",
    "estado": "no_aplica",
    "cantidad": 20,
    "unidad": "g",
    "medida": "3 cucharadas soperas y 1 cucharadita de té al ras"
  },
  {
    "codigo": "M2",
    "sinTacc": false,
    "alimento": "Leche descremada",
    "estado": "no_aplica",
    "cantidad": 200,
    "unidad": "ml",
    "medida": "1 taza de 200 ml"
  },
  {
    "codigo": "M3",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "M3",
    "sinTacc": false,
    "alimento": "Jamón cocido",
    "estado": "cocido",
    "cantidad": 50,
    "unidad": "g",
    "medida": "2½ fetas"
  },
  {
    "codigo": "M4",
    "sinTacc": false,
    "alimento": "Yogur alto en proteínas",
    "estado": "no_aplica",
    "cantidad": 200,
    "unidad": "g",
    "medida": "1 pote de 200 g"
  },
  {
    "codigo": "M5",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "M5",
    "sinTacc": false,
    "alimento": "Queso cremoso",
    "estado": "no_aplica",
    "cantidad": 70,
    "unidad": "g",
    "medida": "2 porciones chicas (5 × 3,5 × 1 cm cada una)"
  },
  {
    "codigo": "M6",
    "sinTacc": false,
    "alimento": "Galletas de arroz integral Sin TACC",
    "estado": "no_aplica",
    "cantidad": 30,
    "unidad": "g",
    "medida": "4 unidades aprox."
  },
  {
    "codigo": "M7",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "M8",
    "sinTacc": false,
    "alimento": "Yogur alto en proteínas",
    "estado": "no_aplica",
    "cantidad": 200,
    "unidad": "g",
    "medida": "1 pote de 200 g"
  },
  {
    "codigo": "M8",
    "sinTacc": false,
    "alimento": "Leche",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "ml",
    "medida": "½ taza de 200 ml"
  },
  {
    "codigo": "M8",
    "sinTacc": false,
    "alimento": "Cacao",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "g",
    "medida": "½ cucharada sopera al ras"
  },
  {
    "codigo": "M9",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "M9",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "M10",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "M11",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "M11",
    "sinTacc": false,
    "alimento": "Claras",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "3 claras aproximadamente"
  },
  {
    "codigo": "M11",
    "sinTacc": false,
    "alimento": "Queso untable",
    "estado": "no_aplica",
    "cantidad": 40,
    "unidad": "g",
    "medida": "4 cucharadas de postre al ras"
  },
  {
    "codigo": "M12",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "M12",
    "sinTacc": false,
    "alimento": "Agua",
    "estado": "no_aplica",
    "cantidad": 80,
    "unidad": "ml",
    "medida": "1 pocillo de café de 80 ml"
  },
  {
    "codigo": "M12",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "M13",
    "sinTacc": false,
    "alimento": "Yogur alto en proteínas",
    "estado": "no_aplica",
    "cantidad": 200,
    "unidad": "g",
    "medida": "1 pote de 200 g"
  },
  {
    "codigo": "M14",
    "sinTacc": false,
    "alimento": "Pan integral",
    "estado": "no_aplica",
    "cantidad": 60,
    "unidad": "g",
    "medida": "2½ rodajas de pan tipo molde"
  },
  {
    "codigo": "M16",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "M16",
    "sinTacc": false,
    "alimento": "Leche",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "ml",
    "medida": "¼ de taza de 200 ml"
  },
  {
    "codigo": "C1",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "C3",
    "sinTacc": false,
    "alimento": "Masa de tarta",
    "estado": "no_aplica",
    "cantidad": 60,
    "unidad": "g",
    "medida": "½ tapa de tarta chica"
  },
  {
    "codigo": "C4",
    "sinTacc": false,
    "alimento": "Arroz",
    "estado": "cocido",
    "cantidad": 120,
    "unidad": "g",
    "medida": "2 pocillos de café de 80 ml de arroz cocido"
  },
  {
    "codigo": "C7",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "C8",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "C8",
    "sinTacc": false,
    "alimento": "Queso cremoso",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1½ porciones chicas (5 × 3,5 × 1 cm cada una)"
  },
  {
    "codigo": "C9",
    "sinTacc": false,
    "alimento": "Arroz",
    "estado": "cocido",
    "cantidad": 60,
    "unidad": "g",
    "medida": "1 pocillo de café de 80 ml de arroz cocido"
  },
  {
    "codigo": "C9B",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "C10",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "C11",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "C11B",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "C11B",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "C12",
    "sinTacc": false,
    "alimento": "Queso cremoso",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1½ porciones chicas (5 × 3,5 × 1 cm cada una)"
  },
  {
    "codigo": "C12",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "C12B",
    "sinTacc": false,
    "alimento": "Queso cremoso",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1½ porciones chicas (5 × 3,5 × 1 cm cada una)"
  },
  {
    "codigo": "C12B",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "C12B",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "C13B",
    "sinTacc": false,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "C13B",
    "sinTacc": false,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "C15",
    "sinTacc": false,
    "alimento": "Queso cremoso",
    "estado": "no_aplica",
    "cantidad": 60,
    "unidad": "g",
    "medida": "1¾ porciones chicas (5 × 3,5 × 1 cm cada una)"
  },
  {
    "codigo": "D1",
    "sinTacc": true,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "D2",
    "sinTacc": true,
    "alimento": "Yogur alto en proteínas",
    "estado": "no_aplica",
    "cantidad": 200,
    "unidad": "g",
    "medida": "1 pote de 200 g"
  },
  {
    "codigo": "D2",
    "sinTacc": true,
    "alimento": "Leche en polvo",
    "estado": "no_aplica",
    "cantidad": 20,
    "unidad": "g",
    "medida": "3 cucharadas soperas y 1 cucharadita de té al ras"
  },
  {
    "codigo": "D3",
    "sinTacc": true,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "D4",
    "sinTacc": true,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "D4",
    "sinTacc": true,
    "alimento": "Leche",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "ml",
    "medida": "¼ de taza de 200 ml"
  },
  {
    "codigo": "D4",
    "sinTacc": true,
    "alimento": "Yogur alto en proteínas",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "½ pote de 200 g"
  },
  {
    "codigo": "D13",
    "sinTacc": true,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "D15",
    "sinTacc": true,
    "alimento": "Pollo",
    "estado": "cocido",
    "cantidad": 80,
    "unidad": "g",
    "medida": "1 emincé crudo (16 × 10 cm)"
  },
  {
    "codigo": "D16",
    "sinTacc": true,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "D16",
    "sinTacc": true,
    "alimento": "Leche",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "ml",
    "medida": "¼ de taza de 200 ml"
  },
  {
    "codigo": "D16",
    "sinTacc": true,
    "alimento": "Aceite",
    "estado": "no_aplica",
    "cantidad": 5,
    "unidad": "ml",
    "medida": "1 cucharadita de té al ras"
  },
  {
    "codigo": "A9",
    "sinTacc": true,
    "alimento": "Queso cremoso",
    "estado": "no_aplica",
    "cantidad": 60,
    "unidad": "g",
    "medida": "1¾ porciones chicas (5 × 3,5 × 1 cm cada una)"
  },
  {
    "codigo": "A9",
    "sinTacc": true,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 100,
    "unidad": "g",
    "medida": "2 unidades"
  },
  {
    "codigo": "A10",
    "sinTacc": true,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "M1",
    "sinTacc": true,
    "alimento": "Pollo",
    "estado": "cocido",
    "cantidad": 80,
    "unidad": "g",
    "medida": "1 emincé crudo (16 × 10 cm)"
  },
  {
    "codigo": "M2",
    "sinTacc": true,
    "alimento": "Leche en polvo",
    "estado": "no_aplica",
    "cantidad": 20,
    "unidad": "g",
    "medida": "3 cucharadas soperas y 1 cucharadita de té al ras"
  },
  {
    "codigo": "M2",
    "sinTacc": true,
    "alimento": "Leche descremada",
    "estado": "no_aplica",
    "cantidad": 200,
    "unidad": "ml",
    "medida": "1 taza de 200 ml"
  },
  {
    "codigo": "M16",
    "sinTacc": true,
    "alimento": "Huevo",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "g",
    "medida": "1 unidad"
  },
  {
    "codigo": "M16",
    "sinTacc": true,
    "alimento": "Leche",
    "estado": "no_aplica",
    "cantidad": 50,
    "unidad": "ml",
    "medida": "¼ de taza de 200 ml"
  }
];

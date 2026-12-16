// Archivo generado automáticamente por scripts/generarDatosV6.mjs a partir de datos_v6/Procedimientos_V6.json.
// No editar manualmente. Los procedimientos no fueron ensayados en cocina (validacionCulinaria: sin_ensayo_experimental).

export interface ProcedimientoV6 {
  codigo: string;
  tipo: 'base' | 'sin_tacc';
  nombre: string;
  pasos: { titulo: string; texto: string }[];
  avisoSinTACC: string;
}

export const PAUTAS_GENERALES_V6 = "Lavá las manos, las superficies y los utensilios. Lavá frutas y verduras con agua potable; no laves carnes crudas. Separá crudos de alimentos listos para consumir. Usá termómetro limpio para comprobar temperaturas internas. Refrigerá perecederos y sobras dentro de 2 horas (1 hora si el ambiente supera 32 °C); recalentá sobras a 74 °C. Para legumbres secas seguí el envase; para porotos colorados secos, remojá, descartá el agua y herví vigorosamente en agua nueva al menos 30 minutos antes de terminar la cocción; no uses solo cocción lenta. Pesá los alimentos con el estado indicado en la tabla de ingredientes. El agua potable de lavado, remojo y cocción es auxiliar, no una nueva cantidad nutricional; el agua cuantificada de las masas sí se respeta.";

export const AVISO_SIN_TACC_V6 = "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud.";

export const PROCEDIMIENTOS_V6: ProcedimientoV6[] = [
  {
    "codigo": "D1",
    "tipo": "base",
    "nombre": "Wrap relleno de huevo, queso y espinaca",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y escurrí la espinaca."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná la espinaca en una sartén antiadherente e incorporá el huevo batido hasta que coagule por completo."
      },
      {
        "titulo": "Calentado",
        "texto": "Calentá la fajita, distribuí el relleno y el queso Port Salut."
      },
      {
        "titulo": "Enrollado",
        "texto": "Enrollá y calentá hasta que el queso se ablande."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D2",
    "tipo": "base",
    "nombre": "Bowl de yogur con granola",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá las frutillas y retirales los cabitos."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá el yogur alto en proteínas con la leche en polvo hasta integrar."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá la granola y las frutillas cortadas al servir."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D3",
    "tipo": "base",
    "nombre": "Tostadas de pan integral con ricota, espinaca y huevo",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y escurrí la espinaca."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná la espinaca en sartén antiadherente e incorporá el huevo hasta que coagule por completo."
      },
      {
        "titulo": "Tostado",
        "texto": "Tostá el pan integral y untalo con la ricota."
      },
      {
        "titulo": "Armado",
        "texto": "Distribuí el revuelto sobre las tostadas."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D4",
    "tipo": "base",
    "nombre": "Panqueques de avena, banana y mantequilla de maní",
    "pasos": [
      {
        "titulo": "Pisado",
        "texto": "Pisá la banana y mezclala con el huevo, la avena y la leche."
      },
      {
        "titulo": "Cocción",
        "texto": "Volcá porciones pequeñas en una sartén antiadherente y cociná ambos lados hasta que el centro esté firme."
      },
      {
        "titulo": "Servido",
        "texto": "Serví con el yogur alto en proteínas y la pasta de maní sin azúcar."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D5",
    "tipo": "base",
    "nombre": "Omelette de huevo, claras, queso y tomate",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el tomate."
      },
      {
        "titulo": "Batido",
        "texto": "Batí el huevo con las claras y volcá en una sartén antiadherente."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá el queso cremoso y doblá el omelette cuando esté firme."
      },
      {
        "titulo": "Terminación",
        "texto": "Terminá de cocinar hasta que no quede huevo líquido y serví con el tomate."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D6",
    "tipo": "base",
    "nombre": "Bowl de ricota, banana y nueces",
    "pasos": [
      {
        "titulo": "Pelado",
        "texto": "Pelá y cortá la banana."
      },
      {
        "titulo": "Armado",
        "texto": "Colocá la ricota en un bowl y desmenuzala con un tenedor."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá la banana y las nueces picadas."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D7",
    "tipo": "base",
    "nombre": "Tostadas sin TACC con huevo revuelto y palta",
    "pasos": [
      {
        "titulo": "Tostado",
        "texto": "Tostá el pan sin TACC en una superficie limpia y exclusiva si corresponde."
      },
      {
        "titulo": "Batido",
        "texto": "Batí el huevo y las claras; cocinalos en sartén antiadherente hasta que coagulen."
      },
      {
        "titulo": "Pisado",
        "texto": "Pisá la palta y distribuí sobre el pan."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá el revuelto y serví."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D8",
    "tipo": "base",
    "nombre": "Panqueques de harina de garbanzos rellenos de queso",
    "pasos": [
      {
        "titulo": "Mezcla",
        "texto": "Mezclá la harina de garbanzos, el huevo y el agua hasta integrar."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná porciones finas en sartén antiadherente, de ambos lados, hasta que estén firmes."
      },
      {
        "titulo": "Relleno",
        "texto": "Rellená con queso cremoso y calentá hasta que se ablande."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D9",
    "tipo": "base",
    "nombre": "Revuelto de tofu con tomate y espinaca",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá el tomate y la espinaca; cortalos y escurrilos."
      },
      {
        "titulo": "Desmenuzado",
        "texto": "Desmenuzá el tofu y saltealo con el aceite."
      },
      {
        "titulo": "Incorporación",
        "texto": "Incorporá el tomate y la espinaca y cociná hasta que estén tiernos."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D10",
    "tipo": "base",
    "nombre": "Galletas de arroz con ricota y frutillas",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá las frutillas."
      },
      {
        "titulo": "Untado",
        "texto": "Untá las galletas de arroz con ricota."
      },
      {
        "titulo": "Armado",
        "texto": "Distribuí las frutillas y serví."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D11",
    "tipo": "base",
    "nombre": "Pudding de chía con yogur alto en proteínas y frutas",
    "pasos": [
      {
        "titulo": "Mezcla",
        "texto": "Mezclá la chía con el yogur alto en proteínas."
      },
      {
        "titulo": "Reposo",
        "texto": "Tapá y refrigerá hasta que la chía se hidrate y espese la mezcla."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá las frutillas; incorporalas al servir."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D12",
    "tipo": "base",
    "nombre": "Licuado de banana, leche, yogur alto en proteínas y cacao",
    "pasos": [
      {
        "titulo": "Pelado",
        "texto": "Pelá y cortá la banana."
      },
      {
        "titulo": "Armado",
        "texto": "Colocá la banana, la leche, el yogur alto en proteínas y el cacao en la licuadora."
      },
      {
        "titulo": "Licuado",
        "texto": "Licuá hasta obtener una mezcla homogénea y serví."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D13",
    "tipo": "base",
    "nombre": "Tostadas integrales con hummus y tomate",
    "pasos": [
      {
        "titulo": "Preparación previa",
        "texto": "Prepará los garbanzos cocidos y escurridos según el peso indicado."
      },
      {
        "titulo": "Procesado",
        "texto": "Procesalos con la pasta de maní sin azúcar y el aceite hasta formar una pasta."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el tomate; tostá el pan integral."
      },
      {
        "titulo": "Untado",
        "texto": "Untá el hummus sobre las tostadas y agregá el tomate."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D14",
    "tipo": "base",
    "nombre": "Porridge de quinoa con leche, manzana y nueces",
    "pasos": [
      {
        "titulo": "Enjuague",
        "texto": "Enjuagá la quinoa seca y escurrila."
      },
      {
        "titulo": "Cocción",
        "texto": "Cocinala con la leche a fuego suave, revolviendo hasta que esté tierna; si hace falta, usá agua de cocción."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá bien la manzana, cortala con piel e incorporala al porridge."
      },
      {
        "titulo": "Servido",
        "texto": "Serví con las nueces picadas."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D15",
    "tipo": "base",
    "nombre": "Tostadas integrales con pollo, queso y tomate",
    "pasos": [
      {
        "titulo": "Cocción",
        "texto": "Cociná el pollo hasta alcanzar 74 °C en el centro y pesá la porción cocida; desmenuzalo."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el tomate."
      },
      {
        "titulo": "Tostado",
        "texto": "Tostá el pan integral y distribuí el pollo, el tomate y el queso cremoso."
      },
      {
        "titulo": "Calentado",
        "texto": "Calentá hasta que el queso se ablande."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D16",
    "tipo": "base",
    "nombre": "Panqueques de manzana y avena",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá bien la manzana y rallala con piel."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclala con la avena, el huevo y la leche."
      },
      {
        "titulo": "Cocción",
        "texto": "Usá el aceite indicado para cocinar pequeñas porciones en sartén."
      },
      {
        "titulo": "Cocción",
        "texto": "Dalas vuelta y cociná hasta que el centro esté firme."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A1",
    "tipo": "base",
    "nombre": "Medallones de lentejas con queso, con ensalada de hojas verdes, tomate y zanahoria",
    "pasos": [
      {
        "titulo": "Preparación previa",
        "texto": "Prepará las lentejas cocidas y escurridas; pisalas hasta formar una pasta."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá con el queso cremoso picado y formá medallones compactos."
      },
      {
        "titulo": "Cocción",
        "texto": "Cocinalos en sartén antiadherente hasta que estén calientes y firmes."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá la lechuga, el tomate y la zanahoria; cortalos y serví como ensalada."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A2",
    "tipo": "base",
    "nombre": "Fideos de arroz salteados con tofu, brócoli, zanahoria y cebolla",
    "pasos": [
      {
        "titulo": "Cocción",
        "texto": "Cociná los fideos de arroz según el envase y escurrilos."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el brócoli, la zanahoria y la cebolla."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná las verduras en sartén antiadherente con un poco de agua de cocción si hace falta."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá el tofu en cubos y los fideos; mezclá y calentá."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A3",
    "tipo": "base",
    "nombre": "Tacos integrales rellenos de porotos colorados y soja texturizada con cebolla, morrón y zanahoria",
    "pasos": [
      {
        "titulo": "Preparación previa",
        "texto": "Prepará los porotos colorados bien cocidos y escurridos siguiendo la pauta general de cocción segura de legumbres. Hidratá la soja texturizada seca según el envase y escurrila bien."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá la cebolla, el morrón y la zanahoria."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná las verduras en sartén antiadherente e incorporá los porotos y la soja hidratada."
      },
      {
        "titulo": "Calentado",
        "texto": "Calentá las fajitas, rellenalas y serví dos tacos. Las cantidades de la tabla corresponden a una persona. La división en porciones es orientativa y no es un rendimiento medido."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A4",
    "tipo": "base",
    "nombre": "Arroz integral con atún, huevo duro, zanahoria, cebolla y morrón",
    "pasos": [
      {
        "titulo": "Cocción",
        "texto": "Cociná el arroz integral y pesá la porción cocida."
      },
      {
        "titulo": "Hervido",
        "texto": "Herví el huevo hasta que clara y yema estén firmes; pelalo y cortalo."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá la zanahoria, la cebolla y el morrón; cocinalos en sartén antiadherente."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá el arroz con las verduras, el atún escurrido y el huevo."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A4B",
    "tipo": "base",
    "nombre": "Bowl de arroz integral, atún y huevo",
    "pasos": [
      {
        "titulo": "Cocción",
        "texto": "Cociná el arroz integral y pesá la porción cocida."
      },
      {
        "titulo": "Hervido",
        "texto": "Herví el huevo hasta que clara y yema estén firmes; pelalo y cortalo."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el tomate y el pepino."
      },
      {
        "titulo": "Armado",
        "texto": "Armá el bowl con arroz, atún escurrido, huevo y verduras; agregá el aceite."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A5",
    "tipo": "base",
    "nombre": "Bife de carne con ensalada de lechuga, tomate y zanahoria",
    "pasos": [
      {
        "titulo": "Cocción",
        "texto": "Cociná el bife en plancha hasta alcanzar al menos 63 °C en el centro y dejalo reposar tres minutos; pesá la porción cocida."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá la lechuga, el tomate y la zanahoria."
      },
      {
        "titulo": "Corte",
        "texto": "Cortá el tomate y la lechuga, rallá la zanahoria y serví junto al bife."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A5B",
    "tipo": "base",
    "nombre": "Bife de carne con ensalada de huevo, zanahoria, tomate y choclo",
    "pasos": [
      {
        "titulo": "Cocción",
        "texto": "Cociná el bife en plancha hasta alcanzar al menos 63 °C en el centro y dejalo reposar tres minutos; pesá la porción cocida."
      },
      {
        "titulo": "Hervido",
        "texto": "Herví el huevo hasta que clara y yema estén firmes."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el tomate y la zanahoria; escurrí el choclo."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá la ensalada con el huevo cortado y el aceite; serví con el bife."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A6",
    "tipo": "base",
    "nombre": "Wok de fideos de arroz con tofu, brócoli, morrón y cebolla",
    "pasos": [
      {
        "titulo": "Cocción",
        "texto": "Cociná los fideos de arroz según el envase y escurrilos."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el brócoli, el morrón y la cebolla."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná las verduras en un wok antiadherente con un poco de agua si hace falta."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá el tofu en cubos y los fideos; mezclá hasta calentar."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A7",
    "tipo": "base",
    "nombre": "Pescado al horno con ensalada de verduras grilladas",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el zucchini, el morrón y la berenjena."
      },
      {
        "titulo": "Grillado",
        "texto": "Grillá las verduras en una plancha antiadherente hasta que estén tiernas."
      },
      {
        "titulo": "Horneado",
        "texto": "Horneá la merluza hasta alcanzar 63 °C en el centro; pesá la porción cocida."
      },
      {
        "titulo": "Servido",
        "texto": "Serví el pescado con las verduras grilladas."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A8",
    "tipo": "base",
    "nombre": "Pizza de masa integral con pollo desmenuzado, salsa de tomate y queso",
    "pasos": [
      {
        "titulo": "Mezcla",
        "texto": "Mezclá la harina integral con la levadura seca, el agua indicada y parte del aceite hasta formar una masa."
      },
      {
        "titulo": "Amasado",
        "texto": "Amasá, tapá y dejá leudar hasta que aumente de volumen."
      },
      {
        "titulo": "Estirado",
        "texto": "Estirá la masa en una pizzera con el resto del aceite y prehorneá hasta que esté firme."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná el pollo hasta alcanzar 74 °C en el centro, pesá la porción cocida y desmenuzalo."
      },
      {
        "titulo": "Armado",
        "texto": "Distribuí la salsa de tomate, el pollo y el queso cremoso sobre la base y horneá hasta que la masa esté cocida y el queso fundido."
      },
      {
        "titulo": "Corte",
        "texto": "Cortá en dos porciones. Las cantidades de la tabla corresponden a una persona. La división en porciones es orientativa y no es un rendimiento medido."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A9",
    "tipo": "base",
    "nombre": "Revuelto de zapallitos con queso y dos rodajas de pan integral",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el zapallito."
      },
      {
        "titulo": "Cocción",
        "texto": "Cocinalo en sartén antiadherente hasta que esté tierno y haya perdido el exceso de líquido."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá el huevo batido y el queso cremoso; revolvé hasta que el huevo coagule por completo."
      },
      {
        "titulo": "Servido",
        "texto": "Serví con el pan integral."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A9B",
    "tipo": "base",
    "nombre": "Revuelto de zapallitos con queso, huevo, cebolla y morrón",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el zapallito, la cebolla y el morrón."
      },
      {
        "titulo": "Salteado",
        "texto": "Salteá las verduras con el aceite hasta que estén tiernas."
      },
      {
        "titulo": "Incorporación",
        "texto": "Incorporá el huevo batido y el queso cremoso."
      },
      {
        "titulo": "Revuelto",
        "texto": "Revolvé hasta que el huevo coagule por completo y serví."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A10",
    "tipo": "base",
    "nombre": "Tarta de ricota, acelga y soja texturizada con ensalada de lechuga y tomate",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cociná la acelga, escurrila bien y picala. Hidratá la soja texturizada seca según el envase y escurrila bien."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá la acelga con la ricota, la soja hidratada y el huevo."
      },
      {
        "titulo": "Armado",
        "texto": "Colocá la masa de tarta en un molde y distribuí el relleno."
      },
      {
        "titulo": "Horneado",
        "texto": "Horneá hasta que la masa esté cocida y el centro alcance 74 °C."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá la lechuga y el tomate, cortá el tomate y serví como ensalada. Serví la tarta en dos porciones con la ensalada. Las cantidades de la tabla corresponden a una persona. La división en porciones es orientativa y no es un rendimiento medido."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A11",
    "tipo": "base",
    "nombre": "Tofu salteado con quinoa, brócoli, zanahoria y morrón",
    "pasos": [
      {
        "titulo": "Enjuague",
        "texto": "Enjuagá y cociná la quinoa; pesá la porción cocida."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el brócoli, la zanahoria y el morrón; cocinalos hasta que estén tiernos."
      },
      {
        "titulo": "Corte",
        "texto": "Cortá el tofu en cubos y doralo en sartén antiadherente."
      },
      {
        "titulo": "Incorporación",
        "texto": "Incorporá las verduras y la quinoa; mezclá y serví."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A12",
    "tipo": "base",
    "nombre": "Ensalada tibia de garbanzos con huevo duro, tomate y hojas verdes",
    "pasos": [
      {
        "titulo": "Preparación previa",
        "texto": "Prepará los garbanzos cocidos y escurridos; entibialos."
      },
      {
        "titulo": "Hervido",
        "texto": "Herví el huevo hasta que clara y yema estén firmes; pelalo y cortalo."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el tomate y la lechuga."
      },
      {
        "titulo": "Combinación",
        "texto": "Combiná los garbanzos tibios con el huevo y las verduras."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A13",
    "tipo": "base",
    "nombre": "Tortilla de papa y zucchini con queso y ensalada de lechuga y tomate",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá la papa y el zucchini; cocinalos hasta que estén tiernos y escurrilos."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá con el huevo batido y el queso cremoso."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná la tortilla en sartén antiadherente de ambos lados hasta que el centro alcance 74 °C."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá la lechuga y el tomate; serví como ensalada."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A14",
    "tipo": "base",
    "nombre": "Bowl de quinoa con porotos colorados, huevo duro, choclo y palta",
    "pasos": [
      {
        "titulo": "Enjuague",
        "texto": "Enjuagá y cociná la quinoa; pesá la porción cocida."
      },
      {
        "titulo": "Preparación previa",
        "texto": "Prepará los porotos colorados bien cocidos y escurridos siguiendo la pauta general de legumbres; escurrí el choclo."
      },
      {
        "titulo": "Hervido",
        "texto": "Herví el huevo hasta que clara y yema estén firmes."
      },
      {
        "titulo": "Corte",
        "texto": "Cortá el huevo y la palta; armá el bowl con todos los ingredientes."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A15",
    "tipo": "base",
    "nombre": "Pollo grillé con quinoa y vegetales asados",
    "pasos": [
      {
        "titulo": "Enjuague",
        "texto": "Enjuagá y cociná la quinoa; pesá la porción cocida."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el zucchini, el morrón y la zanahoria; asalos con el aceite."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná el pollo a la plancha hasta alcanzar 74 °C en el centro; pesá la porción cocida."
      },
      {
        "titulo": "Servido",
        "texto": "Serví el pollo con la quinoa y los vegetales asados."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "A16",
    "tipo": "base",
    "nombre": "Morrones rellenos de soja texturizada, arroz y queso",
    "pasos": [
      {
        "titulo": "Hidratación",
        "texto": "Hidratá la soja texturizada según el envase y escurrila; prepará el arroz y pesá la porción cocida."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá el morrón, cortalo y retirale las semillas; picá la cebolla."
      },
      {
        "titulo": "Salteado",
        "texto": "Salteá la cebolla con el aceite, incorporá la soja, el arroz y la salsa de tomate."
      },
      {
        "titulo": "Relleno",
        "texto": "Rellená el morrón, cubrí con queso cremoso y horneá hasta que esté tierno y el relleno caliente."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M1",
    "tipo": "base",
    "nombre": "Sándwich de pollo con queso, palta y tomate",
    "pasos": [
      {
        "titulo": "Cocción",
        "texto": "Cociná el pollo hasta alcanzar 74 °C en el centro; pesá la porción cocida y desmenuzalo."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el tomate; cortá la palta."
      },
      {
        "titulo": "Armado",
        "texto": "Armá el sándwich de pan integral con pollo, queso Port Salut, palta y tomate."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M2",
    "tipo": "base",
    "nombre": "Porridge de avena con frutillas y coco rallado",
    "pasos": [
      {
        "titulo": "Disolución",
        "texto": "Disolvé la leche en polvo en la leche descremada."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá la avena y cociná a fuego suave, revolviendo hasta que espese."
      },
      {
        "titulo": "Incorporación",
        "texto": "Incorporá la pasta de maní sin azúcar."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá las frutillas; serví con las frutillas y el coco rallado."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M3",
    "tipo": "base",
    "nombre": "Omelet de jamón, queso, tomate y palta",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el tomate; cortá la palta y el jamón cocido."
      },
      {
        "titulo": "Batido",
        "texto": "Batí el huevo y volcá en una sartén antiadherente."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá el jamón y el queso Port Salut, doblá y cociná hasta que el huevo coagule por completo."
      },
      {
        "titulo": "Servido",
        "texto": "Serví con el tomate y la palta."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M4",
    "tipo": "base",
    "nombre": "Yogur alto en proteínas con frutas frescas y pasta de maní",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá las frutillas; pelá y cortá la banana."
      },
      {
        "titulo": "Armado",
        "texto": "Colocá el yogur alto en proteínas en un bowl."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá las frutas y la pasta de maní sin azúcar."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M5",
    "tipo": "base",
    "nombre": "Ensalada de huevo duro, queso cremoso, tomates cherry y remolacha",
    "pasos": [
      {
        "titulo": "Hervido",
        "texto": "Herví el huevo hasta que clara y yema estén firmes; pelalo y cortalo."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá la remolacha, cocinala hasta que esté tierna y cortala."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá los tomates cherry y cortá el queso cremoso en cubos."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá todos los ingredientes y serví."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M6",
    "tipo": "base",
    "nombre": "Galletas de arroz integral con ricota y tomate",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el tomate."
      },
      {
        "titulo": "Armado",
        "texto": "Colocá las galletas de arroz en un plato limpio. Si elegís pan Sin TACC como reemplazo, ajustá la cantidad y tostalo en una superficie exclusiva."
      },
      {
        "titulo": "Untado",
        "texto": "Untá con ricota, distribuí el tomate y serví."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M7",
    "tipo": "base",
    "nombre": "Muffins de ricota, huevo y harina de arroz",
    "pasos": [
      {
        "titulo": "Mezcla",
        "texto": "Mezclá la ricota con el huevo hasta integrar."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá la harina de arroz y el polvo de hornear."
      },
      {
        "titulo": "Armado",
        "texto": "Distribuí en moldes antiadherentes y horneá hasta que estén firmes y el centro alcance 71 °C."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M8",
    "tipo": "base",
    "nombre": "Licuado de banana, yogur alto en proteínas y cacao",
    "pasos": [
      {
        "titulo": "Pelado",
        "texto": "Pelá y cortá la banana."
      },
      {
        "titulo": "Armado",
        "texto": "Colocá el yogur alto en proteínas, la banana, la leche y el cacao en la licuadora."
      },
      {
        "titulo": "Licuado",
        "texto": "Licuá hasta integrar y serví."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M9",
    "tipo": "base",
    "nombre": "Panqueques de banana, huevo y avena con yogur alto en proteínas",
    "pasos": [
      {
        "titulo": "Pisado",
        "texto": "Pisá la banana y mezclala con el huevo y la avena."
      },
      {
        "titulo": "Cocción",
        "texto": "Usá el aceite indicado para cocinar porciones pequeñas en sartén."
      },
      {
        "titulo": "Cocción",
        "texto": "Dalas vuelta y cociná hasta que el centro esté firme y no quede huevo líquido."
      },
      {
        "titulo": "Servido",
        "texto": "Serví los panqueques con el yogur alto en proteínas como acompañamiento."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M10",
    "tipo": "base",
    "nombre": "Hummus con bastones de zanahoria y pepino",
    "pasos": [
      {
        "titulo": "Preparación previa",
        "texto": "Prepará los garbanzos cocidos y escurridos."
      },
      {
        "titulo": "Procesado",
        "texto": "Procesalos con la pasta de maní sin azúcar y el aceite hasta obtener una pasta."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá la zanahoria y el pepino en bastones."
      },
      {
        "titulo": "Servido",
        "texto": "Serví el hummus con los bastones."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M11",
    "tipo": "base",
    "nombre": "Galletas de arroz con huevo y queso untable",
    "pasos": [
      {
        "titulo": "Batido",
        "texto": "Batí el huevo con las claras."
      },
      {
        "titulo": "Cocción",
        "texto": "Cocinalos en sartén antiadherente hasta que coagulen por completo."
      },
      {
        "titulo": "Untado",
        "texto": "Untá las galletas de arroz con queso untable y distribuí el revuelto."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M12",
    "tipo": "base",
    "nombre": "Crepes de harina de garbanzos y espinaca rellenos de ricota",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y picá finamente la espinaca. Mezclá la harina de garbanzos, el huevo y el agua e incorporá la espinaca."
      },
      {
        "titulo": "Cocción",
        "texto": "Usá el aceite indicado para cocinar crepes finos de ambos lados hasta que estén firmes."
      },
      {
        "titulo": "Relleno",
        "texto": "Rellená con ricota, doblá y serví."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M13",
    "tipo": "base",
    "nombre": "Bowl de yogur alto en proteínas, manzana y almendras",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá bien la manzana y cortala con piel."
      },
      {
        "titulo": "Armado",
        "texto": "Colocá el yogur alto en proteínas en un bowl."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá la manzana y las almendras picadas."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M14",
    "tipo": "base",
    "nombre": "Tostadas integrales con pasta de maní y banana",
    "pasos": [
      {
        "titulo": "Tostado",
        "texto": "Tostá el pan integral."
      },
      {
        "titulo": "Untado",
        "texto": "Untá las tostadas con la pasta de maní sin azúcar."
      },
      {
        "titulo": "Pelado",
        "texto": "Pelá y cortá la banana; distribuí sobre las tostadas."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M15",
    "tipo": "base",
    "nombre": "Tostadas sin TACC con atún y palta",
    "pasos": [
      {
        "titulo": "Tostado",
        "texto": "Tostá el pan sin TACC en una superficie limpia y exclusiva si corresponde."
      },
      {
        "titulo": "Escurrido",
        "texto": "Escurrí el atún y pisá la palta."
      },
      {
        "titulo": "Armado",
        "texto": "Distribuí la palta y el atún sobre las tostadas."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "M16",
    "tipo": "base",
    "nombre": "Muffins de avena y manzana",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá bien la manzana y rallala con piel."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá la avena, el huevo, la leche, la manzana y el polvo de hornear."
      },
      {
        "titulo": "Armado",
        "texto": "Distribuí en moldes antiadherentes y horneá hasta que estén firmes y el centro alcance 71 °C."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C1",
    "tipo": "base",
    "nombre": "Omelet de huevo con espinaca, champiñones, zanahoria y cebolla",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá la espinaca, los champiñones, la zanahoria y la cebolla; cortalos."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná las verduras en sartén antiadherente hasta que estén tiernas y sin exceso de líquido."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá el huevo batido y doblá el omelet cuando esté firme."
      },
      {
        "titulo": "Terminación",
        "texto": "Terminá de cocinar hasta que no quede huevo líquido."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C2",
    "tipo": "base",
    "nombre": "Bowl de arroz integral con tofu salteado, brócoli, zanahoria, zucchini y tomate",
    "pasos": [
      {
        "titulo": "Cocción",
        "texto": "Cociná el arroz integral y pesá la porción cocida."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el brócoli, la zanahoria y el zucchini; cocinalos hasta que estén tiernos."
      },
      {
        "titulo": "Dorado",
        "texto": "Dorá el tofu en cubos en sartén antiadherente."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá el tomate con agua potable, cortalo en gajos y armá el bowl con arroz, tofu y verduras, incluido el tomate fresco."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C3",
    "tipo": "base",
    "nombre": "Tarta de verduras con soja texturizada, queso gratinado y tomates cherry",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el zucchini, la zanahoria y la cebolla. Hidratá la soja texturizada seca según el envase y escurrila bien."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná las verduras en sartén antiadherente hasta que pierdan el exceso de líquido e incorporá la soja hidratada."
      },
      {
        "titulo": "Armado",
        "texto": "Colocá la masa de tarta en un molde, agregá las verduras con la soja y cubrí con queso cremoso."
      },
      {
        "titulo": "Horneado",
        "texto": "Horneá hasta que la masa esté cocida y el queso gratinado. Serví en dos porciones con los tomates cherry lavados. Las cantidades de la tabla corresponden a una persona. La división en porciones es orientativa y no es un rendimiento medido."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C4",
    "tipo": "base",
    "nombre": "Albóndigas de carne picada con arroz, zanahoria, zucchini y salsa de tomate",
    "pasos": [
      {
        "titulo": "Formado",
        "texto": "Formá albóndigas compactas con la carne picada cruda."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá la zanahoria y el zucchini; cocinalos en la salsa de tomate."
      },
      {
        "titulo": "Incorporación",
        "texto": "Incorporá las albóndigas y cociná hasta que alcancen 71 °C en el centro."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná el arroz, pesá la porción cocida y serví con las albóndigas y la salsa."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C5",
    "tipo": "base",
    "nombre": "Pechuga de pollo grillé con puré mixto de papa y calabaza",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá, pelá y cortá la papa y la calabaza."
      },
      {
        "titulo": "Cocción",
        "texto": "Cocinalas hasta que estén tiernas, escurrilas y pisalas juntas."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná la pechuga a la plancha hasta alcanzar 74 °C en el centro; pesá la porción cocida."
      },
      {
        "titulo": "Servido",
        "texto": "Serví con el puré mixto."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C6",
    "tipo": "base",
    "nombre": "Garbanzos salteados con cebolla, papas y brócoli al horno",
    "pasos": [
      {
        "titulo": "Preparación previa",
        "texto": "Prepará los garbanzos cocidos y escurridos."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá la papa y el brócoli; hornealos en una fuente antiadherente hasta que estén tiernos."
      },
      {
        "titulo": "Corte",
        "texto": "Cortá la cebolla y cocinala en sartén antiadherente; incorporá los garbanzos."
      },
      {
        "titulo": "Servido",
        "texto": "Serví los garbanzos con la papa y el brócoli."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C7",
    "tipo": "base",
    "nombre": "Pizza con masa sin TACC, mozzarella, tomate, berenjena asada, aceitunas verdes, huevo duro y soja texturizada",
    "pasos": [
      {
        "titulo": "Revisión del producto",
        "texto": "Revisá las instrucciones de la premezcla sin TACC: utilizá únicamente una que permita preparar la base con agua, sin otros ingredientes no previstos."
      },
      {
        "titulo": "Preparación previa",
        "texto": "Prepará la base con el agua de elaboración indicada por el fabricante y horneá según el envase."
      },
      {
        "titulo": "Hidratación",
        "texto": "Hidratá la soja texturizada seca según el envase y escurrila bien. Lavá y cortá el tomate, armá una salsa e integrá la soja hidratada."
      },
      {
        "titulo": "Hervido",
        "texto": "Herví el huevo hasta que clara y yema estén firmes y cortalo. Lavá la berenjena, cortala en rodajas y asala hasta que esté tierna, sin agregar aceite no previsto."
      },
      {
        "titulo": "Armado",
        "texto": "Distribuí la salsa con la soja, la mozzarella, la berenjena asada, el huevo duro y las aceitunas verdes sin carozo sobre la base."
      },
      {
        "titulo": "Terminación",
        "texto": "Terminá la cocción hasta que la masa esté cocida y el queso fundido. Cortá en dos porciones. Las cantidades de la tabla corresponden a una persona. La división en porciones es orientativa y no es un rendimiento medido."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C8",
    "tipo": "base",
    "nombre": "Omelette de dos huevos con queso cremoso y rodajas de tomate",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el tomate en rodajas."
      },
      {
        "titulo": "Batido",
        "texto": "Batí el huevo y volcá en una sartén antiadherente."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá el queso cremoso, doblá y cociná hasta que el huevo coagule por completo."
      },
      {
        "titulo": "Servido",
        "texto": "Serví con las rodajas de tomate."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C9",
    "tipo": "base",
    "nombre": "Ensalada de pollo desmenuzado con quinoa, arroz, queso en cubos y verduras asadas",
    "pasos": [
      {
        "titulo": "Cocción",
        "texto": "Cociná el pollo hasta alcanzar 74 °C en el centro; pesá la porción cocida y desmenuzalo."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná por separado la quinoa y el arroz; pesá las porciones cocidas."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el zucchini, el morrón y la berenjena; asalos hasta que estén tiernos."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá el pollo, los cereales, las verduras y el queso cremoso en cubos."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C9B",
    "tipo": "base",
    "nombre": "Ensalada de pollo, quinoa y vegetales",
    "pasos": [
      {
        "titulo": "Cocción",
        "texto": "Cociná el pollo hasta alcanzar 74 °C en el centro; pesá la porción cocida y cortalo."
      },
      {
        "titulo": "Enjuague",
        "texto": "Enjuagá y cociná la quinoa; pesá la porción cocida."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá el tomate, la rúcula y la zanahoria; cortalos y cortá la palta."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá todos los ingredientes y agregá el aceite."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C10",
    "tipo": "base",
    "nombre": "Ensalada completa de lentejas con tofu, huevo duro y zanahoria rallada",
    "pasos": [
      {
        "titulo": "Preparación previa",
        "texto": "Prepará las lentejas cocidas y escurridas."
      },
      {
        "titulo": "Hervido",
        "texto": "Herví el huevo hasta que clara y yema estén firmes; pelalo y cortalo."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y rallá la zanahoria; cortá el tofu y cocinalo si el envase lo requiere."
      },
      {
        "titulo": "Combinación",
        "texto": "Combiná todos los ingredientes y serví."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C11",
    "tipo": "base",
    "nombre": "Hamburguesas caseras de legumbres con soja texturizada y ensalada de choclo, huevo y zanahoria",
    "pasos": [
      {
        "titulo": "Preparación previa",
        "texto": "Prepará las lentejas cocidas y escurridas; hidratá la soja texturizada según el envase y escurrila bien."
      },
      {
        "titulo": "Pisado",
        "texto": "Pisá las lentejas y mezclalas con la soja; formá hamburguesas compactas y cocinalas en sartén antiadherente hasta que estén firmes y calientes."
      },
      {
        "titulo": "Hervido",
        "texto": "Herví el huevo hasta que clara y yema estén firmes; lavá y rallá la zanahoria y escurrí el choclo."
      },
      {
        "titulo": "Servido",
        "texto": "Serví una hamburguesa grande o dos más chicas al plato con la ensalada de choclo, huevo y zanahoria. Porción orientativa, no es un rendimiento medido."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C11B",
    "tipo": "base",
    "nombre": "Hamburguesas de lentejas y soja texturizada con batatas al horno",
    "pasos": [
      {
        "titulo": "Preparación previa",
        "texto": "Prepará las lentejas cocidas y escurridas; hidratá la soja texturizada según el envase y escurrila."
      },
      {
        "titulo": "Pisado",
        "texto": "Pisá las lentejas y mezclalas con la soja, el huevo y la harina de garbanzos; formá hamburguesas."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá la batata; horneala con parte del aceite."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná las hamburguesas con el aceite restante hasta que el centro alcance 71 °C."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá la lechuga y serví una hamburguesa grande o dos más chicas al plato con las batatas y la lechuga. Porción orientativa, no es un rendimiento medido."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C12",
    "tipo": "base",
    "nombre": "Milanesa de berenjena y espinaca gratinadas con queso, con ensalada de choclo y tomates cherry",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá la berenjena en láminas; pasalas por huevo batido y rebozador."
      },
      {
        "titulo": "Horneado",
        "texto": "Horneá las milanesas en una fuente antiadherente hasta que estén tiernas y el rebozado con huevo esté completamente cocido."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cociná la espinaca; escurrila y distribuí sobre las milanesas con el queso cremoso."
      },
      {
        "titulo": "Gratinado",
        "texto": "Gratiná hasta que el queso se funda; serví con el choclo escurrido y los tomates cherry lavados."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C12B",
    "tipo": "base",
    "nombre": "Zucchini rellenos de ricota y espinaca, gratinados con queso",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá los zucchini a lo largo; ahuecalos y reservá la pulpa."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cociná la espinaca y la pulpa con el aceite; escurrí el exceso de líquido."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá con la ricota y el huevo, y rellená los zucchini."
      },
      {
        "titulo": "Cobertura",
        "texto": "Cubrí con queso cremoso y horneá hasta que estén tiernos y el centro alcance 74 °C."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C13",
    "tipo": "base",
    "nombre": "Guiso de lentejas con zanahoria en cubos, puré de calabaza y cebolla salteada",
    "pasos": [
      {
        "titulo": "Preparación previa",
        "texto": "Prepará las lentejas cocidas y escurridas."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá la zanahoria, la calabaza y la cebolla."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná la calabaza hasta que esté tierna y pisala."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná la cebolla y la zanahoria con un poco de agua de cocción; agregá las lentejas y calentá."
      },
      {
        "titulo": "Servido",
        "texto": "Serví el guiso con el puré de calabaza."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C13B",
    "tipo": "base",
    "nombre": "Lentejas guisadas con zanahoria, cebolla y huevo duro",
    "pasos": [
      {
        "titulo": "Preparación previa",
        "texto": "Prepará las lentejas cocidas y escurridas."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá la zanahoria y la cebolla; saltealas con el aceite."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá la salsa de tomate y las lentejas; cociná hasta que las verduras estén tiernas."
      },
      {
        "titulo": "Hervido",
        "texto": "Herví el huevo hasta que clara y yema estén firmes; pelalo, cortalo y serví con el guiso."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C14",
    "tipo": "base",
    "nombre": "Salteado de tofu con zucchini, morrón y choclo",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el zucchini y el morrón; escurrí el choclo."
      },
      {
        "titulo": "Corte",
        "texto": "Cortá el tofu en cubos y doralo en sartén antiadherente."
      },
      {
        "titulo": "Incorporación",
        "texto": "Incorporá el zucchini y el morrón; cociná hasta que estén tiernos."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá el choclo y calentá antes de servir."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C15",
    "tipo": "base",
    "nombre": "Ensalada de quinoa con garbanzos, queso cremoso en cubos, tomates cherry y zanahoria",
    "pasos": [
      {
        "titulo": "Enjuague",
        "texto": "Enjuagá y cociná la quinoa; pesá la porción cocida."
      },
      {
        "titulo": "Preparación previa",
        "texto": "Prepará los garbanzos cocidos y escurridos."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá los tomates cherry y rallá la zanahoria; cortá el queso cremoso en cubos."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá todos los ingredientes y serví."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "C16",
    "tipo": "base",
    "nombre": "Pizza con base de harina de garbanzos, ricota, espinaca, queso y soja texturizada",
    "pasos": [
      {
        "titulo": "Mezcla",
        "texto": "Mezclá la harina de garbanzos con el agua y parte del aceite hasta integrar."
      },
      {
        "titulo": "Armado",
        "texto": "Distribuí en una fuente antiadherente con el aceite restante y horneá hasta que la base esté firme."
      },
      {
        "titulo": "Hidratación",
        "texto": "Hidratá la soja texturizada seca según el envase y escurrila bien."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cociná la espinaca, escurrila y mezclala con la ricota y la soja hidratada."
      },
      {
        "titulo": "Cobertura",
        "texto": "Cubrí la base con salsa de tomate, la mezcla de ricota, espinaca y soja, y el queso cremoso."
      },
      {
        "titulo": "Horneado",
        "texto": "Horneá hasta que la base esté completamente cocida y el queso fundido. Cortá en dos porciones. Las cantidades de la tabla corresponden a una persona. La división en porciones es orientativa y no es un rendimiento medido."
      }
    ],
    "avisoSinTACC": ""
  },
  {
    "codigo": "D1",
    "tipo": "sin_tacc",
    "nombre": "Wrap relleno de huevo, queso y espinaca (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y escurrí la espinaca."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná la espinaca en una sartén antiadherente e incorporá el huevo batido hasta que coagule por completo."
      },
      {
        "titulo": "Calentado",
        "texto": "Calentá la tortilla sin TACC, distribuí el relleno y el queso Port Salut."
      },
      {
        "titulo": "Enrollado",
        "texto": "Enrollá y calentá hasta que el queso se ablande."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "D2",
    "tipo": "sin_tacc",
    "nombre": "Bowl de yogur con granola (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá las frutillas y retirales los cabitos."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá el yogur alto en proteínas con la leche en polvo hasta integrar."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá la granola sin TACC y las frutillas cortadas al servir."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "D3",
    "tipo": "sin_tacc",
    "nombre": "Tostadas de pan sin TACC con ricota, espinaca y huevo (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y escurrí la espinaca."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná la espinaca en sartén antiadherente e incorporá el huevo hasta que coagule por completo."
      },
      {
        "titulo": "Tostado",
        "texto": "Tostá el pan sin TACC y untalo con la ricota."
      },
      {
        "titulo": "Armado",
        "texto": "Distribuí el revuelto sobre las tostadas."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "D4",
    "tipo": "sin_tacc",
    "nombre": "Panqueques de harina de arroz, banana y mantequilla de maní (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Pisado",
        "texto": "Pisá la banana y mezclala con el huevo, la harina de arroz y la leche."
      },
      {
        "titulo": "Cocción",
        "texto": "Volcá porciones pequeñas en una sartén antiadherente y cociná ambos lados hasta que el centro esté firme."
      },
      {
        "titulo": "Servido",
        "texto": "Serví con el yogur alto en proteínas y la pasta de maní sin azúcar."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "D13",
    "tipo": "sin_tacc",
    "nombre": "Tostadas sin TACC con hummus y tomate (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Preparación previa",
        "texto": "Prepará los garbanzos cocidos y escurridos según el peso indicado."
      },
      {
        "titulo": "Procesado",
        "texto": "Procesalos con la pasta de maní sin azúcar y el aceite hasta formar una pasta."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el tomate; tostá el pan sin TACC."
      },
      {
        "titulo": "Untado",
        "texto": "Untá el hummus sobre las tostadas y agregá el tomate."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "D15",
    "tipo": "sin_tacc",
    "nombre": "Tostadas sin TACC con pollo, queso y tomate (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Cocción",
        "texto": "Cociná el pollo hasta alcanzar 74 °C en el centro y pesá la porción cocida; desmenuzalo."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el tomate."
      },
      {
        "titulo": "Tostado",
        "texto": "Tostá el pan sin TACC y distribuí el pollo, el tomate y el queso cremoso."
      },
      {
        "titulo": "Calentado",
        "texto": "Calentá hasta que el queso se ablande."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "D16",
    "tipo": "sin_tacc",
    "nombre": "Panqueques de manzana y harina de arroz (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá bien la manzana y rallala con piel."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclala con la harina de arroz, el huevo y la leche."
      },
      {
        "titulo": "Cocción",
        "texto": "Usá el aceite indicado para cocinar pequeñas porciones en sartén."
      },
      {
        "titulo": "Cocción",
        "texto": "Dalas vuelta y cociná hasta que el centro esté firme."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "A3",
    "tipo": "sin_tacc",
    "nombre": "Tacos sin TACC rellenos de porotos colorados y soja texturizada con cebolla, morrón y zanahoria (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Preparación previa",
        "texto": "Prepará los porotos colorados bien cocidos y escurridos siguiendo la pauta general de cocción segura de legumbres. Hidratá la soja texturizada seca según el envase y escurrila bien."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá la cebolla, el morrón y la zanahoria."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná las verduras en sartén antiadherente e incorporá los porotos y la soja hidratada."
      },
      {
        "titulo": "Calentado",
        "texto": "Calentá las tortillas sin TACC, rellenalas y serví dos tacos. Las cantidades de la tabla corresponden a una persona. La división en porciones es orientativa y no es un rendimiento medido."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "A9",
    "tipo": "sin_tacc",
    "nombre": "Revuelto de zapallitos con queso y dos rodajas de pan sin TACC",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el zapallito."
      },
      {
        "titulo": "Cocción",
        "texto": "Cocinalo en sartén antiadherente hasta que esté tierno y haya perdido el exceso de líquido."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá el huevo batido y el queso cremoso; revolvé hasta que el huevo coagule por completo."
      },
      {
        "titulo": "Servido",
        "texto": "Serví con el pan sin TACC."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "A10",
    "tipo": "sin_tacc",
    "nombre": "Tarta de ricota, acelga y soja texturizada con ensalada de lechuga y tomate (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cociná la acelga, escurrila bien y picala. Hidratá la soja texturizada seca según el envase y escurrila bien."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá la acelga con la ricota, la soja hidratada y el huevo."
      },
      {
        "titulo": "Armado",
        "texto": "Colocá la masa de tarta sin TACC en un molde y distribuí el relleno."
      },
      {
        "titulo": "Horneado",
        "texto": "Horneá hasta que la masa esté cocida y el centro alcance 74 °C."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá la lechuga y el tomate, cortá el tomate y serví como ensalada. Serví la tarta en dos porciones con la ensalada. Las cantidades de la tabla corresponden a una persona. La división en porciones es orientativa y no es un rendimiento medido."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "M1",
    "tipo": "sin_tacc",
    "nombre": "Sándwich de pollo con queso, palta y tomate (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Cocción",
        "texto": "Cociná el pollo hasta alcanzar 74 °C en el centro; pesá la porción cocida y desmenuzalo."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el tomate; cortá la palta."
      },
      {
        "titulo": "Armado",
        "texto": "Armá el sándwich de pan sin TACC con pollo, queso Port Salut, palta y tomate."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "M2",
    "tipo": "sin_tacc",
    "nombre": "Porridge de quinoa pop con frutillas y coco rallado (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Disolución",
        "texto": "Disolvé la leche en polvo en la leche descremada."
      },
      {
        "titulo": "Agregados",
        "texto": "Agregá la quinoa pop y mezclá con la leche tibia hasta que se ablande, según las indicaciones del envase."
      },
      {
        "titulo": "Incorporación",
        "texto": "Incorporá la pasta de maní sin azúcar."
      },
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá las frutillas; serví con las frutillas y el coco rallado."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "M14",
    "tipo": "sin_tacc",
    "nombre": "Tostadas sin TACC con pasta de maní y banana (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Tostado",
        "texto": "Tostá el pan sin TACC."
      },
      {
        "titulo": "Untado",
        "texto": "Untá las tostadas con la pasta de maní sin azúcar."
      },
      {
        "titulo": "Pelado",
        "texto": "Pelá y cortá la banana; distribuí sobre las tostadas."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "M16",
    "tipo": "sin_tacc",
    "nombre": "Muffins de harina de arroz y manzana (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá bien la manzana y rallala con piel."
      },
      {
        "titulo": "Mezcla",
        "texto": "Mezclá la harina de arroz, el huevo, la leche, la manzana y el polvo de hornear."
      },
      {
        "titulo": "Armado",
        "texto": "Distribuí en moldes antiadherentes y horneá hasta que estén firmes y el centro alcance 71 °C."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  },
  {
    "codigo": "C3",
    "tipo": "sin_tacc",
    "nombre": "Tarta de verduras con soja texturizada, queso gratinado y tomates cherry (variante sin TACC)",
    "pasos": [
      {
        "titulo": "Lavado",
        "texto": "Lavá y cortá el zucchini, la zanahoria y la cebolla. Hidratá la soja texturizada seca según el envase y escurrila bien."
      },
      {
        "titulo": "Cocción",
        "texto": "Cociná las verduras en sartén antiadherente hasta que pierdan el exceso de líquido e incorporá la soja hidratada."
      },
      {
        "titulo": "Armado",
        "texto": "Colocá la masa de tarta sin TACC en un molde, agregá las verduras con la soja y cubrí con queso cremoso."
      },
      {
        "titulo": "Horneado",
        "texto": "Horneá hasta que la masa esté cocida y el queso gratinado. Serví en dos porciones con los tomates cherry lavados. Las cantidades de la tabla corresponden a una persona. La división en porciones es orientativa y no es un rendimiento medido."
      }
    ],
    "avisoSinTACC": "Verificá sello oficial Sin TACC y registro oficial vigente de cada producto envasado. Usá superficies, utensilios, tostadora y recipientes limpios y sin contacto con gluten; evitá ingredientes compartidos contaminados. La adaptación es condicional, no certificación de aptitud."
  }
];

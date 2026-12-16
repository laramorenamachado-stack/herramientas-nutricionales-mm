PROMPT DE CAMBIOS 7 · MICROAPP DE HERRAMIENTAS NUTRICIONALES

CONTEXTO
Modificá la app que ya construiste. No la rehagas desde cero. Conservá el diseño, la paleta, las tipografías, los packs, los testimonios, los textos legales y todo lo que no figura en esta lista. No me hagas preguntas. Lo que falte, escribilo como [COMPLETAR] con borde punteado.

CAMBIOS
1. Lista de compras. Reemplazá la herramienta 1 de Vista previa por esta versión. La palabra condición pasa a ser enfoque. Hay tres enfoques, Sin TACC, Vegetariano y Proteico, y se saca Hipertensión arterial. Cada plato muestra al lado una distribución orientativa por grupo cuando está cargada en PLATOS. Se saca la frase que decía que las opciones son orientación general y no reemplazan el plan del nutricionista. Reemplazá también ALIMENTOS y PLATOS en la configuración por lo siguiente.

1. Lista de compras digital. Se usa en tres pasos, con una barra de avance de tres puntos y los botones Anterior y Siguiente. La persona vuelve a cualquier paso sin perder lo que eligió.
   Paso 1, Elegí tu enfoque. Tres chips que se tildan y se combinan entre sí: Sin TACC, Vegetariano y Proteico. También un chip Ninguno. En esta vista previa se usa la palabra enfoque, nunca condición ni patología. Al tildar un chip aparece debajo su nota corta, tal como está en ALIMENTOS. Texto de ayuda: Elegí uno o varios.
   Paso 2, Elegí tus comidas. Cuatro botones que se tildan: Desayuno, Almuerzo, Merienda y Cena. Por cada comida tildada se abre una tarjeta con los platos de esa comida, tomados de PLATOS y adaptados a los enfoques del paso 1. Cada plato muestra su nombre, sus ingredientes en una línea y una casilla Sumar a mi lista. Un ingrediente que cambió por un enfoque muestra la etiqueta Adaptado y el nombre del ingrediente nuevo, por ejemplo Pan sin TACC. Al lado de cada plato, un gráfico Distribución del plato: un anillo chico con los porcentajes por grupo de alimentos, tomados del campo distribución de PLATOS, con la etiqueta Orientativo, que se anima al aparecer y muestra el detalle al tocarlo. Si el plato no tiene distribución cargada, mostrá en su lugar una fila con los grupos que contiene, cada uno con su punto de color y su nombre, sin porcentajes. No inventes ni calcules porcentajes. Si un ingrediente se adapta, el anillo conserva el porcentaje de su grupo. Un contador muestra cuántos platos sumó la persona. Al lado del contador, un anillo pequeño Ingredientes por grupo se actualiza con una animación corta cada vez que la persona suma o quita un plato.
   Paso 3, Tu lista. Se arma sola con los ingredientes de los platos que la persona sumó. Un ingrediente que está en varios platos aparece una sola vez, con una etiqueta por cada comida. La lista tiene dos zonas, Para comprar y Ya lo tengo en casa. Cada ítem tiene la casilla Ya lo tengo: al tildarla, el ítem se tacha con una animación corta y baja a Ya lo tengo en casa. Al destildarla vuelve a Para comprar. Arriba, un contador: Te faltan N de M, y al lado un anillo Ingredientes por grupo, más grande, con un segmento por grupo, proporcional a la cantidad de ingredientes de la lista, con el nombre y el número en cada uno. Al tocar un segmento, la lista muestra solo los ingredientes de ese grupo, y al tocarlo de nuevo vuelve a mostrar todos. El anillo cuenta ingredientes, no porciones ni cantidades, y lo dice en un texto chico: Cuenta ingredientes, no porciones. Con prefers-reduced-motion se apaga su animación. La persona agrega ítems propios en un campo de texto, que van a Para comprar. Los ítems propios no entran en el anillo. Si la persona cambia un enfoque después de armar la lista, recalculá los platos, quitá los que dejan de corresponder y avisá cuáles quitaste.
   Enfoques combinados: aplicá la regla de adaptación de PLATOS con todos los enfoques tildados a la vez. Si una combinación deja una comida sin platos, mostrá: Con estos enfoques no hay platos cargados para esta comida. Probá con otra combinación. No inventes platos para completarla.
   Notas de los enfoques: mostrá la nota de cada enfoque tildado que tenga una, en el paso 3, arriba de la lista. Las notas salen de ALIMENTOS.
   Pie de la herramienta: Fuentes: ANMAT y Guías Alimentarias para la Población Argentina.

ALIMENTOS (BORRADOR armado desde fuentes oficiales. Morena lo revisa antes de publicar. Constante ALIMENTOS_REVISADOS = false hasta que lo haga). La lista de compras usa solo ALIMENTOS y PLATOS, sin cantidades. Queda solo en el dispositivo, sin descarga, copia ni envío. No agregues alimentos, platos, marcas, cantidades, porciones ni cifras.
Fuentes: GAPA = Guías Alimentarias para la Población Argentina, Ministerio de Salud de la Nación, https://argentina.gob.ar/salud/alimentacion-saludable/grafico. ANMAT celiaquía = https://www.argentina.gob.ar/anmat/comunidad/informacion-de-interes-para-tu-salud/celiaquía. LIAL = Listado Integrado de Alimentos Libres de Gluten, https://listadoalg.anmat.gob.ar/Home. ANMAT sal = https://www.argentina.gob.ar/anmat/comunidad/informacion-de-interes-para-tu-salud/sal.
Grupos para el gráfico de ingredientes. Cada alimento pertenece al grupo de su categoría: Frutas y verduras (oliva #5F6B31), Cereales, papa y legumbres (mostaza #F1B85F), Lácteos (oliva claro #E6E8C8 con borde fino), Carnes y huevos (borgoña #932741) y Grasas, frutos secos y semillas (verde profundo #1F4036). Los sustitutos pertenecen al grupo del alimento que reemplazan. La Premezcla sin TACC pertenece a Cereales, papa y legumbres. Tofu pertenece a Cereales, papa y legumbres. [VERIFICAR] grupo del tofu. La categoría Almacén no se muestra en el gráfico. Cada grupo lleva siempre su nombre escrito, el color nunca es el único dato.
Etiquetas de cada alimento, que usan los filtros: gluten, carne, pescado. Un alimento con la etiqueta de un enfoque queda excluido cuando ese enfoque está tildado, según esta tabla.
- Sin TACC oculta: gluten.
- Vegetariano oculta: carne y pescado.
- Proteico no oculta alimentos. Muestra solo los platos marcados proteico en PLATOS.
Formato de los alimentos comunes: Nombre | comidas | etiquetas | fuente. Comidas: D desayuno, A almuerzo, M merienda, C cena. Sin etiquetas se escribe -.

Alimentos comunes, categoría Frutas y verduras
Frutas de estación | D,A,M,C | - | GAPA mensaje 3
Verduras crudas y cocidas | A,C | - | GAPA mensaje 3
Alimentos comunes, categoría Cereales, papa y legumbres
Pan integral | D,M,A,C | gluten | GAPA mensaje 8
Avena | D,M | gluten | GAPA mensaje 8. La avena figura como TACC en la guía de Defensa del Consumidor
Arroz | A,C | - | [VERIFICAR] fuente propia, confirmar libre de gluten
Fideos | A,C | gluten | GAPA mensaje 8
Papa, batata, choclo o mandioca | A,C | - | GAPA mensaje 8
Lentejas, garbanzos, porotos o arvejas | A,C | - | GAPA mensaje 8
Alimentos comunes, categoría Lácteos
Leche | D,M | - | GAPA mensaje 6
Yogur | D,M | - | GAPA mensaje 6
Queso blando | D,M,A,C | - | GAPA mensaje 6 y ANMAT sal
Alimentos comunes, categoría Carnes y huevos
Carne vacuna magra | A,C | carne | GAPA mensaje 7
Pollo o pavo | A,C | carne | GAPA mensaje 7
Pescado | A,C | pescado | GAPA mensaje 7
Huevo | D,M,A,C | - | GAPA mensaje 7
Fiambres y embutidos | D,M,A,C | carne | ANMAT sal
Alimentos comunes, categoría Grasas, frutos secos y semillas
Aceite crudo | A,C | - | GAPA mensaje 9
Frutos secos o semillas sin sal | D,M | - | GAPA mensaje 9
Alimentos comunes, categoría Almacén
Azúcar | D,M | - | GAPA mensaje 5
Mermelada o dulce | D,M | - | GAPA mensaje 5
Caldos, sopas y conservas | A,C | - | ANMAT sal y GAPA mensaje 4
Condimentos de uso diario, con sal | A,C | - | ANMAT sal
Sustitutos. Cada uno reemplaza a un alimento común cuando está tildado el enfoque indicado. Formato: Nombre | comidas | etiquetas | reemplaza a X con el enfoque Y. Fuente
Sin TACC
Premezcla sin TACC, para pan, pizza o masas | D,M,A,C | - | no reemplaza a nada: se usa solo en los platos marcados solo con Sin TACC. ANMAT celiaquía. Con símbolo oficial y dentro del LIAL
Pan sin TACC | D,M,A,C | - | reemplaza a Pan integral con el enfoque Sin TACC. ANMAT celiaquía. Con símbolo oficial y dentro del LIAL
Fideos sin TACC | A,C | - | reemplaza a Fideos con el enfoque Sin TACC. ANMAT celiaquía. Con símbolo oficial y dentro del LIAL
Avena sin TACC | D,M | - | reemplaza a Avena con el enfoque Sin TACC. ANMAT celiaquía. Solo con símbolo oficial y dentro del LIAL
Nota: Los alimentos envasados se eligen con el símbolo oficial sin gluten y figurando en el LIAL de ANMAT: https://listadoalg.anmat.gob.ar/Home. El límite es de 10 mg de gluten por kg. Almacenalos en envases cerrados, separados de los que tienen gluten. Ante la duda sobre un producto, no lo compres. No dibujes ni copies el símbolo: nombralo. Elegí también el arroz, las legumbres y las harinas envasados con el símbolo y dentro del LIAL.
Vegetariano
Tofu | A,C | - | reemplaza a Carne vacuna magra, a Pollo o pavo y a Pescado con el enfoque Vegetariano. [VERIFICAR] fuente propia
Nota Vegetariano: [COMPLETAR] nota profesional sobre nutrientes críticos y suplementación.
PLATOS (BORRADOR armado con los alimentos de ALIMENTOS. Morena lo revisa antes de publicar). Cada plato se arma solo con alimentos de ALIMENTOS. No agregues platos ni ingredientes, ni cantidades ni porciones.
Formato: Nombre | comidas | ingredientes separados por + | marca. La marca es proteico, o solo con: Sin TACC, o ninguna. Opcional, al final después de una barra, la distribución orientativa por grupo: distribución: Grupo número, Grupo número, con números que suman 100. Ningún plato tiene distribución cargada todavía, Morena la completa en PLATOS.
Regla de adaptación: para cada plato, revisá sus ingredientes uno por uno según los enfoques tildados. Si un enfoque excluye un ingrediente y hay un sustituto para ese enfoque que ningún otro enfoque excluya, cambialo por el sustituto. Si no hay sustituto, ocultá el plato. Un plato marcado solo con un enfoque aparece únicamente cuando ese enfoque está tildado. Con el enfoque Proteico tildado, mostrá solo los platos marcados proteico. La marca proteico es un BORRADOR: el criterio es que el ingrediente principal sea huevo, carne, pollo, pescado, legumbres o yogur. Morena lo define. No muestres cantidades de proteínas.
Tostadas con queso y fruta | D,M | Pan integral + Queso blando + Frutas de estación
Yogur con avena y frutos secos | D,M | Yogur + Avena + Frutos secos o semillas sin sal + Frutas de estación | proteico
Huevo con tostadas | D,M | Huevo + Pan integral + Aceite crudo | proteico
Leche con avena y fruta | D,M | Leche + Avena + Frutas de estación
Yogur con fruta y semillas | M | Yogur + Frutas de estación + Frutos secos o semillas sin sal | proteico
Pan con queso y mermelada | M | Pan integral + Queso blando + Mermelada o dulce
Tostada con huevo y verduras | D,M | Pan integral + Huevo + Verduras crudas y cocidas | proteico
Tostadas de premezcla sin TACC con queso y fruta | D,M | Premezcla sin TACC, para pan, pizza o masas + Queso blando + Frutas de estación | solo con: Sin TACC
Pollo con arroz y verduras | A,C | Pollo o pavo + Arroz + Verduras crudas y cocidas + Aceite crudo + Condimentos de uso diario, con sal | proteico
Lentejas con arroz y verduras | A,C | Lentejas, garbanzos, porotos o arvejas + Arroz + Verduras crudas y cocidas + Aceite crudo | proteico
Carne magra con papa y ensalada | A,C | Carne vacuna magra + Papa, batata, choclo o mandioca + Verduras crudas y cocidas + Aceite crudo + Condimentos de uso diario, con sal | proteico
Fideos con verduras y queso | A,C | Fideos + Verduras crudas y cocidas + Queso blando + Aceite crudo
Pescado con papa y verduras | A,C | Pescado + Papa, batata, choclo o mandioca + Verduras crudas y cocidas + Aceite crudo + Condimentos de uso diario, con sal | proteico
Tortilla de huevo y verduras | A,C | Huevo + Verduras crudas y cocidas + Papa, batata, choclo o mandioca + Aceite crudo | proteico
Pizza casera de premezcla sin TACC con queso y verduras | A,C | Premezcla sin TACC, para pan, pizza o masas + Queso blando + Verduras crudas y cocidas | solo con: Sin TACC
Las notas de Sin TACC y Vegetariano son el texto que se muestra al tildar cada enfoque. El enfoque Proteico no tiene nota. [VERIFICAR] significa que no hay fuente oficial confirmada: mostralo igual y dejá la etiqueta [COMPLETAR] revisión visible mientras ALIMENTOS_REVISADOS sea false.

2. Pack Básico. En los datos del pack, el ítem Registro de síntomas digital, con su descripción larga, pasa a decir solamente: Registro de síntomas. Aplicalo en la tarjeta, en el detalle de la escalera y en el acordeón de recursos individuales.

3. Pack Integral. En el ítem Gestor de turnos Calendu, sacá todo desde Organiza tu agenda hasta no se vende dentro de esta microapp. Dejá solo: Calendu es una aplicación para gestionar turnos, pensada para profesionales de la salud. Y los dos enlaces: Conocé Calendu, www.calendu.com.ar, y Calendu APP, https://app.calendu.com.ar. Sin precios de planes ni logo de Calendu.

4. Hero. Sacá el texto Tocá las tarjetas para reordenarlas y cualquier otra instrucción en esa escena. Reemplazá la escena de tarjetas flotantes por una llamada Qué hay adentro, con cuatro tarjetas hechas solo con formas y colores de la marca, sin fotos ni dibujos de alimentos. Cada tarjeta muestra el nombre de una categoría y su cantidad de recursos: Guías y herramientas, 15 recursos. Fuentes de nutrientes, 10 recursos. Patologías, 12 recursos. Vegetarianismo y etapas de la vida, 13 recursos. Las cuatro flotan despacio y se separan con el desplazamiento. Al tocar una tarjeta, o con Enter o espacio, se abre en su lugar y muestra la cantidad, cuatro nombres reales de recursos y el pack donde está. Guías y herramientas, en el Pack Básico: Plato Harvard, Escala de Bristol, Guía de porciones y equivalencias y Lista de compras digital. Fuentes de nutrientes, en el Pack Educativo: Fuentes de Hierro, Fuentes de Calcio, Fuentes de Vitamina B12 y Prebióticos. Patologías, en el Pack Educativo: Celiaquía y Premezclas sin TACC, FODMAPs, Diabetes e Hígado graso. Vegetarianismo y etapas de la vida, en el Pack Integral: Plato Vegano, Plato Vegetariano, Guía Integral para el abordaje nutricional en Embarazo y Guía Integral para el abordaje nutricional en Pediatría. Hay una sola tarjeta abierta a la vez. Se cierra al tocarla de nuevo, con Escape o al abrir otra. Un ícono de más (+) invita a tocar, sin texto de instrucción, sin precios y sin botón. Las cantidades salen de los datos de los packs (15, 10, 12 y 13 suman 50). Con prefers-reduced-motion las tarjetas quedan quietas. En celular la escena va debajo del texto, y el botón de acción sigue entero a la vista sin desplazarse.

5. Pack Educativo, detalle en la escalera. Los títulos de grupo Fuentes de nutrientes y Patologías van en borgoña #932741, en negrita, con la lista debajo. La línea Todo el Pack Básico sale de la lista de Patologías y pasa al final, en una línea más tenue y sin título de grupo.

6. Pack Integral, detalle en la escalera. Ordenalo igual que el Pack Educativo, en tres bloques. En pantalla ancha van uno al lado del otro y en celular uno debajo del otro. Cada título en borgoña #932741 y negrita, con su contenido debajo.
- Vegetariano: Plato Vegano, Plato Vegetariano, Vegetarianismo: frutas y hortalizas de estación, Vegetarianismo: nutrientes críticos, Vegetarianismo: plato veggie e ideas de menú, Vegetarianismo: complementación proteica y Vegetarianismo: Alimentos Fermentados. Una línea por recurso.
- Guías integrales: Guía Integral para el abordaje nutricional en el Ciclo Menstrual, en Entrenamiento, en Climaterio y Menopausia, en Lactancia materna y alimentación complementaria, en Embarazo y en Pediatría. Escribí cada nombre completo, empezando con Guía Integral para el abordaje nutricional en. Una línea por recurso. Se saca la palabra INTEGRAL en mayúsculas.
- Gestor de turnos Calendu: el título en borgoña y debajo la descripción con los dos enlaces del punto 3. Calendu no cuenta como recurso.
- Al final, en una línea tenue y sin título de grupo: Todo el Pack Educativo, que a su vez incluye el Pack Básico.
Aplicá los nuevos nombres también en el acordeón de recursos individuales de Armá tu combinación.

CONTROL DE CALIDAD
Antes de mostrarme la app, verificá: la lista de compras dice enfoque y no condición, tiene los chips Sin TACC, Vegetariano, Proteico y Ninguno, no aparece Hipertensión arterial, Proteico muestra solo los platos marcados, no queda ninguna frase que diga que las opciones no reemplazan el plan del nutricionista, cada plato muestra la fila de grupos y no inventa porcentajes mientras no estén cargados, el anillo Ingredientes por grupo sigue funcionando. El Pack Básico dice Registro de síntomas sin descripción. Calendu muestra solo su primera frase y los dos enlaces. El hero muestra Qué hay adentro con cuatro tarjetas (15, 10, 12 y 13 recursos), se abren al tocar con cantidad, cuatro nombres y el pack, una sola abierta a la vez, sin texto de instrucción. Los detalles de los packs Educativo e Integral tienen títulos de grupo en borgoña. El Pack Integral muestra Vegetariano (7), Guías integrales (6) y Gestor de turnos Calendu en tres bloques, sin la palabra INTEGRAL en mayúsculas, y el Pack Educativo deja Todo el Pack Básico en la línea tenue final.

EMPIEZA
Aplicá los cambios ahora. No me hagas preguntas ni escribas nada antes.

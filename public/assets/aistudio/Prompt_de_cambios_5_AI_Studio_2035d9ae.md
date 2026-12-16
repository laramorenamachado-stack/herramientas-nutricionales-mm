PROMPT DE CAMBIOS 5 · MICROAPP DE HERRAMIENTAS NUTRICIONALES

CONTEXTO
Modificá la app que ya construiste. No la rehagas desde cero. Conservá el diseño, la paleta, las tipografías, los packs, los textos legales y todo lo que no figura en esta lista. No me hagas preguntas. Lo que falte, escribilo como [COMPLETAR] con borde punteado.

CAMBIOS
1. Lista de compras. Reemplazá la herramienta 1 de Vista previa por esta. Ahora la persona elige primero sus condiciones, después las comidas, y en cada comida ve platos armados con sus ingredientes. La lista final suma los ingredientes y la persona tacha lo que ya tiene en casa. Conservá el aviso de guardado local, Borrar todo, el sello Vista previa y las pestañas.

1. Lista de compras digital. Se usa en tres pasos, con una barra de avance de tres puntos y los botones Anterior y Siguiente. La persona vuelve a cualquier paso sin perder lo que eligió.
   Paso 1, Elegí tus condiciones. Chips que se tildan y se combinan entre sí: Celiaquía (sin TACC), Intolerancia a la lactosa, Vegetarianismo, Veganismo, Diabetes, Hipertensión arterial. También un chip Ninguna. Veganismo incluye lo de Vegetarianismo. Al tildar un chip aparece debajo su nota corta, tal como está en ALIMENTOS. Texto de ayuda: Elegí una o varias. Es orientación general y no reemplaza el plan de tu nutricionista.
   Paso 2, Elegí tus comidas. Cuatro botones que se tildan: Desayuno, Almuerzo, Merienda y Cena. Por cada comida tildada se abre una tarjeta con los platos de esa comida, tomados de PLATOS y adaptados a las condiciones del paso 1. Cada plato muestra su nombre, sus ingredientes en una línea y una casilla Sumar a mi lista. Un ingrediente que cambió por una condición muestra la etiqueta Adaptado y el nombre del ingrediente nuevo, por ejemplo Pan sin TACC. Un contador muestra cuántos platos sumó la persona.
   Paso 3, Tu lista. Se arma sola con los ingredientes de los platos que la persona sumó. Un ingrediente que está en varios platos aparece una sola vez, con una etiqueta por cada comida. La lista tiene dos zonas, Para comprar y Ya lo tengo en casa. Cada ítem tiene la casilla Ya lo tengo: al tildarla, el ítem se tacha con una animación corta y baja a Ya lo tengo en casa. Al destildarla vuelve a Para comprar. Arriba, un contador: Te faltan N de M. La persona agrega ítems propios en un campo de texto, que van a Para comprar. Si la persona cambia una condición después de armar la lista, recalculá los platos, quitá los que dejan de corresponder y avisá cuáles quitaste.
   Condiciones combinadas: aplicá la regla de adaptación de PLATOS con todas las condiciones tildadas a la vez. Si una combinación deja una comida sin platos, mostrá: Con estas condiciones no hay platos cargados para esta comida. Consultá a tu nutricionista. No inventes platos para completarla.
   Notas de las condiciones: mostrá la nota de cada condición tildada en el paso 3, arriba de la lista. Las notas y las etiquetas Suma fibra salen de ALIMENTOS. Un ingrediente con la etiqueta fibra muestra Suma fibra solo si Diabetes está tildada.
   Pie de la herramienta: Fuentes: ANMAT, Guías Alimentarias para la Población Argentina, Guía Nacional de Práctica Clínica de Diabetes Mellitus Tipo 2 y Código Alimentario Argentino. Las opciones son orientación general sobre alimentos de la compra y no reemplazan el plan de tu nutricionista.

2. Reemplazá el contenido de ALIMENTOS en la configuración por el siguiente y sumá PLATOS.

ALIMENTOS (BORRADOR armado desde fuentes oficiales. Morena lo revisa antes de publicar. Constante ALIMENTOS_REVISADOS = false hasta que lo haga). La lista de compras usa solo ALIMENTOS y PLATOS. No agregues alimentos, platos, marcas, cantidades, porciones ni cifras.
Fuentes: GAPA = Guías Alimentarias para la Población Argentina, Ministerio de Salud de la Nación, https://argentina.gob.ar/salud/alimentacion-saludable/grafico. ANMAT celiaquía = https://www.argentina.gob.ar/anmat/comunidad/informacion-de-interes-para-tu-salud/celiaquía. LIAL = Listado Integrado de Alimentos Libres de Gluten, https://listadoalg.anmat.gob.ar/Home. ANMAT sal = https://www.argentina.gob.ar/anmat/comunidad/informacion-de-interes-para-tu-salud/sal. GPC diabetes = Guía Nacional de Práctica Clínica, Diabetes Mellitus Tipo 2, Ministerio de Salud de la Nación, versión breve. CAA = Código Alimentario Argentino, artículo 1372 bis.
Etiquetas de cada alimento, que usan los filtros: gluten, lactosa, carne, pescado, huevo, lacteo, sodio, azucar, fibra. Un alimento con la etiqueta de una condición queda excluido cuando esa condición está tildada, según esta tabla.
- Celiaquía oculta: gluten.
- Intolerancia a la lactosa oculta: lactosa.
- Vegetarianismo oculta: carne y pescado.
- Veganismo oculta: carne, pescado, huevo y lacteo.
- Diabetes oculta: azucar. Marca con Suma fibra los alimentos con la etiqueta fibra.
- Hipertensión arterial oculta: sodio.
Formato de los alimentos comunes: Nombre | comidas | etiquetas | fuente. Comidas: D desayuno, A almuerzo, M merienda, C cena. Sin etiquetas se escribe -.

Alimentos comunes, categoría Frutas y verduras
Frutas de estación | D,A,M,C | fibra | GAPA mensaje 3
Verduras crudas y cocidas | A,C | fibra | GAPA mensaje 3
Alimentos comunes, categoría Cereales, papa y legumbres
Pan integral | D,M,A,C | gluten,fibra | GAPA mensaje 8 y GPC diabetes
Avena | D,M | gluten,fibra | GAPA mensaje 8. La avena figura como TACC en la guía de Defensa del Consumidor
Arroz | A,C | - | [VERIFICAR] fuente propia, confirmar libre de gluten
Fideos | A,C | gluten | GAPA mensaje 8
Papa, batata, choclo o mandioca | A,C | - | GAPA mensaje 8
Lentejas, garbanzos, porotos o arvejas | A,C | fibra | GAPA mensaje 8
Alimentos comunes, categoría Lácteos
Leche | D,M | lactosa,lacteo | GAPA mensaje 6
Yogur | D,M | lactosa,lacteo | GAPA mensaje 6
Queso blando | D,M,A,C | lactosa,lacteo,sodio | GAPA mensaje 6 y ANMAT sal
Alimentos comunes, categoría Carnes y huevos
Carne vacuna magra | A,C | carne | GAPA mensaje 7
Pollo o pavo | A,C | carne | GAPA mensaje 7
Pescado | A,C | pescado | GAPA mensaje 7 y GPC diabetes, p. 44, que recomienda el pescado graso
Huevo | D,M,A,C | huevo | GAPA mensaje 7
Fiambres y embutidos | D,M,A,C | carne,sodio | ANMAT sal
Alimentos comunes, categoría Grasas, frutos secos y semillas
Aceite crudo | A,C | - | GAPA mensaje 9
Frutos secos o semillas sin sal | D,M | fibra | GAPA mensaje 9
Alimentos comunes, categoría Almacén
Azúcar | D,M | azucar | GAPA mensaje 5
Mermelada o dulce | D,M | azucar | GAPA mensaje 5
Caldos, sopas y conservas | A,C | sodio | ANMAT sal y GAPA mensaje 4
Condimentos de uso diario, con sal | A,C | sodio | ANMAT sal
Sustitutos. Cada uno reemplaza a un alimento común cuando está tildada la condición indicada. Formato: Nombre | comidas | etiquetas | reemplaza a X con Condición. Fuente
Celiaquía
Premezcla sin TACC, para pan, pizza o masas | D,M,A,C | - | no reemplaza a nada: se usa solo en los platos marcados solo con Celiaquía. ANMAT celiaquía. Con símbolo oficial y dentro del LIAL
Pan sin TACC | D,M,A,C | - | reemplaza a Pan integral con Celiaquía. ANMAT celiaquía. Con símbolo oficial y dentro del LIAL
Fideos sin TACC | A,C | - | reemplaza a Fideos con Celiaquía. ANMAT celiaquía. Con símbolo oficial y dentro del LIAL
Avena sin TACC | D,M | fibra | reemplaza a Avena con Celiaquía. ANMAT celiaquía. Solo con símbolo oficial y dentro del LIAL
Nota: Los alimentos envasados se eligen con el símbolo oficial sin gluten y figurando en el LIAL de ANMAT: https://listadoalg.anmat.gob.ar/Home. El límite es de 10 mg de gluten por kg. Almacenalos en envases cerrados, separados de los que tienen gluten. Ante la duda sobre un producto, no lo compres. No dibujes ni copies el símbolo: nombralo. Elegí también el arroz, las legumbres y las harinas envasados con el símbolo y dentro del LIAL.
Intolerancia a la lactosa
Leche sin lactosa | D,M | lacteo | reemplaza a Leche con Intolerancia a la lactosa. CAA art. 1372 bis
Yogur sin lactosa | D,M | lacteo | reemplaza a Yogur con Intolerancia a la lactosa. CAA art. 1372 bis
Queso sin lactosa | D,M,A,C | lacteo,sodio | reemplaza a Queso blando con Intolerancia a la lactosa. CAA art. 1372 bis
Nota: Un alimento sin lactosa, deslactosado o 0% lactosa contiene hasta 100 mg de lactosa cada 100 g o 100 ml de alimento listo para consumir (CAA, artículo 1372 bis). Leé la etiqueta.
Vegetarianismo y Veganismo
Tofu | A,C | - | reemplaza a Carne vacuna magra, a Pollo o pavo y a Pescado con Vegetarianismo. [VERIFICAR] fuente propia
Bebida vegetal | D,M | - | reemplaza a Leche con Veganismo y con Intolerancia a la lactosa. [VERIFICAR] enriquecimiento con calcio, fuente propia
Nota Vegetarianismo: [COMPLETAR] nota profesional sobre nutrientes críticos y suplementación.
Nota Veganismo: Una alimentación vegana necesita suplementar vitamina B12, porque los alimentos vegetales no la aportan de forma natural. Definí dosis y momento con tu nutricionista. [VERIFICAR] fuente oficial, hoy sale de un documento del Gobierno de la Ciudad de Buenos Aires sin autor ni fecha.
Diabetes
Edulcorante no nutritivo | D,M | - | reemplaza a Azúcar con Diabetes. GPC diabetes, p. 45
Nota: Repartí los alimentos con hidratos de carbono en porciones chicas a lo largo del día y hacé 4 comidas. Evitá los productos promocionados como alimentos para diabéticos. (GPC diabetes, p. 43 y 46)
Hipertensión arterial
Hierbas y especias, como pimienta, perejil, ají, pimentón u orégano | A,C | - | reemplaza a Condimentos de uso diario, con sal con Hipertensión arterial. GAPA mensaje 4
Nota: Cocinar sin sal y, si hace falta, agregarla después. Comparar el sodio por porción en la etiqueta. La OMS recomienda menos de 5 g de sal por día. (ANMAT sal)
PLATOS (BORRADOR armado con los alimentos de ALIMENTOS. Morena lo revisa antes de publicar). Cada plato se arma solo con alimentos de ALIMENTOS. No agregues platos ni ingredientes, ni cantidades ni porciones.
Formato: Nombre | comidas | ingredientes separados por + | solo con.
Regla de adaptación: para cada plato, revisá sus ingredientes uno por uno según las condiciones tildadas. Si una condición excluye un ingrediente y hay un sustituto para esa condición que ninguna otra condición excluya, cambialo por el sustituto. Si no hay sustituto, ocultá el plato. Un plato marcado solo con una condición aparece únicamente cuando esa condición está tildada.
Tostadas con queso y fruta | D,M | Pan integral + Queso blando + Frutas de estación
Yogur con avena y frutos secos | D,M | Yogur + Avena + Frutos secos o semillas sin sal + Frutas de estación
Huevo con tostadas | D,M | Huevo + Pan integral + Aceite crudo
Leche con avena y fruta | D,M | Leche + Avena + Frutas de estación
Yogur con fruta y semillas | M | Yogur + Frutas de estación + Frutos secos o semillas sin sal
Pan con queso y mermelada | M | Pan integral + Queso blando + Mermelada o dulce
Tostada con huevo y verduras | D,M | Pan integral + Huevo + Verduras crudas y cocidas
Tostadas de premezcla sin TACC con queso y fruta | D,M | Premezcla sin TACC, para pan, pizza o masas + Queso blando + Frutas de estación | solo con: Celiaquía
Pollo con arroz y verduras | A,C | Pollo o pavo + Arroz + Verduras crudas y cocidas + Aceite crudo + Condimentos de uso diario, con sal
Lentejas con arroz y verduras | A,C | Lentejas, garbanzos, porotos o arvejas + Arroz + Verduras crudas y cocidas + Aceite crudo
Carne magra con papa y ensalada | A,C | Carne vacuna magra + Papa, batata, choclo o mandioca + Verduras crudas y cocidas + Aceite crudo + Condimentos de uso diario, con sal
Fideos con verduras y queso | A,C | Fideos + Verduras crudas y cocidas + Queso blando + Aceite crudo
Pescado con papa y verduras | A,C | Pescado + Papa, batata, choclo o mandioca + Verduras crudas y cocidas + Aceite crudo + Condimentos de uso diario, con sal
Tortilla de huevo y verduras | A,C | Huevo + Verduras crudas y cocidas + Papa, batata, choclo o mandioca + Aceite crudo
Pizza casera de premezcla sin TACC con queso y verduras | A,C | Premezcla sin TACC, para pan, pizza o masas + Queso blando + Verduras crudas y cocidas | solo con: Celiaquía
Las notas de Celiaquía, Intolerancia a la lactosa, Veganismo, Vegetarianismo, Diabetes e Hipertensión arterial son el texto que se muestra al tildar cada condición. [VERIFICAR] significa que no hay fuente oficial confirmada: mostralo igual y dejá la etiqueta [COMPLETAR] revisión visible mientras ALIMENTOS_REVISADOS sea false.

3. Botón de arrepentimiento. Sumalo al pie de la página, con ese nombre exacto, como un botón de borde borgoña de 48 px de alto como mínimo, sin pedir registro. Abre un formulario con este contenido. En las preguntas frecuentes, la respuesta sobre devolución termina con: El Sitio tiene botón de arrepentimiento, en el pie de la página.

Botón de arrepentimiento. Texto del formulario: Si te arrepentiste de una compra, podés pedir la cancelación enviando este formulario e indicando en el mensaje tu pack y la fecha de pago. Tenés como máximo hasta 10 días corridos desde que recibiste el producto. Campos: Nombre, Email, Teléfono y Mensaje. Botón: Enviar. Sin reCAPTCHA ni scripts de terceros. Al enviarlo, armá un mensaje de WhatsApp al número de Morena con esos datos, con un enlace que empiece con https://wa.me/5493416016149?text= y los datos codificados. Después del envío mostrá: Recibimos tu pedido. Morena te responde con un código de confirmación dentro de las 24 horas. [COMPLETAR] revisión legal del texto.

4. Si la app tiene panel de administración, en el formulario Cargar recurso nuevo sacá el campo Categoría y cambiá el campo Pack al que pertenece por Se ofrece en, con las opciones Pack Básico, Pack Educativo, Pack Integral y Solo recurso individual. Sumá una casilla También como recurso individual, tildada por defecto y fija cuando se elige Solo recurso individual. En la vista del socio, sacá el filtro por categoría y dejá el buscador por título. Los datos de cada recurso quedan: título, packs en los que se ofrece, si también se vende como recurso individual e imagen. Los grupos del catálogo de 49 siguen fijos en la configuración de la página.

CONTROL DE CALIDAD
Antes de mostrarme la app, verificá: la lista de compras pide primero las condiciones, después las comidas y muestra platos, cada plato se adapta o se oculta según las condiciones tildadas, la lista final no repite ingredientes, Ya lo tengo tacha el ingrediente y lo baja, y todo se guarda solo en el dispositivo. El botón de arrepentimiento está en el pie, abre el formulario con Nombre, Email, Teléfono, Mensaje y Enviar, y muestra el texto indicado. El formulario Cargar recurso nuevo no tiene Categoría y permite elegir Solo recurso individual. No hay platos ni ingredientes fuera de PLATOS y ALIMENTOS.

EMPIEZA
Aplicá los cambios ahora. No me hagas preguntas ni escribas nada antes.

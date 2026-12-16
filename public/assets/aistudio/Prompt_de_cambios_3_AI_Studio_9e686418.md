PROMPT DE CAMBIOS 3 · MICROAPP DE HERRAMIENTAS NUTRICIONALES · FASE 1

CONTEXTO
Modificá la app que ya construiste. No la rehagas desde cero. Conservá el diseño, la paleta, las tipografías, los packs, los textos legales y todo lo que no figura en esta lista. No me hagas preguntas. Lo que falte, escribilo como [COMPLETAR] con borde punteado.

CAMBIOS
1. Reemplazá las dos herramientas de la sección Vista previa por las de abajo. Conservá las pestañas, el sello Vista previa, el aviso de guardado local y el botón Borrar todo.

Herramientas de vista previa. Armá dos herramientas que funcionen de verdad dentro de la página y guarden lo que hace la persona en su propio dispositivo. Los alimentos de la primera salen solo de ALIMENTOS, en DATOS. No agregues, quites ni cambies alimentos.

1. Lista de compras digital. Se usa en tres pasos, con una barra de avance de tres puntos y los botones Anterior y Siguiente. La persona vuelve a cualquier paso sin perder lo que eligió.
   Paso 1, Elegí tus condiciones. Chips que se tildan y se combinan entre sí: Celiaquía (sin TACC), Intolerancia a la lactosa, Vegetarianismo, Veganismo, Diabetes, Hipertensión arterial. También un chip Ninguna. Veganismo incluye lo de Vegetarianismo. Al tildar un chip aparece debajo su nota corta, tal como está en ALIMENTOS. Texto de ayuda: Elegí una o varias. Es orientación general y no reemplaza el plan de tu nutricionista.
   Paso 2, Elegí tus comidas. Cuatro botones que se tildan: Desayuno, Almuerzo, Merienda y Cena. Por cada comida tildada se abre una tarjeta con las opciones de esa comida, agrupadas por categoría, ya filtradas por las condiciones del paso 1. Cada opción tiene una casilla Sumar a mi lista. Los alimentos sustitutos (premezclas, productos sin lactosa y similares) aparecen en un grupo destacado de la misma tarjeta, con la etiqueta Para tu condición. Un contador muestra cuántas opciones sumó la persona.
   Paso 3, Tu lista. Se arma sola con lo que la persona sumó. Un alimento elegido en varias comidas aparece una sola vez, con una etiqueta por cada comida. La lista tiene dos zonas, Para comprar y Ya lo tengo en casa. Cada ítem tiene la casilla Ya lo tengo: al tildarla, el ítem se tacha con una animación corta y baja a Ya lo tengo en casa. Al destildarla vuelve a Para comprar. Arriba, un contador: Te faltan N de M. La persona agrega ítems propios en un campo de texto, que van a Para comprar. Si la persona cambia una condición después de armar la lista, quitá de la lista los alimentos que ya no corresponden y avisá cuáles quitaste.
   Condiciones combinadas: un alimento se muestra solo si ninguna condición tildada lo excluye. Un sustituto se muestra si al menos una condición tildada lo pide y ninguna otra lo excluye. Si una combinación deja una comida sin opciones, mostrá: Con estas condiciones no hay opciones cargadas para esta comida. Consultá a tu nutricionista. No inventes alimentos para completarla.
   Notas de las condiciones: mostrá la nota de cada condición tildada en el paso 3, arriba de la lista. Las notas y las etiquetas Suma fibra salen de ALIMENTOS.
   Pie de la herramienta: Fuentes: ANMAT, Guías Alimentarias para la Población Argentina, Guía Nacional de Práctica Clínica de Diabetes Mellitus Tipo 2 y Código Alimentario Argentino. Las opciones son orientación general sobre alimentos de la compra y no reemplazan el plan de tu nutricionista.
2. Registro de síntomas, un diario con escala visual. Formulario con estos campos: fecha (por defecto hoy), hora, qué comí (texto, con los alimentos separados por comas), síntoma (texto breve que escribe la persona, opcional) y nota. Escala de intensidad de 1 a 5, elegida con cinco botones grandes, con número y nombre: 1 Apenas, 2 Leve, 3 Moderada, 4 Fuerte, 5 Intensa. Colores de la escala, de menor a mayor: oliva claro #E6E8C8, mostaza claro #FBE9C0, mostaza #F1B85F, naranja #E8742A y borgoña #932741. El número y el nombre van siempre visibles, el color nunca es el único dato. Si la persona deja el síntoma vacío, la intensidad no se pide y el registro cuenta como comida sin síntoma. No cargues lista de síntomas ni definiciones: eso va en el recurso del pack.
   Debajo del formulario:
   a) Gráfico de la semana. Siete columnas, una por día, de lunes a domingo, con los botones Semana anterior y Semana siguiente. Cada columna muestra una barra con la intensidad máxima del día, en el color de la escala, con el número encima y la cantidad de registros con síntoma. Los días sin registros quedan vacíos. Hecho con CSS o SVG, sin librerías, con un texto alternativo y una tabla oculta para lectores de pantalla.
   b) Lista de registros, del más reciente al más antiguo, con un botón para borrar cada uno.
   c) Qué se repite. Aparece desde que hay 5 registros y al menos 2 con síntoma. Cuenta cada alimento escrito en qué comí. Muestra, para los alimentos que aparecen en 2 o más registros con síntoma, cuántas veces aparecieron con síntoma y cuántas sin síntoma, por ejemplo: Leche: 3 veces con síntoma, 4 sin síntoma. Ordená de mayor a menor cantidad con síntoma. Normalizá el texto sin tildes ni mayúsculas para comparar. Debajo, este aviso en un recuadro: Esto es un conteo de lo que anotaste. No es un diagnóstico y no indica que un alimento cause el síntoma. Llevalo a tu consulta con tu nutricionista. No uses las palabras causa, culpable, alergia, intolerancia ni disparador en ningún resultado calculado.

Reglas de las dos herramientas:
- Lo que hace la persona se guarda solo en su dispositivo, en el localStorage del navegador, con nombres que empiecen con mm-. Eso incluye las condiciones elegidas, las comidas, la lista, los ítems tachados y los registros. No uses cookies ni IndexedDB. No envíes ni leas datos desde ningún servidor y no uses analítica. Nadie más ve esos datos, tampoco Morena.
- Guardá cada cambio al instante y recuperalo al volver a abrir la página. Si el navegador no permite guardar, envolvé el acceso en try y catch y mostrá este mensaje: Tu navegador no permite guardar acá. Lo que escribas se borra al cerrar la página.
- Arriba de cada herramienta mostrá este aviso: Lo que escribís acá se guarda solo en este dispositivo. Nadie más lo ve. Si usás un dispositivo compartido, tocá Borrar todo al terminar.
- Botón Borrar todo en cada herramienta, con confirmación. Borra también lo guardado en el dispositivo.
- Un aviso discreto Guardado en este dispositivo aparece cada vez que se guarda.
- Las condiciones de la lista de compras solo filtran lo que se ve en pantalla. No pidas nombre, edad, peso, diagnóstico confirmado ni ningún dato que identifique a una persona.
- Sin botones de descargar, imprimir, exportar ni compartir.
- Sello Vista previa visible en cada una. Mientras ALIMENTOS_REVISADOS valga false, mostrá junto al sello la etiqueta [COMPLETAR] revisión profesional de las listas de alimentos.
- Todo se maneja con teclado, con foco visible, y los controles miden 48 px de alto como mínimo. Con prefers-reduced-motion se apagan el tachado animado, las barras y las transiciones.

2. Sumá al módulo de configuración las constantes ALIMENTOS (con este contenido) y ALIMENTOS_REVISADOS, con valor false.

ALIMENTOS (BORRADOR armado desde fuentes oficiales. Morena lo revisa antes de publicar. Constante ALIMENTOS_REVISADOS = false hasta que lo haga). La lista de compras usa solo esto. No agregues alimentos, marcas, cantidades, porciones ni cifras.
Fuentes: GAPA = Guías Alimentarias para la Población Argentina, Ministerio de Salud de la Nación, https://argentina.gob.ar/salud/alimentacion-saludable/grafico. ANMAT celiaquía = https://www.argentina.gob.ar/anmat/comunidad/informacion-de-interes-para-tu-salud/celiaquía. LIAL = Listado Integrado de Alimentos Libres de Gluten, https://listadoalg.anmat.gob.ar/Home. ANMAT sal = https://www.argentina.gob.ar/anmat/comunidad/informacion-de-interes-para-tu-salud/sal. GPC diabetes = Guía Nacional de Práctica Clínica, Diabetes Mellitus Tipo 2, Ministerio de Salud de la Nación, versión breve. CAA = Código Alimentario Argentino, artículo 1372 bis.
Etiquetas de cada alimento, que usan los filtros: gluten, lactosa, carne, pescado, huevo, lacteo, sodio, azucar, fibra. Un alimento con la etiqueta de una condición se oculta cuando esa condición está tildada, según esta tabla.
- Celiaquía oculta: gluten.
- Intolerancia a la lactosa oculta: lactosa.
- Vegetarianismo oculta: carne y pescado.
- Veganismo oculta: carne, pescado, huevo y lacteo.
- Diabetes oculta: azucar. Marca con Suma fibra los alimentos con la etiqueta fibra.
- Hipertensión arterial oculta: sodio.
Formato: Nombre | comidas | etiquetas | fuente. Comidas: D desayuno, A almuerzo, M merienda, C cena. Sin etiquetas se escribe -.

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
Pescado | A,C | pescado | GAPA mensaje 7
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
Sustitutos por condición (aparecen solo si la condición está tildada)
Celiaquía
Premezcla sin TACC, para pan, pizza o masas | D,M,A,C | pide: Celiaquía | ANMAT celiaquía. Con símbolo oficial y dentro del LIAL
Pan sin TACC | D,M,A,C | pide: Celiaquía | ANMAT celiaquía. Con símbolo oficial y dentro del LIAL
Fideos sin TACC | A,C | pide: Celiaquía | ANMAT celiaquía. Con símbolo oficial y dentro del LIAL
Avena sin TACC | D,M | pide: Celiaquía | ANMAT celiaquía. Solo con símbolo oficial y dentro del LIAL
Nota: Los alimentos envasados se eligen con el símbolo oficial sin gluten y figurando en el LIAL de ANMAT: https://listadoalg.anmat.gob.ar/Home. El límite es de 10 mg de gluten por kg. Almacenalos en envases cerrados, separados de los que tienen gluten. Ante la duda sobre un producto, no lo compres. No dibujes ni copies el símbolo: nombralo.
Intolerancia a la lactosa
Leche sin lactosa | D,M | pide: Intolerancia a la lactosa, etiqueta lacteo | CAA art. 1372 bis
Yogur sin lactosa | D,M | pide: Intolerancia a la lactosa, etiqueta lacteo | CAA art. 1372 bis
Queso sin lactosa | D,M,A,C | pide: Intolerancia a la lactosa, etiqueta lacteo,sodio | CAA art. 1372 bis
Bebida vegetal | D,M | pide: Intolerancia a la lactosa | [VERIFICAR] enriquecimiento con calcio, fuente propia
Nota: Un alimento sin lactosa, deslactosado o 0% lactosa contiene hasta 100 mg de lactosa cada 100 g o 100 ml de alimento listo para consumir (CAA, artículo 1372 bis). Leé la etiqueta.
Vegetarianismo y Veganismo
Tofu | A,C | pide: Vegetarianismo | [VERIFICAR] fuente propia
Legumbres con cereales | A,C | pide: Vegetarianismo, etiqueta fibra | GAPA mensaje 8. [VERIFICAR] la complementación proteica no figura en la guía
Frutos secos o semillas sin sal | D,M | pide: Vegetarianismo, etiqueta fibra | GAPA mensaje 9
Bebida vegetal | D,M | pide: Veganismo | [VERIFICAR] enriquecimiento con calcio, fuente propia
Nota Vegetarianismo: [COMPLETAR] nota profesional sobre nutrientes críticos y suplementación.
Nota Veganismo: Una alimentación vegana necesita suplementar vitamina B12, porque los alimentos vegetales no la aportan de forma natural. Definí dosis y momento con tu nutricionista. [VERIFICAR] fuente oficial, hoy sale de un documento del Gobierno de la Ciudad de Buenos Aires sin autor ni fecha.
Diabetes
Edulcorante no nutritivo | D,M | pide: Diabetes | GPC diabetes, p. 45
Pescado graso, como atún, caballa o sardinas | A,C | pide: Diabetes, etiqueta pescado | GPC diabetes, p. 44
Palta | A,C | pide: Diabetes | GPC diabetes, p. 44
Semillas de chía o lino | D,M | pide: Diabetes, etiqueta fibra | GPC diabetes, p. 44
Nota: Repartí los alimentos con hidratos de carbono en porciones chicas a lo largo del día y hacé 4 comidas. Evitá los productos promocionados como alimentos para diabéticos. (GPC diabetes, p. 43 y 46)
Hipertensión arterial
Hierbas y especias, como pimienta, perejil, ají, pimentón u orégano | A,C | pide: Hipertensión arterial | GAPA mensaje 4
Limón o ajo para dar sabor | A,C | pide: Hipertensión arterial | ANMAT sal
Frutas y verduras frescas | A,C | pide: Hipertensión arterial, etiqueta fibra | ANMAT sal
Nota: Cocinar sin sal y, si hace falta, agregarla después. Comparar el sodio por porción en la etiqueta. La OMS recomienda menos de 5 g de sal por día. (ANMAT sal)
Las notas de Celiaquía, Intolerancia a la lactosa, Veganismo, Vegetarianismo, Diabetes e Hipertensión arterial son el texto que se muestra al tildar cada condición. [VERIFICAR] significa que no hay fuente oficial confirmada: mostralo igual y dejá la etiqueta [COMPLETAR] revisión visible mientras ALIMENTOS_REVISADOS sea false.

3. Cambios de texto.
- En el Aviso legal, punto 4, bullet Datos de salud, reemplazá la segunda oración por: Lo que escribís en las herramientas interactivas, incluidas las condiciones que elegís en la lista de compras para filtrar alimentos, se guarda solo en tu dispositivo, en el almacenamiento local de tu navegador.
- En las preguntas frecuentes, cambiá la pregunta por: ¿Alguien ve lo que escribo o elijo en las herramientas? La respuesta sigue igual: No. Se guarda solo en tu dispositivo.
- En el recorrido guiado, el paso 2 señala el primer paso de la lista de compras o el formulario del registro y avanza solo cuando la persona tilda una condición o agrega un registro, o con el botón Siguiente.
- La regla 3 de restricciones tiene una sola excepción: los alimentos y las notas de ALIMENTOS. La regla 7 tiene dos: los chips de condición de la lista de compras y lo que la persona escribe en el registro de síntomas. Sirven solo para filtrar y anotar en su pantalla, quedan solo en su dispositivo y nunca se envían a un servidor.

CONTROL DE CALIDAD
Antes de mostrarme la app, verificá: la lista de compras funciona en tres pasos. Cada condición oculta los alimentos que indica la tabla. Los sustitutos aparecen solo con su condición. Las condiciones combinadas se respetan. Un alimento elegido en varias comidas aparece una vez. Tildar Ya lo tengo lo tacha y lo baja a Ya lo tengo en casa, y el contador Te faltan N de M es correcto. El registro tiene la escala de 1 a 5 con número y nombre, el gráfico semanal y el resumen Qué se repite desde 5 registros con 2 con síntoma. El resumen cuenta con síntoma y sin síntoma y no usa las palabras causa, culpable, alergia, intolerancia ni disparador. Todo se guarda solo en el dispositivo, se recupera al recargar y no se envía nada. Cada herramienta muestra el aviso, el sello Vista previa y la etiqueta [COMPLETAR] revisión profesional de las listas de alimentos. No hay alimentos ni cifras fuera de ALIMENTOS. Con prefers-reduced-motion se apagan las animaciones.

EMPIEZA
Aplicá los cambios ahora. No me hagas preguntas ni escribas nada antes.

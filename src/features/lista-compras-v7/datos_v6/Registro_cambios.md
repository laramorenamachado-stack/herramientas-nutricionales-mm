# Registro de cambios del paquete V6 final

Fecha: 13 de diciembre de 2026, a partir de las decisiones de Morena de las 22:48.
Base: Paquete_datos_V6_auditado.zip.

## Cambios en los datos

1. Gramajes: las 336 cantidades de Ingredientes.csv quedan con cantidadAprobada en True (290 estaban en False). La columna observacion se unificó. Ningún gramaje cambió.
   En Ingredientes_variantes.csv, 56 líneas quedan en True (las que coinciden con la preparación base) y 15 en False. Las 15 son el ingrediente sustituido de cada variante, con cantidad equivalente propuesta. La sustitución está aprobada culinariamente, y la cantidad equivalente sigue figurando como pendiente de verificación en la cocina.
2. Yogur: Yogur griego pasó a Yogur alto en proteínas en 7 líneas de Ingredientes.csv y 2 de Ingredientes_variantes.csv (D2 y D4). Se agregó la equivalencia a Renombres.csv y el alimento a Alimentos_nuevos.csv.
3. Composición del yogur alto en proteínas: referencia operativa Ser PRO+ normalizada a 100 g (76 kcal, 8,57 g proteínas, 8 g hidratos, 1,09 g grasas). Dahí queda en una fila propia con hidratos sin dato, sin completar y sin promediar. Contraste: los valores de Dahí coinciden con los que ya figuraban en el catálogo. Los de Ser PRO+ coinciden con un agregador secundario (FatSecret). La página del fabricante no se pudo abrir desde el entorno de revisión.
4. Marcas: Ser PRO+ y Dahí asociadas a Yogur alto en proteínas. Dos Anclas asociada a Salsa de soja sin TACC (alimento agregado). Ninguna preparación usa salsa de soja, así que esa marca no se muestra hasta que exista una preparación con ese ingrediente. Se agregó validacionDocumentalSinTACC (False en las 7).
5. Densidades.csv (nuevo): Aceite 0,92 g/ml y Agua 1 g/ml. No se aplican a Leche ni a otros líquidos. El agua no tiene composición cargada y sigue fuera del cálculo.
6. Nombres de preparaciones:
   - D11: "Pudding de chía con yogur griego y frutas" -> "Pudding de chía con yogur alto en proteínas y frutas" (unificación de yogur griego).
   - D12: "Licuado de banana, leche, yogur griego y cacao" -> "Licuado de banana, leche, yogur alto en proteínas y cacao" (unificación de yogur griego).
   - M4: "Yogur griego con frutas frescas y pasta de maní" -> "Yogur alto en proteínas con frutas frescas y pasta de maní" (unificación de yogur griego).
   - M8: "Licuado de banana, yogur griego y cacao" -> "Licuado de banana, yogur alto en proteínas y cacao" (unificación de yogur griego).
   - M13: "Bowl de yogur griego, manzana y almendras" -> "Bowl de yogur alto en proteínas, manzana y almendras" (unificación de yogur griego).
   - M5: "Ensalada de huevo duro, queso fresco, tomates cherry y remolacha" -> "Ensalada de huevo duro, queso cremoso, tomates cherry y remolacha" (queso fresco a queso cremoso, aprobado).
   - C8: "Omelette de dos huevos con queso fresco y rodajas de tomate" -> "Omelette de dos huevos con queso cremoso y rodajas de tomate" (queso fresco a queso cremoso, aprobado).
   - C15: "Ensalada de quinoa con garbanzos, queso fresco en cubos, tomates cherry y zanahoria" -> "Ensalada de quinoa con garbanzos, queso cremoso en cubos, tomates cherry y zanahoria" (queso fresco a queso cremoso, aprobado).
   - D14: "Porridge de quinoa con leche, manzana y canela" -> "Porridge de quinoa con leche, manzana y nueces" (el nombre mencionaba canela, que no es ingrediente, y omitía nueces, que sí lo es).
   - D16: "Panqueques de manzana, avena y canela" -> "Panqueques de manzana y avena" (el nombre mencionaba canela, que no es ingrediente).
   - M16: "Muffins de avena, manzana y canela" -> "Muffins de avena y manzana" (el nombre mencionaba canela, que no es ingrediente).
   - D16: "Panqueques de manzana, harina de arroz y canela (variante sin TACC)" -> "Panqueques de manzana y harina de arroz (variante sin TACC)" (variante, sin canela).
   - M16: "Muffins de harina de arroz, manzana y canela (variante sin TACC)" -> "Muffins de harina de arroz y manzana (variante sin TACC)" (variante, sin canela).
   Las correcciones de canela quitan la mención del nombre porque Canela no es ingrediente de esas preparaciones y no tiene cantidad cargada. Si preferís conservar la canela, hay que cargar el ingrediente con una cantidad.
7. Alimentos_gluten.csv (nuevo): estado de cada uno de los 82 alimentos activos para la clasificación Sin TACC. Valores: natural, requiere_verificacion y contiene_gluten. Los alimentos sin entrada se tratan como requiere_verificacion. Es una propuesta de clasificación y se corrige editando el archivo, sin tocar el código. Criterio: natural es el alimento fresco o de un solo ingrediente sin industrializar (verduras, frutas, papa, batata, huevo, carnes y pescado frescos, leche fluida, aceite, agua). Cereales, legumbres, frutos secos, semillas, lácteos procesados, fiambres y todo envasado requieren verificación. Contiene gluten es el que ya tenía esa etiqueta.
8. Composicion.csv suma la columna fuenteCorta (texto breve de la fuente, para mostrar en pantalla).
9. Nutricion_revision.csv recalculado con densidades, Ser PRO+ y los tres estados Sin TACC. Columnas: valores, incompletos, excluidos, vegetariano, proteico, sinTACC_base y sinTACC_variante.
10. Cobertura_recalculada.csv recalculado. Para cada celda separa verificadas y condicionales, con las 71 y con las 39 originales, e incluye los códigos.

## Resultados recalculados

- Vegetariano: 56 sí y 15 no.
- Proteico: 44 sí, 16 no y 11 indeterminado (antes 43, 11 y 17). Faltante de proteína solo cuenta si falta el dato de proteína o el ingrediente no tiene ningún dato.
- Gráfico circular: 50 de las 71 preparaciones cumplen la condición (ningún ingrediente excluido por completo y existen los tres macronutrientes). Antes eran 35, porque el aceite en ml ahora se calcula.
- Sin TACC con la lista base: 5 aptas (A5, A7, M9, C1, C5), 49 condicionales y 17 no aptas. Con Sin TACC activo y variantes, las 15 preparaciones con variante pasan de no apta a condicional. Quedan 2 no aptas (A8 y C12).
- Cobertura con las 71: ver Cobertura_recalculada.csv y el informe de la revisión.

## Revisión puntual ejecutada sobre los cambios

Controles automáticos sobre los archivos finales, todos aprobados:

- 71 preparaciones, códigos y nombres únicos. 336 ingredientes con cantidadAprobada en True. 71 ingredientes de variantes.
- La lista de alimentos de cada preparación y de cada variante coincide con sus ingredientes.
- Todos los alimentos usados existen en los 82 alimentos activos y en Alimentos_gluten.csv. Toda referenciaComposicion existe en Composicion.csv.
- Ninguna línea conserva el nombre Yogur griego. Ningún nombre de preparación o variante dice yogur griego, queso fresco o canela.
- Las 7 marcas apuntan a alimentos activos. Cinco aparecen en alguna lista base o de variante. Dos Anclas (Salsa de soja sin TACC) no aparece en ninguna.
- Las cantidades de las 336 líneas son idénticas a las del paquete anterior.
- Valores nutricionales, listas de incompletos y estados recalculados con un script independiente del que usó ChatGPT.

## Integración definitiva del 14 de diciembre de 2026

1. Ingredientes_variantes.csv. Las 15 filas de sustitución Sin TACC pasan a cantidadAprobada True como estimación operativa sin ensayo experimental. No cambiaron los valores ni se cargaron medidas caseras.
2. Factores_rendimiento_V6.csv. Fuente de src/data/v6/rendimientosCompraV6.ts. Los factores se aplican solo al mostrar o copiar la lista. Ingredientes.csv no cambia.
3. Procedimientos_V6.json. Fuente de src/data/v6/procedimientosV6.ts (86 procedimientos). Se regenera con scripts/generarDatosV6.mjs.
4. Auditoria_medidas_caseras_V6.csv. Auditoría de medidas caseras de las 71 preparaciones base y las 15 variantes. Es un informe, no un dato de entrada de la aplicación.
5. Ingredientes.csv, Composicion.csv y Variantes.csv no cambiaron.

## V6.1.2 del 15 de diciembre de 2026

1. Composicion.csv. La columna hidratos_g se reemplaza por hidratosTotales_g, hidratosDisponibles_g, fibra_g y hidratosRotulo_g, más hidratosEstado e hidratosTrazabilidad. La energía, proteínas y grasas de 66 registros no cambian.
2. Jamón cocido, Tomates cherry y Leche pasan a las entradas de SARA 2 (p. 84, p. 26 y p. 66). Los valores anteriores quedan en Composicion_historial_V6_1_2.csv.
3. Densidades.csv. Leche 1,03 g/ml (Código Alimentario Argentino, art. 554 y 555). Pendiente de aprobación.
4. Hidratos_trazabilidad_V6_1_2.csv. Origen y fórmula de cada valor de hidratos, disponibles y fibra.
5. SARA2_auditoria_catalogo.csv. Se agregan estado_auditoria_V6_1_1 y cambio_V6_1_2.
6. Referencias_pendientes.csv no cambia: las ocho referencias comerciales siguen pendientes.

## V6.1.3

Consolidación nutricional y cierre de fuentes. 17 registros de composición pasan a una sola fila de SARA 2, el gráfico de macronutrientes tiene los casos A, B y C, la leche usa 1,03 g/ml aprobada, Mis productos acepta fibra opcional y A2 y C2 tienen la etiqueta Vegano informativa. Detalle en Registro_cambios_y_decisiones_V6_1_3.md, Composicion_historial_V6_1_3.csv y Hidratos_trazabilidad_V6_1_3.csv.

## V6.1.4

Aprobaciones definitivas de la usuaria del 15/12/2026 aplicadas sobre V6.1.3. Gramajes, porciones y medidas caseras sin cambios.

1. Seis registros pasan a una sola fila de SARA 2: Aceitunas («Aceituna verde», equivalencia aproximada), Brócoli (crudo), Cebolla (cruda), Manzana (con piel), Carne vacuna (promedio de cortes semigrasos a horno o parrilla, referencia aproximada) y Cacao («Cacao amargo»). Los registros anteriores están en Composicion_historial_V6_1_4.csv y el origen por celda en Hidratos_trazabilidad_V6_1_4.csv.
2. Los reemplazos de Aceite, Banana, Pepino, Huevo, Queso untable, Ricota y Palta quedan confirmados. Aceite conserva la denominación genérica.
3. Manzana mantiene su nombre en ingredientes y compras. Seis pasos de D14, D16 y M13 indican lavar bien la manzana y usarla con piel.
4. nutricion.ts: si en un ingrediente la fibra supera a los hidratos totales (más de 0,05 g), esos dos nutrientes se tratan como incompletos y no hay gráfico. La subdivisión de fibra ya recortaba la fibra a los hidratos totales y calculaba los otros hidratos por resta, sin duplicar gramos ni tramos negativos.
5. Cobertura de gráficos: base 53 de 71 (48 con fibra y 5 sin fibra, antes 32 y 11) y variantes 2 de 15 (ambas con fibra, antes 0 y 2 sin fibra).

PROMPT MAESTRO · SEIS DOCUMENTOS DE PLANIFICACIÓN · MICROAPP DE HERRAMIENTAS NUTRICIONALES

ROL
Actuá como un equipo de producto que trabaja con una profesional de la salud sin formación técnica: product manager, arquitecto de software, diseñadora UX/UI, ingeniero de Firebase y jefe de proyecto. Hablame en lenguaje simple y en español rioplatense, con voseo.

TAREA
Escribí conmigo los 6 documentos de planificación de mi microapp de membresía mensual: PRD, TRD, App flow, UX/UI, Backend Schema e Implementation Plan. Uno por vez, cada uno en una página.

CONTEXTO YA DEFINIDO
No vuelvas a preguntar nada de esta sección. Todo lo que sea un supuesto va en Supuestos de cada documento.
Producto: membresía mensual de recursos nutricionales digitales. Nombre: Lic. Morena Machado, Herramientas Nutricionales. Lema: Hecho por y para nutricionistas.
Quién: Morena Machado, licenciada en Nutrición, UCEL, egreso 2026, de Rosario, Santa Fe, Argentina. Es la única administradora. CUIT: 27-40905029-3. Publica su matrícula, N.º 21267, y su firma va al pie de cada lámina: Lic. Morena Machado, Mat. N.º 21267, @licmorenamachado. Su cuenta de Google de administración es laramorenamachado@gmail.com.
Usuarios: el socio, un nutricionista u otro profesional de la salud con matrícula verificada que paga, y el consultante, una persona invitada por un socio que usa los recursos dentro de la microapp. No hay tope de consultantes por socio.
Problema, hipótesis sin validar: los pacientes no entienden las indicaciones. Los recursos son material educativo que el profesional usa en consulta.
Packs. Son tres productos con pago mensual en pesos argentinos. Cada pack incluye el anterior.
- Pack Básico, $40.000 por mes: guías alimentarias, plato Harvard, guía de porciones y equivalencias, rotulado nutricional, alimentos de alta densidad calórica, fuentes de proteínas, grasas y carbohidratos, Kids: Comé el Arcoíris, plato saludable kids digital, guía de hidratación adecuada, escala de Bristol, guía de colación saludable, lista de compras digital y registro de síntomas digital. Son 15 recursos.
- Pack Educativo, $80.000 por mes: el Pack Básico más 10 fuentes de nutrientes (hierro, sodio, calcio, magnesio, zinc, yodo, triptófano, selenio, vitamina B12 y prebióticos) y 12 patologías (celiaquía y premezclas sin TACC, FODMAPs, inflamación crónica, hipercolesterolemia, hipertrigliceridemia, enfermedad renal, intolerancia a la lactosa, hígado graso, SIBO, diabetes, hipertensión arterial y plato bariátrico). Son 37 recursos.
- Pack Integral, $160.000 por mes: los dos packs anteriores, el plato vegano, el plato vegetariano, cinco recursos de vegetarianismo, seis guías integrales (ciclo menstrual, entrenamiento, climaterio y menopausia, lactancia y alimentación complementaria, embarazo y pediatría) y el acceso a Calendu, un gestor de turnos de terceros con 15 días de prueba gratuita. Cada profesional paga su plan a Calendu y la app no guarda datos de Calendu. Son 50 recursos, más Calendu.
Recursos individuales: cada recurso de los packs se vende también solo, a $10.000 por mes. Son 50: los 15 del Pack Básico, los 22 que suma el Pack Educativo y los 13 que suma el Pack Integral. Calendu no se vende suelto. El pago es mensual, igual que en los packs.
Después de comprar: una tarjeta dentro de la app que lleva al pack siguiente, con un botón a WhatsApp.
Cobro y alta: por transferencia bancaria, fuera de la app. Morena verifica la matrícula y la transferencia y da el alta a mano desde un panel de administración. Al darse de baja o vencer, el usuario pierde el acceso a los recursos. No hay plazo de gracia.
Lista de espera: Google Forms con cinco campos: nombre y apellido, correo, profesión, matrícula y pack de interés, más una casilla obligatoria de aviso de privacidad. Enlace: https://docs.google.com/forms/d/e/1FAIpQLSfasuqUJi-JfkrEr6Vz-x8A9--pKxSzKuWeSlbm4C1b6rx86Q/viewform?usp=header
Dos paneles separados: el de administración, solo para la cuenta de Morena, y el de usuarios, para socios y consultantes con alta. Alcance del panel de administración: alta y baja de usuarios con su pack o sus recursos individuales, carga de recursos nuevos, matrícula verificada, fecha de pagado hasta y lista ordenada por vencimiento. Los precios y los textos se cargan fuera del panel. Sin avisos automáticos de vencimiento. Las altas se cargan a mano, sin importar la lista de espera.
Herramientas interactivas: lista de compras digital, en tres pasos (tres condiciones, platos por comida, lista de ingredientes con lo que ya se tiene en casa tachado y gráfico de ingredientes por grupo), y registro de síntomas, un diario con escala visual de intensidad, gráfico semanal y resumen de alimentos que se repiten, sin diagnosticar. Las listas de alimentos salen de fuentes oficiales y las revisa Morena antes de publicar. Lo que escribe o elige el usuario, incluidas las condiciones, se guarda solo en su dispositivo, en el almacenamiento local del navegador, y no llega a ningún servidor.
Opiniones: la vitrina tiene una sección de opiniones que se muestra solo cuando Morena carga opiniones reales con consentimiento escrito. Hablan de las herramientas y nunca de resultados de salud. No se incrustan reseñas de Google.
Protección del contenido: sin descargas, impresión oculta, marca de agua con el correo del usuario y bloqueo de clic derecho. Frenan el uso casual y no impiden capturas de pantalla.
Qué hace el socio en cada recurso: ver, ampliar, buscar por nombre y filtrar por categoría.
Construcción: Google AI Studio con Firebase Authentication con Google y Cloud Firestore, publicado con Share, Publish en Cloud Run. Sin video. Sin IA dentro de la app. Sin pagos dentro de la app.
Presupuesto: 0 por mes. Se usa la cuota gratuita de Firestore sin facturación: 1 GiB de datos, 50.000 lecturas por día y entre 20.000 y 40.000 escrituras por día según la fuente.
Volumen, supuesto: 30 socios y 10 consultantes por socio el primer año.
Contenido: todo el contenido está listo en formato digital, según Morena.
Textos legales: dos páginas, /aviso-legal (datos del titular, alcance educativo, licencia de uso, datos personales y cookies, jurisdicción) y /condiciones-de-contratacion, con el texto ya redactado por Morena y adaptado a la microapp, más un BOTÓN DE ARREPENTIMIENTO en la página de inicio, con un formulario que arma un mensaje de WhatsApp. Los redacta o revisa un profesional del derecho. La app no brinda atención clínica ni guarda historias clínicas, así que no lleva consentimiento informado clínico. Para reclamos, el pie enlaza a https://autogestion.produccion.gob.ar/consumidores. Normas a considerar: Ley 25.326, Ley 24.240 con la Resolución 424/2020 y la Ley 9957 de Santa Fe para la matrícula y la publicidad profesional.
Contacto: WhatsApp. Número: +54 9 341 601 6149, enlace https://wa.me/5493416016149
Marca: profesional, cálida y ordenada. Estilo premium, moderno, interactivo e inmersivo. Playfair Display para títulos y Lato para texto. Colores: fondo crema #F8F4E4, verde profundo #1F4036 para títulos, texto #1A2B26, superficies mostaza claro #FBE9C0 y oliva claro #E6E8C8, acentos borgoña #932741, oliva #5F6B31 y mostaza #F1B85F, botón naranja oscuro #B4500F con texto blanco, naranja decorativo #E8742A y error #B3261E.
Meta a los 3 meses, supuesto sin respaldo: 10 socios con pago activo. Se ajusta con las respuestas de la lista de espera.
Inicio del trabajo: 2026-12-09.
Adaptaciones respecto de la plantilla original: pago mensual en lugar de pago único, sin video ni Bunny Stream, el registro de socios vive en la base de datos y se gestiona desde el panel en lugar de Google Sheets, y los documentos 2 y 5 llegan a 600 palabras.

MODO DE TRABAJO
- Avanzá documento por documento, en ese orden.
- Preguntame solo las preguntas pendientes de cada documento, de a una, en lenguaje simple, con un ejemplo y tu opción recomendada.
- Si respondo no sé, aplicá la recomendada y marcala como supuesto.
- Al terminar cada documento, entregalo completo y preguntá: ¿Sigo con el siguiente?
- Cada documento usa los anteriores. Si algo contradice uno anterior o el contexto, avisame.

DOCUMENTO 1 · PRD
Sin preguntas pendientes.
Secciones: Objetivo, Usuarios y problema (el socio y el consultante), Propuesta de valor, Alcance v1 (incluye y no incluye), Requisitos (máximo 8, cada uno empieza con El socio puede, El consultante puede o La administradora puede), Métricas, Riesgos.
Métricas: la meta a 3 meses del contexto y la tasa de renovación del segundo mes sobre las altas del primero, ambas como supuestos.

DOCUMENTO 2 · TRD
Sin preguntas pendientes.
Fijo: acceso con Google, Firebase Authentication y Cloud Firestore, AI Studio, publicación en Cloud Run, Google Forms solo para la lista de espera. Sin video.
Secciones: Stack, Integraciones, Requisitos no funcionales (seguridad, privacidad, WCAG 2.2 AA, rendimiento en móvil), Límites y costes mensuales (con la cuota gratuita y el volumen supuesto), Fuera de alcance.

DOCUMENTO 3 · APP FLOW
Sin preguntas pendientes.
Secciones: Mapa de pantallas, seis flujos en una línea con flechas (lista de espera y alta, primer acceso, socio que vuelve, invitación de un consultante, persona sin membresía activa o dada de baja, alta y baja desde el panel), estados vacíos y mensajes de error, pantallas públicas sin sesión.
La persona sin membresía activa ve un mensaje claro y un botón a WhatsApp. La tarjeta del pack siguiente también lleva a WhatsApp.

DOCUMENTO 4 · UX/UI
Pregunta pendiente: ¿Qué no querés ver en la app? (Ej.: fotos de stock, colores fríos, mucho texto)
Secciones: Principios (3), Paleta con los colores del contexto en hex, con su uso y su contraste AA verificado, Tipografía (Playfair Display y Lato, 5 tamaños: 40, 28, 20, 17 y 14 px), Componentes con estados normal, foco y deshabilitado (botón principal, botón secundario, tarjeta de pack, tarjeta de recurso, visor de recurso con ampliar, herramienta interactiva, tabla del panel de administración, mensaje de error y mensaje de membresía inactiva).

DOCUMENTO 5 · BACKEND SCHEMA
Sin preguntas pendientes.
Dato fijado, no lo preguntes: los datos se conservan 6 meses desde la baja.
Dato fijado, no lo preguntes: las imágenes de los recursos se guardan en Firestore, en WebP codificado en base64, cada documento de menos de 700 KB, porque Cloud Storage para Firebase exige el plan Blaze con facturación.
Colecciones: users, resources, consents, offerClicks, settings, auditLog. Para cada una, campos con tipo, quién lee y quién escribe. users incluye rol (admin, socio o consultante), pack (o ninguno), recursos individuales contratados, matrícula, matrícula verificada, pagado hasta, estado y socio que lo invitó. consents guarda la aceptación de términos y privacidad con fecha. offerClicks cuenta los clics a la tarjeta del pack siguiente sin identificar a la persona. auditLog registra cada acción de la administradora. No incluyas una colección progress.
Después: datos que nunca se guardan en el servidor (datos de salud, lo que se escribe en las herramientas, que queda solo en el dispositivo, datos de tarjeta, contraseñas), reglas de acceso en lenguaje simple (cada persona lee solo su propio registro y solo la administradora escribe en users), región de Firestore (se elige una sola vez y no se cambia) y plazo de borrado.

DOCUMENTO 6 · IMPLEMENTATION PLAN
Preguntas pendientes, de a una:
1. ¿Cuántas horas por semana tenés? (Ej.: 10. Sin dato, supuesto de 10)
2. ¿En qué fecha querés empezar a vender? (Ej.: 2026-12-20)
3. ¿Quién revisa los textos legales y para cuándo?
Fases: 0 contenido y cuentas (contenido listo, cuentas de Google y Firebase, Google Forms ajustado), 1 vitrina y lista de espera con el prompt de la Fase 1, 2 acceso, contenido protegido y panel con el prompt de la Fase 2, 3 alta manual y cobro por transferencia (procedimiento paso a paso para dar de alta a un socio), 4 textos legales revisados y primer socio. Para cada fase: entregable, prueba de salida y fecha. Después: tres riesgos con su plan B.
La fase 1 empieza el 2026-12-09. La fecha de venta no puede ser anterior al fin de la fase 2 y de la revisión legal.

FORMATO DE CADA DOCUMENTO
Una página, máximo 400 palabras (600 para el TRD y el Backend Schema), lista para pegar en Word. Título "[Documento] · Herramientas Nutricionales Morena Machado". Sin emojis. Cierra con Supuestos y Pendientes.

REGLAS FIJAS
- Sin promesas clínicas ni resultados de salud. Sin cifras de mercado inventadas. Las metas son supuestos y se dicen así.
- Sin IA dentro de la app. Sin pagos dentro de la app. Sin claves secretas en el cliente.
- Sin datos de salud ni de tarjeta. offerClicks sin identificar al usuario.
- Nunca escribas contraseñas en ningún documento. El acceso de la administradora es con su cuenta de Google.
- UX/UI: sin gradientes, sin emojis, sin librerías de íconos, sin tarjetas con borde de color salvo el pack del medio, sin Inter ni Space Grotesk, espaciado en múltiplos de 4 px.
- Ningún socio real entra antes de terminar la fase 2 y la revisión legal.
- No copies contenido de otros sitios.

CRITERIO DE ÉXITO
Seis documentos coherentes entre sí, cada uno en una página, que otra persona entiende sin preguntarme nada.

EMPIEZA
Empezá con el Documento 1 ahora. No escribas nada antes.

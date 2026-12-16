PROMPT MAESTRO · MICROAPP DE RECURSOS NUTRICIONALES · FASE 2

CONTEXTO
Esta es la misma app de la Fase 1. Conservá marca, paleta, tipografías, textos, packs y reglas de la Fase 1, con el mismo nivel de experiencia interactiva y premium. Esta fase suma acceso por membresía y contenido protegido. La vitrina y la lista de espera siguen como páginas públicas.

OBJETIVO
Que solo vean los recursos los socios con membresía activa y los consultantes que ellos invitan. Morena da de alta y de baja a mano, después de verificar la matrícula y la transferencia. La app no cobra ni procesa pagos.

SERVICIOS
Sumá Firebase con Firebase Authentication, con inicio de sesión de Google, y Cloud Firestore. Generá reglas de seguridad de denegación por defecto. Al terminar, mostrame las reglas en texto simple para que Morena las revise antes de publicar.
Cloud Storage para Firebase exige el plan Blaze con facturación. No lo uses. Guardá las imágenes de los recursos en Cloud Firestore, una por documento, comprimidas en WebP y codificadas en base64, con cada documento de menos de 700 KB porque el límite de Firestore es 1 MiB. Se leen con las mismas reglas de acceso que el resto: sesión iniciada, estado activo y pagado hasta vigente. Si una imagen no entra en ese tamaño, listala al final y no cambies de servicio por tu cuenta.

ROLES
- admin: Morena. Su correo de Google va en una constante: laramorenamachado@gmail.com. Entra solo con el inicio de sesión de Google. La app no pide ni guarda contraseñas y ninguna contraseña va en el código
- socio: profesional con matrícula verificada y un pack activo.
- consultante: persona invitada por un socio. Accede mientras la membresía de su profesional esté activa.

DATOS
- usuarios: correo, rol, pack (o ninguno), recursos individuales (lista de recursos contratados, cada uno a $10.000 por mes), matrícula (solo socios), matrícula verificada (sí o no), pagado hasta (fecha), estado (activo o baja), acepta avisos (sí o no, con fecha), socio que lo invitó (solo consultantes).
- recursos: título, packs en los que se ofrece (Pack Básico, Pack Educativo, Pack Integral, uno o ninguno), si también se vende como recurso individual (sí o no, por defecto sí), imagen en base64. Sin campo categoría.
- Los precios y los textos de los packs quedan en la configuración de la app, no en la base de datos.
Guardá solo estos datos personales: correo, rol, pack, matrícula y fechas. Ningún dato de salud.

ACCESO
- Un usuario ve recursos solo si su estado es activo y la fecha de hoy es igual o anterior a pagado hasta. Para un consultante cuenta la fecha del socio que lo invitó. No hay plazo de gracia: el acceso termina al vencer la fecha de pagado hasta.
- Si el usuario está dado de baja, vencido o sin alta, inicia sesión y ve solo este mensaje: Tu membresía no está activa. Escribí por WhatsApp al +54 9 341 601 6149 con el botón que abre https://wa.me/5493416016149. No ve ningún recurso.
- Cada socio ve los recursos de su pack y los recursos individuales que tenga contratados. Lo que incluye cada pack sale de los datos de la Fase 1. Las inclusiones que allá están como [COMPLETAR] siguen pendientes y no las resuelvas vos.
- Los socios del Pack Educativo y del Pack Integral eligen sus infografías entre las 49 del catálogo y las cambian una vez por período de pago. Los del Pack Integral eligen 34 en total, 30 del Pack Educativo y 4 propias. Los 9 recursos del Pack Básico vienen incluidos y no se eligen.
- Los socios del Pack Integral ven también una tarjeta Gestor de turnos Calendu, con la descripción de la Fase 1 y dos enlaces que se abren en una pestaña nueva con rel noopener. La app no guarda ningún dato de Calendu.

PANTALLAS
- Inicio de sesión con Google. Después del ingreso, cada persona ve solo su panel. El panel de administración es solo para el correo de Morena y el panel de usuarios es solo para correos con alta. Nadie ve el panel del otro rol, ni siquiera por enlace directo.
- Socio: sus recursos en tarjetas, un visor inmersivo de recursos a pantalla completa, con zoom por pellizco, avance entre recursos al deslizar, buscador por título, siempre con la marca de agua, su lista de consultantes invitados con alta y baja por correo, una tarjeta que lleva al pack siguiente con un botón a WhatsApp (si solo tiene recursos individuales, lleva al Pack Básico, que trae 9 recursos por el precio de 3 individuales), y cierre de sesión. Sin tope de consultantes por socio.
- Consultante: los recursos del pack y los recursos individuales de su profesional, y cierre de sesión.
- Admin: tabla de usuarios ordenada por la fecha de vencimiento más próxima. Acciones: dar de alta con correo, rol, pack o recursos individuales elegidos de la lista, y matrícula, marcar matrícula verificada, cargar pagado hasta, dar de baja, reactivar y cargar recursos nuevos con título, el campo Se ofrece en (Pack Básico, Pack Educativo, Pack Integral o Solo recurso individual), la casilla También como recurso individual, tildada por defecto y fija cuando se elige Solo recurso individual, e imagen. El formulario no tiene campo Categoría. La tabla muestra una columna Acepta avisos y un botón Copiar correos, que copia los correos de quienes aceptaron para que Morena escriba desde su propio correo. La app no envía correos. La carga acepta PNG o JPG, los convierte a WebP en el navegador, muestra el peso y rechaza el archivo si pasa de 700 KB. El panel no edita precios ni textos.

PROTECCIÓN DEL CONTENIDO
- Los recursos se cargan solo después de iniciar sesión y verificar el acceso. Ninguna imagen ni texto de recurso va dentro del código público de la página.
- Marca de agua sobre cada recurso con el correo del usuario, repetida en diagonal, con baja opacidad, legible y sin tapar el contenido.
- Sin botones de descargar, imprimir, exportar, compartir ni copiar.
- Al imprimir o guardar como PDF, mostrá solo el mensaje Los recursos de esta página no se imprimen.
- Bloqueá clic derecho, arrastre y selección sobre las imágenes. Interceptá Control P y Control S con un mensaje.
- Estas medidas frenan el uso casual y dejan trazabilidad. No impiden una captura de pantalla. No las presentes en la página como protección total.
- En el primer ingreso, antes de mostrar ningún recurso, pedile al usuario que tilde una casilla, sin tildar de entrada, con este texto: Acepto el Aviso Legal y el uso de mi correo electrónico para acceder a los materiales. Aviso Legal enlaza a /aviso-legal. Guardá la fecha de aceptación junto al registro del usuario. Sin la casilla tildada no se accede. Debajo, una segunda casilla, opcional y sin tildar, con este texto: Acepto recibir por correo avisos de nuevos materiales. Guardá su valor (sí o no) y la fecha junto al registro del usuario. El acceso funciona igual sin tildarla.

PÁGINAS LEGALES
Sumá una sección Legal con enlace en el pie de todas las páginas, pública y sin sesión. Mantené las dos páginas de la Fase 1, /aviso-legal y /condiciones-de-contratacion, con los textos de TEXTOS LEGALES de la Fase 1, sin cambiar palabras, salvo lo que indica este bloque. Los revisa un profesional del derecho.
1. Aviso legal: en la sección 4, sumá este punto: Acceso al Sitio: El ingreso es con una cuenta de Google y lo habilita la titular con un alta manual. Se guardan correo, rol, pack o recursos contratados, matrícula (solo profesionales), estado, fechas de pago y vencimiento y fecha de aceptación de este aviso. El correo de los consultantes lo carga el profesional que los invita. Google, por Firebase, procesa estos datos. En Cookies y almacenamiento, sumá: La sesión de inicio de sesión se guarda en el navegador. Antes de Confidencialidad, sumá: Avisos de nuevos materiales: Si tildás la casilla opcional del primer ingreso, la titular te envía por correo avisos de nuevos materiales. La casilla no condiciona el acceso. Podés retirar tu consentimiento cuando quieras escribiendo a laramorenamachado@gmail.com.
2. Condiciones de contratación: precio por mes de cada pack y de cada recurso individual, pago por transferencia, vencimiento sin plazo de gracia, baja, devoluciones y factura, tal como están en TEXTOS LEGALES. Cerrá con: Para reclamos, ingresá a https://autogestion.produccion.gob.ar/consumidores.
BOTÓN DE ARREPENTIMIENTO, con ese nombre exacto: en la página de inicio, visible, de buen tamaño, destacado y sin pedir registro. Abre un formulario con este texto: Si te arrepentiste de una compra, podés pedir la cancelación enviando este formulario e indicando en el mensaje tu pack y la fecha de pago. Tenés como máximo hasta 10 días corridos desde que recibiste el producto. Campos: Nombre, Email, Teléfono y Mensaje. Botón: Enviar. Sin reCAPTCHA ni scripts de terceros. Al enviarlo arma un mensaje de WhatsApp al número de Morena con esos datos. Después del envío muestra: Recibimos tu pedido. Morena te responde con un código de confirmación dentro de las 24 horas. [COMPLETAR] revisión legal del texto.

HERRAMIENTAS INTERACTIVAS
Mantené la regla de la Fase 1. Lo que escribe o elige el usuario en la lista de compras (incluidas las condiciones que tilda para filtrar alimentos) y en el registro de síntomas se guarda solo en su dispositivo, en el localStorage del navegador. No se guarda en Firestore ni llega a ningún servidor. Agregá el id del usuario al nombre de cada dato guardado para que no se mezclen dos cuentas en un mismo dispositivo. El aviso, el botón Borrar todo y el mensaje de falla de almacenamiento siguen como en la Fase 1. La sesión de Firebase también usa el almacenamiento del navegador y está permitida.

REGLAS QUE NO SE NEGOCIAN
1. Todas las reglas de la Fase 1 siguen vigentes.
2. Sin pasarela de pagos. Sin analítica ni scripts de terceros. Sin llamadas a la API de Gemini.
3. Ningún dato de salud en la base de datos. Eso incluye las condiciones elegidas en la lista de compras, los alimentos, los registros de síntomas y la escala de intensidad.
4. No cambies precios, textos ni contenido de los packs de la Fase 1.
5. No me hagas preguntas. Marcá lo demás con [COMPLETAR].

CONTROL DE CALIDAD
Antes de mostrarme la app, probá con tres cuentas, admin, socio y consultante, y verificá: un usuario sin alta no ve ningún recurso, un usuario vencido o dado de baja no ve ninguno, un consultante pierde el acceso cuando vence su socio, un socio ve solo los recursos de su pack, las reglas de seguridad niegan la lectura sin sesión activa, un socio o consultante no ve el panel de administración ni por enlace directo, las páginas legales se abren sin sesión, el botón de arrepentimiento está en la página de inicio y abre el formulario con los cuatro campos, el formulario de carga de recursos no tiene Categoría y permite elegir Solo recurso individual, la marca de agua muestra el correo del usuario, la impresión muestra solo el mensaje y las herramientas guardan solo en el dispositivo y no escriben en Firestore.
Después de entregarla, escribí las reglas de seguridad en texto simple, la lista de [COMPLETAR] pendientes y los pasos para dar de alta al primer socio.

EMPIEZA
Empezá ahora.

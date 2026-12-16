# Especificación de Seguridad Firestore · Lic. Morena Machado

## 1. Invariantes de Datos y Relaciones (Fuente Única de Verdad)
1. **Denegación por defecto**: Toda ruta no declarada explícitamente queda bloqueada (`allow read, write: if false`).
2. **Identidad de Administradora**: Solo el correo verificado de Google `laramorenamachado@gmail.com` (`request.auth.token.email_verified == true`) posee rol `admin`. Nadie puede autoasignarse permisos administrativos ni modificar roles o vigencias.
3. **Acceso de Socios**: Un socio solo lee recursos de `/recursos` si `estado == 'activo'`, `pagadoHastaTs >= request.time` (sin plazo de gracia), `aceptoAvisoLegal == true`, y únicamente los documentos cuyo `pack` corresponde a su nivel (o que figuren en su lista `recursosIndividuales`).
4. **Acceso de Consultantes**: Un consultante depende sincrónicamente del documento de su socio (`socioDocId`). Si el socio pasa a `baja` o vence `socio.pagadoHastaTs < request.time`, el consultante pierde acceso inmediato a `/recursos` en el mismo instante, incluso en consultas directas.
5. **Elección Mensual Única por Período**: Un socio con Pack Educativo (30) o Pack Integral (34) solo puede actualizar `infografiasElegidas` cuando `periodoSeleccion != pagadoHasta`. Una vez guardada la selección para ese período, las reglas bloquean nuevos cambios hasta que la administradora renueve `pagadoHasta`.
6. **Aislamiento de PII**: Ningún usuario autenticado puede listar la colección `/usuarios` completa ni leer documentos de otros socios o consultantes ajenos. Un socio solo puede leer y listar consultantes donde `socioEmail == su propio correo verificado`.
7. **Límite de Peso y Sin Datos de Salud**: Los recursos en `/recursos` exigen formato WebP base64 con tamaño `<= 716800` bytes (< 700 KB) y solo pueden ser creados, editados o eliminados por `admin`. No existe ninguna colección ni campo para datos clínicos de salud o herramientas interactivas (lista de compras / síntomas permanecen exclusivamente en `localStorage`).

## 2. Los 12 Payloads Maliciosos ("Dirty Dozen")
1. **Lectura anónima de recursos**: `getDocs(collection(db, 'recursos'))` sin `request.auth` -> `PERMISSION_DENIED`.
2. **Email sin verificar (Spoof Attack)**: Token con `email: 'laramorenamachado@gmail.com'` y `email_verified: false` intentando leer `/usuarios` o escribir `/recursos` -> `PERMISSION_DENIED`.
3. **Auto-alta como socio**: Usuario sin alta ejecutando `setDoc(doc(db, 'usuarios', miId), { rol: 'socio', estado: 'activo', ... })` -> `PERMISSION_DENIED`.
4. **Escalamiento de privilegios (Shadow Update)**: Socio activo enviando `updateDoc` con `{ aceptoAvisoLegal: true, pack: 'integral' }` o `{ pagadoHasta: '2099-12-31' }` -> `PERMISSION_DENIED`.
5. **Acceso sin aceptar Aviso Legal**: Socio activo con `aceptoAvisoLegal: false` intentando leer `/recursos` -> `PERMISSION_DENIED`.
6. **Acceso vencido (sin plazo de gracia)**: Socio con `estado: 'activo'` pero `pagadoHastaTs < request.time` intentando leer `/recursos` -> `PERMISSION_DENIED`.
7. **Consultante con socio vencido o de baja**: Consultante `activo` cuyo `socio` tiene `estado: 'baja'` o `pagadoHastaTs < request.time` intentando leer `/recursos` -> `PERMISSION_DENIED`.
8. **Lectura de pack superior**: Socio de `Pack Básico` consultando `where('pack', '==', 'integral')` en `/recursos` -> `PERMISSION_DENIED`.
9. **Cambio repetido de infografías en el mismo período**: Socio de `Pack Educativo` intentando actualizar `infografiasElegidas` cuando `periodoSeleccion == pagadoHasta` -> `PERMISSION_DENIED`.
10. **PII Blanket List**: Socio o consultante intentando `getDocs(collection(db, 'usuarios'))` sin filtro estricto a sus propios consultantes -> `PERMISSION_DENIED`.
11. **Inyección de campo fantasma en `/recursos`**: Admin o usuario enviando un campo no declarado (`ghostField: true`) o payload > 700 KB (`imagenBase64.size() > 716800`) -> `PERMISSION_DENIED`.
12. **Modificación de campos inmutables / timestamps falsos**: Actualización que altera `creadoEn` o envía una fecha cliente distinta de `request.time` en `actualizadoEn` -> `PERMISSION_DENIED`.

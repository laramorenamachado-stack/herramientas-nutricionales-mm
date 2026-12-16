# Lista de compras digital V7 dentro de la plataforma

Origen: repositorio `licmoremachado`, rama `integracion-v7-definitiva`, commit aprobado `6c1da6d` (599 pruebas, Lint y Build en verde).

## Dónde se usa
`src/components/PreviewToolsSection.tsx`, sección pública «Probá dos herramientas antes de sumarte». Reemplaza solo la lista de compras anterior. El registro de síntomas, el recorrido guiado y el resto de la página no cambian. La misma sección se usa en `SocioPanel` y `ConsultantePanel` con `embeddedMode`.

## Cómo se integra
- `ListaComprasV7.tsx` es el componente del módulo. `modo="integrado"` lo adapta a la página: sin encabezado propio, navegación en línea (Inicio, Mi lista, Volver a las herramientas) y modales en un portal a `body`.
- `App.tsx` de esta carpeta es la aplicación independiente original (`modo="autonomo"`). La plataforma no la usa. Existe para que las 599 pruebas de V7 sigan corriendo sin cambios.
- Se carga con `React.lazy` desde la sección, para no sumar el catálogo al paquete principal.

## Aislamiento
- Estilos: `estilos.css` solo define reglas bajo `.mm-v7-raiz` y animaciones con prefijo `mm-v7-`. No toca `html`, `body` ni etiquetas globales. Las utilidades de Tailwind son las mismas que usa la plataforma.
- Modales: la sección de la plataforma se anima con `transform`, que ancla los elementos `fixed` a la sección y no a la pantalla (el problema de UX-09). Por eso `CapaModal` los monta en `body`.
- Desplazamiento: dentro del módulo, «subir al inicio» lleva al inicio del módulo y no al inicio de la página.

## Datos en el dispositivo
- Todo queda en `localStorage`. Nada se envía a Firebase ni a servicios externos (lo verifica una prueba que recorre el código del módulo).
- Claves: `mm-v7-<uid o anon>-<nombre>`. Cada persona tiene su espacio. Restablecer borra solo los respaldos de ese espacio.
- La lista anterior (`mm-<uid>-lista-compras`) no se migra ni se borra.

## Pruebas
- `src/features/lista-compras-v7/test`: las pruebas de V7. Solo cambiaron rutas de archivos por la nueva ubicación (`datos_v6`, `public`) y el conteo de `public` (ahora cuenta solo las carpetas de fotos).
- `src/test/integracionListaComprasV7.test.tsx`: integración con la plataforma.

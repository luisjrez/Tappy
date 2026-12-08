# Corrección visual — 2026-12-07

Base: 1a3bf57 (main). El usuario solicita corregir logos y pantallas antes de continuar con accesibilidad, rendimiento y regresión visual; Cloudflare al final.

## Causa y cambios

En Astro dev, las importaciones desde landing/screens fuera de apps/landing respondían403. Se copiaron los assets utilizados a src/assets, sin ampliar permisos del servidor. Header, footer y CTA final ahora responden200 image/png. Las capturas de build anteriores no detectaban este fallo exclusivo del servidor dev.

Se sustituyeron doce recreaciones HTML simplificadas por los PNG originales existentes: hero, pasos, cinco beneficios y dos pantallas del pagador. Se usa Astro Image con tamaños responsive. Se conserva copy exterior aprobado y etiquetas de experiencia ilustrativa/no disponibilidad; el contenido interno del diseño original no acredita funciones reales ni operación bancaria. No se modificó el Pen.

## Evidencia

Antes: ../L14/initial, fijado al commit base. Después: after/ en360,768,1440. Referencias Pen exportadas: ../../design/landing/2026-11-25/. Aplicación Pencil accesible de nuevo; archivo activo tappy-design.pen confirmado por MCP.

Formato, lint, Astro check y42 pruebas landing pasan. Comprobación HTTP local de los tres logos:403 antes,200 después. Pendiente revisión visual humana de proporciones/encuadres; no declarar pixel perfect ni cerrar tickets por esta corrección. Antes de integrar, revisar especialmente la altura de las tarjetas de beneficios, ahora determinada por las pantallas originales completas.

Storybook:22 pruebas aprobadas tras el cambio (catálogo, navegación, FAQ y capturas responsive).

# L13 — Storybook (en curso)

Ticket #96, base e6fdcbe, rama t3/landing-l13 apilada sobre #116 sin autorización de merge.

Adaptador comunitario @storybook-astro/framework 1.18.0, Storybook 10.6.9; Astro nativo para compartir el mismo componente sin duplicar HTML ni añadir React a la landing. Configuración según documentación oficial del adaptador: https://storybook-astro.org/getting-started/configuration/.

27 de noviembre de 2026, macOS arm64, Node22.23.4/npm10.9.2, agente Codex.

Red: CTA original sin superficie mínima de 48px falla en test components.spec.ts. Green: ActionLink.astro real utilizado en página y stories; tipos, lint, formato y nueve tests aprobados. Build Storybook en ejecución. La prueba actual solo demuestra el CTA en la página; paridad del catálogo, teclado en stories, fuentes, contenedor, CI y evidencia visual siguen pendientes. Ningún AC se declara completo todavía.

Pencil MCP no disponible por límite de plan comunicado por la herramienta. Se utilizarán las referencias ya exportadas en docs/design/landing/2026-11-25 y el índice documentado, sin leer ni modificar el archivo .pen por otra vía.

## Verificación del 30 de noviembre

Sobre árbol local de L13: formato, lint y tipos pasan; 9 tests de landing/base y 7 de Storybook pasan (salida0). Build de ambos ejecutado por Playwright. Paridad de etiqueta/CSS y fuente local comprobada entre página y story; variantes normal/secundaria/texto largo operables por teclado a320/360/768/1440. Contenedor sin assets fallidos. Evidencia inicial en initial/. El log previo /tmp/l13-mutation.log registra1 prueba aprobada tras mutar fuente compartida y confirmar cambio en ambas superficies; fuente restaurada. Repetición actual: /tmp/l13-final-check.log.

CI incorpora catálogo estático y reportes; falta ejecución remota del candidato. Reviews independientes pendientes: agentes interrumpidos por límite de uso. No se declara L13 completo ni revisión humana lista. Se conserva el alcance íntegro.

## Corrección de navegación y estados — 2026-12-03

El CTA de ejemplo ahora tiene destino local dentro del iframe, con foco al activar Enter. Capturas de normal/hover/foco en 360×800, 768×1024 y 1440×900, además de320. La prueba de paridad selecciona el CTA de main en esta base. Ampliación CSS200 explícita, sin presentarla como zoom nativo. Verificación completa local: formato/lint/tipado, nueve tests landing y ocho Storybook aprobados. Zoom nativo y revisión visual final siguen como trabajo pendiente, no se declaran acreditados por estas pruebas. La integración a main está autorizada por el usuario condicionada a CI verde; no implica cierre de todos los tickets de la landing.

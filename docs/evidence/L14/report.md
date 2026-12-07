# L14 — catálogo y verificación integrada, en curso

Base: 9a398da. Fecha 2026-12-01. Node22.23.4/npm10.9.2, macOS arm64, Chromium Playwright. Capturas iniciales en initial/, no baseline aprobado.

Catálogo de nueve secciones reales con referencias visibles, ticket y estado; FAQ abierta/cerrada. Enlaces de ejemplo conservan iframe y tienen destino local. 22 pruebas Storybook pasan, incluidas variantes, foco, hover, navegación por teclado y reduced-motion.

Correcciones integradas: esperar montaje del iframe antes de contar enlaces; seleccionar CTA del hero en pruebas de base ahora que hay varios CTA; usar app-icon en CTA final para corresponder a Fo93N.

Reflow a 320 CSS px se comprueba separado de ampliación CSS200% en escritorio. CSS zoom no cambia breakpoints como zoom nativo: no sustituye verificación manual de zoom del navegador. El escenario combinado anterior de 320px con CSS zoom forzaba un ancho efectivo de160px, fuera del contrato de reflow; se preserva el contrato320 y se identifica la ampliación como CSS. Zoom nativo sigue pendiente.

No declarar L14 completo: faltan detector visual con antes/después/diff, aprobación humana de baseline, revisión manual, reviews Standards/Spec y CI. Capturas de página integrada corresponden al árbol local de esta rama; serán propuestas para revisión, no aprobadas automáticamente.

## Detector de regresión — 2026-12-07

El usuario aprobó la corrección visual8c2726f. Se copian sin regenerar sus capturas360/768/1440 a tests/visual-baselines. La comparación inicial pasa en los tres tamaños. Una inyección temporal recorta el CTA del hero a12×12: el test1440 falla por diferencias de imagen y produce expected/actual/diff en regression-proof. La inyección se elimina siempre mediante finally; no se conserva en producción ni se cambia baseline para esconder el fallo. Primera tentativa addStyleTag terminó por timeout y NO cuenta como prueba; segunda inyección DOM síncrona sí produjo diff. Comparación usa fuentes cargadas, imágenes decodificadas, scroll inicial y animaciones desactivadas. CI Linux aún debe confirmar compatibilidad de renderizado; cualquier diferencia requiere inspección, no actualización automática.

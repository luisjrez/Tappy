# L14 — catálogo y verificación integrada, en curso

Base: 9a398da. Fecha 2026-12-01. Node22.23.4/npm10.9.2, macOS arm64, Chromium Playwright. Capturas iniciales en initial/, no baseline aprobado.

Catálogo de nueve secciones reales con referencias visibles, ticket y estado; FAQ abierta/cerrada. Enlaces de ejemplo conservan iframe y tienen destino local. 22 pruebas Storybook pasan, incluidas variantes, foco, hover, navegación por teclado y reduced-motion.

Correcciones integradas: esperar montaje del iframe antes de contar enlaces; seleccionar CTA del hero en pruebas de base ahora que hay varios CTA; usar app-icon en CTA final para corresponder a Fo93N.

Reflow a 320 CSS px se comprueba separado de ampliación CSS200% en escritorio. CSS zoom no cambia breakpoints como zoom nativo: no sustituye verificación manual de zoom del navegador. El escenario combinado anterior de 320px con CSS zoom forzaba un ancho efectivo de160px, fuera del contrato de reflow; se preserva el contrato320 y se identifica la ampliación como CSS. Zoom nativo sigue pendiente.

No declarar L14 completo: faltan detector visual con antes/después/diff, aprobación humana de baseline, revisión manual, reviews Standards/Spec y CI. Capturas de página integrada corresponden al árbol local de esta rama; serán propuestas para revisión, no aprobadas automáticamente.

## Detector de regresión — 2026-12-07

El usuario aprobó la corrección visual8c2726f. Se copian sin regenerar sus capturas360/768/1440 a tests/visual-baselines. La comparación inicial pasa en los tres tamaños. Una inyección temporal recorta el CTA del hero a12×12: el test1440 falla por diferencias de imagen y produce expected/actual/diff en regression-proof. La inyección se elimina siempre mediante finally; no se conserva en producción ni se cambia baseline para esconder el fallo. Primera tentativa addStyleTag terminó por timeout y NO cuenta como prueba; segunda inyección DOM síncrona sí produjo diff. Comparación usa fuentes cargadas, imágenes decodificadas, scroll inicial y animaciones desactivadas. CI Linux aún debe confirmar compatibilidad de renderizado; cualquier diferencia requiere inspección, no actualización automática.

## Corrección del entorno CI — 2026-12-07

Red: [run 47934299059](https://github.com/luisjrez/Tappy/actions/runs/47934299059), revisión 0ac12ef. Los 47 tests no visuales pasan; fallan las tres comparaciones contra capturas macOS ejecutadas en Ubuntu24.04. A360 el documento pasa de12539 a12565px; a1440 de7197 a7225px. El trace confirma respuesta200 de Inter. La inspección de expected/actual/diff muestra diferencias de texto entre plataformas; las imágenes de teléfonos y logos se conservan. Recortes del hero a escala70% en ci-platform permiten revisar el diagnóstico, no sustituyen las referencias completas.

Corrección: conservar las referencias aprobadas sin modificar y ejecutar L14 en un job macos-15. Ubuntu conserva formato, lint, Astro, los47 tests funcionales/accesibilidad/SEO y22 de Storybook. Ambos jobs son necesarios para considerar el workflow aprobado. No se aumentan tolerancias, no se ignoran snapshots ni se regeneran baselines. Los dos jobs publican artefactos incluso al fallar.

Green local: `npm test -- tests/l14.visual.spec.ts`, Node22.23.4/npm10.9.2, macOS26.6.2 arm64: 3/3 PASS en6.4s. Confirmación del runner macos-15 pendiente de la próxima ejecución; no se presenta este resultado local como prueba remota. Este cambio solo afecta CI; no modifica UI ni activos de producción. Review Standards/Spec de la corrección: cobertura47+3 conservada, artefactos diferenciados, mismos comandos/versiones, baseline inalterado; cierre condicionado al resultado remoto.

![Referencia macOS del hero](ci-platform/macos-hero.png)
![Captura Linux del mismo hero](ci-platform/linux-hero.png)
![Diferencias entre plataformas](ci-platform/platform-diff.png)

### Ajuste del selector de pruebas en CI

[Run47967081124](https://github.com/luisjrez/Tappy/actions/runs/47967081124), commit18f6418: el job `visual` macos-15 pasó los tres snapshots originales. El job Ubuntu aún ejecutó50 tests: `--grep-invert "^L14:"` no coincidía porque Playwright aplica el patrón al título completo, incluido el archivo. Reproducción local con `--list`:50 tests. Se elimina el anclaje inicial; `--grep-invert "L14:" --list` selecciona47 tests en10 archivos. El job visual sigue seleccionando explícitamente l14.visual.spec.ts. No se omite ningún test del workflow ni se modifican screenshots/tolerancias.

Green local del selector corregido:47/47 PASS en9.3s con Node22.23.4/npm10.9.2. Review Standards/Spec: cambio de un patrón, cobertura total47+3 conservada y evidencia remota del job visual en18f6418; nueva confirmación CI pendiente. Sin cambios de producto.

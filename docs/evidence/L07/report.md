# L07 — pagador y preguntas frecuentes (en curso)

Base: 9eea45a. Resultado inicial, macOS arm64, Node 22.23.4/npm 10.9.2, Playwright Chromium. Fecha: 2026-12-01. Ejecutor: Codex.

Referencia: [w2ypd](../../design/landing/2026-11-25/w2ypd.png), [copy aprobado](../../landing/IMPLEMENTATION_REFERENCE.md). FAQ es ampliación sin diseño Pen previo. Ilustraciones sintéticas HTML, sin operación bancaria.

| Criterio | Evidencia | Estado |
| --- | --- | --- |
| AC01/TC01 | Lectura de FAQ: cuenta receptora del comercio, ausencia de custodia y banco compatible explícitos | PASS local |
| AC02/TC02 | Enter abre, Space cierra y conserva foco; detalles nativos con nombre | Parcial: falta lector de pantalla manual |
| AC03/TC03 | Playwright con JavaScript desactivado, sin formulario ni inputs | PASS local |

Red: pagador ausente; FAQ ausente. Green: ambos casos pasan. Reflow detectó desborde por rotación de teléfonos en 320/360; se ajustó ancho y ángulo. Seis pruebas pasan luego del cambio. Astro check: 0 errores, 0 warnings.

Comando desde apps/landing: `npx --yes --package=node@22.23.4 --package=npm@10.9.2 -c 'playwright test tests/l07.spec.ts'`.

Capturas en initial/: 320×800, 360×800, 768×1024, 1440×900; FAQ abierta/cerrada y pagador. Se verificó ausencia de desborde horizontal. No son baseline aprobado ni acreditan fidelidad pixel perfect.

Pendientes obligatorios: lector de pantalla, zoom nativo 200%, Storybook integrado, regresión completa, reviews Standards/Spec y CI. Completitud local 2/3; no cerrar ticket ni presentar como PR listo.

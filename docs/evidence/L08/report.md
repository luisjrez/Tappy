# L08 — CTA disponible (en curso)

Base 74bd234. Resultado inicial, 2026-12-01, macOS arm64, Node22.23.4/npm10.9.2, Chromium Playwright. Referencia [Fo93N](../../design/landing/2026-11-25/Fo93N.png).

La entrega usa exclusivamente la alternativa aprobada Cómo funciona; no hay demo externa ni alta disponible. TC01 (demo confirmada) no aplica a esta configuración; no se afirma probar una demo. TC02 pasa: CTA inicial/final navegan a sección existente y todos los fragmentos tienen destino único. TC03: la entrega no incorpora destino externo; antes de habilitarlo requiere validar disponibilidad y repetir el gate. No existe URL externa retirada que simular.

Red: CTA final ausente. Green: 5 tests pasan, activación por click y Enter, sin JavaScript, sin desborde en 320×800/360×800/768×1024/1440×900. Capturas de foco en initial/. Comando desde apps/landing: `npx --yes --package=node@22.23.4 --package=npm@10.9.2 -c 'playwright test tests/l08.spec.ts'`.

Diferencias esperadas de Pen: copy sin alta ni plazo, CTA Cómo funciona; se omite contacto por decisión del usuario del 2026-12-01. Logo reutilizado. Decoración CSS estática sin movimiento.

Pendientes: revisar clasificación TC01/03 en review Spec, Storybook integrado, zoom nativo, checks completos, review Standards/Spec y CI. No cerrar ni presentar como PR listo.

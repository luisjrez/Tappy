# L09 — Footer

Ticket: [#102](https://github.com/luisjrez/Tappy/issues/102). Modalidad VC01: resultado inicial. Implementación pendiente de montaje, verificación Green y revisión Standards/Spec.

## Alcance actualizado

El usuario autorizó omitir contacto porque aún no hay información, además de privacidad y términos. Esta entrega no muestra esos enlaces, páginas provisionales ni direcciones inventadas. La actualización del contrato en el issue queda a cargo del agente principal.

Footer semántico con navegación al inicio, logo existente y aviso: «Tappy no es un banco. Tappy no custodia fondos. El pago se autoriza desde una institución bancaria compatible.»

## Referencia y diferencias

[Pen ezjQ3](../../design/landing/2026-11-25/ezjQ3.png), conservado con su manifest. Comparación inicial; no existe baseline de código aprobado para este footer.

| Diferencia                                         | Motivo                                            | Estado                       |
| -------------------------------------------------- | ------------------------------------------------- | ---------------------------- |
| Logo existente completo, blanco sobre banda oscura | Reutilizar activo de marca sin inventar variante  | Pendiente de revisión visual |
| Aviso explícito de no custodia y compatibilidad    | Copy aprobado en IMPLEMENTATION_REFERENCE.md      | Pendiente de captura inicial |
| Una columna a 768 px o menos                       | Reflow aprobado en L01; Pen solo tiene escritorio | Pendiente de verificación    |
| Contacto y enlaces legales ausentes                | Omisión autorizada por usuario                    | Pendiente de verificación    |

## Trazabilidad y TDD

| UC → AC → TC           | Frontera observable                                                    | Estado                                       |
| ---------------------- | ---------------------------------------------------------------------- | -------------------------------------------- |
| L09-UC01 → AC01 → TC01 | Footer explica límites y logo permite volver al inicio por teclado     | RED observado: footer ausente; Green NOT_RUN |
| L09-UC02 → AC02 → TC02 | Omisión autorizada de contacto/legales, sin enlaces vacíos o ficticios | NOT_RUN                                      |
| L09-UC03 → AC03 → TC03 | Navegación, solicitudes de red, almacenamiento y formularios           | NOT_RUN                                      |
| L09-VC01               | Captura normal/foco a 320×800, 360×800, 768×1024 y 1440×900            | NOT_RUN                                      |

Red ejecutado antes de crear Footer.astro: `npx --yes --package=node@22.23.4 --package=npm@10.9.2 -c 'playwright test tests/l09.spec.ts --timeout=10000'`, desde `apps/landing`. Resultado: exit 1, un fallo esperado en `getByRole("contentinfo")`, porque no existía el footer. Log de trabajo: `/tmp/l09-red.log`; integrar evidencia permanente con revisión y SHA antes del PR.

Comando Green preparado: `playwright test tests/l09.spec.ts`. Las capturas se escriben en `testInfo.outputPath` y no sobrescriben baselines. Requiere montar Footer fuera de `main` en la página. Zoom 200%, lector de pantalla, revisión del contraste, página integrada y build/checks siguen pendientes.

No se declara completitud: 0/3 AC verificados, VC01 NOT_RUN. Registrar SHA final, entorno, resultados, capturas y ambas revisiones antes de avanzar a PR. Backend y base de datos: No aplica, cambio exclusivamente web estático.

## Verificación local 2026-12-01

Montado fuera de main. Siete pruebas GREEN (exit 0); capturas conservadas en initial/. TC01 navegación por Enter y aviso, TC02 omisiones autorizadas, TC03 sin solicitudes externas ni almacenamiento/formularios pasan. Node22.23.4/npm10.9.2, macOS arm64, Chromium Playwright. Base 7395142. Esto sustituye los NOT_RUN automatizados del reporte inicial; revisión manual/zoom/checks completos y reviews siguen pendientes. No cerrar ticket.

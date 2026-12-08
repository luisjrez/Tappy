# Evidencia — M08 Capturar y crear un cobro con revisión previa

Ticket: [#154](https://github.com/luisjrez/Tappy/issues/154) · Historia: [MW3 #142](https://github.com/luisjrez/Tappy/issues/142) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** (no existía captura de cobros). En Inicio se agregan el botón «Nuevo cobro» y el aviso de cobro sin confirmar.
- Base: rama M07 (PR #181). Fecha: 2026-12-08.
- Backend aislado de M05–M07 (Postgres desechable, API en 8010, proveedor **simulado**). Comercio sintético «Panadería Aurora Demo» con receptor habilitado.
- Dispositivos: iPhone 16 Pro (iOS 26.5) y Pixel 9 Pro XL (API 36).
- Esta entrega crea la venta; todavía no crea un intento bancario ni muestra el QR (M09).

## Diseño

- El monto se captura con el teclado decimal del sistema y se convierte a **centavos enteros** con `parseAmountInput` (sin floats, sin redondeo): rango 1..100,000,000 centavos y como máximo dos decimales.
- El concepto se limpia igual que en el servidor (espacios colapsados, máximo 40 caracteres, vacío → sin concepto).
- La revisión muestra el monto, el concepto, el beneficiario y la cuenta `···· 0012` antes de confirmar. «Confirmar» solo se habilita si el receptor puede emitir.
- `confirmCharge` guarda la intención (clave de idempotencia + cuerpo) en AsyncStorage, por entorno e identidad, **antes** de pedir el token y de hacer el POST. Resultados:

| Respuesta | Resultado | Intención guardada |
| --- | --- | --- |
| 201/200 | Detalle del cobro | se borra |
| Sin red, 5xx, 429 o respuesta malformada | «No sabemos si el cobro se creó» + Reintentar con la **misma** clave y cuerpo | se conserva |
| 409 (clave usada con otros datos **o** cobros bloqueados: el backend usa el mismo código) | «No se creó el cobro», sin reintento ni clave nueva automáticos | se borra |
| 422 | Vuelve a la captura sin perder lo escrito | se borra |
| 403/404 | Sin acceso al comercio | se borra |
| 401 | Termina la sesión | se conserva, para retomarla |

- Inicio muestra «Tienes un cobro sin confirmar de $X» y permite retomarlo tras reiniciar la app. El doble toque se bloquea con el estado `submitting` y una guarda de vuelo.
- Detalle del cobro: estado, monto, concepto, receptor y referencia (deletreada al lector de pantalla).

## Red / Green

- Red por aserción: concepto 2/2, intención guardada 2/3 (la tercera pasaba con el stub), API 3/3, `submitSale` 6/6 (+1 sesión terminada), `confirmCharge` 3/3, flujo de UI 10/11. El caso de «sin capacidad no muestra el botón» pasaba trivialmente y quedó significativo al existir el botón.
- Green: **161/161** en Node 22.18 (más las pruebas de `confirmCharge` agregadas tras el hallazgo), con tsc, lint y Prettier limpios.

## Trazabilidad

| UC → AC → TC | Automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M08-UC01 → AC01 → TC01 | `new-charge.test.tsx` «sends exact centavos…» (cuerpo `30010`, concepto limpio, cabecera `Idempotency-Key`); `sales.test.ts` con el ejemplo publicado | iOS: $300.10 con «  Pedido   de pan » → revisión con beneficiario y `···· 0012` → `POST /sales 201` → detalle «Pendiente» con referencia `V02DP4Y0TQ`. En la base aislada: `amount_cents = 30010`, `concept = 'Pedido de pan'` ([ios-review.png](M08/ios-review.png), [ios-created.png](M08/ios-created.png)) | **PASS** |
| M08-UC02 → AC02 → TC02 | Cuatro casos inválidos conservan la captura y no hacen POST; concepto de 41 caracteres; 422 del servidor vuelve a la captura | iOS: `0`, `1.234` y `1000000.01` muestran su mensaje ([ios-invalid-zero.png](M08/ios-invalid-zero.png), [ios-invalid-three-decimals.png](M08/ios-invalid-three-decimals.png), [ios-invalid-over-max.png](M08/ios-invalid-over-max.png)). API con monto manipulado `1.5` → `422` | **PASS** |
| M08-UC03 → AC03 → TC03 | Respuesta perdida → reintento con el mismo cuerpo y la misma clave; intención previa retomada con su clave; 409 sin reintento; doble toque → 1 POST; `confirmCharge` conserva la intención aunque falle la renovación del token | Android: confirmar sin red → «No sabemos si el cobro se creó»; reiniciar con red → «Tienes un cobro sin confirmar de $45.50» → Revisar → Reintentar → `POST /sales 201`, **una sola** venta de 4550 centavos, y el aviso desaparece ([android-uncertain.png](M08/android-uncertain.png), [android-pending-banner.png](M08/android-pending-banner.png), [android-resumed-created.png](M08/android-resumed-created.png)). API: misma clave y cuerpo → `201` y luego `200` con el **mismo** ID; misma clave con otro monto → `409` | **PASS** |

## Hallazgo corregido durante la verificación

Sin red y con el token de acceso vencido, la renovación fallaba **antes** de guardar la intención. La pantalla decía «No sabemos si se creó», pero tras reiniciar no había nada que retomar. Ahora `confirmCharge` guarda la intención primero, y hay una prueba que lo cubre.

## Notas

- No se puede provocar en el emulador una pérdida de respuesta *después* de que el servidor creó la venta. El caso se cubre con la prueba automatizada (`'POST /sales': ['offline', 200]`) y con la verificación de idempotencia por API.
- Completitud: 3/3 AC en PASS (100 %).

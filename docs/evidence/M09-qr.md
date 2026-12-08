# Evidencia — M09 Presentar un intento QR y seguir su estado

Ticket: [#155](https://github.com/luisjrez/Tappy/issues/155) · Historia: [MW3 #142](https://github.com/luisjrez/Tappy/issues/142) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** (el detalle del cobro de M08 suma el QR y el seguimiento).
- Base: rama M08 (PR #182). Fecha: 2026-12-08.
- Backend aislado (Postgres desechable, API en 8010), con dos configuraciones:
  1. Proveedor **simulado** (iOS): QR `SIMULATED-CODI-QR…`, que no se puede pagar.
  2. **Servidor pey falso local** en `127.0.0.1:8099` (`TAPPY_PAYMENT_PROVIDER=pey`, clave sintética). Solo responde `POST /codi/qr`; se usó en Android para provocar las transiciones. El pago se simuló con un evento `codi.qr.payment_received` **firmado** (Standard Webhooks, secreto `whsec_` sintético) enviado a `/webhooks/pey`.
- **Nada de esto es integración bancaria real** (ver M21).
- Dependencias nuevas: `react-native-svg` 15.16.0 (versión del SDK) y `react-native-qrcode-svg` 6.3.57. La 6.3.58 se descartó porque se publicó el mismo día. Ambas apps se recompilaron.

## Diseño

- `api/attempts.ts`: `POST /sales/{id}/attempts {"method":"qr"}` con `Idempotency-Key`. El payload del QR se conserva sin tocar. La venta se lee con su último intento (`latestAttempt`) y `covered`.
- `charge/charge-state.ts`: el estado sale de `status` + `next_action` (`toChargeView`, M02). Una venta abierta sin intento ofrece «Mostrar QR».
- `domain/follow-up.ts`: se consulta cada 3 s mientras el cobro se prepara, espera o se verifica; se detiene en recibido, revisión, desconocido o vencido; ante un 429 se espera lo que indique el servidor.
- TanStack Query se conecta a `AppState`: en segundo plano no consulta y al volver revalida.
- El QR se dibuja negro sobre blanco en ambos temas (`qrColors`). Lo acompañan el monto, el beneficiario, la cuenta, la referencia y la hora de vencimiento. El lector lo anuncia como «Código QR para pagar 150 pesos».
- «Pago recibido» solo aparece con la venta `paid`. «Comprobando con el banco» y «En revisión» nunca muestran éxito, y un estado desconocido nunca ofrece repetir el cobro.
- Si la respuesta al pedir el QR se pierde, el reintento usa la misma clave.

## Red / Green

- Red por aserción: API de intentos 4/4, seguimiento 10/10, flujo de UI 5/5.
- `chargeStateOf` se probó después de escribirse; cuenta como caracterización.
- La prueba de 429 se simplificó: se quitó una espera fija de 4 s, porque el intervalo de 30 s ya está cubierto por la prueba unitaria.
- Green: **186/186** en Node 22.18; tsc, lint y Prettier limpios.

## Trazabilidad

| UC → AC → TC | Automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M09-UC01 → AC01 → TC01 | `attempts.test.ts` (clave, payload exacto); UI «requests one QR attempt…» (1 POST, payload exacto en el QR, monto, receptor, referencia, aviso de simulación) | iOS con proveedor simulado: cobro de $150 → «Mostrar QR» → **1** `POST /attempts 201`. El QR de la captura se decodificó con `zbarimg` y coincide **byte a byte** con `payment_attempts.qr_payload` (`SIMULATED-CODI-QR|ref=HD9N70C5AB|…`). Se ve «QR de prueba» ([ios-qr.png](M09/ios-qr.png)) | **PASS** |
| M09-UC02 → AC02 → TC02 | UI: creating → pending → reconciling → paid (no muestra «Pago recibido» antes de `paid`); revisión aparte; `chargeStateOf` | Android con el pey falso: QR → evento firmado con el monto exacto → la pantalla cambia sola a **«Pago recibido»** ([android-qr.png](M09/android-qr.png), [android-received.png](M09/android-received.png)). Evento con otro monto (98.00 sobre 99.00) → venta `review` → «En revisión» ([android-review.png](M09/android-review.png)). iOS con proveedor simulado: el evento pey queda `unassociated` y la app sigue esperando, sin confirmar nada ([ios-simulated-event-unassociated.png](M09/ios-simulated-event-unassociated.png)) | **PASS** |
| M09-UC03 → AC03 → TC03 | `follow-up.test.ts` (estados que siguen o se detienen; espera del 429); UI «fails safe with an unknown next action», «tells the operator how long it will wait after a quota answer» | Android en la pantalla del QR: 3 lecturas en 9 s en primer plano, **0** en 12 s en segundo plano, y una relectura inmediata al volver | **PASS** |

## Hallazgos durante la verificación

1. «Vence a las 12:01 p.m..» tenía un punto de más. Corregido.
2. La referencia se repetía bajo el QR. Ahora aparece una sola vez.
3. Una primera medición pareció mostrar consultas en segundo plano. Se debía a que la app de iOS seguía consultando otra venta; medida solo sobre la venta de Android, son 0.

## Notas

- El pey falso y el evento firmado se escribieron solo para esta verificación y viven en el scratchpad de la sesión, no en el repositorio.
- Completitud: 3/3 AC en PASS (100 %).

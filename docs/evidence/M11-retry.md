# Evidencia — M11 Vencer y reintentar sin duplicar la venta

Ticket: [#157](https://github.com/luisjrez/Tappy/issues/157) · Historia: [MW3 #142](https://github.com/luisjrez/Tappy/issues/142) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** (vencimiento, reintento y revisión con dinero recibido en el cobro de M09/M10).
- Base: rama M10 (PR #184). Fecha: 2026-12-08.
- Backend aislado con el **pey falso local** y `TAPPY_QR_EXPIRATION_SECONDS=360` (el mínimo permitido). La verificación del QR vencido se hizo con `uv run python -m tappy.sales run-jobs` contra el pey falso, que no reporta pagos. Los pagos se simularon con eventos firmados sintéticos.
- Dispositivo: iPhone 16 Pro (iOS 26.5).

## Diseño

- El estado sale siempre del servidor: el reloj local no da por vencido ni cancelado nada. La hora de vencimiento solo informa.
- `verify_before_retry` en un intento `expired` → «El QR venció. Estamos comprobando si alguien alcanzó a pagarlo antes de permitir otro», sin botón de reintento.
- `new_attempt` → «Nadie lo pagó» + «Generar QR nuevo». Crea **un** intento nuevo en la **misma** venta: mismo monto y misma referencia, con una guarda de doble toque. Un 409 (ya hay un intento activo) conserva la venta y relee su estado.
- `late_payment_possible` → aviso de que el QR anterior aún puede recibir un pago tardío, que se verá en revisión.
- «Salir de esta pantalla no cancela el cobro: el QR sigue vigente hasta las HH:MM».
- En revisión se muestra lo recibido hasta el momento (`confirmed_amount_cents`). No hay acciones para devolver dinero ni para marcar un cobro como recibido.
- La pantalla del cobro permite **jalar para actualizar**. Al llegar a «Pago recibido» el seguimiento se detiene, así que una revisión posterior (segunda transferencia) se ve al actualizar.

## Red / Green

- Red por aserción: 5/6 en la primera tanda (el caso del reloj local ya pasaba porque el estado sale del servidor) y 1/1 en «actualizar muestra la revisión».
- Green: flujo 28/28 en Node 22.18; tsc, lint y Prettier limpios.

## Trazabilidad

| UC → AC → TC | Automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M11-UC01 → AC01 → TC01 | «keeps following the server when the local clock passes the expiry»; «explains that an expired QR is being verified…» | iOS: QR con «Vence a las 12:16 p.m.» y la nota de que salir no cancela ([ios-qr-with-expiry.png](M11/ios-qr-with-expiry.png)). Pasado el tiempo, el servidor lo marca `expired` y la app muestra «El QR venció… comprobando», sin reintento ([ios-expired-verifying.png](M11/ios-expired-verifying.png)) | **PASS** |
| M11-UC02 → AC02 → TC02 | «creates a single new attempt on the same sale…» (doble toque → 1 POST); «keeps the charge… when another attempt is already active» (409) | `run-jobs` → «verified unpaid». La app, sin recargar, ofrece «Generar QR nuevo» ([ios-retry-available.png](M11/ios-retry-available.png)). Dos toques seguidos → **1** `POST /attempts 201`; en la base hay 2 intentos de **1** venta con la referencia `W7Y1JYAB8J`, y aparece el aviso de pago tardío ([ios-new-qr.png](M11/ios-new-qr.png)) | **PASS** |
| M11-UC03 → AC03 → TC03 | «never hides money received in review…»; «shows a later review when the operator refreshes a received charge» | Pago del QR nuevo → «Pago recibido». Después, pago tardío del QR **anterior** → la venta pasa a `review` con `double_reception`. Al actualizar, la app muestra «En revisión — Recibido en la cuenta hasta ahora: $120.00», sin acciones de devolución ni de marcar recibido ([ios-late-payment-review.png](M11/ios-late-payment-review.png)) | **PASS** |

## Hallazgos durante la verificación

1. Tras «Pago recibido», la pantalla dejaba de consultar y no reflejaba la revisión por una segunda transferencia. Se agregó «jalar para actualizar», con su prueba.
2. La nota de vencimiento tenía un punto de más («p.m..»). Corregido.

## Notas

- Completitud: 3/3 AC en PASS (100 %).

# Evidencia — M23 Compartir comprobante de recepción verificada

Ticket: [#169](https://github.com/luisjrez/Tappy/issues/169) · Historia: [MW7 #146](https://github.com/luisjrez/Tappy/issues/146) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial**. El detalle del cobro (M12) suma «Compartir comprobante». Antes de M23 el detalle no ofrecía nada para compartir.
- Aprobación: el responsable de producto aprobó M23 dentro de MW7 el 2026-12-09.
- Base: `main` en `c94d268`. Fecha: 2026-12-09.
- Datos: backend aislado (`:8010`, Postgres `tappy-mobile-dev-db`) con pey falso y eventos firmados sintéticos. Operadora sintética de «Panadería Aurora Demo». Sin dinero ni datos reales.
- Dispositivos: iPhone 16 Pro (iOS 26.5) y emulador `Tappy_Small_API_24` (Android 7.0, 1080×1920).

## Diseño

- `GET /sales/{id}/receipt` (contrato publicado, `ReceiptResponse`) se lee con guardas. Una moneda distinta de MXN o un campo ausente invalidan la respuesta; un 404 significa que el servidor no tiene una recepción confirmada.
- El texto que se comparte sale solo de esa respuesta:
  - comercio, referencia, monto recibido, concepto;
  - fecha del banco o de recepción, según `dated_by`;
  - beneficiario y los últimos 4 dígitos de la cuenta;
  - el aviso «En revisión» cuando `under_review`, y el aviso «Simulado» cuando `simulated`;
  - la leyenda «No es un comprobante fiscal».
- No incluye la máscara completa de la cuenta, `provider_transaction_id` ni tokens.
- El botón solo aparece en cobros «Pago recibido» o «En revisión». Si el servidor responde 404, se explica la condición y no se fabrica comprobante.
- Compartir usa la hoja del sistema (`Share.share`). Al cerrarla, el detalle no cambia y no se anuncia ninguna entrega. Si la hoja falla o no hay red, se avisa que «El cobro no cambió». La app no hace escrituras al compartir.
- Diseño: no hay un frame propio en el Pen. El botón sigue al secundario «Volver a Inicio» del detalle (Pen F6JGRG · 02·02 Pago confirmado). Las stories `Cobro/Compartir comprobante` cubren cinco estados: disponible, preparando, sin recepción, sin conexión y hoja no disponible.

## Red / Green

- Red: el módulo `./receipt` y `./receipt-message` no existían, y 4 de 5 pruebas de pantalla fallaban sin el botón.
- Green: **319/319** en Node 22.18. `npm run verify` (stories, Prettier, lint, tsc, Jest, herramienta visual) sale limpio.
- La suite de pantalla corrió 3 veces seguidas en verde. La primera versión no esperaba `fireEvent` (RNTL 14 es asíncrono) y contaminaba la prueba siguiente; se corrigió esperándolo, como hace el resto del repo.

## Trazabilidad

| UC → AC → TC | Automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M23-UC01 → AC01 → TC01 | `receipt.test.ts`: lectura del ejemplo publicado `receipt.json` sin `provider_transaction_id`; fecha de recepción; 404; respuesta malformada. `receipt-message.test.ts`: referencia, monto, fecha, `···· 4821`, sin `*`, avisos de revisión y simulación. Pantalla: «shares the server receipt of a received charge with minimal data», «keeps the review warning in a shared receipt of a sale under review» | iOS: cobro de $300.10 pagado → hoja del sistema con «Comprobante de recepción · Panadería…» ([detalle](M23/ios-02-detail.png), [hoja](M23/ios-02-sheet.png)) → «Copy». Segunda transferencia → «En revisión» y se comparte otra vez ([hoja](M23/ios-03-sheet.png)). Android API 24: el mismo recorrido abre Mensajes como destino ([hoja](M23/android-api24-02-sheet.png), [revisión](M23/android-api24-03-sheet.png)) | **PASS** |
| M23-UC02 → AC02 → TC02 | «offers no receipt for a charge still waiting for payment»; «explains the server condition and shares nothing when no reception is confirmed» (404 → «no tiene una recepción confirmada», sin llamar a la hoja) | iOS y Android: un cobro pendiente con QR no muestra `charge-share-receipt` ([iOS](M23/ios-01-pending.png), [Android](M23/android-api24-01-pending.png)). Un cobro en revisión conserva su incidencia visible y la nota «En revisión» en el texto | **PASS** |
| M23-UC03 → AC03 → TC03 | «stays on the same charge without changes or delivery claims when the share sheet is dismissed»; «explains a share sheet failure and keeps the charge unchanged»; «says the receipt could not be read without a connection and shares nothing». Las tres comprueban que no hubo peticiones distintas de GET | iOS (hoja cerrada tocando fuera) y Android (Back desde Mensajes): vuelve al mismo detalle, sin aviso de error ni de entrega ([iOS](M23/ios-03-dismissed.png), [Android](M23/android-api24-03-dismissed.png)). En la base, la venta siguió `paid` y luego `review`, con 1 solo intento ([iOS](M23/receipt-ios.txt), [Android](M23/receipt-android-api24.txt)) | **PASS** |

## Reproducción

`apps/mobile/e2e/receipt.sh <device>` con el mismo entorno que el recorrido M19 (ver `apps/mobile/e2e/README.md`). Cada paso localiza los elementos por `testID`. El script se niega a usar `:8000`.

## Notas

- El texto completo se verifica en las pruebas automatizadas. En el simulador, `simctl pbpaste` no devolvió el contenido copiado desde la hoja, así que en la evidencia manual el texto se ve solo en la vista previa de la hoja.
- El emulador API 24 solo tiene Mensajes como destino. Android abre ese destino directo, sin selector, y `Share.share` resuelve al volver.
- Mientras la hoja está abierta en Android el botón dice «Preparando comprobante…». Al volver regresa a «Compartir comprobante».
- Con la build de prueba de M20 instalada en el mismo emulador, Android pregunta qué app abre `tappy://`. Para este recorrido se desinstaló de ese emulador.
- El comprobante no es fiscal. Compartirlo no acredita entrega al destinatario ni integración bancaria real: los pagos son eventos sintéticos.

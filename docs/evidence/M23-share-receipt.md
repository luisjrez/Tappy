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
  - un encabezado «Comprobante de recepción · comercio»; si la venta está en revisión, el encabezado es «Cobro en revisión · comercio» y lo sigue de inmediato el aviso de revisión;
  - referencia, monto recibido, concepto;
  - fecha del banco o de recepción, según `dated_by`. Si el banco no dio fecha (`paid_at` nulo), se rotula como fecha de recepción;
  - beneficiario y los últimos 4 dígitos de la cuenta;
  - el aviso «Simulado» cuando `simulated`;
  - la leyenda «No es un comprobante fiscal».
- No incluye la máscara completa de la cuenta, `provider_transaction_id` ni tokens.
- El botón solo aparece en cobros «Pago recibido» o «En revisión». Si el servidor responde 404 (por ejemplo, un pago corto que dejó una discrepancia), se explica que no hay recepción confirmada, no se fabrica comprobante y la incidencia sigue visible en el detalle.
- Cada respuesta del servidor tiene su propio aviso, y todos dicen que «El cobro no cambió»:
  - sin red: «Revisa tu internet»;
  - 429: los segundos de `Retry-After`;
  - 5xx: la referencia de la petición;
  - cualquier otra: un aviso genérico.
- Compartir usa la hoja del sistema (`Share.share`). Al cerrarla, el detalle no cambia y no se anuncia ninguna entrega. Si la hoja falla, también se avisa que el cobro no cambió. La app no hace escrituras al compartir.
- Datos mínimos: se comparten el beneficiario y el concepto porque identifican el cobro para quien recibe el comprobante. La cuenta va solo con sus 4 últimos dígitos. No viajan identificadores del proveedor ni tokens.
- Diseño: no hay un frame propio en el Pen. El botón sigue al secundario «Volver a Inicio» del detalle (Pen F6JGRG · 02·02 Pago confirmado). Las stories `Cobro/Compartir comprobante` cubren siete estados: disponible, preparando, sin recepción, sin conexión, espera por cuota, falla del servidor y hoja no disponible.

## Red / Green

- Red: el módulo `./receipt` y `./receipt-message` no existían, y 4 de 5 pruebas de pantalla fallaban sin el botón.
- Green: **325/325** en Node 22.18. `npm run verify` (stories, Prettier, lint, tsc, Jest, herramienta visual) sale limpio.
- Revisión Standards/Spec. Lo que se corrigió:
  - `Receipt` pasó a `domain`;
  - un solo helper de strings anulables;
  - helpers de shell compartidos en `e2e/support/lib.sh`;
  - la discrepancia real se prueba con un pago corto;
  - avisos distintos para cuota y servidor;
  - encabezado propio para una venta en revisión;
  - fecha del banco ausente.
- Esas correcciones se volvieron a ver en rojo antes de implementarlas (4 pruebas).
- La suite de pantalla corrió 3 veces seguidas en verde. La primera versión no esperaba `fireEvent` (RNTL 14 es asíncrono) y contaminaba la prueba siguiente; se corrigió esperándolo, como hace el resto del repo.

## Trazabilidad

| UC → AC → TC | Automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M23-UC01 → AC01 → TC01 | `receipt.test.ts`: lectura del ejemplo publicado `receipt.json` sin `provider_transaction_id`; fecha de recepción, también cuando `dated_by` es `bank` sin `paid_at`; 404; respuesta malformada. `receipt-message.test.ts`: referencia, monto, fecha, `···· 4821`, sin `*`, encabezado de revisión y aviso de simulación. Pantalla: «shares the server receipt of a received charge with minimal data», «keeps the review warning in a shared receipt of a sale under review» | iOS: cobro de $300.10 pagado → hoja del sistema con «Comprobante de recepción · Panadería…» ([detalle](M23/ios-02-detail.png), [hoja](M23/ios-02-sheet.png)) → «Copy». Segunda transferencia → «En revisión»; la hoja empieza por «Cobro en revisión» ([hoja](M23/ios-03-sheet.png)). Android API 24: el mismo recorrido abre Mensajes como destino ([hoja](M23/android-api24-02-sheet.png), [revisión](M23/android-api24-03-sheet.png)) | **PASS** |
| M23-UC02 → AC02 → TC02 | «offers no receipt for a charge still waiting for payment»; «explains the server condition and keeps the incident visible when a discrepancy has no receipt» (venta en revisión por pago corto, 404 → «no tiene una recepción confirmada», sin hoja, incidencia «El monto recibido no coincide» visible, solo GET) | iOS y Android: un cobro pendiente con QR no muestra `charge-share-receipt` ([iOS](M23/ios-01-pending.png), [Android](M23/android-api24-01-pending.png)). Un pago corto de $290.00 sobre $300.10 abre la incidencia y el servidor no da comprobante. La app lo explica y la incidencia sigue a la vista ([iOS aviso](M23/ios-05-notice.png), [iOS incidencia](M23/ios-05-incident.png), [Android aviso](M23/android-api24-05-notice.png), [Android incidencia](M23/android-api24-05-incident.png)). En la base, la venta sigue `review` con la incidencia abierta | **PASS** |
| M23-UC03 → AC03 → TC03 | «stays on the same charge without changes or delivery claims when the share sheet is dismissed»; «explains a share sheet failure and keeps the charge unchanged»; «says the receipt could not be read without a connection and shares nothing»; «tells how long to wait when the receipt quota is exhausted»; «names the server reference when the receipt cannot be prepared». Las de hoja y red comprueban que solo hubo GET | iOS (hoja cerrada tocando fuera) y Android (Back desde Mensajes): vuelve al mismo detalle, sin aviso de error ni de entrega ([iOS](M23/ios-03-dismissed.png), [Android](M23/android-api24-03-dismissed.png)). Con la API pausada (`SIGSTOP`) al tocar «Compartir comprobante»: «No pudimos obtener el comprobante… El cobro no cambió» ([iOS](M23/ios-04-notice.png), [Android](M23/android-api24-04-notice.png)). En la base, la venta siguió `paid` y luego `review`, con 1 solo intento ([iOS](M23/receipt-ios.txt), [Android](M23/receipt-android-api24.txt)). La hoja que no abre solo se prueba de forma automatizada (ver Notas) | **PASS** |

## Reproducción

`apps/mobile/e2e/receipt.sh <device>` con el mismo entorno que el recorrido M19 (ver `apps/mobile/e2e/README.md`). Cada paso localiza los elementos por `testID`. El script se niega a usar `:8000`.

## Notas

- La hoja del sistema que no abre («app destino no disponible») no se puede provocar en un simulador ni en un emulador sin desinstalar componentes del sistema. Se cubre con `Share.share` rechazado en la prueba de pantalla.
- En iOS, `ios-02-detail.png` e `ios-02-dismissed.png` son idénticas: tras cerrar la hoja, la pantalla volvió exactamente al mismo estado, en el mismo minuto. Lo que prueba que volvió es la aserción del flow: `charge-share-receipt` visible, sin `charge-receipt-share-failed` y el estado del cobro intacto.
- El texto completo se verifica en las pruebas automatizadas. En el simulador, `simctl pbpaste` no devolvió el contenido copiado desde la hoja, así que en la evidencia manual el texto se ve solo en la vista previa de la hoja.
- El emulador API 24 solo tiene Mensajes como destino. Android abre ese destino directo, sin selector, y `Share.share` resuelve al volver.
- Mientras la hoja está abierta en Android el botón dice «Preparando comprobante…». Al volver regresa a «Compartir comprobante».
- Con la build de prueba de M20 instalada en el mismo emulador, Android pregunta qué app abre `tappy://`. Para este recorrido se desinstaló de ese emulador.
- La fecha se arma con día largo y hora de 24 h (`18 de noviembre de 2026, 05:06 h`). La primera versión usaba `dateStyle`/`timeStyle` y CI falló: su ICU escribe «… de 2026 a las 5:06 a.m.». El formato nuevo da lo mismo de ICU 70 a 78 (Node 16 a 24).
- El comprobante no es fiscal. Compartirlo no acredita entrega al destinatario ni integración bancaria real: los pagos son eventos sintéticos.

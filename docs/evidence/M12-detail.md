# Evidencia — M12 Consultar detalle de cobro y sus incidencias

Ticket: [#158](https://github.com/luisjrez/Tappy/issues/158) · Historia: [MW4 #143](https://github.com/luisjrez/Tappy/issues/143) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial**. El detalle del cobro (M08–M11) suma un desglose de importes, transferencias e incidencias.
- Base: rama M11 (PR #185). Fecha: 2026-12-08.
- Datos: ventas creadas en M09–M11 sobre el backend aislado con pey falso y eventos firmados sintéticos:
  - «Prueba pago»: pagada exacta;
  - «Prueba revision»: 98.00 recibidos sobre 99.00;
  - «Vence QR»: doble recepción.
- Dispositivo: Pixel 9 Pro XL (API 36).

## Diseño

- Del detalle de la venta se leen también `transfers` y `exceptions`, validados con guardas. Un elemento malformado invalida la respuesta.
- `ChargeLedger` muestra:
  - monto del cobro, recibido en la cuenta (`confirmed_amount_cents`), número de transferencias y cobertura (`covered`: «Cubierto con el monto exacto» o «Sin cubrir»);
  - cada transferencia con fecha y hora de Ciudad de México, y la nota «fecha de recepción» cuando el banco no la dio;
  - cada incidencia con su motivo en español (desconocido → «Incidencia en revisión»), esperado y recibido, y su estado;
  - una ayuda que nombra la referencia.
- No hay acciones de conciliar, devolver ni marcar recibido.
- Un 404/403 retira el contenido aunque estuviera en caché («No encontramos este cobro»). Un error de red con datos previos se rotula «Sin comprobar · Última actualización» (M10).

## Red / Green

- Red por aserción: etiquetas 6/6, lectura del detalle 1/1, desglose en pantalla 5/5.
- Green: **215/215** en Node 22.18; tsc, lint y Prettier limpios.

## Trazabilidad

| UC → AC → TC | Automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M12-UC01 → AC01 → TC01 | «matches the API amounts and tells coverage apart from the number of transfers»; lectura de `sale-paid.json` | Android, «Prueba pago»: 1 transferencia, «Cubierto con el monto exacto» ([android-paid.png](M12/android-paid.png)) | **PASS** |
| M12-UC02 → AC02 → TC02 | «shows a different amount as an incident…» (sin «Pago recibido», ayuda con la referencia, sin «Marcar como recibido»); «counts both transfers of a double reception» | Android, «Prueba revision»: recibido $98.00, «Sin cubrir», «El monto recibido no coincide con el cobro — Esperado $99.00, recibido $98.00», ayuda con `B8VA23XB09` ([android-amount-mismatch.png](M12/android-amount-mismatch.png)). «Vence QR»: recibido $120.00, 2 transferencias, cubierto, «Se recibieron dos pagos» ([android-double-reception.png](M12/android-double-reception.png)) | **PASS** |
| M12-UC03 → AC03 → TC03 | «reveals nothing about a sale that does not exist…»; «removes cached details when the server stops authorizing them»; «Sin comprobar» con caché previa (M10) | Android: ID inexistente → «No encontramos este cobro», sin datos ([android-not-found.png](M12/android-not-found.png)). Ajeno por API → 404 (M07). Sin red con caché → «Sin comprobar» (M10) | **PASS** |

## Notas

- Completitud: 3/3 AC en PASS (100 %).

# Evidencia — M10 Recuperar cobro tras pérdida de red o cierre

Ticket: [#156](https://github.com/luisjrez/Tappy/issues/156) · Historia: [MW3 #142](https://github.com/luisjrez/Tappy/issues/142) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** (aviso «Tienes un cobro en curso» en Inicio, «Sin comprobar» en el cobro, recuperación del intento).
- Base: rama M09 (PR #183). Fecha: 2026-12-08.
- Backend aislado con el **pey falso local** de M09 (la creación del QR no es real) y eventos firmados sintéticos. Dispositivo: Pixel 9 Pro XL (API 36). No hay emisión offline ni cola automática de cobros.

## Diseño

- `charge/charge-recovery.ts` guarda en AsyncStorage, por entorno e identidad, el cobro en curso y la clave pendiente de un QR. La clave se guarda **antes** del POST.
- Al abrir el cobro:
  - si la venta ya tiene intento, la clave se marca resuelta y **no** se vuelve a pedir;
  - si no lo tiene, se repite el POST con la **misma** clave.
- El cobro en curso se olvida al llegar a recibido o revisión.
- Inicio muestra «Tienes un cobro en curso → Ver cobro» después de reabrir o de volver a entrar.
- Sin conexión: «Sin comprobar · Última actualización HH:MM:SS». El QR y la referencia se conservan, nunca se infiere rechazo ni recepción, y el seguimiento sigue consultando hasta reconectar.
- `requestJson` ahora corta a los **15 s**. Sin esto, una petición sin respuesta quedaba colgada indefinidamente. Si una petición se corta, el resultado es incierto y se reintenta con la misma clave.
- Las respuestas tardías de una sesión anterior se descartan: la caché se vacía en cada cambio de identidad (M06/M07) y el registro de recuperación es por identidad, así que otro operador no lo ve.

## Red / Green

- Red por aserción: almacén de recuperación 5/5, flujo de UI 4/5 (el caso de «otro operador no lo ve» pasaba trivialmente porque el aviso aún no existía), tiempo de espera 1/1.
- Green: **197/197** en Node 22.18; tsc, lint y Prettier limpios.

## Trazabilidad

| UC → AC → TC | Automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M10-UC01 → AC01 → TC01 | «recovers the attempt the server already processed without asking again» (0 POST); «repeats a lost attempt request with the same key» (1 POST con la clave guardada) | Android: «Mostrar QR» sin ruta al backend → «No sabemos si se generó el QR»; se cierra la app (`force-stop`), se restablece la red y se reabre → «Tienes un cobro en curso» → Ver cobro → la app repite el POST con la misma clave → QR. Backend: **1** `POST /attempts 201`; base: **1** intento para la venta ([android-qr-uncertain.png](M10/android-qr-uncertain.png), [android-active-banner.png](M10/android-active-banner.png), [android-recovered-qr.png](M10/android-recovered-qr.png)) | **PASS** |
| M10-UC02 → AC02 → TC02 | «marks the charge as unchecked while offline…» (Sin comprobar, última actualización, referencia, sin recibido; luego recibido al reconectar); `http.test.ts` corta a los 15 s | Android con el QR visible y el backend detenido: «Sin comprobar · Última actualización 12:04:34 p. m.», QR y referencia visibles. Al volver el backend, el aviso desaparece y el cobro sigue «Esperando a tu cliente» ([android-unchecked.png](M10/android-unchecked.png), [android-reconnected.png](M10/android-reconnected.png)) | **PASS** |
| M10-UC03 → AC03 → TC03 | «lets the same operator recover the current result after signing in again»; «never offers the charge of another operator» | Android: app cerrada → evento firmado de pago aceptado (204) → reabrir → cerrar sesión → entrar como la misma operadora → «Tienes un cobro en curso» → «Pago recibido · Confirmado por el banco». Después el aviso desaparece ([android-relogin-banner.png](M10/android-relogin-banner.png), [android-recovered-received.png](M10/android-recovered-received.png)) | **PASS** |

## Hallazgos durante la verificación

1. **Petición colgada sin conexión.** `fetch` en React Native no tiene tiempo de espera, así que «Sin comprobar» nunca aparecía. Se agregó un corte de 15 s, con su prueba.
2. Quitar `adb reverse` **no** corta un túnel ya abierto (keep-alive): las consultas seguían llegando al backend. La pérdida de conexión se simuló deteniendo el backend aislado.

## Notas

- Completitud: 3/3 AC en PASS (100 %).

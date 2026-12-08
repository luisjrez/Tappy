# Evidencia — M14 Consultar recibido por día, semana y mes

Ticket: [#160](https://github.com/luisjrez/Tappy/issues/160) · Historia: [MW4 #143](https://github.com/luisjrez/Tappy/issues/143) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** (pantalla Resumen nueva, con acceso «Ver resumen» desde el comercio en Inicio).
- Base: rama M13 (PR #187). Fecha: 2026-12-08.
- Datos sintéticos en el backend aislado (Postgres 5492, API 8010, pey falso): «Panadería Aurora Demo» con 5 transferencias el martes 8 de diciembre ($545.00), 3 ventas cubiertas, 2 en revisión y 2 incidencias abiertas; noviembre sin pagos.
- Dispositivos: iPhone 16 Pro (iOS 26.5) y Pixel 9 Pro XL (API 36), tema claro, texto normal.

## Diseño

- `api/summary.ts`: `GET /merchants/{id}/summary?period=day|week|month[&date=YYYY-MM-DD]`. Totales, días y conteos validados con guardas; solo MXN.
- El dispositivo **no calcula el «hoy»**: la primera consulta va sin `date` y el servidor resuelve el periodo en horario de Ciudad de México. Las etiquetas se arman con las fechas `start`/`end` del servidor, formateadas como fecha calendario (sin la zona del dispositivo).
- Periodo anterior: `date = start − 1 día`; siguiente: `date = end + 1 día`, y al volver al periodo actual se pide de nuevo sin `date`. «Periodo siguiente» solo aparece después de retroceder.
- Semana y mes muestran la lista día por día como texto (cada fila se anuncia «martes 8 de diciembre, 545 pesos»); no hay gráfica.
- Vacío («No hubo pagos recibidos en este periodo») distinto de error («No pudimos cargar el resumen» + Reintentar; «Ya no tienes acceso a este comercio» ante 404).
- Aviso cuando hay transferencias fechadas por hora de recepción (`reception_dated_transfer_count > 0`).
- Jalar para actualizar vuelve a pedir el periodo visible.
- Stories: `Resumen/Totales` (semana, mes con fecha de recepción, día sin cobros), con ticket y nodo Pen; el catálogo acepta ya tickets M distintos de M04.

## Red / Green

- Red por aserción: API 4/4, pantalla 5/5 (componente vacío), actualizar 1/1.
- Green: `npm run verify` (Node 22.18) con exit 0.

## Trazabilidad

| UC → AC → TC | Automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M14-UC01 → AC01 → TC01 | «shows what the API reports for today…»; «switches to the Monday to Sunday week…»; «opens the summary of the merchant from home»; `summary.test.ts` (contrato, MXN, 404) | iOS: Día → $545.00, 5 transferencias, 3 ventas cubiertas, 2 en revisión · 2 incidencias, igual que la respuesta de la API ([ios-summary-day.png](M14/ios-summary-day.png)). Semana con los 7 días ([ios-summary-week.png](M14/ios-summary-week.png)); Mes ([ios-summary-month.png](M14/ios-summary-month.png)). Android: Mes con lista diaria ([android-summary-month.png](M14/android-summary-month.png)). Las ventas en revisión no suman al recibido: el importe es el de `received_amount_cents` | **PASS** |
| M14-UC02 → AC02 → TC02 | `calendar-date.test.ts` (etiquetas de día, semana que cruza de mes, mes); `period-navigation.test.ts`; «moves to the previous period from the dates the server returned» | Android con zona **Asia/Tokyo** (`date` del dispositivo: «Wed Dec 9 07:42 JST»): la app pide `period=day` sin fecha y muestra «martes 8 de diciembre · Horario de Ciudad de México» ([android-summary-day-tokyo-device.png](M14/android-summary-day-tokyo-device.png)); luego se restauró America/Mexico_City. iOS: semana lunes-domingo «Del 7 al 13 de diciembre» y la anterior «Del 30 de noviembre al 6 de diciembre» (`date=2026-12-06`) ([ios-summary-previous-week.png](M14/ios-summary-previous-week.png)). Android: mes anterior `date=2026-11-30` → «noviembre de 2026» ([android-summary-previous-month.png](M14/android-summary-previous-month.png)) | **PASS** |
| M14-UC03 → AC03 → TC03 | «distinguishes a failure from a day without income»; «reflects a late correction of the period when the operator refreshes»; «tells when some transfers are dated by their reception time» | Semana y mes anteriores sin pagos muestran $0.00 y «No hubo pagos recibidos en este periodo», no un error. Valores legibles por lector sin gráfica (filas con etiqueta hablada). Al reabrir un periodo la app vuelve a consultarlo (registro del backend con cada `GET …/summary`) | **PASS** |

## Notas

- Jalar para actualizar: en la primera pasada el gesto no disparaba porque Metro corría con `CI=1`, que no observa archivos y servía un bundle anterior al cambio. Verificado después en iOS con Metro reiniciado: el gesto pide de nuevo `GET …/summary?period=day` (ver [M16](M16-help-profile.md#notas)).
- El aviso de transferencias fechadas por recepción no se vio en dispositivo: los datos sintéticos no tienen transferencias sin hora de pago. Queda cubierto por prueba automatizada y story.
- Completitud: 3/3 AC en PASS (100 %).

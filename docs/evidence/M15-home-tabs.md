# Evidencia — M15 Integrar Inicio y navegación cotidiana

Ticket: [#161](https://github.com/luisjrez/Tappy/issues/161) · Historia: [MW4 #143](https://github.com/luisjrez/Tappy/issues/143) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **antes/después** sobre Inicio, Historial y Resumen (existían como pantallas apiladas abiertas desde los botones «Ver historial» y «Ver resumen» del comercio; ver capturas de [M13](M13/) y [M14](M14/)). Pestañas nuevas.
- Base: rama M14 (PR #188). Fecha: 2026-12-08.
- Datos sintéticos en el backend aislado: «Panadería Aurora Demo» ($545.00 recibidos hoy, 26 ventas) y «Café Centro Demo» (sin ventas). Un cobro sintético de $15.50 creado durante la prueba (proveedor simulado; no hubo transferencia real).
- Dispositivos: iPhone 16 Pro (iOS 26.5) y Pixel 9 Pro XL (API 36), tema claro, texto normal.

## Cambios

- Pestañas `Inicio · Historial · Resumen · Ayuda` (`src/app/(tabs)`, `Tabs` de Expo Router, testIDs `tab-home`, `tab-history`, `tab-summary`, `tab-support`). Las rutas `/home`, `/history` y `/summary` se conservan; Nuevo cobro y el detalle del cobro siguen apilados encima de las pestañas.
- El comercio elegido vive en un contexto compartido (`SelectedMerchantProvider`), ligado a la identidad de la sesión: Historial y Resumen leen el mismo comercio que Inicio. Con varios comercios y ninguno elegido, piden «Elige un comercio en Inicio». Al cambiar de comercio, cada pantalla se monta de nuevo (filtros, cursor y periodo no se mezclan entre comercios).
- **Antes:** el comercio en Inicio mostraba «Ver historial» y «Ver resumen». **Después:** esos botones se retiran (los reemplazan las pestañas) y Inicio suma dos secciones independientes:
  - «Recibido hoy»: el mismo `GET /merchants/{id}/summary?period=day` (sin fecha) que la pestaña Resumen, con la misma caché; muestra «Actualizado a las …».
  - «Cobros recientes»: `GET /sales?merchant_id=…&limit=5`, rotulado «Últimos N cobros; no es un total del día». Cada fila abre el detalle.
  - Cada sección tiene su carga, error con Reintentar y vacío; jalar para actualizar recarga ambas.
- La fila de venta pasa a `components/sale-row.tsx` porque la usan Historial e Inicio.

## Red / Green

- Las pruebas de navegación se escribieron antes que el layout de pestañas y fallaban al no existir el módulo; ese fallo es de carga, no de aserción, así que no cuenta como Red según el protocolo. Las aserciones de comportamiento se verificaron en Green y en dispositivo.
- Green: `npm run verify` (Node 22.18) con exit 0, 241 pruebas.

## Trazabilidad

| UC → AC → TC | Automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M15-UC01 → AC01 → TC01 | «shows received today from the daily summary and recent charges as a partial list» (período `day` sin fecha, `limit=5`, la fila abre el detalle); las pruebas de Nuevo cobro desde Inicio siguen verdes | iOS: «Recibido hoy $545.00», igual que la pestaña Resumen ([ios-home-top.png](M15/ios-home-top.png), [ios-tab-summary.png](M15/ios-tab-summary.png)). Recientes con su rótulo de lista parcial ([ios-home-recent.png](M15/ios-home-recent.png)); una fila abre «Cobro» ([ios-recent-detail.png](M15/ios-recent-detail.png)). Android: Nuevo cobro abre la captura | **PASS** |
| M15-UC02 → AC02 → TC02 | «keeps each home section independent when one of them fails or is empty» (error del resumen con Reintentar mientras los recientes muestran vacío y Nuevo cobro sigue disponible) | iOS con «Café Centro Demo»: «Recibido hoy $0.00» y «Aún no hay cobros en este comercio» ([ios-home-cafe.png](M15/ios-home-cafe.png)). «Actualizado a las 4:51 p.m.» visible ([ios-home-top.png](M15/ios-home-top.png)) | **PASS** |
| M15-UC03 → AC03 → TC03 | «keeps the chosen merchant across tabs without creating or cancelling charges»; «asks to choose a merchant in Home before showing history for several merchants» | iOS: pestañas Historial, Resumen y Ayuda con Panadería ([ios-tab-history.png](M15/ios-tab-history.png), [ios-tab-support.png](M15/ios-tab-support.png)); al cambiar a Café, Historial muestra «No hay cobros con este filtro» sin filas de Panadería ([ios-tab-history-cafe.png](M15/ios-tab-history-cafe.png)). Android: cobro de $15.50 con QR en espera ([android-charge-waiting.png](M15/android-charge-waiting.png)) → «Volver a Inicio» muestra «Tienes un cobro en curso» ([android-home-active-charge.png](M15/android-home-active-charge.png)) → Historial lo lista como Pendiente ([android-tab-history.png](M15/android-tab-history.png)) → Resumen → Inicio → «Ver cobro» vuelve al mismo QR en espera ([android-charge-resumed.png](M15/android-charge-resumed.png)). El backend registró un solo `POST /sales` y un solo `POST …/attempts`: navegar no creó ni canceló cobros | **PASS** |

## Notas

- Ayuda muestra el contenido de M04; perfil y contacto llegan con M16. «Cerrar sesión» sigue al final de Inicio hasta entonces.
- Completitud: 3/3 AC en PASS (100 %).

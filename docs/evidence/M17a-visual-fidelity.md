# Evidencia — M17a Fidelidad visual frente al Pen

Ticket: [#192](https://github.com/luisjrez/Tappy/issues/192) · Historia: [MW5 #144](https://github.com/luisjrez/Tappy/issues/144) · Origen: [M17 #163](https://github.com/luisjrez/Tappy/issues/163) (§ UC03 de [M17-catalog-visual](M17-catalog-visual.md)) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **antes/después** de pantallas que ya existían.
- Aprobación: el responsable de producto pidió empezar #192/#193 el 2026-12-09.
- Base: la rama de M17b ([#200](https://github.com/luisjrez/Tappy/pull/200)). Fecha: 2026-12-09.
- Referencias: `docs/design/mobile/2026-12-08/` (`sNbJ1`, `PBvYy`, `wjxuh`, `d74BU`, `N0Qhon`, `ENMkn`, `bUwl0`) y las decisiones de M01.
- Datos:
  - App integrada: backend aislado (API :8010, Postgres :5492, pey falso) con la operadora sintética `operadora.demo@tappy.example`.
  - Catálogo: datos deterministas de `src/catalog/fixtures.ts`.
  - No se usaron datos reales.
- Dispositivo: iPhone 16 Pro (iOS 26.5), build Debug «Tappy Dev».
- **Android: NOT_RUN.** El responsable decidió el 2026-12-09 trabajar solo con iOS.
- No cambian reglas de dominio ni el contrato de la API. El cliente solo lee un campo que la API ya enviaba: `provider_transaction_id` de cada transferencia.

## Cambios por brecha

| Brecha (#192) | Implementación |
| --- | --- |
| Encabezado verde en Inicio, Nuevo cobro, Esperando pago, Pago recibido, Historial, Resumen, Perfil y Ayuda, con el título grande dentro de la franja | Las pestañas usan `TabHeader`: título de 34 pt en blanco sobre `brandSurface`, pegado a la franja de cada pantalla. Ayuda, Perfil y Nuevo cobro usan `brandLargeScreen` (título grande nativo sobre el verde, con el botón «atrás» del sistema). Cobro usa `brandScreen` con título «Cobro». `statusBarStyle: 'light'` en esas rutas: iOS usa la apariencia por controlador (`UIViewControllerBasedStatusBarAppearance`), así que `expo-status-bar` no basta. El verde se mantiene en ambos temas (M01) |
| Inicio: «Recibido hoy» como titular y fila de «Pagos pendientes» | Franja `BrandBand` con identidad, comercio y `TodayReceivedHero` en blanco. `PendingSalesRow` cuenta los cobros `open` (página de 20; muestra «20+» si hay más) y abre Historial filtrado por pendientes (`?status=open`) |
| Esperando pago: tarjeta ámbar «Vence en N min, a las HH:MM», sin cuenta regresiva | Franja con «Esperando a tu cliente», monto y concepto. `ExpiryCard` con `expiryNotice(expiresAt, now)`. `now` es la hora de la última consulta del cobro (`dataUpdatedAt`): el texto se actualiza con cada consulta, sin temporizador. Menos de un minuto se dice «Vence en menos de 1 min»; si el vencimiento ya pasó, «Ya venció». Los minutos bajan cuando llega una consulta nueva, no con un reloj en pantalla |
| Pago recibido: fecha, hora, método, concepto, referencia y clave de rastreo | Franja con «Pago recibido», monto y «Confirmado por el banco vía CoDi». `ReceivedDetails` arma la cuadrícula con `receivedDetails(sale)`. La fecha y la hora salen de la última transferencia (`occurred_at` o, si falta, `received_at`, hora de Ciudad de México). La clave de rastreo es `provider_transaction_id` y solo aparece si existe. Una celda sin dato no se muestra |
| Historial: grupos por día con el total recibido del día; filtro como menú nativo | `groupByDay` agrupa por día de negocio (Ciudad de México): «Hoy», «Ayer» o «Lunes 7 de diciembre». El total de cada día **no suma las filas cargadas**: sale del resumen mensual del backend (`days[].received_amount_cents`), el mismo número que Resumen e Inicio. Si ese resumen no carga, el día se queda sin total en lugar de mostrar uno inventado. El filtro es `Picker` de `@expo/ui` con apariencia `menu`: menú SwiftUI en iOS y Material en Android |
| Filas de Historial e Inicio con el formato del Pen | `SaleRow`: icono de estado a la izquierda, concepto (o referencia) como título, «estado · hora» en el color del estado, monto en negrita en una línea y chevron. Historial muestra solo la hora (ya agrupa por día); Inicio, fecha y hora. Con texto grande la fila se apila y el chevron se oculta |
| Resumen: selector segmentado sobre la franja verde | `PeriodTabs` segmentado sobre `BrandBand`, junto con periodo, monto y transferencias. Debajo quedan ventas cubiertas, revisión e incidencias, fechas por recepción y zona horaria |

## Defectos encontrados

1. **La barra de estado salía oscura sobre el verde.** `setStatusBarStyle` no tiene efecto con la apariencia por controlador. Se corrigió con `statusBarStyle` del stack nativo. Revisado en el simulador ([Inicio](M17a/app-home.png)).
2. **AX5: el selector segmentado partía palabras («Se/ma/na») y el menú de Historial se salía por la derecha.**
   - Red: `period-tabs.test.tsx` (3 pruebas) falló.
   - Green: con texto grande los segmentos se apilan y la fila del menú pone el menú bajo «Mostrar».
   - [Antes/después AX5](M17a/ios-large-before-after.png).
3. **La clave de rastreo se partía en la celda de media columna.** Ahora ocupa el ancho completo (`DetailItem.wide`). Se vio en la revisión de la captura, antes de aprobar.
4. **Un QR ya vencido decía «Vence en menos de 1 min».** Lo encontró la revisión de spec.
   - Red: `charge-details.test.ts` → «does not say an expired QR is about to expire» falló.
   - Green: «Ya venció».
   - La prueba de pantalla de `charge-follow-up.test.tsx` pasaba solo por este defecto: su vencimiento era anterior al reloj real. Ahora fija la fecha con `fakeDate` (solo `Date`) y espera «Vence en 10 min».

## Red / Green

- Pruebas nuevas:
  - Dominio: `history-days.test.ts` (8), `charge-details.test.ts` (6).
  - Pantalla:
    - `history.test.tsx`: grupos por día con totales del resumen, día sin total si el resumen falla, menú con los cuatro filtros y una fila de 48 pt.
    - `navigation.test.tsx`: conteo de pendientes y navegación a Historial filtrado; «N+».
    - `summary.test.tsx`: la franja contiene el selector, el monto y las transferencias.
    - `charge-follow-up.test.tsx`: tarjeta de vencimiento y cuadrícula de Pago recibido con la clave de rastreo.
    - `period-tabs.test.tsx`: AX5.
- Las pruebas de filtros por chips cambiaron al menú: el filtro se elige con el evento `selectionChange` del `Picker` nativo, localizado por testID.
- Red observado antes de implementar:
  - `history-days.test.ts`: no existía el módulo.
  - `charge-details.test.ts`: no existía el módulo; después, el defecto 4 y `wide`.
  - `summary.test.tsx`: «Unable to find an element with testID: summary-band».
  - `period-tabs.test.tsx`: 3 fallos.
- Sin Red previo: las pruebas de pantalla de Historial, Inicio y la cuadrícula de Pago recibido se escribieron junto con la implementación. Cubren conducta observable por testID, pero no hay una corrida en rojo guardada.
- Títulos y filas (decisión del responsable, «Ambos cambios»):
  - `navigation.test.tsx`: el título de pestaña mide 34 pt y su franja es `#185C46`.
  - `components.test.tsx`: contenido de la fila del Pen, fecha cuando no se agrupa por día y referencia cuando falta el concepto. Red: no existían `row-status-title` ni el formato «estado · hora».
- Green: **448/448** en Node 22.18. `npm run verify` (stories, Prettier, lint, tsc, Jest, herramienta visual) sale limpio.

## Trazabilidad

| UC → AC → TC | Evidencia | Resultado |
| --- | --- | --- |
| M17a-UC01 → AC01 → TC01 | App integrada en iOS, comparada con el Pen: [Inicio](M17a/app-home.png), [Historial](M17a/app-history.png), [menú nativo](M17a/app-history-menu.png), [Historial filtrado](M17a/app-history-pending.png), [Resumen](M17a/app-summary.png), [Pago recibido](M17a/app-received.png), [Perfil](M17a/app-profile.png), [Esperando pago](M17a/catalog-waiting.png) (catálogo: el cobro activo del entorno ya había vencido). Desviaciones abajo | iOS **PASS**. Android **NOT_RUN** por decisión |
| M17a-UC02 → AC02 → TC02 | El detector en los tres objetivos iOS marcó solo las stories tocadas: 13 en claro, 13 en oscuro y 5 en AX5. Se revisaron antes de aprobar: [claro antes/después](M17a/ios-before-after.png), [oscuro antes/después](M17a/ios-dark-before-after.png), [AX5 antes/después](M17a/ios-large-before-after.png). Con otra captura del código final: claro 28/28, oscuro 28/28 y AX5 12/12 PASS ([claro](M17a/compare-ios.txt), [oscuro](M17a/compare-ios-dark.txt), [AX5](M17a/compare-ios-large.txt)) | iOS **PASS**. Android **NOT_RUN** |
| M17a-UC03 → AC03 → TC03 | Claro, oscuro ([Inicio y Pago recibido en oscuro](M17a/app-dark-home-received.png)) y AX5: texto blanco sobre `#185C46` (contraste 7.9:1), tarjeta ámbar 5.9:1 en claro y 9.8:1 en oscuro, montos completos en una línea (`adjustsFontSizeToFit`) y estados con icono y texto. Los defectos 2 y 3 se corrigieron antes de aprobar | iOS **PASS**. Android **NOT_RUN** |

### Títulos grandes y filas del Pen

La primera entrega dejaba dos desviaciones fuera de M01: títulos en el encabezado nativo y filas en tarjeta. El responsable eligió «Ambos cambios» y quedaron implementadas:

- [Inicio, Historial, Resumen y Perfil en la app](M17a/app-titles.png): título grande sobre la franja verde; Perfil conserva el botón «atrás».
- Filas: [claro antes/después](M17a/rows-ios-before-after.png) (pares antes → después de `sale-row`, `home-recent` e `history`), [oscuro](M17a/rows-ios-dark.png) y [AX5 antes/después](M17a/rows-ios-large-before-after.png): monto completo y sin cortes.
- El detector marcó solo las tres stories con filas en cada objetivo (3 claro, 3 oscuro, 2 AX5); se revisaron y aprobaron.

### Desviaciones que se mantienen (M01 o alcance)

- Sin búsqueda, gráfica, «tu mejor día» ni ticket promedio (excluidos por M01).
- El total diario de Historial es lo **recibido** ese día por fecha de transferencia, igual que en Resumen. No es la suma de las filas del filtro.

## Reproducción

1. `EXPO_PUBLIC_STORYBOOK_ENABLED=true npx expo start --port 8081` y abrir «Tappy Dev» en el simulador.
2. Para cada objetivo, con el tema y el tamaño de texto de `visual/README.md`:
   - `npm run visual:flow -- <target>`
   - `maestro test --device <udid> -e APP_ID=mx.tappy.mobile.dev --test-output-dir <carpeta nueva> visual/output/flow-<target>.yaml`
   - `npm run visual:collect -- <target> <carpeta nueva>`
   - `npm run visual:compare -- <target>`

## Revisión Standards / Spec

- **Spec:** la revisión encontró el defecto 4 (corregido). También señaló:
  - Android NOT_RUN deja UC01 y UC03 parciales.
  - Dos desviaciones (títulos en el encabezado nativo y filas `SaleRowItem`) no venían de M01. El responsable eligió «Ambos cambios» y ya están implementadas.
  - El total del día es lo recibido por fecha de transferencia, mientras que las filas se agrupan por fecha de creación. Ya estaba documentado.
- **Standards:** sin violaciones duras. Se corrigieron:
  - la regla de la franja duplicada (`heroOf` en lugar de `ChargeHero` + `hasHero`);
  - la clave mágica `'tracking'` (`DetailItem.wide`);
  - la zona horaria repetida (`businessTimeZone`);
  - un estilo sobrante en Resumen.
- **Quedan como juicio:** estilos de franja similares en tres archivos, el patrón `apiUrl === null` repetido en las consultas y `MerchantPanel nameShown`.

## Notas

- `visual:collect` toma la **primera** captura que encuentra en el directorio de salida de Maestro. Si quedan corridas anteriores, recolecta capturas viejas. Se usó una carpeta nueva por corrida.
- Antes de capturar hay que esperar a que Metro termine de recompilar. Si no, la corrida usa el bundle anterior.

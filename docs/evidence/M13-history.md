# Evidencia — M13 Recorrer historial paginado y filtrar estados

Ticket: [#159](https://github.com/luisjrez/Tappy/issues/159) · Historia: [MW4 #143](https://github.com/luisjrez/Tappy/issues/143) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** (pantalla Historial nueva, con acceso «Ver historial» desde el comercio en Inicio).
- Base: rama M12 (PR #186). Fecha: 2026-12-08.
- Datos sintéticos en el backend aislado: 26 ventas de «Panadería Aurora Demo» (18 creadas por API para pasar de una página; la cuota de 10 por minuto respondió 429 como debe) y 0 de «Café Centro Demo».
- Dispositivos: iPhone 16 Pro (iOS 26.5) y Pixel 9 Pro XL (API 36).

## Diseño

- `api/history.ts`: `GET /sales?merchant_id=…&limit=20[&status=…][&cursor=…]`. Filas y cursor validados con guardas.
- `useInfiniteQuery` con la clave `['history', comercio, estado]`. Cambiar de filtro o de comercio reinicia el cursor y la lista, sin mezclar resultados anteriores. Las filas repetidas entre páginas se descartan por ID y se conserva el orden del servidor.
- Filtros: solo los que publica el contrato (Todos, Pendientes `open`, Pagados `paid`, En revisión `review`). Sin búsqueda libre.
- Vacío («No hay cobros con este filtro») distinto de error («No pudimos cargar el historial» + Reintentar). «Ver más cobros» solo mientras haya `next_cursor`.
- Cada fila se anuncia con monto, estado y fecha, y abre `/charge/[id]`.

## Red / Green

- Red por aserción: 4/4.
- Green: el gate completo queda verde (ver commit).

## Trazabilidad

| UC → AC → TC | Automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M13-UC01 → AC01 → TC01 | «loads the next page in contract order without duplicates and opens the right detail» (2.ª página con cursor, fila repetida descartada, orden s3·s2·s1, navegación a `/charge/s1`) | iOS: primera página `GET /sales?merchant_id=…&limit=20`; al final, «Ver más cobros» pide `&cursor=…` y el botón desaparece porque no hay más ([ios-history-page1.png](M13/ios-history-page1.png), [ios-history-load-more.png](M13/ios-history-load-more.png), [ios-history-end.png](M13/ios-history-end.png)). Una fila abre su detalle ([ios-history-open-detail.png](M13/ios-history-open-detail.png)) | **PASS** |
| M13-UC02 → AC02 → TC02 | «restarts the list with the filter and tells an empty result apart from an error»; «shows a recoverable error that is not an empty list»; «offers only the filters the API supports» | iOS: «En revisión» → `&status=review` sin cursor, 2 filas en revisión ([ios-history-review-filter.png](M13/ios-history-review-filter.png)). Android: «Pagados» → `&status=paid` ([android-history-paid-filter.png](M13/android-history-paid-filter.png)). Al cambiar a «Café Centro Demo», «No hay cobros con este filtro», sin filas de Panadería ([android-history-empty.png](M13/android-history-empty.png)) | **PASS** |

## Notas

- La pantalla aún se abre desde el comercio en Inicio. La navegación por pestañas (Inicio/Historial/Resumen/Ayuda) llega con M15.
- Completitud: 2/2 AC en PASS (100 %).

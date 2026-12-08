# Evidencia — M17 Auditar el catálogo y detectar regresiones visuales nativas

Ticket: [#163](https://github.com/luisjrez/Tappy/issues/163) · Historia: [MW5 #144](https://github.com/luisjrez/Tappy/issues/144) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** del detector visual (capacidad nueva) y **antes/después** sobre `AmountText` y `SaleRowItem`, que el detector encontró defectuosos.
- Base: rama M16 (PR #190, `c624c21`). Fecha: 2026-12-08.
- Datos deterministas del catálogo (`src/catalog/fixtures.ts`); sin backend ni datos reales.
- Dispositivos de referencia (M01): iPhone 16 Pro (iOS 26.5) y Pixel 9 Pro XL (API 36), tema claro.
  - Texto normal: iOS `large` (por defecto) y Android `font_scale` 1.0.
  - Texto grande (≈200 %, M01): iOS `accessibility-large` y Android `font_scale` 2.0.
- Herramientas: Maestro 2 para capturar, `pixelmatch` 8.0.0 y `pngjs` 7.0.0 para comparar.

## Cambios

- **Catálogo:** stories nuevas para los estados del cobro (esperando, con vencimiento, monto máximo, QR de prueba, preparando, comprobando, comprobando vencido, recibido, en revisión, no vigente, desconocido, cuota), el desglose del cobro (sin pagos, cubierto, con incidencia), la revisión (normal, monto máximo con concepto largo, error al crear), la fila de cobro y la lista agrupada. Cada story declara ticket, nodo Pen y estado, y la mayoría un `testID` propio. Total: 40 stories.
- `src/catalog/registry.ts` da a cada story un id estable (`fila-de-cobro--monto-maximo` → `sale-row--monto-maximo`). La ruta `/catalog/[story]` muestra una story sola, a pantalla completa, y solo existe con `EXPO_PUBLIC_STORYBOOK_ENABLED=true`.
- `src/catalog/stories.test.tsx` renderiza todas las stories y exige:
  - ticket `Mnn`, nodo `Pen …` y estado en cada una;
  - los estados carga, vacío, error, incertidumbre, revisión y monto más largo;
  - que cada id de `visual/stories.txt` y `visual/stories-large.txt` exista.
- `scripts/visual.mjs` (con `scripts/visual.test.mjs`), cuatro objetivos: `ios`, `android`, `ios-large` y `android-large`.
  - Genera el flujo de Maestro: deep link a cada story, espera su `testID` y toma la captura.
  - Recoge las capturas y las compara con la base aprobada. Falla si cambia más del 0.1 % de los píxeles (la barra de estado se ignora), si cambia el tamaño o si falta la base. Guarda el diff y un reporte JSON.
  - Una base solo cambia con `approve` más los ids que una persona revisó; no existe «aprobar todo».
- Bases revisadas: 13 stories por plataforma en texto normal y 8 en texto grande (`visual/baselines/`). Procedimiento en [visual/README.md](../../apps/mobile/visual/README.md).
- `jest` ignora `scripts/`; `npm run verify` corre las pruebas del detector con `node --test`.
- **Defectos corregidos (antes/después):**
  - `AmountText` grande partía «$1,000,000.00» en dos líneas. Ahora queda en una sola línea y reduce la letra si no cabe.
  - `SaleRowItem` con texto grande partía el monto en tres líneas («$1,00 / 0,000. / 00») porque la insignia de estado le quitaba el ancho. Con `fontScale ≥ 1.3` la fila se apila: monto entero arriba, insignia abajo (`useLargeText`). El monto lleva `amountTestID`, igual que `statusTestID`.
  - El contenedor visual oculta el indicador de scroll, que aparecía según el momento de la captura.

## Red / Green

| Comportamiento                                | Red                                                                                                                                                                | Green                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| Monto grande en una línea                     | «keeps a large amount on one line and shrinks it instead of wrapping»: falla sin `numberOfLines`                                                                   | pasa con `numberOfLines={1}` + `adjustsFontSizeToFit` |
| Fila de cobro con texto grande                | «puts the status under a whole amount when the text is large» y «keeps the amount on one line beside the status at the default text size»: fallan sin `row-amount` | pasan con `useLargeText` y la fila apilada            |
| Objetivos de texto grande                     | «large text targets capture their own story list…»: falla porque `TARGETS` no existe                                                                               | pasa con `TARGETS` y `stories-large.txt`              |
| Comparación, máscara de barra, tamaño y flujo | Las 5 pruebas iniciales de `visual.test.mjs` se escribieron junto con el código del detector, así que no hay Red observado aparte                                  | 6/6 en `npm run test:visual-tool`                     |

`npm run verify` (Node 22.18): storybook:generate, Prettier, ESLint, `tsc`, Jest **284/284** y `node --test` **6/6**, salida 0.

## Trazabilidad

| UC → AC → TC           | Automatizada                                                                                                                                                         | Manual / nativa                                                                                                                                                                                                                                                                                                                                                                                                             | Resultado                                                             |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| M17-UC01 → AC01 → TC01 | `stories.test.tsx`: 40 stories renderizan, cada una con ticket, nodo Pen y estado; los estados obligatorios existen; las listas visuales solo nombran stories reales | Catálogo recorrido en iOS y Android por deep link (`tappy://catalog/<id>`): 13 stories en texto normal y 8 en texto grande por plataforma, todas capturadas y revisadas antes de aprobarlas. El texto grande destapó el defecto de la fila de cobro: [antes](M17/ios-large-sale-row-before.png) / [después](M17/ios-large-sale-row-after.png)                                                                               | **PASS**                                                              |
| M17-UC02 → AC02 → TC02 | `visual.test.mjs`: un monto recortado falla y devuelve diff; la barra de estado se ignora; un cambio de tamaño falla                                                 | iOS con un defecto temporal (el monto máximo vuelve a partirse en dos líneas): `review--monto-maximo-con-concepto` **FAIL 2.784 %**, salida 1 ([reporte](M17/ios-defect-compare.txt)). Antes/después/diff: [base](M17/ios-defect-baseline.png), [captura](M17/ios-defect-actual.png), [diff](M17/ios-defect-diff.png). Al revertir el defecto, **13/13 PASS sin regenerar bases** ([reporte](M17/ios-restored-compare.txt)) | **PASS**                                                              |
| M17-UC03 → AC03 → TC03 | —                                                                                                                                                                    | Revisión de la app integrada en ambas plataformas contra las referencias exportadas del Pen (M01). Desviaciones por pantalla abajo. Ninguna story se aprobó sin revisarla, y ninguna sustituye la prueba de su pantalla                                                                                                                                                                                                     | **PASS** — sin regresiones abiertas; brechas de fidelidad registradas |

### Determinismo

- Cada objetivo se capturó dos veces de forma independiente (app cerrada y vuelta a abrir). La segunda captura dio 0.000 % de cambio en todas las stories: iOS 13/13, Android 13/13 ([reporte](M17/android-final-compare.txt)), iOS grande 8/8 y Android grande 8/8.
- **Hallazgo del detector:** las primeras bases de Android se tomaron con `font_scale` 0.94, no 1.0 (el emulador no estaba en el valor por defecto). Al restablecer 1.0 el detector falló 12/13 (texto ≈6 % más grande, [base 0.94](M17/android-fontscale-baseline-094.png), [captura 1.0](M17/android-fontscale-actual-100.png), [diff](M17/android-fontscale-diff.png), [reporte](M17/android-fontscale-compare.txt)). Las bases se rehicieron en 1.0 después de revisar las 13 capturas, y el README fija la escala.

### UC03 — Desviaciones frente al diseño

Columnas de cada imagen: referencia Pen, iOS y Android (capturas integradas de M08–M16 con backend aislado).

| Pantalla (nodo)                    | Comparación                              | Desviación                                                                                                                                                                                     | Clasificación                                                                    |
| ---------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Inicio (`sNbJ1`)                   | [review-home](M17/review-home.png)       | Sin encabezado verde de marca ni logo. Saludo e identidad, «Cambiar comercio» y la cuenta que recibe van antes de «Recibido hoy», que en el Pen es el titular. Sin fila de «Pagos pendientes». | Brecha de fidelidad. «Recibido hoy» y las filas solo QR siguen a M01             |
| Nuevo cobro (`dxLYq`)              | [review-new](M17/review-new.png)         | Teclado decimal del sistema en lugar del teclado propio; captura sobre fondo claro, sin el monto blanco sobre verde. Paso de revisión añadido.                                                 | Revisión: decisión M01 (Nuevo). Teclado y fondo: brecha de fidelidad             |
| Esperando pago (`d74BU`)           | [review-qr](M17/review-qr.png)           | Sin encabezado verde. Vencimiento como línea de texto, sin la tarjeta ámbar «Vence en 15 min». Sin «Cambiar método».                                                                           | «Cambiar método» excluido por M01. Encabezado y tarjeta: brecha de fidelidad     |
| Pago recibido (`N0Qhon`)           | [review-qr](M17/review-qr.png)           | Sin encabezado verde ni ilustración. Sin la cuadrícula fecha/hora/método/concepto/clave de rastreo. Sin «Compartir comprobante» ni «Nuevo cobro»; queda «Volver a Inicio».                     | «Compartir» pasa a M23 (M01). Cuadrícula y clave de rastreo: brecha de fidelidad |
| Historial (`PBvYy`)                | [review-history](M17/review-history.png) | Lista plana de tarjetas, sin grupos por día ni total diario. Filtros como chips, no como un menú «Todos». Sin búsqueda.                                                                        | Búsqueda excluida por M01. Grupos, total diario y menú: brecha de fidelidad      |
| Resumen semanal (`wjxuh`)          | [review-summary](M17/review-summary.png) | Sin gráfica, «tu mejor día» ni «Ticket promedio». Selector como chips, no segmentado sobre verde. Se agregan ventas en revisión e incidencias.                                                 | Retiros y agregados: M01. Selector y encabezado: brecha de fidelidad             |
| Perfil (`ENMkn`) y Ayuda (`bUwl0`) | [review-profile](M17/review-profile.png) | Mismas secciones agrupadas, sin encabezado verde. Sin «Avisos» ni búsqueda. Contacto y términos aparecen como pendientes.                                                                      | Coincide en estructura. Retiros: M01. Contacto y términos bloqueados (M16-AC03)  |

- **Sin regresiones abiertas.** Lo que el diseño pide y la app no hace nunca se implementó: no rompe una base aprobada. Los dos defectos que sí se vieron (monto partido) se corrigieron arriba.
- El «p.m..» con doble punto de las capturas de M09/M11 ya no se reproduce: la story `charge-state--esperando-con-vencimiento` muestra «Vence a las 12:16 p.m.» en iOS 26.5.
- **Brecha principal:** la superficie de marca (encabezado verde) y los patrones visuales propios del Pen (tarjeta de vencimiento, cuadrícula del comprobante, grupos por día) no están en la app. Cerrarla es trabajo de fidelidad, no de M17. Queda para decisión del dueño del producto.

## Notas

- Las capturas dependen del dispositivo, su versión de SO, el tema y la escala de texto. Otro equipo debe usar los de referencia o rehacer las bases revisándolas.
- Una story no demuestra la pantalla integrada ni la accesibilidad con lector; eso sigue en cada ticket funcional y en M18.
- No se registraron datos bancarios ni personales reales; todo es sintético.

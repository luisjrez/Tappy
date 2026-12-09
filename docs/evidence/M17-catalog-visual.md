# Evidencia — M17 Auditar el catálogo y detectar regresiones visuales nativas

Ticket: [#163](https://github.com/luisjrez/Tappy/issues/163) · Historia: [MW5 #144](https://github.com/luisjrez/Tappy/issues/144) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** del detector visual (capacidad nueva) y **antes/después** sobre `AmountText` y `SaleRowItem`, que el detector encontró defectuosos.
- Base: rama M16 (PR #190, `c624c21`). Fecha: 2026-12-08.
- Datos deterministas del catálogo (`src/catalog/fixtures.ts`); sin backend ni datos reales.
- Dispositivos de referencia (M01): iPhone 16 Pro (iOS 26.5) y Pixel 9 Pro XL (API 36), temas claro y oscuro (M01 §2.3).
  - Texto normal: iOS `large` (por defecto) y Android `font_scale` 1.0.
  - Texto grande (M01 §2.4, «200 % — iOS AX5 / Android `fontScale` máximo»): iOS `accessibility-extra-extra-extra-large` (AX5) y Android `font_scale` 2.0, el máximo que ofrece el ajuste del sistema en Android 16. La app limita el texto a 2× (cuerpo) y 1.5× (montos grandes) con `maxFontSizeMultiplier`, así que AX5 y 2.0 dan el mismo tamaño en pantalla.
- Herramientas: Maestro 2.11.0 para capturar, `pixelmatch` 8.0.0 y `pngjs` 7.0.0 para comparar. Node 22.18 (pruebas) y 24.22 (Metro).
- Candidato revisado: `2d6bd15` (rama `t3/m17-catalog-visual`), sobre `0b443a4`.

## Cambios

- **Catálogo:** stories nuevas para los estados del cobro (esperando, con vencimiento, monto máximo, QR de prueba, preparando, comprobando, comprobando vencido, recibido, en revisión, no vigente, desconocido, cuota), el desglose del cobro (sin pagos, cubierto, con incidencia), la revisión (normal, monto máximo con concepto largo, error al crear), la fila de cobro y la lista agrupada. Cada story declara ticket, nodo Pen y estado, y la mayoría un `testID` propio. Total: 39 stories.
- `src/catalog/registry.ts` da a cada story un id estable (`fila-de-cobro--monto-maximo` → `sale-row--monto-maximo`). La ruta `/catalog/[story]` muestra una story sola, a pantalla completa, y solo existe con `EXPO_PUBLIC_STORYBOOK_ENABLED=true`.
- `src/catalog/stories.test.tsx` renderiza todas las stories y exige:
  - ticket `Mnn`, nodo `Pen …` y estado en cada una;
  - los estados carga, vacío, error, incertidumbre, revisión y monto más largo;
  - que cada id de `visual/stories.txt` y `visual/stories-large.txt` exista.
- `scripts/visual.mjs` (con `scripts/visual.test.mjs`), seis objetivos: `ios`, `android`, `ios-dark`, `android-dark`, `ios-large` y `android-large`.
  - Genera el flujo de Maestro: deep link a cada story, espera su `testID` y toma la captura.
  - Recoge las capturas y las compara con la base aprobada. Falla si cambia más del 0.1 % de los píxeles (la barra de estado se ignora), si cambia el tamaño o si falta la base. Guarda el diff y un reporte JSON.
  - Una base solo cambia con `approve` más los ids que una persona revisó; no existe «aprobar todo», y un id que no está en la lista detiene el comando (salida 2).
  - Si cambia el tamaño no hay diff de píxeles: la base y la captura quedan como antes/después.
- Bases revisadas: 13 stories por plataforma en claro, 13 en oscuro y 8 en texto grande (`visual/baselines/`). Procedimiento en [visual/README.md](../../apps/mobile/visual/README.md).
- `jest` ignora `scripts/`; `npm run verify` corre las pruebas del detector con `node --test`.
- **Defectos corregidos (antes/después):**
  - `AmountText` grande partía «$1,000,000.00» en dos líneas («$1,000,000.0 / 0»). Ahora queda en una sola línea y reduce la letra si no cabe. Antes/después: [antes](M17/ios-defect-actual.png) (es el mismo comportamiento que se reintrodujo como defecto en UC02) y [después](M17/ios-defect-baseline.png).
  - `SaleRowItem` con texto grande partía el monto en tres líneas («$1,00 / 0,000. / 00») porque la insignia de estado le quitaba el ancho. Con `fontScale ≥ 1.3` (desde ahí, en el teléfono de referencia, el monto máximo ya no cabe junto a la insignia) la fila se apila: monto entero arriba, insignia abajo (`useLargeText`). El monto lleva `amountTestID`, igual que `statusTestID`.
  - El contenedor visual oculta el indicador de scroll, que aparecía según el momento de la captura.

### Montos: una línea en vez de partirlos (desviación de M01 §2.4)

M01 dice que los montos «pueden pasar a otra línea sin perder dígitos». Partir «$1,000,000.00» en «$1,000,000.0 / 0» no pierde dígitos, pero el primer renglón se lee como otro monto. Por eso los montos grandes quedan en una línea y reducen la letra. No pueden truncarse porque el monto está acotado: el máximo es $1,000,000.00 (`TAPPY_SALE_MAX_AMOUNT_CENTS`, 13 caracteres).

- `AmountText` grande: 48 pt × 1.5 = 72 pt como máximo, y reduce hasta el 40 % (28.8 pt). A 28.8 pt, 13 cifras tabulares miden unos 225 pt, y el ancho útil es de unos 345 pt.
- Fila de cobro: 17 pt × 2 = 34 pt, y reduce hasta el 50 %. Apilada usa el ancho completo de la tarjeta.

Las capturas a AX5 y a `font_scale` 2.0 lo confirman: ningún monto pierde dígitos.

## Red / Green

| Comportamiento                                | Red                                                                                                                                                                | Green                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| Monto grande en una línea                     | «keeps a large amount on one line and shrinks it instead of wrapping»: falla sin `numberOfLines`                                                                   | pasa con `numberOfLines={1}` + `adjustsFontSizeToFit` |
| Fila de cobro con texto grande                | «puts the status under a whole amount when the text is large» y «keeps the amount on one line beside the status at the default text size»: fallan sin `row-amount` | pasan con `useLargeText` y la fila apilada            |
| Objetivos de texto grande                     | «large text targets capture their own story list…»: falla porque `TARGETS` no existe                                                                               | pasa con `TARGETS` y `stories-large.txt`              |
| Objetivos de tema oscuro                      | Se agregaron a la misma prueba de objetivos junto con el código (sin Red aparte)                                                                                   | 6/6                                                   |
| Comparación, máscara de barra, tamaño y flujo | Las 5 pruebas iniciales de `visual.test.mjs` se escribieron junto con el código del detector, así que no hay Red observado aparte                                  | 6/6 en `npm run test:visual-tool`                     |

`npm run verify` (Node 22.18): storybook:generate, Prettier, ESLint, `tsc`, Jest **284/284** y `node --test` **6/6**, salida 0.

## Trazabilidad

| UC → AC → TC           | Automatizada                                                                                                                                                         | Manual / nativa                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Resultado                                                                                                                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M17-UC01 → AC01 → TC01 | `stories.test.tsx`: 39 stories renderizan, cada una con ticket, nodo Pen y estado; los estados obligatorios existen; las listas visuales solo nombran stories reales | Catálogo recorrido en iOS y Android por deep link (`tappy://catalog/<id>`): 13 stories en claro, 13 en oscuro y 8 en texto grande (AX5 / 2.0) por plataforma, todas capturadas y revisadas antes de aprobarlas. El texto grande destapó el defecto de la fila de cobro: [antes](M17/ios-large-sale-row-before.png) / [después](M17/ios-large-sale-row-after.png) (ambas a AX2, antes de fijar AX5)                                                                                                           | **PASS con desviación aprobada** — las stories de estados de Inicio, Historial, Resumen y Perfil pasan a [#193](https://github.com/luisjrez/Tappy/issues/193) (decisión del dueño del producto, 2026-12-08) |
| M17-UC02 → AC02 → TC02 | `visual.test.mjs`: un monto recortado falla y devuelve diff; la barra de estado se ignora; un cambio de tamaño falla                                                 | iOS con un defecto temporal (el monto máximo vuelve a partirse en dos líneas): `review--monto-maximo-con-concepto` **FAIL 2.784 %**, salida 1 ([reporte](M17/ios-defect-compare.txt)). Antes/después/diff: [base](M17/ios-defect-baseline.png), [captura](M17/ios-defect-actual.png), [diff](M17/ios-defect-diff.png). Al revertir el defecto, **13/13 PASS sin regenerar bases** ([reporte](M17/ios-restored-compare.txt))                                                                                  | **PASS**                                                                                                                                                                                                    |
| M17-UC03 → AC03 → TC03 | —                                                                                                                                                                    | App integrada del **candidato** (backend aislado, operadora sintética) en ambas plataformas y ambos temas: Inicio, Historial, Resumen, Ayuda, revisión de nuevo cobro por el monto máximo y cobro en curso (QR en iOS; «Comprobando con el banco» en Android) (`M17/ios-{light,dark}-*.png`, `M17/android-{light,dark}-*.png`), comparada con las referencias exportadas del Pen (M01). Desviaciones por pantalla abajo. Ninguna story se aprobó sin revisarla, y ninguna sustituye la prueba de su pantalla | **PASS** — sin regresiones abiertas; las brechas de fidelidad quedan rastreadas en [#192](https://github.com/luisjrez/Tappy/issues/192) (decisión del dueño del producto, 2026-12-08)                       |

### Determinismo

- Cada objetivo se capturó dos veces de forma independiente (app cerrada y vuelta a abrir). La segunda captura dio 0.000 % de cambio en todas las stories: iOS 13/13 ([reporte](M17/ios-restored-compare.txt)), Android 13/13 ([reporte](M17/android-final-compare.txt)), iOS oscuro 13/13 ([reporte](M17/ios-dark-compare.txt)), Android oscuro 13/13 ([reporte](M17/android-dark-compare.txt)), iOS AX5 8/8 ([reporte](M17/ios-large-compare.txt)) y Android 2.0 8/8 ([reporte](M17/android-large-compare.txt)).
- **Hallazgo del detector:** las primeras bases de Android se tomaron con `font_scale` 0.94, no 1.0 (el emulador no estaba en el valor por defecto). Al restablecer 1.0 el detector falló 12/13 (texto ≈6 % más grande, [base 0.94](M17/android-fontscale-baseline-094.png), [captura 1.0](M17/android-fontscale-actual-100.png), [diff](M17/android-fontscale-diff.png), [reporte](M17/android-fontscale-compare.txt)). Las bases se rehicieron en 1.0 después de revisar las 13 capturas, y el README fija la escala.

### UC03 — Desviaciones frente al diseño

Columnas de cada imagen: referencia Pen, iOS y Android. Las imágenes `review-*` usan capturas de M08–M16; las pantallas que cambian con este candidato (la fila de cobro en Inicio e Historial) se volvieron a capturar con el candidato en ambos temas (`M17/*-inicio.png`, `M17/*-historial.png`) y no cambian la clasificación.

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
- **Brecha principal:** la superficie de marca (encabezado verde) y los patrones visuales propios del Pen (tarjeta de vencimiento, cuadrícula del comprobante, grupos por día) no están en la app. Cerrarla es trabajo de fidelidad, no de M17: el dueño del producto decidió abrir [#192](https://github.com/luisjrez/Tappy/issues/192).

## Review Standards/Spec

Primera review sobre el commit candidato. Corregido:

- Faltaba el tema oscuro (M01 §2.3) → se agregaron los objetivos `ios-dark` y `android-dark` y capturas integradas en ambos temas.
- El texto grande de iOS era AX2, no AX5 (M01 §2.4) → bases rehechas a AX5.
- Montos en una línea → la desviación queda justificada arriba.
- Las capturas de AC03 eran de tickets anteriores → se agregaron capturas del candidato.
- Faltaban reportes de texto grande, la versión de Maestro y el antes/después de `AmountText` → agregados.
- `approve` ignoraba en silencio ids desconocidos → ahora falla.
- La ruta del catálogo remontaba la story en cada render → usa un componente de módulo.
- `0.4`/`0.5` sueltos → constantes con nombre.

Sin cambio, con su motivo:

- La lectura de las listas de stories se repite en `stories.test.tsx` y `visual.mjs`, porque Jest no carga el `.mjs` ESM.
- **AC01, desviación aprobada:** Inicio, Historial, Resumen y Perfil no tienen stories de carga, vacío o error. Esos estados se prueban en sus pruebas de pantalla (M13–M16) por testID, pero las pantallas leen sus datos de consultas, así que darles stories exige separar la presentación de los datos. Eso es un refactor propio: el dueño del producto decidió abrir [#193](https://github.com/luisjrez/Tappy/issues/193).

## Notas

- Las capturas dependen del dispositivo, su versión de SO, el tema y la escala de texto. Otro equipo debe usar los de referencia o rehacer las bases revisándolas.
- Una story no demuestra la pantalla integrada ni la accesibilidad con lector; eso sigue en cada ticket funcional y en M18.
- No se registraron datos bancarios ni personales reales; todo es sintético.

# Evidencia — M17b Stories de estados para las pantallas del núcleo

Ticket: [#193](https://github.com/luisjrez/Tappy/issues/193) · Historia: [MW5 #144](https://github.com/luisjrez/Tappy/issues/144) · Origen: [M17 #163](https://github.com/luisjrez/Tappy/issues/163) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **antes/después**. El comportamiento de Inicio, Historial, Resumen y Perfil no cambia, salvo los dos defectos que descubrieron las stories nuevas (ver «Defectos encontrados»).
- Aprobación: el responsable de producto pidió empezar #192/#193 el 2026-12-10.
- Base: `main` en `c4a4241`. Fecha: 2026-12-10.
- Datos deterministas del catálogo (`src/catalog/fixtures.ts`), sin backend ni datos reales.
- Dispositivo: iPhone 16 Pro (iOS 26.5), build Debug «Tappy Dev» con `EXPO_PUBLIC_STORYBOOK_ENABLED=true`. Tamaños de texto `large` y AX5; temas claro y oscuro.
- Herramientas: Maestro con el detector de M17 (`npm run visual:*`).
- **Android: NOT_RUN.** El responsable decidió el 2026-12-09 trabajar solo con iOS para liberar memoria y CPU. Las bases `android*` de estas stories no existen todavía.

## Cambios

- `src/lib/remote.ts` define `Remote<T>` (`loading` · `error` · `ready` con `refreshFailed`) y `remoteOf(query)`. `failed(state)` conserva el comportamiento anterior: Inicio y Resumen muestran el aviso de error junto a los datos que ya estaban cargados si falla una actualización.
- Presentación separada de los datos:

| Pantalla | Presentación (props) | Contenedor (consulta) |
| --- | --- | --- |
| Inicio | `home-cards.tsx`: `TodayReceivedCard`, `RecentSalesCard` | `home-sections.tsx` |
| Historial | `history-list.tsx`: `HistoryList` (filtros, filas, «Ver más») | `history-screen.tsx` |
| Resumen | `summary-view.tsx`: `SummaryView` | `summary-screen.tsx` (scroll y «jalar para actualizar») |
| Perfil | `profile-view.tsx`: `ProfileView` | `profile-screen.tsx` (sesión, comercio, cuenta que recibe) |

- Stories (ticket `M17b`, nodo Pen, `screen` y `state`):
  - `Inicio/Recibido hoy` (`sNbJ1`): con datos, monto máximo, sin cobros, cargando, error.
  - `Inicio/Cobros recientes` (`sNbJ1`): con datos, vacío, cargando, error.
  - `Historial/Lista` (`PBvYy`): con cobros, monto máximo, sin cobros, cargando, sin conexión.
  - `Resumen/Pantalla` (`wjxuh`, `x1TGmD`): semana con cobros, día sin cobros, cargando, sin conexión, sin acceso.
  - `Perfil/Pantalla` (`ENMkn`): con cuenta, sin cuenta preparada, cargando, sin conexión.
- `stories.test.tsx` exige carga, vacío, error y datos para `home-today`, `home-recent`, `history`, `summary` y `profile`. También acepta tickets con sufijo (`M17b`).
- `visual/stories.txt` suma 15 stories (datos, vacío y error de cada pantalla) y `stories-large.txt` 4 (monto máximo o datos). La carga no entra al detector, porque el indicador gira y la captura no sería determinista.

## Defectos encontrados

1. **Monto de «Recibido hoy» partido en AX5.** Con $1,000,000.00 el monto se partía en dos líneas («$1,000,00 / 0.00»), lo que va contra «montos completos».
   - Red: `home-cards.test.tsx` → «keeps the largest received amount on one line…» falló.
   - Green: la misma regla que `AmountText`: `numberOfLines={1}`, `adjustsFontSizeToFit` y escala mínima 0.4.
   - [Antes](M17b/ios-large-before-amount-fix.png) (primera captura de la hoja) · [después](M17b/ios-large-after-amount-fix.png).
2. **Perfil decía «Tu administrador aún no prepara la cuenta que recibe» cuando la consulta fallaba.** Ahora dice «No pudimos cargar la cuenta que recibe. Revisa tu internet.»
   - Red: `profile.test.tsx` → «says the receiver could not be loaded instead of claiming it is missing» falló con el texto anterior.

## Red / Green

- Red: `stories.test.tsx`, 5 pantallas sin stories de estado; después los dos defectos anteriores.
- Green: **422/422** en Node 22.18. `npm run verify` (stories, Prettier, lint, tsc, Jest, herramienta visual) sale limpio.
- Las pruebas de pantalla existentes (Inicio en `navigation.test.tsx`, `history.test.tsx`, `summary.test.tsx`, `profile.test.tsx`, demo) siguen verdes sin cambios. En `profile.test.tsx` solo se **agregó** la prueba del defecto 2.

## Trazabilidad

| UC → AC → TC | Evidencia | Resultado |
| --- | --- | --- |
| M17b-UC01 → AC01 → TC01 | Presentación por props y datos en hooks en las cuatro pantallas. Las pruebas de pantalla M13–M16 pasan sin tocarse. Los únicos cambios de conducta son los dos defectos, cada uno con su prueba en rojo | **PASS** |
| M17b-UC02 → AC02 → TC02 | 23 stories nuevas con ticket, nodo Pen, `screen` y `state`. `stories.test.tsx` exige los cuatro estados por pantalla | **PASS** |
| M17b-UC03 → AC03 → TC03 | iOS claro, oscuro y AX5. Hojas revisadas antes de aprobar: [claro (Inicio, Historial)](M17b/ios-light-home-history.png), [claro (Resumen, Perfil)](M17b/ios-light-summary-profile.png), [oscuro](M17b/ios-dark.png), [AX5](M17b/ios-large-after-amount-fix.png). Se aprobaron 15 + 15 + 4 bases nuevas. Con otra captura, todo PASS: claro 28/28, oscuro 28/28 y AX5 12/12 ([claro](M17b/compare-ios.txt), [oscuro](M17b/compare-ios-dark.txt), [AX5](M17b/compare-ios-large.txt)). Las 13 + 13 + 8 bases anteriores no cambiaron (0.000 %) | iOS **PASS**. Android **NOT_RUN** por decisión |

## Reproducción

1. `EXPO_PUBLIC_STORYBOOK_ENABLED=true npx expo start --port 8081` y abrir «Tappy Dev» en el simulador.
2. Para cada objetivo (`ios`, `ios-dark`, `ios-large`), con el tema y el tamaño de texto de `visual/README.md`: `npm run visual:flow -- <target>`, `npm run visual:capture -- --device <udid> -e APP_ID=mx.tappy.mobile.dev visual/output/flow-<target>.yaml`, `npm run visual:collect -- <target>` y `npm run visual:compare -- <target>`.

## Notas

- La primera aprobación en iOS claro no copió nada: `zsh` no separa una variable sin comillas. Se repitió con un arreglo y se verificó con una captura más.
- Los defectos visuales frente al Pen (encabezado verde, «Recibido hoy» como titular y demás) son de #192 y no se tocan aquí.

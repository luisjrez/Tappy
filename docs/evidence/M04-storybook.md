# Evidencia — M04 Habilitar Storybook con componentes nativos reales

Ticket: [#150](https://github.com/luisjrez/Tappy/issues/150) · Historia: [MW1 #140](https://github.com/luisjrez/Tappy/issues/140) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** (no existía catálogo móvil). El antes/después No aplica.
- Base: rama M03 (`t3/m03-mobile-ci`, PR #177). Fecha: 2026-12-08.
- Versiones: `@storybook/react-native` 11.0.1 (la última estable en npm, publicada el 2026-12-01), `storybook` y `@storybook/react` 11.0.3, Expo SDK 58.
- Dispositivos: iPhone 16 Pro (iOS 26.5, tema oscuro) y Pixel 9 Pro XL (Android 16, tema claro), con builds de desarrollo recompilados por las nuevas dependencias nativas (async-storage, slider, datetimepicker).

## Diseño

- Componentes compartidos reales en `src/components`:
  - `AppButton` (Pen `JXTAb`): variantes `primary` y `onBrand`, estado deshabilitado anunciado a la tecnología de asistencia.
  - `AmountText` (Pen `f5QLn`): MXN con cifras tabulares, y VoiceOver/TalkBack leen «1,250 pesos con 75 centavos».
  - `StatusBadge` (Pen `F6JGRG`): icono `expo-symbols` (SF Symbols en iOS, Material en Android), oculto a la accesibilidad porque el texto ya dice el estado. Un estado desconocido nunca se muestra como recibido.
- Bienvenida usa `AppButton`. Las stories importan los mismos componentes: no existe una segunda implementación.
- Cada story declara `parameters.ticket`, `parameters.design` (node ID del Pen) y `parameters.state`.
- Catálogo en la ruta `/storybook`, protegido en tres capas:
  1. `app.config.ts` rechaza `EXPO_PUBLIC_STORYBOOK_ENABLED` fuera de `development`.
  2. `withStorybook({ enabled })` en Metro sustituye el catálogo por módulos vacíos si la variable no es `true`.
  3. `CatalogGate` redirige a `/` si el bundle no es de desarrollo con la variable activa (`isCatalogEnabled`, leída del bundle y no de la configuración nativa embebida).

## Red / Green

- Red: pruebas de componentes 5/5 fallando por aserción contra stubs; `spokenMXN` y `saleStatusPresentation` 6 fallos; `isCatalogEnabled` y la validación del flag fallando antes de implementarse.
- Hallazgo durante TDD: buscar con texto del backend en un objeto literal devolvía miembros de `Object.prototype` (p. ej. `constructor`). Se cubrió con pruebas y se cambió a `Map`, también en `attempt-view` (commit en M03).
- `CatalogGate` y sus dos pruebas se escribieron juntas; cuentan como caracterización, no como TDD estricto.
- Green: `npm run verify` → formato, lint y tsc limpios; **62/62** pruebas.

## Trazabilidad

| UC → AC → TC | Prueba | Resultado |
| --- | --- | --- |
| M04-UC01 → AC01 → TC01 | `src/catalog/stories.test.tsx` (10 stories con `composeStories`, localizadas por `testID`); catálogo abierto en Android y en iOS | **PASS** |
| M04-UC02 → AC02 → TC02 | Cambio temporal en `AppButton` (borde punteado, sin radio): aparece en la Bienvenida de la app y en la story `Botón/Principal`; luego se revirtió y se comprobó byte a byte | **PASS** |
| M04-UC03 → AC03 → TC03 | `catalog-gate.test.tsx`; `environment.test.ts` (flag solo en desarrollo); bundles exportados; enlace profundo en el bundle operativo | **PASS** |

## M04-TC01 — catálogo en ambas plataformas

| Captura | Contenido |
| --- | --- |
| [android-story-importe-grande.png](M04/android-story-importe-grande.png), [android-story-importe-maximo.png](M04/android-story-importe-maximo.png) | Importe con Inter y cifras tabulares |
| [android-story-boton-texto-largo.png](M04/android-story-boton-texto-largo.png), [android-story-boton-deshabilitado.png](M04/android-story-boton-deshabilitado.png) | El texto largo se ajusta en dos líneas; estado deshabilitado |
| [android-story-estado-recibido.png](M04/android-story-estado-recibido.png), [android-story-estado-desconocido.png](M04/android-story-estado-desconocido.png) | Icono Material + texto |
| [ios-dark-story-default.png](M04/ios-dark-story-default.png), [ios-dark-story-estado-en-revision.png](M04/ios-dark-story-estado-en-revision.png), [ios-dark-story-boton-principal.png](M04/ios-dark-story-boton-principal.png) | Tokens oscuros, SF Symbols; VoiceOver lee «300 pesos» |

## M04-TC02 — un solo componente

[android-ac02-app-welcome.png](M04/android-ac02-app-welcome.png) y [android-ac02-story-button.png](M04/android-ac02-story-button.png) muestran el mismo borde punteado temporal en la app y en el catálogo, tras editar solo `src/components/app-button.tsx`.

## M04-TC03 — la app operativa no expone el catálogo

Exportación de bundles Android (`npx expo export --platform android`):

| Bundle | Tamaño | «Open story list» | `getStorybookUI` | «Find components» | `story-button` |
| --- | --- | --- | --- | --- | --- |
| Operativo (sin flag) | 2.7 MB | 0 | 0 | 0 | 0 |
| Catálogo (flag en desarrollo) | 7.2 MB | 1 | 2 | 1 | 1 |

En el bundle operativo solo quedan el nombre de la ruta, el mensaje de validación del flag y el stub vacío de Metro. Con el bundle operativo, el enlace `tappy://storybook` lleva a la Bienvenida: [android-ac03-operativo-storybook-redirect.png](M04/android-ac03-operativo-storybook-redirect.png).

## Notas

- La UI de Storybook emite advertencias de Reanimated («Dependencies should only be used on the web»). Vienen de la dependencia, no de componentes de Tappy.
- Completitud: 3/3 AC en PASS (100 %).

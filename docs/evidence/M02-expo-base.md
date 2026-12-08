# Evidencia — M02 Arrancar Expo en iOS y Android

Ticket: [#148](https://github.com/luisjrez/Tappy/issues/148) · Historia: [MW1 #140](https://github.com/luisjrez/Tappy/issues/140) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md) · Decisiones: [consolidación M01](../planning/MOBILE_M01_CONSOLIDATION.md)

## Escenario

- Modalidad: **resultado inicial** (no existía app móvil). El antes/después No aplica.
- Base: rama M01 `4dc7e9c` (PR #174). Fecha: 2026-12-08.
- Versiones: Expo SDK 58 (`expo` 58.1.1, `latest` en npm el 2026-12-08), React Native 0.88.1, React 19.3.0, TypeScript 6.0, Node 24.22.1 local (Node ≥22.18 requerido; `.node-version` 22.23.4).
- Dispositivos: simuladores iPhone 16 Pro (iOS 26.5) e iPhone SE 3.ª gen. (iOS 18.3, 375 pt), compilados con `expo run:ios`. Emuladores Pixel 9 Pro XL (Android 16, API 36) y `Tappy_Small_API_24` (perfil Nexus 5, 360 dp, Android 7.0 / API 24, imagen `system-images;android-24;default;arm64-v8a`), compilados con `expo run:android`. En todos el build de desarrollo es `mx.tappy.mobile.dev`.
- Datos: ninguno. La app no llama a la API en esta entrega; `.env` de desarrollo apunta a `http://localhost:8000`, sin credenciales.

## Red / Green

- Red: 32 pruebas de dominio y configuración fallaron por aserción contra stubs vacíos (32/32). Las 3 pruebas de pantalla fallaron por aserción («Unable to find an element with role: header …»).
- Green: `npm test` → **40 passed, 40 total** en el candidato de M02 (42 tras la prueba de contrato de M03). `npx tsc --noEmit` sin errores. `npx expo lint` sin hallazgos.
- `runtime.test.ts` se escribió después de `runtime.ts`: es una prueba de caracterización, no TDD.

## Trazabilidad

| UC → AC → TC | Prueba | Resultado |
| --- | --- | --- |
| M02-UC01 → AC01 → TC01 | `welcome.test.tsx` «navigates to local help…»; manual iOS (abajo) | **PASS** en iOS y Android |
| M02-UC02 → AC02 → TC02 | `welcome.test.tsx` «opens without contacting the API…» y «still opens and warns…» (con `fetch` rechazando); manual iOS con la API apagada | **PASS** en iOS y Android |
| M02-UC03 → AC03 → TC03 | `environment.test.ts` (7 casos); `npx expo config` con configuración inválida (abajo) | **PASS** |

## M02-TC03 — validación al preparar el build

Salida de `npx expo config --type public`, con las variables del shell limpiadas y `EXPO_NO_DOTENV=1`:

```text
== sin variables
Invalid Tappy mobile configuration:
- EXPO_PUBLIC_TAPPY_ENV must be one of: development, preview
- EXPO_PUBLIC_TAPPY_API_URL must be an absolute http(s) URL
== production
- EXPO_PUBLIC_TAPPY_ENV must be one of: development, preview
== preview http + EXPO_PUBLIC_PEY_API_KEY=<valor de prueba>
- EXPO_PUBLIC_PEY_API_KEY looks like a secret; public variables are embedded in the app and must not hold credentials
- EXPO_PUBLIC_TAPPY_API_URL must use https in preview
== preview válido
name: 'Tappy Prueba'
```

El valor de la variable con forma de secreto no aparece en la salida. Prueba y desarrollo usan nombre e identificador de bundle distintos (`Tappy Prueba` / `mx.tappy.mobile.preview` frente a `Tappy Dev` / `mx.tappy.mobile.dev`); `production` se rechaza.

## Smoke automatizado (Maestro 2.x, `apps/mobile/e2e/smoke.yaml`)

| Dispositivo | Resultado |
| --- | --- |
| iPhone 16 Pro, iOS 26.5 | 9/9 pasos COMPLETED |
| Pixel 9 Pro XL, API 36 | 9/9 pasos COMPLETED |
| 360 dp, API 24 | 9/9 pasos COMPLETED |

Nota de entorno: Maestro falla con `DeviceServerDiedException` si la sesión de agent-device del panel sigue abierta en el mismo emulador, porque Android admite una sola conexión UiAutomation. Al cerrar la sesión del panel, el flujo pasa.

## Recorrido manual iOS

| Paso | Resultado observado | Captura |
| --- | --- | --- |
| Abrir la app, tema claro, API apagada | Abre sin bloquearse; insignia «Entorno de desarrollo» | [ios-welcome-light.png](M02/ios-welcome-light.png) |
| Tocar «¿Cómo funciona?» | Navega a Ayuda; solo se menciona QR; botón atrás leído como «Inicio» | [ios-help-light.png](M02/ios-help-light.png) |
| Tema oscuro | Bienvenida conserva el verde de marca; Ayuda usa los tokens oscuros | [ios-welcome-dark.png](M02/ios-welcome-dark.png), [ios-help-dark.png](M02/ios-help-dark.png) |
| iPhone SE, tema claro | Bienvenida y Ayuda caben en 375 × 667 sin recortes | [ios-se-welcome-light.png](M02/ios-se-welcome-light.png), [ios-se-help-light.png](M02/ios-se-help-light.png) |
| Texto AX5 (máximo de iOS) | Legible y sin palabras partidas; el texto escala hasta 2× y los títulos hasta 1.5× | [ios-welcome-light-ax5.png](M02/ios-welcome-light-ax5.png), [ios-help-light-ax5.png](M02/ios-help-light-ax5.png) |

## Recorrido manual Android

| Paso | Resultado observado | Captura |
| --- | --- | --- |
| Pixel, tema claro y oscuro | Bienvenida y Ayuda correctas; botón atrás nativo | [android-welcome-light.png](M02/android-welcome-light.png), [android-help-light.png](M02/android-help-light.png), [android-welcome-dark.png](M02/android-welcome-dark.png), [android-help-dark.png](M02/android-help-dark.png) |
| Pixel, `fontScale` máximo | Legible; interlineado normal | [android-welcome-light-maxfont.png](M02/android-welcome-light-maxfont.png), [android-help-light-maxfont.png](M02/android-help-light-maxfont.png) |
| 360 dp, API 24 | Bienvenida y Ayuda caben; el último párrafo no queda bajo la barra de navegación | [android-api24-welcome-light.png](M02/android-api24-welcome-light.png), [android-api24-help-light.png](M02/android-api24-help-light.png), [android-api24-help-end.png](M02/android-api24-help-end.png) |

Hallazgos del recorrido nativo, corregidos en el mismo PR:

1. En tema oscuro, Bienvenida usaba el `brand` oscuro (menta) como fondo. Se fijó la superficie de marca `#185C46` con texto blanco en los dos temas, como decidió M01 §2.3.
2. VoiceOver leía el botón atrás como «index». Ahora la pantalla se titula «Inicio».
3. Con AX5 sin límite, el título de 34 pt partía palabras («Cobr / a»). Se limitó el escalado a 2× para el texto y 1.5× para los títulos, coherente con el objetivo de 200 % de M01. El círculo de los pasos crece con el texto.
4. En Android, el `lineHeight` fijo escala con `fontScale` sin respetar `maxFontSizeMultiplier`, y el interlineado se disparaba. Se retiró el `lineHeight` fijo.
5. Con la pantalla de borde a borde en Android 7, el último párrafo de Ayuda quedaba bajo la barra de navegación. Se añadió el margen seguro inferior.
6. Aviso de `act()` superpuestos en las pruebas: `fireEvent` es asíncrono en RNTL 14 y ahora se espera con `await`.

## Cierre

- Versión mínima de iOS: M01 §2.2 acepta «iOS 16.4 o la mínima disponible en simulador». No hay runtime 16.4 instalado, así que el SE se probó en iOS 18.3, el runtime más bajo disponible.
- Review Standards/Spec: revisión propia contra el protocolo. Sin comentarios explicativos, sin aserciones de tipo ni `any`, sin funciones inline en JSX; la lógica de dominio está separada de la UI; los secretos no salen en la salida.
- Completitud: 3/3 AC en PASS (100 %).

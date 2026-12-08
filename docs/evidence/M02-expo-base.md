# Evidencia — M02 Arrancar Expo en iOS y Android

Ticket: [#148](https://github.com/luisjrez/Tappy/issues/148) · Historia: [MW1 #140](https://github.com/luisjrez/Tappy/issues/140) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md) · Decisiones: [consolidación M01](../planning/MOBILE_M01_CONSOLIDATION.md)

## Escenario

- Modalidad: **resultado inicial** (no existía app móvil). El antes/después No aplica.
- Base: rama M01 `4dc7e9c` (PR #174). Fecha: 2026-12-08.
- Versiones: Expo SDK 58 (`expo` 58.1.1, `latest` en npm el 2026-12-08), React Native 0.88.1, React 19.3.0, TypeScript 6.0, Node 24.22.1 local (Node ≥22.18 requerido; `.node-version` 22.23.4).
- Dispositivos: simuladores iPhone 16 Pro (iOS 26.5) e iPhone SE 3.ª gen. (iOS 18.3, 375 pt), con el build de desarrollo `mx.tappy.mobile.dev` compilado con `expo run:ios`.
- Datos: ninguno. La app no llama a la API en esta entrega; `.env` de desarrollo apunta a `http://localhost:8000`, sin credenciales.

## Red / Green

- Red: 32 pruebas de dominio y configuración fallaron por aserción contra stubs vacíos (32/32). Las 3 pruebas de pantalla fallaron por aserción («Unable to find an element with role: header …»).
- Green: `npm test` → **40 passed, 40 total**. `npx tsc --noEmit` sin errores. `npx expo lint` sin hallazgos.
- `runtime.test.ts` se escribió después de `runtime.ts`: es una prueba de caracterización, no TDD.

## Trazabilidad

| UC → AC → TC | Prueba | Resultado |
| --- | --- | --- |
| M02-UC01 → AC01 → TC01 | `welcome.test.tsx` «navigates to local help…»; manual iOS (abajo) | iOS **PASS**. Android **BLOCKED**: en esta máquina faltan las Android SDK Command-line Tools, así que no hay emulador |
| M02-UC02 → AC02 → TC02 | `welcome.test.tsx` «opens without contacting the API…» y «still opens and warns…» (con `fetch` rechazando); manual iOS con la API apagada | iOS **PASS**. Android **BLOCKED** (mismo motivo) |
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

## Recorrido manual iOS

| Paso | Resultado observado | Captura |
| --- | --- | --- |
| Abrir la app, tema claro, API apagada | Abre sin bloquearse; insignia «Entorno de desarrollo» | [ios-welcome-light.png](M02/ios-welcome-light.png) |
| Tocar «¿Cómo funciona?» | Navega a Ayuda; solo se menciona QR; botón atrás leído como «Inicio» | [ios-help-light.png](M02/ios-help-light.png) |
| Tema oscuro | Bienvenida conserva el verde de marca; Ayuda usa los tokens oscuros | [ios-welcome-dark.png](M02/ios-welcome-dark.png), [ios-help-dark.png](M02/ios-help-dark.png) |
| iPhone SE, tema claro | Bienvenida y Ayuda caben en 375 × 667 sin recortes | [ios-se-welcome-light.png](M02/ios-se-welcome-light.png), [ios-se-help-light.png](M02/ios-se-help-light.png) |
| Texto AX5 (máximo de iOS) | Legible y sin palabras partidas; el texto escala hasta 2× y los títulos hasta 1.5× | [ios-welcome-light-ax5.png](M02/ios-welcome-light-ax5.png), [ios-help-light-ax5.png](M02/ios-help-light-ax5.png) |

Hallazgos del recorrido nativo, corregidos en el mismo PR:

1. En tema oscuro, Bienvenida usaba el `brand` oscuro (menta) como fondo. Se fijó la superficie de marca `#185C46` con texto blanco en los dos temas, como decidió M01 §2.3.
2. VoiceOver leía el botón atrás como «index». Ahora la pantalla se titula «Inicio».
3. Con AX5 sin límite, el título de 34 pt partía palabras («Cobr / a»). Se limitó el escalado a 2× para el texto y 1.5× para los títulos, coherente con el objetivo de 200 % de M01. El círculo de los pasos crece con el texto.

## Pendiente para cerrar M02

- Recorrido Android (TC01/TC02) en emulador 360 dp API 24 y Pixel 8 API 36: hace falta instalar las Android SDK Command-line Tools.
- iOS 16.4 (la versión mínima): no hay runtime instalado; el SE se probó en iOS 18.3.
- Review Standards/Spec y aprobación humana. Completitud actual: 1/3 AC en PASS completo (AC03); AC01 y AC02 pasan en iOS y quedan BLOCKED en Android. No se alcanza el 97 %.

# Evidencia — M05 Iniciar sesión como operador autorizado

Ticket: [#151](https://github.com/luisjrez/Tappy/issues/151) · Historia: [MW2 #141](https://github.com/luisjrez/Tappy/issues/141) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** (no existía acceso en la app). El antes/después de Bienvenida, que suma el botón «Iniciar sesión», está en las capturas de M02 y de esta entrega.
- Base: rama M04 (PR #178). Fecha: 2026-12-08.
- Backend: la API FastAPI real de esta rama, con proveedor **simulado** y `TAPPY_ENVIRONMENT=local`, levantada en `127.0.0.1:8010` sobre un Postgres **aislado y desechable** (`postgres:18.6-alpine`, puerto 5492). Nunca se usó la base de desarrollo del usuario ni pey.
- Datos sintéticos: `admin.demo@tappy.example` (admin), `operadora.demo@tappy.example` (operador activo) y `operador.inactivo.demo@tappy.example` (operador desactivado). Las contraseñas sintéticas no se guardan en el repositorio.
- Dispositivos: iPhone 16 Pro (iOS 26.5) y Pixel 9 Pro XL (API 36), con builds de desarrollo apuntando a `http://localhost:8010` (en Android con `adb reverse`).

## Diseño

- `src/api/http.ts`: cliente mínimo. Agrega `X-Request-ID`, el bearer y la clave de idempotencia cuando aplican, y traduce cada estado del contrato (401, 403, 404, 409, 422 con campos, 429 con `retry_after_seconds`, 502, 500 con `reference`, red caída) a un tipo de error sin detalles crudos.
- `src/api/auth.ts`: `login`, `fetchIdentity` y `logout`. Las respuestas se validan con guardas; una respuesta fuera del contrato se trata como error y nunca se confía en ella.
- `src/domain/access.ts`: solo un `operator` con estado `active` pasa. Un admin nunca se trata como operador.
- `src/features/auth/sign-in.ts`: login → `/auth/me` → regla de acceso. Si se niega el acceso, **revoca la sesión recién emitida** (`POST /auth/logout`).
- Pantalla de login: el error general es un `alert` con región viva, los errores de campo van junto a su campo, la contraseña se borra tras cada intento, el correo se conserva y el envío queda deshabilitado mientras falte un dato o haya uno en curso. La contraseña solo vive en el estado del formulario: no se persiste ni se registra en logs.
- La sesión se guarda en memoria (`SessionProvider`). La persistencia segura corresponde a M06.
- El entorno de la app se lee de las variables `EXPO_PUBLIC_*` incrustadas en el bundle. `app.config.ts` solo valida, porque la configuración nativa embebida no cambia sin recompilar.

## Red / Green

- Red por aserción: cliente HTTP 5/5, auth API + acceso 7/7, mensajes 6/6, flujo de ingreso 3/3 (y 1 al añadir la revocación), pantalla 7/7, botón de Bienvenida 1/1.
- Green: `npm run verify` → formato, lint y tsc limpios; **95/95** pruebas tras el último cambio.

## Trazabilidad

| UC → AC → TC | Prueba automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M05-UC01 → AC01 → TC01 | `sign-in.test.ts` (sesión e identidad del servidor; la contraseña no aparece en el resultado); `login.test.tsx` «lets an active operator in…» | iOS y Android: `operadora.demo` entra a Inicio con su correo confirmado por `/auth/me`. Ningún log del backend ni de Metro contiene las contraseñas (0 coincidencias) | **PASS** |
| M05-UC02 → AC02 → TC02 | `access.test.ts`; `sign-in.test.ts` (admin negado y sesión revocada); `login.test.tsx` «keeps the form and explains why an admin cannot charge» | iOS y Android: contraseña incorrecta e identidad inactiva → «Correo o contraseña incorrectos.» (el backend responde 401 idéntico); admin → mensaje de cuenta sin acceso, y el backend registra `login 200 → me 200 → logout 204` | **PASS** |
| M05-UC03 → AC03 → TC03 | `http.test.ts`; `login-feedback.test.ts`; `login.test.tsx` (red, 422 por campo, 500 con referencia, envío bloqueado sin datos) | Android sin ruta al backend → mensaje recuperable, el correo se conserva; al restablecer, entra sin reescribirlo | **PASS** |

## Capturas

| Plataforma | Caso | Captura |
| --- | --- | --- |
| iOS | Bienvenida con «Iniciar sesión» | [ios-welcome.png](M05/ios-welcome.png) |
| iOS | Formulario vacío | [ios-login-empty.png](M05/ios-login-empty.png) |
| iOS | Contraseña incorrecta / inactivo | [ios-login-wrong-password.png](M05/ios-login-wrong-password.png), [ios-login-inactive.png](M05/ios-login-inactive.png) |
| iOS | Admin negado (el botón queda visible sobre el teclado) | [ios-login-admin.png](M05/ios-login-admin.png), [ios-login-admin-keyboard.png](M05/ios-login-admin-keyboard.png) |
| iOS | Operador en Inicio | [ios-login-operator-home.png](M05/ios-login-operator-home.png) |
| Android | Contraseña incorrecta / admin / operador | [android-login-wrong-password.png](M05/android-login-wrong-password.png), [android-login-admin.png](M05/android-login-admin.png), [android-login-operator-home.png](M05/android-login-operator-home.png) |
| Android | Sin red y recuperación | [android-login-network.png](M05/android-login-network.png), [android-login-network-recovered.png](M05/android-login-network-recovered.png) |

## Hallazgos corregidos durante la verificación

1. En iOS, `KeyboardAvoidingView` no compensaba la altura del encabezado y el teclado tapaba «Entrar». Se cambió por `automaticallyAdjustKeyboardInsets` en el `ScrollView`.
2. El entorno se leía de la configuración nativa embebida, que no cambia sin recompilar. Ahora se lee de las variables incrustadas en el bundle.
3. Un admin negado dejaba viva su sesión recién emitida. Ahora se revoca.

## Notas

- Tras entrar, iOS ofrece guardar la contraseña en su propio gestor. Es una función del sistema, controlada por el usuario; la app no guarda la contraseña.
- Un 500 real no se puede provocar desde la UI sin alterar el backend. El caso queda cubierto por las pruebas automatizadas con la forma del ejemplo `error-internal.json`.
- Completitud: 3/3 AC en PASS (100 %).

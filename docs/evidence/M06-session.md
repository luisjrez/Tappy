# Evidencia — M06 Restaurar, renovar y cerrar sesión sin filtrar datos

Ticket: [#152](https://github.com/luisjrez/Tappy/issues/152) · Historia: [MW2 #141](https://github.com/luisjrez/Tappy/issues/141) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** (antes, la sesión vivía solo en memoria). La Bienvenida suma el aviso de salida.
- Base: rama M05 (PR #179). Fecha: 2026-12-08.
- Backend: el mismo entorno aislado de M05 (Postgres desechable en 5492, API en 8010, proveedor simulado), con `TAPPY_ACCESS_TOKEN_TTL_SECONDS=60` (el mínimo permitido) para provocar una renovación real.
- Identidades sintéticas: `operadora.demo@tappy.example` (A) y `operador.b.demo@tappy.example` (B), más el admin para desactivar a B.
- Dispositivos: iPhone 16 Pro (iOS 26.5) y Pixel 9 Pro XL (API 36).

## Diseño

- `session-manager.ts`, independiente de la UI y del almacenamiento:
  - `restore` solo devuelve `signed_in` después de que `/auth/me` confirme a un operador activo. Sin red devuelve `unverified`: conserva la sesión para reintentar, pero no la muestra.
  - `accessToken` renueva **una sola vez** aunque haya llamadas simultáneas (promesa compartida) y guarda el par rotado.
  - Una renovación rechazada exige volver a iniciar sesión y no reintenta en bucle.
  - Un dato guardado que no tiene forma de sesión se descarta.
  - `signOut` revoca en el servidor si puede (`revoked`) y, sin red, borra localmente y lo dice (`local_only`).
- `secure-session-storage.ts`: Keychain (iOS) y Keystore (Android) mediante `expo-secure-store`, una clave por entorno (`tappy.session.<entorno>`) y `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`, es decir, sin sincronizar con iCloud ni migrar a otro equipo.
- `SessionProvider` expone `restoring | signed_in | signed_out | unverified`.
  - La entrada muestra un indicador mientras verifica, una pantalla «No pudimos comprobar tu sesión» con «Reintentar» y «Entrar con otra cuenta», o Bienvenida con el aviso de salida.
  - Inicio redirige si no hay sesión verificada.
  - Al salir se limpia la navegación (`dismissAll` + `replace('/')`).

## Red / Green

- Red por aserción: manager 11/11, almacenamiento seguro 2/2, flujo de UI 5/5.
- Green: 113/113 en Node 22.18 (la versión de CI), con tsc y lint limpios.

## Trazabilidad

| UC → AC → TC | Prueba automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M06-UC01 → AC01 → TC01 | `session-manager.test.ts` (restaura solo tras `/auth/me`; sin red → `unverified`); `session-flow.test.tsx` (indicador mientras verifica, sin datos del operador; reintento); `secure-session-storage.test.ts` | iOS: al relanzar se restaura con `GET /auth/me 200` ([ios-restored-home.png](M06/ios-restored-home.png)). La sesión está en el Keychain (1 entrada de Tappy) y **0** archivos del contenedor la contienen en texto plano (se excluye el bundle JS de desarrollo, que es código). Android: `SecureStore.xml` guarda `key_v1-tappy.session.development` cifrada; **0** coincidencias en texto plano | **PASS** |
| M06-UC02 → AC02 → TC02 | «shares one renewal between simultaneous requests» (3 llamadas → 1 `/auth/refresh`); renovación rechazada sin bucle; sesión vencida olvidada sin llamar al servidor | iOS tras 75 s (token de 60 s): `POST /auth/refresh 200` → `GET /auth/me 200` y vuelve a Inicio ([ios-renewed-home.png](M06/ios-renewed-home.png)). Android, operador B desactivado por el admin mientras tenía sesión: al reabrir, `GET /auth/me 401` → sesión olvidada y Bienvenida ([android-revoked-operator-signed-out.png](M06/android-revoked-operator-signed-out.png)) | **PASS** |
| M06-UC03 → AC03 → TC03 | `session-flow.test.tsx`: salida en línea, salida sin red, A → B sin rastro de A | iOS: «Cerrar sesión» → `POST /auth/logout 204` y «Cerraste sesión.» ([ios-signed-out-revoked.png](M06/ios-signed-out-revoked.png)); luego B entra y solo ve a B ([ios-operator-b-home.png](M06/ios-operator-b-home.png)). Android sin ruta al backend: aviso de salida local, **0** llamadas a `/auth/logout`, y al relanzar no se restaura ([android-signed-out-local-only.png](M06/android-signed-out-local-only.png)) | **PASS** |

## Notas

- Todavía no hay cachés de cobros ni borradores, que llegan con MW3/MW4. La limpieza al cambiar de identidad cubre hoy la sesión guardada, el estado en memoria y la navegación. Los tickets que agreguen datos del operador deberán engancharse a `signOut`.
- Completitud: 3/3 AC en PASS (100 %).

# Evidencia — M22 Recuperación de contraseña desde la app

Ticket: [#168](https://github.com/luisjrez/Tappy/issues/168) · Historia: [MW7 #146](https://github.com/luisjrez/Tappy/issues/146) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** para las pantallas nuevas («Recupera tu acceso» y «Crea una contraseña nueva»). El login suma «Olvidé mi contraseña»; antes no ofrecía recuperación ([antes: M19](M19-integrated-journey.md), [después](M22/ios-01-login-link.png)).
- Aprobación: el responsable de producto aprobó M22 dentro de MW7 y, el 2026-12-09, eligió **la web como respaldo**:
  - la app pide el enlace desde su propia pantalla;
  - `tappy://password-reset#token=…` abre la pantalla de la app, que confirma con `/auth/password-reset/confirm`;
  - el enlace https del correo sigue abriendo la página web del backend;
  - los universal links esperan la firma de M20.
- Alcance de plataformas: por decisión del responsable (2026-12-09), la verificación manual de esta ronda es **solo iOS** para liberar memoria y CPU. Android queda NOT_RUN en lo manual.
- Base: `main` en `f906223`. Fecha: 2026-12-09.
- Datos:
  - backend aislado (`:8010`, Postgres `tappy-mobile-dev-db`);
  - Mailpit propio `tappy-mobile-mailpit` (SMTP `127.0.0.1:1025`, UI `:18025`);
  - cuentas sintéticas `operador.e.demo@tappy.example` (existente) y `nadie.demo@tappy.example` (desconocida).
  - Ningún token ni contraseña real se registró; el token solo vivió en un archivo temporal privado, borrado al terminar.
- Dispositivo: iPhone 16 Pro (iOS 26.5), build Debug «Tappy Dev» con Metro.

## Diseño

- `src/api/password-reset.ts`:
  - `requestPasswordReset` manda solo `{email}`; cualquier 2xx es «enviado» y la app no distingue cuentas.
  - `confirmPasswordReset` manda `{token, new_password}`. Resultados: 204 → listo; 400 → enlace no válido, vencido o reutilizado; 422 → política; sin red; otro → no disponible.
- `src/domain/reset-link.ts` acepta solo `tappy://password-reset#token=…` con 1–256 caracteres `[A-Za-z0-9_-]` (alfabeto de `secrets.token_urlsafe`).
  - Se rechazan: un token en la query, otra ruta, otro esquema, un destino web externo, caracteres manipulados, vacío o demasiado largo.
  - Los parámetros extra del fragmento (por ejemplo `next=https://…`) se ignoran: la app nunca redirige a destinos externos.
- Pantallas:
  - `ForgotPasswordScreen` muestra siempre el mismo aviso y no repite el correo. Si falla la red, conserva el correo para reintentar.
  - `PasswordResetScreen`:
    - comprueba en el teléfono que la confirmación coincida, sin llamar al servidor;
    - un 422 deja el enlace utilizable;
    - un 400 lleva a «Este enlace no es válido» con «Pedir otro enlace»;
    - si no hay red, dice que la contraseña no cambió.
    - Al terminar, borra la sesión local (`signOut`), porque el servidor revoca todas las sesiones, y lleva a «Entrar». No inicia sesión sola.
- Ruta `/password-reset`: lee la URL con `useLinkingURL()` y pasa el token como `key`, así un enlace nuevo reinicia la pantalla.
- Ruta `/forgot-password`: se abre desde el login.
- Stories `Acceso/Recuperar contraseña`: enlace solicitado, enlace no válido y contraseña actualizada. Ticket M22; diseño Pen F6JGRG · Flujo 00 · Primer uso (Fpyt2). No hay un frame propio de recuperación: se siguen el login y la tipografía de acceso.

## Red / Green

- Red: `./password-reset`, `./reset-link`, `./forgot-password-screen` y `./password-reset-screen` no existían.
- Green:
  - API: 5 pruebas;
  - enlace: 10 casos;
  - pantallas: 10 pruebas (`password-recovery.test.tsx`);
  - **353/353** en Node 22.18. `npm run verify` (stories, Prettier, lint, tsc, Jest, herramienta visual) sale limpio.
- Revisión Standards/Spec. Lo que se corrigió, cada punto visto en rojo primero (3 pruebas):
  - un correo que el servidor rechaza por formato (422) pide «Escribe tu correo completo» en vez de «intenta en unos minutos»;
  - si el teléfono no logra borrar su sesión local después del cambio, la pantalla igual confirma «Contraseña actualizada» (antes quedaba en «Guardando…»);
  - un solo contenedor de pantalla en `PasswordResetScreen`;
  - mensajes tipados contra los tipos de falla;
  - orden de imports del catálogo.
  - Tras las correcciones: **356/356**, `npm run verify` limpio.

## Trazabilidad

| UC → AC → TC | Automatizada | Manual iOS | Resultado |
| --- | --- | --- | --- |
| M22-UC01 → AC01 → TC01 | `password-reset.test.ts`: solo se manda el correo y la falla de red. `password-recovery.test.tsx`: «answers the same for an existing account / an unknown account without repeating the address»; «keeps the address when the request cannot leave the phone»; «opens recovery from the login screen» | Login → «Olvidé mi contraseña» ([1](M22/ios-01-login-link.png), [2](M22/ios-02-forgot-form.png)). Correo desconocido y existente: la misma pantalla ([desconocido](M22/ios-03-sent-unknown.png), [existente](M22/ios-04-sent-known.png)); 0 bytes distintos debajo de la barra de estado. Ambos 202. Mailpit recibió **un** correo, solo para la cuenta existente. El log del backend no contiene ninguno de los dos correos ni el token ([respuestas](M22/backend-responses.txt)). Los límites por correo/IP son silenciosos y ya los prueba el backend (B, H2) | **PASS** en iOS. Android manual NOT_RUN por decisión |
| M22-UC02 → AC02 → TC02 | `reset-link.test.ts`: 10 casos de enlace. Pantallas: «refuses a missing or tampered link without calling the server»; «asks again when the confirmation does not match…»; «changes the password, signs out of this phone and sends the operator to login»; «explains an expired, reused or rejected link…»; «keeps the link usable when the password does not meet the policy»; «says the password did not change when the phone is offline» | Enlace de Mailpit abierto como `tappy://password-reset#token=…` → formulario ([5](M22/ios-05-reset-form.png)). Contraseñas distintas → aviso, sin llamada ([6](M22/ios-06-mismatch.png)). `corta12` → 422 y aviso de política ([7](M22/ios-07-policy.png)). Frase válida → 204, «Contraseña actualizada» ([8](M22/ios-08-done.png)). La sesión abierta antes en «otro teléfono» da 401; la contraseña vieja da 401 y la nueva 200. El mismo enlace otra vez → 400, «Este enlace no es válido» ([9](M22/ios-09-reused-link.png)). Token con `<script>` y token en query → «no válido», sin llamadas nuevas a `/confirm` (4 → 4) ([10](M22/ios-10-tampered-link.png), [11](M22/ios-11-query-token.png)). Entrar con la contraseña nueva ([12](M22/ios-12-new-password-login.png)). La página web de respaldo `GET /password-reset` responde 200 HTML | **PASS** en iOS. Android manual NOT_RUN por decisión |
| M22-UC03 → AC03 → TC03 | No aplica | Requiere #113 (entrega real a un buzón controlado). Mailpit es un simulador de correo y no acredita entrega real | **BLOCKED** (#113) |

## Reproducción

1. Levantar el entorno de M19 (`apps/mobile/e2e/README.md`) y un Mailpit propio: `docker run -d --name tappy-mobile-mailpit -p 127.0.0.1:1025:1025 -p 127.0.0.1:18025:8025 axllent/mailpit:v1.33.0`.
2. En la app: Entrar → «Olvidé mi contraseña» (`login-forgot`) → `forgot-email` → `forgot-submit`.
3. `python -m tappy.notifications deliver` con el entorno del backend aislado; tomar el enlace de Mailpit y cambiar `http://127.0.0.1:8010/password-reset#token=` por `tappy://password-reset#token=`.
4. Abrir el enlace en el simulador; `reset-password`, `reset-confirmation`, `reset-submit`.
5. Al final, volver a la contraseña original de la cuenta sintética con el mismo flujo; se hizo y el login con la contraseña original dio 200.

## Notas

- Integración con M26 (#198): en la demostración guiada, el login no ofrece «Olvidé mi contraseña» porque el servidor demo no recupera contraseñas. Test `demo-mode.test.tsx` → «guides the sign in with the published demo account» comprueba que `login-forgot` no aparece. `npm run verify` sobre M26: 388/388.

- **Límite de AC02 hasta M20:** el correo trae el enlace https del backend (`TAPPY_PUBLIC_BASE_URL/password-reset#token=…`), que abre la página web de respaldo, como se decidió. La pantalla de la app se alcanza con `tappy://password-reset#token=…`; en esta corrida ese enlace se armó a mano desde el de Mailpit. Que el correo abra la app directo requiere universal links firmados (M20).
- El mínimo de 12 caracteres del texto de ayuda coincide con `password_min_length` por defecto del backend (`TAPPY_PASSWORD_MIN_LENGTH=12`). La regla la decide el servidor: un 422 siempre muestra el aviso de política.

- Simulator con dos apps que registran `tappy://`: se desinstaló «Tappy Demo» (M26) para que el enlace abriera «Tappy Dev». Las builds de Prueba/Demo comparten esquema; en un teléfono con varias builds iOS decide cuál abre.
- `main` aún no incluye el arreglo de M26 que carga el catálogo de forma diferida. La build Debug sin Storybook falla al arrancar por eso (también en `main`). Para esta evidencia se aplicó ese mismo arreglo solo en local, sin commit: `src/app/catalog/[story].tsx` idéntico al de `t3/m26-demo-mode` en `cc0b624`. Lo demás corresponde a `a845b92`. Llega a `main` con #198.
- Reabrir el mismo enlace sobre una pantalla ya terminada conserva «Contraseña actualizada»: la ruta sigue montada con el mismo token. Desde una pantalla nueva, el enlace reutilizado da 400 y se explica.
- «Cierra la sesión de este teléfono» se prueba de forma automatizada (`storage.value` queda vacío). En la corrida manual la app ya estaba sin sesión, porque la recuperación se pide desde el login.
- Una simulación no demuestra entrega real de correo ni integración bancaria.

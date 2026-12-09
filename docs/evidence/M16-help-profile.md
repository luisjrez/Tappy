# Evidencia — M16 Ofrecer ayuda, perfil mínimo y contacto útil

Ticket: [#162](https://github.com/luisjrez/Tappy/issues/162) · Historia: [MW2 #141](https://github.com/luisjrez/Tappy/issues/141) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **antes/después** sobre Ayuda (pestaña de M15 con el contenido de M04) y el cierre de sesión (botón al final de Inicio, M06). Perfil nuevo.
- Base: rama M15 (PR #189). Fecha: 2026-12-08.
- Datos sintéticos del backend aislado; operadora `operadora.demo@tappy.example`, comercio «Panadería Aurora Demo».
- Dispositivos: iPhone 16 Pro (iOS 26.5) y Pixel 9 Pro XL (API 36), tema claro, texto normal.

## Cambios

- **Ayuda** (diseño `bUwl0`): «Temas frecuentes» como lista agrupada con respuesta desplegable (`accessibilityState.expanded`): qué es CoDi y bancos compatibles, a dónde llega el dinero, cómo saber que un pago llegó, pendientes, rechazos y qué pasa sin conexión. El texto vive en la app; no hace solicitudes. Sin búsqueda (M01).
- La misma lista se agrega a la ayuda pública (`/help`) y la pantalla «No pudimos comprobar tu sesión» suma «Ver ayuda», así que el texto básico está disponible sin red y antes de verificar la sesión.
- **Perfil** (diseño `ENMkn`), desde el avatar con iniciales en Inicio: comercio, correo y rol, cuenta que recibe enmascarada (solo lectura), tamaño de texto (sigue el ajuste del teléfono), Ayuda, estado de términos y privacidad, y «Cerrar sesión» al final en rojo. **Antes:** «Cerrar sesión» era un botón al final de Inicio. **Después:** vive en Perfil; Inicio muestra el avatar.
- Contacto, términos y privacidad: **no hay destinos aprobados** ([MOBILE_M01_CONSOLIDATION §4](../planning/MOBILE_M01_CONSOLIDATION.md) los deja pendientes del dueño del producto). La app lo dice («Aún no hay un canal de soporte publicado…», «Los términos y el aviso de privacidad aún no están publicados») y no muestra correos, teléfonos ni enlaces inventados.
- Las filas de lista llevan etiqueta accesible explícita; los iconos no se anuncian.
- **Corrección de sesión:** al cerrar sesión con consultas montadas (Perfil sobre Inicio), `queryClient.clear()` las hacía consultar sin token y el aviso «Cerraste sesión» se reemplazaba por «Tu sesión terminó». Ahora, una vez cerrada la sesión, un vencimiento posterior no pisa el motivo.

## Red / Green

- Red por aserción: Ayuda 7/7 y Perfil 2/2 (componentes vacíos); ayuda sin red desde sesión sin verificar 1/1; el cierre desde Perfil falló con «Tu sesión terminó» hasta corregir la sesión.
- Green: `npm run verify` (Node 22.18) con exit 0, 253 pruebas.

## Trazabilidad

| UC → AC → TC | Automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M16-UC01 → AC01 → TC01 | `support.test.tsx`: cada tema se despliega con su texto y la única solicitud es `/auth/me` de la sesión; `session-flow.test.tsx` «keeps local help reachable while the session cannot be verified offline» | iOS: pestaña Ayuda ([ios-support.png](M16/ios-support.png)) y «Un pago sigue pendiente» desplegado ([ios-support-pending.png](M16/ios-support-pending.png)). Android **sin acceso al backend** (`adb reverse` retirado): «No pudimos comprobar tu sesión» con «Ver ayuda» ([android-offline-unverified.png](M16/android-offline-unverified.png)) → ayuda local con «Me quedé sin conexión» desplegado ([android-offline-help.png](M16/android-offline-help.png)) | **PASS** |
| M16-UC02 → AC02 → TC02 | `profile.test.tsx` «shows who is signed in and the merchant receiver as read-only data» (sin Editar, Cambiar cuenta ni Crear cuenta); «opens from the avatar on Home and signs out from the profile»; pruebas de M06 actualizadas al nuevo camino | iOS: avatar «PA» en Inicio ([ios-home-avatar.png](M16/ios-home-avatar.png)) → Perfil con «operadora.demo@tappy.example · Operador» y «Panadería Aurora Demo SA de CV · ···· 0012» ([ios-profile.png](M16/ios-profile.png)). Android: Perfil ([android-profile.png](M16/android-profile.png)) → Cerrar sesión → Bienvenida con «Cerraste sesión.»; backend `POST /auth/logout 204` ([android-signed-out.png](M16/android-signed-out.png)) | **PASS** |
| M16-UC03 → AC03 → TC03 | «does not invent a support channel while none is approved» (sin `@`, `wa.me` ni `http`; `Linking.openURL` nunca se llama); Perfil muestra términos/privacidad como no publicados | iOS y Android: Contacto y Términos muestran el estado pendiente, sin destinos. No hay canal atendido ni textos legales aprobados para abrir | **BLOCKED** — falta contenido del dueño del producto |

## Notas

- AC03 queda **BLOCKED**: el ticket exige destinos reales y atendidos; sin ellos la entrega operativa está bloqueada y no se sustituye con datos inventados. Cuando existan, se agregan como filas «Escribir a soporte» y «Términos y privacidad» que abren el destino aprobado.
- Al verificar se descubrió que Metro con `CI=1` no observa archivos y servía un bundle anterior. Con Metro reiniciado sin `CI=1`, el jalar para actualizar del Resumen (M14) sí dispara una nueva consulta en iOS (`GET …/summary?period=day`, 12 → 13 en el registro del backend).
- Completitud: 2/3 AC en PASS; AC03 BLOCKED. No cumple el umbral de salida hasta resolver AC03.

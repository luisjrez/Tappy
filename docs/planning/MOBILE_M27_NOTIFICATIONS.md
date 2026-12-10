# M27 — Avisos y preferencias: propuesta antes de implementar

Ticket: [M27 #173](https://github.com/luisjrez/Tappy/issues/173) · Historia: [MW7 #146](https://github.com/luisjrez/Tappy/issues/146) · Fecha: 2026-12-08. Alcance **adicional**: no bloquea el núcleo. Este documento no implementa push ni contrata servicios. Estado: **propuesta aprobada** por el responsable de producto el 2026-12-09 (aprobación de M27, sin implementación ni contratación). TDD **No aplica**: entrega documental.

Referencia de diseño: Flujo 05 (`I1kEiK`), pantallas `i5teZ`, `vXrLa` y `fzR5o`, excluidas del núcleo en la [consolidación M01](MOBILE_M01_CONSOLIDATION.md).

## 1. Brechas frente al backend actual (M27-TC01)

Revisado contra `apps/backend/contracts/api/openapi.json` en `28b0467` y de nuevo en `c4a4241` (2026-12-09): siguen sin existir rutas de dispositivos, bandeja ni preferencias.

| Necesidad | Estado actual | Contrato faltante |
| --- | --- | --- |
| Registrar el dispositivo para push | No existe | `PUT /devices/{installation_id}` con token Expo/APNs/FCM, plataforma, versión de app y operador autenticado |
| Revocar el dispositivo | No existe | `DELETE /devices/{installation_id}`. También se revoca al cerrar sesión, al desactivar al operador (B08) y cuando el proveedor responde `DeviceNotRegistered` |
| Eventos que disparan avisos | Hoy el webhook pey confirma ventas, pero ningún evento sale hacia el cliente. Sí existe un outbox de **correo** (`tappy.notifications.outbox`: cuerpo sellado, reintentos con espera exponencial), que sirve de patrón | Cola de salida (outbox) en la misma transacción que la verificación del pago, para no avisar de pagos que no se confirmaron |
| Bandeja de avisos (pantalla `i5teZ`) | No existe | `GET /notifications` paginado, por comercio y operador, y `POST /notifications/read` |
| Preferencias (pantalla `fzR5o`) | No existe | `GET`/`PUT /me/notification-preferences` por operador |
| Resumen semanal programado | No existe | Trabajo programado por zona `TAPPY_TIMEZONE` |

Eventos autorizados en la propuesta, todos posteriores a la verificación del servidor:

| Evento | Origen | Texto permitido |
| --- | --- | --- |
| Pago recibido | Venta pasa a `paid` | Monto y referencia corta. Sin nombre del pagador, cuenta ni clave de rastreo |
| Venta en revisión | Venta pasa a `review` | «Un cobro necesita revisión», sin detalle de la incidencia |
| Solicitud por vencer / vencida | Intento QR próximo a `expires_at` o `expired` | Monto y hora |
| Resumen semanal | Programado | Monto recibido de la semana |

Tratamiento de datos: el token de push es un dato personal del dispositivo. Se guarda ligado al operador, se borra al revocar y nunca se registra en logs completo. El contenido visible en la pantalla bloqueada se limita a lo de la tabla anterior. Hace falta actualizar el aviso de privacidad (decisión abierta de M01 §4).

## 2. Escenarios y reglas de aceptación (M27-TC02)

Regla central: **un push nunca confirma un pago**. Tocar el aviso abre la app, que consulta `GET /sales/{id}` y muestra lo que diga el backend. Un aviso puede perderse, retrasarse o llegar duplicado, y la app sigue siendo correcta.

| Escenario | Comportamiento esperado |
| --- | --- |
| App en primer plano | Se muestra un aviso discreto dentro de la app y la pantalla activa vuelve a consultar la venta |
| App en segundo plano o cerrada | El sistema muestra el aviso. Al abrirlo, la app consulta la venta antes de mostrar «Pago recibido» |
| Permiso denegado | La app funciona igual. Perfil explica cómo activarlo en Ajustes, sin pedirlo de nuevo en cada apertura |
| Varios dispositivos del mismo operador | Cada uno se registra por separado; todos reciben el aviso; leer en uno marca como leído en la bandeja del servidor |
| Varios operadores del mismo comercio | Cada operador recibe avisos solo de comercios a los que pertenece (el mismo control de pertenencia que el backend aplica a las ventas) |
| Aviso duplicado | Clave de deduplicación por evento (`event_id`): el servidor no lo envía dos veces y la app ignora los repetidos |
| Aviso perdido | No hay entrega garantizada. Historial, Inicio y la bandeja muestran el estado real al abrir la app |
| Sesión cerrada u operador desactivado | El dispositivo se revoca y deja de recibir avisos |
| Entorno de prueba | El aviso lleva «Prueba» y nunca se mezcla con un entorno operativo |

## 3. Propuesta técnica y costes (M27-TC03)

| Tema | Propuesta | Verificación |
| --- | --- | --- |
| Envío | Servicio de push de Expo (`expo-notifications` en la app, envío desde el backend por HTTP) | Sin coste por envío; límite de 600 avisos por segundo y proyecto; sin SLA ([FAQ de Expo](https://docs.expo.dev/push-notifications/faq/), [envío](https://docs.expo.dev/push-notifications/sending-notifications)) |
| Credenciales | APNs (cuenta Apple Developer) y FCM (proyecto Firebase) administradas por EAS | Requieren las cuentas pendientes de M01 §4 |
| Alternativa | APNs/FCM directos desde el backend | Más control y más trabajo; solo si Expo deja de servir |
| Reintentos | Lectura de recibos de Expo; `DeviceNotRegistered` revoca el dispositivo | — |

El volumen esperado de un comercio pequeño queda muy por debajo del límite. No se contrata nada en este ticket.

## 4. Desglose propuesto en tickets futuros

Creados en GitHub tras la aprobación, con etiqueta `ready-for-human`: ninguno se implementa hasta que el responsable lo pase a `ready-for-agent`. Cada uno tiene UC/AC/TC obligatorios en NOT_RUN.

| Propuesta | Contenido | Depende de |
| --- | --- | --- |
| [#202](https://github.com/luisjrez/Tappy/issues/202) B-N1 Registro y revocación de dispositivos | Tabla, endpoints, revocación al cerrar sesión o desactivar | B06, B08 |
| [#203](https://github.com/luisjrez/Tappy/issues/203) B-N2 Outbox de eventos y envío Expo | Outbox transaccional, deduplicación por `event_id`, recibos y revocación | B-N1, B19 |
| [#204](https://github.com/luisjrez/Tappy/issues/204) B-N3 Bandeja y preferencias | Endpoints de bandeja y preferencias por operador | B-N2 |
| [#205](https://github.com/luisjrez/Tappy/issues/205) M-N1 Permiso y registro en la app | Pedir permiso en el momento oportuno, registrar y revocar | B-N1, M06 |
| [#206](https://github.com/luisjrez/Tappy/issues/206) M-N2 Abrir aviso → consultar venta | Navegación al detalle con consulta obligatoria; duplicados ignorados | M-N1, M12 |
| [#207](https://github.com/luisjrez/Tappy/issues/207) M-N3 Bandeja y preferencias en Perfil | Pantallas `i5teZ`, `vXrLa`, `fzR5o` corregidas | B-N3, M16 |
| [#208](https://github.com/luisjrez/Tappy/issues/208) P-N1 Privacidad | Actualizar el aviso de privacidad con el token de push | Decisión abierta M01 §4 |

## 5. Evidencia M27-VC01

| TC | Resultado | Evidencia |
| --- | --- | --- |
| M27-TC01 | **PASS**: aprobado el 2026-12-09 | §1, revisado contra `openapi.json` en `c4a4241` |
| M27-TC02 | **PASS**: aprobado el 2026-12-09 | §2 |
| M27-TC03 | **PASS**: tickets [#202](https://github.com/luisjrez/Tappy/issues/202)–[#208](https://github.com/luisjrez/Tappy/issues/208) creados con dependencias y UC/AC/TC; nada implementado ni contratado | §3 y §4. Costes revalidados el 2026-12-09: Expo sin coste y 600 avisos/s por proyecto ([FAQ](https://docs.expo.dev/push-notifications/faq/)); FCM sin coste ([precios de Firebase](https://firebase.google.com/pricing)); APNs sin cargo aparte de la membresía Apple Developer que ya exige M20 |

El antes/después **No aplica**: es un documento nuevo y no cambia ninguna superficie existente.

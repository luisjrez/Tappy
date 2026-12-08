# M01 — Consolidación de flujos, referencia visual y alcance móvil

Ticket: [M01 #147](https://github.com/luisjrez/Tappy/issues/147) · Historia: [MW1 #140](https://github.com/luisjrez/Tappy/issues/140) · Fecha: 2026-12-08 · Base: `28b0467`.

Entregable documental: TDD de software **No aplica** (no se implementan pantallas). La verificación es revisión humana de este documento y de las referencias exportadas. Estado: **propuesta para aprobación humana**; las decisiones marcadas «Decidido» se tomaron con el usuario el 2026-12-08.

Fuentes: [tappy-design.pen](../../tappy-design.pen) (SHA-256 `174cafe0…f4fe11`), [referencias exportadas](../design/mobile/2026-12-08/README.md), [marca](../../TAPPY_BRAND_IDENTITY_SPEC.md), [contrato API](../../apps/backend/contracts/api/README.md), [plan móvil](MOBILE_TICKETS_DRAFT.md).

## 1. Inventario pantalla → node ID → ticket → decisión (M01-TC01)

Exportación PNG 1× por MCP Pen; archivo = node ID; hashes en el [manifest](../design/mobile/2026-12-08/manifest.json). Decisión: **Conservar** (se implementa como está), **Corregir** (se implementa con los cambios listados), **Excluir** (fuera de la primera entrega), **Nuevo** (requiere diseño que el Pen no tiene).

### Flujo 00 · Primer uso (`Fpyt2`)

| Pantalla | Node | Tickets | Decisión | Cambios |
| --- | --- | --- | --- | --- |
| Bienvenida | `uqqpF` | M02, M05 | Corregir | Quitar «Crear cuenta» (alta pública excluida). Acción única «Iniciar sesión» más enlace a ayuda local. |
| Bienvenida deslizando | `xrhyV` | M02 | Corregir | Copy sin «enlace» ni «aviso al celular»: en el núcleo solo QR. Las 4 tarjetas no prometen canales ni tiempos. |
| Datos del negocio | `XEVzA` | — | Excluir | El comercio lo crea un admin (back office). Se conserva solo el patrón de campo con etiqueta fija y botón 64 px. |
| Conectar cuenta | `nQAtZ` | — | Excluir | La conexión bancaria de autoservicio queda excluida; el receptor lo prepara un admin. El copy «Tappy no guarda tu dinero» se reutiliza en ayuda. |
| Listo | `cPkoS` | M07 | Corregir | Se convierte en «Comercio y receptor» de solo lectura: nombre, beneficiario, cuenta enmascarada, `can_issue` / `blocked_reason`. Sin giro ni celular (no están en el contrato). |

### Flujo 01 · Cobrar con CoDi (`w2PG1`)

| Pantalla | Node | Tickets | Decisión | Cambios |
| --- | --- | --- | --- | --- |
| Inicio | `sNbJ1` | M15, M14 | Corregir | «Cobrado hoy» → «Recibido hoy» con `received_amount_cents` del resumen diario; «8 pagos confirmados» → recepciones/ventas cubiertas. «Pagos pendientes» = ventas `open`. Filas solo QR. |
| Nuevo cobro | `dxLYq` | M08 | Corregir | El monto se captura en centavos enteros (tecla «.» limitada a 2 decimales); validar `1..TAPPY_SALE_MAX_AMOUNT_CENTS`. Concepto opcional. Añadir paso de revisión (Nuevo). |
| Elige cómo cobrar | `xKUeP` | M09 | Corregir | En el núcleo se va directo al QR; la lista de canales no se muestra. Celular/enlace solo con M24/M25; NFC eliminado. |
| Esperando pago | `d74BU` | M09, M10 | Corregir | Vencimiento desde `expires_at`. Copy «Entrega el pedido al ver «Pago recibido»» se conserva. Estados `creating`/`reconciling` requieren diseño (Nuevo). |
| Cambiar método | `w4V6v` | — | Excluir | Sin otros canales en el núcleo. «Cancelar solicitud» no existe en el contrato: no se promete cancelación bancaria. |
| Pago recibido | `N0Qhon` | M09, M12 | Corregir | Solo con `sale.status = paid`. «Compartir comprobante» pasa a M23 (adicional). Clave de rastreo = `provider_transaction_id` si existe. |
| Solicitud vencida | `HCyuX` | M11 | Corregir | «Cobrar de nuevo» crea un **nuevo intento de la misma venta** (`POST /sales/{id}/attempts`, nueva `Idempotency-Key`) solo cuando `next_action = new_attempt`; si `late_payment_possible`, avisar antes. |

### Flujo 02 · Historial y comprobantes (`XARqC`)

| Pantalla | Node | Tickets | Decisión | Cambios |
| --- | --- | --- | --- | --- |
| Historial | `PBvYy` | M13 | Corregir | Paginación por `next_cursor`; total diario = recibido, no suma de filas. La búsqueda libre no está en el contrato: se excluye. Filtros = `status` + rango de fechas. |
| Filtrar | `rodSe` | M13 | Corregir | Opciones `open` / `paid` / `review` + fechas. Menú nativo en iOS; en Android, menú/hoja Material equivalente. |
| Pago confirmado | `SNREi` | M12 | Conservar | Menú «•••» limitado a copiar referencia y ayuda. |
| Solicitud pendiente | `gfLAe` | M12 | Corregir | Se muestra como venta `open` con intento QR; «Reenviar» y «Enviada por WhatsApp» quedan con M25. |
| Más opciones | `ATSJK` | — | Excluir | Cancelar no existe en el contrato. |
| Comprobante | `sFFgq` | M23 | Excluir (núcleo) | Adicional MW7; si se aprueba, usa `GET /sales/{id}/receipt` y muestra `simulated` / `under_review`. |

### Flujo 03 · Resumen del negocio (`kVsGO`)

| Pantalla | Node | Tickets | Decisión | Cambios |
| --- | --- | --- | --- | --- |
| Resumen semanal | `wjxuh` | M14 | Corregir | «Confirmado» → «Recibido»; «Ticket promedio» y «tu mejor día» se retiran (no están en el contrato y mezclan transferencias con ventas). Mostrar ventas en revisión e incidencias abiertas. |
| Día por día | `YTaeM` | M14 | Conservar | Fuente: `days` del resumen de periodo. Es la alternativa accesible a la gráfica. |
| Resumen mensual | `fYZ42` | M14 | Corregir | Retirar «+9.8 % vs sep.» y «Cómo te pagaron» (no hay contrato de comparación ni de canales). |
| Día sin cobros | `x1TGmD` | M14 | Conservar | Copy «confirmados» → «recibidos». |

### Flujo 04 · Ayuda y estados críticos (`pEctg`)

| Pantalla | Node | Tickets | Decisión | Cambios |
| --- | --- | --- | --- | --- |
| Ayuda | `bUwl0` | M16 | Corregir | «Escribir a soporte» requiere canal de contacto definido (pendiente §4). Sin búsqueda en la primera entrega. |
| Qué es CoDi | `vIY5A` | M16, M02 | Corregir | Paso 2 solo menciona QR en el núcleo. |
| Sin conexión | `b5gsJX` | M10 | Conservar | Coincide con el contrato: nunca confirma sin verificar; «Reintentar» relee `GET /sales/{id}`. |
| Pago rechazado | `VxV3b` | M11 | Corregir | Corresponde a intento `failed` (502). No atribuir la causa al banco del cliente si `failure_code` no lo dice. «Cobrar de nuevo» igual que vencida. |

### Flujo 05 · Notificaciones y perfil (`I1kEiK`)

| Pantalla | Node | Tickets | Decisión | Cambios |
| --- | --- | --- | --- | --- |
| Notificaciones | `i5teZ` | M27 | Excluir | Sin push ni bandeja en el núcleo; M27 define alcance antes de implementar. |
| Sin notificaciones | `vXrLa` | M27 | Excluir | Ídem. |
| Perfil | `ENMkn` | M16, M06 | Corregir | Lectura mínima: identidad (`/auth/me`), comercio, receptor enmascarado, ayuda, términos y cerrar sesión. «Avisos» se retira; «Tamaño de texto» abre el ajuste del sistema. |
| Avisos | `fzR5o` | M27 | Excluir | Ídem notificaciones. |

### Referencias de sistema

| Frame | Node | Tickets | Uso |
| --- | --- | --- | --- |
| Mapa de la app | `H8ej9` | M01–M03, M15 | Navegación: tabs Inicio / Historial / Resumen / Ayuda; perfil desde avatar. |
| Design System | `t6qZh6` | M04, M17 | Componentes reutilizables y tokens claros. Base del catálogo Storybook. |

### Pantallas y estados nuevos (sin diseño en el Pen)

Cada uno se diseña en el Pen antes del ticket que lo implementa (frame nuevo en `tappy-design.pen`, nunca un archivo aparte) y se anota aquí su node ID.

| Estado | Ticket | Contrato |
| --- | --- | --- |
| Iniciar sesión (correo + contraseña, error, bloqueo por cuota) | M05 | `POST /auth/login`, 401/422/429 |
| Sesión expirada / restaurando sesión | M06 | `POST /auth/refresh` falla 401 → login |
| Cuenta desactivada / permiso retirado | M05–M07 | `status = inactive`, 403 |
| Receptor no habilitado (cobros bloqueados) | M07, M08 | `can_issue = false`, `blocked_reason`, 409 |
| Revisión del cobro antes de crear | M08 | Confirmación genera `Idempotency-Key` |
| Preparando QR | M09 | `creating` / `wait_for_qr` |
| Comprobando con el banco (incierto) | M10 | `reconciling` / `wait_for_verification` / `verify_before_retry` |
| Venta en revisión / incidencia | M12 | `sale.status = review`, `covered`, `IncidentSummary.reason` |
| Carga, vacío y error de historial | M13 | `items = []`, error con `reference` |
| Error inesperado con referencia | todos | 500 con `reference` = `X-Request-ID` |
| Entorno de prueba visible | M02, M09 | `simulated = true` en intento/recibo |
| Variantes oscuras de todas las pantallas del núcleo | M04, M17 | Tokens oscuros §2.3 |
| Adaptaciones Android (menús, back, áreas seguras) | M04, M18 | — |

### Assets y licencias

| Asset | Origen | Licencia / estado |
| --- | --- | --- |
| Inter | Google Fonts / rsms | SIL OFL 1.1: se puede embeber y distribuir con la app. |
| Iconos | Paths vectoriales dibujados en el Pen (sin icon font ni imágenes) | Obra propia; exportar como SVG a componentes nativos. |
| Ilustraciones (Pago recibido, vencida, sin conexión, rechazado, día sin cobros, sin notificaciones) | Vectores generados con pen.dev Generate dentro del Pen | Revisar los términos de pen.dev sobre la salida de Generate antes de distribuir. **Pendiente**, responsable: dueño del producto. |
| Logo, símbolo, app icon (claro/oscuro/tinted), splash | Componentes `emAfm`, `ydG9u`, `lM2fB`, `fZdbI`, `nTuxu`, `Ndgx3` | Obra propia. |
| Imágenes de `landing/screens/` | Capturas de la landing | No se usan en la app. |

Excluidos de forma explícita: **NFC / Tap to Pay** y **alta pública** (incluida la conexión bancaria de autoservicio).

## 2. Matriz de entrega (M01-TC02)

### 2.1 Plataforma — Decidido

| Tema | Decisión |
| --- | --- |
| Tecnología | Expo (React Native, TypeScript estricto) para iOS y Android, con Expo Router. |
| SDK | Expo SDK 58, la última estable según fuentes secundarias; M02 la confirma contra npm y el changelog oficial y fija versiones exactas. |
| Versiones mínimas | iOS 16.4 y Android 7.0 (API 24), las que impone el SDK. |
| Formato | Solo teléfono y orientación vertical. Tablet excluida. |
| SwiftUI | Fuera de este plan. No se cancela: el antecedente de [apps paralelas](../05-apps-paralelas.md) y PRODUCT_BASE §paridad lo conservan como frente separado sin fecha. |

### 2.2 Dispositivos de prueba obligatorios — Decidido

| Plataforma | Dispositivo | Motivo |
| --- | --- | --- |
| iOS | iPhone SE (3.ª gen.), iOS 16.4 o la mínima disponible en simulador | Pantalla pequeña, versión mínima |
| iOS | iPhone 16 Pro (402 pt), última iOS | Coincide con el ancho del Pen |
| Android | Emulador 360 dp, API 24 | Pantalla pequeña, versión mínima |
| Android | Clase Pixel 8, API 36 | Referencia actual |

### 2.3 Tema — Decidido: claro + oscuro

El Pen solo trae tokens claros. Los oscuros salen de la tabla de la [especificación de marca §7](../../TAPPY_BRAND_IDENTITY_SPEC.md). La app sigue el tema del sistema. Contraste WCAG calculado sobre esos tokens (2026-12-08):

| Par | Claro | Oscuro | Mínimo |
| --- | --- | --- | --- |
| text.primary / bg.canvas | 15.60 | 17.05 | 4.5 |
| text.secondary / bg.surface | 7.76 | 9.91 | 4.5 |
| text.secondary / bg.subtle | 7.01 | 8.55 | 4.5 |
| brand.onPrimary / brand.primary | 7.90 | 11.64 | 4.5 |
| state.success / bg.surface | 6.59 | 10.61 | 4.5 |
| state.warning / bg.surface | 6.78 | 11.32 | 4.5 |
| state.error / bg.surface | 7.06 | 9.09 | 4.5 |
| focus.ring / bg.canvas | 5.80 | 10.70 | 3 |
| border.default / bg.surface | **1.39** | **2.02** | 3 (controles) |

Hallazgo: `border.default` no llega a 3:1 en ninguno de los dos temas. Sirve para separadores decorativos, pero los bordes de campos y controles necesitan un token `border.control` con al menos 3:1 (WCAG 1.4.11), que se define en M04. Los tokens del Pen sin equivalente oscuro (`warning-bg`, `info`, `on-dark-*`, `ill-*`, `chart-*`) se derivan en M04 con la misma verificación. Las superficies verde marca se mantienen en ambos temas, con `brand.primary` claro como fondo de franja. Cada pantalla del núcleo necesita captura en los dos temas (M04, M17).

### 2.4 Texto y escala — Decidido

Inter embebida. `allowFontScaling` activo y sin alturas fijas. Se prueba con texto normal y al 200 % (iOS AX5 / Android `fontScale` máximo), con VoiceOver y TalkBack. Los montos usan cifras tabulares y pueden pasar a otra línea sin perder dígitos.

### 2.5 Distribución — Decidido

EAS internal distribution: iOS ad hoc para dispositivos registrados y APK Android, por enlace interno de EAS. Sin tiendas públicas ni OTA productivo. Requisitos externos: cuenta Apple Developer y cuenta Expo/EAS. Responsable: dueño del producto. Condición de desbloqueo de M20: tener las cuentas.

### 2.6 Entornos

`development` (API local o funnel), `preview` (build interno contra backend de prueba, proveedor simulado). `production` no se habilita en este plan. El entorno se ve dentro de la app, y `simulated = true` se marca siempre en pantalla.

## 3. Estados y acciones financieras (M01-TC03)

Regla general: la app nunca deduce un pago; solo muestra lo que el backend verificó. Toda creación lleva `Idempotency-Key`, generada al confirmar y conservada en reintentos y reinicios.

### 3.1 Intento (`next_action` → UI)

| `next_action` | Estado típico | UI | Acciones permitidas |
| --- | --- | --- | --- |
| `wait_for_qr` | `creating` | Preparando QR (Nuevo); sin QR visible | Esperar; releer venta |
| `show_qr` | `pending` | Esperando pago `d74BU` con QR y vence a las `expires_at` | Ninguna sobre el pago; volver a Inicio sin perder el cobro |
| `wait_for_verification` | `reconciling` | Comprobando con el banco (Nuevo) | Releer `GET /sales/{id}`; **nunca** nuevo intento |
| `verify_before_retry` | `reconciling` / incierto | Comprobando, con explicación | Consultar estado; sin «Cobrar de nuevo» |
| `hide_qr` | `expired` / `paid` / `failed` en transición | Ocultar QR de inmediato | Releer venta |
| `new_attempt` | `expired` / `failed` | Vencida `HCyuX` / Rechazado `VxV3b` | «Cobrar de nuevo»: nuevo intento de la misma venta |
| `none` | terminal | Según la venta (§3.2) | Nuevo cobro |
| `wait_for_request`, `wait_for_payment`, `wait_for_link`, `share_link` | celular / enlace | Fuera del núcleo | Solo con M24 / M25 |

Si llega un `next_action` desconocido, se muestra «estado desconocido» y se relee la venta; la app nunca lo trata como pagado.

### 3.2 Venta

| `status` | UI | Nota |
| --- | --- | --- |
| `open` | Pendiente (ámbar, icono + texto) | No suma a recibido |
| `paid` | Pago recibido `N0Qhon` / `SNREi` | Única vía para mostrar «Pago recibido» |
| `review` | En revisión (Nuevo) | Con `covered = true`: «Se registró una recepción exacta; está en revisión». No se marca como recibido ni se entrega como pagado |

### 3.3 Permisos

Operador: crear venta e intento y consultar su comercio. Ningún operador ni admin puede marcar una venta como recibida desde la app: no existe esa acción, y las incidencias se resuelven en el back office. 401 → refresh → login. 403 → «Tu cuenta no tiene permiso», sin reintento automático. 404 en un comercio ajeno se trata como inexistente.

## 4. Decisiones abiertas

| Tema | Ticket | Responsable | Condición de desbloqueo |
| --- | --- | --- | --- |
| Canal de contacto de soporte (correo, WhatsApp u otro) | M16 | Por asignar (dueño del producto) | Canal definido y atendido |
| Términos y aviso de privacidad para la app | M16, M20 | Por asignar (dueño del producto) | Textos aprobados y publicados |
| Licencia de ilustraciones generadas con pen.dev | M04, M17 | Por asignar (dueño del producto) | Términos revisados, o ilustraciones sustituidas |
| Cuentas Apple Developer y EAS | M20 | Por asignar (dueño del producto) | Cuentas activas con acceso del equipo |
| Cobro al celular | M24 | Por asignar | Contrato de producto y acceso real del proveedor (#112) |
| Enlace de pago | M25 | Por asignar | Decisión #119 implementada; hoy los enlaces solo existen en prueba |
| Recuperar contraseña | M22 | Por asignar | #113 resuelto |
| Avisos y preferencias | M27 | Por asignar | Alcance propio aprobado; sin promesas con la app cerrada |
| Diseño de pantallas nuevas y variantes oscuras | M04 en adelante | Diseño | Frames en el Pen con node ID anotado aquí |

## 5. Evidencia M01-VC01

| TC | Resultado | Evidencia |
| --- | --- | --- |
| M01-TC01 | Ejecutado; pendiente de aprobación humana | §1 y 32 PNG con manifest SHA-256 en `docs/design/mobile/2026-12-08/` |
| M01-TC02 | Ejecutado; decisiones del usuario del 2026-12-08 registradas | §2 |
| M01-TC03 | Ejecutado sobre `openapi.json` en `28b0467`; pendiente de aprobación humana | §3 y §4 |

Superficie existente modificada: ninguna (documento y exports nuevos), así que el antes/después **No aplica**. La aprobación de este documento no es aprobación visual de pantallas implementadas ni prueba integración bancaria.

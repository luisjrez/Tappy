# Evidencia — M18 Validar accesibilidad y adaptación en ambas plataformas

Ticket: [#164](https://github.com/luisjrez/Tappy/issues/164) · Historia: [MW5 #144](https://github.com/luisjrez/Tappy/issues/144) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **antes/después** sobre pantallas existentes (login, nuevo cobro, cobro, pestañas, perfil, iconos) y **resultado inicial** de los anuncios del lector de pantalla, que no existían.
- Base: `main` con M17 (`550f71a`). Fecha: 2026-12-09.
- Backend aislado (Postgres 5492, API 8010) con pey falso y webhooks firmados sintéticos; operadora y comercio sintéticos. Ningún dato real ni dinero real. **Una simulación no demuestra la integración bancaria real.**
- Matriz M01 §2.2: iPhone SE 3.ª gen. (iOS 18.3, la mínima disponible en el simulador), iPhone 16 Pro (iOS 26.5), emulador 360 dp API 24 (Android 7.0) y Pixel 9 Pro XL API 36.
- Escalas (M01 §2.4): texto normal (iOS `large`, Android 1.0) y 200 % (iOS AX5 `accessibility-extra-extra-extra-large`, Android `font_scale` 2.0). Temas claro y oscuro (Android 7 no tiene tema oscuro del sistema).
- Herramientas: Maestro 2.11.0 (`e2e/a11y-tour.yaml`, `e2e/keyboard.yaml`), TalkBack 16 (Android Accessibility Suite) con «Mostrar salida de voz», `uiautomator dump` y árboles de accesibilidad de agent-device. Node 22.18 (pruebas) y 24.22 (Metro).

## Cambios

- **Anuncios del estado del cobro** (`src/charge/charge-announcement.ts`): cuando el estado cambia con la pantalla abierta, el lector anuncia el nuevo estado. «Pago recibido: 300 pesos con 10 centavos. Ya puedes entregar el pedido.» solo se dice en `received`. «Comprobando» y los estados inciertos advierten «No cobres de nuevo ni entregues el pedido todavía». El primer estado al abrir no se anuncia (el lector ya lee la pantalla).
- **Teclado:** Enter en el correo pasa a la contraseña; en el monto pasa al concepto y en el concepto abre la revisión. `TextField` acepta `ref` y `submitBehavior`.
- **Áreas seguras y teclado en Android** (`ScreenScrollView`): con edge-to-edge (RN 0.88), el teclado tapaba «Entrar» sin poder desplazarse y la barra de navegación tapaba «Confirmar cobro» (en API 24 el toque caía en el botón Inicio del sistema). Ahora el contenido se desplaza y deja abajo la altura del teclado o el inset inferior. Lo usan login, nuevo cobro, cobro y perfil.
- **Texto grande:**
  - Título de pestaña con `maxFontSizeMultiplier` 1.5, una línea y rol de encabezado (a AX5 se cortaba).
  - Iniciales del avatar a 1.5 (se salían del círculo).
  - Etiquetas de pestaña: en iOS no crecen, como la barra de pestañas nativa de UIKit (el lector usa la etiqueta). En Android crecen hasta 1.3×. Tamaño 10, el del rótulo por defecto de la librería: con 12, el iPhone SE (barra de 49 pt sin inset inferior) recortaba las letras aun con texto normal.
- **Iconos** (`AppSymbol`):
  - En Android, `expo-symbols` dibuja un glifo de fuente que crecía con `fontScale` y se recortaba en su caja (insignias de estado y pestañas a 2.0). Ahora el glifo compensa la escala y conserva la caja.
  - Los iconos son decorativos (siempre hay texto al lado) y quedan ocultos al lector. TalkBack exponía el glifo privado `U+E8B5` como texto de la insignia.
- **Tamaño táctil:** `touchTarget = 48`. Los chips de Historial, las pestañas de periodo de Resumen y el avatar de Inicio miden al menos 48. Auditoría del resto: botones 56, campos 52, filas de lista 56, tarjetas de cobro más de 48 con su relleno, y botón atrás nativo 44 pt en iOS / 48 dp en Android. El número de paso de Ayuda (36) y la fila de día de Resumen (44) no son interactivos.

## Red / Green

| Comportamiento                                                 | Red                                                                                                         | Green                                                                                      |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Solo «received» anuncia «Pago recibido»                        | `charge-announcement.test.ts` falla sin el módulo                                                           | 3/3                                                                                        |
| Anuncio al cambiar el estado en pantalla                       | `charge-announcement.test.tsx` (pendiente → comprobando → pagado, exactamente 2 anuncios) falla sin el hook | pasa con `useChargeAnnouncement`                                                           |
| Correo → contraseña con Enter                                  | «moves from the email to the password with the keyboard» falla sin `onSubmitEditing`                        | pasa                                                                                       |
| Monto → concepto → revisión con Enter                          | «goes from the amount to the concept and to the review with the keyboard»                                   | pasa                                                                                       |
| Título, etiquetas e iniciales con texto grande                 | «keeps the tab title, tab labels and profile initials inside their frames with large text»                  | pasa con los límites                                                                       |
| Glifo de Android dentro de su caja a 2.0                       | «keeps an Android icon inside its box when the system text is at 200%»                                      | pasa con `AppSymbol`                                                                       |
| Icono oculto al lector                                         | «hides the decorative icon from screen readers…» falla (el icono era visible para el lector)                | pasa con `importantForAccessibility="no-hide-descendants"` + `accessibilityElementsHidden` |
| Último botón sobre la barra de navegación / teclado de Android | «keeps the last action above the system navigation area» y el caso de teclado 320 → 344                     | pasan con `ScreenScrollView`                                                               |
| Chips y pestañas de periodo ≥ 48                               | «gives every filter/period tab a touch target of at least 48 points»                                        | pasan con `minHeight: touchTarget`                                                         |

## Trazabilidad

| UC → AC → TC           | Automatizada                                                                                                                                                                                                                                                             | Manual / nativa                                                                                                                                                                                                                                            | Resultado                                                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| M18-UC01 → AC01 → TC01 | Pruebas de teclado, texto grande, áreas seguras e iconos (arriba). `e2e/a11y-tour.yaml`: login, nuevo cobro por el monto máximo, revisión, QR, Inicio con cobro en curso, Historial, Resumen, Ayuda y Perfil, todo con Enter del teclado y `scrollUntilVisible` centrado | Recorrido de Maestro en los 4 dispositivos, normal y 200 %, claro y oscuro (tabla abajo). Rotación: `orientation: 'portrait'` en `app.config.ts` (M01 §2.1: solo vertical)                                                                                 | **PASS** — 8/8 recorridos, más el iPhone SE a AX5 después de corregir las etiquetas de pestaña                                                      |
| M18-UC02 → AC02 → TC02 | Anuncios (arriba). El importe lleva etiqueta hablada («300 pesos con 10 centavos») y el QR «Código QR para pagar 300 pesos con 10 centavos» desde M09                                                                                                                    | **TalkBack** (Pixel, API 36): árbol de accesibilidad de la pantalla del QR y anuncio real de «Pago recibido» al llegar el webhook sintético. **VoiceOver**: el simulador de iOS no lo trae; se auditó el árbol de accesibilidad de iOS                     | **PASS con desviación aprobada** — TalkBack PASS; VoiceOver NOT_RUN en un iPhone físico, limitación aceptada por el dueño del producto (2026-12-09) |
| M18-UC03 → AC03 → TC03 | Tamaño táctil ≥ 48                                                                                                                                                                                                                                                       | Contraste WCAG calculado sobre los tokens de `src/theme/tokens.ts` en ambos temas (tabla abajo). Movimiento: recorrido completo en el iPhone 16 Pro con «Reducir movimiento» activado, AX5 y oscuro ([recorrido](M18/tour-pro-dark-ax5-reduce-motion.png)) | **PASS con limitación** — contraste calculado, no medido en pantalla; Android con animaciones en 0 sin recorrido completo                           |

### UC01 — Recorrido por dispositivo

Candidato con los cambios de este ticket. Cada recorrido entra con el teclado, crea un cobro por el monto máximo ($1,000,000.00), muestra el QR y visita Inicio, Historial, Resumen, Ayuda y Perfil hasta «Cerrar sesión» (14 capturas).

| Dispositivo                  | Texto normal, claro                                | 200 %, oscuro                                                                               |
| ---------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| iPhone SE 3.ª gen., iOS 18.3 | **PASS** — [recorrido](M18/tour-se-default.png)    | **PASS** (AX5) — [recorrido](M18/tour-se-dark-ax5.png)                                      |
| iPhone 16 Pro, iOS 26.5      | **PASS** — [recorrido](M18/tour-pro-default.png)   | **PASS** (AX5) — [recorrido](M18/tour-pro-dark-ax5.png)                                     |
| Emulador 360 dp, API 24      | **PASS** — [recorrido](M18/tour-small-default.png) | **PASS** (2.0, claro: Android 7 no tiene tema oscuro) — [recorrido](M18/tour-small-200.png) |
| Pixel 9 Pro XL, API 36       | **PASS** — [recorrido](M18/tour-pixel-default.png) | **PASS** (2.0) — [recorrido](M18/tour-pixel-dark-200.png)                                   |

- Los recorridos del iPhone SE a AX5 y de API 24 a 2.0 se repitieron después de corregir las etiquetas de pestaña; las capturas enlazadas son las de esa corrida.
- En ninguna captura se cortan importes ni acciones. A 2.0 en API 24 las etiquetas de pestaña quedan justas pero completas.
- Maestro no detecta si el teclado tapa un control. `e2e/keyboard.yaml` exige que «Entrar» y «Revisar cobro» se vean al 100 % con el teclado abierto, después de desplazarse.
- Fallos de herramienta durante las corridas, ninguno de la app:
  - En Android, `clearState` y los relanzamientos borran el host de Metro.
  - En iOS, la sesión del llavero sobrevive a `clearState`; el flujo cierra sesión si la encuentra.
  - `inputText` de Maestro se cuelga si Metro recarga a media corrida o si el texto desborda el campo a 2.0.
  - Tras la sesión de TalkBack, el Pixel necesitó reinstalar el driver de Maestro y reiniciar el emulador.

  En los casos de `inputText`, el mismo recorrido pasó al repetirlo sin cambiar código.

Antes/después:

| Caso                                                                                                | Antes                                                    | Después                                          |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------ |
| Teclado de Android tapa «Entrar» (Pixel, 2.0)                                                       | [antes](M18/android-keyboard-before.png)                 | [después](M18/android-keyboard-after.png)        |
| Título de pestaña cortado a AX5 (iPhone SE)                                                         | [antes](M18/ios-se-ax5-header-before.png)                | [después](M18/ios-se-ax5-header-after.png)       |
| Iconos recortados a 2.0: insignia «Pendiente» y pestañas (Pixel, Historial)                         | [antes](M18/android-200-icons-before.png)                | [después](M18/android-200-icons-after.png)       |
| Etiquetas de pestaña recortadas en el iPhone SE (rótulo propio a 12; hallazgo de la review de Spec) | [antes](M18/ios-se-tab-labels-before.png) (texto normal) | [después](M18/ios-se-tab-labels-after.png) (AX5) |

### UC02 — Lector de pantalla

**TalkBack** (Pixel 9 Pro XL, API 36, TalkBack 16, texto normal). Cobro sintético de $300.10, concepto «Pedido TalkBack».

- Árbol de accesibilidad de la pantalla del QR (`uiautomator dump`, lo que TalkBack recorre), en orden:
  1. «Navigate up» (etiqueta del sistema; el emulador está en inglés)
  2. «Cobro»
  3. «Pendiente»
  4. «Esperando a tu cliente»
  5. «300 pesos con 10 centavos»
  6. «Código QR para pagar 300 pesos con 10 centavos»
  7. «Tu cliente lo escanea desde la app de su banco.»
  8. «Vence a las 5:24 a.m.»
  9. «Panadería Aurora Demo SA de CV»
  10. «Cuenta ···· 0012»
  11. la referencia
  12. «Entrega el pedido solo cuando veas «Pago recibido».»
  13. el aviso de salida
  14. botón «Volver a Inicio»

  Importe, receptor, referencia y estado se leen sin ver la pantalla. El estado es texto («Pendiente», «Pago recibido»), no solo color. Antes del cambio, la insignia exponía además el glifo `U+E8B5`; después, ya no ([QR con TalkBack](M18/android-talkback-qr.png)).

- **Anuncio:** con la pantalla abierta llegó el webhook firmado sintético. TalkBack dijo «Pago recibido: 300 pesos con 10 centavos. Ya puedes entregar el pedido.» una sola vez, y la pantalla cambió a «Pago recibido» ([captura con la salida de voz](M18/android-talkback-paid.png)).
- **Limitación:** en el emulador, los gestos y atajos inyectados (`input swipe`, Alt+flecha) no movieron el foco de TalkBack. Por eso el orden se tomó del árbol de accesibilidad, no de un recorrido con gestos.

**VoiceOver:** el simulador de iOS no trae VoiceOver, así que **VoiceOver real queda NOT_RUN** hasta probarlo en un iPhone físico.

- En su lugar se tomó el árbol de accesibilidad de XCTest del iPhone 16 Pro en la pantalla del QR ([árbol](M18/ios-qr-accessibility-tree.txt)). Ahí se ven las etiquetas: «Pendiente», «Esperando a tu cliente», «1,000,000 pesos», «Código QR para pagar 1,000,000 pesos», el vencimiento, el receptor, la cuenta, la referencia y el botón «Volver a Inicio».
- El árbol lista también descendientes de elementos agrupados: repite cada texto como padre e hijo, y muestra el icono `clock` dentro de la insignia, que es `accessible` y tiene el icono en un contenedor oculto. VoiceOver no lee esos descendientes. El árbol confirma las etiquetas, no lo que dice VoiceOver.
- El mismo código del anuncio corre en iOS (`AccessibilityInfo.announceForAccessibility`) y está cubierto por las pruebas de arriba.

### UC03 — Contraste y movimiento

Contraste WCAG 2.x calculado sobre los valores de `src/theme/tokens.ts`:

| Par                            | Uso                               | Claro    | Oscuro   | Mínimo |
| ------------------------------ | --------------------------------- | -------- | -------- | ------ |
| textPrimary / canvas           | texto                             | 15.60    | 17.05    | 4.5    |
| textPrimary / surface          | texto                             | 16.31    | 15.33    | 4.5    |
| textSecondary / canvas         | texto                             | 7.43     | 11.02    | 4.5    |
| textSecondary / surface        | texto / borde de campo            | 7.76     | 9.91     | 4.5    |
| textSecondary / subtle         | texto                             | 7.01     | 8.55     | 4.5    |
| brand / canvas                 | enlace, botón secundario, chip    | 7.56     | 12.67    | 4.5    |
| brand / surface                | texto de marca                    | 7.90     | 11.40    | 4.5    |
| onBrand / brand                | botón primario, chip seleccionado | 7.90     | 11.64    | 4.5    |
| success / surface              | estado recibido                   | 6.59     | 10.61    | 4.5    |
| success / canvas               | estado recibido                   | 6.30     | 11.80    | 4.5    |
| warning / surface              | estado pendiente                  | 6.78     | 11.32    | 4.5    |
| warning / canvas               | estado pendiente                  | 6.48     | 12.59    | 4.5    |
| error / surface                | error de campo                    | 7.06     | 9.09     | 4.5    |
| error / canvas                 | error                             | 6.75     | 10.11    | 4.5    |
| focus / canvas                 | foco                              | 5.80     | 10.70    | 3      |
| border / surface               | separador decorativo (no control) | **1.39** | **2.02** | 3      |
| #FFFFFF / brandSurface #185C46 | franja de marca                   | 7.90     | 7.90     | 4.5    |
| #000000 / #FFFFFF              | QR                                | 21.00    | 21.00    | 3      |

- `border` solo dibuja el contorno de tarjetas. Es decorativo: el contenido de la tarjeta ya tiene su propio contraste, y WCAG 1.4.11 no lo exige. El borde de los campos usa `textSecondary` (7.76 / 9.91) y el de los botones y chips `brand` (7.56 / 12.67), así que el `border.control` que pedía M01 §2.3 lo cubren esos tokens.
- Movimiento: no hay animaciones propias (ni Reanimated ni `Animated` en `src/`). Solo `ActivityIndicator`, `RefreshControl` y las transiciones nativas de navegación, que siguen el ajuste del sistema. Los estados siempre se muestran como texto.
  - iOS: el recorrido completo pasa en el iPhone 16 Pro con «Reducir movimiento» (AX5, oscuro).
  - Android: con las animaciones del sistema en 0, Maestro no completó el recorrido. En el Pixel se colgó al escribir; en API 24 tocó «Cerrar sesión» sin que llegara el toque (el backend no registró `logout`).
  - Lo mismo pasó en el iPhone SE con «Reducir movimiento». Ahí, «Cerrar sesión» pulsado con agent-device cerró sesión (`POST /auth/logout` 204, pantalla «Cerraste sesión.»), y en API 24 con animaciones en 0 también (`logout` 204). La app responde; el fallo es de Maestro con animaciones reducidas.
  - Android con animaciones en 0 queda **sin recorrido completo**.

## Limitaciones y decisiones pendientes

Observaciones de la review de Spec (2026-12-09):

| Tema                          | Estado                                                                                                                                                                                                     |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VoiceOver en un iPhone físico | NOT_RUN: el simulador no lo trae. **Desviación aprobada** por el dueño del producto (2026-12-09)                                                                                                           |
| Orden de foco de TalkBack     | Tomado del árbol de accesibilidad (`uiautomator dump`). Los gestos inyectados no movieron el foco en el emulador                                                                                           |
| Teclado                       | Se cubrió el teclado del sistema (M01: «teclado del sistema»): Enter avanza entre campos y los botones quedan sobre el teclado. Teclado físico (Full Keyboard Access, Tab/D-pad): **NOT_RUN**              |
| Temas y escalas               | Cada dispositivo corrió claro con texto normal y oscuro al 200 %. Cada tema y cada escala quedan cubiertos; las cuatro combinaciones no                                                                    |
| Contraste                     | Calculado sobre los tokens; no medido con un inspector sobre la pantalla renderizada                                                                                                                       |
| Límites de texto              | Título de pestaña 1.5×, iniciales 1.5×, etiquetas de pestaña fijas en iOS y 1.3× en Android. El cuerpo sigue en 2× y los montos grandes en 1.5× (M17). **Aprobado** por el dueño del producto (2026-12-09) |
| `border.control` (M01 §2.3)   | Sin token propio. Los bordes de controles usan `textSecondary` y `brand`, que pasan 3:1                                                                                                                    |

## Checks

`npm run verify` en `apps/mobile` (Node 22.18) con salida 0:

- storybook:generate, Prettier, ESLint y `tsc`;
- Jest **299/299** en 54 suites;
- `node --test` **6/6**.

Antes de este ticket había 284 pruebas de Jest (M17).

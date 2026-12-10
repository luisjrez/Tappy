# Evidencia — M17c Igualar 1:1 cada pantalla con el Pen

Ticket: [#210](https://github.com/luisjrez/Tappy/issues/210) · Historia: [MW5 #144](https://github.com/luisjrez/Tappy/issues/144) · Antecedente: [M17a](M17a-visual-fidelity.md) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **antes/después** de pantallas que ya existían.
- Método acordado con el responsable de producto el 2026-12-09: ventana por ventana desde Bienvenida. Cada ventana se verifica sola y se vigilan regresiones con la suite completa.
- Referencia: `tappy-design.pen`. Cada frame se exportó a 3× y se comparó contra una captura del simulador a 3× del mismo tamaño (402×874 pt). Los valores (tipografía, espacios, radios, colores) se leyeron del Pen, no de las capturas.
- Datos:
  - App integrada: backend aislado (API :8010, Postgres aislado, pey falso) con una cuenta sintética sin cuenta receptora ni ventas.
  - Las ventanas que necesitan datos se compararon con historias del catálogo (`src/catalog/fixtures.ts`).
  - No se usaron datos reales.
- Dispositivo: iPhone 16 Pro (iOS 26.5), build Debug «Tappy Dev».
- **Android: NOT_RUN** (decisión del 2026-12-09: solo backend e iOS).
- No cambian reglas de dominio ni el contrato de la API.

## Ventanas

| Ventana (Pen) | Cambio | Diferencias que quedan |
| --- | --- | --- |
| Bienvenida (`uqqpF`/`xrhyV`) | Cuatro tarjetas deslizables, banda clara de estado, texto alineado abajo | Sin «Crear cuenta» (M01). Insignia de entorno en desarrollo |
| Entrar | No hay frame en el Pen: usa el patrón de formulario de «Tu negocio» (`P5YZb2`) con `FormBand`, campos con contorno de 2 pt al enfocar y botón secundario | — |
| Recuperar acceso / Contraseña nueva | Mismo patrón `FormBand` con acción abajo. El botón para volver a Entrar pasa de `forgot-back` a `forgot-login` | — |
| Ayuda (`bUwl0`) y Qué es CoDi (`vIY5A`) | Filas sin borde estilo Pen (`ListGroup`); cada tema abre su propia página (`/help/[topic]`, `/support/[topic]`) en lugar de desplegarse | Pasos de CoDi solo con QR (M01) |
| Inicio (`sNbJ1`) | Los cobros de hoy muestran solo la hora; los de otros días, la fecha | Sin campana ni búsqueda (M01). La identidad vive en el avatar y en Perfil |
| Nuevo cobro (`dxLYq`) | Teclado propio del Pen (`amount-keypad.ts`): «Cobrar $300.10» en el botón, chip de concepto y X para cerrar. El monto es un `TextInput` con `showSoftInputOnFocus={false}` para conservar cursor y accesibilidad. El paso «Revisa el cobro» se conserva | Sin «Cambiar método» (M01) |
| Esperando pago (`d74BU`) | Barra con «atrás» a Inicio, estado ámbar, «concepto · Ref.», QR de 204 pt en caja blanca de 236 pt, «Escanea desde la app de tu banco», tarjeta de vencimiento con los colores del Pen y pie «Entrega el pedido al ver «Pago recibido»» | Se conservan en líneas compactas el beneficiario, la cuenta, la nota de pago tardío y la de salir sin cancelar (requisitos de M09/M11). Sin «Cambiar método» (M01) |
| Pago recibido (`N0Qhon`) | Ilustración de monedas del Pen, X para cerrar, hechos en dos columnas, «Hoy,» en la fecha de hoy, «Compartir comprobante» como acción principal y «Nuevo cobro» como enlace | El hero dice «Confirmado por el banco vía CoDi», como el Pen |
| Solicitud vencida (`HCyuX`) | Nueva pantalla de resultado (`charge-outcome.tsx`): banda ámbar con ilustración y X, «Venció a las …», título, mensaje y hechos (monto, concepto, método, referencia) | Copy de QR: «Este QR ya no se puede pagar». El botón sigue diciendo «Generar QR nuevo» en lugar de «Cobrar de nuevo $300», para no sugerir un segundo cobro: es el mismo cobro con un QR nuevo |
| Sin conexión (`b5gsJX`) | Misma pantalla de resultado en azul con «Sin conexión · hora», estado «Sin comprobar», consejo de no entregar y «Reintentar ahora» | **Mientras se espera el pago, el QR sigue visible** con el aviso «Sin comprobar»: el cliente puede pagarlo aunque el teléfono del comercio no tenga internet. La pantalla del Pen se usa en los demás estados (preparando, comprobando, vencido, desconocido, sin intento). Recibido y En revisión conservan su vista |
| Pago rechazado (`VxV3b`) | **No aplica**: M01 solo usa QR y no existe un estado de rechazo para QR. El Pen lo dibuja con el canal «Celular», que está excluido | — |
| Historial (`PBvYy`) | Ya seguía el Pen desde M17a | El título de la fila es el concepto, no el método: con un solo método («QR») no informa nada. Se mantiene «Pago recibido» y «recibidos» (M01). Sin búsqueda (M01) |
| Filtrar (`rodSe`) | «Pagados» antes de «Pendientes», como el Pen. El menú es el nativo de iOS 26 | Solo los filtros que soporta la API (no hay «Vencidos o fallidos» ni «Elegir fechas…») |
| Pago confirmado (`SNREi`) y Solicitud pendiente (`gfLAe`) desde Historial | **Se usa la misma pantalla de cobro** que al cobrar: un pendiente debe mostrar su QR para poder pagarse y uno pagado ya tiene la pantalla «Pago recibido» | Sin menú «…» (cancelar o compartir, M01), sin «Enviada por WhatsApp» ni «Reenviar solicitud» (canales excluidos) |
| Resumen (`wjxuh`, `fYZ42`, `YTaeM`) | La banda ya seguía el Pen | Sin gráfica, «tu mejor día», ticket promedio, desglose por canal ni comparación (M01) |
| Día sin cobros (`x1TGmD`) | Estado vacío del Pen: ilustración de la tienda, «Tu día apenas empieza», «Hacer un cobro». La banda dice «hoy, 10 dic» y «Sin pagos todavía». Un periodo pasado vacío dice «Sin pagos en este periodo», sin botón | El enlace «Ayer recibiste…» se sustituye por «Ver periodo anterior» (sin comparación, M01) |
| Perfil (`ENMkn`) | Banda con «‹ Inicio», avatar claro de 72 pt y nombre en blanco; secciones separadas 22 pt; «Cerrar sesión» en su propio grupo, sin título ni chevron, con icono sobre rojo claro | Sin «Datos del negocio» ni «Avisos» (no existen en M01). «Cuenta que recibe» y «Tamaño de texto» explican su estado en lugar de mostrar un valor a la derecha |

## Componentes

- `FormBand` y `BandBack`: encabezado de formulario y botón «atrás» sobre la banda verde (Entrar, Recuperar, Contraseña nueva, Ayuda, Cobro, Perfil).
- `BrandBand`: el símbolo decorativo acepta tamaño y posición, y admite una ilustración (`art`) posicionada como en el Pen.
- `ListGroup`/`ListRow`: estilo Pen sin borde, título opcional y filas de peligro sin chevron.
- `AmountText`: tamaños `display` (48/-2) y `large` (46/-1.5) del Pen.
- `PaymentQr`: caja blanca con borde, radio 20 y relleno 16.
- `charge-outcome.tsx`: `OutcomeHero`, `OutcomeBody` y `FactGrid` (hechos en dos columnas; una columna con texto grande).
- Tokens nuevos: `brandTint`, `keypad`, `warningBorder`, `warningStrong`, `info`, `expiredHero`, `offlineHero`, `closeFill`, `errorTint`, con su versión oscura.
- Ilustraciones exportadas del Pen a 3×: `assets/illustrations/paid-coins.png`, `expired-qr.png`, `offline-bank.png` y `empty-store.png`.

## Red / Green

Cada ventana empezó con pruebas que fallaron antes de implementar, localizadas por testID:

- `welcome.test.tsx`, `login`/`session-flow`, `support.test.tsx` (páginas de tema).
- `amount-keypad.test.ts` (dominio) y `new-charge.test.tsx` (teclado y cierre).
- `home-cards.test.tsx` (hora o fecha según el día).
- `charge-follow-up.test.tsx`:
  - Esperando pago: estado, «· Ref.», indicación y pie de entrega.
  - Atrás a Inicio.
  - Pago recibido: X a Inicio, «Nuevo cobro», sin «Volver a Inicio».
- `charge-details.test.ts`: «Hoy,» en la fecha.
- `charge-retry.test.tsx`: QR vencido con hora, hechos y X.
- `charge-recovery.test.tsx`: un cobro en comprobación sin conexión muestra la pantalla del Pen y «Reintentar ahora» vuelve a consultar.
- `history.test.tsx`: orden de filtros.
- `summary.test.tsx`: «hoy, 7 dic», día vacío con «Hacer un cobro» y periodo pasado vacío sin botón.
- `profile.test.tsx`: banda, «Volver a Inicio», sin título «Sesión» ni chevron en «Cerrar sesión».
- `profile-band.test.tsx`: con texto grande el avatar va arriba del nombre (a AX5 «Panadería» se partía a media palabra).

Resultado final: ver [Verificación](#verificación).

## Verificación

- Revisión visual por ventana: captura del simulador (iPhone 16 Pro, iOS 26.5) junto al frame del Pen a 3×, después de cada cambio.
- Jest: 482/482 en verde (Node 22). `tsc --noEmit` y `npm run lint` limpios.

## Detector visual

- Se agregaron `charge-state--no-vigente`, `charge-state--sin-conexion` y `capture--con-monto` a `visual/stories.txt`, y `charge-state--pago-recibido`, `charge-state--no-vigente` y `capture--con-monto` a `visual/stories-large.txt`.
- Las baselines cambian a propósito porque cada ventana se rediseñó al Pen; se revisó cada captura antes de aprobarla.
- `ios`: 31/31, `ios-dark`: 31/31, `ios-large` (AX5): 15/15. Todas aprobadas y en PASS contra la baseline nueva.
- Revisión AX5 (contraste AA, nada recortado, montos completos): montos máximos completos en todas las capturas; único ajuste, el encabezado del perfil (ver Red/Green).

## Segunda revisión píxel a píxel

Se revisó otra vez cada ventana superponiendo la captura del simulador sobre el frame del Pen, a 1:1 y a 3×. Se midieron las filas de texto en píxeles.

- **Catálogo**: las historias de pantalla completa (`layout: 'fullscreen'`) ya no se dibujan dentro del marco con relleno de 24 pt. Ese marco hacía que Nuevo cobro y las demás pantallas se vieran con márgenes que la app no tiene. Las historias repiten el contenedor real de su pantalla, botones de abajo incluidos.
- **Esperando pago**:
  - Barra de 52 pt con el chevron a 16 pt del borde y sin símbolo decorativo, como el Pen.
  - El aviso «Entrega el pedido…» y el botón quedan anclados abajo.
  - QR de 236 pt contando el borde.
  - Tarjeta de vencimiento con separación de 2 pt y el borde incluido en su medida.
- **Pago recibido**: sin símbolo decorativo; en el render del Pen no se ve.
- **QR vencido y Sin conexión**: la banda clara empieza en la misma línea que las demás bandas (`bandTop`); antes medía 12 pt de más.
- **Día sin cobros**: contenedor del Pen (16/28/16, separación de 14) y 34 pt entre el texto y «Hacer un cobro».
- **Perfil**:
  - Correo y rol en dos líneas, como «giro» y «dueña» del Pen.
  - Barra con «‹ Inicio» a 16 pt del borde.
- **Bienvenida**: título y descripción bajan 3 pt y 1 pt. Con un `lineHeight` menor que el natural de Inter, iOS sube los glifos, mientras que el Pen reparte el interlineado arriba y abajo.
- **Inicio, Historial, Resumen, Ayuda y Entrar**: coinciden en banda, filas y separaciones. Solo cambian las partes excluidas por M01.
- **Destello al navegar**: iOS 26 redondea las esquinas de la pantalla durante la transición y deja ver el contenedor del Stack. Ese contenedor tomaba el fondo del tema de navegación por defecto: blanco, o blanco y luego negro en modo oscuro. Ahora el tema de navegación pone el verde de marca detrás de las pantallas (`navigation-theme.ts`). Se comprobó grabando la transición Inicio → Perfil → Inicio en claro y en oscuro.
- **Verificación**:
  - Jest 500/500; `tsc` y `npm run lint` limpios.
  - Detector visual con baselines nuevas, revisadas una por una: `ios` 32/32, `ios-dark` 32/32, `ios-large` 15/15.
  - Los componentes que no son pantalla completa no cambiaron.

## Pendiente / No aplica

- En `capture--con-monto` aparece una píldora «Next» abajo a la derecha. Viene de la barra del teclado de iOS 26 en el simulador, no de la app; falta confirmarlo en un dispositivo real.
- Flujos Maestro de jornada y recibo: **NOT_RUN**. Necesitan un comercio con cuenta que recibe y la cuenta sintética actual no tiene una.
- Android: **NOT_RUN** (alcance acordado: iOS y backend).
- Una simulación no demuestra integración bancaria real; aquí solo cambia la presentación.

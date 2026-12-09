# Evidencia — M26 Modo demostración

Ticket: [#172](https://github.com/luisjrez/Tappy/issues/172) · Historia: [MW7 #146](https://github.com/luisjrez/Tappy/issues/146) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** para la demostración. Superficies existentes que cambian:
  - insignia de entorno de la bienvenida;
  - texto de «Pago recibido» cuando el pago es simulado;
  - ruta del catálogo visual.
  
  Ver «Antes / después».
- Aprobación: el responsable de producto aprobó M26 dentro de MW7 el 2026-12-09. La distribución pública queda **fuera** y se decide por separado, como pide el ticket.
- Base: `main` en `c94d268`. Fecha: 2026-12-09.
- Datos: servidor de demostración **dentro de la app** con datos sintéticos fijos:
  - cuenta `demo@tappy.demo` / `demostracion`;
  - comercio «Panadería Demostración», cuenta `···· 0000`;
  - tres cobros pagados de ejemplo.

  Sin red, sin banco y sin dinero.
- Dispositivos: iPhone 16 Pro (iOS 26.5) y emulador `Tappy_Small_API_24` (Android 7.0, 1080×1920), tema claro, texto normal.
- Versiones del código:
  - las capturas `ios-*` y `android-api24-*` son de `c104367`, con el cliente de desarrollo;
  - las `ios-release-*`, de `2481c1c`, que ya incluye las correcciones de la revisión;
  - las correcciones de la revisión no cambian la UI de esos recorridos.

## Diseño

- Entorno nuevo `EXPO_PUBLIC_TAPPY_ENV=demo`:
  - La dirección de la API es `demo://tappy`, fija.
  - La configuración rechaza cualquier `EXPO_PUBLIC_TAPPY_API_URL` no vacía y Storybook.
  - El perfil EAS `demo` vacía la URL heredada del entorno `preview`.
- Identidad nativa propia: `Tappy Demo`, `mx.tappy.mobile.demo`. Es otra instalación: no comparte almacenamiento seguro ni AsyncStorage con `mx.tappy.mobile.dev` ni con `mx.tappy.mobile.preview`. Además, la sesión se guarda en la clave `tappy.session.demo` y los cobros locales usan el ámbito `demo`.
- El transporte HTTP (`requestJson`) envía las peticiones a `demo://tappy` al servidor en memoria `demoServer.fetch`, nunca a `fetch`:
  - El servidor implementa las rutas del contrato que usa la app: sesión, comercios, receptor, resumen, ventas, intentos y comprobante.
  - Mantiene la idempotencia de ventas e intentos.
  - Marca todo intento como `simulated`.
- Controles de simulación, solo con `useDemoMode()` (proveedor `DemoModeProvider`, `true` solo en el entorno `demo`):
  - «Simular pago del cliente» en un cobro que espera pago;
  - «Reiniciar demostración» en el perfil.

  El reinicio cierra la sesión, devuelve los datos sintéticos, borra solo las claves `tappy.*.demo.*` y vacía la caché de consultas.
- Acceso guiado: el inicio de sesión llega lleno con la cuenta pública de demostración y avisa «No uses datos reales: esta app no se conecta a ningún banco».
- Visibilidad: un aviso «Modo demostración · datos simulados, sin dinero real» queda fijo en todas las pantallas, sobre la barra del sistema. Se probó arriba, pero react-native-screens en Android siempre suma la barra de estado al encabezado nativo (`CustomToolbar.shouldApplyTopInset = true`) y dejaba un hueco doble. Abajo no choca con ningún encabezado nativo: `DemoFrame` entrega a la navegación `bottom = 0` y el aviso ocupa el margen inferior.
- «Pago recibido» simulado dice «Pago simulado: no es dinero real.» en vez de «Confirmado por el banco». Aplica a todo intento `simulated`, no solo a la demo.
- Diseño: no hay un frame propio en el Pen. El aviso usa el tono de advertencia del sistema. Las stories `Demostración/Controles` (aviso y «Simular pago del cliente») y `Cobro/Estados · PagoRecibidoSimulado` (Pen F6JGRG · 01·05 Pago recibido) lo documentan. El inicio de sesión guiado y la fila «Reiniciar demostración» son estados de pantalla completa (sesión y router); se acreditan con las pruebas de pantalla y las capturas nativas.

## Red / Green

- Servidor de demostración:
  - Red: el módulo `demo-server` no existía.
  - Green: 9 pruebas a través de las funciones reales de la app (`login`, `createSale`, `requestQrAttempt`, `readSale`, resumen, comprobante). Cada una afirma que `global.fetch` no se llamó.
  - `demo-calendar`: 3 pruebas (semana de lunes, mes completo).
- Pantallas (`demo-mode.test.tsx`):
  - Red de comportamiento: con la implementación retirada y el aviso vacío, 4 de 6 fallaron (aviso, pago simulado, acceso guiado, reinicio). Las 2 negativas (sin controles fuera de la demo) pasaron, como se espera.
  - Después, con el aviso abajo, la prueba del marco falló en rojo (`47/34` en vez de `47/0`) antes del cambio.
- Insignia: «names the demo instead of a development environment» falló en rojo (decía «Entorno de desarrollo»).
- Perfil EAS: «runs a demo build whose profile clears an inherited API address» falló en rojo antes de aceptar la URL vacía.
- Revisión Standards/Spec. Lo que se corrigió, cada cosa primero en rojo (6 pruebas):
  - el servidor demo daba los mismos IDs en cada arranque. Al reabrir la app, un cobro recordado en el teléfono podía apuntar a otro. Ahora cada arranque tiene su propio prefijo y, en modo demo, la app borra al iniciar los datos locales `tappy.*.demo.*` de la ejecución anterior;
  - el filtro del reinicio aceptaba cualquier clave con `.demo.`; ahora solo `tappy.<tipo>.demo.`;
  - «Simular pago» pagaba el primer QR pendiente; ahora solo el último, y un QR nuevo retira al anterior;
  - una fecha o un `limit` mal formados, o un cuerpo JSON roto, rompían el servidor; ahora responde 422;
  - el reinicio borra los datos y reinicia el servidor **antes** de cerrar sesión y reutiliza la salida normal del perfil;
  - el servidor demo se crea en el primer uso: en una build operativa no se siembran datos;
  - story del botón «Simular pago del cliente».
- Green: **331/331** en Node 22.18, la suite demo 3 veces seguidas. `npm run verify` (stories, Prettier, lint, tsc, Jest, herramienta visual) sale limpio.

## Trazabilidad

| UC → AC → TC | Automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M26-UC01 → AC01 → TC01 | «keeps a demo banner above the system navigation under every screen»; «guides the sign in with the published demo account»; «lets the demo simulate the customer payment without touching the network» (QR → pago simulado → «Pago recibido» + «Pago simulado», sin `fetch`); servidor: resumen, historial y comprobante | iOS y Android: bienvenida con insignia «Demostración · datos simulados» → acceso guiado ya lleno → Inicio → nuevo cobro de $125.50 → QR «de prueba» → «Simular pago del cliente» → «Pago recibido · Pago simulado: no es dinero real.» → Resumen del día ($275.50, 2 transferencias) → Historial. El aviso de demostración está en cada captura. iOS: [1](M26/ios-01-welcome.png) [2](M26/ios-02-guided-login.png) [3](M26/ios-03-home.png) [4](M26/ios-04-qr-waiting.png) [5](M26/ios-05-simulate-control.png) [6](M26/ios-06-received-simulated.png) [7](M26/ios-07-summary.png) [8](M26/ios-08-history.png). Android: [1](M26/android-api24-01-welcome.png) [2](M26/android-api24-02-guided-login.png) [3](M26/android-api24-03-home.png) [4](M26/android-api24-04-qr-waiting.png) [5](M26/android-api24-05-simulate-control.png) [6](M26/android-api24-06-received-simulated.png) [7](M26/android-api24-07-summary.png) [8](M26/android-api24-08-history.png). En ningún paso se piden datos bancarios ni credenciales reales | **PASS** |
| M26-UC02 → AC02 → TC02 | Configuración: la demo rechaza una URL de red y Storybook, y la dirección `demo://tappy` fuera de la demo. Servidor: ninguna operación llama a `fetch`. «never offers the payment simulation outside the demo» y «offers no demo restart outside the demo». `app.config.ts` con `demo` da `Tappy Demo` / `mx.tappy.mobile.demo` | Tras las corridas demo, el mismo simulador vuelve al entorno de desarrollo y restaura la sesión operativa `operadora.demo@tappy.example` sin aviso de demo ([captura](M26/ios-12-development-untouched.png)): la sesión demo no la tocó. Ver «Build demo nativa» para la instalación separada. En la base operativa aislada no hubo ventas, intentos ni transacciones nuevas durante la demo ([consulta](M26/operational-db.txt)) | **PASS** |
| M26-UC03 → AC03 → TC03 | «restarts the demo data, forgets its local charges and signs out»: cierra la sesión, borra `tappy.charge-recovery.demo.*`, conserva `tappy.pending-sale.preview.*` y el cobro creado ya no existe (404). «labels the result as simulated» (`charge-received-simulated`) y la story `PagoRecibidoSimulado` | iOS y Android: después de crear y cobrar $125.50, «Reiniciar demostración» en Perfil → bienvenida «Cerraste sesión.» → al volver a entrar, el historial muestra solo los 3 cobros de ejemplo ($150, $89.50, $240). iOS: [perfil](M26/ios-09-profile-reset.png), [después](M26/ios-10-after-reset.png), [historial](M26/ios-11-history-after-reset.png). Android: [perfil](M26/android-api24-09-profile-reset.png), [después](M26/android-api24-10-after-reset.png), [historial](M26/android-api24-11-history-after-reset.png). La base operativa no cambió ([consulta](M26/operational-db.txt)) | **PASS** |

## Build demo nativa

- Build local **Release** para el simulador iOS (`expo prebuild --clean -p ios` + `expo run:ios --configuration Release`) con `EXPO_PUBLIC_TAPPY_ENV=demo EXPO_PUBLIC_TAPPY_API_URL=` y sin `.env`, sobre `2481c1c`.
- Resultado: una app **«Tappy Demo» (`mx.tappy.mobile.demo`)** instalada junto a **«Tappy Dev» (`mx.tappy.mobile.dev`)** en el mismo iPhone 16 Pro. Son contenedores separados: no comparten llavero, AsyncStorage ni caché.
- La build incrusta su bundle y abre sin Metro ni red. Recorrido completo en la instalación demo: [bienvenida](M26/ios-release-01-welcome.png), [acceso guiado](M26/ios-release-02-guided-login.png), [Inicio](M26/ios-release-03-home.png), [QR de prueba](M26/ios-release-04-qr-waiting.png), [simular](M26/ios-release-05-simulate-control.png), [pago simulado](M26/ios-release-06-received-simulated.png).
- Android: la identidad `mx.tappy.mobile.demo` sale de la misma configuración (`expo config` con `demo` da ese paquete), pero no se compiló un APK demo. Por decisión del responsable, desde 2026-12-09 las corridas nativas se limitan a iOS para liberar memoria. El recorrido Android de arriba usó el cliente de desarrollo con el bundle demo.

## Antes / después

| Superficie | Antes | Después |
| --- | --- | --- |
| Insignia de bienvenida | Solo `development` y `preview`; cualquier otro entorno decía «Entorno de desarrollo» | La demo dice «Demostración · datos simulados» ([iOS](M26/ios-01-welcome.png)). `development` y `preview` no cambian (prueba existente «names the test environment») |
| «Pago recibido» | «Confirmado por el banco. Ya puedes entregar el pedido.» también con un intento simulado | Con `simulated`: «Pago simulado: no es dinero real.» ([iOS](M26/ios-06-received-simulated.png)). Con un pago real, el texto no cambia (story `PagoRecibido`) |
| Ruta `catalog/[story]` | Importaba las stories al cargar la app. Sin Storybook en Metro, `fn()` de `storybook/test` no existe y la app mostraba «undefined is not a function» | Las stories se cargan con `React.lazy` solo cuando el catálogo está habilitado; en la demo no aparece el error. El catálogo con Storybook no cambia (`npm run verify`, herramienta visual) |

## Reproducción

1. Mover `apps/mobile/.env` fuera del proyecto. Expo SDK 58 incrusta `.env` en el bundle de desarrollo (`expo/virtual/env`) aunque se pase `EXPO_NO_DOTENV`.
2. Correr `EXPO_PUBLIC_TAPPY_ENV=demo npx expo start` y abrir el cliente de desarrollo.
3. Para una instalación separada, usar `eas build --profile demo` o un prebuild local con `EXPO_PUBLIC_TAPPY_ENV=demo EXPO_PUBLIC_TAPPY_API_URL=`.

Todos los pasos localizan los elementos por `testID` o por etiqueta accesible.

## Notas

- Una simulación no demuestra integración bancaria real. La demo no tiene ningún camino hacia una API de red: la URL es fija y la configuración rechaza cualquier otra.
- La cuenta de demostración es pública a propósito y solo existe dentro de la app. No da acceso a ningún backend.
- Los datos de la demo viven en memoria. Cerrar la app también los devuelve a los de ejemplo: la sesión guardada deja de valer, la app vuelve a la bienvenida y borra los cobros locales de la ejecución anterior.
- «Reiniciar demostración» vive en Perfil, que requiere sesión. Sin sesión, la demo ya está en su estado inicial: basta entrar o reabrir la app.
- Listas e informes (Historial, Resumen, desglose) no repiten la etiqueta «simulado» por fila. En la demo todo es simulado y el aviso fijo está en cada una de esas pantallas. El resultado de un cobro sí lo dice explícitamente.
- El código del servidor demo va en todas las builds, pero solo se alcanza con la dirección `demo://tappy`, y la configuración la rechaza fuera de la demo. Los controles de simulación dependen de `useDemoMode()`, que solo es verdadero en la demo. La contraseña de demostración es pública a propósito.
- La distribución (EAS interna o pública) queda para la decisión por separado que pide el ticket. No se ejecutó `eas build --profile demo`.
- Tras integrar M23 (comprobante compartible, #197), la demo oculta «Compartir comprobante»: un comprobante de un pago simulado se podría reenviar como si fuera real. Test `demo-mode.test.tsx` → «turns a demo charge into a simulated payment…» comprueba que el botón `charge-share-receipt` no aparece. `npm run verify` tras el rebase: 357/357.

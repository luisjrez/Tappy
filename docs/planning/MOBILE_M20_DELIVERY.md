# M20 — Entrega de builds instalables

Ticket: [M20 #166](https://github.com/luisjrez/Tappy/issues/166) · Historia: [MW5 #144](https://github.com/luisjrez/Tappy/issues/144) · Distribución decidida en [M01 §2.5](MOBILE_M01_CONSOLIDATION.md).

Builds de evaluación controlada con EAS internal distribution: iOS ad hoc para iPhones registrados y APK Android, por enlace interno de EAS. **Sin tiendas públicas ni OTA productivo.** El entorno `preview` es de prueba y sin dinero real.

## 1. Proyecto y perfiles

| Dato          | Valor                                                                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Proyecto EAS  | `manueljf/tappy` (`extra.eas.projectId` en `app.config.ts`)                                                                                   |
| Perfil        | `preview` en `apps/mobile/eas.json`: `distribution: internal`, Android `apk`                                                                  |
| Identificador | `mx.tappy.mobile.preview` («Tappy Prueba»), distinto del de desarrollo; los dos se pueden instalar a la vez                                   |
| API           | `https://tappy-dev.taild64193.ts.net` (funnel de desarrollo acordado con el dueño del producto); la app exige https fuera de desarrollo       |
| Credenciales  | Android: keystore generado y guardado por EAS. iOS: certificado de distribución y perfil ad hoc creados por EAS con la cuenta Apple del dueño |

## 2. Construir

Desde `apps/mobile`, con las variables del perfil para que `app.config.ts` valide:

```sh
export EXPO_PUBLIC_TAPPY_ENV=preview EXPO_PUBLIC_TAPPY_API_URL=https://tappy-dev.taild64193.ts.net
npx eas-cli build -p android --profile preview
npx eas-cli device:create
npx eas-cli build -p ios --profile preview
```

- Construir solo desde un commit verificado y sin cambios locales: EAS sube el árbol de git y guarda su commit en `EAS_BUILD_GIT_COMMIT_HASH`, que la app muestra.
- `device:create` registra cada iPhone (UDID) en el equipo de Apple; un iPhone nuevo exige registrarlo y volver a construir, porque el perfil ad hoc lista los dispositivos.

## 3. Instalar e identificar

- **Android:** abrir el enlace de EAS en el teléfono e instalar el APK (permitir «orígenes desconocidos»), o `adb install -r <apk>`.
- **iOS:** abrir el enlace de EAS en el iPhone registrado e instalar el perfil y la app.
- **Identificar el build:** Ayuda (sin iniciar sesión) y Perfil muestran `Versión <versión> · <modo> · <plataforma> · <commit>`, por ejemplo `Versión 0.1.0 · Prueba · Android · 354bc45`. La bienvenida muestra «Entorno de prueba · sin dinero real».
- **Smoke de instalación:** `maestro --device <id> test -e APP_ID=mx.tappy.mobile.preview -e "BADGE=Entorno de prueba · sin dinero real" -e "BUILD=Versión 0.1.0 · Prueba · <plataforma> · <commit>" e2e/install-smoke.yaml`.

## 4. Actualizar un build instalado

- Instalar encima el build nuevo con el mismo identificador. Android exige la misma firma (el keystore de EAS) y un `versionCode` igual o mayor; iOS conserva los datos de la app al actualizar.
- La sesión vive en el almacén seguro del sistema (`expo-secure-store`) y el cobro pendiente en el almacenamiento de la app (`AsyncStorage`); los dos deberían conservarse al actualizar. M20-TC02 verifica que el build nuevo retoma la sesión y el cobro pendiente, o pide volver a entrar, sin crear una venta nueva.

## 5. Bloquear o retirar un candidato

- **Falta firma o acceso** (cuenta Apple, iPhone sin registrar, cuenta EAS): la entrega de esa plataforma queda **BLOCKED** y se registra en la evidencia de M20 con el requisito que falta y su responsable. No se reparten builds de desarrollo como sustituto.
- **Defecto de entrega detectado:** dejar de compartir el enlace interno del build en EAS, avisar a los evaluadores que no lo usen, y abrir un issue con el commit y el build afectados.
- **Volver a una versión compatible:**
  - No hay downgrade automático. Android no instala un `versionCode` menor encima de uno mayor, y en iOS la app instalada se reemplaza, no se degrada.
  - Para volver: desinstalar la app e instalar el build anterior desde su enlace de EAS. Desinstalar borra el cobro pendiente guardado en el teléfono. En Android también borra la sesión; en iOS el llavero puede conservarla, y el servidor la acepta o la rechaza al reabrir. El operador consulta sus cobros en Historial, que vienen del servidor.
  - Si el build anterior usa una versión de la API incompatible, la entrega queda BLOCKED hasta tener un candidato corregido.

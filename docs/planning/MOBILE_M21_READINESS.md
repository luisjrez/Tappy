# M21 — Preparación de la prueba bancaria real desde mobile

Ticket: [M21 #167](https://github.com/luisjrez/Tappy/issues/167) · Historia: [MW6 #145](https://github.com/luisjrez/Tappy/issues/145) · Fecha: 2026-12-08.

Este documento **no autoriza transferencias reales**. Prepara la prueba y registra M21-TC03, que pide declarar BLOCKED de forma explícita mientras falten accesos. Una simulación o el ensayo con servidor pey falso no cuentan como prueba bancaria.

## 1. Requisitos y estado

| #   | Requisito                                                                                   | Estado al 2026-12-08                                                                                                                                                                  | Responsable        | Condición de desbloqueo                                                                     |
| --- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------- |
| 1   | Prueba backend real de QR ([#112](https://github.com/luisjrez/Tappy/issues/112))            | **Abierto.** `apps/backend/README.md` § Real QR test sigue en «Status: blocked»; no existe `docs/evidence/B35-real-qr-run.md`                                                         | Dueño del producto | #112 cerrado con evidencia sanitizada                                                       |
| 2   | Autorización escrita de la prueba (participantes, receptor, banco, importe, ambiente pey)   | No registrada                                                                                                                                                                         | Dueño del producto | Autorización por escrito fuera del repositorio                                              |
| 3   | Builds instalables iOS y Android ([M20 #166](https://github.com/luisjrez/Tappy/issues/166)) | **En curso (2026-12-09).** Proyecto EAS `manueljf/tappy` creado; perfil `preview` apunta a la API https acordada; Help y Perfil muestran versión, modo, plataforma y commit del build | Equipo mobile      | M20 aprobado                                                                                |
| 4   | Cuentas Apple Developer y EAS                                                               | **EAS activa** (`manueljf`). Apple Developer: el dueño del producto registra el iPhone y firma el primer build ad hoc                                                                 | Dueño del producto | Cuentas activas con acceso del equipo                                                       |
| 5   | Entorno Android para pruebas                                                                | **Disponible:** emuladores API 24 y API 36 en la máquina de desarrollo; el APK `preview` se instala con `adb`                                                                         | Equipo mobile      | Instalar las herramientas en Android Studio, o usar un dispositivo físico con el APK de M20 |
| 6   | Backend `TAPPY_ENVIRONMENT=integration` accesible por https desde los teléfonos             | Acordado para M20: funnel https `tappy-dev` hacia la API de desarrollo del dueño del producto. No es un despliegue `integration` confirmado para la prueba real                       | Equipo backend     | URL https estable para el build `preview`                                                   |
| 7   | Flujo de cobro en la app (M08–M11) y consulta (M12–M14)                                     | **Implementado** (M08–M16) y verificado de punta a punta con pey falso en M19 ([evidencia](../evidence/M19-integrated-journey.md))                                                    | Equipo mobile      | MW3 y MW4 aprobados                                                                         |

## 2. Recorrido previsto

Se ejecuta una vez por plataforma (build `preview` en iOS y en Android), siguiendo el procedimiento del backend:

1. El operador inicia sesión en la app y crea el cobro con el importe acordado.
2. La app muestra el QR; el participante paga desde su banco.
3. La app muestra «Pago recibido» solo cuando la venta llega como `paid`.
4. Se cierra y se reabre la app; se consultan detalle, historial y resumen. El recibido debe coincidir con la evidencia del servidor y contar la transferencia una sola vez.
5. Se registran el banco y el tipo de dispositivo observados, sin datos del pagador y sin prometer compatibilidad universal.

## 3. Evidencia a guardar

Archivo propio `docs/evidence/M21-real-qr-mobile.md`, con las mismas reglas de saneamiento que `B35-real-qr-run.md`:

- **Se guarda:** fecha, SHA del build, plataforma, versión de SO, dispositivo, referencia corta de la venta, `X-Request-ID` de cada llamada, si el importe coincide y se contó una vez, y capturas de la app sin datos del pagador.
- **Nunca:** claves, ids completos de pey, importe y hora exactos de la transferencia, cuentas o CLABE completas, clave de rastreo, teléfonos, nombres ni correos.

## 4. Resultado M21-TC03 — BLOCKED

Se revisó el 2026-12-08 sobre la base `28b0467` y de nuevo el 2026-12-09 sobre `c94d268` (M19 integrado). Resultado: **BLOCKED.** Siguen faltando #112, la autorización escrita, M20 aprobado y un entorno `integration` para la prueba real (requisitos 1, 2, 3 y 6). No hay evidencia bancaria auténtica desde la app y no se puede anunciar la capacidad real.

M21-TC01 y M21-TC02 siguen **NOT_RUN**.

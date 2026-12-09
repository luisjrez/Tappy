# Evidencia — M07 Consultar comercio y receptor habilitado

Ticket: [#153](https://github.com/luisjrez/Tappy/issues/153) · Historia: [MW2 #141](https://github.com/luisjrez/Tappy/issues/141) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** en Inicio (antes solo mostraba la identidad).
- Base: rama M06 (PR #180). Fecha: 2026-12-08.
- Backend aislado de M05/M06 (Postgres desechable, API en 8010, proveedor simulado, token de 60 s).
- Datos sintéticos creados por la API de admin:
  - «Panadería Aurora Demo»: receptor habilitado, CLABE sintética con dígito verificador válido.
  - «Café Centro Demo»: receptor deshabilitado.
  - «Comercio Ajeno Demo»: sin miembros.
  - Operadores: `operadora.demo` (dos comercios), `operador.c.demo` (sin comercio), `operador.d.demo` (un comercio, desactivado durante el uso).
- Dispositivos: iPhone 16 Pro (iOS 26.5) y Pixel 9 Pro XL (API 36).

## Diseño

- `domain/merchant-selection.ts`:
  - sin comercios → ayuda;
  - uno → se identifica solo;
  - varios → selección explícita;
  - una elección cuyo acceso se retiró se descarta;
  - «Cambiar comercio» fuerza elegir de nuevo.
- `domain/receiver-status.ts`: solo `can_issue` habilita cobrar. Explica en español «sin cuenta» y «cuenta en pausa», y nunca muestra el `blocked_reason` crudo (viene en inglés del backend).
- `api/merchants.ts`: un 404 del receptor se desambigua con `GET /merchants/{id}` («sin cuenta» frente a «comercio inaccesible»). El ID del comercio va codificado en la ruta.
- TanStack Query 5.108.7 para los datos del servidor:
  - la caché se vacía en cada inicio y cierre de sesión;
  - la clave del receptor incluye el comercio, así que nunca se mezclan datos entre comercios;
  - un 403/404 del receptor invalida la lista de comercios.
- `authorizedCall`: si el servidor rechaza un token que por reloj seguía vigente (sesión revocada), la sesión termina, se borra la caché y la app vuelve a Bienvenida con «Tu sesión terminó. Vuelve a iniciar sesión.»
- Inicio con «jalar para actualizar», y espera mientras la sesión se restaura en vez de redirigir.
- La cuenta se muestra como `···· 0012`, igual que en el Pen; el lector la anuncia como «Cuenta terminada en 0012».

## Red / Green

- Red por aserción: selección 5/5 (+1 al agregar «cambiar»), estado del receptor 4/4, API 4/4, panel 6/6, actualizar 1/1, token revocado 1/1, formato de cuenta 2/2.
- Green: **135/135** en Node 22.18; tsc, lint y Prettier limpios.

## Trazabilidad

| UC → AC → TC | Automatizada | Manual | Resultado |
| --- | --- | --- | --- |
| M07-UC01 → AC01 → TC01 | `merchant-selection.test.ts`; panel: «identifies the only merchant», «helps an operator without merchants», «asks to choose…» | iOS: `operadora.demo` ve la lista de sus dos comercios y elige ([ios-choose-merchant.png](M07/ios-choose-merchant.png)). Android: `operador.c` ve la ayuda sin opción de cobrar ([android-no-merchant.png](M07/android-no-merchant.png)). Android: `operador.d`, con un solo comercio, lo ve identificado ([android-assigned-ready.png](M07/android-assigned-ready.png)) | **PASS** |
| M07-UC02 → AC02 → TC02 | `receiver-status.test.ts`; panel: receptor listo, en pausa (sin texto en inglés) y recarga | iOS: Panadería muestra beneficiario, `···· 0012` y «Listo para cobrar» ([ios-merchant-ready.png](M07/ios-merchant-ready.png)). Café muestra «Cobros en pausa» con el motivo explicado ([ios-merchant-paused.png](M07/ios-merchant-paused.png)) | **PASS** |
| M07-UC03 → AC03 → TC03 | `merchants.test.ts` (404 desambiguado, ruta codificada); panel: «never mixes their data», «removes the merchant content when access is withdrawn», «ends the session when the server rejects the token» | API con token de operador: comercio ajeno → `404`, su receptor → `404`, y no aparece en `GET /merchants`. Android: se desactiva `operador.d` mientras ve su comercio; al actualizar, `GET /merchants 401` → la sesión termina con aviso ([android-access-removed.png](M07/android-access-removed.png)) | **PASS** |

## Hallazgos corregidos durante la verificación

1. Con la sesión revocada en el servidor, la app mostraba «No pudimos cargar…» y conservaba la identidad en pantalla. Ahora termina la sesión (`authorizedCall`).
2. Inicio redirigía a Bienvenida mientras la sesión se restauraba (por ejemplo, al abrir directo en `/home`).
3. Los 14 asteriscos de la cuenta enmascarada se leían mal. Ahora se ve `···· 0012`.

## Límites

- El backend no permite quitar a un operador de un comercio (solo agregarlo), así que el retiro de acceso en vivo se verificó desactivando al operador. El caso 403/404 de un comercio concreto se cubre con pruebas automatizadas y con la verificación por API.
- Desde Inicio todavía no se puede «avanzar» a cobrar: ese flujo es M08. La capacidad (`canCharge`) ya está modelada y se muestra.
- Completitud: 3/3 AC en PASS (100 %).

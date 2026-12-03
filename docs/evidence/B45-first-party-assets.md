# Evidencia — B45 Servir el back office sin recursos de terceros

Ticket: [#124](https://github.com/luisjrez/Tappy/issues/124) · Origen: recorrido visual del 2026-12-01 · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md) · Manifiesto: [B45-first-party-assets.toml](B45-first-party-assets.toml)

> Cambio solo del back office: plantilla base y cabecera CSP. Sin cambios en API ni datos. Datos sintéticos.

## Revisiones y escenario

- **Trazabilidad:** B45-UC01–UC03, B45-AC01–AC03 y B45-VC01. Superficie: back office en navegador y cabeceras HTTP.
- **Modalidad:** comparación. Antes = `main` (HTML y cabeceras) y B44 `43f43fa`, la base inmediata del stack, para las capturas; los dos cargan `rsms.me`. Después = `c8befad` (B45 con la ronda 2 de B44 integrada). Candidato de la ronda 1: `9f948b9` (Red) + `8173f8f` (función). Ronda 2: `3d76b35` (tests y README) + `94687af` (nit de Spec: las páginas revisadas responden `200` sin redirigir). Apilado sobre B44.
- **Entorno:** macOS, Postgres 18.6 aislado, Python 3.14.8 y el navegador de T3. Fecha: 2026-12-01.

## Diseño

- **Fuente:** `templates/base.html` del panel extiende `@core/base.html` de Starlette Admin y sustituye el bloque `fonts`, que hacía `@import` de `https://rsms.me/inter/inter.css`, por la pila tipográfica del sistema (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, …`). Se eligió la fuente del sistema en lugar de alojar Inter: no agrega binarios ni licencias al repositorio.
- **CSP:** `tappy.backoffice.policy.FirstPartyOnly`, un middleware ASGI del panel, agrega a cada respuesta de `/admin`:
  `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'`.
  - `'unsafe-inline'` en scripts y estilos se mantiene porque las plantillas de Starlette Admin traen `<script>` y `<style>` en línea; quitarlo requiere nonces en plantillas de terceros (punto abierto). Aun así, ningún origen externo puede servir scripts, estilos, fuentes, imágenes ni recibir formularios, y el panel no se puede enmarcar.
  - `/password-reset` (B42) no pasa por el middleware del panel y conserva su CSP con nonce.
  - El middleware reemplaza cualquier otra CSP de una página del panel: el panel tiene una sola política. Ninguna página del panel define la suya hoy.
- **README:** la sección del back office documenta los recursos propios, la CSP y por qué se mantiene `'unsafe-inline'`.

## Trazabilidad UC → AC → TC

| UC | AC | TC | Tests | Resultado |
| --- | --- | --- | --- | --- |
| B45-UC01 | B45-AC01 | B45-TC01 | `test_the_panel_references_only_its_own_origin`: login, recuperación, lista y detalle de ventas, lista y detalle de incidencias (con una venta en revisión sembrada) y sus hojas de estilo, sin URLs a otro origen en `href`, `src`, `@import` ni `url()` | PASS |
| B45-UC02 | B45-AC02 | B45-TC02 | `test_the_panel_uses_system_fonts_and_every_linked_asset_is_served`: pila del sistema y sin «Inter Var» en cada página; todos los recursos `/admin/static/` enlazados responden `200`. Manual: capturas y red en VC01 | PASS |
| B45-UC03 | B45-AC03 | B45-TC03 | `test_panel_pages_restrict_styles_and_fonts_to_their_own_origin`: en las seis páginas, ninguna directiva admite otra fuente que `'self'`, `'none'`, `'unsafe-inline'` o `data:`, con `default-src 'self'`, `font-src 'self'`, `style-src 'self' …` y `frame-ancestors 'none'`; `/password-reset` mantiene su CSP con nonce | PASS |

## TDD

**Red** sobre `9f948b9` (panel con B44):

```
E       AssertionError: assert [('/admin/log...r/inter.css')] == []
E         
E         Left contains 4 more items, first extra item: ('/admin/login', 'https://rsms.me/inter/inter.css')
E         Use -v to get more diff
E       assert False
E        +  where False = all(<generator object test_the_panel_uses_system_fonts_and_every_linked_asset_is_served.<locals>.<genexpr> at 0x10dfcb5e0>)
E           AssertionError: /admin/login
E           assert None == "'self'"
E            +  where None = <built-in method get of dict object at 0x10e632b40>('font-src')
E            +    where <built-in method get of dict object at 0x10e632b40> = {}.get
FAILED tests/backoffice/test_first_party_assets.py::test_the_panel_references_only_its_own_origin
FAILED tests/backoffice/test_first_party_assets.py::test_the_panel_uses_system_fonts_and_every_linked_asset_is_served
FAILED tests/backoffice/test_first_party_assets.py::test_panel_pages_restrict_styles_and_fonts_to_their_own_origin
3 failed in 1.72s
```

**Green** (`8173f8f`): 3 passed en `test_first_party_assets.py`; 60 passed en `tests/backoffice`.

**Mutaciones** sobre `3d76b35`, con `tests/backoffice/test_first_party_assets.py` (M6–M8 se agregaron en la ronda 2):

```
M1 plantilla base sin sobrescribir fuentes: 2 failed, 1 passed in 2.30s
    test_the_panel_references_only_its_own_origin
    test_the_panel_uses_system_fonts_and_every_linked_asset_is_served
M2 sin política: 1 failed, 2 passed in 2.46s
    test_panel_pages_restrict_styles_and_fonts_to_their_own_origin
M3 fuentes de cualquier origen: 1 failed, 2 passed in 2.41s
    test_panel_pages_restrict_styles_and_fonts_to_their_own_origin
M4 estilos de cualquier origen: 1 failed, 2 passed in 2.37s
    test_panel_pages_restrict_styles_and_fonts_to_their_own_origin
M5 panel enmarcable: 1 failed, 2 passed in 2.46s
    test_panel_pages_restrict_styles_and_fonts_to_their_own_origin
M6 CDN en script-src: 1 failed, 2 passed in 2.40s
    test_panel_pages_restrict_styles_and_fonts_to_their_own_origin
M7 imágenes de terceros: 1 failed, 2 passed in 2.38s
    test_panel_pages_restrict_styles_and_fonts_to_their_own_origin
M8 default-src abierto: 1 failed, 2 passed in 2.40s
    test_panel_pages_restrict_styles_and_fonts_to_their_own_origin
```

Las 8 se detectan.

## Aplicabilidad por superficie

| Superficie | Aplica | Justificación |
| --- | --- | --- |
| Back office | Sí | Red, cabeceras y capturas abajo |
| Página de restablecimiento (B42) | Sí, sin cambios | Su CSP con nonce se verifica en TC03 y abajo |
| API y datos | No aplica | Sin cambios |

## B45-VC01 — red y panel antes y después

**Cabeceras y referencias externas del HTML:**

```
## main: GET /admin/login
HTTP/1.1 200 OK
content-type: text/html; charset=utf-8
external references:
https://rsms.me/inter/inter.css

## b45: GET /admin/login
HTTP/1.1 200 OK
content-type: text/html; charset=utf-8
content-security-policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'
external references:
(none)
## b45: GET /password-reset
HTTP/1.1 200 OK
content-security-policy: default-src 'none'; script-src 'nonce-…'; style-src 'nonce-…'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'
```

**Red en el navegador** (mismo panel, mismos datos sintéticos de `tappy_demo`):
- Antes, con `main` y con B44 (navegador de T3): cada página pidió `https://rsms.me/inter/inter.css` y `https://rsms.me/inter/font-files/InterVariable.woff2`.
- Después, con `c8befad` (Chrome, contexto aislado): el detalle de venta hizo 10 peticiones, todas a `127.0.0.1:8010`; la consola quedó sin mensajes en el detalle, al abrir el menú y al guardar una nota.

```
GET http://127.0.0.1:8010/admin/sales/{sale} [200]
GET http://127.0.0.1:8010/admin/static/css/vendor/tabler.min.css?v=1.4.0 [200]
GET http://127.0.0.1:8010/admin/static/css/vendor/tabler-theme.min.css?v=1.4.0 [200]
GET http://127.0.0.1:8010/admin/static/css/vendor/fontawesome.min.css?v=7.2.0 [200]
GET http://127.0.0.1:8010/admin/static/css/select2-tabler.css?v=1 [200]
GET http://127.0.0.1:8010/admin/static/js/vendor/jquery.min.js?v=v4.0.0 [200]
GET http://127.0.0.1:8010/admin/static/js/vendor/js.cookie.min.js?v=3.0.8 [200]
GET http://127.0.0.1:8010/admin/static/js/vendor/tabler.min.js?v=1.4.0 [200]
GET http://127.0.0.1:8010/admin/static/js/sa-dom.js?v=1 [200]
GET http://127.0.0.1:8010/admin/static/webfonts/fa-solid-900.woff2 [200]
```

**Comportamiento bajo la CSP** (después): el menú de usuario abre (JavaScript del panel) y el formulario de nota se envía con su token CSRF y muestra «Note added».

| Vista | Antes (B44) | Después |
| --- | --- | --- |
| Detalle de venta en revisión | ![antes](B45/before-sale-review.png) | ![después](B45/after-sale-review.png) |
| Menú de usuario | — | ![después](B45/after-user-menu.png) |
| Nota en una incidencia | — | ![después](B45/after-incident-note.png) |

| Diferencia | Esperado | Observado | Clasificación |
| --- | --- | --- | --- |
| Tipografía | Fuente del sistema en lugar de Inter | San Francisco (macOS) con métricas muy parecidas; nada recortado | Ajuste esperado |
| Fechas en dos líneas en el detalle | Igual que en B44 | Igual que en B44: es el formato con desfase, no un efecto de B45 | Sin regresión |
| Peticiones externas | Ninguna | Ninguna | Ajuste esperado |
| Menús, formularios y mensajes | Igual que antes | Funcionan | Sin regresión |

La prueba «sin red externa» del ticket queda demostrada por construcción: el panel ya no pide nada fuera de su origen (TC01 y la red observada), así que cortar internet no cambia lo que carga. No se desconectó la red de la máquina.

## Checks

`uv run python -m quality.check` con `.env` exportado, sobre `a0c010a` (B45 con B44 final integrado): format, lint, types, hygiene, migrations, tests (827 passed), api y evidence en PASS; B45 APPROVED en `94687af`.

## Umbral

AC PASS / AC aplicables = 3/3 = **100 %**.

## Puntos abiertos

- Quitar `'unsafe-inline'` de `script-src` y `style-src` exige nonces o hashes en las plantillas de Starlette Admin.

## Review Standards/Spec

| Ronda | Revisión | Standards | Spec | Hallazgos |
| --- | --- | --- | --- | --- |
| 1 | `8173f8f` | REQUEST_CHANGES | REQUEST_CHANGES | Standards: README sin la política del panel; el test de CSP solo miraba tres directivas; notas: documentar `'unsafe-inline'` y que el middleware reemplaza otra CSP. Spec: TC01 sin los detalles de venta e incidencia; checks sin registrar. Corregidos en `3d76b35` (la sobrescritura se mantiene y se documenta) |
| 2 | `3d76b35` | APPROVE | APPROVE | Sin hallazgos. Nit de Spec aplicado en `94687af`: cada página revisada debe responder `200` en su propia URL, así un login o una página de error no pasan por la página real |

## Estado final

- **Revisión aprobada:** código `8173f8f`, tests `94687af`. Standards y Spec: APPROVE en la ronda 2, sin hallazgos abiertos.
- **Umbral:** 3/3 = 100 %. Mutaciones: 8 de 8 detectadas.
- **Gate final:** los 8 pasos en PASS (827 tests).

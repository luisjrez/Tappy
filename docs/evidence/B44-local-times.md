# Evidencia — B44 Mostrar fechas del back office en hora local

Ticket: [#123](https://github.com/luisjrez/Tappy/issues/123) · Origen: recorrido visual del 2026-12-01 · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md) · Manifiesto: [B44-local-times.toml](B44-local-times.toml)

> Cambio solo de presentación en el back office. La API sigue en UTC con `Z` (contrato de B40) y los datos guardados no cambian. Datos sintéticos.

## Revisiones y escenario

- **Trazabilidad:** B44-UC01–UC03, B44-AC01–AC03 y B44-VC01. Superficie: back office (`/admin/sales`, `/admin/sales/{id}`, `/admin/exceptions`, `/admin/exceptions/{id}`).
- **Modalidad:** comparación contra `main` `6922ad9`. Apilado sobre B43 (`t3/b43-incident-list`). Candidato de la ronda 1: `488e81b` (Red) + `a96784e` (función). Ronda 2: `43f43fa` (correcciones de la review).
- **Entorno:** macOS, Postgres 18.6 aislado (Colima + Compose), Python 3.14.8 y el navegador de T3 para las capturas. Fecha: 2026-12-01.

## Diseño

- Un filtro Jinja `local_time` en el entorno de plantillas del panel (`tappy.backoffice.admin`) convierte cada fecha a `TAPPY_TIMEZONE` y la muestra como `2026-12-01 08:33:11 CST (-0600)`: la abreviatura y el desfase UTC, para que ninguna abreviatura ambigua (por ejemplo la `CST` de EE. UU.) confunda al soporte.
- Todas las plantillas del panel lo usan: ninguna llama ya a `isoformat()`. Una fecha ausente conserva su texto (`—`, `open`, «not given (dated by reception)»).
- `tests/backoffice/panel_support.py` concentra `csrf` y `sign_in` (con correo y contraseña opcionales); los tests de incidencias y de operadores del panel lo usan y pierden sus copias. Los demás tests de panel conservan las suyas (punto abierto).
- El README del backend documenta que el panel muestra hora local con zona y desfase, mientras la API y los logs siguen en UTC.

## Trazabilidad UC → AC → TC

| UC | AC | TC | Tests | Resultado |
| --- | --- | --- | --- | --- |
| B44-UC01 | B44-AC01 | B44-TC01 | `test_sales_and_their_detail_show_local_times`: reloj fijo a las 05:30 UTC del 30-nov; lista y detalle muestran creación 23:30, vencimiento 23:36 y pago 23:31 del 29-nov en CST (-0600), sin fechas ISO | PASS |
| B44-UC02 | B44-AC02 | B44-TC02 | `test_incidents_and_their_notes_show_local_times`: lista e incidencia muestran apertura y nota en CST, sin fechas ISO | PASS |
| B44-UC03 | B44-AC03 | B44-TC03 | Zona por defecto: `test_sales_and_their_detail_show_local_times` (05:30 UTC del 30-nov se muestra como 23:30 CST del 29-nov, el día local anterior). Otra zona: `test_the_configured_zone_sets_the_day_and_a_missing_bank_time_keeps_its_notice`: con `Europe/Madrid` la misma hora es 06:30 CET (+0100) del 30-nov, nada en CST, y una transferencia sin `datePaid` conserva «not given (dated by reception)» | PASS |

## TDD

**Red** sobre `488e81b` (panel de `main` + B43):

```
E       assert '2026-11-29 23:30:00 CST' in '<!DOCTYPE html>\n<html lang="en"\n      data-bs-theme="light"data-bs-theme-base="stone"data-bs-theme-primary="blue"da...ookies.set(\'timezone\', timezone);\n        }\n        \n    });\n</script>\n        \n        \n    </body>\n</html>'
E       assert '2026-11-29 23:30:00 CST' in '<!DOCTYPE html>\n<html lang="en"\n      data-bs-theme="light"data-bs-theme-base="stone"data-bs-theme-primary="blue"da...ookies.set(\'timezone\', timezone);\n        }\n        \n    });\n</script>\n        \n        \n    </body>\n</html>'
E       assert '2026-11-30 06:30:00 CET' in '<!DOCTYPE html>\n<html lang="en"\n      data-bs-theme="light"data-bs-theme-base="stone"data-bs-theme-primary="blue"da...ookies.set(\'timezone\', timezone);\n        }\n        \n    });\n</script>\n        \n        \n    </body>\n</html>'
FAILED tests/backoffice/test_local_times.py::test_sales_and_their_detail_show_local_times
FAILED tests/backoffice/test_local_times.py::test_incidents_and_their_notes_show_local_times
FAILED tests/backoffice/test_local_times.py::test_the_configured_zone_sets_the_day_and_a_missing_bank_time_keeps_its_notice
3 failed in 2.51s
```

- Antes del commit Red, un script confirmó que el test veía el panel con fechas ISO UTC y no la página de login. También corrigió una expectativa: con la configuración de tests el QR vence a los 360 s (23:36), no a los 900 s.

**Green** (`a96784e`): 3 passed en `test_local_times.py`; 57 passed en `tests/backoffice`. Ronda 2 (`43f43fa`): 57 passed.

**Mutaciones** sobre `a96784e`, con `tests/backoffice/test_local_times.py`:

```
M1 filtro devuelve ISO: 3 failed in 2.45s
    test_sales_and_their_detail_show_local_times
    test_incidents_and_their_notes_show_local_times
M2 ignora la zona: 3 failed in 2.41s
    test_sales_and_their_detail_show_local_times
    test_incidents_and_their_notes_show_local_times
M3 sin abreviatura de zona: 3 failed in 2.45s
    test_sales_and_their_detail_show_local_times
    test_incidents_and_their_notes_show_local_times
M4 vencimiento en ISO: 2 failed, 1 passed in 2.45s
    test_sales_and_their_detail_show_local_times
    test_the_configured_zone_sets_the_day_and_a_missing_bank_time_keeps_its_notice
M5 lista de incidencias en ISO: 1 failed, 2 passed in 2.45s
    test_incidents_and_their_notes_show_local_times
M6 nota en ISO: 1 failed, 2 passed in 2.43s
    test_incidents_and_their_notes_show_local_times
M7 pago en ISO: 1 failed, 2 passed in 2.36s
    test_sales_and_their_detail_show_local_times
```

Las 8 se detectan (la ronda 2 agrega M8, sin desfase UTC).

## Aplicabilidad por superficie

| Superficie | Aplica | Justificación |
| --- | --- | --- |
| Back office | Sí | Comparado abajo con capturas |
| API y contrato | No aplica | Sin cambios: siguen en UTC con `Z` |
| Datos | No aplica | Solo cambia la presentación |

## B44-VC01 — antes y después del panel

Mismos datos sintéticos (recorrido de la API de 79 pasos sobre una base `tappy_demo` desechable) y viewport de 1280×800. **Antes** = servidor con el código de `main` (navegador de T3); **después** = servidor con `43f43fa` (Chrome, capturas a 2×).

| Vista | Antes (`main`) | Después |
| --- | --- | --- |
| Lista de ventas | ![antes](B44/before-sales.png) | ![después](B44/after-sales.png) |
| Detalle de venta en revisión | ![antes](B44/before-sale-review.png) | ![después](B44/after-sale-review.png) |
| Incidencias | ![antes](B44/before-incidents.png) | ![después](B44/after-incidents.png) |

| Diferencia | Esperado | Observado | Clasificación |
| --- | --- | --- | --- |
| Fechas de ventas, intentos, transferencias e incidencias | Hora local con zona y desfase | `2026-12-01T14:33:11.27…+00:00` → `2026-12-01 08:33:11 CST (-0600)` | Ajuste esperado |
| Anchos de columna | Fechas legibles sin recortar | En el detalle, las fechas de intentos y transferencias siguen ocupando dos líneas, ahora por el desfase; nada se recorta | Ajuste esperado |
| Estado del intento de la venta en revisión | Sin relación con B44 | `pending` antes, `expired` después: entre las capturas pasaron más de 15 minutos y abrir el detalle aplica el vencimiento del lado del servidor | Estado distinto por el tiempo, no regresión |
| Importes, estados, referencias y cuentas enmascaradas | Sin cambios | Iguales | Sin regresión |

## Checks

`uv run python -m quality.check` con `.env` exportado:

- **Ronda 1, `04c8dc8`** (código `a96784e` + evidencia de B43 integrada): format, lint, types, hygiene, migrations, tests (824 passed) y api en PASS; evidence bloqueado solo por la review `PENDING`.
- **Final, sobre `a52ab4e` (código `43f43fa`):** un primer intento dio 823 passed y 1 error, el arranque intermitente de Compose en `test_readiness_turns_unavailable_when_local_postgres_stops`, que pasó al repetirlo solo. La repetición completa del gate dio format, lint, types, hygiene, migrations, tests (824 passed), api y evidence en PASS; B44 APPROVED en `43f43fa`.

## Umbral

AC PASS / AC aplicables = 3/3 = **100 %**.

## Puntos abiertos

- Los tests de ventas, comercios, acceso y recuperación del panel todavía repiten `CSRF_FIELD`/`sign_in`; pueden pasar a `panel_support.py` en una limpieza aparte.
- La nota de Standards de construir el evento de pago con `incident_event` no se aplicó: el TC03 necesita un evento sin `datePaid`, y `incident_event` siempre lo incluye (un `datePaid: null` sería evidencia incompleta, otro caso).

## Review Standards/Spec

| Ronda | Revisión | Standards | Spec | Hallazgos |
| --- | --- | --- | --- | --- |
| 1 | `a96784e` | REQUEST_CHANGES | REQUEST_CHANGES | Standards: README sin la hora local del panel; copias de `csrf`/`sign_in` en los tests de incidencias y operadores; notas: desfase UTC, expiración con nombre, helper de evento. Spec: TC03 sin citar el caso de la zona por defecto; checks sin registrar. Corregidos en `43f43fa` salvo el helper de evento (justificado) |
| 2 | `43f43fa` | APPROVE | APPROVE | Sin hallazgos. Spec: el formato con desfase difiere del ejemplo del ticket (anotado en #123); registrar el gate final |

## Estado final

- **Revisión aprobada:** `43f43fa` (código). Standards y Spec: APPROVE en la ronda 2, sin hallazgos abiertos.
- **Umbral:** 3/3 = 100 %. Mutaciones: 8 de 8 detectadas.
- **Gate final:** los 8 pasos en PASS (824 tests).

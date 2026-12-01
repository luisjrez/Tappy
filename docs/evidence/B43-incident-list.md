# Evidencia — B43 Listar incidencias por API y enlazarlas desde la venta

Ticket: [#122](https://github.com/luisjrez/Tappy/issues/122) · Origen: recorrido visual de la API del 2026-12-01 · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md) · Manifiesto: [B43-incident-list.toml](B43-incident-list.toml)

> Verificado con la app real, Postgres aislado y un pey falso. Sin pey real. No cambia dinero, estados ni la resolución de incidencias.

## Revisiones y escenario

- **Trazabilidad:** B43-UC01–UC03, B43-AC01–AC03 y B43-VC01. Superficie: API HTTP (`GET /exceptions`, `exceptions[]` de `GET /sales/{id}`) y contrato OpenAPI.
- **Modalidad:** comparación contra `main` `6922ad9` (B40 integrado). Candidato de la ronda 1: `7e983fe` (Red) + `344b361` (función) + `20cec0a` (test de B20 que fija el detalle de venta). Ronda 2: `dd6e567` (nits de Standards).
- **Entorno:** macOS, Postgres 18.6 aislado (Colima + Compose) y Python 3.14.8. Fecha: 2026-12-01.

## Diseño

- **`GET /exceptions`** (solo administradores, por el `ADMINISTRATOR` del router): devuelve `{"items"}` con las incidencias abiertas en orden de apertura. Usa la misma consulta que la lista del panel (`open_exceptions`), que gana `sale_id`; el panel no cambia.
- **Id en la venta:** cada entrada de `exceptions[]` del detalle de venta incluye `id`, así un administrador abre, anota o concilia la incidencia desde la venta. Los operadores ven el id, pero siguen recibiendo `403` en `/exceptions`.
- **Sin paginación:** igual que la lista del panel, que ya muestra todas las abiertas. Si el volumen crece, la paginación va en un ticket aparte con el mismo cursor que `GET /sales`.
- **Refactor:** `short_payment`, `PRICE` y `SHORT` pasan de `test_exception_review.py` a `tests/sales/incident_support.py`, compartidos por B32 y B43 sin importar de otro módulo de test.
- **Contrato:** `openapi.json` regenerado; README del backend actualizado.
- **Ronda 2 (nits de Standards):** `ExceptionDetailResponse` hereda de `IncidentSummaryResponse` (en el JSON del detalle, `provider_transaction_id` y `resolved_at` pasan después de `created_at`; mismos campos y tipos); `sale_id` se compara con `is not None`; los tests construyen los eventos con `incident_event(**cambios)` y el TC01 afirma `msg_orphan` directamente.

## Trazabilidad UC → AC → TC

| UC | AC | TC | Tests | Resultado |
| --- | --- | --- | --- | --- |
| B43-UC01 | B43-AC01 | B43-TC01 | `test_an_admin_lists_the_open_incidents_in_opening_order`: incidencia de importe distinto, incidencia de evento sin venta y una resuelta → las dos abiertas, en orden, con id, motivo, venta o evento e importes; la resuelta no aparece | PASS |
| B43-UC02 | B43-AC02 | B43-TC02 | `test_the_incident_id_of_a_sale_opens_the_same_incident`: el id de `exceptions[]` abre la misma incidencia (motivo, venta e importes) y la nota y la conciliación lo aceptan (`201`, `202`) | PASS |
| B43-UC03 | B43-AC03 | B43-TC03 | `test_operators_and_anonymous_callers_cannot_list_incidents`: operador `403`, anónimo `401`, sin `items` | PASS |

## TDD

**Red** sobre `7e983fe` (código de `main`):

```
E       assert 404 == <HTTPStatus.OK: 200>
E        +  where 404 = <Response [404 Not Found]>.status_code
E        +  and   <HTTPStatus.OK: 200> = HTTPStatus.OK
E       KeyError: 'id'
E       assert (404, 404) == (<HTTPStatus....HORIZED: 401>)
E         
E         At index 0 diff: 404 != <HTTPStatus.FORBIDDEN: 403>
E         Use -v to get more diff
FAILED tests/sales/test_incident_list.py::test_an_admin_lists_the_open_incidents_in_opening_order
FAILED tests/sales/test_incident_list.py::test_the_incident_id_of_a_sale_opens_the_same_incident
FAILED tests/sales/test_incident_list.py::test_operators_and_anonymous_callers_cannot_list_incidents
3 failed in 2.03s
```

- `GET /exceptions` no existía (`404`) y `exceptions[]` no traía `id`.
- En el Green, el TC01 falló una vez por una expectativa mal escrita: la incidencia de importe distinto llega por webhook, así que su `event_id` es `msg_short` y no `null`. Se corrigió el test, no el código.

**Green** (`344b361`): 3 passed en `tests/sales/test_incident_list.py`; 59 passed junto con B32 (API y panel de incidencias) y el contrato.

**Mutaciones** sobre `344b361`, con `tests/sales/test_incident_list.py`:

```
M1 lista incluye resueltas: 1 failed, 2 passed in 2.15s
    test_an_admin_lists_the_open_incidents_in_opening_order
M2 orden inverso: 1 failed, 2 passed in 1.99s
    test_an_admin_lists_the_open_incidents_in_opening_order
M3 sin sale_id: 1 failed, 2 passed in 2.08s
    test_an_admin_lists_the_open_incidents_in_opening_order
M4 id de venta en lugar del de la incidencia: 1 failed, 2 passed in 2.02s
    test_the_incident_id_of_a_sale_opens_the_same_incident
M5 lista abierta a operadores: 1 failed, 2 passed in 2.04s
    test_operators_and_anonymous_callers_cannot_list_incidents
```

Las 5 se detectan.

## Cambios en tests anteriores

- `tests/sales/test_payment_exceptions.py::test_a_short_own_transfer_is_kept_and_opens_an_incident_without_covering_the_sale` (B20) compara `exceptions[]` completo; ahora espera también el `id`, tomado de la base. El gate de la ronda 1 lo detectó (`20cec0a`); el nombre del test no cambia y su manifiesto sigue vigente.

## Aplicabilidad por superficie

| Superficie | Aplica | Justificación |
| --- | --- | --- |
| API | Sí | Operación nueva y campo nuevo en el detalle de venta |
| Contrato OpenAPI | Sí | Comparado abajo contra `main` |
| Back office | No aplica | La lista del panel usa la misma consulta, sin cambios visibles; sus tests siguen en verde |

## B43-VC01 — contrato y API

**Antes** = `main` `6922ad9` (mismo escenario sobre el código de `main`); **después** = `344b361`. Datos sintéticos en bases desechables.

**Antes:**

```
### Lista de incidencias (admin)
GET /exceptions -> 404 {"detail": "Not Found"}
### Detalle de venta: exceptions[]
[
  {
    "reason": "amount_mismatch",
    "expected_amount_cents": 30000,
    "received_amount_cents": 25000,
    "created_at": "2026-12-01T14:16:32.988280Z",
    "resolved_at": null
  }
]
### Operador GET /exceptions -> 404
### Anónimo GET /exceptions -> 404
```

**Después:**

```
### Lista de incidencias (admin)
GET /exceptions -> 200
{
  "items": [
    {
      "id": "9507f03e-3421-42cb-a564-0f1ddb69d96d",
      "reason": "amount_mismatch",
      "sale_id": "e2b1a8a2-fb48-4616-b0fa-b56d5f2a79ca",
      "sale_reference": "6KT0E6MRZZ",
      "event_id": "msg_short",
      "expected_amount_cents": 30000,
      "received_amount_cents": 25000,
      "created_at": "2026-12-01T14:07:18.497730Z"
    },
    {
      "id": "17181e7f-c485-47d4-b08c-31baa15d2764",
      "reason": "unassociated",
      "sale_id": null,
      "sale_reference": null,
      "event_id": "msg_orphan",
      "expected_amount_cents": null,
      "received_amount_cents": 10000,
      "created_at": "2026-12-01T14:07:18.533747Z"
    }
  ]
}
### Detalle de venta: exceptions[]
[
  {
    "id": "9507f03e-3421-42cb-a564-0f1ddb69d96d",
    "reason": "amount_mismatch",
    "expected_amount_cents": 30000,
    "received_amount_cents": 25000,
    "created_at": "2026-12-01T14:07:18.497730Z",
    "resolved_at": null
  }
]
### GET /exceptions/{id de la venta} -> 200 reason=amount_mismatch
### Operador GET /exceptions -> 403
### Anónimo GET /exceptions -> 401
### OpenAPI: operaciones añadidas ['GET /exceptions'] eliminadas []
### OpenAPI: schemas añadidos ['IncidentListResponse', 'IncidentSummaryResponse'] eliminados []
### OpenAPI: ExceptionResponse cambia; campos antes ['created_at', 'expected_amount_cents', 'reason', 'received_amount_cents', 'resolved_at'] después ['created_at', 'expected_amount_cents', 'id', 'reason', 'received_amount_cents', 'resolved_at']; requeridos después ['id', 'reason', 'expected_amount_cents', 'received_amount_cents', 'created_at', 'resolved_at']
### OpenAPI: operaciones existentes con cambios [] (directos)
```

- **Operación existente afectada:** `GET /sales/{sale_id}` cambia a través de `ExceptionResponse`, que gana `id`; su definición de operación no cambia.
- **Antes → después:** `GET /exceptions` pasa de `404` a `200` (admin), `403` (operador) y `401` (anónimo); `exceptions[]` pasa a incluir `id`.
- **Efecto en clientes:** una operación nueva y un campo nuevo, siempre presente en la respuesta, dentro de `ExceptionResponse` (detalle de venta). Ninguna petición cambia y ningún campo desaparece, así que un cliente generado desde `main` sigue funcionando.

## Checks

`uv run python -m quality.check` con `.env` exportado:

- **Ronda 1, `db77389`:** 819 passed, 1 failed y 1 error. El fallo era real: el test de B20 que compara `exceptions[]` completo (corregido en `20cec0a`). El error fue el arranque intermitente de Compose en `test_local_data_survives_database_recreation_and_stays_out_of_test_server`, que pasó al repetirlo solo.
- **Ronda 1, `dd8eb13`:** format, lint, types, hygiene, migrations, tests (821 passed) y api en PASS; evidence bloqueado solo por la review `PENDING`.
- **Final, sobre `8b336ad` (código `dd6e567`):** format, lint, types, hygiene, migrations, tests (821 passed), api y evidence en PASS; B43 APPROVED en `dd6e567`.

## Umbral

AC PASS / AC aplicables = 3/3 = **100 %**.

## Puntos abiertos

- Paginación de `GET /exceptions` y de la lista del panel: [#125](https://github.com/luisjrez/Tappy/issues/125).

## Review Standards/Spec

| Ronda | Revisión | Standards | Spec | Hallazgos |
| --- | --- | --- | --- | --- |
| 1 | `344b361` → `dd8eb13` | APPROVE (en `dd8eb13`) con nits | REQUEST_CHANGES | Spec: VC01 sin el antes de `main` y checks sin registrar (corregidos en `dd8eb13`); paginación → #125. Standards: `is not None`, test que comparaba un literal consigo mismo, campos repetidos entre resúmenes y detalle, eventos de test construidos a mano (aplicados en la ronda 2) |
| 2 | `dd6e567` | APPROVE | APPROVE | Sin hallazgos nuevos. Spec pide registrar el gate final sobre `dd6e567` (abajo) |

## Estado final

- **Revisión aprobada:** `dd6e567` (código). Standards y Spec: APPROVE en la ronda 2, sin hallazgos abiertos.
- **Umbral:** 3/3 = 100 %. Mutaciones: 5 de 5 detectadas.
- **Gate final:** los 8 pasos en PASS (821 tests).
- **Seguimiento:** paginación en #125.

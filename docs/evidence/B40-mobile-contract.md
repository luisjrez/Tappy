# Evidencia — B40 Verificar contrato común para mobile

Ticket: [#48](https://github.com/luisjrez/Tappy/issues/48) · Historia: [H8 #8](https://github.com/luisjrez/Tappy/issues/8) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md) · Manifiesto: [B40-mobile-contract.toml](B40-mobile-contract.toml)

> Verificado con la app real, Postgres aislado y un pey falso que responde con los ejemplos oficiales. **Sin pey real.** El contrato se verifica para el canal QR. Celular y enlace comparten reglas, pero no se exigen a los clientes mientras el producto no los comprometa (pregunta abierta 1 de `PRODUCT_BASE.md`). El enlace además sigue limitado a `test` (#119).

## Revisiones y escenario

- **Trazabilidad:** B40-UC01–UC03, B40-AC01–AC03 y B40-VC01. Superficie: contrato HTTP/OpenAPI, ejemplos canónicos y respuestas del recorrido acceso → venta → QR → recuperación → pago → historial → resumen → comprobante.
- **Modalidad:** comparación. El OpenAPI ya existía, generado por FastAPI pero sin publicar. La base es el OpenAPI de la app en B39 (`6009257`), publicado tal cual en el Red (`eb03c6e`). El resultado es `804f474`.
- **Base y revisiones:** rama B39 `6009257` ([PR #120](https://github.com/luisjrez/Tappy/pull/120)), stack #68. Candidato de la ronda 1: `eb03c6e` (Red, con el OpenAPI base publicado) + `804f474` (función).
- **Entorno:** macOS, Postgres 18.6 aislado (Colima + Compose) y Python 3.14.8. Fecha: 2026-11-30 (UTC). Ejecutor: sesión local de desarrollo del autor del PR.

## Diseño

- **Contrato publicado:** `apps/backend/contracts/api/openapi.json` se genera desde la app con `uv run python -m quality.openapi`. `test_the_published_openapi_matches_the_application` falla si la app y el archivo difieren, así que cualquier cambio de ruta o DTO obliga a publicar el contrato en el mismo cambio.
- **Errores documentados sin cambiar las respuestas:** `tappy.platform.contract` define `ErrorResponse` (`{"detail": "…"}`) y el helper `failure(description)`, que da cuerpo a cada 4xx/5xx que ya estaba descrito. Además:
  - `AUTHENTICATED`, `ADMINISTRATOR` y `OPERATOR` documentan `401`/`403` por router o por ruta, según la dependencia de rol que ya existía.
  - **`422` con dos formas reales:** la validación de entrada responde `{"detail": [{"type", "loc", "msg"}]}` y las reglas de dominio responden `{"detail": "…"}` (por ejemplo, un importe fuera de rango). FastAPI documentaba solo la primera, y con campos (`input`, `ctx`) que el manejador de B10 nunca devuelve. `TappyApi.openapi()` redefine `HTTPValidationError` como `anyOf` de `ValidationErrorResponse` y `ErrorResponse`, y da ese cuerpo a todo `422`.
  - No cambia ningún status ni cuerpo en ejecución: los 15 snapshots de `quality.api_snapshots` siguen sin diferencias.
- **Ejemplos canónicos** (`contracts/api/examples/*.json`, 14): son respuestas reales del recorrido QR y de sus errores. Los ids, la referencia y las horas son sintéticos (UUID fijos, `K7Q2M9X4TB`, base `2026-11-30T18:00:00Z`) y no hay datos personales ni bancarios. Cada uno declara operación y status, y se valida contra `openapi.json` con `jsonschema` (Draft 2020-12, dependencia de desarrollo).
- **Convenciones** (`contracts/api/README.md`, enlazado desde el README del backend): centavos enteros en MXN sin conversión, horas UTC con `Z`, estados y su significado (`paid` solo por evidencia verificada), tabla de errores, idempotencia y recuperación, y canales comprometidos.
- **Sin endpoints ni versiones nuevas.**

## Trazabilidad UC → AC → TC

| UC | AC | TC | Tests | Resultado |
| --- | --- | --- | --- | --- |
| B40-UC01 | B40-AC01 | B40-TC01 | `test_the_published_openapi_matches_the_application`; `test_every_error_answer_documents_its_json_body`; `test_every_authenticated_operation_documents_401`; `test_the_canonical_examples_cover_money_dates_states_and_errors` (los 14 ejemplos requeridos: centavos, fechas UTC, estados `open`/`paid`/`pending`/`reconciling`, errores `401`/`404`/`409`/`422`×2/`429`); `test_each_canonical_example_conforms_to_the_published_contract` (esquema + horas UTC); regresión QR del núcleo: `test_a_rehearsal_with_a_client_retry_a_restart_and_repeated_evidence_keeps_one_reception` (B35) | PASS |
| B40-UC02 | B40-AC02 | B40-TC02 | `test_invalid_money_is_rejected_explicitly_without_creating_a_sale` (`10.5`, `"30000"`, `true`, `null` → `422` con lista; `0`, `-100`, máximo + 1 → `422` con mensaje; las dos formas conformes al contrato y 0 ventas); `test_an_unknown_payment_status_from_the_provider_never_marks_a_sale_paid` (`REFUNDED`, `paid`, `SETTLED`, `null` en la consulta QR → 0 evidencias, venta `open`); `test_an_unknown_provider_event_never_marks_a_sale_paid` (`codi.qr.payment_reversed` → `204`, evento `unmatched`, venta `open`) | PASS |
| B40-UC03 | B40-AC03 | B40-TC03 | `test_a_client_recovers_its_sale_and_attempt_after_a_restart_with_the_same_keys`: venta y QR con sus claves, reinicio de la app, la misma clave devuelve la misma venta (`200`) y el mismo intento (`200`) con un solo `POST` a pey; misma clave con otro importe → `409`; pago → `paid`, historial, resumen y comprobante. Cada respuesta es conforme al contrato, tiene la forma de su ejemplo canónico y horas UTC. Celular y enlace no se exigen (no comprometidos) | PASS |

## TDD

**Red** sobre `eb03c6e` (código de `6009257`, con el OpenAPI de entonces publicado tal cual):

```
FAILED tests/contract/test_mobile_contract.py::test_every_error_answer_documents_its_json_body
FAILED tests/contract/test_mobile_contract.py::test_every_authenticated_operation_documents_401
FAILED tests/contract/test_mobile_contract.py::test_the_canonical_examples_cover_money_dates_states_and_errors
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[attempt-qr-pending]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[attempt-reconciling]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[error-amount-out-of-range]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[error-idempotency-conflict]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[error-invalid-money]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[error-not-found]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[error-quota]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[error-unauthenticated]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[receipt]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[sale-created]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[sale-history]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[sale-paid]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[sale-repeated]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[summary-daily]
FAILED tests/contract/test_mobile_contract.py::test_invalid_money_is_rejected_explicitly_without_creating_a_sale[10.5-error-invalid-money]
FAILED tests/contract/test_mobile_contract.py::test_invalid_money_is_rejected_explicitly_without_creating_a_sale[30000-error-invalid-money]
FAILED tests/contract/test_mobile_contract.py::test_invalid_money_is_rejected_explicitly_without_creating_a_sale[True-error-invalid-money]
FAILED tests/contract/test_mobile_contract.py::test_invalid_money_is_rejected_explicitly_without_creating_a_sale[None-error-invalid-money]
FAILED tests/contract/test_mobile_contract.py::test_invalid_money_is_rejected_explicitly_without_creating_a_sale[0-error-amount-out-of-range]
FAILED tests/contract/test_mobile_contract.py::test_invalid_money_is_rejected_explicitly_without_creating_a_sale[-100-error-amount-out-of-range]
FAILED tests/contract/test_mobile_contract.py::test_invalid_money_is_rejected_explicitly_without_creating_a_sale[50001-error-amount-out-of-range]
FAILED tests/contract/test_mobile_contract.py::test_a_client_recovers_its_sale_and_attempt_after_a_restart_with_the_same_keys
25 failed, 6 passed in 7.07s
```

- Motivos: 43 errores sin cuerpo documentado, 18 operaciones autenticadas sin `401`, ejemplos inexistentes, y el `422` de dominio (`{"detail": "Amount must be …"}`) fuera del esquema `HTTPValidationError`.
- Pasaban ya los 6 tests de guarda: la deriva (el archivo publicado era el de la app) y los estados desconocidos del proveedor (4 estados + evento). Las mutaciones M6/M7 demuestran que detectan una confirmación por estado o evento desconocido.

**Green** (`804f474`): 31 passed en `tests/contract`.

**Refactor:** las descripciones de error repetidas pasan a `failure(...)` y las respuestas de rol a constantes compartidas (`AUTHENTICATED`, `ADMINISTRATOR`, `OPERATOR`); el contrato del `422` se define una sola vez en `TappyApi`.

**Mutaciones** sobre `804f474`, con `tests/contract` (31 tests). Con el `openapi.json` publicado intacto:

```
M1 ventas sin 401 documentado: 1 failed, 30 passed in 6.82s
    test_the_published_openapi_matches_the_application
M2 errores sin cuerpo: 1 failed, 30 passed in 6.68s
    test_the_published_openapi_matches_the_application
M3 422 de dominio sin documentar: 1 failed, 30 passed in 6.86s
    test_the_published_openapi_matches_the_application
M4 contrato sin postproceso: 1 failed, 30 passed in 6.58s
    test_the_published_openapi_matches_the_application
M5 dinero convertido en silencio: 2 failed, 29 passed in 6.65s
    test_invalid_money_is_rejected_explicitly_without_creating_a_sale[30000-error-invalid-money]
    test_invalid_money_is_rejected_explicitly_without_creating_a_sale[True-error-invalid-money]
M6 estado desconocido de consulta como pagado: 3 failed, 28 passed in 6.62s
    test_an_unknown_payment_status_from_the_provider_never_marks_a_sale_paid[REFUNDED]
    test_an_unknown_payment_status_from_the_provider_never_marks_a_sale_paid[paid]
M7 evento desconocido como pago: 1 failed, 30 passed in 6.63s
    test_an_unknown_provider_event_never_marks_a_sale_paid
M8 ejemplo con importe en texto: 1 failed, 30 passed in 6.66s
    test_each_canonical_example_conforms_to_the_published_contract[sale-paid]
```

Las mismas mutaciones de contrato (M1–M4) regenerando `openapi.json` con la mutación aplicada, para comprobar que también las detectan las pruebas de contenido y no solo la de deriva:

```
M1 ventas sin 401 documentado (contrato regenerado): 3 failed, 28 passed in 6.71s
    test_every_authenticated_operation_documents_401
    test_each_canonical_example_conforms_to_the_published_contract[error-unauthenticated]
M2 errores sin cuerpo (contrato regenerado): 5 failed, 26 passed in 6.59s
    test_every_error_answer_documents_its_json_body
    test_each_canonical_example_conforms_to_the_published_contract[error-idempotency-conflict]
M3 422 de dominio sin documentar (contrato regenerado): 4 failed, 27 passed in 6.71s
    test_each_canonical_example_conforms_to_the_published_contract[error-amount-out-of-range]
    test_invalid_money_is_rejected_explicitly_without_creating_a_sale[0-error-amount-out-of-range]
M4 contrato sin postproceso (contrato regenerado): 5 failed, 26 passed in 6.60s
    test_every_error_answer_documents_its_json_body
    test_each_canonical_example_conforms_to_the_published_contract[error-amount-out-of-range]
```

Las 12 se detectan.

## Aplicabilidad por superficie

| Superficie | Aplica | Justificación |
| --- | --- | --- |
| Contrato OpenAPI | Sí | Comparado abajo contra la base |
| API (respuestas en ejecución) | Sí | Sin cambios: snapshots y tests anteriores sin diferencias; respuestas del recorrido validadas contra el contrato |
| Ejemplos canónicos | Sí, nuevos | Validados contra el contrato y contra el recorrido vivo |
| Panel / mobile | No aplica | No hay cliente móvil en el repo; el panel no cambia |

## B40-VC01 — contrato y API

**Antes** = OpenAPI de la app en `6009257` (publicado en `eb03c6e`); **después** = `804f474`.

```
schemas añadidos: ['ErrorResponse', 'ValidationErrorResponse', 'ValidationIssue']
schemas eliminados: ['ValidationError']
schemas cambiados: ['HTTPValidationError']
HTTPValidationError antes: {"properties": {"detail": {"items": {"$ref": "#/components/schemas/ValidationError"}, "type": "array", "title": "Detail"}}, "type": "object", "title": "HTTPValidationError"}
HTTPValidationError después: {"title": "InvalidRequest", "anyOf": [{"$ref": "#/components/schemas/ValidationErrorResponse"}, {"$ref": "#/components/schemas/ErrorResponse"}]}
ValidationError antes: {"properties": {"loc": {"items": {"anyOf": [{"type": "string"}, {"type": "integer"}]}, "type": "array", "title": "Location"}, "msg": {"type": "string", "title": "Message"}, "type": {"type": "string", "title": "Error Type"}, "input": {"title": "Input"}, "ctx": {"type": "object", "title": "Context"}}, "type": "object", "required": ["loc", "msg", "type"], "title": "ValidationError"}
ValidationIssue después: {"properties": {"type": {"title": "Type", "type": "string"}, "loc": {"items": {"anyOf": [{"type": "string"}, {"type": "integer"}]}, "title": "Loc", "type": "array"}, "msg": {"title": "Msg", "type": "string"}}, "required": ["type", "loc", "msg"], "title": "ValidationIssue", "type": "object"}
operaciones añadidas/eliminadas: [] []
```

| Operación | Respuestas añadidas | Eliminadas | Errores que ganan cuerpo | 2xx y petición iguales |
| --- | --- | --- | --- | --- |
| `POST /auth/login` | — | — | 401 | sí |
| `POST /auth/refresh` | — | — | 401 | sí |
| `POST /auth/logout` | 401 | — | — | sí |
| `POST /auth/password-reset/confirm` | — | — | 400, 422 | sí |
| `GET /auth/me` | — | — | 401 | sí |
| `GET /operators` | — | — | 401, 403 | sí |
| `POST /operators` | — | — | 401, 403, 409, 422 | sí |
| `GET /operators/{reference}` | — | — | 401, 403, 404 | sí |
| `POST /operators/{reference}/deactivate` | — | — | 401, 403, 404 | sí |
| `GET /merchants` | 401 | — | — | sí |
| `POST /merchants` | 401, 403 | — | — | sí |
| `GET /merchants/{merchant_id}` | 401 | — | 404 | sí |
| `POST /merchants/{merchant_id}/members` | 401, 403 | — | 404 | sí |
| `PUT /merchants/{merchant_id}/receiver` | 401, 403 | — | 404 | sí |
| `GET /merchants/{merchant_id}/receiver` | 401 | — | 404 | sí |
| `POST /merchants/{merchant_id}/issuance-check` | 401 | — | 404, 409 | sí |
| `POST /sales` | 401, 403 | — | 404, 409 | sí |
| `GET /sales` | 401 | — | 404, 422 | sí |
| `GET /sales/{sale_id}` | 401 | — | 404 | sí |
| `GET /sales/{sale_id}/receipt` | 401 | — | 404 | sí |
| `POST /sales/{sale_id}/attempts` | 401, 403 | — | 404, 409, 422, 502 | sí |
| `GET /merchants/{merchant_id}/summary/daily` | 401 | — | 404 | sí |
| `GET /merchants/{merchant_id}/summary` | 401 | — | 404 | sí |
| `GET /exceptions/{exception_id}` | 401, 403 | — | 404 | sí |
| `POST /exceptions/{exception_id}/notes` | 401, 403 | — | 404 | sí |
| `POST /exceptions/{exception_id}/reconciliation` | 401, 403 | — | 404, 409 | sí |
| `POST /webhooks/pey` | — | — | 400, 401, 413, 503 | sí |

operaciones: 30; con cambios: 27

**Efecto en clientes:**
- Ninguna operación cambia su petición ni sus respuestas `2xx`, y no se añaden ni quitan operaciones.
- Los errores ganan un esquema que describe lo que ya devolvían.
- Las rutas autenticadas declaran el `401`/`403` que ya respondían.
- El `422` documenta sus dos formas reales. `ValidationError` (con `input`/`ctx`, que nunca se devolvían) se reemplaza por `ValidationIssue` (`type`, `loc`, `msg`).
- Un cliente generado desde la base sigue funcionando. Un cliente generado desde el nuevo contrato puede leer todos los errores.

**Respuestas en ejecución:** `quality.api_snapshots` compara los 15 casos sin autenticación con sus baselines aprobadas, sin diferencias (paso `api` del gate). El recorrido de TC03 valida 10 respuestas vivas contra el contrato y contra la forma de su ejemplo.

## Checks

`uv run python -m quality.check` sobre el candidato (`804f474` + esta evidencia), con `.env` exportado:

- format, lint, types (mypy strict) y hygiene: PASS;
- migrations: PASS (sin migraciones nuevas);
- tests: PASS, 808 passed, con Postgres real aislado;
- api: PASS, 15 contratos sin diferencias;
- evidence: B01–B39 y B41–B42 APPROVED. B40 al 100 % y bloqueado solo porque la review está `PENDING`.

El primer gate, sobre `804f474` sin evidencia, dio un error en `test_readiness_turns_unavailable_when_local_postgres_stops`: Docker Compose no levantó el contenedor (el fallo intermitente ya registrado en B37). El test pasó al repetirlo solo, y en el gate de arriba.

## Umbral

AC PASS / AC aplicables = 3/3 = **100 %**.

## Puntos abiertos

- **Canales extra:** celular y enlace no forman parte del contrato verificado. Si el producto los compromete, se agregan ejemplos y un recorrido por canal (el enlace depende de #112 y #119).
- **Formas del `422`:** se documentan las dos formas en lugar de unificarlas. Unificarlas cambiaría respuestas que ya fijan los tests existentes; si se decide, es un cambio de contrato con su propio ticket.

## Review Standards/Spec

| Ronda | Revisión | Standards | Spec | Hallazgos |
| --- | --- | --- | --- | --- |
| 1 | `804f474` | pendiente | pendiente | — |

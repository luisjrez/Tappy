# Evidencia — B40 Verificar contrato común para mobile

Ticket: [#48](https://github.com/luisjrez/Tappy/issues/48) · Historia: [H8 #8](https://github.com/luisjrez/Tappy/issues/8) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md) · Manifiesto: [B40-mobile-contract.toml](B40-mobile-contract.toml)

> Verificado con la app real, Postgres aislado y un pey falso que responde con los ejemplos oficiales. **Sin pey real.** El contrato se verifica para el canal QR. Celular y enlace comparten reglas, pero no se exigen a los clientes mientras el producto no los comprometa (pregunta abierta 1 de `PRODUCT_BASE.md`). El enlace además sigue limitado a `test` (#119).

## Revisiones y escenario

- **Trazabilidad:** B40-UC01–UC03, B40-AC01–AC03 y B40-VC01. Superficie: contrato HTTP/OpenAPI, ejemplos canónicos y respuestas del recorrido acceso → venta → QR → recuperación → pago → historial → resumen → comprobante.
- **Modalidad:** comparación. El OpenAPI ya existía, generado por FastAPI pero sin publicar. La base es el OpenAPI de la app en B39 (`6009257`), publicado tal cual en el Red (`eb03c6e`). El resultado es `c6c9d0b`.
- **Base y revisiones:** rama B39 `6009257` ([PR #120](https://github.com/luisjrez/Tappy/pull/120)), stack #68. Candidato de la ronda 1: `eb03c6e` (Red, con el OpenAPI base publicado) + `804f474` (función). Ronda 2: `5c2cdb1` (Red) + `cb8e21f` (función). Ronda 3, nits de la ronda 2: `ef1f792` (Red) + `c6c9d0b`.
- **Entorno:** macOS, Postgres 18.6 aislado (Colima + Compose) y Python 3.14.8. Fecha: 2026-11-30 (UTC). Ejecutor: sesión local de desarrollo del autor del PR.

## Diseño

- **Contrato publicado:** `apps/backend/contracts/api/openapi.json` se genera desde la app con `uv run python -m quality.openapi`. `test_the_published_openapi_matches_the_application` compara el archivo, byte a byte, con lo que escribe ese generador, así que cualquier cambio de ruta, DTO o formato obliga a publicar el contrato en el mismo cambio.
- **Errores documentados sin cambiar las respuestas:** `tappy.platform.contract` define `ErrorResponse` (`{"detail": "…"}`) y el helper `failure(description)`, que da cuerpo a cada 4xx/5xx que ya estaba descrito. Además:
  - `AUTHENTICATED`, `ADMINISTRATOR` y `OPERATOR` documentan `401`/`403` por router o por ruta, según la dependencia de rol que ya existía.
  - **`422` con dos formas reales:** la validación de entrada responde `{"detail": [{"type", "loc", "msg"}]}` y las reglas de dominio responden `{"detail": "…"}` (por ejemplo, un importe fuera de rango). FastAPI documentaba solo la primera, y con campos (`input`, `ctx`) que el manejador de B10 nunca devuelve. `TappyApi.openapi()` toma el OpenAPI de FastAPI (`super().openapi()`), reemplaza `HTTPValidationError` por `InvalidRequest` (clave y título iguales), un `anyOf` de `ValidationErrorResponse` y `ErrorResponse`, y da ese cuerpo a todo `422`.
  - **`500` de B34:** toda operación documenta `{"detail": "Internal server error", "reference": "…"}` (`InternalErrorResponse`) y la cabecera `X-Request-ID`, que es la misma referencia de los logs.
  - No cambia ningún status ni cuerpo en ejecución: los 15 snapshots de `quality.api_snapshots` siguen sin diferencias.
- **Ejemplos canónicos** (`contracts/api/examples/*.json`, 18): son respuestas reales del acceso (login, renovación, `/auth/me`), del recorrido QR y de sus errores (incluido el `500`). Los ids, tokens, referencias y horas son sintéticos (UUID fijos, `synthetic-access-token-…`, `K7Q2M9X4TB`, base `2026-11-30T18:00:00Z`) y no hay datos personales ni bancarios; el correo es el de la identidad de prueba en `tappy.example`. Cada ejemplo se compara con la forma de la misma respuesta producida en vivo por un test. Cada uno declara operación y status, y se valida contra `openapi.json` con `jsonschema` (Draft 2020-12, dependencia de desarrollo).
- **Convenciones** (`contracts/api/README.md`, enlazado desde el README del backend): centavos enteros en MXN sin conversión, horas UTC con `Z`, estados y su significado (`paid` solo por evidencia verificada), acceso y renovación de sesión, `X-Request-ID`, tabla de errores (con `500`), idempotencia y recuperación, y canales comprometidos.
- **Sin endpoints ni versiones nuevas.**

## Trazabilidad UC → AC → TC

| UC | AC | TC | Tests | Resultado |
| --- | --- | --- | --- | --- |
| B40-UC01 | B40-AC01 | B40-TC01 | `test_the_published_openapi_matches_the_application` (igual al generador); `test_every_error_answer_documents_its_json_body`; `test_every_authenticated_operation_documents_401`; `test_every_operation_documents_the_unexpected_error_and_its_reference`; `test_a_contract_that_fails_to_be_documented_is_not_served_undocumented`; `test_the_canonical_examples_cover_money_dates_states_and_errors` (los 18 ejemplos requeridos: sesión e identidad, centavos, fechas UTC con `Z`, estados `open`/`paid`/`pending`/`reconciling`, errores `401`/`404`/`409`/`422`×2/`429`/`500`); `test_each_canonical_example_conforms_to_the_published_contract` (esquema + horas UTC con `Z`); regresión QR del núcleo: `test_a_rehearsal_with_a_client_retry_a_restart_and_repeated_evidence_keeps_one_reception` (B35); regresión de acceso: `test_active_operator_logs_in_and_reads_own_identity`, `test_requests_without_valid_token_are_rejected`, `test_renewal_issues_working_tokens_and_retires_the_previous_pair`, `test_reused_refresh_token_fails_and_revokes_the_whole_session` (B05–B06); regresión del `500`: `test_an_unexpected_error_answers_a_reference_and_logs_it_without_sensitive_data` (B34) | PASS |
| B40-UC02 | B40-AC02 | B40-TC02 | `test_invalid_money_is_rejected_explicitly_without_creating_a_sale` (`10.5`, `"30000"`, `true`, `null` → `422` con lista; `0`, `-100`, máximo + 1 → `422` con mensaje; las dos formas conformes al contrato y 0 ventas); `test_an_unknown_payment_status_from_the_provider_never_marks_a_sale_paid` (`REFUNDED`, `paid`, `SETTLED`, `null` en la consulta QR → 0 evidencias, venta `open`); `test_an_unknown_provider_event_never_marks_a_sale_paid` (`codi.qr.payment_reversed` → `204`, evento `unmatched`, venta `open`) | PASS |
| B40-UC03 | B40-AC03 | B40-TC03 | `test_a_client_recovers_its_sale_and_attempt_after_a_restart_with_the_same_keys`: venta y QR con sus claves, reinicio de la app, la misma clave devuelve la misma venta (`200`) y el mismo intento (`200`) con un solo `POST` a pey; misma clave con otro importe → `409`; pago → `paid`, historial, resumen y comprobante. Cada respuesta es conforme al contrato, tiene la forma de su ejemplo canónico y horas UTC. `test_access_answers_follow_the_published_contract`: login, renovación y `/auth/me` vivos conformes y con la forma de su ejemplo; credencial errónea → `401` con la forma de `error-unauthenticated`. `test_an_uncertain_attempt_answers_reconciling_as_documented` (timeout de pey → `202 reconciling`, `wait_for_verification`), `test_an_exceeded_quota_answers_as_documented` (`429` con `Retry-After` igual a `retry_after_seconds`) y `test_an_unexpected_error_answers_its_reference_as_documented` (`500` con `reference` igual a `X-Request-ID`). Celular y enlace no se exigen (no comprometidos) | PASS |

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

**Ronda 2 (hallazgos de la ronda 1).** Red sobre `5c2cdb1` (código de `804f474`):

```
FAILED tests/contract/test_mobile_contract.py::test_every_operation_documents_the_unexpected_error_and_its_reference
FAILED tests/contract/test_mobile_contract.py::test_the_canonical_examples_cover_money_dates_states_and_errors
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[error-internal]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[identity-me]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[session-login]
FAILED tests/contract/test_mobile_contract.py::test_each_canonical_example_conforms_to_the_published_contract[session-refreshed]
FAILED tests/contract/test_mobile_contract.py::test_access_answers_follow_the_published_contract
FAILED tests/contract/test_mobile_contract.py::test_an_unexpected_error_answers_its_reference_as_documented
8 failed, 32 passed in 8.72s
```

- Pasaban ya, contra los ejemplos existentes, los nuevos recorridos vivos del `429` y del `202 reconciling`, y la deriva comparada con el generador (el archivo de `804f474` ya era idéntico a su salida).
- **Green** (`cb8e21f`): 40 passed en `tests/contract`.

Mutaciones sobre `cb8e21f`, con `tests/contract` (40 tests):

```
R1 500 sin documentar (sin regenerar): 1 failed, 39 passed in 8.49s
    test_the_published_openapi_matches_the_application
R2 500 sin documentar (regenerado): 3 failed, 37 passed in 8.66s
    test_every_operation_documents_the_unexpected_error_and_its_reference
    test_each_canonical_example_conforms_to_the_published_contract[error-internal]
    test_an_unexpected_error_answers_its_reference_as_documented
R3 500 sin cabecera X-Request-ID (regenerado): 1 failed, 39 passed in 8.37s
    test_every_operation_documents_the_unexpected_error_and_its_reference
R4 500 sin referencia en el cuerpo: 1 failed, 39 passed in 8.38s
    test_an_unexpected_error_answers_its_reference_as_documented
R5 generador con otro formato: 1 failed, 39 passed in 8.47s
    test_the_published_openapi_matches_the_application
R6 ejemplo de sesión con token_type inválido: 1 failed, 39 passed in 8.44s
    test_each_canonical_example_conforms_to_the_published_contract[session-login]
R7 ejemplo de error interno sin referencia: 2 failed, 38 passed in 8.54s
    test_each_canonical_example_conforms_to_the_published_contract[error-internal]
    test_an_unexpected_error_answers_its_reference_as_documented
R8 ejemplo de identidad con campo de más: 1 failed, 39 passed in 8.79s
    test_access_answers_follow_the_published_contract
```

M1–M8 y M1–M4 regeneradas, repetidas sobre `cb8e21f` tras pasar `TappyApi` a `super().openapi()`: las 12 se siguen detectando (M4 regenerada: 8 failed). En total, 20 de 20.

**Ronda 3 (nits de la ronda 2).** Red sobre `ef1f792` (código de `cb8e21f`):

```
>       assert published_contract() == app.openapi()
E       AssertionError: assert {'openapi': '...: 'bearer'}}}} == {'openapi': '...: 'bearer'}}}}
FAILED tests/contract/test_mobile_contract.py::test_a_contract_that_fails_to_be_documented_is_not_served_undocumented
1 failed, 40 deselected in 0.30s
```

- **Motivo:** `super().openapi()` guardaba el contrato en caché antes de `documented()`. Si este fallaba, la app servía después el contrato sin documentar.
- **Green** (`c6c9d0b`): `TappyApi.openapi()` vacía la caché si `documented()` falla, y cada operación recibe su propio `500` (`unexpected_error()`); 47 passed en `tests/contract` y en los snapshots de API. `openapi.json` regenerado sin diferencias.
- **Verificación aparte** (script local, no es un test): antes, `cached after failure: True` y `documented on retry: False`; después, `False`/`True` y `shared 500 objects: False`. Compartir el diccionario del `500` no cambia el JSON publicado, así que ningún test de contrato lo detecta: se dejó como refactor sin test propio.

## Aplicabilidad por superficie

| Superficie | Aplica | Justificación |
| --- | --- | --- |
| Contrato OpenAPI | Sí | Comparado abajo contra la base |
| API (respuestas en ejecución) | Sí | Sin cambios: snapshots y tests anteriores sin diferencias; respuestas del recorrido validadas contra el contrato |
| Ejemplos canónicos | Sí, nuevos | Validados contra el contrato y contra el recorrido vivo |
| Panel / mobile | No aplica | No hay cliente móvil en el repo; el panel no cambia |

## B40-VC01 — contrato y API

**Antes** = OpenAPI de la app en `6009257` (publicado en `eb03c6e`); **después** = `cb8e21f`.

```
schemas añadidos: ['ErrorResponse', 'InternalErrorResponse', 'InvalidRequest', 'ValidationErrorResponse', 'ValidationIssue']
schemas eliminados: ['HTTPValidationError', 'ValidationError']
schemas cambiados: []
InvalidRequest después: {"title": "InvalidRequest", "anyOf": [{"$ref": "#/components/schemas/ValidationErrorResponse"}, {"$ref": "#/components/schemas/ErrorResponse"}]}
InternalErrorResponse después: {"properties": {"detail": {"title": "Detail", "type": "string"}, "reference": {"title": "Reference", "type": "string"}}, "required": ["detail", "reference"], "title": "InternalErrorResponse", "type": "object"}
operaciones añadidas/eliminadas: [] []
```

| Operación | Respuestas añadidas | Eliminadas | Errores que ganan cuerpo | 2xx y petición iguales |
| --- | --- | --- | --- | --- |
| `GET /health` | 500 | — | — | sí |
| `GET /ready` | 500 | — | — | sí |
| `POST /auth/login` | 500 | — | 401 | sí |
| `POST /auth/refresh` | 500 | — | 401 | sí |
| `POST /auth/logout` | 401, 500 | — | — | sí |
| `POST /auth/password-reset/request` | 500 | — | — | sí |
| `POST /auth/password-reset/confirm` | 500 | — | 400, 422 | sí |
| `GET /auth/me` | 500 | — | 401 | sí |
| `GET /operators` | 500 | — | 401, 403 | sí |
| `POST /operators` | 500 | — | 401, 403, 409, 422 | sí |
| `GET /operators/{reference}` | 500 | — | 401, 403, 404 | sí |
| `POST /operators/{reference}/deactivate` | 500 | — | 401, 403, 404 | sí |
| `GET /merchants` | 401, 500 | — | — | sí |
| `POST /merchants` | 401, 403, 500 | — | — | sí |
| `GET /merchants/{merchant_id}` | 401, 500 | — | 404 | sí |
| `POST /merchants/{merchant_id}/members` | 401, 403, 500 | — | 404 | sí |
| `PUT /merchants/{merchant_id}/receiver` | 401, 403, 500 | — | 404 | sí |
| `GET /merchants/{merchant_id}/receiver` | 401, 500 | — | 404 | sí |
| `POST /merchants/{merchant_id}/issuance-check` | 401, 500 | — | 404, 409 | sí |
| `POST /sales` | 401, 403, 500 | — | 404, 409 | sí |
| `GET /sales` | 401, 500 | — | 404, 422 | sí |
| `GET /sales/{sale_id}` | 401, 500 | — | 404 | sí |
| `GET /sales/{sale_id}/receipt` | 401, 500 | — | 404 | sí |
| `POST /sales/{sale_id}/attempts` | 401, 403, 500 | — | 404, 409, 422, 502 | sí |
| `GET /merchants/{merchant_id}/summary/daily` | 401, 500 | — | 404 | sí |
| `GET /merchants/{merchant_id}/summary` | 401, 500 | — | 404 | sí |
| `GET /exceptions/{exception_id}` | 401, 403, 500 | — | 404 | sí |
| `POST /exceptions/{exception_id}/notes` | 401, 403, 500 | — | 404 | sí |
| `POST /exceptions/{exception_id}/reconciliation` | 401, 403, 500 | — | 404, 409 | sí |
| `POST /webhooks/pey` | 500 | — | 400, 401, 413, 503 | sí |

operaciones: 30; con cambios: 30

**Efecto en clientes:**
- Ninguna operación cambia su petición ni sus respuestas `2xx`, y no se añaden ni quitan operaciones.
- Los errores ganan un esquema que describe lo que ya devolvían, y toda operación documenta el `500` de B34 con su referencia y `X-Request-ID`.
- Las rutas autenticadas declaran el `401`/`403` que ya respondían.
- El `422` documenta sus dos formas reales bajo `InvalidRequest`. `HTTPValidationError` y `ValidationError` (con `input`/`ctx`, que nunca se devolvían) se reemplazan por `InvalidRequest` y `ValidationIssue` (`type`, `loc`, `msg`).
- Un cliente generado desde la base sigue funcionando. Un cliente generado desde el nuevo contrato puede leer todos los errores.

**Respuestas en ejecución:** `quality.api_snapshots` compara los 15 casos sin autenticación con sus baselines aprobadas, sin diferencias (paso `api` del gate). Los tests de TC02 y TC03 validan respuestas vivas de los 18 ejemplos contra el contrato y contra la forma de su ejemplo.

## Checks

`uv run python -m quality.check` sobre el candidato de la ronda 3 (`c6c9d0b` + evidencia `f767fc9`), con `.env` exportado: format, lint, types, hygiene, migrations, tests (818 passed con Postgres real aislado) y api en PASS; evidence bloqueado solo por la review `PENDING` de la ronda 3.

Ronda 2, sobre `cb8e21f` + evidencia `29f49ad`:

- format, lint, types (mypy strict) y hygiene: PASS;
- migrations: PASS (sin migraciones nuevas);
- tests: 816 passed y 1 error con Postgres real aislado. El error es `test_local_data_survives_database_recreation_and_stays_out_of_test_server`: Docker Compose dejó un contenedor en estado `created` y no lo levantó (el fallo intermitente ya registrado en B37 y en la ronda 1). Tras borrar el contenedor, `tests/test_persistence.py` pasó solo (2 passed);
- api: PASS, 15 contratos sin diferencias;
- evidence: B01–B39 y B41–B42 APPROVED. B40 al 100 % y bloqueado solo porque la review está `PENDING`.

En la ronda 1 (`804f474`) el gate dio 808 passed; el primer intento falló en `test_readiness_turns_unavailable_when_local_postgres_stops` por la misma causa de Compose y el test pasó al repetirlo.

## Umbral

AC PASS / AC aplicables = 3/3 = **100 %**.

## Puntos abiertos

- **Canales extra:** celular y enlace no forman parte del contrato verificado. Si el producto los compromete, se agregan ejemplos y un recorrido por canal (el enlace depende de #112 y #119).
- **Helpers de prueba repetidos:** `payment_event`, `request_qr`, `PAID_AT` y `TRANSACTION` del test de contrato repiten helpers que ya estaban copiados en varios tests de ventas (`test_rehearsal`, `test_out_of_order`, `test_sale_history`…), cada uno con su firma. Unificarlos en `tests/sales/support.py` toca tests ajenos a B40; queda como limpieza aparte.
- **Formas del `422`:** se documentan las dos formas en lugar de unificarlas. Unificarlas cambiaría respuestas que ya fijan los tests existentes; si se decide, es un cambio de contrato con su propio ticket.

## Review Standards/Spec

| Ronda | Revisión | Standards | Spec | Hallazgos |
| --- | --- | --- | --- | --- |
| 1 | `804f474` | REQUEST_CHANGES | REQUEST_CHANGES | Standards: ejemplos `429` y `202` sin comparar en vivo; deriva no comparada con el generador; `openapi()` sin `super()`; clave `HTTPValidationError` con título `InvalidRequest`; horas aceptaban `+00:00`; helpers repetidos (nota, fuera de alcance). Spec: acceso fuera del contrato y de TC03; `500` y `X-Request-ID` de B34 sin documentar. Corregidos en `5c2cdb1` + `cb8e21f` |
| 2 | `cb8e21f` | APPROVE | APPROVE | Standards, nits no bloqueantes: `TappyApi.openapi()` guarda en caché el resultado de `super().openapi()` antes de `documented()`, y las operaciones comparten el mismo diccionario del `500` en memoria (el JSON generado no cambia); aplicados en la ronda 3. Spec, nota: `X-Request-ID` fuera del `500` solo se documenta en el README |
| 3 | `c6c9d0b` | APPROVE | APPROVE | Spec, nota: registrar el gate completo sobre `c6c9d0b` antes de aprobar (hecho en Checks) |

## Estado final

- **Revisión aprobada:** `c6c9d0b` (código). Standards y Spec: APPROVE en la ronda 3, sin hallazgos abiertos.
- **Umbral:** 3/3 = 100 %. Mutaciones: 20 de 20 detectadas, y el Red de la ronda 3 demuestra el test nuevo.
- **Gate final** sobre `959e586`: los 8 pasos en PASS (818 tests); B40 APPROVED en `c6c9d0b`.
- **Alcance:** contrato verificado para el acceso y el canal QR, sin pey real. Celular y enlace quedan fuera mientras el producto no los comprometa (#119, #112).

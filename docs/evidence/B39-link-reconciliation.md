# Evidencia — B39 Conciliar y confirmar pago por enlace

Ticket: [#47](https://github.com/luisjrez/Tappy/issues/47) · Historia: [H8 #8](https://github.com/luisjrez/Tappy/issues/8) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md) · Manifiesto: [B39-link-reconciliation.toml](B39-link-reconciliation.toml)

> Verificado con un pey falso que responde con los ejemplos oficiales (`GET /payment-link/{id}` y el webhook `payment_link.status_updated`) y con Postgres aislado. **No hubo llamadas a pey real; una simulación no demuestra la integración.** La parte externa de B39-TC03 (recorrido autorizado en el mismo teléfono) se suma a la prueba real de [#112](https://github.com/luisjrez/Tappy/issues/112#issuecomment-7279627254) por la decisión del responsable del producto del 2026-11-26, y sigue BLOCKED. El canal de enlace sigue limitado a `test` con el simulador (ver «Puntos abiertos»).

## Revisiones y escenario

- **Trazabilidad:** B39-UC01–UC03, B39-AC01–AC03 y B39-VC01. Superficie: confirmación y consulta de pagos por enlace (webhook, `reconcile`/`run-jobs`, detalle de venta y resumen diario).
- **Modalidad:** resultado inicial. Antes de B39 un intento `link` no se consultaba (`not_queryable`) y el webhook `payment_link.status_updated` se guardaba como `unmatched` sin aplicarse.
- **Base y revisiones:**
  - Base: rama B38 `56b8403` ([PR #118](https://github.com/luisjrez/Tappy/pull/118)), stack #68.
  - Candidato de la ronda 1: `0273967` (Red) + `f280fd8` (ajuste de una aserción de Red) + `5f1f5ec` (función) + `7e45f60` (manifiesto de B37) + `2463302` (README).
  - Candidato de la ronda 2: `8ebbe1f` (notas de Standards) + `058e660` (README enlaza #119).
- **Entorno:** macOS, Postgres 18.6 aislado (Colima + Compose) y Python 3.14.8. Fecha: 2026-11-30 (UTC). Ejecutor: sesión local de desarrollo del autor del PR.

## Contrato de pey usado

- **Consulta:** `GET /payment-link/{id}` del fixture `tests/fixtures/pey/payment-link.json` (B38), generado desde `https://docs.pey.mx/openapi.json`, versión `2026-10-20`, `sha256` `568e0255…5c5a` (se volvió a descargar el 2026-11-30 con el mismo hash). Trae `status` (`PENDING`, `PROCESSING`, `PAID`, `PARTIAL`) y `transactions[]`, cada una con `transactionId`, `paymentMethod`, `datePaid` y `amount` (total, con `amountBreakdown`).
- **Webhook:** `tests/fixtures/pey/webhook-payment-link.json`, nuevo, tomado de [la página oficial](https://docs.pey.mx/docs/webhooks/payment-link/status-update/), que no está en el OpenAPI. Trae `type: payment_link.status_updated`, `paymentLinkId`, `status` (`PROCESSING`, `PARTIAL`, `PAID`), `clientReferenceId`, `remainingAmount` y `transactions[]`, con la misma forma que en la consulta. **No trae `bankAccountId`** ni `metadata` propia en el primer nivel.
- Los ejemplos oficiales traen un pago `CARD` con propina y comisión: el checkout puede cobrar con tarjeta, y `amount` puede no ser el importe de la venta.

## Diseño

- **Evidencia = transacciones, nunca la etiqueta.** Cada transacción listada, por webhook o por consulta, es una evidencia para el intento del enlace (`provider_request_id` = id del enlace) y pasa por `apply_evidence`, la misma regla de QR y celular:
  - una transacción `CODI` con el importe exacto cubre la venta una vez;
  - repetida por otro mensaje o por la consulta es `duplicate` (unicidad por `transactionId`);
  - un importe distinto (parcial, con comisión) se registra y manda la venta a revisión (`amount_mismatch`);
  - una segunda transacción completa es `double_reception`.
  - Un `status` `PAID` o `PARTIAL` sin transacciones no produce evidencia: el evento queda `unmatched` y la consulta da `no_evidence`.
- **Método verificado:** `QrPayment` y `PaymentEvidence` llevan `method_verified`, obligatorio y por nombre (ronda 2): cada canal lo declara. QR y celular lo fijan en `True` porque sus endpoints son solo CoDi. Solo `paymentMethod == "CODI"` cuenta. Otro método (`CARD`, ausente, desconocido) abre la incidencia nueva `unverified_method` sin registrar transferencia ni cubrir la venta (migración `0029`, que amplía el `CHECK` de motivos).
- **Cuenta receptora del enlace:** pey no envía `bankAccountId` para enlaces, y su creación no elige cuenta. La evidencia de enlace lleva `receiver_by_request`, y `apply_evidence` le asigna la cuenta del intento (la de `TAPPY_PAYMENT_LINK_ACCOUNT`, que B38 exige igual al receptor de la venta) una vez que el intento se identificó por el id del enlace. La consulta ya usaba la cuenta del intento para QR y celular.
- **Un evento, varias evidencias:** `evidences_from_pey` devuelve una lista (una para QR y celular, una por transacción para enlaces). El estado del evento es el de mayor precedencia: `review` > `applied` > `duplicate` > `unmatched`. Al reaplicar eventos en espera (evento antes de la respuesta de creación), se elige la transacción de cada incidencia `unassociated`.
- **Consulta:** `PeyQrProvider.link_payments` lee `GET /payment-link/{id}`. Exige el mismo `id` y `transactionId` válidos, y si no, el resultado es `invalid_response`. Los `404`, `429`, `500` y timeouts mantienen la duda, igual que en las otras consultas. El mapa `payment_queries` incluye `link`, así que `reconcile` y `run-jobs` consultan también los enlaces `reconciling` que B38 guardó solo por su id. El simulador devuelve `[]`.
- **Fuera de alcance:** retirar un enlace pendiente, iniciar la consulta desde la página de retorno y levantar la restricción de ambiente (ver «Puntos abiertos»).

## Trazabilidad UC → AC → TC

| UC | AC | TC | Tests | Resultado |
| --- | --- | --- | --- | --- |
| B39-UC01 | B39-AC01 | B39-TC01 | `test_an_exact_codi_link_payment_event_confirms_the_sale_once` (webhook ×3 → `paid` una vez, resumen diario 1 transferencia / 1 venta cubierta, eventos `applied,duplicate`); `test_a_query_finds_the_paid_link_through_its_transactions`; `test_a_link_kept_only_by_its_id_is_confirmed_by_querying_that_id` (enlace `reconciling` sin URL); `test_a_link_attempt_is_queried_through_its_payment_link_never_as_a_transaction` | PASS |
| B39-UC02 | B39-AC02 | B39-TC02 | `test_a_paid_label_without_transactions_never_covers_the_sale` (webhook y consulta); `test_a_partial_link_payment_goes_to_review` (webhook y consulta: `review`, no cubierta, `amount_mismatch`); `test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered` (`CARD`, `CARD` con desglose, sin método → `unverified_method`; sin `amount` → `incomplete_evidence`; webhook y consulta); `test_two_full_payments_on_one_link_are_both_kept_and_sent_to_review`; `test_an_unanswered_link_query_keeps_the_doubt_without_failing_the_link` (`404`, `429`, `500`, no JSON, otro id, timeout) | PASS |
| B39-UC03 | B39-AC03 | B39-TC03 | `test_a_webhook_and_a_query_for_the_same_link_payment_count_once`; `test_an_exact_codi_link_payment_event_confirms_the_sale_once` (mensajes repetidos); `test_a_link_payment_event_before_the_creation_answer_ends_confirmed`. **Parte externa (recorrido en el mismo teléfono) movida a #112** | PASS (automatizada) |

### B39-TC03 — parte externa movida a #112

- El 2026-11-26 el responsable del producto decidió sacar las pruebas reales a su propio ticket. La parte externa de TC03 se suma a la prueba real con pey de #112 ([comentario de arrastre](https://github.com/luisjrez/Tappy/issues/112#issuecomment-7279627254)).
- Lo que debe registrar, sanitizado: banco y tipo de dispositivo del recorrido en el mismo teléfono (sin datos del pagador) y si se completó, si pey permite enlaces solo CoDi, si la relectura envía `isMultiplePayments`, cómo llega el webhook y si `amount` incluye la comisión, y que el pago liquida en la cuenta configurada.
- Hasta entonces Tappy no declara compatible ningún recorrido de enlace, y la integración bancaria real del canal no está demostrada. AC03 se aprueba solo por su parte automatizada, que cubre «una recepción».

## TDD

**Red** sobre `0273967` (código de `56b8403`) con `tests/sales/test_link_confirmation.py` y `tests/sales/test_phone_confirmation.py`:

```
FAILED tests/sales/test_link_confirmation.py::test_an_exact_codi_link_payment_event_confirms_the_sale_once
FAILED tests/sales/test_link_confirmation.py::test_a_query_finds_the_paid_link_through_its_transactions
FAILED tests/sales/test_link_confirmation.py::test_a_link_kept_only_by_its_id_is_confirmed_by_querying_that_id
FAILED tests/sales/test_link_confirmation.py::test_a_partial_link_payment_goes_to_review[webhook]
FAILED tests/sales/test_link_confirmation.py::test_a_partial_link_payment_goes_to_review[query]
FAILED tests/sales/test_link_confirmation.py::test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case0-webhook]
FAILED tests/sales/test_link_confirmation.py::test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case0-query]
FAILED tests/sales/test_link_confirmation.py::test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case1-webhook]
FAILED tests/sales/test_link_confirmation.py::test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case1-query]
FAILED tests/sales/test_link_confirmation.py::test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case2-webhook]
FAILED tests/sales/test_link_confirmation.py::test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case2-query]
FAILED tests/sales/test_link_confirmation.py::test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case3-webhook]
FAILED tests/sales/test_link_confirmation.py::test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case3-query]
FAILED tests/sales/test_link_confirmation.py::test_two_full_payments_on_one_link_are_both_kept_and_sent_to_review
FAILED tests/sales/test_link_confirmation.py::test_an_unanswered_link_query_keeps_the_doubt_without_failing_the_link[page0]
FAILED tests/sales/test_link_confirmation.py::test_an_unanswered_link_query_keeps_the_doubt_without_failing_the_link[page1]
FAILED tests/sales/test_link_confirmation.py::test_an_unanswered_link_query_keeps_the_doubt_without_failing_the_link[page2]
FAILED tests/sales/test_link_confirmation.py::test_an_unanswered_link_query_keeps_the_doubt_without_failing_the_link[page3]
FAILED tests/sales/test_link_confirmation.py::test_an_unanswered_link_query_keeps_the_doubt_without_failing_the_link[page4]
FAILED tests/sales/test_link_confirmation.py::test_an_unanswered_link_query_keeps_the_doubt_without_failing_the_link[page5]
FAILED tests/sales/test_link_confirmation.py::test_a_webhook_and_a_query_for_the_same_link_payment_count_once
FAILED tests/sales/test_link_confirmation.py::test_a_link_payment_event_before_the_creation_answer_ends_confirmed
FAILED tests/sales/test_phone_confirmation.py::test_a_link_attempt_is_queried_through_its_payment_link_never_as_a_transaction
23 failed, 18 passed in 21.44s
```

- Motivos: los enlaces eran `not_queryable` y `payment_link.status_updated` no se reconocía (`unmatched`).
- Los 2 casos de «etiqueta `PAID` sin transacciones» pasan ya en Red porque antes de B39 nada confirmaba un enlace; quedan como guardas de regresión, y la mutación M9 demuestra que detectan una confirmación por etiqueta.
- El primer Red del test de evento anticipado falló por abrir dos clientes (el administrador se creaba dos veces); se corrigió antes del commit para que fallara por comportamiento.

**Green** (`5f1f5ec`): 41 passed en los dos archivos. Antes, `f280fd8` corrigió una aserción de Red: un pago parcial se registra (`confirmed_amount_cents` = la mitad) con la venta en `review` y **no cubierta** (`covered: false`), como cualquier importe distinto desde B20; la aserción original esperaba `0`.

**Refactor** (en el mismo candidato, con los checks en verde):

- Los helpers de enlace de B38 pasan a `tests/sales/link_support.py` (antes vivían en `test_payment_links.py`), y `reconcile` pasa a `tests/sales/support.py` (antes en `test_phone_confirmation.py`), para no importar desde otro módulo de tests.
- `evidence_from_pey` se divide en `transfer_evidence` (QR y celular, sin cambios de comportamiento) y `link_evidences`.

**Mutaciones** sobre `5f1f5ec`, con `test_link_confirmation.py` + `test_phone_confirmation.py` (41 tests):

```
M1 enlaces sin consulta: 15 failed, 26 passed in 22.61s
    test_a_query_finds_the_paid_link_through_its_transactions
    test_a_link_kept_only_by_its_id_is_confirmed_by_querying_that_id
M2 id del enlace sin comparar: 1 failed, 40 passed in 22.48s
    test_an_unanswered_link_query_keeps_the_doubt_without_failing_the_link[page4]
M3 metodo de consulta sin verificar: 3 failed, 38 passed in 22.08s
    test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case0-query]
    test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case1-query]
M4 metodo del webhook sin verificar: 3 failed, 38 passed in 23.04s
    test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case0-webhook]
    test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case1-webhook]
M5 metodo ignorado al aplicar: 6 failed, 35 passed in 22.40s
    test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case0-webhook]
    test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case0-query]
M6 receptor del enlace no implicito: 9 failed, 32 passed in 21.94s
    test_an_exact_codi_link_payment_event_confirms_the_sale_once
    test_a_partial_link_payment_goes_to_review[webhook]
M7 receptor implicito ignorado: 9 failed, 32 passed in 21.98s
    test_an_exact_codi_link_payment_event_confirms_the_sale_once
    test_a_partial_link_payment_goes_to_review[webhook]
M8 webhook de enlace ignorado: 9 failed, 32 passed in 22.02s
    test_an_exact_codi_link_payment_event_confirms_the_sale_once
    test_a_partial_link_payment_goes_to_review[webhook]
M9 etiqueta PAID confirma sin transacciones: 1 failed, 40 passed in 21.96s
    test_a_paid_label_without_transactions_never_covers_the_sale[webhook]
M10 solo la primera transaccion: 1 failed, 40 passed in 22.57s
    test_two_full_payments_on_one_link_are_both_kept_and_sent_to_review
M11 estado del evento por la ultima evidencia: 1 failed, 40 passed in 22.04s
    test_two_full_payments_on_one_link_are_both_kept_and_sent_to_review
M12 evidencia en espera sin elegir transaccion: 2 failed, 39 passed in 22.20s
    test_a_link_payment_event_before_the_creation_answer_ends_confirmed
    test_a_payment_event_before_the_phone_request_answer_ends_confirmed
M13 importe del enlace sin validar: 1 failed, 40 passed in 22.33s
    test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case3-query]
```

Las 13 se detectan.

**Mutaciones de la ronda 2** sobre `8ebbe1f` (las mismas, más R1/R2 para el indicador obligatorio de QR y celular):

```
M1 enlaces sin consulta: 15 failed, 26 passed in 21.72s
    test_a_query_finds_the_paid_link_through_its_transactions
    test_a_link_kept_only_by_its_id_is_confirmed_by_querying_that_id
M2 id del enlace sin comparar: 1 failed, 40 passed in 22.52s
    test_an_unanswered_link_query_keeps_the_doubt_without_failing_the_link[page4]
M3 metodo de consulta sin verificar: 8 failed, 33 passed in 22.13s
    test_a_query_finds_the_paid_link_through_its_transactions
    test_a_link_kept_only_by_its_id_is_confirmed_by_querying_that_id
M4 metodo del webhook sin verificar: 9 failed, 32 passed in 22.30s
    test_an_exact_codi_link_payment_event_confirms_the_sale_once
    test_a_partial_link_payment_goes_to_review[webhook]
M5 metodo ignorado al aplicar: 6 failed, 35 passed in 22.71s
    test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case0-webhook]
    test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case0-query]
M6 receptor del enlace no implicito: 9 failed, 32 passed in 22.27s
    test_an_exact_codi_link_payment_event_confirms_the_sale_once
    test_a_partial_link_payment_goes_to_review[webhook]
M7 receptor implicito ignorado: 9 failed, 32 passed in 21.95s
    test_an_exact_codi_link_payment_event_confirms_the_sale_once
    test_a_partial_link_payment_goes_to_review[webhook]
M8 webhook de enlace ignorado: 9 failed, 32 passed in 22.36s
    test_an_exact_codi_link_payment_event_confirms_the_sale_once
    test_a_partial_link_payment_goes_to_review[webhook]
M9 etiqueta PAID confirma sin transacciones: 1 failed, 40 passed in 22.53s
    test_a_paid_label_without_transactions_never_covers_the_sale[webhook]
M10 solo la primera transaccion: 1 failed, 40 passed in 22.53s
    test_two_full_payments_on_one_link_are_both_kept_and_sent_to_review
M11 estado del evento por la ultima evidencia: 1 failed, 40 passed in 22.40s
    test_two_full_payments_on_one_link_are_both_kept_and_sent_to_review
M12 evidencia en espera sin elegir transaccion: 2 failed, 39 passed in 22.09s
    test_a_link_payment_event_before_the_creation_answer_ends_confirmed
    test_a_payment_event_before_the_phone_request_answer_ends_confirmed
R1 QR y celular sin metodo verificado: 1 failed, 40 passed in 22.29s
    test_a_query_finds_the_paid_phone_payment_through_its_transaction
R2 webhook de celular sin metodo verificado: 4 failed, 37 passed in 22.44s
    test_an_exact_phone_payment_event_confirms_the_sale_once
    test_a_webhook_and_a_query_for_the_same_phone_payment_count_once
M13 importe del enlace sin validar: 1 failed, 40 passed in 22.37s
    test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered[case3-query]
```

Las 15 se detectan. M3 y M4 fallan ahora en más tests, porque quitar el argumento obligatorio rompe la construcción.

## Cambios esperados en tests anteriores

- `test_a_link_attempt_is_never_queried_as_another_channel` (B37) fijaba que `link` era `not_queryable`, justo lo que B39 cambia. Pasa a `test_a_link_attempt_is_queried_through_its_payment_link_never_as_a_transaction`, que sigue comprobando que un enlace nunca se consulta como transacción de celular y ahora consulta `/payment-link/{id}`. El manifiesto de B37 apunta al nuevo nombre, con una «Nota posterior» (`7e45f60`); su revisión aprobada no cambia.
- `EarlyPaymentProvider` (`test_out_of_order.py`) implementa `link_payments`.
- `link_settings` (ahora en `link_support.py`) parte de `settings_for`, que añade el secreto de webhook de pruebas; los tests de B38 no dependen de él.

## Aplicabilidad por superficie

| Superficie | Aplica | Justificación |
| --- | --- | --- |
| API | Sí | Webhook `POST /webhooks/pey`, detalle de venta y resumen diario, con petición, status y JSON. Los 15 contratos sin autenticación no cambian |
| Consulta (`reconcile`/`run-jobs`) | Sí | Resultado de la consulta del enlace por escenario |
| Contrato de pey | Sí, con pey falso | Fixtures oficiales. Sin pey real |
| Base de datos | Sí | Migración `0029` (motivo `unverified_method`) |
| Panel / retorno web | No aplica | El panel lista motivos sin etiquetas por motivo; las páginas de retorno no cambian |

## B39-VC01 — API

Con `scratchpad/vc01_b39.py`: una base aislada por escenario, migrada a `0029`, la app con el pey falso, y webhooks firmados con el secreto de pruebas. La venta es de 300.00 MXN. Los ids son los de los ejemplos oficiales.

**TC01 evidencia exacta por webhook, repetida**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **201** · `{"status": "pending", "next_action": "share_link", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": "https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH"}`
- `GET /sales/{id}` → `{"status": "open", "covered": false, "confirmed_amount_cents": 0, "transfers": []}` · intentos `[('pending', 'share_link', None)]` · incidencias `[]`
- `POST /webhooks/pey` (`msg_vc_1`) `{"type": "payment_link.status_updated", "paymentLinkId": "01HXYZ1234567890ABCDEFGH", "status": "PAID", "transactions": [{"transactionId": "01KRFJKXPJ543PN80P9BJQKGFX", "paymentMethod": "CODI", "amount": 300.0}]}` → **204**
- `POST /webhooks/pey` (`msg_vc_1`) `{"type": "payment_link.status_updated", "paymentLinkId": "01HXYZ1234567890ABCDEFGH", "status": "PAID", "transactions": [{"transactionId": "01KRFJKXPJ543PN80P9BJQKGFX", "paymentMethod": "CODI", "amount": 300.0}]}` → **204**
- `POST /webhooks/pey` (`msg_vc_2`) `{"type": "payment_link.status_updated", "paymentLinkId": "01HXYZ1234567890ABCDEFGH", "status": "PAID", "transactions": [{"transactionId": "01KRFJKXPJ543PN80P9BJQKGFX", "paymentMethod": "CODI", "amount": 300.0}]}` → **204**
- `GET /sales/{id}` → `{"status": "paid", "covered": true, "confirmed_amount_cents": 30000, "transfers": ["01KRFJKXPJ543PN80P9BJQKGFX"]}` · intentos `[('paid', 'none', None)]` · incidencias `[]`
- `GET /merchants/{id}/summary/daily?date=2026-05-12` → `{"received_amount_cents": 30000, "transfer_count": 1, "covered_sale_count": 1}`
- `webhook_events`: `applied,duplicate` · `transactions`: 1

**TC01 evidencia por consulta `GET /payment-link/{id}`**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **201** · `{"status": "pending", "next_action": "share_link", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": "https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH"}`
- consulta `GET /payment-link/01HXYZ1234567890ABCDEFGH` (`PAID` con una transacción `CODI` exacta) → `confirmed` · encontrados 1, aplicados 1, duplicados 0, en revisión 0, problema `None`
- `GET /sales/{id}` → `{"status": "paid", "covered": true, "confirmed_amount_cents": 30000, "transfers": ["01KRFJKXPJ543PN80P9BJQKGFX"]}` · intentos `[('paid', 'none', None)]` · incidencias `[]`

**TC01 enlace guardado solo por su id (relectura fallida en B38) y confirmado por consulta**

- `POST /sales/{id}/attempts` `{"method": "link"}` con relectura `500` → **202** · `{"status": "reconciling", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": null}`
- consulta `GET /payment-link/01HXYZ1234567890ABCDEFGH` (por el id guardado) → `confirmed` · encontrados 1, aplicados 1, duplicados 0, en revisión 0, problema `None`
- `GET /sales/{id}` → `{"status": "paid", "covered": true, "confirmed_amount_cents": 30000, "transfers": ["01KRFJKXPJ543PN80P9BJQKGFX"]}` · intentos `[('paid', 'none', None)]` · incidencias `[]`

**TC02 etiqueta `PAID` sin transacciones (webhook y consulta)**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **201** · `{"status": "pending", "next_action": "share_link", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": "https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH"}`
- `POST /webhooks/pey` (`msg_vc`) `{"type": "payment_link.status_updated", "paymentLinkId": "01HXYZ1234567890ABCDEFGH", "status": "PAID", "transactions": []}` → **204**
- consulta `GET /payment-link/01HXYZ1234567890ABCDEFGH` (`PAID` sin transacciones) → `no_evidence` · encontrados 0, aplicados 0, duplicados 0, en revisión 0, problema `None`
- `GET /sales/{id}` → `{"status": "open", "covered": false, "confirmed_amount_cents": 0, "transfers": []}` · intentos `[('pending', 'share_link', None)]` · incidencias `[]`
- `webhook_events`: `unmatched` · `transactions`: 0

**TC02 pago parcial (`PARTIAL`, la mitad)**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **201** · `{"status": "pending", "next_action": "share_link", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": "https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH"}`
- `POST /webhooks/pey` (`msg_vc`) `{"type": "payment_link.status_updated", "paymentLinkId": "01HXYZ1234567890ABCDEFGH", "status": "PARTIAL", "transactions": [{"transactionId": "01KRFJKXPJ543PN80P9BJQKGFX", "paymentMethod": "CODI", "amount": 150.0}]}` → **204**
- `GET /sales/{id}` → `{"status": "review", "covered": false, "confirmed_amount_cents": 15000, "transfers": ["01KRFJKXPJ543PN80P9BJQKGFX"]}` · intentos `[('pending', 'none', None)]` · incidencias `[('amount_mismatch', 15000, False)]`
- `webhook_events`: `review` · `transactions`: 1

**TC02 pago con tarjeta por el importe exacto (webhook y consulta)**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **201** · `{"status": "pending", "next_action": "share_link", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": "https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH"}`
- `POST /webhooks/pey` (`msg_vc`) `{"type": "payment_link.status_updated", "paymentLinkId": "01HXYZ1234567890ABCDEFGH", "status": "PAID", "transactions": [{"transactionId": "01KRFJKXPJ543PN80P9BJQKGFX", "paymentMethod": "CARD", "amount": 300.0}]}` → **204**
- consulta `GET /payment-link/01HXYZ1234567890ABCDEFGH` (la misma transacción `CARD`) → `review` · encontrados 1, aplicados 0, duplicados 0, en revisión 1, problema `None`
- `GET /sales/{id}` → `{"status": "open", "covered": false, "confirmed_amount_cents": 0, "transfers": []}` · intentos `[('pending', 'share_link', None)]` · incidencias `[('unverified_method', 30000, False), ('unverified_method', 30000, False)]`
- `webhook_events`: `review` · `transactions`: 0

**TC02 transacción sin importe**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **201** · `{"status": "pending", "next_action": "share_link", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": "https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH"}`
- consulta `GET /payment-link/01HXYZ1234567890ABCDEFGH` (transacción `CODI` sin `amount`) → `review` · encontrados 1, aplicados 0, duplicados 0, en revisión 1, problema `None`
- `GET /sales/{id}` → `{"status": "open", "covered": false, "confirmed_amount_cents": 0, "transfers": []}` · intentos `[('pending', 'share_link', None)]` · incidencias `[('incomplete_evidence', None, False)]`

**TC02 consulta sin respuesta útil (404, 429, 500, otro id, timeout)**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **201** · `{"status": "pending", "next_action": "share_link", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": "https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH"}`
- consulta `GET /payment-link/01HXYZ1234567890ABCDEFGH` (404) → `uncertain` · encontrados 0, aplicados 0, duplicados 0, en revisión 0, problema `not_found`
- consulta `GET /payment-link/01HXYZ1234567890ABCDEFGH` (429) → `uncertain` · encontrados 0, aplicados 0, duplicados 0, en revisión 0, problema `rate_limited`
- consulta `GET /payment-link/01HXYZ1234567890ABCDEFGH` (500) → `uncertain` · encontrados 0, aplicados 0, duplicados 0, en revisión 0, problema `server_error`
- consulta `GET /payment-link/01HXYZ1234567890ABCDEFGH` (otro `id`) → `uncertain` · encontrados 0, aplicados 0, duplicados 0, en revisión 0, problema `invalid_response`
- consulta `GET /payment-link/01HXYZ1234567890ABCDEFGH` (timeout) → `uncertain` · encontrados 0, aplicados 0, duplicados 0, en revisión 0, problema `timeout`
- `GET /sales/{id}` → `{"status": "open", "covered": false, "confirmed_amount_cents": 0, "transfers": []}` · intentos `[('pending', 'share_link', None)]` · incidencias `[]`
- peticiones a pey: ['POST', 'GET', 'GET', 'GET', 'GET', 'GET', 'GET']

**TC02 dos pagos completos en el mismo enlace**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **201** · `{"status": "pending", "next_action": "share_link", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": "https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH"}`
- `POST /webhooks/pey` (`msg_vc`) `{"type": "payment_link.status_updated", "paymentLinkId": "01HXYZ1234567890ABCDEFGH", "status": "PAID", "transactions": [{"transactionId": "01KRFJKXPJ543PN80P9BJQKGFX", "paymentMethod": "CODI", "amount": 300.0}, {"transactionId": "01KRFJKXPJ543PN80P9BJQKGFY", "paymentMethod": "CODI", "amount": 300.0}]}` → **204**
- `GET /sales/{id}` → `{"status": "review", "covered": true, "confirmed_amount_cents": 60000, "transfers": ["01KRFJKXPJ543PN80P9BJQKGFX", "01KRFJKXPJ543PN80P9BJQKGFY"]}` · intentos `[('paid', 'none', None)]` · incidencias `[('double_reception', 30000, False)]`
- `webhook_events`: `review` · `transactions`: 2

**TC03 webhook y consulta del mismo pago**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **201** · `{"status": "pending", "next_action": "share_link", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": "https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH"}`
- `POST /webhooks/pey` (`msg_vc`) `{"type": "payment_link.status_updated", "paymentLinkId": "01HXYZ1234567890ABCDEFGH", "status": "PAID", "transactions": [{"transactionId": "01KRFJKXPJ543PN80P9BJQKGFX", "paymentMethod": "CODI", "amount": 300.0}]}` → **204**
- consulta `GET /payment-link/01HXYZ1234567890ABCDEFGH` (misma transacción) → `confirmed` · encontrados 1, aplicados 0, duplicados 1, en revisión 0, problema `None`
- `GET /sales/{id}` → `{"status": "paid", "covered": true, "confirmed_amount_cents": 30000, "transfers": ["01KRFJKXPJ543PN80P9BJQKGFX"]}` · intentos `[('paid', 'none', None)]` · incidencias `[]`
- `webhook_events`: `applied` · `transactions`: 1

**TC03 evento antes de la respuesta de creación**

- el pey falso entrega `payment_link.status_updated` (`PAID`, una transacción `CODI`) antes de responder a `POST /payment-link/create`
- `POST /sales/{id}/attempts` `{"method": "link"}` → **201** · `{"status": "paid", "next_action": "none", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": "https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH"}`
- `GET /sales/{id}` → `{"status": "paid", "covered": true, "confirmed_amount_cents": 30000, "transfers": ["01KRFJKXPJ543PN80P9BJQKGFX"]}` · intentos `[('paid', 'none', None)]` · incidencias `[('unassociated', 30000, True)]`
- `webhook_events`: `applied` · `transactions`: 1

**Resultado:** conforme a AC01–AC03. Una recepción exacta por cualquier camino cubre la venta una vez y el resumen diario la cuenta una vez. Ni la etiqueta ni el retorno confirman, y lo parcial, la tarjeta o un dato faltante requieren revisión sin cubrir. Observación: un mismo pago con tarjeta que llega por webhook y por consulta abre dos incidencias `unverified_method`, una por fuente. Así funciona la unicidad de incidencias desde B20 (evento, motivo, transacción): ninguna cubre la venta, y quien revise las resuelve juntas.

## Checks

`uv run python -m quality.check` sobre el candidato (`2463302` + esta evidencia), con `.env` exportado:

- format, lint, types (mypy strict) y hygiene: PASS;
- migrations: PASS, con `0029` aplicada, revertida hasta la base, reaplicada e igual a los modelos;
- tests: PASS, 777 passed, con Postgres real aislado;
- api: PASS, 15 contratos sin diferencias;
- evidence: B01–B38 y B41–B42 APPROVED. B39 al 100 % y bloqueado solo porque la review está `PENDING`.

Ronda 2 (`058e660` + evidencia `99f1f7e`): los mismos resultados, 777 passed; evidence bloqueado solo por la review `PENDING`.

El primer gate, sobre `5f1f5ec`, falló solo en evidence: el manifiesto de B37 citaba el test renombrado (corregido en `7e45f60`).

## Umbral

AC PASS / AC aplicables = 3/3 = **100 %** (AC03 por su parte automatizada; la externa está en #112).

## Puntos abiertos

- **Restricción de ambiente** ([#119](https://github.com/luisjrez/Tappy/issues/119), `ready-for-human`): el canal sigue aceptándose solo en `test` con el simulador. B39 hace verificables los pagos contra el contrato, pero un enlace de pey no vence ni se puede desactivar, así que uno sin pagar bloquea su venta para siempre (intento `pending` activo). Levantarla requiere decidir cómo se retira un enlace pendiente: por ejemplo, permitir un reintento tras una consulta sin pago, aceptando que el enlace viejo pueda recibir un pago tardío que iría a doble recepción. Además falta la prueba real (#112). Es una decisión de producto, registrada en #119 con opciones. `docs/02-arquitectura.md` §7 ya orienta a «controlar el acceso local de la demo sin afirmar que el checkout dejó de cobrar».
- **El retorno no inicia la consulta:** `PRODUCT_BASE.md` §5.2 dice que volver de la página de éxito solo inicia una comprobación de estado. Las páginas de B38 siguen inertes porque no identifican el intento; iniciar la consulta desde ellas queda en #119 junto con la restricción.
- **Enlace pendiente sin webhook:** no hay trabajo periódico para enlaces `pending` (no vencen, así que no generan el trabajo `expired` de QR). Si el webhook se pierde, el pago se encuentra con `reconcile` o al pedir revisión de una incidencia. Los enlaces `reconciling` sí tienen trabajo. Si se agrega consulta periódica también se decide en #119.
- **`transactions` obligatorio en la relectura:** si pey lo omite en un enlace sin pagar, la consulta queda incierta en vez de «sin evidencia» (falla segura). La prueba real lo registra ([nota en #112](https://github.com/luisjrez/Tappy/issues/112#issuecomment-7279886024)).
- **Adopción sin id:** si pey creó el enlace pero su respuesta se perdió del todo (timeout de `POST`), el intento queda `reconciling` sin id y el webhook del enlace queda `unassociated`. La `metadata` propia viaja anidada en `transactions[].metadata.externalMetadata` según los ejemplos; usarla para adoptar se decide con la prueba real.

## Review Standards/Spec

| Ronda | Revisión | Standards | Spec | Hallazgos |
| --- | --- | --- | --- | --- |
| 1 | `2463302` | APPROVE | REQUEST_CHANGES | Standards 4 notas; Spec 2 (should-fix, ambos de registro) + 4 notas |
| 2 | `058e660` | APPROVE | APPROVE | Sin bloqueantes; Standards 1 nota, aplicada en `bf2cf7e` |

### Hallazgos de la ronda 1 y su corrección

1. **#47 sin la decisión del responsable del producto** (Spec 1) → [comentario en #47](https://github.com/luisjrez/Tappy/issues/47#issuecomment-7279885390) con la decisión del 2026-11-26, el enlace a #112 y que AC03 se aprueba por su parte automatizada.
2. **Sin ticket para la decisión que habilita el canal** (Spec 2) → [#119](https://github.com/luisjrez/Tappy/issues/119) (`ready-for-human`) con las opciones para retirar un enlace pendiente, la consulta periódica y el retorno que inicia una comprobación. Enlazado desde «Puntos abiertos» y el README (`058e660`).
3. **`method_verified` con valor permisivo por defecto** (Standards 1) → obligatorio y por nombre en `QrPayment` y `PaymentEvidence`; QR y celular lo declaran (`8ebbe1f`, R1/R2).
4. **`read` duplicado** (Standards 2) → `tests/sales/support.py`.
5. **Guardar y procesar un evento repetido en dos dobles** (Standards 3) → `store_and_process` en `tests/payments/webhook_support.py`, usado por `EarlyPaymentPey` y `EarlyLinkPey`.
6. **`receive` con texto libre y tupla** (Standards 4) → `Channel = Literal["webhook", "query"]` y `LinkCase` con nombres.
7. **Notas de Spec** (restricción correcta, retorno inerte, `amount` total con comisión, `transactions` obligatorio) → registradas en «Puntos abiertos», #119 y #112.

## Estado final

Standards y Spec aprueban (APPROVE) la ronda 2 sobre `058e660`. La revisión final `bf2cf7e` aplica la nota de Standards sin cambiar el comportamiento: `CHANNELS` se deriva de `Channel`. AC 3/3 = 100 % (AC03 por su parte automatizada; la externa sigue BLOCKED en #112), VC01 PASS. El canal de enlace sigue limitado a `test` con el simulador hasta resolver #112 y #119.

`uv run python -m quality.check` sobre `bf2cf7e` con esta evidencia aprobada: PASS en format, lint, types, hygiene, migrations, tests (777 passed), api y evidence (B01–B39 y B41–B42 APPROVED).

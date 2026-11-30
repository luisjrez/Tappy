# Evidencia — B38 Crear y compartir enlace oficial

Ticket: [#46](https://github.com/luisjrez/Tappy/issues/46) · Historia: [H8 #8](https://github.com/luisjrez/Tappy/issues/8) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md) · Manifiesto: [B38-payment-link.toml](B38-payment-link.toml)

> Verificado con un pey falso que responde con los ejemplos oficiales de `POST /payment-link/create` y `GET /payment-link/{id}` y con Postgres aislado. **No hubo llamadas a pey real; una simulación no demuestra la integración.** No se capturó el checkout alojado de pey. El canal queda **solo para tests** hasta B39, cuando los pagos por enlace se puedan verificar.

## Revisiones y escenario

- **Trazabilidad:** B38-UC01–UC03, B38-AC01–AC03 y B38-VC01. Superficie: API de intentos `link`, contrato de pey y páginas web de retorno.
- **Modalidad:** resultado inicial. Antes de B38, `link` era un canal inerte: se reservaba en `creating` y nunca llamaba a un proveedor.
- **Base y revisiones:**
  - Base: rama B37 `50824c7` ([PR #117](https://github.com/luisjrez/Tappy/pull/117)), stack #68.
  - Candidato de la ronda 1: `63f2d76` (función) + `447b9ac` (ajuste de tests anteriores) + `ed8b10f` (evidencia).
  - Candidato de la ronda 2: `c5dbbf9` (correcciones de la ronda 1) + `412ea6f` (caso aislado del indicador de pago único).
- **Entorno:** macOS, Postgres 18.6 aislado (Colima + Compose) y Python 3.14.8. Fecha: 2026-11-27 (UTC). Ejecutor: sesión local de desarrollo del autor del PR.

## Contrato de pey usado

- **Fixture:** `tests/fixtures/pey/payment-link.json`, generado desde `https://docs.pey.mx/openapi.json`, versión `2026-10-20`, el mismo `sha256` (`568e0255…5c5a`) que los demás fixtures.
- **Creación:** `POST /payment-link/create` con `amount`, `successUrl` y `backUrl` (HTTPS) obligatorios, más `hasTip`, `clientReferenceId`, `metadata` (valores escalares) e `isMultiplePayments`. Responde `200` con `id` y `url`; `400` (`INVALID_URL`, `INVALID_AMOUNT`, …), `429` y `500`.
- **Lectura:** `GET /payment-link/{id}` con `amount`, `status` (`PENDING`, `PROCESSING`, `PAID`, `PARTIAL`), `hasTip`, `paymentMethods`, `clientReferenceId`, `isMultiplePayments`, `transactions`, …
- **Lo que el contrato no permite o no documenta:**
  - La creación **no recibe `bankAccountId`**: no se puede elegir la cuenta receptora por enlace.
  - **No hay expiración** del enlace.
  - El ejemplo oficial trae `paymentMethods: ["CODI", "CARD"]` y un pago con tarjeta con propina y comisión: el checkout alojado puede ofrecer más que CoDi (`PRODUCT_BASE.md`, punto abierto 3).

## Diseño

- **Receptor validado antes de habilitar:** `TAPPY_PAYMENT_LINK_ACCOUNT` es la cuenta de pey a la que liquidan los enlaces de esta llave, confirmada con pey fuera de Tappy.
  - Vacía (por defecto) → `409 Payment links are not enabled`, antes de reservar.
  - Una venta cuyo receptor es otra cuenta → `409 Payment links are not enabled for this receiver`, sin intento ni llamada a pey. Tappy nunca inventa un destinatario.
  - **Solo con `TAPPY_ENVIRONMENT=test` y el proveedor simulado hasta B39**: un enlace no se puede consultar todavía y no vence, así que uno incierto o sin pagar bloquearía su venta (intento activo), y permitir otro intento sin verificar podría cobrar dos veces. Es la misma regla provisional que B36 aplicó al celular hasta B37.
- **Creación con pey:** importe exacto, `clientReferenceId` = referencia de la venta, `metadata` con intento y referencia, `hasTip: false`, `isMultiplePayments: false` y retornos `TAPPY_PUBLIC_BASE_URL/payment-links/success` y `/payment-links/back`. No se envía ni se inventa expiración.
- **Verificación antes de exponer la URL:**
  - la URL debe ser `https://app.pey.mx/payment-link/{id}` exacta (sin otro host, puerto, query ni fragmento);
  - Tappy lee el enlace (`GET /payment-link/{id}`) y exige mismo `id`, importe y referencia, sin propina y de un solo pago;
  - `paymentMethods` debe ser exactamente `["CODI"]`.
  - Métodos distintos → rechazo definitivo `UNVERIFIED_PAYMENT_METHODS` (intento `failed`, API `502`).
  - URL no oficial, enlace que no coincide (incluido un `isMultiplePayments` ausente), lectura fallida o respuesta inválida → `reconciling` (`202`) sin URL.
  - **En todos esos casos el id que pey devolvió se guarda como `provider_request_id`** (nunca la URL), para que B39 pueda consultar un enlace que existe en pey. Si el id ya pertenece a otro intento, se registra un aviso y el intento queda sin él.
  - Un rechazo de pey (`400`/`429`) → `failed` con su tipo (`502`).
- **Estado:** `pending` con `next_action: share_link` (`wait_for_link` al crear) y `payment_url`; `expires_at` siempre `null`. El enlace se guarda en `payment_attempts.payment_url` (migración `0028`).
- **Retorno web separado del motor** (`tappy.sales.link_return`, rutas definidas una sola vez en `LINK_SUCCESS_PATH`/`LINK_BACK_PATH` y cabeceras compartidas con la página de restablecimiento vía `tappy.platform.pages.secured_page`): `/payment-links/success` y `/payment-links/back` son públicas, no leen ni escriben nada, ignoran cualquier parámetro y dicen que el pago no está confirmado. `no-store`, `no-referrer`, `nosniff` y CSP sin scripts.
- **Simulador:** URLs `https://payment-link.simulated.invalid/SIM-…`, que no se pueden pagar.
- **Fuera de alcance (B39):** consultar el enlace y confirmar el pago, y levantar la restricción de ambiente.

## Trazabilidad UC → AC → TC

| UC | AC | TC | Tests | Resultado |
| --- | --- | --- | --- | --- |
| B38-UC01 | B38-AC01 | B38-TC01 | `test_a_validated_receiver_gets_the_official_link_with_amount_and_reference_still_pending`: `201`, `pending`, `share_link`, URL e id oficiales, referencia de la venta, `expires_at: null`, venta `open`; el cuerpo enviado lleva importe exacto, referencia, sin propina ni pagos múltiples y solo campos del esquema; Tappy lee el enlace antes de exponerlo. Además `test_the_simulated_provider_creates_a_marked_link_that_cannot_be_paid` | PASS |
| B38-UC02 | B38-AC02 | B38-TC02 | `test_links_stay_disabled_until_a_validated_receiver_is_configured` y `test_a_receiver_other_than_the_validated_one_never_gets_a_link` (`409`, 0 intentos, 0 llamadas); `test_an_unofficial_url_is_never_exposed` (http, host parecido, otro host, texto → `202` sin URL); `test_a_link_whose_methods_are_not_only_codi_fails_without_exposing_its_url` (`CODI+CARD`, `CARD`, vacío → `502 UNVERIFIED_PAYMENT_METHODS`, la URL no aparece en ninguna respuesta); `test_a_link_that_does_not_match_the_sale_is_never_exposed` (importe, id, propina, referencia, pago múltiple); `test_a_read_back_without_the_single_payment_flag_is_not_trusted`; `test_a_link_that_cannot_be_read_back_is_kept_by_its_id_without_a_url` (`500`, `404`, no JSON, timeout → `202` con el id y sin URL); `test_a_rejected_link_fails_with_pey_error_type`; `test_links_cannot_be_enabled_until_their_payments_can_be_verified` | PASS |
| B38-UC03 | B38-AC03 | B38-TC03 | `test_opening_a_return_page_without_paying_never_marks_the_sale_received` (éxito, éxito con `status=PAID&transactionId=…` y regreso → `200` HTML «has not been confirmed»; venta `open`, sin cubrir, sin transferencias, intento `pending`) y `test_a_link_never_expires_on_a_window_tappy_made_up` (30 días + `run-jobs` → sigue `pending`, `expires_at: null`) | PASS |

## TDD

**Red** sobre `50824c7` con `tests/sales/test_payment_links.py`: fallan los 22.

```
FAILED tests/sales/test_payment_links.py::test_a_validated_receiver_gets_the_official_link_with_amount_and_reference_still_pending
FAILED tests/sales/test_payment_links.py::test_the_simulated_provider_creates_a_marked_link_that_cannot_be_paid
FAILED tests/sales/test_payment_links.py::test_links_stay_disabled_until_a_validated_receiver_is_configured
FAILED tests/sales/test_payment_links.py::test_a_receiver_other_than_the_validated_one_never_gets_a_link
FAILED tests/sales/test_payment_links.py::test_an_unofficial_url_is_never_exposed[http://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH]
FAILED tests/sales/test_payment_links.py::test_an_unofficial_url_is_never_exposed[https://app.pey.mx.evil.example/payment-link/01HXYZ1234567890ABCDEFGH]
FAILED tests/sales/test_payment_links.py::test_an_unofficial_url_is_never_exposed[https://evil.example/payment-link/01HXYZ1234567890ABCDEFGH]
FAILED tests/sales/test_payment_links.py::test_an_unofficial_url_is_never_exposed[not a url]
FAILED tests/sales/test_payment_links.py::test_a_link_whose_methods_are_not_only_codi_fails_without_exposing_its_url[methods0]
FAILED tests/sales/test_payment_links.py::test_a_link_whose_methods_are_not_only_codi_fails_without_exposing_its_url[methods1]
FAILED tests/sales/test_payment_links.py::test_a_link_whose_methods_are_not_only_codi_fails_without_exposing_its_url[methods2]
FAILED tests/sales/test_payment_links.py::test_a_link_that_does_not_match_the_sale_is_never_exposed[changes0]
FAILED tests/sales/test_payment_links.py::test_a_link_that_does_not_match_the_sale_is_never_exposed[changes1]
FAILED tests/sales/test_payment_links.py::test_a_link_that_does_not_match_the_sale_is_never_exposed[changes2]
FAILED tests/sales/test_payment_links.py::test_a_rejected_link_fails_with_pey_error_type
FAILED tests/sales/test_payment_links.py::test_links_cannot_be_enabled_until_their_payments_can_be_verified[local-simulated]
FAILED tests/sales/test_payment_links.py::test_links_cannot_be_enabled_until_their_payments_can_be_verified[production-pey]
FAILED tests/sales/test_payment_links.py::test_links_cannot_be_enabled_until_their_payments_can_be_verified[test-pey]
FAILED tests/sales/test_payment_links.py::test_opening_a_return_page_without_paying_never_marks_the_sale_received[/payment-links/success-params0]
FAILED tests/sales/test_payment_links.py::test_opening_a_return_page_without_paying_never_marks_the_sale_received[/payment-links/success-params1]
FAILED tests/sales/test_payment_links.py::test_opening_a_return_page_without_paying_never_marks_the_sale_received[/payment-links/back-params2]
FAILED tests/sales/test_payment_links.py::test_a_link_never_expires_on_a_window_tappy_made_up
22 failed in 11.06s
```

- Motivos: `link` era inerte (`201 creating` sin proveedor), no existían `TAPPY_PAYMENT_LINK_ACCOUNT`, `payment_url` ni las páginas de retorno.

**Mutaciones** sobre `447b9ac`, con `tests/sales/test_payment_links.py` (22 tests):

```
M1 canal sin cuenta habilitado: 1 failed, 21 passed in 9.87s
    test_links_stay_disabled_until_a_validated_receiver_is_configured
M2 receptor distinto aceptado: 1 failed, 21 passed in 9.55s
    test_a_receiver_other_than_the_validated_one_never_gets_a_link
M3 URL no oficial aceptada: 4 failed, 18 passed in 9.70s
    test_an_unofficial_url_is_never_exposed[http://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH]
    test_an_unofficial_url_is_never_exposed[https://app.pey.mx.evil.example/payment-link/01HXYZ1234567890ABCDEFGH]
M4 host sin comparar exacto: 1 failed, 21 passed in 10.12s
    test_an_unofficial_url_is_never_exposed[https://app.pey.mx.evil.example/payment-link/01HXYZ1234567890ABCDEFGH]
M5 metodos sin verificar: 3 failed, 19 passed in 9.66s
    test_a_link_whose_methods_are_not_only_codi_fails_without_exposing_its_url[methods0]
    test_a_link_whose_methods_are_not_only_codi_fails_without_exposing_its_url[methods1]
M6 importe sin comparar: 1 failed, 21 passed in 10.17s
    test_a_link_that_does_not_match_the_sale_is_never_exposed[changes0]
M7 propina aceptada: 1 failed, 21 passed in 10.29s
    test_a_link_that_does_not_match_the_sale_is_never_exposed[changes2]
M8 propina pedida: 1 failed, 21 passed in 9.89s
    test_a_validated_receiver_gets_the_official_link_with_amount_and_reference_still_pending
M9 referencia no enviada: 1 failed, 21 passed in 10.02s
    test_a_validated_receiver_gets_the_official_link_with_amount_and_reference_still_pending
M10 expiracion inventada: 2 failed, 20 passed in 9.90s
    test_a_validated_receiver_gets_the_official_link_with_amount_and_reference_still_pending
    test_a_link_never_expires_on_a_window_tappy_made_up
M11 restriccion de ambiente quitada: 3 failed, 19 passed in 9.93s
    test_links_cannot_be_enabled_until_their_payments_can_be_verified[local-simulated]
    test_links_cannot_be_enabled_until_their_payments_can_be_verified[production-pey]
M12 enlace sin guardar URL: 2 failed, 20 passed in 9.90s
    test_a_validated_receiver_gets_the_official_link_with_amount_and_reference_still_pending
    test_the_simulated_provider_creates_a_marked_link_that_cannot_be_paid
M13 accion de QR para enlace: 4 failed, 18 passed in 10.01s
    test_a_validated_receiver_gets_the_official_link_with_amount_and_reference_still_pending
    test_opening_a_return_page_without_paying_never_marks_the_sale_received[/payment-links/success-params0]
M14 sin leer el enlace: 3 failed, 19 passed in 9.87s
    test_a_link_that_does_not_match_the_sale_is_never_exposed[changes0]
    test_a_link_that_does_not_match_the_sale_is_never_exposed[changes1]
```

**Ronda 2 (`412ea6f`):** el Red se demuestra revirtiendo cada corrección sobre el candidato (R1–R5), y las M1–M14 se repiten (29 tests):

```
R1 id del enlace descartado: 14 failed, 15 passed in 13.62s
    test_an_unofficial_url_is_never_exposed[http://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH]
    test_an_unofficial_url_is_never_exposed[https://app.pey.mx.evil.example/payment-link/01HXYZ1234567890ABCDEFGH]
R2 id descartado en el rechazo: 3 failed, 26 passed in 13.56s
    test_a_link_whose_methods_are_not_only_codi_fails_without_exposing_its_url[methods0]
    test_a_link_whose_methods_are_not_only_codi_fails_without_exposing_its_url[methods1]
R3 pago unico supuesto si falta: 1 failed, 28 passed in 13.71s
    test_a_read_back_without_the_single_payment_flag_is_not_trusted
R4 referencia sin comparar: 1 failed, 28 passed in 14.07s
    test_a_link_that_does_not_match_the_sale_is_never_exposed[changes3]
R5 pago multiple sin comparar: 1 failed, 28 passed in 13.85s
    test_a_link_that_does_not_match_the_sale_is_never_exposed[changes4]
M1 canal sin cuenta habilitado: 1 failed, 28 passed in 14.36s
    test_links_stay_disabled_until_a_validated_receiver_is_configured
M2 receptor distinto aceptado: 1 failed, 28 passed in 13.87s
    test_a_receiver_other_than_the_validated_one_never_gets_a_link
M3 URL no oficial aceptada: 4 failed, 25 passed in 13.73s
    test_an_unofficial_url_is_never_exposed[http://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH]
    test_an_unofficial_url_is_never_exposed[https://app.pey.mx.evil.example/payment-link/01HXYZ1234567890ABCDEFGH]
M4 host sin comparar exacto: 1 failed, 28 passed in 13.83s
    test_an_unofficial_url_is_never_exposed[https://app.pey.mx.evil.example/payment-link/01HXYZ1234567890ABCDEFGH]
M5 metodos sin verificar: 3 failed, 26 passed in 13.76s
    test_a_link_whose_methods_are_not_only_codi_fails_without_exposing_its_url[methods0]
    test_a_link_whose_methods_are_not_only_codi_fails_without_exposing_its_url[methods1]
M6 importe sin comparar: 1 failed, 28 passed in 13.88s
    test_a_link_that_does_not_match_the_sale_is_never_exposed[changes0]
M7 propina aceptada: 1 failed, 28 passed in 13.43s
    test_a_link_that_does_not_match_the_sale_is_never_exposed[changes2]
M8 propina pedida: 1 failed, 28 passed in 13.54s
    test_a_validated_receiver_gets_the_official_link_with_amount_and_reference_still_pending
M9 referencia no enviada: 1 failed, 28 passed in 13.55s
    test_a_validated_receiver_gets_the_official_link_with_amount_and_reference_still_pending
M10 expiracion inventada: 2 failed, 27 passed in 13.83s
    test_a_validated_receiver_gets_the_official_link_with_amount_and_reference_still_pending
    test_a_link_never_expires_on_a_window_tappy_made_up
M11 restriccion de ambiente quitada: 3 failed, 26 passed in 13.70s
    test_links_cannot_be_enabled_until_their_payments_can_be_verified[local-simulated]
    test_links_cannot_be_enabled_until_their_payments_can_be_verified[production-pey]
M12 enlace sin guardar URL: 2 failed, 27 passed in 13.77s
    test_a_validated_receiver_gets_the_official_link_with_amount_and_reference_still_pending
    test_the_simulated_provider_creates_a_marked_link_that_cannot_be_paid
M13 accion de QR para enlace: 4 failed, 25 passed in 13.55s
    test_a_validated_receiver_gets_the_official_link_with_amount_and_reference_still_pending
    test_opening_a_return_page_without_paying_never_marks_the_sale_received[/payment-links/success-params0]
M14 sin leer el enlace: 5 failed, 24 passed in 13.76s
    test_a_link_that_does_not_match_the_sale_is_never_exposed[changes0]
    test_a_link_that_does_not_match_the_sale_is_never_exposed[changes1]
```

## Cambios esperados en tests anteriores (`447b9ac`)

B13, B14 y B36 usaban `link` como el último canal «inerte», y B38 es justo lo que lo activa:

- El `client` compartido de `tests/sales/conftest.py` habilita enlaces para el receptor A (simulador, ambiente `test`), así que los conflictos con `link` (`test_second_attempt_with_another_key_or_channel_conflicts[link]`, la clave repetida con otro método y la carrera de reservas) siguen probándose igual.
- `test_reserving_an_attempt_leaves_it_creating_on_the_sale` y `test_interrupted_reservation_stays_recoverable_after_a_restart` ya no tienen canal inerte: usan un proveedor que se detiene antes de responder (`InterruptedProvider`), que es lo que ambos describen. La reserva queda `creating`, y tras reiniciar la misma clave la repite.
- Se retira `test_other_channels_stay_reserved_without_calling_the_qr_provider[link]`: ya no queda canal sin proveedor. Lo sustituye `test_the_simulated_provider_creates_a_marked_link_that_cannot_be_paid`.
- El JSON esperado del intento añade `payment_url: null`.
- `EarlyPaymentProvider` (`test_out_of_order.py`) implementa `create_link`.
- `test_a_link_attempt_is_never_queried_as_another_channel` (B37) habilita el canal en su propia configuración.
- Ronda 2 (`c5dbbf9`): `open_sale` pasa a `tests/sales/support.py` (antes copiado en `phone_support.py`), los ajustes de prueba sin base usan `standalone_settings` de `tests/support.py`, y `FakePey` acepta una excepción como respuesta de un `GET`.

## Aplicabilidad por superficie

| Superficie | Aplica | Justificación |
| --- | --- | --- |
| API | Sí | Petición, status y JSON de intentos `link`. Los 15 contratos sin autenticación no cambian |
| Contrato de pey | Sí, con pey falso | Fixture oficial. Sin pey real ni checkout alojado |
| Retorno web | Sí | Dos páginas nuevas, capturadas abajo |
| Base de datos | Sí | Migración `0028` con una columna nula |
| Panel | No aplica | El back office no cambia |

## B38-VC01 — API y retorno web

Script local de la sesión, con pey falso y bases aisladas desechables, sobre `412ea6f`. Los cuerpos son extractos de los campos relevantes. Los tests son la forma reproducible del mismo recorrido.

**TC01 receptor validado y respuesta oficial con URL**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **201** · `{"method": "link", "status": "pending", "next_action": "share_link", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": "https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH", "failure_code": null, "expires_at": null}`
- llamadas a pey: `['POST /payment-link/create', 'GET /payment-link/01HXYZ1234567890ABCDEFGH']` · intentos en la base: 1
- cuerpo enviado a `POST /payment-link/create`: `{"amount": 300.0, "successUrl": "https://tappy.example/payment-links/success", "backUrl": "https://tappy.example/payment-links/back", "hasTip": false, "isMultiplePayments": false, "clientReferenceId": "PPJQMC02M4", "metadata": "<id de intento y referencia>"}` · `clientReferenceId` = referencia de la venta: True
- `GET /sales/{id}` → `{"status": "open", "covered": false, "transfers": []}` · intentos `[('pending', 'share_link', '01HXYZ1234567890ABCDEFGH', 'https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH', None)]`

**TC02 canal sin cuenta validada**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **409** · `{"detail": "Payment links are not enabled"}`
- llamadas a pey: `[]` · intentos en la base: 0
- `GET /sales/{id}` → `{"status": "open", "covered": false, "transfers": []}` · intentos `[]`

**TC02 receptor de la venta distinto de la cuenta validada**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **409** · `{"detail": "Payment links are not enabled for this receiver"}`
- llamadas a pey: `[]` · intentos en la base: 0
- `GET /sales/{id}` → `{"status": "open", "covered": false, "transfers": []}` · intentos `[]`

**TC02 URL no oficial (`https://evil.example/…`)**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **202** · `{"method": "link", "status": "reconciling", "next_action": "wait_for_verification", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": null, "failure_code": null, "expires_at": null}`
- llamadas a pey: `['POST /payment-link/create']` · intentos en la base: 1
- `GET /sales/{id}` → `{"status": "open", "covered": false, "transfers": []}` · intentos `[('reconciling', 'wait_for_verification', '01HXYZ1234567890ABCDEFGH', None, None)]`

**TC02 checkout con tarjeta además de CoDi (`paymentMethods: ["CODI", "CARD"]`)**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **502** · `{"detail": "The payment link provider rejected the request (UNVERIFIED_PAYMENT_METHODS)"}`
- llamadas a pey: `['POST /payment-link/create', 'GET /payment-link/01HXYZ1234567890ABCDEFGH']` · intentos en la base: 1
- `GET /sales/{id}` → `{"status": "open", "covered": false, "transfers": []}` · intentos `[('failed', 'new_attempt', '01HXYZ1234567890ABCDEFGH', None, None)]`

**TC02 la relectura del enlace falla (`GET /payment-link/{id}` → 500)**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **202** · `{"method": "link", "status": "reconciling", "next_action": "wait_for_verification", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": null, "failure_code": null, "expires_at": null}`
- llamadas a pey: `['POST /payment-link/create', 'GET /payment-link/01HXYZ1234567890ABCDEFGH']` · intentos en la base: 1
- `GET /sales/{id}` → `{"status": "open", "covered": false, "transfers": []}` · intentos `[('reconciling', 'wait_for_verification', '01HXYZ1234567890ABCDEFGH', None, None)]`

**TC02 pey rechaza la creación (`400 INVALID_URL`)**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **502** · `{"detail": "The payment link provider rejected the request (INVALID_URL)"}`
- llamadas a pey: `['POST /payment-link/create']` · intentos en la base: 1
- `GET /sales/{id}` → `{"status": "open", "covered": false, "transfers": []}` · intentos `[('failed', 'new_attempt', None, None, None)]`

**TC02 configuración fuera de `test` con el simulador**

- `TAPPY_ENVIRONMENT=production`, `TAPPY_PAYMENT_PROVIDER=pey`, `TAPPY_PAYMENT_LINK_ACCOUNT=…` → no arranca: «TAPPY_PAYMENT_LINK_ACCOUNT is only accepted in the test environment with the simulated provider until link payments can be verified»

**TC03 abrir el retorno de éxito sin pagar**

- `POST /sales/{id}/attempts` `{"method": "link"}` → **201** · `{"method": "link", "status": "pending", "next_action": "share_link", "provider_request_id": "01HXYZ1234567890ABCDEFGH", "payment_url": "https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH", "failure_code": null, "expires_at": null}`
- llamadas a pey: `['POST /payment-link/create', 'GET /payment-link/01HXYZ1234567890ABCDEFGH']` · intentos en la base: 1
- `GET /sales/{id}` → `{"status": "open", "covered": false, "transfers": []}` · intentos `[('pending', 'share_link', '01HXYZ1234567890ABCDEFGH', 'https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH', None)]`
- `GET /payment-links/success` (sin sesión) → **200** `text/html; charset=utf-8` · «We are checking your payment» · «This payment has not been confirmed. Tappy only confirms a payment after it verifies the bank transfer, and the merchant will see the result in their app.»
- `GET /payment-links/success?status=PAID&transactionId=01KRFJKXPJ543PN80P9BJQKGFX` (sin sesión) → **200** `text/html; charset=utf-8` · «We are checking your payment» · «This payment has not been confirmed. Tappy only confirms a payment after it verifies the bank transfer, and the merchant will see the result in their app.»
- `GET /payment-links/back` (sin sesión) → **200** `text/html; charset=utf-8` · «You left the payment page» · «This payment has not been confirmed. Tappy only confirms a payment after it verifies the bank transfer, and the merchant will see the result in their app.»
- `GET /sales/{id}` → `{"status": "open", "covered": false, "transfers": []}` · intentos `[('pending', 'share_link', '01HXYZ1234567890ABCDEFGH', 'https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH', None)]`
- intento 30 días atrás + `run-jobs` → código 0
- `GET /sales/{id}` → `{"status": "open", "covered": false, "transfers": []}` · intentos `[('pending', 'share_link', '01HXYZ1234567890ABCDEFGH', 'https://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH', None)]`

**Retorno web servido por la aplicación** (`python -m tappy` local en `127.0.0.1:8391`, `TAPPY_ENVIRONMENT=test`, ancho de 390 px, Chrome DevTools):

| `/payment-links/success?status=PAID&transactionId=…` | `/payment-links/back` |
| --- | --- |
| ![Retorno de éxito](B38/return-success.png) | ![Regreso](B38/return-back.png) |

Cabeceras: `cache-control: no-store`, `referrer-policy: no-referrer`, `x-content-type-options: nosniff`, `content-security-policy: default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'`.

**Validación:**

- **TC01:** con el receptor validado, la URL oficial y el id de pey se conservan con la referencia de la venta y el importe exacto; el intento queda `pending` (`share_link`) sin expiración y la venta sigue `open`.
- **TC02:** sin cuenta validada o con otro receptor no hay intento ni llamada a pey; una URL no oficial o una relectura fallida quedan sin exponer (`reconciling`) pero con el id de pey guardado; un checkout con tarjeta falla con `UNVERIFIED_PAYMENT_METHODS` sin mostrar la URL; un rechazo de pey falla con su tipo; la configuración fuera de `test` no arranca.
- **TC03:** abrir el retorno de éxito (incluso con `status=PAID` en la URL) o el de regreso no cambia nada: venta `open`, sin transferencias; 30 días después el enlace sigue `pending` sin expiración inventada.

Estado VC01: **PASS**.

## Checks

`uv run python -m quality.check` sobre la ronda 2 (`412ea6f` + evidencia), con `.env` exportado:

- format, lint, types (mypy strict) y hygiene: PASS;
- migrations: PASS, con `0028` aplicada, revertida hasta la base, reaplicada e igual a los modelos;
- tests: PASS, 753 passed, con Postgres real aislado;
- api: PASS, 15 contratos sin diferencias;
- evidence: B01–B37 y B41–B42 APPROVED. B38 al 100 % y bloqueado solo porque la review está `PENDING`.

En la ronda 1 (`447b9ac`, sin evidencia), los 8 pasos dieron PASS con 746 tests.

## Umbral

AC PASS / AC aplicables = 3/3 = **100 %**.

## Puntos abiertos para B39

- **Venta bloqueada por un enlace pendiente:** un enlace no vence, así que mientras siga `pending` la venta no admite otro intento. B39 debe definir cómo se verifica o se retira antes de levantar la restricción de ambiente.
- **Enlaces creados sin URL expuesta:** cuando la URL no es oficial, el enlace no coincide o la relectura falla, el intento queda `reconciling` con el id de pey guardado (sin URL). Hoy la conciliación no consulta enlaces (`not_queryable`); B39 debe consultarlos por ese id.
- **Un enlace con tarjeta por cada reintento:** los métodos dependen de la cuenta de pey. Si la cuenta ofrece tarjeta, cada intento crea en pey otro enlace pagable con tarjeta (nunca expuesto), falla con `UNVERIFIED_PAYMENT_METHODS` y permite el siguiente; la cuota de B33 lo acota. B39 puede deshabilitar el canal tras ese rechazo.
- **El retorno no inicia la consulta:** `PRODUCT_BASE.md` pide que volver de la página de éxito active una consulta de estado. Aquí las páginas son inertes, lo que cumple AC03; iniciar la consulta corresponde a B39.
- **`isMultiplePayments` obligatorio en la relectura:** el esquema de pey no marca campos obligatorios. Si pey omite el campo cuando vale `false`, ningún enlace se expondría (falla de forma segura). La prueba real (#112) debe registrar si pey lo envía.
- **Tarjeta en el checkout:** si pey no permite enlaces solo CoDi para esta cuenta, el canal no se podrá usar; se confirma con la prueba real (#112).

## Review Standards/Spec

| Ronda | Revisión | Standards | Spec | Hallazgos |
| --- | --- | --- | --- | --- |
| 1 | `ed8b10f` | REQUEST_CHANGES | REQUEST_CHANGES | Standards 2 (should-fix) + 5 notas; Spec 2 (should-fix) + 3 notas |
| 2 | `412ea6f` | APPROVE | APPROVE | Sin bloqueantes; Standards 1 nota (aplicada en `bc73485`), Spec 1 nota (registrada en «Puntos abiertos para B39») |

### Hallazgos de la ronda 1 y su corrección (`c5dbbf9`, `412ea6f`)

1. **El id de un enlace creado se perdía si no se exponía** (Standards 2 y Spec 1) → `ProviderUnavailableError` y `ProviderRejectedError` llevan el `provider_request_id`; `create_link` lo adjunta en cuanto pey respondió `200` con id, y `record_uncertain`/`record_rejected` lo guardan (con el mismo bloqueo de referencia y el mismo conflicto de unicidad que `record_issued`). R1/R2.
2. **Pago único supuesto si falta el campo y comparaciones sin test** (Standards 1 y Spec 2) → `isMultiplePayments` es obligatorio en la relectura (R3), y hay casos para otra referencia (R4), pago múltiple (R5) y relectura fallida (`500`, `404`, no JSON, timeout).
3. **Rutas de retorno repetidas** (Standards 3) → `LINK_SUCCESS_PATH`/`LINK_BACK_PATH` en un solo lugar.
4. **Cabeceras de seguridad copiadas** (Standards 4) → `tappy.platform.pages.secured_page`, usado también por la página de restablecimiento (sus tests siguen pasando).
5. **`except ValueError, ValidationError` redundante** (Standards 5) → `except ValueError`.
6. **`AttemptRequest` con nueve posicionales** (Standards 6) → argumentos con nombre para los opcionales.
7. **Duplicación en tests** (Standards 7) → `open_sale` compartido, preparación explícita de la relectura en cada test y `standalone_settings`.
8. **Notas de Spec** (tarjeta por reintento, retorno que no consulta, checkout no capturado) → registradas en «Puntos abiertos para B39».

## Estado final

Standards y Spec aprueban (APPROVE) la ronda 2 sobre `412ea6f`. La revisión final `bc73485` aplica la nota de Standards (mensajes de `ProviderUnavailableError`/`ProviderRejectedError` sin mencionar QR) sin cambiar comportamiento; la nota de Spec queda en «Puntos abiertos para B39». AC 3/3 = 100 %, VC01 PASS. El canal sigue limitado a `test` con el simulador hasta que B39 permita verificar los pagos por enlace.

`uv run python -m quality.check` sobre `bc73485` con esta evidencia aprobada: PASS en format, lint, types, hygiene, migrations, tests (753 passed), api y evidence (B01–B38 y B41–B42 APPROVED).

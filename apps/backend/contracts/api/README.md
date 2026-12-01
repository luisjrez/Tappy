# Tappy API contract for mobile clients

- `openapi.json` is the published contract (OpenAPI 3.1). It is generated from the application with `uv run python -m quality.openapi`, and `tests/contract` fails when the application and this file differ.
- `examples/` holds canonical examples: real answers of access, of the QR flow and of their errors, with synthetic ids, tokens, references and times. Each file names its operation and status, and `tests/contract` validates every example against `openapi.json` and compares each one with the shape of the same answer produced live.
- `baselines/` and `cases.toml` are the unauthenticated snapshots checked by `python -m quality.api_snapshots`.

## Conventions

- **Money** is an integer number of centavos (`amount_cents`, `confirmed_amount_cents`, `received_amount_cents`), always in MXN (`currency: "MXN"`). Decimals, strings, booleans and `null` are rejected with `422`, never converted; amounts outside `1..TAPPY_SALE_MAX_AMOUNT_CENTS` are rejected with `422` too.
- **Times** are ISO 8601 in UTC with a `Z` suffix (`2026-11-30T18:00:00Z`), possibly with fractional seconds. Calendar dates (`date`, `start`, `end`) are `YYYY-MM-DD` business days in `TAPPY_TIMEZONE`.
- **Ids** are UUIDs; `reference` is the sale's short code shared with the payer and the provider.
- **Sale status:** `open`, `paid` or `review`. `paid` only comes from verified evidence of the exact amount (a signed provider event or a provider query). A provider label, an unknown provider status, a return page or a client request never makes a sale `paid`. `covered` tells whether an exact reception exists, also while a sale is in `review`.
- **Attempt status:** `creating`, `pending`, `reconciling` (provider outcome uncertain: never repeat the payment), `expired`, `paid` or `failed`. `next_action` tells the client what to show (`show_qr`, `wait_for_qr`, `new_attempt`, `hide_qr`, `none`, …).

## Access

- `POST /auth/login` answers an `access_token` and a `refresh_token`, each with its expiry (`expires_at`, `refresh_expires_at`). Every other operation sends `Authorization: Bearer <access_token>`.
- When the access token expires, `POST /auth/refresh` with the refresh token answers a new pair and retires the previous one; a refresh token is used once. When the refresh fails with `401`, the client signs in again.
- `GET /auth/me` answers the identity behind the token: its `reference`, `email`, `role` (`operator` or `admin`) and `status`.

## Errors

Every answer carries an `X-Request-ID` header. A client may send its own (`[A-Za-z0-9_-]{8,64}`, not only digits); otherwise the server generates one.

| Status | Body | Meaning |
| --- | --- | --- |
| `401` | `{"detail": "…"}` | Missing, invalid or expired access token |
| `403` | `{"detail": "…"}` | The role cannot perform the operation |
| `404` | `{"detail": "…"}` | The resource does not exist or belongs to another merchant |
| `409` | `{"detail": "…"}` | Idempotency key reused with other content, an attempt already active, or charges blocked |
| `422` | `{"detail": [{"type", "loc", "msg"}]}` or `{"detail": "…"}` | Invalid request: field issues, or a rule such as the amount range |
| `429` | `{"detail": "…", "retry_after_seconds": n}` and `Retry-After` | Quota exceeded; retry after the seconds given |
| `500` | `{"detail": "Internal server error", "reference": "…"}` | Unexpected error; `reference` equals `X-Request-ID` and identifies the request in the server logs, so the client shows it when the user reports the problem |
| `502` | `{"detail": "…"}` | The provider rejected the request; the attempt is `failed` |

Provider errors and secrets are never passed through.

## Idempotency and recovery

- `POST /sales` and `POST /sales/{sale_id}/attempts` require an `Idempotency-Key` header (`^[A-Za-z0-9_-]{8,128}$`). The client generates it when the user confirms and keeps it while retrying.
- Repeating a request with the same key and content returns the same resource with `200` (the first answer was `201`, or `202` for an uncertain attempt), also after the app or the server restarts. The same key with other content answers `409`.
- After losing an answer, the client repeats the same request with the same key, or reads `GET /sales/{sale_id}`. It never creates a new attempt to "retry" a payment.

## Channels

The contract is verified for the QR channel. Phone requests and payment links share the same attempt and evidence rules, but they are only required of clients once the product commits to them; payment links are currently limited to the test environment.

# Tappy backend

FastAPI modular monolith. Python 3.14, dependencies managed with uv inside `apps/backend/.venv`.

## Setup

```sh
cd apps/backend
uv sync
cp .env.example .env
```

Fill `.env` with local, non-production values. `TAPPY_SECRET_KEY` must have at least 32 characters.

## Database

```sh
docker compose up -d --wait
set -a; source .env; set +a
uv run alembic upgrade head
```

`db` keeps local data in the `db-data` volume. `test-db` is a separate server on tmpfs used only by pytest: each test creates and drops its own `tappy_test_*` database, and the suite refuses to run when `TAPPY_TEST_DATABASE_URL` points to the same server as `TAPPY_DATABASE_URL`.

## Run

```sh
set -a; source .env; set +a
uv run python -m tappy
curl http://127.0.0.1:8000/health
curl http://127.0.0.1:8000/ready
```

`/ready` answers 200 only when Postgres is reachable and the schema is at the latest migration; otherwise 503 `{"status": "unavailable"}`.

Missing or invalid configuration stops startup with the list of invalid variables; values are never printed.

Mobile clients build against the published contract in [`contracts/api`](contracts/api/README.md): `openapi.json`, canonical examples, and the conventions for money, times, states, errors and idempotency. After changing a route or a DTO, regenerate it with `uv run python -m quality.openapi`; `tests/contract` fails while it is out of date.

## First administrator

There is no public sign-up and no default password. Provision the first administrator from a trusted shell; the password is read only from standard input (hidden and confirmed when typed in a terminal), never from arguments or environment variables:

```sh
uv run python -m tappy.identity bootstrap-admin --email admin@example.com
uv run python -m tappy.identity show --email admin@example.com
```

Passwords are normalized with Unicode NFKC, need between `TAPPY_PASSWORD_MIN_LENGTH` (default 12) and `TAPPY_PASSWORD_MAX_LENGTH` (default 128) characters and are rejected when they appear in a short list of common passwords; they are stored as Argon2id hashes. Running the command again for an existing email (compared case-insensitively) changes nothing and exits with an error.

## Session policy

`POST /auth/login` returns an opaque access token and an opaque refresh token; only their SHA-256 digests are stored. Every rejected login (unknown email, wrong password, inactive identity) gets the same `401 Invalid email or password`. `GET /auth/me` returns the identity that owns the access token.

| Setting | Default |
| --- | --- |
| `TAPPY_ACCESS_TOKEN_TTL_SECONDS` | `900` (15 minutes, minimum 60) |
| `TAPPY_SESSION_MAX_LIFETIME_SECONDS` | `2592000` (30 days, minimum 3600) |

- `POST /auth/refresh {"refresh_token": …}` rotates atomically: it returns a new pair and the previous access and refresh tokens stop working. Renewal never extends the session beyond its absolute lifetime, counted from login.
- Presenting a refresh token that was rotated more than 10 seconds earlier (reuse) fails and revokes the whole session; a concurrent duplicate renewal within that window only fails, so the winning renewal keeps working.
- `POST /auth/logout` with the bearer token (also accepted once expired, never once rotated or revoked) revokes the whole session: neither its access token nor its refresh token work afterwards.
- `uv run python -m tappy.identity deactivate --email …` marks the identity inactive and revokes all its sessions.

## Operators API

Administrator bearer token required (`401` without a valid token, `403` for operators). There is no public sign-up.

| Method and path | Result |
| --- | --- |
| `POST /operators {"email", "initial_password"}` | `201` with `reference`, `email`, `role`, `status`; `409` if the email exists (case-insensitive); `422` for an invalid email or password policy. The password is never echoed. |
| `GET /operators` · `GET /operators/{reference}` | Operator identities only (`404` for administrators or unknown references) |
| `POST /operators/{reference}/deactivate` | Marks the operator inactive and revokes all its sessions |

## Merchants

Every merchant query is scoped by membership: administrators see every merchant, operators only the merchants they belong to. A merchant outside the caller's scope answers `404` (its existence is not revealed).

| Method and path | Who | Result |
| --- | --- | --- |
| `GET /merchants` · `GET /merchants/{id}` | Any active identity | Merchants within scope, with their operators |
| `POST /merchants {"name"}` | Administrators | Create a merchant |
| `POST /merchants/{id}/members {"operator_reference"}` | Administrators | `201` assigns an active operator; repeating it answers `200` and keeps the original membership |

The back office has a **Merchants** page to create merchants and assign operators.

### Receiving accounts

Each merchant has at most one receiving account: an account already authorized at the provider, registered by an administrator. Tappy never opens bank accounts and offers no public sign-up for them.

| Method and path | Who | Result |
| --- | --- | --- |
| `PUT /merchants/{id}/receiver {"provider_account_id", "beneficiary_name", "clabe", "enabled"}` | Administrators | Creates or replaces the receiving account. The CLABE needs 18 digits and a valid check digit; only its last 4 digits are stored. A provider account ID used by another merchant answers `409` |
| `GET /merchants/{id}/receiver` | Any active identity within scope | Beneficiary, masked account (`**************1234`), `enabled`, `can_issue` and `blocked_reason`; `404` when none is configured |
| `POST /merchants/{id}/issuance-check {}` | Any active identity within scope | `200` with the receiver new charges will use, or `409` with the reason they are blocked (no receiver, or receiver disabled). The body accepts no fields: callers cannot choose a receiver |

Disabling a receiving account only blocks new charges; the account and the merchant's records stay. The same rule decides availability in the API, the issuance check and the back office, where the **Merchants** page shows and edits each receiving account.

## Password recovery

`POST /auth/password-reset/request {"email": …}` (also the "Forgot your password?" form at `/admin/forgot-password`, linked from the panel login) always answers `202` with the same generic message, and the request does the same work for every account: it records rate-limit attempts and queues an encrypted recovery job. The worker later checks whether the account exists and is active and only then issues a token and an email, so neither the response nor its timing reveals which emails are registered.

- The link is `TAPPY_PUBLIC_BASE_URL/password-reset#token=…`: its origin comes from configuration, never from the request `Host`, and the token travels in the URL fragment so it never reaches server logs. Tokens are random, valid for `TAPPY_PASSWORD_RESET_TTL_SECONDS` (default 1800) and stored only as SHA-256 digests.
- Requests are limited per email (`TAPPY_RECOVERY_LIMIT_PER_EMAIL`, default 3) and per client origin (`TAPPY_RECOVERY_LIMIT_PER_ORIGIN`, default 10) within `TAPPY_RECOVERY_WINDOW_SECONDS` (default 3600). Limits are stored in Postgres as keyed HMAC digests (no plain email addresses), survive restarts, apply across processes and never block sign-in.
- Recovery jobs and outbound emails keep their payload encrypted with a key derived from `TAPPY_SECRET_KEY` and purge it once processed or sent. Each email is claimed and counted in its own transaction before sending, retried with exponential backoff up to `TAPPY_DELIVERY_MAX_ATTEMPTS` (default 5); an undecryptable payload fails alone without blocking the queue. Delivery is at least once: an ambiguous SMTP failure is retried. Run the worker periodically:

```sh
uv run python -m tappy.notifications deliver
```

- SMTP: `TAPPY_SMTP_HOST`, `TAPPY_SMTP_PORT`, `TAPPY_SMTP_USERNAME`, `TAPPY_SMTP_PASSWORD`, `TAPPY_SMTP_STARTTLS`, `TAPPY_MAIL_FROM`. Locally Compose runs Mailpit (SMTP `127.0.0.1:1025`, inbox `http://127.0.0.1:8025`). Real delivery needs a provider and an authorized sender; it is not exercised in CI.

### Resetting the password

- `GET /password-reset` serves a self-contained page (no third-party resources, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, strict nonce-based CSP). Opening it never consumes the link: a small script reads the token from the URL fragment, removes it from the address bar and fills the form.
- The form (`POST /password-reset`) and the API for mobile (`POST /auth/password-reset/confirm {"token", "new_password"}` → `204`) share one atomic use case: the link must be unused, not invalidated, unexpired and belong to an active identity; the new password must pass the same policy as sign-in. Then, in one transaction, the password hash changes, the link is consumed, every other pending link is invalidated, all sessions (API and panel) are revoked and a "password changed" notice (without the password) is queued. Nothing is signed in automatically.
- Invalid, expired or reused links answer `400` "This link is invalid or has expired"; a policy violation answers `422` and keeps the link usable. Extra fields such as `role` or `email` are rejected (`422`). Concurrent confirmations succeed at most once, even across different pending links of the same identity (the identity row is locked first). The form also rejects a foreign `Origin` header (`403`) and oversized fields.

## Sales

A sale is the commercial obligation to receive a fixed amount. Creating one does not request money from the bank and does not mean anything was paid.

| Method and path | Who | Result |
| --- | --- | --- |
| `POST /sales {"merchant_id", "amount_cents", "concept"?}` with `Idempotency-Key` | Operators of that merchant | `201` with the sale; `200` with the same sale when the key is repeated with the same content; `409` when the key was used with other content; `404` for a merchant outside the caller's memberships; `409` with the reason when the merchant has no enabled receiving account; `403` for administrators |
| `GET /sales/{id}` | Operators of the sale's merchant and administrators | The stored sale; `404` for unknown sales or sales of other merchants |
| `POST /sales/{id}/attempts {"method": "qr" \| "phone" \| "link"}` with `Idempotency-Key` | Operators of the sale's merchant | `201` reserves a payment attempt in `creating`; `200` with the same attempt when the key is repeated; `409` when the sale already has an active attempt, is not `open`, its merchant cannot issue charges, or the key was used with other content |

- `amount_cents` is a JSON integer of MXN centavos between 1 and `TAPPY_SALE_MAX_AMOUNT_CENTS` (default and upper bound 100000000, the provider's documented maximum). Decimals, strings and booleans are rejected; nothing is rounded.
- `concept` is optional, collapses whitespace and has at most 40 characters (the provider's limit for the text shown to the payer).
- Every sale gets a unique 10-character `reference`, starts as `open` and keeps a snapshot of the beneficiary and masked account it was created for, so later receiver changes do not rewrite it. The body accepts no receiver, currency, status or reference.
- `Idempotency-Key` is required (8–128 letters, digits, `-` or `_`; a UUID works). Generate one when the operator confirms the sale and resend it on every retry. Keys belong to the identity that used them and are stored in Postgres, so repeats are recognised across restarts, processes and concurrent requests: a concurrent repeat waits for the first request and then returns its sale. A request that fails (validation, blocked receiver) does not consume its key.
- A sale has at most one active payment attempt (`creating`, `pending` or `reconciling`), enforced by a partial unique index; `expired` and `failed` attempts allow a new one. Reserving locks the sale row only for that short transaction and never calls the provider, so an interrupted process leaves the attempt in `creating`, visible in `GET /sales/{id}` under `attempts`. Reserving an attempt does not request money yet.
- A `qr` attempt asks the configured QR provider for the QR after the reservation commits, then stores the provider's request ID and the exact QR payload and moves the attempt to `pending`. Repeating the request (same key) or reading the sale again never asks the provider for another QR. `pending` only means the QR exists: it never means money was received. `phone` and `link` attempts stay reserved until their channels exist.
- The provider is chosen with `TAPPY_PAYMENT_PROVIDER`:
  - `simulated` (default): a local simulator whose attempts carry `"simulated": true` and whose payloads start with `SIMULATED-CODI-QR` (they cannot be paid).
  - `pey`: calls `POST /codi/qr` of the pey CoDi API (contract `2026-10-20`) with `TAPPY_PEY_API_KEY` as a server-side bearer token, `TAPPY_PEY_BASE_URL` (default `https://api.pey.mx`; plain `http://` only for `127.0.0.1`/`localhost`) and `TAPPY_PEY_TIMEOUT_SECONDS` (default 10). Centavos are sent as exact pesos, the QR goes to the receiving account snapshotted on the sale (`bankAccountId`), and the attempt keeps pey's `id` and `qrString` exactly. A rejection (400/429) fails the attempt with pey's error type (`failure_code`, API `502`); a timeout, connection failure, server error or invalid answer keeps the attempt `creating` (API `503`) and never invents an ID. The key never appears in responses or logs. Real delivery against pey has not been exercised yet. A QR is refused with `409` when the merchant's receiving account changed after the sale was created, so the payer never sees a beneficiary different from the sale's.
- A QR is usable for `TAPPY_QR_EXPIRATION_SECONDS` (default 900, at least pey's minimum of 360, at most one day). The window is sent to pey as `expiration` and the attempt shows `expires_at`, counted from just before the provider call, so it never outlasts pey's own window. Expiration uses the server clock only: reading the sale (`GET /sales/{id}`) or the `run-jobs` batch moves a `pending` attempt past `expires_at` to `expired`; client clocks, `Date` headers or parameters never change it. `expired` means the display window ended, not that the bank revoked or rejected anything: the sale stays `open`, no `failure_code` is set and an authentic late payment still confirms it. `paid` attempts never expire, and `reconciling` attempts are not expired by their window. Each attempt carries a `next_action`: `wait_for_qr` (creating), `show_qr` (pending), `wait_for_verification` (reconciling), `verify_before_retry` (expired, then `new_attempt` once verified unpaid), `new_attempt` (failed) or `none` (paid).
- **Phone requests** (`POST /sales/{id}/attempts` with `{"method": "phone", "phone_number": "55 1234 5678"}`) send a CoDi payment request to the payer's phone through the same attempt engine: same idempotency key, quota, receiver checks and uncertainty handling as a QR. The number is normalized to 10 digits (spaces, dots, hyphens and a `52`/`+52` prefix are accepted); a missing, malformed or extra number answers `422` before any attempt is reserved or any provider call is made. The channel stays disabled (`409`) until `TAPPY_PHONE_REQUEST_NUMBERS` lists the consented test numbers (comma separated, 10 digits each); any other number answers `422`. With pey it calls `POST /codi/pn`; the attempt keeps pey's `transactionId` as `provider_request_id` and the Banxico folio `codiId` as `provider_folio`. A sent request is `pending` with `next_action: wait_for_payment` (`wait_for_request` while creating, `none` once withdrawn): pey reports neither delivery nor reading, so the API never claims either. Only the last four digits are stored (`payer_phone: "******5678"`). The idempotency check identifies the number with an HMAC keyed by `TAPPY_SECRET_KEY` (with its own purpose prefix, separate from session signing), so the stored digest cannot be reversed by trying every number; rotating the key makes a retry of an in-flight request with the same idempotency key answer `409`; the full number is not kept in the database, responses or logs. A lost provider answer keeps the attempt `reconciling` and the retry with the same key replays it without a second request; the same key with another number answers `409`. The payment is confirmed like a QR's, through the same deduplicated confirmation: the `codi.pn.payment_received` webhook (identified by its `transactionId`) or `reconcile`/`run-jobs`, which ask pey `GET /transaction/{transactionId}`. `PAID` with the exact amount confirms; `PENDING` is no evidence yet, and a `404`, a rate limit, a server error, a timeout or an unusable answer keep the doubt: none of them fails the request, infers that the payer refused it or is not enrolled, or sends a new request. An expired request with no payment is verified like a QR, so a new attempt is allowed. pey's transaction amount may include a fee charged to the payer; an amount different from the sale's goes to review instead of confirming. New requests count against `TAPPY_ATTEMPT_CREATION_QUOTA` like any attempt.
- **Payment links** (`POST /sales/{id}/attempts` with `{"method": "link"}`) return the provider's official link with the sale's amount and reference, through the same attempt engine. pey's link creation (`POST /payment-link/create`) cannot choose the receiving account, so the channel stays disabled (`409`) until `TAPPY_PAYMENT_LINK_ACCOUNT` names the pey bank account that this API key's links settle into, confirmed with pey; a sale whose receiver is another account answers `409` and no link is created. **Until link payments are verified with real pey and a pending link can be withdrawn, the setting is only accepted with `TAPPY_ENVIRONMENT=test` and the simulated provider**: pey links never expire and cannot be deactivated, so an unpaid link would block its sale for good. How a pending link is withdrawn is a product decision tracked in [#119](https://github.com/luisjrez/Tappy/issues/119). With pey, Tappy sends the exact amount, the sale reference as `clientReferenceId`, its attempt and reference as `metadata`, `hasTip: false`, `isMultiplePayments: false`, and `TAPPY_PUBLIC_BASE_URL/payment-links/success` and `/payment-links/back` as the return pages; no expiration is sent or invented (`expires_at` stays `null`). It then reads the link back (`GET /payment-link/{id}`) and only exposes it when the URL is an `https://app.pey.mx/payment-link/{id}` URL and the link matches the sale (same id, amount and reference, no tip, single payment) and accepts CoDi only: other payment methods fail the attempt with `UNVERIFIED_PAYMENT_METHODS` (API `502`), and an unofficial URL or a mismatch keeps the attempt `reconciling` (`202`) without a URL. A created link is `pending` with `next_action: share_link` (`wait_for_link` while creating) and `payment_url`. The return pages are public, read nothing and change nothing: opening `/payment-links/success` without paying never marks the sale received. The simulated provider returns `https://payment-link.simulated.invalid/…` URLs, which cannot be paid.
- **Link payments are confirmed by their transactions, never by the link status.** pey's `payment_link.status_updated` webhook and `reconcile`/`run-jobs` (`GET /payment-link/{id}`, by the id kept since creation, including `reconciling` links that never exposed a URL) turn each listed transaction into evidence for the link's attempt. pey sends no `bankAccountId` for links, so the receiving account is the link's account. A CoDi transaction for the exact amount covers the sale once, however many times and by whichever path it arrives. A `PAID` or `PARTIAL` status without transactions changes nothing. A partial or different amount is recorded and sends the sale to review (`amount_mismatch`). A card or unknown payment method opens an `unverified_method` exception without recording a transfer, and a transaction without an amount is incomplete evidence. A link query that fails (`404`, `429`, `500`, another `id`, a timeout) keeps the doubt and never fails the link.
- `covered` is `true` once an attempt received the exact amount. When an attempt covers the sale, the other active attempts are withdrawn (`withdrawn_at`, `next_action: hide_qr`): their QR should no longer be shown, but nothing is cancelled at the bank, and a payment that still arrives through them is recorded as a double reception. An authentic late payment to an old `expired` attempt covers the sale the same way. On a sale that is no longer `open`, attempts that were not paid suggest `none`.
- `GET /sales` lists the sales the caller may see (operators: their merchants; administrators: all), one row per sale, newest first (`created_at`, then id). Each row has the amount, status, `covered`, `confirmed_amount_cents`, `attempt_count` and the receiver snapshot. Filters: `merchant_id` (`404` for a merchant the caller cannot access), `status` (`open` = pending, `paid`, `review`; a `review` sale may already be `covered`), `created_from` / `created_to` (timestamps with a time zone, `from` inclusive and `to` exclusive). `limit` is 1–50 (default 20; the architecture's page maximum); the response's `next_cursor` is passed back as `cursor` for the next page, and rows created meanwhile never shift or repeat later pages. Invalid or unknown filters, limits or cursors answer `422`. Sales keep showing their receiver snapshot even after the receiver is disabled.
- `GET /sales/{id}/receipt` returns the data of a receipt, without generating a PDF, only for a sale with a confirmed reception: the exact transfer of a `paid` attempt (the first one when there are more). It contains the sale reference, merchant name, beneficiary and masked account snapshot, amount, currency, concept, pey's transaction id, payment and reception times, `simulated` and `under_review` (a double reception keeps the sale in review). Payer data, raw provider payloads, account identifiers and credentials are never included. A pending sale or one with only a different amount answers `404` "The sale has no confirmed reception"; another merchant's sale answers `404` "Sale not found".
- `GET /merchants/{id}/summary/daily?date=YYYY-MM-DD` summarizes one business day of a merchant the caller may see (`404` otherwise). The day runs from local midnight to midnight in `TAPPY_TIMEZONE` (default `America/Mexico_City`, any IANA zone); without `date` it is today on the server clock. Money received is the sum of the recorded transfers paid that day (pey's payment time), so pending sales count nothing and a repeated notification never adds twice. It reports `received_amount_cents`, `transfer_count`, `covered_sale_count` (sales whose covering transfer, the first exact one, was paid that day: a second transfer adds money but never another covered sale, on any day), `review_sale_count` (sales in review with transfers that day) and `open_exception_count` (the merchant's open exceptions opened that day, with or without a transfer). A day without transfers reports zeros.
- `GET /merchants/{id}/summary?period=day|week|month&date=YYYY-MM-DD` reports the local day, the Monday-to-Sunday week or the calendar month containing `date` (today on the server clock without it), with explicit `start` and `end` dates and a daily breakdown (`days`, including days without transfers). Totals follow the same rules as the daily summary, which is the `day` period. A transfer is dated by pey's payment time; a valid reception whose evidence carries no `datePaid` is recorded and dated by its reception time instead, shown as `dated_by: reception` (with `occurred_at: null`) on the sale and the receipt and counted in `reception_dated_transfer_count`. A present but invalid `datePaid` is still incomplete evidence. A month-end payment notified the next month counts in its bank month, once, also when reconciliation finds it again; when later evidence for the same transaction brings the bank time of a reception-dated transfer, that bank time is filled in once (the only change the database allows on a recorded transfer) and the transfer moves to its bank period without changing the money. Unknown periods or parameters answer `422`.
- A new attempt on the same sale is a retry: it keeps the sale, amount and reference and links the previous attempt (`previous_attempt_id`; each attempt can be retried once). It is refused with `409` while an attempt is active or uncertain (`creating`, `pending`, `reconciling`) and while the latest attempt is `expired` but not yet verified. Expiring an attempt enqueues a verification job; when `run-jobs` (or `reconcile`) finds no payment for the expired QR, the attempt gets `verified_at` and a retry is allowed; a payment found instead confirms the sale. `failed` attempts can be retried at once. `late_payment_possible` is `true` on a retry whose previous attempt issued a QR, because that QR may still receive a late payment.
- Amount, currency, concept, merchant, reference and receiver snapshot cannot change after creation: there is no update route and the database rejects such updates.

### Quotas and request limits

Quotas are counted in Postgres (`operation_quotas`), so they hold across processes, restarts and concurrent requests: a reservation is an atomic upsert in the same transaction as the work it allows, and a creation that rolls back gives its slot back. Windows are fixed (`TAPPY_QUOTA_WINDOW_SECONDS`, default 60) and a merchant's or identity's previous windows are purged when it reserves again.

| Setting | Default | Counts | Scope |
| --- | --- | --- | --- |
| `TAPPY_SALE_CREATION_QUOTA` | 10 | New sales (`POST /sales`) | Merchant |
| `TAPPY_ATTEMPT_CREATION_QUOTA` | 10 | New attempts (`POST /sales/{id}/attempts`), the only route that calls the provider to create a QR | Merchant |
| `TAPPY_SALE_READ_QUOTA` | 120 | `GET /sales`, `GET /sales/{id}`, `GET /sales/{id}/receipt` | Authenticated identity |

- Over the quota the API answers `429` with a `Retry-After` header and `{"detail", "retry_after_seconds"}`: the seconds, rounded up, until the current window ends. Nothing is created and the provider is not called.
- Only new work spends quota: repeating an accepted sale or QR request (same `Idempotency-Key`) returns the stored result for free and never gets `429`, and a refused request (validation, blocked receiver, active attempt) rolls its reservation back. A request whose original answer was `429` stored nothing, so repeating it is new work. Unauthenticated requests are refused with `401` before any quota is counted. Reads count whenever they are authenticated, also when they answer `404`.
- Reading a sale only uses Tappy's own state: no read calls the provider, however often a pending attempt is polled. The provider is queried only by `reconcile` and `run-jobs`.
- API request bodies are limited to `TAPPY_API_MAX_BODY_BYTES` (default 16384) and answer `413` above it, whether the size is declared or streamed. Webhooks keep their own limit. Pages of `GET /sales` stay limited to 50 rows.

## Provider webhooks

`POST /webhooks/pey` receives pey events signed with [Standard Webhooks](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md). It answers `204` only after the event is stored in Postgres; verification and storage happen before any effect on sales (applying events is a later step).

- `TAPPY_PEY_WEBHOOK_SECRET` (`whsec_…`, from the pey portal) is required; without it the endpoint answers `503`.
- The signature is checked over the original bytes (`webhook-id`, `webhook-timestamp`, body) with HMAC-SHA256; any `v1` entry of a space-separated `webhook-signature` list may match (secret rotation). Timestamps outside `TAPPY_WEBHOOK_TOLERANCE_SECONDS` (default 300) are rejected. Invalid signatures or timestamps answer `401`, bodies over `TAPPY_WEBHOOK_MAX_BODY_BYTES` (default 262144) `413`, signed events whose JSON object lacks a `type` `400` (pey events are flat objects such as `codi.qr.payment_received` with `amount`, `codiQrId`, `transactionId` and `metadata`).
- After storing it, the event is applied right away; if that fails it stays `received` and `uv run python -m tappy.sales process-events` applies it later. A `codi.qr.payment_received` event confirms a payment only when everything matches the attempt: the QR id (`codiQrId`), the attempt id in `metadata.tappy_attempt_id` (if present), the receiving account (`bankAccountId`, which must be the account the QR was issued for), the exact amount in pesos (no rounding) and a `transactionId`. Then, in one transaction, the transfer is recorded, the attempt becomes `paid` and the sale `paid`; `GET /sales/{id}` shows `confirmed_amount_cents` and `transfers` (provider transaction id, amount, payment date, reception time and the verified beneficiary and masked account). Recorded transfers cannot be changed.
- Doubtful evidence never covers a sale; it opens a payment exception (`payment_exceptions`) and marks the event `review`:
  - `amount_mismatch`: money reached the merchant's account for this QR but the amount differs. The real transfer is kept (it counts in `confirmed_amount_cents`), the sale becomes `review` and accepts no new attempts.
  - `double_reception`: another distinct verified transfer of the merchant's own account arrives for a sale that already received money (the same QR paid twice, an old expired QR paid after a retry, or the exact amount after a short one). The transfer is kept and counts in `confirmed_amount_cents` (two transfers of 300.00 show 600.00), an attempt paid with the exact amount becomes `paid`, and the sale becomes `review` with `covered: true`.
  - `receiver_mismatch` (another or no `bankAccountId`), `incomplete_evidence` (no transaction id or amount, or a payment date that is present but invalid), `conflicting_transfer` (a transaction id already recorded with other data) and `sale_not_open` (an attempt that can no longer receive money): nothing is added to the merchant.
  - `unassociated`: the QR or attempt cannot be identified with certainty; no sale is touched and nothing is associated by approximation.
  `GET /sales/{id}` lists the sale's exceptions; `uv run python -m tappy.sales exceptions` lists all open ones. Reprocessing an event never opens the same exception twice. Events that are not payment evidence stay `unmatched`.
- Events may arrive before the QR creation response is stored. An event whose `metadata.tappy_attempt_id` names an attempt of the same provider that has no QR id yet (still `creating`, or `reconciling` after an uncertain creation) adopts its `codiQrId` and is applied normally; an attempt that already has another QR id (or that `failed` or `expired`) is never re-associated, and a creation response whose QR id differs from the adopted one leaves the attempt for reconciliation (`duplicate_provider_id`). An event without that metadata stays `unassociated` until the QR id is recorded; recording it applies the waiting events and resolves their `unassociated` exceptions, also when both happen at the same time. Attempt statuses follow one transition table (`tappy.sales.transitions`, the allowed exits of the architecture's attempt states; `failed` → `paid` is left to late-payment handling with an exception): a late creation response, rejection or timeout never moves a `paid` attempt back, and an attempt request whose payment arrived first answers `201` with the attempt `paid`.
- The raw body, its SHA-256 digest, the event id and type and the signed timestamp are stored in `webhook_events`, unique per provider, environment (`TAPPY_ENVIRONMENT`) and `webhook-id`. A repeated delivery with the same content is acknowledged without a second record or effect. A delivery with an id already stored but **different content** is also acknowledged, but the original is kept untouched and the variant is stored in `webhook_event_conflicts` for review (`uv run python -m tappy.sales event-conflicts`).
- Another event for a transfer that is already recorded (same provider, environment and `transactionId`) is marked `duplicate`: the transfer is counted once, also when events and other evidence for it are processed at the same time. If storage is unavailable the answer is `503`, so the provider retries.
- When a notification is missing, `uv run python -m tappy.sales reconcile <attempt-id>` asks the configured provider for the payments of that attempt's QR (pey `GET /transaction/codi/qr/{id}`, following `nextToken` for at most 10 pages of 20) and applies each `PAID` transaction through the same confirmation as webhooks. pey's answer carries no `bankAccountId`, so the receiving account is the one the QR was issued for, and the QR id must be the attempt's own. A transfer already recorded by a webhook (or by an earlier reconciliation) is a `duplicate` and is never counted twice. No transactions, only `PENDING` ones, a 404, a rate limit, a server error, a timeout or an unbounded number of pages never fail or expire the attempt: the payment stays unconfirmed and the command says why. A confirmation closes the attempt's pending reconciliation jobs. Attempts without a QR id cannot be queried by id. The simulated provider never reports payments.
- `uv run python -m tappy.sales run-jobs` runs one batch and is meant to be scheduled (for example every minute with cron); there is no external queue. A batch applies up to `TAPPY_JOB_BATCH_SIZE` stored webhook events still `received` (an event persisted before a crash is applied by the next batch), moves `creating` attempts older than `TAPPY_ATTEMPT_CREATION_TIMEOUT_SECONDS` to reconciliation, and claims up to `TAPPY_JOB_BATCH_SIZE` (default 20) due reconciliation jobs with a lease of `TAPPY_JOB_LEASE_SECONDS` (default 600; with pey it must exceed 40 times `TAPPY_PEY_TIMEOUT_SECONDS`, the longest bounded query). Claims use `FOR UPDATE SKIP LOCKED` and a lease owner: while a lease is live no other runner takes the job, and a runner whose lease expired can no longer finish or reschedule it. Every claim counts as a try. A confirmed or reviewed job is `done`, and every batch also closes the jobs of attempts already paid by a webhook. An attempt without a QR id (an interrupted creation) cannot be queried by id, so its job becomes `exhausted` at once for an operator; a later webhook can still confirm it. Any other result (no evidence, provider problem) is rescheduled after `TAPPY_JOB_BACKOFF_SECONDS` doubled per try up to `TAPPY_JOB_BACKOFF_MAX_SECONDS` (defaults 60 and 3600), or later when pey answers `429` with a `Retry-After` in seconds (bounded to one day). After `TAPPY_JOB_MAX_TRIES` (default 8), including claims whose runner crashed, the job becomes `exhausted` and is no longer retried; the payment stays unconfirmed for an operator. `uv run python -m tappy.sales reconciliations` lists pending and exhausted jobs with tries, lease and last problem. Leases are compared with the runner's clock, so runner hosts must keep their clocks synchronized. Money is never counted twice because every path goes through the same deduplicated confirmation.

## Diagnostics and recovery

### Error references and logs

- Every HTTP response carries an `X-Request-ID` header. A caller may send its own (8–64 letters, digits, `-` or `_`, not only digits, so it is never mistaken for a phone or a CLABE in the logs); anything else is replaced by a generated 32-character reference.
- An unexpected error answers `500` with `{"detail": "Internal server error", "reference": "<X-Request-ID>"}` and logs `Unhandled error in <method> <route template>` with the traceback under the same reference, so a user's report can be matched to the log line. Expected errors keep their own status and `detail`.
- `python -m tappy` (Uvicorn's own server and access lines included), `python -m tappy.sales` and `python -m tappy.identity` log to stderr as `time level logger [reference] message` (`-` outside a request). Every line, traceback included, is redacted before it is written:
  - the configured secrets (`TAPPY_SECRET_KEY`, `TAPPY_PEY_API_KEY`, `TAPPY_PEY_WEBHOOK_SECRET` with and without its `whsec_` prefix, `TAPPY_SMTP_PASSWORD` and the database password) become `[redacted]`, longest first, and so do `Bearer` tokens and `whsec_` keys. A configured secret shorter than 8 characters is not replaced, because it could not be told apart from ordinary words: the process warns at startup which setting is too short (never its value). Use longer secrets;
  - CLABEs keep only their last four digits (`**************6789`) when written as 18 digits or grouped `3 3 11 1` or `4 4 4 4 2`;
  - Mexican phone numbers keep only their last four digits (`******5678`) when written as 10 digits, grouped `2 4 4` or `3 3 4` with spaces, dots or hyphens, with the area code in brackets (`(55) 1234 5678`), and optionally prefixed with `52`, `+52` or `+52 1`;
  - both rules also apply when the number is URL-encoded in a logged path (`%2B52…`, `%20` between groups). Digits inside longer identifiers (UUIDs, digests, ids), amounts, dates and versions are left alone;
  - email addresses become `[email]`.
- A command that fails unexpectedly logs `Command <name> failed` with the redacted traceback and exits `1`.
- Each reconciliation job logs `Reconciliation job <id> for sale <reference> (attempt <id>): <outcome>`, so a sale reference can be followed through `run-jobs`.
- Stored webhook bodies (`webhook_events.payload`, `webhook_event_conflicts.payload`) may contain payer data from pey's `metadata` (originating CLABE, tracking key, external metadata). They are evidence of a reception. They are never logged, never returned by the API or the back office, and are readable only with direct database access. The commands diagnose with event ids, digests, types and statuses only. How long they are kept and when they are purged or minimized is a pending product decision ([#109](https://github.com/luisjrez/Tappy/issues/109)); until then they are kept.

### Backlog

`uv run python -m tappy.sales backlog` prints the delay indicators:

- `received webhook events`: events stored but not applied yet;
- `due reconciliation jobs`: jobs a runner may claim now (due, without a live lease);
- `leased reconciliation jobs`: jobs held by a runner, and how many of those leases already expired (a runner that died);
- `exhausted reconciliation jobs`;
- `attempts creating longer than TAPPY_ATTEMPT_CREATION_TIMEOUT_SECONDS`;
- `open payment exceptions`.

Received events, due jobs and stalled creations also show how long their oldest item has waited, in seconds. `reconciliations` lists the open jobs with their sale reference, and `run-jobs` resumes them.

### Backup and restore

Back up with the server's own `pg_dump` (the custom format keeps the schema, the Alembic version and every row, pending jobs and stored events included). Always restore into a **new** database: `createdb` refuses a name that already exists, so a restore never overwrites the running database. Each step runs only if the previous one succeeded, and `--single-transaction` leaves the new database empty if the restore fails halfway.

```sh
docker compose exec -T db pg_dump --format=custom --no-owner -U tappy -d tappy > tappy.dump \
  && docker compose exec -T db createdb -U tappy tappy_restored \
  && docker compose exec -T db pg_restore --no-owner --exit-on-error --single-transaction \
    -U tappy -d tappy_restored < tappy.dump
```

Then point a process at the restored database (`TAPPY_DATABASE_URL=…/tappy_restored`) and check it:

1. `GET /ready` answers `200`, so the schema is current.
2. `uv run python -m tappy.sales backlog` and `reconciliations` show the pending work.
3. `uv run python -m tappy.sales run-jobs` resumes it. A job whose runner died keeps its lease until it expires and is then claimed again; it finishes once, and a second `run-jobs` claims nothing.

Switch the application to the restored database only after these checks. The procedure is tested end to end against a disposable Compose project (`tests/test_backup_restore.py`), never against the development or a production database. Dumps contain the stored webhook bodies and must be handled as sensitive data.

## Real QR test

The end-to-end test against pey with real money is manual, small and authorized. It never runs from CI or the test suite, and a simulation or a fake pey server never counts as this test. **Status: blocked.** The prerequisites below are not met yet ([docs/research/pey-validation.md](../../docs/research/pey-validation.md), open questions 1 and 2); the run is tracked in [#112](https://github.com/luisjrez/Tappy/issues/112). Update this line in the same change that records a real run.

Before running it, every prerequisite must be confirmed in writing:

1. **Access:** an authorized pey account, its API key and webhook secret, delivered to the operator running the test (never through git, issues or chat).
2. **Receiver:** a receiving account whose holder is eligible under pey's terms (each merchant receives in its own account; a concentrating account is forbidden) and that is enabled in Tappy.
3. **pey environment:** pey confirms which environment the key belongs to; if it is production, the participants agree that the payment is real and is not refunded.
4. **Webhook:** a public HTTPS URL of this deployment (`…/webhooks/pey`) registered in the pey portal for that API key.
5. **Tappy environment:** `TAPPY_ENVIRONMENT=integration` with its own database, secrets and identifiers, never the development database. Back it up with the procedure in [Backup and restore](#backup-and-restore) before the run and again after it, keep the second dump with the operator's private record (it holds the only Tappy-side record of a real transfer), and drop the database only after that dump is stored and the sanitized evidence is committed.
6. **Participants and amount:** who creates the sale, who pays, and the agreed amount, kept as small as pey allows.

Rehearse first, with the test environment loaded: `uv run pytest tests/sales/test_rehearsal.py`. It runs the same API path against a fake pey server: a client retry with the same key, an application restart, the payment notification delivered, redelivered and sent again under another id, and a reconciliation query that finds the same transfer. It must end with one reception of the agreed amount. A lost answer between Tappy and pey (the attempt stays `creating` and goes to reconciliation) is covered by `tests/sales/test_uncertain_creation.py` and `tests/sales/test_pey_qr_flow.py`.

Then, with the real configuration exported only in the operator's shell:

1. Create the sale and its QR (`POST /sales`, `POST /sales/{id}/attempts`), and pay it with the agreed amount.
2. Wait for the webhook, or run `uv run python -m tappy.sales reconcile <attempt-id>`.
3. Read `GET /sales/{id}`, `GET /sales`, `GET /merchants/{id}/summary/daily` and `uv run python -m tappy.sales backlog`.
4. Answer the open checks carried from earlier tickets:
   - **pey `429 CALL_LIMIT_REACHED` (B15):** ask pey, or observe if it happens, whether a creation answered with `429` can still create a QR. Record yes, no or unknown; a yes means `429` must become an uncertain outcome.
   - **Quotas (B33):** record pey's request limits for this account and whether `TAPPY_SALE_CREATION_QUOTA`, `TAPPY_ATTEMPT_CREATION_QUOTA` and `TAPPY_SALE_READ_QUOTA` stay below them.
   - **Redaction (B34):** check the logs of the run for any CLABE, phone or other payer data that the redaction left visible. Record which format leaked, never the value.

The repository is public, so the full record of the run stays outside git, in the operator's private storage. Commit only a sanitized comparison in its own file, `docs/evidence/B35-real-qr-run.md`, separate from the rehearsal evidence:

- **Commit:** the day of the run, the Tappy sale reference, the `X-Request-ID` of each call, the last 4 characters of pey's QR and transaction ids, whether the received amount matches the agreed one and was counted once, the statuses and counts read in step 3, the answers to step 4, and the comparison with the rehearsal.
- **Never commit:** keys, secrets, full pey ids, the exact amount and time of the transfer, full CLABEs or accounts, the tracking key (`clave de rastreo`), `numRef`, pey's `metadata`, phone numbers, names or emails of payers, raw webhook bodies, or screenshots that show any of them.

## Back office

Starlette Admin is mounted at `/admin`. Only active administrators can sign in; operators and anonymous visitors are sent back to the login page. The panel reuses the API session model: signing in creates the same revocable session as `POST /auth/login`, expired access is renewed with the stored refresh token, and the logout button revokes the session.

- The browser session lives in the `tappy_admin_session` cookie: `HttpOnly`, `SameSite=Strict`, and `Secure` unless `TAPPY_ADMIN_SECURE_COOKIES=false` (only for local HTTP development).
- Every mutating request (sign-in and sign-out included) needs the signed CSRF token rendered in the form; requests without it get `403`. Starlette Admin marks its CSRF cookie `Secure` when the request scheme is HTTPS, so behind a TLS-terminating proxy run Uvicorn with forwarded headers (`--proxy-headers` and `--forwarded-allow-ips`).
- Replaying an old panel cookie whose refresh token was already rotated revokes the whole session, exactly like the API.
- **Operators** page (`/admin/operators`): create an operator with an initial password that the administrator delivers in person (never emailed, never shown again) and deactivate operators; deactivation revokes their sessions immediately. There is no generic CRUD over identities.
- **Sales** pages (`/admin/sales`, `/admin/sales/{id}`): read-only. The list uses the same authorized, keyset-paginated history as `GET /sales` (filters `status`, `merchant_id`, `created_from`, `created_to`, `limit` up to 50, and a *Next page* link carrying the cursor until every sale is shown); invalid filters answer `400` and an unknown merchant or sale `404`. The detail shows the sale with its attempts (status, QR id, expiry, previous attempt), transfers (amount, payment and reception times, masked account) and exceptions. Amounts are shown in pesos from integer centavos. Times on every panel page are shown in `TAPPY_TIMEZONE` as `YYYY-MM-DD HH:MM:SS` with the zone abbreviation and UTC offset (`2026-12-01 08:33:11 CST (-0600)`); the API and logs keep UTC. There is no route to create, edit, delete or mark a sale received: other methods answer `405` or `404` and nothing changes. Like `GET /sales/{id}`, opening a detail applies server-side expiry to overdue `pending` attempts; it never touches money or reception. Filters are passed in the URL; the list does not name the merchant yet.
- **Incidents** pages (`/admin/exceptions`, `/admin/exceptions/{id}`) list open incidents and let an administrator add follow-up notes and request a reconciliation. The same use cases are exposed to administrators by the API: `GET /exceptions` lists the open incidents in opening order (`{"items"}` with id, reason, sale id and reference or event id, and amounts), each `exceptions[]` entry of `GET /sales/{id}` carries its `id`, and `GET /exceptions/{id}`, `POST /exceptions/{id}/notes` (`{"text"}`, 1–1000 characters) and `POST /exceptions/{id}/reconciliation` (`202`). Notes are stored in `exception_notes` with author and time. A reconciliation request reuses the job runner: one `review_requested` job per attempt (the attempt with the incident's QR id, else the attempt of its transfer in the same sale, else the sale's latest QR attempt; an attempt already `paid` answers `409` because there is nothing left to query); repeating it while pending is `already_pending`, and a finished or exhausted job is re-armed (`rearmed`, tries reset: an administrator's explicit request is the way to retry beyond `TAPPY_JOB_MAX_TRIES`). With an `amount_mismatch` the query usually finds only the short transfer again, so the job ends `exhausted` unless new evidence appears. Every request is also written as a note. Incidents without a sale can only be noted (`409`). Neither action changes money, resolves the incident or marks a sale received; operators get `403` from the API and are sent to the login page by the panel, and panel forms need the CSRF token.
- The panel loads only first-party assets (Starlette Admin's bundled files and the system font stack, never a font CDN), and every panel response carries a `Content-Security-Policy` that limits scripts, styles, fonts, images, connections and forms to its own origin and forbids framing. Inline scripts and styles stay allowed because Starlette Admin's templates use them; the policy replaces any other one a panel page might set.
- Starlette Admin's own logger is limited to errors so sign-in attempts do not write emails to the logs.

## Checks

One command runs the whole battery locally and in CI (`.github/workflows/backend.yml`). It needs the Compose services running and the variables from `.env` exported:

```sh
docker compose up -d --wait
set -a; source .env; set +a
uv run python -m quality.check
```

Steps, all executed even after a failure; the command exits non-zero if any fails:

| Step | Command |
| --- | --- |
| format | `ruff format --check .` |
| lint | `ruff check --no-fix .` |
| types | `mypy` (strict) |
| hygiene | `python -m quality.hygiene src tools tests` — flags comments by token, allows only `noqa`, `type: ignore[...]` and `pragma: no cover` directives |
| migrations | `python -m quality.migrations` — disposable database: upgrade, downgrade to base, upgrade, and model drift check |
| tests | `pytest --junitxml=reports/junit.xml` |
| evidence | `python -m quality.evidence ../../docs/evidence --junit=reports/junit.xml` — evaluates each ticket manifest (`docs/evidence/*.toml`): completeness = PASS AC / applicable AC without rounding, ≥97%, every mandatory AC passing, VC01 PASS or justified N/A, zero pending review findings |

`--steps format,lint` runs a subset. `python -m quality.api_diff baseline.json current.json --normalize body.id` compares two API snapshots after declared normalization (relations between normalized values are preserved, list order is significant) and exits 1 on any difference; it never writes the baseline.

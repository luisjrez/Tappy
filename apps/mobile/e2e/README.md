# End-to-end flows

Maestro flows locate every element by `testID`.

| Flow                              | Purpose                                    |
| --------------------------------- | ------------------------------------------ |
| `smoke.yaml`                      | Welcome and local help (CI smoke)          |
| `a11y-tour.yaml`, `keyboard.yaml` | M18 accessibility tour and keyboard flow   |
| `journey.sh` + `journey/*.yaml`   | M19 integrated journey against a local API |

## M19 integrated journey

`journey.sh <device>` drives the app through UC01–UC03 against a local FastAPI and Postgres with a fake pey. It never calls the real pey and only sends synthetic, signed webhooks to a loopback API.

1. Fake pey: `python3 -I e2e/support/fake_pey.py` (listens on `127.0.0.1:8099`).
2. API on `:8010` with `TAPPY_PAYMENT_PROVIDER=pey`, `TAPPY_PEY_BASE_URL=http://127.0.0.1:8099` and a synthetic `whsec_` secret in `TAPPY_PEY_WEBHOOK_SECRET`.
3. The current development build on the device and Metro started with `EXPO_PUBLIC_STORYBOOK_ENABLED=true` (as `npm run storybook` does). Without the flag, the development bundle throws `undefined is not a function` from the story registry before the app renders.
4. Export the same `TAPPY_*` variables as the API plus:

| Variable                                      | Meaning                                               |
| --------------------------------------------- | ----------------------------------------------------- |
| `E2E_OPERATOR_EMAIL`, `E2E_OPERATOR_PASSWORD` | Synthetic operator with a merchant ready to charge    |
| `E2E_MERCHANT`                                | That merchant's name                                  |
| `E2E_OTHER_EMAIL`, `E2E_OTHER_PASSWORD`       | Synthetic operator of another merchant                |
| `E2E_OTHER_MERCHANT`                          | The other merchant's name                             |
| `E2E_DB_CONTAINER`                            | Postgres container (default `tappy-mobile-dev-db`)    |
| `E2E_API_PORT`                                | API port (default `8010`; `8000` is refused)          |
| `E2E_OUTPUT`                                  | Output folder (default `e2e/output/journey-<device>`) |

The script pauses the API process (`SIGSTOP`) to simulate a lost connection, moves the attempt's expiry into the past to avoid waiting six minutes, and reconciles it with `python -m tappy.sales reconcile`. It checks the database counts between flows and fails on the first mismatch.

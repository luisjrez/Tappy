# End-to-end flows

Maestro flows locate every element by `testID`.

| Flow                              | Purpose                                    |
| --------------------------------- | ------------------------------------------ |
| `smoke.yaml`                      | Welcome and local help (CI smoke)          |
| `a11y-tour.yaml`, `keyboard.yaml` | M18 accessibility tour and keyboard flow   |
| `journey.sh` + `journey/*.yaml`   | M19 integrated journey against a local API |
| `receipt.sh` + `receipt/*.yaml`   | M23 share a verified reception receipt     |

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

## M23 receipt sharing

`receipt.sh <device>` uses the same setup as the journey (fake pey, API on `:8010`, Metro with Storybook, `TAPPY_*` and the operator `E2E_*` variables). It creates a charge, checks that a pending charge offers no receipt, pays it with a synthetic webhook, opens the system share sheet, and closes it. Then a second synthetic transfer moves the sale to review and the step repeats. Between steps it checks in the database that sharing never changed the sale or created an attempt.

On iOS the first share ends with «Copy» and the second one is dismissed. On Android the flow returns with Back from whichever share target opens. A device that also has the preview build installed asks which app opens `tappy://` links; uninstall the preview build first.

#!/usr/bin/env bash
set -euo pipefail

device=$1
here=$(cd "$(dirname "$0")" && pwd)
backend=$(cd "$here/../../backend" && pwd)
output=${E2E_OUTPUT:-$here/output/receipt-$device}
app=${APP_ID:-mx.tappy.mobile.dev}
container=${E2E_DB_CONTAINER:-tappy-mobile-dev-db}
port=${E2E_API_PORT:-8010}
: "${E2E_OPERATOR_EMAIL:?}" "${E2E_OPERATOR_PASSWORD:?}" "${E2E_MERCHANT:?}"
: "${TAPPY_PEY_WEBHOOK_SECRET:?}" "${TAPPY_DATABASE_URL:?}"
run_id=$(date +%s)
concept="Comprobante M23 $run_id"
short_concept="Comprobante M23 corto $run_id"

# shellcheck source=support/lib.sh
source "$here/support/lib.sh"
flow() {
  local dir=$1 name=$2
  shift 2
  maestro --device "$device" test --test-output-dir "$output/$name" -e APP_ID="$app" "$@" "$here/$dir/$name.yaml"
}
if [[ "$port" == "8000" ]]; then
  echo "refusing to use the shared API on port 8000" >&2
  exit 1
fi
copy=yes
if [[ "$device" == emulator-* ]]; then
  copy=no
fi
rm -rf "$output"
mkdir -p "$output"
merchant=$(merchant_id "$E2E_MERCHANT")
state="select status from sales where concept = :'value'"
exceptions="select count(*) from payment_exceptions e join sales s on s.id = e.sale_id where s.concept = :'value' and e.resolved_at is null"
attempts="select count(*) from payment_attempts a join sales s on s.id = a.sale_id where s.concept = :'value'"

flow journey 01-create -e EMAIL="$E2E_OPERATOR_EMAIL" -e PASSWORD="$E2E_OPERATOR_PASSWORD" \
  -e MERCHANT_ID="$merchant" -e AMOUNT_DIGITS=300.10 -e CONCEPT="$concept"
sale=$(sale_id "$concept")
charge=(-e MERCHANT_ID="$merchant" -e SALE_ID="$sale")

echo "== TC02 pending charge"
flow receipt 01-pending "${charge[@]}"

echo "== TC01 + TC03 received charge"
webhook "$concept" "TX-M23-$run_id-1"
flow receipt 02-share "${charge[@]}" -e STATE=charge-received -e STEP=02 -e COPY="$copy"
expect "sharing leaves the sale paid" "$(sql "$concept" "$state")" paid
expect "sharing creates no attempt" "$(sql "$concept" "$attempts")" 1

echo "== TC01 sale under review keeps its warning"
webhook "$concept" "TX-M23-$run_id-2"
flow receipt 02-share "${charge[@]}" -e STATE=charge-review -e STEP=03 -e COPY=no
expect "sharing leaves the sale in review" "$(sql "$concept" "$state")" review
expect "sharing still creates no attempt" "$(sql "$concept" "$attempts")" 1

echo "== TC03 no connection while reading the receipt"
flow receipt 03-open "${charge[@]}" -e STATE=charge-review
pid=$(lsof -tiTCP:"$port" -sTCP:LISTEN)
kill -STOP "$pid"
trap 'kill -CONT "$pid" 2>/dev/null || true' EXIT
flow receipt 04-notice -e NOTICE=charge-receipt-unreachable -e STEP=04
kill -CONT "$pid"
expect "a failed read leaves the sale in review" "$(sql "$concept" "$state")" review

echo "== TC02 discrepancy without an eligible receipt"
flow journey 01-create -e EMAIL="$E2E_OPERATOR_EMAIL" -e PASSWORD="$E2E_OPERATOR_PASSWORD" \
  -e MERCHANT_ID="$merchant" -e AMOUNT_DIGITS=300.10 -e CONCEPT="$short_concept"
short=(-e MERCHANT_ID="$merchant" -e SALE_ID="$(sale_id "$short_concept")")
webhook "$short_concept" "TX-M23-$run_id-3" --amount-cents 29000
expect "a short payment opens an incident" "$(sql "$short_concept" "$exceptions")" 1
flow receipt 03-open "${short[@]}" -e STATE=charge-review
flow receipt 04-notice -e NOTICE=charge-receipt-unavailable -e STEP=05
flow receipt 05-incident -e STEP=05
expect "the explanation leaves the sale in review" "$(sql "$short_concept" "$state")" review
expect "the incident is still open" "$(sql "$short_concept" "$exceptions")" 1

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

sql() {
  docker exec -i "$container" psql -U tappy -d tappy -tA -v value="$1" <<<"$2"
}
expect() {
  if [[ "$2" != "$3" ]]; then
    echo "FAIL $1: expected $3, got $2" >&2
    exit 1
  fi
  echo "PASS $1: $2"
}
flow() {
  local dir=$1 name=$2
  shift 2
  maestro --device "$device" test --test-output-dir "$output/$name" -e APP_ID="$app" "$@" "$here/$dir/$name.yaml"
}
webhook() {
  (cd "$backend" && E2E_API_URL="http://127.0.0.1:$port" uv run python "$here/support/synthetic_webhook.py" "$@")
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
merchant=$(sql "$E2E_MERCHANT" "select id from merchants where name = :'value'")
state="select status from sales where concept = :'value'"
attempts="select count(*) from payment_attempts a join sales s on s.id = a.sale_id where s.concept = :'value'"

flow journey 01-create -e EMAIL="$E2E_OPERATOR_EMAIL" -e PASSWORD="$E2E_OPERATOR_PASSWORD" \
  -e MERCHANT_ID="$merchant" -e AMOUNT_DIGITS=300.10 -e CONCEPT="$concept"
sale=$(sql "$concept" "select id from sales where concept = :'value'")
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

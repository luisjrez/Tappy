#!/usr/bin/env bash
set -euo pipefail

device=$1
here=$(cd "$(dirname "$0")" && pwd)
backend=$(cd "$here/../../backend" && pwd)
output=${E2E_OUTPUT:-$here/output/journey-$device}
app=${APP_ID:-mx.tappy.mobile.dev}
container=${E2E_DB_CONTAINER:-tappy-mobile-dev-db}
port=${E2E_API_PORT:-8010}
: "${E2E_OPERATOR_EMAIL:?}" "${E2E_OPERATOR_PASSWORD:?}" "${E2E_OTHER_EMAIL:?}" "${E2E_OTHER_PASSWORD:?}"
: "${E2E_MERCHANT:?}" "${E2E_OTHER_MERCHANT:?}" "${TAPPY_PEY_WEBHOOK_SECRET:?}" "${TAPPY_DATABASE_URL:?}"
run_id=$(date +%s)
paid_concept="Recorrido M19 cobro $run_id"
recovery_concept="Recorrido M19 recuperacion $run_id"

sql() {
  docker exec -i "$container" psql -U tappy -d tappy -tA -v value="$1" <<<"$2"
}
merchant_id() {
  sql "$1" "select id from merchants where name = :'value'"
}
sale_id() {
  sql "$1" "select id from sales where concept = :'value'"
}
expect() {
  if [[ "$2" != "$3" ]]; then
    echo "FAIL $1: expected $3, got $2" >&2
    exit 1
  fi
  echo "PASS $1: $2"
}
flow() {
  local name=$1
  shift
  maestro --device "$device" test --test-output-dir "$output/$name" -e APP_ID="$app" "$@" "$here/journey/$name.yaml"
}
webhook() {
  (cd "$backend" && E2E_API_URL="http://127.0.0.1:$port" uv run python "$here/support/synthetic_webhook.py" "$@")
}
reconcile() {
  (cd "$backend" && uv run python -m tappy.sales reconcile "$1")
}
api_pid() {
  lsof -tiTCP:"$port" -sTCP:LISTEN
}

if [[ "$port" == "8000" ]]; then
  echo "refusing to pause the shared API on port 8000" >&2
  exit 1
fi
rm -rf "$output"
mkdir -p "$output"
merchant=$(merchant_id "$E2E_MERCHANT")
other_merchant=$(merchant_id "$E2E_OTHER_MERCHANT")
operator=(-e EMAIL="$E2E_OPERATOR_EMAIL" -e PASSWORD="$E2E_OPERATOR_PASSWORD" -e MERCHANT_ID="$merchant")
other=(-e EMAIL="$E2E_OTHER_EMAIL" -e PASSWORD="$E2E_OTHER_PASSWORD" -e MERCHANT_ID="$other_merchant")
transfers="select count(*) from transactions t join sales s on s.id = t.sale_id where s.concept = :'value'"
attempts="select count(*) from payment_attempts a join sales s on s.id = a.sale_id where s.concept = :'value'"
sales="select count(*) from sales where concept = :'value'"

echo "== UC01"
flow 01-create "${operator[@]}" -e AMOUNT_DIGITS=12345 -e CONCEPT="$paid_concept"
paid_sale=$(sale_id "$paid_concept")
webhook "$paid_concept" "TX-M19-$run_id-1" --message-id "msg_m19_${run_id}_1"
webhook "$paid_concept" "TX-M19-$run_id-1" --message-id "msg_m19_${run_id}_1"
webhook "$paid_concept" "TX-M19-$run_id-1"
expect "repeated transfer recorded once" "$(sql "$paid_concept" "$transfers")" 1
flow 02-paid -e MERCHANT_ID="$merchant" -e SALE_ID="$paid_sale"
webhook "$paid_concept" "TX-M19-$run_id-2"
expect "distinct second transfer kept" "$(sql "$paid_concept" "$transfers")" 2
flow 03-review -e MERCHANT_ID="$merchant" -e SALE_ID="$paid_sale"

echo "== UC02"
flow 04-fill "${operator[@]}" -e AMOUNT_DIGITS=6789 -e CONCEPT="$recovery_concept"
pid=$(api_pid)
kill -STOP "$pid"
trap 'kill -CONT "$pid" 2>/dev/null || true' EXIT
flow 05-offline-confirm
kill -CONT "$pid"
flow 06-retry-restart -e MERCHANT_ID="$merchant"
recovery_sale=$(sale_id "$recovery_concept")
expect "one sale after timeout, retry and restart" "$(sql "$recovery_concept" "$sales")" 1
expect "one attempt after restart" "$(sql "$recovery_concept" "$attempts")" 1
sql "$recovery_concept" "update payment_attempts set expires_at = now() - interval '1 second' where sale_id = (select id from sales where concept = :'value')" >/dev/null
flow 07-expired -e SALE_ID="$recovery_sale"
expect "no payment invented while checking" "$(sql "$recovery_concept" "$transfers")" 0
reconcile "$(sql "$recovery_concept" "select a.id from payment_attempts a join sales s on s.id = a.sale_id where s.concept = :'value'")"
flow 08-new-qr -e SALE_ID="$recovery_sale"
expect "new QR after expiry" "$(sql "$recovery_concept" "$attempts")" 2
expect "no payment invented on expiry" "$(sql "$recovery_concept" "$transfers")" 0
webhook "$recovery_concept" "TX-M19-$run_id-LATE" --attempt oldest
webhook "$recovery_concept" "TX-M19-$run_id-LATE" --attempt oldest
expect "late payment recorded once" "$(sql "$recovery_concept" "$transfers")" 1
flow 09-late -e MERCHANT_ID="$merchant" -e SALE_ID="$recovery_sale"
webhook "$recovery_concept" "TX-M19-$run_id-NEW-QR"
expect "payment on the new QR kept beside the late one" "$(sql "$recovery_concept" "$transfers")" 2
flow 10-late-review -e SALE_ID="$recovery_sale"

echo "== UC03"
flow 11-isolation "${other[@]}" -e SALE_ID="$paid_sale"
echo "journey passed: $output"

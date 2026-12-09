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
webhook() {
  (cd "$backend" && E2E_API_URL="http://127.0.0.1:$port" uv run python "$here/support/synthetic_webhook.py" "$@")
}

import argparse
import base64
import hashlib
import hmac
import json
import os
import time
import uuid
from urllib.parse import urlparse

import httpx2
from sqlalchemy import create_engine, make_url, text

LOOPBACK = frozenset({"127.0.0.1", "localhost", "::1"})
ATTEMPT = """
select a.id, a.provider_request_id, s.amount_cents, s.reference, r.provider_account_id
from payment_attempts a
join sales s on s.id = a.sale_id
join receiving_accounts r on r.merchant_id = s.merchant_id
where s.concept = :concept
"""
ORDERS = {
    "latest": text(ATTEMPT + "order by a.created_at desc limit 1"),
    "oldest": text(ATTEMPT + "order by a.created_at asc limit 1"),
}


def local(url: str) -> bool:
    return urlparse(url).hostname in LOOPBACK


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("concept")
    parser.add_argument("transaction")
    parser.add_argument("--attempt", choices=tuple(ORDERS), default="latest")
    parser.add_argument("--message-id")
    parser.add_argument("--amount-cents", type=int)
    arguments = parser.parse_args()
    api = os.environ.get("E2E_API_URL", "http://127.0.0.1:8010")
    database = os.environ["TAPPY_DATABASE_URL"]
    secret = os.environ["TAPPY_PEY_WEBHOOK_SECRET"]
    if not local(api) or make_url(database).host not in LOOPBACK or not secret.startswith("whsec_"):
        raise SystemExit(
            "synthetic webhooks only target a local API and database with a whsec_ secret"
        )
    engine = create_engine(database)
    try:
        with engine.connect() as connection:
            row = connection.execute(
                ORDERS[arguments.attempt], {"concept": arguments.concept}
            ).one()
    finally:
        engine.dispose()
    now = int(time.time())
    event = {
        "type": "codi.qr.payment_received",
        "amount": (arguments.amount_cents or row.amount_cents) / 100,
        "apiKeyId": "SYNTHETIC-LOCAL",
        "bankAccountId": row.provider_account_id,
        "codiQrId": row.provider_request_id,
        "datePaid": now,
        "transactionId": arguments.transaction,
        "metadata": {"tappy_attempt_id": str(row.id), "tappy_reference": row.reference},
    }
    body = json.dumps(event).encode()
    message_id = arguments.message_id or f"msg_{uuid.uuid4().hex}"
    key = base64.b64decode(secret.removeprefix("whsec_"))
    signed = f"{message_id}.{now}.".encode() + body
    signature = base64.b64encode(hmac.new(key, signed, hashlib.sha256).digest()).decode()
    response = httpx2.post(
        f"{api}/webhooks/pey",
        content=body,
        headers={
            "Content-Type": "application/json",
            "webhook-id": message_id,
            "webhook-timestamp": str(now),
            "webhook-signature": f"v1,{signature}",
        },
    )
    response.raise_for_status()
    print(f"webhook {response.status_code} {arguments.transaction} {message_id}")


if __name__ == "__main__":
    main()

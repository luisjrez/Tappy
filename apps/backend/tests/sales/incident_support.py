import json
import uuid
from typing import Any

from fastapi.testclient import TestClient

from tests.payments.webhook_support import Delivery, deliver
from tests.sales.support import (
    IDEMPOTENCY_HEADER,
    OPERATOR_A,
    RECEIVER_A,
    bearer,
    create_sale,
    ready_merchant,
)
from tests.support import scalar

PRICE = 30000
SHORT = 25000


def incident_event(**changes: object) -> bytes:
    event = {
        "type": "codi.qr.payment_received",
        "amount": SHORT / 100,
        "bankAccountId": RECEIVER_A["provider_account_id"],
        "datePaid": 1795000000,
        "transactionId": "TX-SHORT",
        **changes,
    }
    return json.dumps(event).encode()


def short_payment(client: TestClient, database_url: str) -> tuple[dict[str, Any], str]:
    merchant = ready_merchant(client, database_url, "Tienda Demo A", OPERATOR_A)
    operator_a = bearer(client, OPERATOR_A)
    sale: dict[str, Any] = create_sale(client, operator_a, merchant, amount_cents=PRICE).json()
    attempt = client.post(
        f"/sales/{sale['id']}/attempts",
        json={"method": "qr"},
        headers={**operator_a, IDEMPOTENCY_HEADER: str(uuid.uuid4())},
    ).json()
    event = incident_event(
        codiQrId=attempt["provider_request_id"], metadata={"tappy_attempt_id": attempt["id"]}
    )
    deliver(client, event, Delivery(message_id="msg_short"))
    exception_id = str(scalar(database_url, "SELECT id FROM payment_exceptions"))
    return sale, exception_id

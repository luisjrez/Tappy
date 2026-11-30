import json
import uuid
from pathlib import Path
from typing import Any

import httpx2
from fastapi.testclient import TestClient

from tappy.platform.config import Settings
from tests.payments.webhook_support import settings_for
from tests.sales.support import AMOUNT, IDEMPOTENCY_HEADER, RECEIVER_A

FIXTURES = Path(__file__).parents[1] / "fixtures" / "pey"
FIXTURE: dict[str, Any] = json.loads((FIXTURES / "payment-link.json").read_text())
CREATED: dict[str, Any] = FIXTURE["create"]["responses"]["200"]["default"]
READ_EXAMPLE: dict[str, Any] = FIXTURE["read"]["responses"]["200"]["default"]
LINK_ACCOUNT = str(RECEIVER_A["provider_account_id"])
PUBLIC_BASE_URL = "https://tappy.example"


def link_settings(database_url: str, account: str = LINK_ACCOUNT) -> Settings:
    return settings_for(database_url).model_copy(
        update={"payment_link_account": account, "public_base_url": PUBLIC_BASE_URL}
    )


def link_read(sale: dict[str, Any], **changes: object) -> dict[str, Any]:
    return {
        **READ_EXAMPLE,
        "id": CREATED["id"],
        "clientReferenceId": sale["reference"],
        "amount": AMOUNT / 100,
        "status": "PENDING",
        "hasTip": False,
        "paymentMethods": ["CODI"],
        "remainingAmount": AMOUNT / 100,
        "transactionCount": 0,
        "transactions": [],
        **changes,
    }


def request_link(
    client: TestClient, operator: dict[str, str], sale: dict[str, Any]
) -> httpx2.Response:
    return client.post(
        f"/sales/{sale['id']}/attempts",
        json={"method": "link"},
        headers={**operator, IDEMPOTENCY_HEADER: str(uuid.uuid4())},
    )

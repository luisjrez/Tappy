import json
import re
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

from fastapi.testclient import TestClient

from tappy.identity.models import Role
from tappy.main import create_app
from tests.backoffice.panel_support import csrf, sign_in
from tests.payments.pey_support import FakePey
from tests.payments.webhook_support import Delivery, deliver, settings_for
from tests.sales.support import (
    ADMIN,
    IDEMPOTENCY_HEADER,
    OPERATOR_A,
    PASSWORD,
    RECEIVER_A,
    bearer,
    create_sale,
    ready_merchant,
)
from tests.support import MovableClock, create_identity, scalar

NIGHT = datetime(2026, 11, 30, 5, 30, tzinfo=UTC)
PAID_AT = NIGHT + timedelta(minutes=1)
ISO_TIME = re.compile(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}")
NOTE = "Checked with the merchant"
OPENED_AND_NOTED = 2
CREATED = "2026-11-29 23:30:00 CST (-0600)"
QR_EXPIRES = "2026-11-29 23:36:00 CST (-0600)"
BANK_PAID = "2026-11-29 23:31:00 CST (-0600)"
CREATED_IN_MADRID = "2026-11-30 06:30:00 CET (+0100)"


def panel(database_url: str, timezone: str | None = None) -> TestClient:
    for email, role in ((ADMIN, Role.ADMIN), (OPERATOR_A, Role.OPERATOR)):
        create_identity(database_url, email, PASSWORD, role=role)
    settings = settings_for(database_url)
    if timezone is not None:
        settings = settings.model_copy(update={"timezone": timezone})
    app = create_app(settings, clock=MovableClock(NIGHT), qr_provider=FakePey().provider())
    return TestClient(app, base_url="https://testserver")


def paid_sale(
    client: TestClient, database_url: str, amount: int, paid_amount: int, date_paid: object
) -> dict[str, Any]:
    merchant = ready_merchant(client, database_url, "Tienda Demo A", OPERATOR_A)
    operator_a = bearer(client, OPERATOR_A)
    sale: dict[str, Any] = create_sale(client, operator_a, merchant, amount_cents=amount).json()
    attempt = client.post(
        f"/sales/{sale['id']}/attempts",
        json={"method": "qr"},
        headers={**operator_a, IDEMPOTENCY_HEADER: str(uuid.uuid4())},
    ).json()
    event = {
        "type": "codi.qr.payment_received",
        "amount": paid_amount / 100,
        "bankAccountId": RECEIVER_A["provider_account_id"],
        "codiQrId": attempt["provider_request_id"],
        "transactionId": "TX-LOCAL-0001",
        "metadata": {"tappy_attempt_id": attempt["id"]},
    }
    if date_paid is not None:
        event["datePaid"] = date_paid
    delivery = Delivery(message_id="msg_local", timestamp=int(NIGHT.timestamp()))
    deliver(client, json.dumps(event).encode(), delivery)
    return sale


def test_sales_and_their_detail_show_local_times(migrated_database_url: str) -> None:
    with panel(migrated_database_url) as client:
        sale = paid_sale(client, migrated_database_url, 30000, 30000, int(PAID_AT.timestamp()))
        sign_in(client)
        listing = client.get("/admin/sales").text
        detail = client.get(f"/admin/sales/{sale['id']}").text

    assert CREATED in listing
    for local in (CREATED, QR_EXPIRES, BANK_PAID):
        assert local in detail
    assert ISO_TIME.search(listing) is None
    assert ISO_TIME.search(detail) is None


def test_incidents_and_their_notes_show_local_times(migrated_database_url: str) -> None:
    with panel(migrated_database_url) as client:
        paid_sale(client, migrated_database_url, 30000, 25000, int(PAID_AT.timestamp()))
        exception_id = scalar(migrated_database_url, "SELECT id FROM payment_exceptions")
        sign_in(client)
        client.post(
            f"/admin/exceptions/{exception_id}/notes",
            data={"text": NOTE, "csrftoken": csrf(client, f"/admin/exceptions/{exception_id}")},
        )
        listing = client.get("/admin/exceptions").text
        detail = client.get(f"/admin/exceptions/{exception_id}").text

    assert CREATED in listing
    assert NOTE in detail
    assert detail.count(CREATED) >= OPENED_AND_NOTED
    assert ISO_TIME.search(listing) is None
    assert ISO_TIME.search(detail) is None


def test_the_configured_zone_sets_the_day_and_a_missing_bank_time_keeps_its_notice(
    migrated_database_url: str,
) -> None:
    with panel(migrated_database_url, "Europe/Madrid") as client:
        sale = paid_sale(client, migrated_database_url, 30000, 30000, None)
        sign_in(client)
        detail = client.get(f"/admin/sales/{sale['id']}").text

    assert CREATED_IN_MADRID in detail
    assert "not given (dated by reception)" in detail
    assert "CST" not in detail
    assert ISO_TIME.search(detail) is None

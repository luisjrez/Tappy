import json
from collections.abc import Iterator
from http import HTTPStatus

import pytest
from fastapi.testclient import TestClient

from tests.payments.pey_support import FakePey
from tests.payments.webhook_support import Delivery, deliver, settings_for
from tests.sales.incident_support import PRICE, SHORT, short_payment
from tests.sales.support import ADMIN, OPERATOR_A, RECEIVER_A, bearer, start_client
from tests.support import execute, scalar


@pytest.fixture
def client(migrated_database_url: str) -> Iterator[TestClient]:
    settings = settings_for(migrated_database_url)
    with start_client(settings, migrated_database_url, FakePey().provider()) as started:
        yield started


def orphan_payment(client: TestClient) -> None:
    event = {
        "type": "codi.qr.payment_received",
        "amount": 100.0,
        "bankAccountId": RECEIVER_A["provider_account_id"],
        "codiQrId": "UNKNOWN-QR",
        "datePaid": 1795000000,
        "transactionId": "TX-ORPHAN",
    }
    deliver(client, json.dumps(event).encode(), Delivery(message_id="msg_orphan"))


def resolved_incident(database_url: str) -> None:
    execute(
        database_url,
        "INSERT INTO payment_exceptions (id, reason, provider_transaction_id, created_at, "
        "resolved_at) VALUES (gen_random_uuid(), 'unassociated', 'TX-CLOSED', now(), now())",
    )


def test_an_admin_lists_the_open_incidents_in_opening_order(
    client: TestClient, migrated_database_url: str
) -> None:
    sale, short_id = short_payment(client, migrated_database_url)
    orphan_payment(client)
    resolved_incident(migrated_database_url)
    orphan_id = scalar(
        migrated_database_url,
        "SELECT id FROM payment_exceptions WHERE reason = 'unassociated' AND resolved_at IS NULL",
    )
    event_id = scalar(
        migrated_database_url,
        "SELECT provider_event_id FROM webhook_events WHERE provider_event_id = 'msg_orphan'",
    )

    response = client.get("/exceptions", headers=bearer(client, ADMIN))

    assert response.status_code == HTTPStatus.OK
    items = response.json()["items"]
    assert [item["id"] for item in items] == [short_id, str(orphan_id)]
    assert {key: items[0][key] for key in items[0] if key != "created_at"} == {
        "id": short_id,
        "reason": "amount_mismatch",
        "sale_id": sale["id"],
        "sale_reference": sale["reference"],
        "event_id": "msg_short",
        "expected_amount_cents": PRICE,
        "received_amount_cents": SHORT,
    }
    assert (items[1]["reason"], items[1]["sale_id"], items[1]["event_id"]) == (
        "unassociated",
        None,
        event_id,
    )


def test_the_incident_id_of_a_sale_opens_the_same_incident(
    client: TestClient, migrated_database_url: str
) -> None:
    sale, exception_id = short_payment(client, migrated_database_url)
    admin = bearer(client, ADMIN)

    listed = client.get(f"/sales/{sale['id']}", headers=admin).json()["exceptions"]
    opened = client.get(f"/exceptions/{listed[0]['id']}", headers=admin)
    noted = client.post(
        f"/exceptions/{listed[0]['id']}/notes", json={"text": "Seen from the sale"}, headers=admin
    )
    requested = client.post(f"/exceptions/{listed[0]['id']}/reconciliation", headers=admin)

    assert [item["id"] for item in listed] == [exception_id]
    assert opened.status_code == HTTPStatus.OK
    assert (opened.json()["reason"], opened.json()["sale_id"]) == ("amount_mismatch", sale["id"])
    assert (
        opened.json()["expected_amount_cents"],
        opened.json()["received_amount_cents"],
    ) == (listed[0]["expected_amount_cents"], listed[0]["received_amount_cents"])
    assert (noted.status_code, requested.status_code) == (
        HTTPStatus.CREATED,
        HTTPStatus.ACCEPTED,
    )


def test_operators_and_anonymous_callers_cannot_list_incidents(
    client: TestClient, migrated_database_url: str
) -> None:
    short_payment(client, migrated_database_url)

    by_operator = client.get("/exceptions", headers=bearer(client, OPERATOR_A))
    anonymous = client.get("/exceptions")

    assert (by_operator.status_code, anonymous.status_code) == (
        HTTPStatus.FORBIDDEN,
        HTTPStatus.UNAUTHORIZED,
    )
    assert "items" not in by_operator.json()
    assert "items" not in anonymous.json()

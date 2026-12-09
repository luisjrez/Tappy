import json
import uuid
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from http import HTTPStatus
from typing import Any

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response

from tappy.platform.config import Settings
from tappy.platform.database import Database
from tappy.sales.jobs import JobPolicy, JobRunner
from tests.contract.support import published_contract
from tests.payments.pey_support import API_KEY, CREATED, FakePey
from tests.payments.webhook_support import SECRET, Delivery, deliver, settings_for
from tests.sales.support import (
    ADMIN,
    AMOUNT,
    CLABE_A,
    IDEMPOTENCY_HEADER,
    OPERATOR_A,
    OPERATOR_B,
    PASSWORD,
    RECEIVER_A,
    bearer,
    ready_merchant,
    start_client,
)
from tests.support import MovableClock, build_settings, scalar

START = datetime(2026, 11, 25, 12, 0, tzinfo=UTC)
WINDOW = timedelta(seconds=360)
ATTEMPTS_AFTER_EXPIRY = 2


class SequentialPey(FakePey):
    def __init__(self) -> None:
        super().__init__()
        self.issued = 0

    def handle(self, request: Any) -> Response:
        if request.method == "POST":
            self.issued += 1
            self.body = {**CREATED, "id": f"QR{self.issued:08d}"}
        return super().handle(request)

    def creations(self) -> int:
        return sum(1 for request in self.requests if request.method == "POST")


@pytest.fixture
def clock() -> MovableClock:
    return MovableClock(START)


@pytest.fixture
def fake() -> SequentialPey:
    return SequentialPey()


def journey_settings(database_url: str) -> Settings:
    return Settings.model_validate(
        {
            **settings_for(database_url).model_dump(),
            "qr_expiration_seconds": int(WINDOW.total_seconds()),
        }
    )


@pytest.fixture
def client(
    migrated_database_url: str, fake: SequentialPey, clock: MovableClock
) -> Iterator[TestClient]:
    settings = journey_settings(migrated_database_url)
    with start_client(settings, migrated_database_url, fake.provider(), clock) as started:
        yield started


def post_sale(client: TestClient, operator: dict[str, str], merchant: str, key: str) -> Response:
    return client.post(
        "/sales",
        json={"merchant_id": merchant, "amount_cents": AMOUNT, "concept": "Pedido sintetico"},
        headers={**operator, IDEMPOTENCY_HEADER: key},
    )


def request_qr(client: TestClient, operator: dict[str, str], sale_id: str, key: str) -> Response:
    return client.post(
        f"/sales/{sale_id}/attempts",
        json={"method": "qr"},
        headers={**operator, IDEMPOTENCY_HEADER: key},
    )


def pay(
    client: TestClient, attempt: dict[str, Any], transaction: str, clock: MovableClock, message: str
) -> Response:
    event = {
        "type": "codi.qr.payment_received",
        "amount": AMOUNT / 100,
        "bankAccountId": RECEIVER_A["provider_account_id"],
        "codiQrId": attempt["provider_request_id"],
        "datePaid": int(clock.now().timestamp()),
        "transactionId": transaction,
        "metadata": {"tappy_attempt_id": attempt["id"]},
    }
    body = json.dumps(event, separators=(",", ":")).encode()
    return deliver(
        client, body, Delivery(message_id=message, timestamp=int(clock.now().timestamp()))
    )


def expire(database_url: str, fake: SequentialPey, clock: MovableClock) -> None:
    clock.advance(WINDOW)
    database = Database.from_settings(build_settings(database_url=database_url))
    try:
        fake.pages = [(200, {"items": [], "nextToken": None})]
        policy = JobPolicy.from_settings(journey_settings(database_url))
        JobRunner(database, fake.provider(), "test", policy, clock).run()
    finally:
        database.dispose()


def local_day(clock: MovableClock) -> str:
    return clock.now().astimezone(build_settings().zone).date().isoformat()


def views(
    client: TestClient, operator: dict[str, str], merchant: str, sale_id: str, clock: MovableClock
) -> dict[str, Any]:
    history = client.get("/sales", headers=operator).json()["items"]
    return {
        "detail": client.get(f"/sales/{sale_id}", headers=operator).json(),
        "history": next(item for item in history if item["id"] == sale_id),
        "receipt": client.get(f"/sales/{sale_id}/receipt", headers=operator).json(),
        "summary": client.get(
            f"/merchants/{merchant}/summary/daily",
            headers=operator,
            params={"date": local_day(clock)},
        ).json(),
    }


def test_one_charge_reads_the_same_everywhere_and_each_transfer_counts_once(
    client: TestClient, migrated_database_url: str, fake: SequentialPey, clock: MovableClock
) -> None:
    merchant = ready_merchant(client, migrated_database_url, "Tienda Demo A", OPERATOR_A)
    operator = bearer(client, OPERATOR_A)
    sale = post_sale(client, operator, merchant, str(uuid.uuid4())).json()
    attempt = request_qr(client, operator, sale["id"], str(uuid.uuid4())).json()

    first = pay(client, attempt, "TX-JOURNEY-1", clock, "msg_journey_1")
    paid = views(client, operator, merchant, sale["id"], clock)
    repeated = pay(client, attempt, "TX-JOURNEY-1", clock, "msg_journey_1")
    redelivered = pay(client, attempt, "TX-JOURNEY-1", clock, "msg_journey_1_again")
    once = views(client, operator, merchant, sale["id"], clock)
    second = pay(client, attempt, "TX-JOURNEY-2", clock, "msg_journey_2")
    double = views(client, operator, merchant, sale["id"], clock)

    assert {first.status_code, repeated.status_code, redelivered.status_code} == {
        HTTPStatus.NO_CONTENT
    }
    assert second.status_code == HTTPStatus.NO_CONTENT
    for read in (paid, once, double):
        assert {
            read["detail"]["reference"],
            read["history"]["reference"],
            read["receipt"]["sale_reference"],
        } == {sale["reference"]}
        assert {read[view]["amount_cents"] for view in ("detail", "history", "receipt")} == {AMOUNT}
    assert (paid["receipt"]["under_review"], double["receipt"]["under_review"]) == (False, True)
    assert (paid["detail"]["status"], paid["history"]["status"]) == ("paid", "paid")
    assert once["detail"]["transfers"] == paid["detail"]["transfers"]
    assert (once["summary"]["received_amount_cents"], once["summary"]["transfer_count"]) == (
        AMOUNT,
        1,
    )
    assert (double["detail"]["status"], double["history"]["status"]) == ("review", "review")
    assert sorted(item["provider_transaction_id"] for item in double["detail"]["transfers"]) == [
        "TX-JOURNEY-1",
        "TX-JOURNEY-2",
    ]
    assert [item["reason"] for item in double["detail"]["exceptions"]] == ["double_reception"]
    assert (
        double["summary"]["received_amount_cents"],
        double["summary"]["transfer_count"],
        double["summary"]["review_sale_count"],
        double["summary"]["open_exception_count"],
    ) == (2 * AMOUNT, 2, 1, 1)
    assert fake.creations() == 1


def test_interruptions_expiry_and_late_events_never_duplicate_or_invent_a_payment(
    client: TestClient, migrated_database_url: str, fake: SequentialPey, clock: MovableClock
) -> None:
    merchant = ready_merchant(client, migrated_database_url, "Tienda Demo A", OPERATOR_A)
    operator = bearer(client, OPERATOR_A)
    sale_key, attempt_key = str(uuid.uuid4()), str(uuid.uuid4())

    sale = post_sale(client, operator, merchant, sale_key).json()
    retried_sale = post_sale(client, operator, merchant, sale_key)
    attempt = request_qr(client, operator, sale["id"], attempt_key).json()
    retried_attempt = request_qr(client, operator, sale["id"], attempt_key)
    waiting = client.get(f"/sales/{sale['id']}", headers=operator).json()
    expire(migrated_database_url, fake, clock)
    expired = client.get(f"/sales/{sale['id']}", headers=operator).json()
    retry = request_qr(client, operator, sale["id"], str(uuid.uuid4())).json()
    late = pay(client, attempt, "TX-LATE-1", clock, "msg_late_1")
    late_again = pay(client, attempt, "TX-LATE-1", clock, "msg_late_1_again")
    covered = views(client, operator, merchant, sale["id"], clock)
    paid_on_new_qr = pay(client, retry, "TX-NEW-QR-1", clock, "msg_new_qr_1")
    both = views(client, operator, merchant, sale["id"], clock)

    assert (retried_sale.status_code, retried_sale.json()["id"]) == (HTTPStatus.OK, sale["id"])
    assert (retried_attempt.status_code, retried_attempt.json()["id"]) == (
        HTTPStatus.OK,
        attempt["id"],
    )
    assert (waiting["status"], waiting["confirmed_amount_cents"]) == ("open", 0)
    assert (expired["status"], expired["confirmed_amount_cents"], expired["transfers"]) == (
        "open",
        0,
        [],
    )
    assert expired["attempts"][0]["next_action"] == "new_attempt"
    assert retry["id"] != attempt["id"]
    assert {late.status_code, late_again.status_code} == {HTTPStatus.NO_CONTENT}
    assert covered["detail"]["status"] == "paid"
    assert [item["provider_transaction_id"] for item in covered["detail"]["transfers"]] == [
        "TX-LATE-1"
    ]
    assert covered["summary"]["received_amount_cents"] == AMOUNT
    assert paid_on_new_qr.status_code == HTTPStatus.NO_CONTENT
    assert (both["detail"]["status"], both["history"]["status"]) == ("review", "review")
    assert both["receipt"]["under_review"] is True
    assert [item["reason"] for item in both["detail"]["exceptions"]] == ["double_reception"]
    assert both["summary"]["review_sale_count"] == 1
    assert scalar(migrated_database_url, "SELECT count(*) FROM sales") == 1
    assert (
        scalar(migrated_database_url, "SELECT count(*) FROM payment_attempts")
        == ATTEMPTS_AFTER_EXPIRY
    )
    assert fake.creations() == ATTEMPTS_AFTER_EXPIRY


def test_merchants_stay_isolated_and_operators_have_no_admin_actions_or_secrets(
    client: TestClient, migrated_database_url: str, clock: MovableClock
) -> None:
    merchant_a = ready_merchant(client, migrated_database_url, "Tienda Demo A", OPERATOR_A)
    merchant_b = ready_merchant(client, migrated_database_url, "Tienda Demo B", OPERATOR_B)
    operator_a, operator_b = bearer(client, OPERATOR_A), bearer(client, OPERATOR_B)
    sale = post_sale(client, operator_a, merchant_a, str(uuid.uuid4())).json()
    attempt = request_qr(client, operator_a, sale["id"], str(uuid.uuid4())).json()
    pay(client, attempt, "TX-ISOLATED-1", clock, "msg_isolated_1")
    day = local_day(clock)

    foreign = {
        "detail": client.get(f"/sales/{sale['id']}", headers=operator_b),
        "receipt": client.get(f"/sales/{sale['id']}/receipt", headers=operator_b),
        "attempt": request_qr(client, operator_b, sale["id"], str(uuid.uuid4())),
        "sale": post_sale(client, operator_b, merchant_a, str(uuid.uuid4())),
        "merchant": client.get(f"/merchants/{merchant_a}", headers=operator_b),
        "receiver": client.get(f"/merchants/{merchant_a}/receiver", headers=operator_b),
        "summary": client.get(
            f"/merchants/{merchant_a}/summary/daily", headers=operator_b, params={"date": day}
        ),
    }
    own_history = client.get("/sales", headers=operator_b).json()["items"]
    own_merchants = client.get("/merchants", headers=operator_b).json()
    admin_actions = {
        "create merchant": client.post("/merchants", json={"name": "X"}, headers=operator_a),
        "change receiver": client.put(
            f"/merchants/{merchant_a}/receiver", json=RECEIVER_A, headers=operator_a
        ),
    }
    exposed = " ".join(
        response.text
        for response in (
            client.get(f"/sales/{sale['id']}", headers=operator_a),
            client.get(f"/sales/{sale['id']}/receipt", headers=operator_a),
            client.get("/sales", headers=operator_a),
            client.get(f"/merchants/{merchant_a}/receiver", headers=operator_a),
            client.get("/auth/me", headers=operator_a),
        )
    )
    operations = {
        f"{method.upper()} {path}"
        for path, methods in published_contract()["paths"].items()
        for method in methods
    }

    assert {name: answer.status_code for name, answer in foreign.items()} == dict.fromkeys(
        foreign, HTTPStatus.NOT_FOUND
    )
    assert [item["merchant_id"] for item in own_history] == []
    assert merchant_a not in json.dumps(own_merchants)
    assert merchant_b in json.dumps(own_merchants)
    assert {name: answer.status_code for name, answer in admin_actions.items()} == dict.fromkeys(
        admin_actions, HTTPStatus.FORBIDDEN
    )
    assert [
        operation
        for operation in operations
        if operation.split(" ")[0] in {"PUT", "PATCH", "DELETE"} and "/sales" in operation
    ] == []
    for secret in (CLABE_A, PASSWORD, SECRET, API_KEY, ADMIN):
        assert secret not in exposed

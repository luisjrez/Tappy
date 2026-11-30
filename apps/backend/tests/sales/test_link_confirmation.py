import json
from collections.abc import Iterator
from datetime import UTC, datetime
from http import HTTPStatus
from typing import Any

import httpx2
import pytest
from fastapi.testclient import TestClient

from tappy.payments.events import ReceivedEvent, store_event
from tappy.payments.pey import PeyQrProvider
from tappy.payments.provider import IssuedLink, LinkOrder, ProviderName
from tappy.platform.clock import SystemClock
from tappy.platform.database import Database
from tappy.sales.receptions import process_stored
from tappy.sales.reconciliation import ReconciliationResult
from tests.payments.pey_support import FakePey
from tests.payments.webhook_support import Delivery, deliver
from tests.sales.link_support import (
    CREATED,
    FIXTURE,
    FIXTURES,
    READ_EXAMPLE,
    link_read,
    link_settings,
    request_link,
)
from tests.sales.support import AMOUNT, open_sale, reconcile, start_client
from tests.support import build_settings, scalar

LINK_EVENT: dict[str, Any] = json.loads((FIXTURES / "webhook-payment-link.json").read_text())
LINK_ID = CREATED["id"]
PAYMENT: dict[str, Any] = READ_EXAMPLE["transactions"][0]
TRANSACTION_ID = PAYMENT["transactionId"]
SECOND_TRANSACTION_ID = "01KRFJKXPJ543PN80P9BJQKGFY"


def codi_payment(**changes: object) -> dict[str, Any]:
    return {
        **PAYMENT,
        "paymentMethod": "CODI",
        "amount": AMOUNT / 100,
        "amountBreakdown": {"base": AMOUNT / 100},
        **changes,
    }


def settled(reference: str, status: str, payments: list[dict[str, Any]]) -> dict[str, Any]:
    paid = sum(payment["amount"] or 0 for payment in payments)
    return {
        "clientReferenceId": reference,
        "status": status,
        "remainingAmount": max(AMOUNT / 100 - paid, 0),
        "transactions": payments,
    }


def link_page(sale: dict[str, Any], status: str, *payments: dict[str, Any]) -> tuple[int, object]:
    state = settled(sale["reference"], status, list(payments))
    return 200, link_read(sale, **state, transactionCount=len(payments))


def link_event(reference: str, status: str, *payments: dict[str, Any]) -> bytes:
    event = {
        **LINK_EVENT["example"],
        "paymentLinkId": LINK_ID,
        **settled(reference, status, list(payments)),
    }
    return json.dumps(event, separators=(",", ":")).encode()


@pytest.fixture
def fake() -> FakePey:
    return FakePey(status=200, body=CREATED)


@pytest.fixture
def client(migrated_database_url: str, fake: FakePey) -> Iterator[TestClient]:
    settings = link_settings(migrated_database_url)
    with start_client(settings, migrated_database_url, fake.provider()) as started:
        yield started


def pending_link(
    client: TestClient, database_url: str, fake: FakePey
) -> tuple[dict[str, Any], dict[str, Any], dict[str, str]]:
    sale, operator = open_sale(client, database_url)
    fake.pages = [(200, link_read(sale))]
    attempt: dict[str, Any] = request_link(client, operator, sale).json()
    return sale, attempt, operator


def read(client: TestClient, operator: dict[str, str], sale: dict[str, Any]) -> dict[str, Any]:
    body: dict[str, Any] = client.get(f"/sales/{sale['id']}", headers=operator).json()
    return body


def receive(
    by: str,
    client: TestClient,
    database_url: str,
    fake: FakePey,
    case: tuple[dict[str, Any], dict[str, Any], str],
    *payments: dict[str, Any],
) -> None:
    sale, attempt, status = case
    if by == "webhook":
        deliver(
            client,
            link_event(sale["reference"], status, *payments),
            Delivery(message_id=f"msg_{by}"),
        )
        return
    fake.pages = [link_page(sale, status, *payments)]
    reconcile(database_url, attempt, fake.provider())


def event_statuses(database_url: str) -> object:
    return scalar(
        database_url,
        "SELECT string_agg(status, ',' ORDER BY provider_event_id) FROM webhook_events",
    )


class EarlyLinkPey(PeyQrProvider):
    def __init__(self, fake: FakePey, database_url: str) -> None:
        issuing = fake.provider()
        super().__init__(issuing.settings, issuing.transport)
        self.database_url = database_url

    def create_link(self, order: LinkOrder) -> IssuedLink:
        received = ReceivedEvent(
            provider=ProviderName.PEY,
            environment="test",
            message_id="msg_link_early",
            event_type=LINK_EVENT["event"],
            body=link_event(order.reference, "PAID", codi_payment()),
            signed_at=datetime.now(UTC),
        )
        database = Database.from_settings(build_settings(database_url=self.database_url))
        try:
            with database.transaction() as session:
                store_event(session, received, datetime.now(UTC))
            process_stored(database, received, SystemClock())
        finally:
            database.dispose()
        return super().create_link(order)


def test_an_exact_codi_link_payment_event_confirms_the_sale_once(
    client: TestClient, migrated_database_url: str, fake: FakePey
) -> None:
    sale, _attempt, operator = pending_link(client, migrated_database_url, fake)
    body = link_event(sale["reference"], "PAID", codi_payment())
    day = datetime.fromtimestamp(PAYMENT["datePaid"], link_settings(migrated_database_url).zone)

    statuses = [
        deliver(client, body, Delivery(message_id=message)).status_code
        for message in ("msg_link_1", "msg_link_1", "msg_link_2")
    ]
    detail = read(client, operator, sale)
    summary = client.get(
        f"/merchants/{sale['merchant_id']}/summary/daily",
        headers=operator,
        params={"date": day.date().isoformat()},
    ).json()

    assert statuses == [HTTPStatus.NO_CONTENT] * 3
    assert detail["status"] == "paid"
    assert detail["confirmed_amount_cents"] == AMOUNT
    assert [transfer["provider_transaction_id"] for transfer in detail["transfers"]] == [
        TRANSACTION_ID
    ]
    assert detail["attempts"][0]["status"] == "paid"
    assert detail["exceptions"] == []
    assert (
        summary["received_amount_cents"],
        summary["transfer_count"],
        summary["covered_sale_count"],
    ) == (AMOUNT, 1, 1)
    assert scalar(migrated_database_url, "SELECT count(*) FROM transactions") == 1
    assert event_statuses(migrated_database_url) == "applied,duplicate"


def test_a_query_finds_the_paid_link_through_its_transactions(
    client: TestClient, migrated_database_url: str, fake: FakePey
) -> None:
    sale, attempt, operator = pending_link(client, migrated_database_url, fake)
    fake.pages = [link_page(sale, "PAID", codi_payment())]

    report = reconcile(migrated_database_url, attempt, fake.provider())
    detail = read(client, operator, sale)

    assert [request.url.path for request in fake.queries()] == [f"/payment-link/{LINK_ID}"] * 2
    assert report.result is ReconciliationResult.CONFIRMED
    assert (report.found, report.applied) == (1, 1)
    assert detail["status"] == "paid"
    assert detail["confirmed_amount_cents"] == AMOUNT


def test_a_link_kept_only_by_its_id_is_confirmed_by_querying_that_id(
    client: TestClient, migrated_database_url: str, fake: FakePey
) -> None:
    sale, operator = open_sale(client, migrated_database_url)
    fake.pages = [(500, FIXTURE["read"]["responses"]["500"]["retrieveError"])]
    attempt = request_link(client, operator, sale).json()
    fake.pages = [link_page(sale, "PAID", codi_payment())]

    report = reconcile(migrated_database_url, attempt, fake.provider())
    detail = read(client, operator, sale)

    assert (attempt["status"], attempt["provider_request_id"], attempt["payment_url"]) == (
        "reconciling",
        LINK_ID,
        None,
    )
    assert report.result is ReconciliationResult.CONFIRMED
    assert detail["status"] == "paid"
    assert detail["attempts"][0]["status"] == "paid"


@pytest.mark.parametrize("by", ["webhook", "query"])
def test_a_paid_label_without_transactions_never_covers_the_sale(
    client: TestClient, migrated_database_url: str, fake: FakePey, by: str
) -> None:
    sale, attempt, operator = pending_link(client, migrated_database_url, fake)

    receive(by, client, migrated_database_url, fake, (sale, attempt, "PAID"))
    detail = read(client, operator, sale)

    assert detail["status"] == "open"
    assert detail["confirmed_amount_cents"] == 0
    assert detail["transfers"] == []
    assert detail["exceptions"] == []
    assert [(item["status"], item["failure_code"]) for item in detail["attempts"]] == [
        ("pending", None)
    ]


@pytest.mark.parametrize("by", ["webhook", "query"])
def test_a_partial_link_payment_goes_to_review(
    client: TestClient, migrated_database_url: str, fake: FakePey, by: str
) -> None:
    sale, attempt, operator = pending_link(client, migrated_database_url, fake)
    half = codi_payment(amount=AMOUNT / 200, amountBreakdown={"base": AMOUNT / 200})

    receive(by, client, migrated_database_url, fake, (sale, attempt, "PARTIAL"), half)
    detail = read(client, operator, sale)

    assert detail["status"] == "review"
    assert detail["covered"] is False
    assert detail["confirmed_amount_cents"] == AMOUNT // 2
    assert [item["reason"] for item in detail["exceptions"]] == ["amount_mismatch"]
    assert detail["attempts"][0]["status"] == "pending"


@pytest.mark.parametrize("by", ["webhook", "query"])
@pytest.mark.parametrize(
    "case",
    [
        ({"paymentMethod": "CARD"}, "unverified_method"),
        ({"paymentMethod": "CARD", "amountBreakdown": {"base": AMOUNT / 100}}, "unverified_method"),
        ({"paymentMethod": None}, "unverified_method"),
        ({"amount": None}, "incomplete_evidence"),
    ],
)
def test_a_payment_without_verified_method_or_amount_goes_to_review_uncovered(
    client: TestClient,
    migrated_database_url: str,
    fake: FakePey,
    by: str,
    case: tuple[dict[str, object], str],
) -> None:
    changes, reason = case
    sale, attempt, operator = pending_link(client, migrated_database_url, fake)
    payment = codi_payment(**changes)

    receive(by, client, migrated_database_url, fake, (sale, attempt, "PAID"), payment)
    detail = read(client, operator, sale)

    assert detail["status"] == "open"
    assert detail["confirmed_amount_cents"] == 0
    assert detail["transfers"] == []
    assert [item["reason"] for item in detail["exceptions"]] == [reason]
    assert detail["attempts"][0]["status"] == "pending"


def test_two_full_payments_on_one_link_are_both_kept_and_sent_to_review(
    client: TestClient, migrated_database_url: str, fake: FakePey
) -> None:
    sale, _attempt, operator = pending_link(client, migrated_database_url, fake)
    second = codi_payment(transactionId=SECOND_TRANSACTION_ID)

    deliver(
        client,
        link_event(sale["reference"], "PAID", codi_payment(), second),
        Delivery("msg_link_two"),
    )
    detail = read(client, operator, sale)

    assert detail["status"] == "review"
    assert {transfer["provider_transaction_id"] for transfer in detail["transfers"]} == {
        TRANSACTION_ID,
        SECOND_TRANSACTION_ID,
    }
    assert [item["reason"] for item in detail["exceptions"]] == ["double_reception"]
    assert event_statuses(migrated_database_url) == "review"


@pytest.mark.parametrize(
    "page",
    [
        (404, FIXTURE["read"]["responses"]["404"]["default"]),
        (429, FIXTURE["read"]["responses"]["429"]["default"]),
        (500, FIXTURE["read"]["responses"]["500"]["retrieveError"]),
        (200, "not json"),
        (200, {**READ_EXAMPLE, "id": "01KRFJJYPMP24MF3EFX1043RND"}),
        httpx2.ReadTimeout("query lost"),
    ],
)
def test_an_unanswered_link_query_keeps_the_doubt_without_failing_the_link(
    client: TestClient,
    migrated_database_url: str,
    fake: FakePey,
    page: tuple[int, object] | Exception,
) -> None:
    sale, attempt, operator = pending_link(client, migrated_database_url, fake)
    fake.pages = [page]

    report = reconcile(migrated_database_url, attempt, fake.provider())
    detail = read(client, operator, sale)

    assert report.result is ReconciliationResult.UNCERTAIN
    assert detail["status"] == "open"
    assert [(item["status"], item["failure_code"]) for item in detail["attempts"]] == [
        ("pending", None)
    ]
    assert [request.method for request in fake.requests] == ["POST", "GET", "GET"]


def test_a_webhook_and_a_query_for_the_same_link_payment_count_once(
    client: TestClient, migrated_database_url: str, fake: FakePey
) -> None:
    sale, attempt, operator = pending_link(client, migrated_database_url, fake)
    fake.pages = [link_page(sale, "PAID", codi_payment())]

    deliver(
        client, link_event(sale["reference"], "PAID", codi_payment()), Delivery("msg_link_query")
    )
    report = reconcile(migrated_database_url, attempt, fake.provider())
    detail = read(client, operator, sale)

    assert (report.result, report.found, report.duplicates) == (
        ReconciliationResult.CONFIRMED,
        1,
        1,
    )
    assert detail["status"] == "paid"
    assert scalar(migrated_database_url, "SELECT count(*) FROM transactions") == 1


def test_a_link_payment_event_before_the_creation_answer_ends_confirmed(
    migrated_database_url: str, fake: FakePey
) -> None:
    provider = EarlyLinkPey(fake, migrated_database_url)
    settings = link_settings(migrated_database_url)
    with start_client(settings, migrated_database_url, provider) as client:
        sale, attempt, operator = pending_link(client, migrated_database_url, fake)
        detail = read(client, operator, sale)

    assert attempt["provider_request_id"] == LINK_ID
    assert detail["status"] == "paid"
    assert detail["attempts"][0]["status"] == "paid"
    assert [(item["reason"], item["resolved_at"] is not None) for item in detail["exceptions"]] == [
        ("unassociated", True)
    ]
    assert event_statuses(migrated_database_url) == "applied"

import json
import uuid
from collections.abc import Iterator
from http import HTTPStatus
from pathlib import Path
from typing import Any

import httpx2
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from tappy.platform.config import Settings
from tests.payments.pey_support import FakePey
from tests.sales.support import (
    AMOUNT,
    IDEMPOTENCY_HEADER,
    RECEIVER_A,
    open_sale,
    start_client,
)
from tests.support import build_settings, execute, run_sales, scalar, standalone_settings

FIXTURE: dict[str, Any] = json.loads(
    (Path(__file__).parents[1] / "fixtures" / "pey" / "payment-link.json").read_text()
)
CREATED: dict[str, Any] = FIXTURE["create"]["responses"]["200"]["default"]
READ_EXAMPLE: dict[str, Any] = FIXTURE["read"]["responses"]["200"]["default"]
LINK_ACCOUNT = str(RECEIVER_A["provider_account_id"])
PUBLIC_BASE_URL = "https://tappy.example"


def link_settings(database_url: str, account: str = LINK_ACCOUNT) -> Settings:
    return build_settings(database_url=database_url).model_copy(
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


@pytest.fixture
def fake() -> FakePey:
    return FakePey(status=200, body=CREATED)


@pytest.fixture
def client(migrated_database_url: str, fake: FakePey) -> Iterator[TestClient]:
    settings = link_settings(migrated_database_url)
    with start_client(settings, migrated_database_url, fake.provider()) as started:
        yield started


def request_link(
    client: TestClient, operator: dict[str, str], sale: dict[str, Any]
) -> httpx2.Response:
    return client.post(
        f"/sales/{sale['id']}/attempts",
        json={"method": "link"},
        headers={**operator, IDEMPOTENCY_HEADER: str(uuid.uuid4())},
    )


def attempt_count(database_url: str) -> object:
    return scalar(database_url, "SELECT count(*) FROM payment_attempts")


def test_a_validated_receiver_gets_the_official_link_with_amount_and_reference_still_pending(
    client: TestClient, migrated_database_url: str, fake: FakePey
) -> None:
    sale, operator = open_sale(client, migrated_database_url)

    fake.pages = [(200, link_read(sale))]
    created = request_link(client, operator, sale)
    detail = client.get(f"/sales/{sale['id']}", headers=operator).json()

    attempt = created.json()
    sent = json.loads(fake.requests[0].content)
    assert created.status_code == HTTPStatus.CREATED
    assert attempt["method"] == "link"
    assert attempt["status"] == "pending"
    assert attempt["next_action"] == "share_link"
    assert attempt["payment_url"] == CREATED["url"]
    assert attempt["provider_request_id"] == CREATED["id"]
    assert attempt["sale_reference"] == sale["reference"]
    assert attempt["expires_at"] is None
    assert attempt["qr_payload"] is None
    assert detail["status"] == "open"
    assert detail["amount_cents"] == AMOUNT
    assert detail["attempts"] == [attempt]
    assert [(request.method, request.url.path) for request in fake.requests] == [
        ("POST", "/payment-link/create"),
        ("GET", f"/payment-link/{CREATED['id']}"),
    ]
    assert sent == {
        "amount": AMOUNT / 100,
        "successUrl": f"{PUBLIC_BASE_URL}/payment-links/success",
        "backUrl": f"{PUBLIC_BASE_URL}/payment-links/back",
        "hasTip": False,
        "isMultiplePayments": False,
        "clientReferenceId": sale["reference"],
        "metadata": {"tappy_attempt_id": attempt["id"], "tappy_reference": sale["reference"]},
    }
    assert set(sent) <= set(FIXTURE["create"]["request_schema"]["properties"])


def test_the_simulated_provider_creates_a_marked_link_that_cannot_be_paid(
    migrated_database_url: str,
) -> None:
    settings = link_settings(migrated_database_url)
    with start_client(settings, migrated_database_url) as client:
        sale, operator = open_sale(client, migrated_database_url)
        created = request_link(client, operator, sale).json()

    assert created["simulated"] is True
    assert created["status"] == "pending"
    assert created["payment_url"].startswith("https://payment-link.simulated.invalid/SIM-")


def test_links_stay_disabled_until_a_validated_receiver_is_configured(
    migrated_database_url: str, fake: FakePey
) -> None:
    settings = link_settings(migrated_database_url, account="")
    with start_client(settings, migrated_database_url, fake.provider()) as client:
        sale, operator = open_sale(client, migrated_database_url)
        refused = request_link(client, operator, sale)

    assert refused.status_code == HTTPStatus.CONFLICT
    assert refused.json() == {"detail": "Payment links are not enabled"}
    assert attempt_count(migrated_database_url) == 0
    assert fake.requests == []


def test_a_receiver_other_than_the_validated_one_never_gets_a_link(
    migrated_database_url: str, fake: FakePey
) -> None:
    settings = link_settings(migrated_database_url, account="bank-account-not-validated")
    with start_client(settings, migrated_database_url, fake.provider()) as client:
        sale, operator = open_sale(client, migrated_database_url)
        refused = request_link(client, operator, sale)

    assert refused.status_code == HTTPStatus.CONFLICT
    assert refused.json() == {"detail": "Payment links are not enabled for this receiver"}
    assert attempt_count(migrated_database_url) == 0
    assert fake.requests == []


@pytest.mark.parametrize(
    "url",
    [
        "http://app.pey.mx/payment-link/01HXYZ1234567890ABCDEFGH",
        "https://app.pey.mx.evil.example/payment-link/01HXYZ1234567890ABCDEFGH",
        "https://evil.example/payment-link/01HXYZ1234567890ABCDEFGH",
        "not a url",
    ],
)
def test_an_unofficial_url_is_never_exposed(migrated_database_url: str, url: str) -> None:
    fake = FakePey(status=200, body={**CREATED, "url": url})
    settings = link_settings(migrated_database_url)
    with start_client(settings, migrated_database_url, fake.provider()) as client:
        sale, operator = open_sale(client, migrated_database_url)
        created = request_link(client, operator, sale)

    assert created.status_code == HTTPStatus.ACCEPTED
    assert created.json()["status"] == "reconciling"
    assert created.json()["payment_url"] is None
    assert created.json()["provider_request_id"] == CREATED["id"]
    assert url not in created.text
    assert [request.method for request in fake.requests] == ["POST"]


@pytest.mark.parametrize("methods", [["CODI", "CARD"], ["CARD"], []])
def test_a_link_whose_methods_are_not_only_codi_fails_without_exposing_its_url(
    migrated_database_url: str, methods: list[str]
) -> None:
    fake = FakePey(status=200, body=CREATED)
    settings = link_settings(migrated_database_url)
    with start_client(settings, migrated_database_url, fake.provider()) as client:
        sale, operator = open_sale(client, migrated_database_url)
        fake.pages = [(200, link_read(sale, paymentMethods=methods))]
        refused = request_link(client, operator, sale)
        detail = client.get(f"/sales/{sale['id']}", headers=operator).json()

    assert refused.status_code == HTTPStatus.BAD_GATEWAY
    assert refused.json() == {
        "detail": "The payment link provider rejected the request (UNVERIFIED_PAYMENT_METHODS)"
    }
    assert [
        (item["status"], item["failure_code"], item["payment_url"]) for item in detail["attempts"]
    ] == [("failed", "UNVERIFIED_PAYMENT_METHODS", None)]
    assert detail["attempts"][0]["provider_request_id"] == CREATED["id"]
    assert CREATED["url"] not in json.dumps(detail)


@pytest.mark.parametrize(
    "changes",
    [
        {"amount": AMOUNT / 100 + 1},
        {"id": "01HXYZ1234567890OTHERLINK"},
        {"hasTip": True},
        {"clientReferenceId": "other-reference"},
        {"isMultiplePayments": True},
    ],
)
def test_a_link_that_does_not_match_the_sale_is_never_exposed(
    migrated_database_url: str, changes: dict[str, object]
) -> None:
    fake = FakePey(status=200, body=CREATED)
    settings = link_settings(migrated_database_url)
    with start_client(settings, migrated_database_url, fake.provider()) as client:
        sale, operator = open_sale(client, migrated_database_url)
        fake.pages = [(200, link_read(sale, **changes))]
        created = request_link(client, operator, sale)

    assert created.status_code == HTTPStatus.ACCEPTED
    assert created.json()["payment_url"] is None
    assert created.json()["provider_request_id"] == CREATED["id"]


@pytest.mark.parametrize(
    "answer",
    [
        (500, FIXTURE["read"]["responses"]["500"]["retrieveError"]),
        (404, FIXTURE["read"]["responses"]["404"]["default"]),
        (200, "not json"),
        httpx2.ReadTimeout("read-back lost"),
    ],
)
def test_a_link_that_cannot_be_read_back_is_kept_by_its_id_without_a_url(
    migrated_database_url: str, answer: tuple[int, object] | Exception
) -> None:
    fake = FakePey(status=200, body=CREATED, pages=[answer])
    settings = link_settings(migrated_database_url)
    with start_client(settings, migrated_database_url, fake.provider()) as client:
        sale, operator = open_sale(client, migrated_database_url)
        created = request_link(client, operator, sale)

    assert created.status_code == HTTPStatus.ACCEPTED
    assert created.json()["status"] == "reconciling"
    assert created.json()["payment_url"] is None
    assert created.json()["provider_request_id"] == CREATED["id"]
    assert [request.method for request in fake.requests] == ["POST", "GET"]


def test_a_read_back_without_the_single_payment_flag_is_not_trusted(
    migrated_database_url: str,
) -> None:
    fake = FakePey(status=200, body=CREATED)
    settings = link_settings(migrated_database_url)
    with start_client(settings, migrated_database_url, fake.provider()) as client:
        sale, operator = open_sale(client, migrated_database_url)
        read_back = link_read(sale)
        del read_back["isMultiplePayments"]
        fake.pages = [(200, read_back)]
        created = request_link(client, operator, sale)

    assert created.status_code == HTTPStatus.ACCEPTED
    assert created.json()["payment_url"] is None
    assert created.json()["provider_request_id"] == CREATED["id"]


def test_a_rejected_link_fails_with_pey_error_type(migrated_database_url: str) -> None:
    rejection = FIXTURE["create"]["responses"]["400"]["invalidUrl"]
    fake = FakePey(status=400, body=rejection)
    settings = link_settings(migrated_database_url)
    with start_client(settings, migrated_database_url, fake.provider()) as client:
        sale, operator = open_sale(client, migrated_database_url)
        refused = request_link(client, operator, sale)

    assert refused.status_code == HTTPStatus.BAD_GATEWAY
    assert refused.json() == {
        "detail": "The payment link provider rejected the request (INVALID_URL)"
    }
    assert (
        scalar(migrated_database_url, "SELECT failure_code FROM payment_attempts") == "INVALID_URL"
    )


@pytest.mark.parametrize(
    ("environment", "provider"), [("local", "simulated"), ("production", "pey"), ("test", "pey")]
)
def test_links_cannot_be_enabled_until_their_payments_can_be_verified(
    environment: str, provider: str
) -> None:
    with pytest.raises(ValidationError, match="until link payments can be verified"):
        standalone_settings(environment, provider, payment_link_account=LINK_ACCOUNT)


@pytest.mark.parametrize(
    ("path", "params"),
    [
        ("/payment-links/success", {}),
        (
            "/payment-links/success",
            {"status": "PAID", "transactionId": "01KRFJKXPJ543PN80P9BJQKGFX"},
        ),
        ("/payment-links/back", {}),
    ],
)
def test_opening_a_return_page_without_paying_never_marks_the_sale_received(
    client: TestClient,
    migrated_database_url: str,
    fake: FakePey,
    path: str,
    params: dict[str, str],
) -> None:
    sale, operator = open_sale(client, migrated_database_url)
    fake.pages = [(200, link_read(sale))]
    request_link(client, operator, sale)

    page = client.get(path, params=params)
    detail = client.get(f"/sales/{sale['id']}", headers=operator).json()

    assert page.status_code == HTTPStatus.OK
    assert page.headers["content-type"].startswith("text/html")
    assert "has not been confirmed" in page.text
    assert "PAID" not in page.text
    assert detail["status"] == "open"
    assert detail["covered"] is False
    assert detail["transfers"] == []
    assert [(item["status"], item["next_action"]) for item in detail["attempts"]] == [
        ("pending", "share_link")
    ]


def test_a_link_never_expires_on_a_window_tappy_made_up(
    client: TestClient, migrated_database_url: str, fake: FakePey
) -> None:
    sale, operator = open_sale(client, migrated_database_url)
    fake.pages = [(200, link_read(sale))]
    request_link(client, operator, sale)
    execute(
        migrated_database_url,
        "UPDATE payment_attempts SET created_at = now() - interval '30 days', "
        "updated_at = now() - interval '30 days'",
    )

    batch = run_sales(migrated_database_url, "run-jobs")
    detail = client.get(f"/sales/{sale['id']}", headers=operator).json()

    assert batch.returncode == 0
    assert [(item["status"], item["expires_at"]) for item in detail["attempts"]] == [
        ("pending", None)
    ]

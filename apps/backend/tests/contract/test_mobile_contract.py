import json
import re
import uuid
from datetime import UTC, datetime
from http import HTTPStatus
from typing import Any

import httpx2
import pytest
from fastapi.testclient import TestClient
from httpx2 import Response

from quality.openapi import application_openapi
from tappy.main import create_app
from tappy.payments.provider import IssuedQr, QrOrder
from tappy.payments.simulator import SimulatedQrProvider
from tappy.platform.config import PROVIDER_MAX_AMOUNT_CENTS
from tappy.platform.diagnostics import HEADER as REQUEST_ID
from tests.contract.support import (
    JSON,
    OPENAPI_PATH,
    canonical_examples,
    operations,
    published_contract,
    shape,
    violations,
)
from tests.payments.pey_support import FakePey
from tests.payments.webhook_support import Delivery, deliver, settings_for
from tests.sales.support import (
    AMOUNT,
    IDEMPOTENCY_HEADER,
    OPERATOR_A,
    PASSWORD,
    RECEIVER_A,
    app_client,
    bearer,
    ready_merchant,
    reconcile,
    start_client,
)
from tests.support import build_settings, scalar

PAID_AT = 1795000000
TRANSACTION = "01M3QR8H0RH0XBCKYYD242YXNV"
UTC_TIMESTAMP = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$")
REQUIRED_EXAMPLES = {
    "sale-created": ("POST /sales", HTTPStatus.CREATED),
    "sale-repeated": ("POST /sales", HTTPStatus.OK),
    "attempt-qr-pending": ("POST /sales/{sale_id}/attempts", HTTPStatus.CREATED),
    "attempt-reconciling": ("POST /sales/{sale_id}/attempts", HTTPStatus.ACCEPTED),
    "sale-paid": ("GET /sales/{sale_id}", HTTPStatus.OK),
    "sale-history": ("GET /sales", HTTPStatus.OK),
    "summary-daily": ("GET /merchants/{merchant_id}/summary/daily", HTTPStatus.OK),
    "receipt": ("GET /sales/{sale_id}/receipt", HTTPStatus.OK),
    "error-unauthenticated": ("GET /sales/{sale_id}", HTTPStatus.UNAUTHORIZED),
    "error-not-found": ("GET /sales/{sale_id}", HTTPStatus.NOT_FOUND),
    "error-idempotency-conflict": ("POST /sales", HTTPStatus.CONFLICT),
    "error-invalid-money": ("POST /sales", HTTPStatus.UNPROCESSABLE_CONTENT),
    "error-amount-out-of-range": ("POST /sales", HTTPStatus.UNPROCESSABLE_CONTENT),
    "error-quota": ("POST /sales", HTTPStatus.TOO_MANY_REQUESTS),
    "error-internal": ("POST /sales/{sale_id}/attempts", HTTPStatus.INTERNAL_SERVER_ERROR),
    "session-login": ("POST /auth/login", HTTPStatus.OK),
    "session-refreshed": ("POST /auth/refresh", HTTPStatus.OK),
    "identity-me": ("GET /auth/me", HTTPStatus.OK),
}


class FailingProvider(SimulatedQrProvider):
    def create_qr(self, order: QrOrder) -> IssuedQr:
        raise RuntimeError("synthetic unexpected failure")


def payment_event(sale: dict[str, Any], **changes: object) -> bytes:
    attempt = sale["attempts"][0]
    event = {
        "type": "codi.qr.payment_received",
        "amount": AMOUNT / 100,
        "apiKeyId": "01HZZSYNTHETICAPIKEY0000",
        "bankAccountId": RECEIVER_A["provider_account_id"],
        "codiQrId": attempt["provider_request_id"],
        "concept": "",
        "datePaid": PAID_AT,
        "numRef": "0",
        "transactionId": TRANSACTION,
        "metadata": {"tappy_attempt_id": attempt["id"], "tappy_reference": sale["reference"]},
        **changes,
    }
    return json.dumps(event, separators=(",", ":")).encode()


def conforms(operation: str, response: Response) -> object:
    body: object = response.json()
    assert violations(published_contract(), operation, response.status_code, body) == []
    return body


def same_shape_as_example(name: str, body: object) -> None:
    assert shape(body) == shape(canonical_examples()[name]["body"])


def timestamps(value: object) -> list[str]:
    if isinstance(value, dict):
        return [stamp for item in value.values() for stamp in timestamps(item)]
    if isinstance(value, list):
        return [stamp for item in value for stamp in timestamps(item)]
    if isinstance(value, str) and re.match(r"^\d{4}-\d{2}-\d{2}T", value):
        return [value]
    return []


def post_sale(client: TestClient, headers: dict[str, str], key: str, **fields: object) -> Response:
    return client.post("/sales", json=fields, headers={**headers, IDEMPOTENCY_HEADER: key})


def request_qr(client: TestClient, headers: dict[str, str], sale_id: str, key: str) -> Response:
    return client.post(
        f"/sales/{sale_id}/attempts",
        json={"method": "qr"},
        headers={**headers, IDEMPOTENCY_HEADER: key},
    )


def test_the_published_openapi_matches_the_application() -> None:
    assert OPENAPI_PATH.read_text() == application_openapi()


def test_every_error_answer_documents_its_json_body() -> None:
    undocumented = [
        f"{operation} {status}"
        for operation, details in operations(published_contract())
        for status, answer in details["responses"].items()
        if int(status) >= HTTPStatus.BAD_REQUEST and JSON not in answer.get("content", {})
    ]

    assert undocumented == []


def test_every_authenticated_operation_documents_401() -> None:
    missing = [
        operation
        for operation, details in operations(published_contract())
        if details.get("security")
        and str(HTTPStatus.UNAUTHORIZED.value) not in details["responses"]
    ]

    assert missing == []


def test_every_operation_documents_the_unexpected_error_and_its_reference() -> None:
    internal = str(HTTPStatus.INTERNAL_SERVER_ERROR.value)
    undocumented = [
        operation
        for operation, details in operations(published_contract())
        if REQUEST_ID not in details["responses"].get(internal, {}).get("headers", {})
    ]

    assert undocumented == []


def test_a_contract_that_fails_to_be_documented_is_not_served_undocumented(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    app = create_app(build_settings())

    def renamed_schema(contract: dict[str, Any]) -> dict[str, Any]:
        raise KeyError("HTTPValidationError")

    monkeypatch.setattr("tappy.platform.contract.documented", renamed_schema)
    with pytest.raises(KeyError):
        app.openapi()
    monkeypatch.undo()

    assert published_contract() == app.openapi()


def test_the_canonical_examples_cover_money_dates_states_and_errors() -> None:
    examples = canonical_examples()

    assert {
        name: (example["operation"], example["status"]) for name, example in examples.items()
    } == {name: (operation, int(status)) for name, (operation, status) in REQUIRED_EXAMPLES.items()}


@pytest.mark.parametrize("name", sorted(REQUIRED_EXAMPLES))
def test_each_canonical_example_conforms_to_the_published_contract(name: str) -> None:
    example = canonical_examples()[name]

    assert (
        violations(published_contract(), example["operation"], example["status"], example["body"])
        == []
    )
    assert all(UTC_TIMESTAMP.match(stamp) for stamp in timestamps(example["body"]))


@pytest.mark.parametrize(
    ("amount", "example"),
    [
        (10.5, "error-invalid-money"),
        ("30000", "error-invalid-money"),
        (True, "error-invalid-money"),
        (None, "error-invalid-money"),
        (0, "error-amount-out-of-range"),
        (-100, "error-amount-out-of-range"),
        (PROVIDER_MAX_AMOUNT_CENTS + 1, "error-amount-out-of-range"),
    ],
)
def test_invalid_money_is_rejected_explicitly_without_creating_a_sale(
    migrated_database_url: str, amount: object, example: str
) -> None:
    with start_client(settings_for(migrated_database_url), migrated_database_url) as client:
        merchant = ready_merchant(client, migrated_database_url, "Tienda Demo A", OPERATOR_A)
        operator = bearer(client, OPERATOR_A)
        response = post_sale(
            client, operator, str(uuid.uuid4()), merchant_id=merchant, amount_cents=amount
        )

    assert response.status_code == HTTPStatus.UNPROCESSABLE_CONTENT
    same_shape_as_example(example, conforms("POST /sales", response))
    assert scalar(migrated_database_url, "SELECT count(*) FROM sales") == 0


@pytest.mark.parametrize("status", ["REFUNDED", "paid", "SETTLED", None])
def test_an_unknown_payment_status_from_the_provider_never_marks_a_sale_paid(
    migrated_database_url: str, status: str | None
) -> None:
    fake = FakePey()
    with start_client(
        settings_for(migrated_database_url), migrated_database_url, fake.provider()
    ) as client:
        merchant = ready_merchant(client, migrated_database_url, "Tienda Demo A", OPERATOR_A)
        operator = bearer(client, OPERATOR_A)
        sale = post_sale(
            client, operator, str(uuid.uuid4()), merchant_id=merchant, amount_cents=AMOUNT
        ).json()
        attempt = request_qr(client, operator, sale["id"], str(uuid.uuid4())).json()
        item = {"id": TRANSACTION, "status": status, "amount": AMOUNT / 100, "datePaid": PAID_AT}
        fake.pages = [(200, {"items": [item], "nextToken": None})]
        report = reconcile(migrated_database_url, attempt, fake.provider())
        detail = conforms(
            "GET /sales/{sale_id}", client.get(f"/sales/{sale['id']}", headers=operator)
        )

    assert report.found == 0
    assert isinstance(detail, dict)
    assert (detail["status"], detail["covered"], detail["transfers"]) == ("open", False, [])


def test_an_unknown_provider_event_never_marks_a_sale_paid(migrated_database_url: str) -> None:
    fake = FakePey()
    with start_client(
        settings_for(migrated_database_url), migrated_database_url, fake.provider()
    ) as client:
        merchant = ready_merchant(client, migrated_database_url, "Tienda Demo A", OPERATOR_A)
        operator = bearer(client, OPERATOR_A)
        sale = post_sale(
            client, operator, str(uuid.uuid4()), merchant_id=merchant, amount_cents=AMOUNT
        ).json()
        request_qr(client, operator, sale["id"], str(uuid.uuid4()))
        pending = client.get(f"/sales/{sale['id']}", headers=operator).json()
        reversed_event = payment_event(pending, type="codi.qr.payment_reversed")
        delivered = deliver(client, reversed_event, Delivery(message_id="msg_unknown_type"))
        detail = conforms(
            "GET /sales/{sale_id}", client.get(f"/sales/{sale['id']}", headers=operator)
        )

    assert delivered.status_code == HTTPStatus.NO_CONTENT
    assert isinstance(detail, dict)
    assert (detail["status"], detail["covered"], detail["transfers"]) == ("open", False, [])
    assert scalar(migrated_database_url, "SELECT status FROM webhook_events") == "unmatched"


def test_a_client_recovers_its_sale_and_attempt_after_a_restart_with_the_same_keys(
    migrated_database_url: str,
) -> None:
    settings = settings_for(migrated_database_url)
    sale_key, attempt_key = str(uuid.uuid4()), str(uuid.uuid4())
    fake = FakePey()
    with start_client(settings, migrated_database_url, fake.provider()) as before:
        merchant = ready_merchant(before, migrated_database_url, "Tienda Demo A", OPERATOR_A)
        operator = bearer(before, OPERATOR_A)
        created = post_sale(before, operator, sale_key, merchant_id=merchant, amount_cents=AMOUNT)
        sale = conforms("POST /sales", created)
        assert isinstance(sale, dict)
        issued = request_qr(before, operator, sale["id"], attempt_key)
        conflict = post_sale(
            before, operator, sale_key, merchant_id=merchant, amount_cents=AMOUNT + 1
        )
    with app_client(settings, fake.provider()) as after:
        repeated = post_sale(after, operator, sale_key, merchant_id=merchant, amount_cents=AMOUNT)
        reissued = request_qr(after, operator, sale["id"], attempt_key)
        pending = after.get(f"/sales/{sale['id']}", headers=operator).json()
        delivered = deliver(after, payment_event(pending), Delivery(message_id="msg_contract"))
        detail = after.get(f"/sales/{sale['id']}", headers=operator)
        history = after.get("/sales", headers=operator)
        day = datetime.fromtimestamp(PAID_AT, settings.zone).date().isoformat()
        summary = after.get(
            f"/merchants/{merchant}/summary/daily", headers=operator, params={"date": day}
        )
        receipt = after.get(f"/sales/{sale['id']}/receipt", headers=operator)
        unauthenticated = after.get(f"/sales/{sale['id']}")
        missing = after.get(f"/sales/{uuid.uuid4()}", headers=operator)

    answers = {
        "sale-created": ("POST /sales", created),
        "sale-repeated": ("POST /sales", repeated),
        "attempt-qr-pending": ("POST /sales/{sale_id}/attempts", issued),
        "sale-paid": ("GET /sales/{sale_id}", detail),
        "sale-history": ("GET /sales", history),
        "summary-daily": ("GET /merchants/{merchant_id}/summary/daily", summary),
        "receipt": ("GET /sales/{sale_id}/receipt", receipt),
        "error-idempotency-conflict": ("POST /sales", conflict),
        "error-unauthenticated": ("GET /sales/{sale_id}", unauthenticated),
        "error-not-found": ("GET /sales/{sale_id}", missing),
    }
    for name, (operation, response) in answers.items():
        assert response.status_code == REQUIRED_EXAMPLES[name][1], name
        same_shape_as_example(name, conforms(operation, response))
    paid = detail.json()
    assert repeated.json()["id"] == sale["id"]
    assert reissued.status_code == HTTPStatus.OK
    assert reissued.json()["id"] == issued.json()["id"]
    assert delivered.status_code == HTTPStatus.NO_CONTENT
    assert (paid["status"], paid["covered"], paid["confirmed_amount_cents"]) == (
        "paid",
        True,
        AMOUNT,
    )
    assert [item["id"] for item in history.json()["items"]] == [sale["id"]]
    assert (summary.json()["received_amount_cents"], summary.json()["covered_sale_count"]) == (
        AMOUNT,
        1,
    )
    assert all(
        UTC_TIMESTAMP.match(stamp)
        for response in (created, issued, detail, history, receipt)
        for stamp in timestamps(response.json())
    )
    assert datetime.fromisoformat(paid["transfers"][0]["occurred_at"]) == datetime.fromtimestamp(
        PAID_AT, UTC
    )
    assert sum(1 for request in fake.requests if request.method == "POST") == 1


def test_access_answers_follow_the_published_contract(migrated_database_url: str) -> None:
    with start_client(settings_for(migrated_database_url), migrated_database_url) as client:
        login = client.post("/auth/login", json={"email": OPERATOR_A, "password": PASSWORD})
        session = conforms("POST /auth/login", login)
        assert isinstance(session, dict)
        refreshed = client.post("/auth/refresh", json={"refresh_token": session["refresh_token"]})
        renewed = conforms("POST /auth/refresh", refreshed)
        assert isinstance(renewed, dict)
        me = client.get("/auth/me", headers={"Authorization": f"Bearer {renewed['access_token']}"})
        rejected = client.post("/auth/login", json={"email": OPERATOR_A, "password": "not it"})

    answers = {
        "session-login": ("POST /auth/login", login),
        "session-refreshed": ("POST /auth/refresh", refreshed),
        "identity-me": ("GET /auth/me", me),
    }
    for name, (operation, response) in answers.items():
        assert response.status_code == REQUIRED_EXAMPLES[name][1], name
        same_shape_as_example(name, conforms(operation, response))
        assert all(UTC_TIMESTAMP.match(stamp) for stamp in timestamps(response.json()))
    assert rejected.status_code == HTTPStatus.UNAUTHORIZED
    same_shape_as_example("error-unauthenticated", conforms("POST /auth/login", rejected))
    assert me.json()["email"] == OPERATOR_A


def test_an_uncertain_attempt_answers_reconciling_as_documented(
    migrated_database_url: str,
) -> None:
    fake = FakePey(error=httpx2.ReadTimeout("synthetic timeout"))
    with start_client(
        settings_for(migrated_database_url), migrated_database_url, fake.provider()
    ) as client:
        merchant = ready_merchant(client, migrated_database_url, "Tienda Demo A", OPERATOR_A)
        operator = bearer(client, OPERATOR_A)
        sale = post_sale(
            client, operator, str(uuid.uuid4()), merchant_id=merchant, amount_cents=AMOUNT
        ).json()
        response = request_qr(client, operator, sale["id"], str(uuid.uuid4()))

    assert response.status_code == HTTPStatus.ACCEPTED
    attempt = conforms("POST /sales/{sale_id}/attempts", response)
    same_shape_as_example("attempt-reconciling", attempt)
    assert isinstance(attempt, dict)
    assert (attempt["status"], attempt["next_action"]) == ("reconciling", "wait_for_verification")


def test_an_exceeded_quota_answers_as_documented(migrated_database_url: str) -> None:
    settings = settings_for(migrated_database_url).model_copy(update={"sale_creation_quota": 1})
    with start_client(settings, migrated_database_url) as client:
        merchant = ready_merchant(client, migrated_database_url, "Tienda Demo A", OPERATOR_A)
        operator = bearer(client, OPERATOR_A)
        accepted = post_sale(
            client, operator, str(uuid.uuid4()), merchant_id=merchant, amount_cents=AMOUNT
        )
        refused = post_sale(
            client, operator, str(uuid.uuid4()), merchant_id=merchant, amount_cents=AMOUNT
        )

    assert (accepted.status_code, refused.status_code) == (
        HTTPStatus.CREATED,
        HTTPStatus.TOO_MANY_REQUESTS,
    )
    body = conforms("POST /sales", refused)
    same_shape_as_example("error-quota", body)
    assert isinstance(body, dict)
    assert refused.headers["Retry-After"] == str(body["retry_after_seconds"])


def test_an_unexpected_error_answers_its_reference_as_documented(
    migrated_database_url: str,
) -> None:
    with start_client(
        settings_for(migrated_database_url), migrated_database_url, FailingProvider()
    ) as client:
        merchant = ready_merchant(client, migrated_database_url, "Tienda Demo A", OPERATOR_A)
        operator = bearer(client, OPERATOR_A)
        sale = post_sale(
            client, operator, str(uuid.uuid4()), merchant_id=merchant, amount_cents=AMOUNT
        ).json()
        response = request_qr(client, operator, sale["id"], str(uuid.uuid4()))

    assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
    body = conforms("POST /sales/{sale_id}/attempts", response)
    same_shape_as_example("error-internal", body)
    assert body == {"detail": "Internal server error", "reference": response.headers[REQUEST_ID]}

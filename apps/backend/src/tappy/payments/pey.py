import json
import logging
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import timedelta
from decimal import Decimal
from urllib.parse import quote, urlsplit

import httpx2
from pydantic import BaseModel, ConfigDict, Field, SecretStr, ValidationError

from tappy.payments.pey_events import VERIFIED_METHOD, cents, invalid_bank_time, paid_at
from tappy.payments.provider import (
    IssuedLink,
    IssuedPhoneRequest,
    IssuedQr,
    LinkOrder,
    PaymentsQueryError,
    PhoneOrder,
    ProviderName,
    ProviderRejectedError,
    ProviderUnavailableError,
    QrOrder,
    QrPayment,
    QueryProblem,
    UncertainReason,
)
from tappy.platform.config import MAX_QUERY_PAGES

logger = logging.getLogger(__name__)
CENTS_PER_PESO = Decimal(100)
REJECTED_STATUSES = frozenset({400, 429})
MAX_RETRY_AFTER_SECONDS = 24 * 3600
PAID = "PAID"
OFFICIAL_LINK_HOST = "app.pey.mx"
CODI_ONLY = ["CODI"]
UNVERIFIED_METHODS = "UNVERIFIED_PAYMENT_METHODS"
NETWORK_PROBLEMS = {
    UncertainReason.TIMEOUT: QueryProblem.TIMEOUT,
    UncertainReason.CONNECTION: QueryProblem.CONNECTION,
}
QUERY_PROBLEMS: dict[int, QueryProblem] = {
    httpx2.codes.NOT_FOUND: QueryProblem.NOT_FOUND,
    httpx2.codes.TOO_MANY_REQUESTS: QueryProblem.RATE_LIMITED,
    httpx2.codes.BAD_REQUEST: QueryProblem.REJECTED,
}


@dataclass(frozen=True)
class PeySettings:
    base_url: str
    api_key: SecretStr
    timeout_seconds: float
    qr_window: timedelta


class CreatedQr(BaseModel):
    model_config = ConfigDict(strict=True)

    id: str = Field(min_length=1, max_length=64)
    qr_string: str = Field(alias="qrString", min_length=1)


class CreatedPush(BaseModel):
    model_config = ConfigDict(strict=True)

    transaction_id: str = Field(alias="transactionId", min_length=1, max_length=64)
    codi_id: str = Field(alias="codiId", min_length=1, max_length=32)


class CreatedLink(BaseModel):
    model_config = ConfigDict(strict=True)

    id: str = Field(min_length=1, max_length=64)
    url: str = Field(min_length=1, max_length=2048)


class ReadLink(BaseModel):
    id: str
    amount: Decimal
    has_tip: bool = Field(alias="hasTip")
    payment_methods: list[str] = Field(alias="paymentMethods")
    client_reference_id: str | None = Field(default=None, alias="clientReferenceId")
    multiple_payments: bool = Field(alias="isMultiplePayments")


class ErrorDetail(BaseModel):
    type: str = Field(pattern=r"^[A-Z_]{1,32}$")


class ErrorBody(BaseModel):
    error: ErrorDetail


class QueryItem(BaseModel):
    id: str = Field(min_length=1, max_length=64)
    status: str
    amount: object = None
    date_paid: object = Field(default=None, alias="datePaid")


class LinkPayment(BaseModel):
    transaction_id: str = Field(alias="transactionId", min_length=1, max_length=64)
    payment_method: object = Field(default=None, alias="paymentMethod")
    amount: object = None
    date_paid: object = Field(default=None, alias="datePaid")


class LinkState(BaseModel):
    id: str
    transactions: list[LinkPayment]


class QueryPage(BaseModel):
    items: list[QueryItem]
    next_token: str | None = Field(default=None, alias="nextToken", min_length=1)


def pesos(amount_cents: int) -> float:
    exact = Decimal(amount_cents) / CENTS_PER_PESO
    sent = float(exact)
    if Decimal(repr(sent)) != exact:
        raise ValueError("Amount cannot be represented exactly in pesos")
    return sent


def creation_body(order: QrOrder | PhoneOrder, window: timedelta) -> dict[str, object]:
    body: dict[str, object] = {
        "amount": pesos(order.amount_cents),
        "bankAccountId": order.receiver_account,
        "expiration": int(window.total_seconds()),
        "metadata": {"tappy_attempt_id": str(order.attempt_id), "tappy_reference": order.reference},
    }
    if order.concept is not None:
        body["concept"] = order.concept
    return body


def push_request(order: PhoneOrder, window: timedelta) -> dict[str, object]:
    return {**creation_body(order, window), "phoneNumber": order.phone_number}


def link_request(order: LinkOrder) -> dict[str, object]:
    return {
        "amount": pesos(order.amount_cents),
        "successUrl": order.success_url,
        "backUrl": order.back_url,
        "hasTip": False,
        "isMultiplePayments": False,
        "clientReferenceId": order.reference,
        "metadata": {"tappy_attempt_id": str(order.attempt_id), "tappy_reference": order.reference},
    }


def official_link(created: CreatedLink) -> bool:
    parts = urlsplit(created.url)
    return (
        parts.scheme == "https"
        and parts.netloc == OFFICIAL_LINK_HOST
        and parts.path == f"/payment-link/{created.id}"
        and not parts.query
        and not parts.fragment
    )


def created_link(response: httpx2.Response) -> CreatedLink:
    try:
        return CreatedLink.model_validate_json(response.content)
    except ValidationError:
        raise ProviderUnavailableError(UncertainReason.INVALID_RESPONSE) from None


def read_link(response: httpx2.Response) -> ReadLink:
    if response.status_code != httpx2.codes.OK:
        raise ProviderUnavailableError(UncertainReason.SERVER_ERROR)
    try:
        return ReadLink.model_validate(json.loads(response.content, parse_float=Decimal))
    except ValueError:
        raise ProviderUnavailableError(UncertainReason.INVALID_RESPONSE) from None


def matches_order(link: ReadLink, created: CreatedLink, order: LinkOrder) -> bool:
    return (
        link.id == created.id
        and link.amount == Decimal(order.amount_cents) / CENTS_PER_PESO
        and not link.has_tip
        and not link.multiple_payments
        and link.client_reference_id == order.reference
    )


def rejection_code(response: httpx2.Response) -> str:
    try:
        return ErrorBody.model_validate_json(response.content).error.type
    except ValidationError:
        raise ProviderUnavailableError(UncertainReason.INVALID_RESPONSE) from None


def issued_qr(response: httpx2.Response, valid_for: timedelta) -> IssuedQr:
    try:
        created = CreatedQr.model_validate_json(response.content)
    except ValidationError:
        raise ProviderUnavailableError(UncertainReason.INVALID_RESPONSE) from None
    return IssuedQr(created.id, created.qr_string, valid_for)


def issued_push(response: httpx2.Response, valid_for: timedelta) -> IssuedPhoneRequest:
    try:
        created = CreatedPush.model_validate_json(response.content)
    except ValidationError:
        raise ProviderUnavailableError(UncertainReason.INVALID_RESPONSE) from None
    return IssuedPhoneRequest(created.transaction_id, created.codi_id, valid_for)


def retry_after(response: httpx2.Response) -> timedelta | None:
    value = response.headers.get("Retry-After", "")
    if not value.isascii() or not value.isdigit():
        return None
    if len(value) > len(str(MAX_RETRY_AFTER_SECONDS)):
        return timedelta(seconds=MAX_RETRY_AFTER_SECONDS)
    return timedelta(seconds=min(int(value), MAX_RETRY_AFTER_SECONDS))


def answered_json(response: httpx2.Response) -> object:
    if response.status_code != httpx2.codes.OK:
        problem = QUERY_PROBLEMS.get(response.status_code, QueryProblem.SERVER_ERROR)
        raise PaymentsQueryError(problem, retry_after(response))
    try:
        return json.loads(response.content, parse_float=Decimal)
    except ValueError:
        raise PaymentsQueryError(QueryProblem.INVALID_RESPONSE) from None


def answered[M: BaseModel](response: httpx2.Response, model: type[M]) -> M:
    try:
        return model.model_validate(answered_json(response))
    except ValidationError:
        raise PaymentsQueryError(QueryProblem.INVALID_RESPONSE) from None


def paid_payment(item: QueryItem) -> QrPayment:
    return QrPayment(
        item.id,
        cents(item.amount),
        paid_at(item.date_paid),
        invalid_bank_time(item.date_paid),
        method_verified=True,
    )


def link_payment(payment: LinkPayment) -> QrPayment:
    return QrPayment(
        payment.transaction_id,
        cents(payment.amount),
        paid_at(payment.date_paid),
        invalid_bank_time(payment.date_paid),
        method_verified=payment.payment_method == VERIFIED_METHOD,
    )


def paid_payments(page: QueryPage) -> list[QrPayment]:
    return [paid_payment(item) for item in page.items if item.status == PAID]


class PeyQrProvider:
    name = ProviderName.PEY
    simulated = False

    def __init__(self, settings: PeySettings, transport: httpx2.BaseTransport | None = None):
        self.settings = settings
        self.transport = transport

    @contextmanager
    def client(self) -> Iterator[httpx2.Client]:
        with httpx2.Client(
            base_url=self.settings.base_url,
            timeout=self.settings.timeout_seconds,
            transport=self.transport,
            headers={"Authorization": f"Bearer {self.settings.api_key.get_secret_value()}"},
        ) as client:
            try:
                yield client
            except httpx2.TimeoutException:
                raise ProviderUnavailableError(UncertainReason.TIMEOUT) from None
            except httpx2.TransportError:
                raise ProviderUnavailableError(UncertainReason.CONNECTION) from None

    def post(self, path: str, body: dict[str, object]) -> httpx2.Response:
        with self.client() as client:
            return client.post(path, json=body)

    def qr_payments(self, provider_request_id: str) -> list[QrPayment]:
        path = f"/transaction/codi/qr/{quote(provider_request_id, safe='')}"
        payments: list[QrPayment] = []
        params: dict[str, str] = {}
        try:
            with self.client() as client:
                for _ in range(MAX_QUERY_PAGES):
                    page = answered(client.get(path, params=params), QueryPage)
                    payments.extend(paid_payments(page))
                    if page.next_token is None:
                        return payments
                    params = {"nextToken": page.next_token}
        except ProviderUnavailableError as error:
            raise PaymentsQueryError(NETWORK_PROBLEMS[error.reason]) from None
        raise PaymentsQueryError(QueryProblem.TOO_MANY_PAGES)

    def phone_payments(self, provider_request_id: str) -> list[QrPayment]:
        path = f"/transaction/{quote(provider_request_id, safe='')}"
        try:
            with self.client() as client:
                item = answered(client.get(path), QueryItem)
        except ProviderUnavailableError as error:
            raise PaymentsQueryError(NETWORK_PROBLEMS[error.reason]) from None
        if item.id != provider_request_id:
            raise PaymentsQueryError(QueryProblem.INVALID_RESPONSE)
        return [paid_payment(item)] if item.status == PAID else []

    def link_payments(self, provider_request_id: str) -> list[QrPayment]:
        path = f"/payment-link/{quote(provider_request_id, safe='')}"
        try:
            with self.client() as client:
                link = answered(client.get(path), LinkState)
        except ProviderUnavailableError as error:
            raise PaymentsQueryError(NETWORK_PROBLEMS[error.reason]) from None
        if link.id != provider_request_id:
            raise PaymentsQueryError(QueryProblem.INVALID_RESPONSE)
        return [link_payment(payment) for payment in link.transactions]

    def request_phone_payment(self, order: PhoneOrder) -> IssuedPhoneRequest:
        response = self.post("/codi/pn", push_request(order, self.settings.qr_window))
        logger.info(
            "pey phone request for attempt %s answered %s", order.attempt_id, response.status_code
        )
        if response.status_code == httpx2.codes.OK:
            return issued_push(response, self.settings.qr_window)
        if response.status_code in REJECTED_STATUSES:
            raise ProviderRejectedError(rejection_code(response))
        raise ProviderUnavailableError(UncertainReason.SERVER_ERROR)

    def create_link(self, order: LinkOrder) -> IssuedLink:
        response = self.post("/payment-link/create", link_request(order))
        logger.info(
            "pey payment link for attempt %s answered %s", order.attempt_id, response.status_code
        )
        if response.status_code in REJECTED_STATUSES:
            raise ProviderRejectedError(rejection_code(response))
        if response.status_code != httpx2.codes.OK:
            raise ProviderUnavailableError(UncertainReason.SERVER_ERROR)
        created = created_link(response)
        try:
            return self.verified_link(created, order)
        except ProviderUnavailableError as error:
            raise ProviderUnavailableError(error.reason, created.id) from None
        except ProviderRejectedError as error:
            raise ProviderRejectedError(error.code, created.id) from None

    def verified_link(self, created: CreatedLink, order: LinkOrder) -> IssuedLink:
        if not official_link(created):
            raise ProviderUnavailableError(UncertainReason.INVALID_RESPONSE)
        with self.client() as client:
            link = read_link(client.get(f"/payment-link/{quote(created.id, safe='')}"))
        if not matches_order(link, created, order):
            raise ProviderUnavailableError(UncertainReason.INVALID_RESPONSE)
        if link.payment_methods != CODI_ONLY:
            raise ProviderRejectedError(UNVERIFIED_METHODS)
        return IssuedLink(created.id, created.url)

    def create_qr(self, order: QrOrder) -> IssuedQr:
        response = self.post("/codi/qr", creation_body(order, self.settings.qr_window))
        logger.info(
            "pey QR creation for attempt %s answered %s", order.attempt_id, response.status_code
        )
        if response.status_code == httpx2.codes.CREATED:
            return issued_qr(response, self.settings.qr_window)
        if response.status_code in REJECTED_STATUSES:
            raise ProviderRejectedError(rejection_code(response))
        raise ProviderUnavailableError(UncertainReason.SERVER_ERROR)

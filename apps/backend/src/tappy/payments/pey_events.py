import json
import uuid
from datetime import UTC, datetime
from decimal import Decimal

from tappy.payments.provider import PaymentEvidence, ProviderName

QR_PAYMENT_RECEIVED = "codi.qr.payment_received"
PHONE_PAYMENT_RECEIVED = "codi.pn.payment_received"
LINK_STATUS_UPDATED = "payment_link.status_updated"
REQUEST_ID_FIELDS = {QR_PAYMENT_RECEIVED: "codiQrId", PHONE_PAYMENT_RECEIVED: "transactionId"}
VERIFIED_METHOD = "CODI"
CENTS_PER_PESO = Decimal(100)
TEXT_MAX_LENGTH = 64


def text(value: object) -> str | None:
    if isinstance(value, str) and 0 < len(value) <= TEXT_MAX_LENGTH:
        return value
    return None


def cents(value: object) -> int | None:
    if not isinstance(value, Decimal | int) or isinstance(value, bool):
        return None
    try:
        scaled = Decimal(value) * CENTS_PER_PESO
        if not scaled.is_finite() or scaled != scaled.to_integral_value() or scaled <= 0:
            return None
    except ArithmeticError:
        return None
    return int(scaled)


def paid_at(value: object) -> datetime | None:
    if not isinstance(value, int) or isinstance(value, bool) or value <= 0:
        return None
    try:
        return datetime.fromtimestamp(value, UTC)
    except OverflowError, OSError, ValueError:
        return None


def invalid_bank_time(value: object) -> bool:
    return value is not None and paid_at(value) is None


def attempt_reference(metadata: object) -> uuid.UUID | None:
    if not isinstance(metadata, dict):
        return None
    try:
        return uuid.UUID(str(metadata.get("tappy_attempt_id")))
    except ValueError:
        return None


def transfer_evidence(event: dict[str, object], environment: str) -> PaymentEvidence:
    return PaymentEvidence(
        provider=ProviderName.PEY,
        environment=environment,
        provider_request_id=text(event.get(REQUEST_ID_FIELDS[str(event["type"])])),
        attempt_id=attempt_reference(event.get("metadata")),
        provider_transaction_id=text(event.get("transactionId")),
        amount_cents=cents(event.get("amount")),
        receiver_account=text(event.get("bankAccountId")),
        occurred_at=paid_at(event.get("datePaid")),
        bank_time_invalid=invalid_bank_time(event.get("datePaid")),
        method_verified=True,
    )


def link_payment_evidence(
    link_id: str | None, payment: object, environment: str
) -> PaymentEvidence:
    settled = payment if isinstance(payment, dict) else {}
    return PaymentEvidence(
        provider=ProviderName.PEY,
        environment=environment,
        provider_request_id=link_id,
        attempt_id=None,
        provider_transaction_id=text(settled.get("transactionId")),
        amount_cents=cents(settled.get("amount")),
        receiver_account=None,
        occurred_at=paid_at(settled.get("datePaid")),
        bank_time_invalid=invalid_bank_time(settled.get("datePaid")),
        method_verified=settled.get("paymentMethod") == VERIFIED_METHOD,
        receiver_by_request=True,
    )


def link_evidences(event: dict[str, object], environment: str) -> list[PaymentEvidence]:
    payments = event.get("transactions")
    if not isinstance(payments, list):
        return []
    link_id = text(event.get("paymentLinkId"))
    return [link_payment_evidence(link_id, payment, environment) for payment in payments]


def evidences_from_pey(body: bytes, environment: str) -> list[PaymentEvidence]:
    try:
        event = json.loads(body, parse_float=Decimal)
    except ValueError:
        return []
    if not isinstance(event, dict):
        return []
    if event.get("type") == LINK_STATUS_UPDATED:
        return link_evidences(event, environment)
    if event.get("type") in REQUEST_ID_FIELDS:
        return [transfer_evidence(event, environment)]
    return []

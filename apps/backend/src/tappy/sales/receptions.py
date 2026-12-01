import logging
import uuid
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from tappy.payments.events import EventStatus, ReceivedEvent, WebhookEvent, stored_event
from tappy.payments.pey_events import evidences_from_pey
from tappy.payments.provider import PaymentEvidence
from tappy.platform.clock import Clock
from tappy.platform.database import Database
from tappy.sales.evidence import EvidenceOutcome, apply_evidence, evidenced_attempt
from tappy.sales.models import ExceptionReason, PaymentAttempt, PaymentException

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class ProcessingSummary:
    applied: int
    unmatched: int
    in_review: int
    duplicates: int
    failed: int


EVENT_STATUS_FOR = {
    EvidenceOutcome.APPLIED: EventStatus.APPLIED,
    EvidenceOutcome.DUPLICATE: EventStatus.DUPLICATE,
    EvidenceOutcome.UNMATCHED: EventStatus.UNMATCHED,
    EvidenceOutcome.REVIEW: EventStatus.REVIEW,
}
OUTCOME_PRECEDENCE = (EvidenceOutcome.REVIEW, EvidenceOutcome.APPLIED, EvidenceOutcome.DUPLICATE)


def event_status(outcomes: list[EvidenceOutcome]) -> EventStatus:
    for outcome in OUTCOME_PRECEDENCE:
        if outcome in outcomes:
            return EVENT_STATUS_FOR[outcome]
    return EventStatus.UNMATCHED


def held_received_event(db: Session, event_id: uuid.UUID) -> WebhookEvent | None:
    return db.scalar(
        select(WebhookEvent)
        .where(WebhookEvent.id == event_id, WebhookEvent.status == EventStatus.RECEIVED)
        .with_for_update(skip_locked=True)
    )


def process_event(database: Database, event_id: uuid.UUID, clock: Clock) -> EventStatus | None:
    with database.transaction() as db:
        event = held_received_event(db, event_id)
        if event is None:
            return None
        now = clock.now()
        outcomes = [
            apply_evidence(db, evidence, event.id, now)
            for evidence in evidences_from_pey(event.payload, event.environment)
        ]
        event.status = event_status(outcomes)
        return event.status


def waiting_evidence(exception: PaymentException, event: WebhookEvent) -> PaymentEvidence | None:
    return next(
        (
            evidence
            for evidence in evidences_from_pey(event.payload, event.environment)
            if evidence.provider_transaction_id == exception.provider_transaction_id
        ),
        None,
    )


def apply_waiting_events(db: Session, attempt: PaymentAttempt, now: datetime) -> None:
    if attempt.provider_request_id is None:
        return
    waiting = db.execute(
        select(PaymentException, WebhookEvent)
        .join(WebhookEvent, WebhookEvent.id == PaymentException.webhook_event_id)
        .where(
            PaymentException.reason == ExceptionReason.UNASSOCIATED,
            PaymentException.resolved_at.is_(None),
            PaymentException.provider_request_id == attempt.provider_request_id,
            WebhookEvent.provider == attempt.provider,
        )
        .order_by(WebhookEvent.received_at, WebhookEvent.id)
        .with_for_update()
    ).all()
    for exception, event in waiting:
        evidence = waiting_evidence(exception, event)
        if evidence is None or evidenced_attempt(db, evidence) is None:
            continue
        exception.sale_id = attempt.sale_id
        exception.resolved_at = now
        event.status = EVENT_STATUS_FOR[apply_evidence(db, evidence, event.id, now)]


def stored_event_id(database: Database, event: ReceivedEvent) -> uuid.UUID:
    with database.transaction() as db:
        return stored_event(db, event).id


def process_safely(database: Database, event_id: uuid.UUID, clock: Clock) -> EventStatus | None:
    try:
        return process_event(database, event_id, clock)
    except SQLAlchemyError as error:
        logger.error(
            "Webhook event %s could not be applied (%s); it stays received",
            event_id,
            type(error).__name__,
        )
        return None


def process_stored(database: Database, event: ReceivedEvent, clock: Clock) -> EventStatus | None:
    try:
        event_id = stored_event_id(database, event)
    except SQLAlchemyError as error:
        logger.error("Stored webhook event could not be read (%s)", type(error).__name__)
        return None
    return process_safely(database, event_id, clock)


def process_received_events(
    database: Database, clock: Clock, limit: int | None = None
) -> ProcessingSummary:
    with database.transaction() as db:
        pending = db.scalars(
            select(WebhookEvent.id)
            .where(WebhookEvent.status == EventStatus.RECEIVED)
            .order_by(WebhookEvent.received_at, WebhookEvent.id)
            .limit(limit)
        ).all()
    outcomes = [process_safely(database, event_id, clock) for event_id in pending]
    return ProcessingSummary(
        applied=outcomes.count(EventStatus.APPLIED),
        unmatched=outcomes.count(EventStatus.UNMATCHED),
        in_review=outcomes.count(EventStatus.REVIEW),
        duplicates=outcomes.count(EventStatus.DUPLICATE),
        failed=outcomes.count(None),
    )

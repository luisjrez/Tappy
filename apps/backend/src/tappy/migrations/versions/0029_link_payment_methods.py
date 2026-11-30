from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0029_link_payment_methods"
down_revision: str | None = "0028_payment_links"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

REASONS = (
    "amount_mismatch",
    "receiver_mismatch",
    "unassociated",
    "conflicting_transfer",
    "incomplete_evidence",
    "sale_not_open",
    "double_reception",
)


def exception_reasons(*reasons: str) -> None:
    op.drop_constraint("payment_exception_reason", "payment_exceptions", type_="check")
    listed = ", ".join(f"'{reason}'" for reason in reasons)
    op.create_check_constraint(
        "payment_exception_reason", "payment_exceptions", f"reason IN ({listed})"
    )


def upgrade() -> None:
    exception_reasons(*REASONS, "unverified_method")


def downgrade() -> None:
    unverified = op.get_bind().scalar(
        sa.text("SELECT count(*) FROM payment_exceptions WHERE reason = 'unverified_method'")
    )
    if unverified:
        raise RuntimeError("Cannot downgrade while unverified method exceptions exist")
    exception_reasons(*REASONS)

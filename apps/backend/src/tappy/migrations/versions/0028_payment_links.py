from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0028_payment_links"
down_revision: str | None = "0027_identity_password_reset"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("payment_attempts", sa.Column("payment_url", sa.String(length=2048)))


def downgrade() -> None:
    op.drop_column("payment_attempts", "payment_url")

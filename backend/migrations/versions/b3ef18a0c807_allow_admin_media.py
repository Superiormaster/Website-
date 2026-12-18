"""Allow admin media

Revision ID: b3ef18a0c807
Revises: 1f36745da5d1
Create Date: 2026-10-14 14:05:24.486547
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.

revision = "b3ef18a0c807"
down_revision = "1f36745da5d1"
branch_labels = None
depends_on = None

def upgrade():
    with op.batch_alter_table(
      "advertising_media",
      schema=None,
    ) as batch_op:
        batch_op.add_column(
          sa.Column(
            "owner_type",
            sa.String(length=20),
            nullable=False,
            server_default="advertiser",
          )
        )

    batch_op.create_index(
        batch_op.f("ix_advertising_media_owner_type"),
        ["owner_type"],
        unique=False,
    )

def downgrade():
    with op.batch_alter_table(
      "advertising_media",
      schema=None,
    ) as batch_op:
      batch_op.drop_index(
        batch_op.f("ix_advertising_media_owner_type")
      )

      batch_op.drop_column("owner_type")
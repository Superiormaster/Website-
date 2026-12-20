"""Add missing advertising network fields.

Revision ID: 7f4c2a91d8b3
Revises: c2539dcff148
"""

from alembic import op
import sqlalchemy as sa


revision = "7f4c2a91d8b3"
down_revision = "c2539dcff148"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table(
        "advertising_campaigns",
        schema=None
    ) as batch_op:

        batch_op.add_column(
            sa.Column(
                "ad_network",
                sa.String(length=40),
                nullable=True
            )
        )

        batch_op.add_column(
            sa.Column(
                "code_type",
                sa.String(length=30),
                nullable=True
            )
        )

        batch_op.add_column(
            sa.Column(
                "html_code",
                sa.Text(),
                nullable=True
            )
        )


def downgrade():
    with op.batch_alter_table(
        "advertising_campaigns",
        schema=None
    ) as batch_op:

        batch_op.drop_column("html_code")
        batch_op.drop_column("code_type")
        batch_op.drop_column("ad_network")

"""Link advertising requests to advertiser users

Revision ID: 57d3becf8559
Revises: dbcc11a4603b
Create Date: 2026-09-25 23:10:07.701174

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "57d3becf8559"
down_revision = "dbcc11a4603b"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table(
        "advertising_requests",
        schema=None,
    ) as batch_op:

        batch_op.add_column(
            sa.Column(
                "advertiser_user_id",
                sa.Integer(),
                nullable=True,
            )
        )

        batch_op.create_index(
            batch_op.f(
                "ix_advertising_requests_advertiser_user_id"
            ),
            ["advertiser_user_id"],
            unique=False,
        )

        batch_op.create_foreign_key(
            "fk_advertising_requests_advertiser_user_id",
            "advertiser_users",
            ["advertiser_user_id"],
            ["id"],
            ondelete="SET NULL",
        )


def downgrade():
    with op.batch_alter_table(
        "advertising_requests",
        schema=None,
    ) as batch_op:

        batch_op.drop_constraint(
            "fk_advertising_requests_advertiser_user_id",
            type_="foreignkey",
        )

        batch_op.drop_index(
            batch_op.f(
                "ix_advertising_requests_advertiser_user_id"
            )
        )

        batch_op.drop_column(
            "advertiser_user_id"
        )
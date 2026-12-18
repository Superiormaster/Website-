"""Allow admin uploaded advertising media

Revision ID: 1f36745da5d1
Revises: 07fa53197e7b
"""

from alembic import op
import sqlalchemy as sa


revision = "1f36745da5d1"
down_revision = "07fa53197e7b"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table(
        "advertising_media",
        schema=None,
    ) as batch_op:
        batch_op.add_column(
            sa.Column(
                "uploaded_by_admin_id",
                sa.Integer(),
                nullable=True,
            )
        )

        batch_op.create_index(
            "ix_advertising_media_uploaded_by_admin_id",
            ["uploaded_by_admin_id"],
            unique=False,
        )

        batch_op.create_foreign_key(
            "fk_advertising_media_uploaded_by_admin_id_admin_users",
            "admin_users",
            ["uploaded_by_admin_id"],
            ["id"],
        )

        batch_op.alter_column(
            "advertiser_id",
            existing_type=sa.Integer(),
            existing_nullable=False,
            nullable=True,
        )


def downgrade():
    with op.batch_alter_table(
        "advertising_media",
        schema=None,
    ) as batch_op:
        batch_op.alter_column(
            "advertiser_id",
            existing_type=sa.Integer(),
            existing_nullable=True,
            nullable=False,
        )

        batch_op.drop_constraint(
            "fk_advertising_media_uploaded_by_admin_id_admin_users",
            type_="foreignkey",
        )

        batch_op.drop_index(
            "ix_advertising_media_uploaded_by_admin_id"
        )

        batch_op.drop_column("uploaded_by_admin_id")
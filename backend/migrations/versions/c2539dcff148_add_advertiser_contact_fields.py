"""add advertiser contact fields

Revision ID: c2539dcff148
Revises: 20d126629202
"""

from alembic import op
import sqlalchemy as sa


revision = 'c2539dcff148'
down_revision = '20d126629202'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table(
        'advertiser_users',
        schema=None
    ) as batch_op:

        batch_op.add_column(
            sa.Column(
                'contact_name',
                sa.String(length=200),
                nullable=True
            )
        )

        batch_op.add_column(
            sa.Column(
                'phone',
                sa.String(length=50),
                nullable=True
            )
        )


def downgrade():
    with op.batch_alter_table(
        'advertiser_users',
        schema=None
    ) as batch_op:

        batch_op.drop_column('phone')
        batch_op.drop_column('contact_name')
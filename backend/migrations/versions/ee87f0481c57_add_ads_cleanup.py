"""Add ads cleanup

Revision ID: ee87f0481c57
Revises: a2a62714d36e
Create Date: 2026-10-23 14:35:38.506246

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import sqlite

# revision identifiers, used by Alembic.
revision = 'ee87f0481c57'
down_revision = 'a2a62714d36e'
branch_labels = None
depends_on = None


def upgrade():
    # Drop dependent tables before their parent table.

    with op.batch_alter_table('tribe_boost_reach', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_tribe_boost_reach_campaign_id'))
        batch_op.drop_index(batch_op.f('ix_tribe_boost_reach_tribe_user_id'))

    op.drop_table('tribe_boost_reach')

    with op.batch_alter_table('tribe_boost_events', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_tribe_boost_events_campaign_id'))
        batch_op.drop_index(batch_op.f('ix_tribe_boost_events_created_at'))
        batch_op.drop_index(batch_op.f('ix_tribe_boost_events_event_date'))
        batch_op.drop_index(batch_op.f('ix_tribe_boost_events_event_id'))
        batch_op.drop_index(batch_op.f('ix_tribe_boost_events_event_type'))
        batch_op.drop_index(batch_op.f('ix_tribe_boost_events_tribe_campaign_id'))
        batch_op.drop_index(batch_op.f('ix_tribe_boost_events_tribe_post_id'))
        batch_op.drop_index(batch_op.f('ix_tribe_boost_events_tribe_user_id'))

    op.drop_table('tribe_boost_events')

    with op.batch_alter_table('tribe_boost_daily_delivery', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_tribe_boost_daily_delivery_campaign_id'))
        batch_op.drop_index(batch_op.f('ix_tribe_boost_daily_delivery_delivery_date'))

    op.drop_table('tribe_boost_daily_delivery')

    # Drop the parent table last.
    with op.batch_alter_table('tribe_boost_campaigns', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_tribe_boost_campaigns_reference'))
        batch_op.drop_index(batch_op.f('ix_tribe_boost_campaigns_status'))
        batch_op.drop_index(batch_op.f('ix_tribe_boost_campaigns_tribe_campaign_id'))
        batch_op.drop_index(batch_op.f('ix_tribe_boost_campaigns_tribe_post_id'))
        batch_op.drop_index(batch_op.f('ix_tribe_boost_campaigns_tribe_user_id'))

    op.drop_table('tribe_boost_campaigns')

def downgrade():
    # Recreate the parent table first.
    op.create_table(
        'tribe_boost_campaigns',
        sa.Column('id', sa.INTEGER(), nullable=False),
        sa.Column('reference', sa.VARCHAR(length=100), nullable=False),
        sa.Column('tribe_campaign_id', sa.INTEGER(), nullable=False),
        sa.Column('tribe_user_id', sa.INTEGER(), nullable=False),
        sa.Column('tribe_post_id', sa.INTEGER(), nullable=False),
        sa.Column('post_data', sqlite.JSON(), nullable=False),
        sa.Column('objective', sa.VARCHAR(length=30), nullable=False),
        sa.Column('status', sa.VARCHAR(length=30), nullable=False),
        sa.Column('budget_trbc', sa.NUMERIC(precision=24, scale=8), nullable=False),
        sa.Column('spent_trbc', sa.NUMERIC(precision=24, scale=8), nullable=False),
        sa.Column('currency', sa.VARCHAR(length=10), nullable=False),
        sa.Column('audience_type', sa.VARCHAR(length=20), nullable=False),
        sa.Column('audience_countries', sqlite.JSON(), nullable=False),
        sa.Column('audience_age_min', sa.INTEGER(), nullable=False),
        sa.Column('audience_age_max', sa.INTEGER(), nullable=False),
        sa.Column('audience_gender', sa.VARCHAR(length=20), nullable=False),
        sa.Column('start_date', sa.DATE(), nullable=False),
        sa.Column('end_date', sa.DATE(), nullable=False),
        sa.Column('delivery_config', sqlite.JSON(), nullable=False),
        sa.Column('delivery_metadata', sqlite.JSON(), nullable=False),
        sa.Column('ai_instructions', sqlite.JSON(), nullable=False),
        sa.Column('impressions', sa.BIGINT(), nullable=False),
        sa.Column('clicks', sa.BIGINT(), nullable=False),
        sa.Column('engagements', sa.BIGINT(), nullable=False),
        sa.Column('reach', sa.BIGINT(), nullable=False),
        sa.Column('ai_strategy', sqlite.JSON(), nullable=False),
        sa.Column('delivery_state', sqlite.JSON(), nullable=False),
        sa.Column('failure_reason', sa.TEXT(), nullable=True),
        sa.Column('created_at', sa.DATETIME(), nullable=False),
        sa.Column('updated_at', sa.DATETIME(), nullable=False),
        sa.Column('accepted_at', sa.DATETIME(), nullable=True),
        sa.Column('started_at', sa.DATETIME(), nullable=True),
        sa.Column('completed_at', sa.DATETIME(), nullable=True),
        sa.Column('audience_tribes', sqlite.JSON(), nullable=False),
        sa.Column('qualified_views', sa.BIGINT(), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )

    with op.batch_alter_table('tribe_boost_campaigns', schema=None) as batch_op:
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_campaigns_tribe_user_id'),
            ['tribe_user_id'], unique=False
        )
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_campaigns_tribe_post_id'),
            ['tribe_post_id'], unique=False
        )
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_campaigns_tribe_campaign_id'),
            ['tribe_campaign_id'], unique=False
        )
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_campaigns_status'),
            ['status'], unique=False
        )
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_campaigns_reference'),
            ['reference'], unique=True
        )

    # Recreate dependent events table.
    op.create_table(
        'tribe_boost_events',
        sa.Column('id', sa.BIGINT(), nullable=False),
        sa.Column('event_id', sa.VARCHAR(length=150), nullable=False),
        sa.Column('campaign_id', sa.INTEGER(), nullable=False),
        sa.Column('tribe_campaign_id', sa.INTEGER(), nullable=False),
        sa.Column('tribe_user_id', sa.INTEGER(), nullable=False),
        sa.Column('tribe_post_id', sa.INTEGER(), nullable=False),
        sa.Column('event_type', sa.VARCHAR(length=30), nullable=False),
        sa.Column('event_date', sa.DATE(), nullable=False),
        sa.Column('metadata_json', sqlite.JSON(), nullable=False),
        sa.Column('created_at', sa.DATETIME(), nullable=False),
        sa.ForeignKeyConstraint(
            ['campaign_id'],
            ['tribe_boost_campaigns.id'],
            ondelete='RESTRICT'
        ),
        sa.PrimaryKeyConstraint('id')
    )

    with op.batch_alter_table('tribe_boost_events', schema=None) as batch_op:
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_events_tribe_user_id'),
            ['tribe_user_id'], unique=False
        )
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_events_tribe_post_id'),
            ['tribe_post_id'], unique=False
        )
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_events_tribe_campaign_id'),
            ['tribe_campaign_id'], unique=False
        )
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_events_event_type'),
            ['event_type'], unique=False
        )
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_events_event_id'),
            ['event_id'], unique=True
        )
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_events_event_date'),
            ['event_date'], unique=False
        )
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_events_created_at'),
            ['created_at'], unique=False
        )
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_events_campaign_id'),
            ['campaign_id'], unique=False
        )

    # Recreate dependent daily delivery table.
    op.create_table(
        'tribe_boost_daily_delivery',
        sa.Column('id', sa.BIGINT(), nullable=False),
        sa.Column('campaign_id', sa.INTEGER(), nullable=False),
        sa.Column('delivery_date', sa.DATE(), nullable=False),
        sa.Column('impressions', sa.BIGINT(), nullable=False),
        sa.Column('qualified_views', sa.BIGINT(), nullable=False),
        sa.Column('engagements', sa.BIGINT(), nullable=False),
        sa.Column('spend_trbc', sa.NUMERIC(precision=24, scale=8), nullable=False),
        sa.Column('updated_at', sa.DATETIME(), nullable=False),
        sa.ForeignKeyConstraint(
            ['campaign_id'],
            ['tribe_boost_campaigns.id'],
            ondelete='RESTRICT'
        ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint(
            'campaign_id',
            'delivery_date',
            name=op.f('uq_tribe_boost_daily_campaign_date')
        )
    )

    with op.batch_alter_table('tribe_boost_daily_delivery', schema=None) as batch_op:
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_daily_delivery_delivery_date'),
            ['delivery_date'], unique=False
        )
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_daily_delivery_campaign_id'),
            ['campaign_id'], unique=False
        )

    # Recreate dependent reach table last.
    op.create_table(
        'tribe_boost_reach',
        sa.Column('id', sa.BIGINT(), nullable=False),
        sa.Column('campaign_id', sa.INTEGER(), nullable=False),
        sa.Column('tribe_user_id', sa.INTEGER(), nullable=False),
        sa.Column('first_event_id', sa.VARCHAR(length=150), nullable=False),
        sa.Column('reached_at', sa.DATETIME(), nullable=False),
        sa.ForeignKeyConstraint(
            ['campaign_id'],
            ['tribe_boost_campaigns.id'],
            ondelete='RESTRICT'
        ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint(
            'campaign_id',
            'tribe_user_id',
            name=op.f('uq_tribe_boost_campaign_user_reach')
        )
    )

    with op.batch_alter_table('tribe_boost_reach', schema=None) as batch_op:
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_reach_tribe_user_id'),
            ['tribe_user_id'], unique=False
        )
        batch_op.create_index(
            batch_op.f('ix_tribe_boost_reach_campaign_id'),
            ['campaign_id'], unique=False
        )

    # ### end Alembic commands ###

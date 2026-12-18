"""Add CampaignMedia table

Revision ID: 9600357c2f55
Revises: fab629d88388
Create Date: 2026-09-28 13:04:11.010621

"""

from alembic import op
import sqlalchemy as sa


revision = "9600357c2f55"
down_revision = "fab629d88388"
branch_labels = None
depends_on = None


def table_exists(connection, table_name):
    inspector = sa.inspect(connection)
    return table_name in inspector.get_table_names()


def column_exists(connection, table_name, column_name):
    inspector = sa.inspect(connection)

    columns = inspector.get_columns(
        table_name
    )

    return any(
        column["name"] == column_name
        for column in columns
    )


def upgrade():

    connection = op.get_bind()

    # =========================================================
    # 1. CAMPAIGN MEDIA
    # =========================================================

    if not table_exists(
        connection,
        "campaign_media",
    ):

        op.create_table(
            "campaign_media",

            sa.Column(
                "id",
                sa.Integer(),
                nullable=False,
            ),

            sa.Column(
                "campaign_id",
                sa.Integer(),
                nullable=False,
            ),

            sa.Column(
                "media_id",
                sa.Integer(),
                nullable=False,
            ),

            sa.Column(
                "created_at",
                sa.DateTime(),
                nullable=False,
            ),

            sa.ForeignKeyConstraint(
                ["campaign_id"],
                ["advertising_campaigns.id"],
                name="fk_campaign_media_campaign_id",
                ondelete="CASCADE",
            ),

            sa.ForeignKeyConstraint(
                ["media_id"],
                ["advertising_media.id"],
                name="fk_campaign_media_media_id",
                ondelete="CASCADE",
            ),

            sa.PrimaryKeyConstraint(
                "id",
            ),

            sa.UniqueConstraint(
                "campaign_id",
                "media_id",
                name="uq_campaign_media",
            ),
        )

    # =========================================================
    # 2. CAMPAIGN MEDIA INDEXES
    # =========================================================

    inspector = sa.inspect(connection)

    existing_indexes = {
        index["name"]
        for index in inspector.get_indexes(
            "campaign_media"
        )
    }

    if (
        "ix_campaign_media_campaign_id"
        not in existing_indexes
    ):
        op.create_index(
            "ix_campaign_media_campaign_id",
            "campaign_media",
            ["campaign_id"],
            unique=False,
        )

    if (
        "ix_campaign_media_media_id"
        not in existing_indexes
    ):
        op.create_index(
            "ix_campaign_media_media_id",
            "campaign_media",
            ["media_id"],
            unique=False,
        )

    # =========================================================
    # 3. ADVERTISING MEDIA
    # =========================================================

    media_columns = {
        column["name"]
        for column in inspector.get_columns(
            "advertising_media"
        )
    }

    # ---------------------------------------------------------
    # Add advertiser_id
    # ---------------------------------------------------------

    if "advertiser_id" not in media_columns:

        with op.batch_alter_table(
            "advertising_media",
            schema=None,
        ) as batch_op:

            batch_op.add_column(
                sa.Column(
                    "advertiser_id",
                    sa.Integer(),
                    nullable=True,
                )
            )

    # ---------------------------------------------------------
    # Add name
    # ---------------------------------------------------------

    if "name" not in media_columns:

        with op.batch_alter_table(
            "advertising_media",
            schema=None,
        ) as batch_op:

            batch_op.add_column(
                sa.Column(
                    "name",
                    sa.String(length=255),
                    nullable=True,
                )
            )

    # =========================================================
    # 4. POPULATE NEW COLUMNS
    # =========================================================

    connection.execute(
        sa.text(
            """
            UPDATE advertising_media
            SET advertiser_id = (
                SELECT advertiser_user_id
                FROM advertising_requests
                WHERE advertising_requests.id =
                      advertising_media.request_id
            )
            WHERE advertiser_id IS NULL
            """
        )
    )

    connection.execute(
        sa.text(
            """
            UPDATE advertising_media
            SET name = media_id
            WHERE name IS NULL
            """
        )
    )

    # =========================================================
    # 5. VERIFY EXISTING MEDIA HAS OWNER
    # =========================================================

    missing_advertiser_count = connection.execute(
        sa.text(
            """
            SELECT COUNT(*)
            FROM advertising_media
            WHERE advertiser_id IS NULL
            """
        )
    ).scalar()

    if missing_advertiser_count:
        raise RuntimeError(
            "Migration cannot continue. "
            f"{missing_advertiser_count} advertising_media "
            "records do not have an advertiser_id."
        )

    # =========================================================
    # 6. MODIFY REQUEST_ID + CAMPAIGN_ID
    # =========================================================

    inspector = sa.inspect(connection)

    media_columns = {
        column["name"]
        for column in inspector.get_columns(
            "advertising_media"
        )
    }

    indexes = {
        index["name"]
        for index in inspector.get_indexes(
            "advertising_media"
        )
    }

    with op.batch_alter_table(
        "advertising_media",
        schema=None,
    ) as batch_op:

        # -----------------------------------------------------
        # request_id becomes nullable
        # -----------------------------------------------------

        batch_op.alter_column(
            "request_id",
            existing_type=sa.INTEGER(),
            nullable=True,
        )

        # -----------------------------------------------------
        # Remove campaign index if present
        # -----------------------------------------------------

        if (
            "ix_advertising_media_campaign_id"
            in indexes
        ):
            batch_op.drop_index(
                "ix_advertising_media_campaign_id"
            )

        # -----------------------------------------------------
        # Remove old campaign foreign key.
        #
        # SQLite may have an unnamed FK, so we use the known
        # generated constraint name when available.
        # -----------------------------------------------------

        if "campaign_id" in media_columns:

            foreign_keys = (
                inspector.get_foreign_keys(
                    "advertising_media"
                )
            )

            campaign_fk_name = None

            for fk in foreign_keys:

                if (
                    fk.get("constrained_columns")
                    == ["campaign_id"]
                ):
                    campaign_fk_name = fk.get(
                        "name"
                    )
                    break

            if campaign_fk_name:

                batch_op.drop_constraint(
                    campaign_fk_name,
                    type_="foreignkey",
                )

            # -------------------------------------------------
            # Remove campaign_id
            # -------------------------------------------------

            batch_op.drop_column(
                "campaign_id"
            )

        # -----------------------------------------------------
        # Remove old request FK
        # -----------------------------------------------------

        foreign_keys = (
            inspector.get_foreign_keys(
                "advertising_media"
            )
        )

        request_fk_name = None

        for fk in foreign_keys:

            if (
                fk.get("constrained_columns")
                == ["request_id"]
            ):
                request_fk_name = fk.get(
                    "name"
                )
                break

        if request_fk_name:

            batch_op.drop_constraint(
                request_fk_name,
                type_="foreignkey",
            )

        # -----------------------------------------------------
        # Recreate request FK
        # -----------------------------------------------------

        batch_op.create_foreign_key(
            "fk_advertising_media_request_id",
            "advertising_requests",
            ["request_id"],
            ["id"],
            ondelete="SET NULL",
        )

        # -----------------------------------------------------
        # Advertiser FK
        # -----------------------------------------------------

        foreign_keys = (
            inspector.get_foreign_keys(
                "advertising_media"
            )
        )

        advertiser_fk_exists = any(
            fk.get("constrained_columns")
            == ["advertiser_id"]
            for fk in foreign_keys
        )

        if not advertiser_fk_exists:

            batch_op.create_foreign_key(
                "fk_advertising_media_advertiser_id",
                "advertiser_users",
                ["advertiser_id"],
                ["id"],
            )

        # -----------------------------------------------------
        # Advertiser index
        # -----------------------------------------------------

        if (
            "ix_advertising_media_advertiser_id"
            not in indexes
        ):

            batch_op.create_index(
                "ix_advertising_media_advertiser_id",
                ["advertiser_id"],
                unique=False,
            )

    # =========================================================
    # 7. MAKE NEW COLUMNS REQUIRED
    # =========================================================

    with op.batch_alter_table(
        "advertising_media",
        schema=None,
    ) as batch_op:

        batch_op.alter_column(
            "advertiser_id",
            existing_type=sa.INTEGER(),
            nullable=False,
        )

        batch_op.alter_column(
            "name",
            existing_type=sa.String(length=255),
            nullable=False,
        )


def downgrade():

    connection = op.get_bind()

    # =========================================================
    # 1. RESTORE ADVERTISING MEDIA
    # =========================================================

    with op.batch_alter_table(
        "advertising_media",
        schema=None,
    ) as batch_op:

        # Restore campaign_id

        batch_op.add_column(
            sa.Column(
                "campaign_id",
                sa.INTEGER(),
                nullable=True,
            )
        )

        # Remove advertiser FK

        foreign_keys = (
            sa.inspect(connection)
            .get_foreign_keys(
                "advertising_media"
            )
        )

        for fk in foreign_keys:

            if (
                fk.get("constrained_columns")
                == ["advertiser_id"]
            ):

                if fk.get("name"):

                    batch_op.drop_constraint(
                        fk["name"],
                        type_="foreignkey",
                    )

                break

        # Remove request FK

        foreign_keys = (
            sa.inspect(connection)
            .get_foreign_keys(
                "advertising_media"
            )
        )

        for fk in foreign_keys:

            if (
                fk.get("constrained_columns")
                == ["request_id"]
            ):

                if fk.get("name"):

                    batch_op.drop_constraint(
                        fk["name"],
                        type_="foreignkey",
                    )

                break

        # Restore request FK

        batch_op.create_foreign_key(
            "fk_advertising_media_request_id",
            "advertising_requests",
            ["request_id"],
            ["id"],
            ondelete="CASCADE",
        )

        # Restore campaign FK

        batch_op.create_foreign_key(
            "fk_advertising_media_campaign_id",
            "advertising_campaigns",
            ["campaign_id"],
            ["id"],
            ondelete="SET NULL",
        )

        batch_op.create_index(
            "ix_advertising_media_campaign_id",
            ["campaign_id"],
            unique=False,
        )

        batch_op.alter_column(
            "request_id",
            existing_type=sa.INTEGER(),
            nullable=False,
        )

        batch_op.drop_index(
            "ix_advertising_media_advertiser_id"
        )

        batch_op.drop_column(
            "name"
        )

        batch_op.drop_column(
            "advertiser_id"
        )

    # =========================================================
    # 2. DROP CAMPAIGN MEDIA
    # =========================================================

    if table_exists(
        connection,
        "campaign_media",
    ):

        inspector = sa.inspect(connection)

        indexes = {
            index["name"]
            for index in inspector.get_indexes(
                "campaign_media"
            )
        }

        if (
            "ix_campaign_media_media_id"
            in indexes
        ):
            op.drop_index(
                "ix_campaign_media_media_id",
                table_name="campaign_media",
            )

        if (
            "ix_campaign_media_campaign_id"
            in indexes
        ):
            op.drop_index(
                "ix_campaign_media_campaign_id",
                table_name="campaign_media",
            )

        op.drop_table(
            "campaign_media"
        )
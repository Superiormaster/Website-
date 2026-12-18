from datetime import datetime

from ...extensions import db


class AdvertisingTrackingEvent(db.Model):
    __tablename__ = "advertising_tracking_events"

    id = db.Column(
        db.Integer,
        primary_key=True,
    )

    # Unique identifier supplied by the publisher.
    # A retry of the same event must not count twice.
    event_id = db.Column(
        db.String(36),
        nullable=False,
        unique=True,
        index=True,
    )

    campaign_id = db.Column(
        db.Integer,
        db.ForeignKey(
            "advertising_campaigns.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    event_type = db.Column(
        db.String(20),
        nullable=False,
        index=True,
    )

    publisher = db.Column(
        db.String(50),
        nullable=False,
    )

    placement = db.Column(
        db.String(50),
        nullable=False,
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        nullable=False,
        index=True,
    )

    campaign = db.relationship(
        "AdvertisingCampaign",
        backref=db.backref(
            "tracking_events",
            lazy="dynamic",
            cascade="all, delete-orphan",
        ),
    )

    __table_args__ = (
        db.CheckConstraint(
            "event_type IN ('impression', 'click')",
            name="ck_tracking_event_type",
        ),
    )
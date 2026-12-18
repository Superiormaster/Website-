from datetime import datetime

from ...extensions import db


class CampaignMedia(db.Model):
    __tablename__ = "campaign_media"

    id = db.Column(
        db.Integer,
        primary_key=True,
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

    media_id = db.Column(
        db.Integer,
        db.ForeignKey(
            "advertising_media.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    campaign = db.relationship(
        "AdvertisingCampaign",
        back_populates="media_links",
    )

    media = db.relationship(
        "AdvertisingMedia",
        back_populates="campaign_links",
    )

    __table_args__ = (
        db.UniqueConstraint(
            "campaign_id",
            "media_id",
            name="uq_campaign_media",
        ),
    )
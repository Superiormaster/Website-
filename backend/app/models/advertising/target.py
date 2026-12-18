from datetime import datetime

from ...extensions import db


class AdvertisingCampaignTarget(db.Model):
    __tablename__ = "advertising_campaign_targets"

    PLATFORM_CHOICES = (
        ("superior-news", "Superior News"),
        ("tribe", "Tribe"),
    )

    PLACEMENT_CHOICES = (
        ("homepage_banner", "Homepage Banner"),
        ("article_banner", "Article Banner"),
        ("in_content", "In Content"),
        ("in_feed", "In Feed"),
        ("sidebar", "Sidebar"),
        ("reels", "Reels"),
        ("community_feed", "Community Feed"),
        ("challenges", "Challenges"),
        ("sports", "Sports"),
    )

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

    platform = db.Column(
        db.String(30),
        nullable=False,
    )

    placement = db.Column(
        db.String(50),
        nullable=False,
    )

    price = db.Column(
        db.Numeric(15, 2),
        nullable=False,
    )

    currency = db.Column(
        db.String(10),
        default="NGN",
        nullable=False,
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    campaign = db.relationship(
        "AdvertisingCampaign",
        back_populates="targets",
    )

    __table_args__ = (
        db.UniqueConstraint(
            "campaign_id",
            "platform",
            "placement",
            name="uq_campaign_platform_placement",
        ),
    )

    def to_dict(self):
        return {
            "id": self.id,
            "campaign_id": self.campaign_id,
            "platform": self.platform,
            "placement": self.placement,
            "price": float(self.price),
            "currency": self.currency,
            "created_at": (
                self.created_at.isoformat()
                if self.created_at
                else None
            ),
        }
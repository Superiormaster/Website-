from datetime import datetime

from ...extensions import db


class AdvertisingCampaignAudience(db.Model):
    __tablename__ = "advertising_campaign_audiences"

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
        unique=True,
        index=True,
    )

    audience_type = db.Column(
        db.String(30),
        nullable=False,
        default="broad",
    )

    min_age = db.Column(
        db.Integer,
        nullable=True,
    )

    max_age = db.Column(
        db.Integer,
        nullable=True,
    )

    gender = db.Column(
        db.String(20),
        nullable=False,
        default="all",
    )

    format = db.Column(
        db.String(50),
        nullable=True,
        index=True,
    )

    locations = db.Column(
        db.JSON,
        nullable=False,
        default=list,
    )

    interests = db.Column(
        db.JSON,
        nullable=False,
        default=list,
    )

    campaign = db.relationship(
        "AdvertisingCampaign",
        back_populates="audience",
    )

    languages = db.Column(
        db.JSON,
        nullable=False,
        default=list,
    )

    optimization = db.Column(
        db.String(40),
        nullable=False,
        default="platform_optimized",
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False,
    )

    def to_dict(self):
        return {
            "id": self.id,
            "campaign_id": self.campaign_id,
            "audience_type": self.audience_type,
            "min_age": self.min_age,
            "max_age": self.max_age,
            "gender": self.gender,
            "locations": self.locations or [],
            "format": self.format,
            "interests": self.interests or [],
            "languages": self.languages or [],
            "optimization": self.optimization,
            "created_at": (
                self.created_at.isoformat()
                if self.created_at
                else None
            ),
            "updated_at": (
                self.updated_at.isoformat()
                if self.updated_at
                else None
            ),
        }
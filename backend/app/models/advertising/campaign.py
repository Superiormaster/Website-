from datetime import datetime

from ...extensions import db


class AdvertisingCampaign(db.Model):
    __tablename__ = "advertising_campaigns"

    STATUS_CHOICES = (
        ("draft", "Draft"),
        ("scheduled", "Scheduled"),
        ("active", "Active"),
        ("paused", "Paused"),
        ("completed", "Completed"),
        ("cancelled", "Cancelled"),
    )

    id = db.Column(
        db.Integer,
        primary_key=True,
    )

    request_id = db.Column(
        db.Integer,
        db.ForeignKey(
            "advertising_requests.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        unique=True,
        index=True,
    )

    request = db.relationship(
        "AdvertisingRequest",
        back_populates="campaign",
    )

    name = db.Column(
        db.String(200),
        nullable=False,
    )

    format = db.Column(
        db.String(80),
        nullable=True,
        index=True,
    )

    platform_scope = db.Column(
        db.String(30),
        nullable=True,
        index=True,
    )

    description = db.Column(
        db.Text,
        nullable=True,
    )

    destination_url = db.Column(
        db.String(2048),
        nullable=True,
    )

    ad_network = db.Column(
        db.String(40),
        nullable=True,
    )
    
    code_type = db.Column(
        db.String(30),
        nullable=True,
    )
    
    html_code = db.Column(
        db.Text,
        nullable=True,
    )
    
    html_review_status = db.Column(
        db.String(20),
        nullable=True,
        default="pending",
    )

    status = db.Column(
        db.String(30),
        default="draft",
        nullable=False,
        index=True,
    )

    creation_step = db.Column(
        db.Integer,
        default=1,
        nullable=False,
    )

    completed_steps = db.Column(
        db.JSON,
        default=list,
        nullable=False,
    )

    budget = db.Column(
        db.Numeric(15, 2),
        nullable=True,
    )

    currency = db.Column(
        db.String(10),
        default="NGN",
        nullable=False,
    )

    start_date = db.Column(
        db.DateTime,
        nullable=True,
    )

    end_date = db.Column(
        db.DateTime,
        nullable=True,
    )

    impression_limit = db.Column(
        db.Integer,
        nullable=True,
    )

    click_limit = db.Column(
        db.Integer,
        nullable=True,
    )

    impressions = db.Column(
        db.Integer,
        default=0,
        nullable=False,
    )

    clicks = db.Column(
        db.Integer,
        default=0,
        nullable=False,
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

    targets = db.relationship(
        "AdvertisingCampaignTarget",
        back_populates="campaign",
        cascade="all, delete-orphan",
    )

    audience = db.relationship(
        "AdvertisingCampaignAudience",
        back_populates="campaign",
        uselist=False,
        cascade="all, delete-orphan",
    )

    media_links = db.relationship(
        "CampaignMedia",
        back_populates="campaign",
        cascade="all, delete-orphan",
    )

    payments = db.relationship(
        "AdvertisingPayment",
        back_populates="campaign",
        cascade="all, delete-orphan",
    )

    def is_active(self):
        now = datetime.utcnow()

        if self.status != "active":
            return False

        if self.start_date and now < self.start_date:
            return False

        if self.end_date and now > self.end_date:
            return False

        if (
            self.impression_limit is not None
            and self.impressions >= self.impression_limit
        ):
            return False

        if (
            self.click_limit is not None
            and self.clicks >= self.click_limit
        ):
            return False

        return True

    def to_dict(self):
        return {
            "id": self.id,
            "request_id": self.request_id,
            "name": self.name,
            "description": self.description,
            "format": self.format,
            "destination_url": self.destination_url,
            "creation_step": self.creation_step,
            "platform_scope": self.platform_scope,
            "ad_network": self.ad_network,
            "code_type": self.code_type,
            "html_review_status": self.html_review_status,
            "html_code": self.html_code,

            "completed_steps": (
                self.completed_steps or []
            ),
            "status": self.status,
            "budget": (
                float(self.budget)
                if self.budget is not None
                else None
            ),
            "currency": self.currency,
            "start_date": (
                self.start_date.isoformat()
                if self.start_date
                else None
            ),
            "end_date": (
                self.end_date.isoformat()
                if self.end_date
                else None
            ),
            "impression_limit": self.impression_limit,
            "click_limit": self.click_limit,
            "impressions": self.impressions,
            "clicks": self.clicks,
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
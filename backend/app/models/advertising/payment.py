from datetime import datetime

from ...extensions import db


class AdvertisingPayment(db.Model):
    __tablename__ = "advertising_payments"

    STATUS_CHOICES = (
        ("pending", "Pending"),
        ("processing", "Processing"),
        ("successful", "Successful"),
        ("failed", "Failed"),
        ("refunded", "Refunded"),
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
        index=True,
    )

    request = db.relationship(
        "AdvertisingRequest",
        back_populates="payments",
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

    campaign = db.relationship(
        "AdvertisingCampaign",
        back_populates="payments",
    )

    payment_method = db.Column(
        db.String(30),
        nullable=False,
        index=True,
    )

    provider = db.Column(
        db.String(50),
        nullable=False,
    )

    reference = db.Column(
        db.String(255),
        unique=True,
        nullable=False,
        index=True,
    )

    provider_transaction_id = db.Column(
        db.String(255),
        nullable=True,
        index=True,
    )

    amount = db.Column(
        db.Numeric(15, 2),
        nullable=False,
    )

    currency = db.Column(
        db.String(10),
        default="NGN",
        nullable=False,
    )

    status = db.Column(
        db.String(30),
        default="pending",
        nullable=False,
        index=True,
    )

    paid_at = db.Column(
        db.DateTime,
        nullable=True,
    )

    metadata_json = db.Column(
        db.JSON,
        nullable=True,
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

    def is_successful(self):
        return self.status == "successful"

    def to_dict(self):
        return {
            "id": self.id,
            "request_id": self.request_id,
            "campaign_id": self.campaign_id,
            "provider": self.provider,
            "reference": self.reference,
            "provider_transaction_id": (
                self.provider_transaction_id
            ),
            "amount": float(self.amount),
            "currency": self.currency,
            "status": self.status,
            "paid_at": (
                self.paid_at.isoformat()
                if self.paid_at
                else None
            ),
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
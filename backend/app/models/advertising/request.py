from datetime import datetime

from ...extensions import db


class AdvertisingRequest(db.Model):
    __tablename__ = "advertising_requests"

    SOURCE_CHOICES = (
        ("public", "Public Advertiser"),
        ("admin", "Admin Created"),
    )

    STATUS_CHOICES = (
        ("draft", "Draft"),
        ("payment_pending", "Payment Pending"),
        ("paid", "Paid"),
        ("active", "Active"),
        ("completed", "Completed"),
        ("cancelled", "Cancelled"),
        ("rejected", "Rejected"),
    )

    MODERATION_CHOICES = (
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("review_required", "Review Required"),
        ("rejected", "Rejected"),
    )

    id = db.Column(
        db.Integer,
        primary_key=True,
    )

    public_token = db.Column(
        db.String(64),
        unique=True,
        nullable=False,
        index=True,
    )

    source = db.Column(
        db.String(20),
        default="public",
        nullable=False,
        index=True,
    )

    created_by_admin_id = db.Column(
        db.Integer,
        db.ForeignKey(
            "admin_users.id",
            ondelete="SET NULL",
        ),
        nullable=True,
    )

    created_by_admin = db.relationship(
        "AdminUser",
        foreign_keys=[created_by_admin_id],
    )

    company_name = db.Column(
        db.String(200),
        nullable=False,
    )

    contact_name = db.Column(
        db.String(200),
        nullable=False,
    )

    email = db.Column(
        db.String(200),
        nullable=True,
        index=True,
    )

    phone = db.Column(
        db.String(50),
        nullable=True,
    )

    advertiser_user_id = db.Column(
        db.Integer,
        db.ForeignKey(
            "advertiser_users.id",
            ondelete="SET NULL",
        ),
        nullable=True,
        index=True,
    )

    advertiser_user = db.relationship(
        "AdvertiserUser",
        foreign_keys=[advertiser_user_id],
    )

    advertising_goal = db.Column(
        db.String(255),
        nullable=True,
    )

    message = db.Column(
        db.Text,
        nullable=True,
    )

    status = db.Column(
        db.String(40),
        default="draft",
        nullable=False,
        index=True,
    )

    moderation_status = db.Column(
        db.String(30),
        default="pending",
        nullable=False,
        index=True,
    )

    moderation_reason = db.Column(
        db.Text,
        nullable=True,
    )

    moderation_provider = db.Column(
        db.String(100),
        nullable=True,
    )

    moderation_score = db.Column(
        db.Float,
        nullable=True,
    )

    moderated_at = db.Column(
        db.DateTime,
        nullable=True,
    )

    moderated_by = db.Column(
        db.Integer,
        db.ForeignKey(
            "admin_users.id",
            ondelete="SET NULL",
        ),
        nullable=True,
    )

    moderated_by_admin = db.relationship(
        "AdminUser",
        foreign_keys=[moderated_by],
    )

    admin_notes = db.Column(
        db.Text,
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

    campaign = db.relationship(
        "AdvertisingCampaign",
        back_populates="request",
        uselist=False,
        cascade="all, delete-orphan",
    )

    media_assets = db.relationship(
        "AdvertisingMedia",
        back_populates="request",
        cascade="all, delete-orphan",
    )

    payments = db.relationship(
        "AdvertisingPayment",
        back_populates="request",
        cascade="all, delete-orphan",
    )

    def is_ready_for_payment(self):
        return self.status in {
            "draft",
            "payment_pending",
        }

    def to_dict(self):
        return {
            "id": self.id,
            "company_name": self.company_name,
            "contact_name": self.contact_name,
            "email": self.email,
            "phone": self.phone,
            "advertising_goal": self.advertising_goal,
            "message": self.message,
            "source": self.source,
            "status": self.status,
            "moderation_status": self.moderation_status,
            "moderation_reason": self.moderation_reason,
            "moderation_provider": self.moderation_provider,
            "moderation_score": self.moderation_score,
            "moderated_at": (
                self.moderated_at.isoformat()
                if self.moderated_at
                else None
            ),
            "admin_notes": self.admin_notes,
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
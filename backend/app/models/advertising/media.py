from datetime import datetime

from ...extensions import db


class AdvertisingMedia(db.Model):
    __tablename__ = "advertising_media"

    MEDIA_TYPES = (
        ("image", "Image"),
        ("video", "Video"),
        ("gif", "GIF"),
    )

    STATUS_CHOICES = (
        ("initialized", "Initialized"),
        ("uploaded", "Uploaded"),
        ("processing", "Processing"),
        ("ready", "Ready"),
        ("failed", "Failed"),
        ("cancelled", "Cancelled"),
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

    media_id = db.Column(
        db.String(255),
        unique=True,
        nullable=False,
        index=True,
    )

    advertiser_id = db.Column(
        db.Integer,
        db.ForeignKey("advertiser_users.id"),
        nullable=True,
        index=True,
    )

    owner_type = db.Column(
        db.String(20),
        nullable=False,
        default="advertiser",
        index=True,
    )

    uploaded_by_admin_id = db.Column(
        db.Integer,
        db.ForeignKey("admin_users.id"),
        nullable=True,
        index=True,
    )

    uploaded_by_admin = db.relationship(
        "AdminUser",
        foreign_keys=[uploaded_by_admin_id],
    )

    name = db.Column(
        db.String(255),
        nullable=False,
    )

    object_key = db.Column(
        db.String(1000),
        unique=True,
        nullable=False,
    )

    original_url = db.Column(
        db.String(2000),
        nullable=True,
    )

    thumbnail_key = db.Column(
        db.String(1000),
        nullable=True,
    )

    thumbnail_url = db.Column(
        db.String(2000),
        nullable=True,
    )

    media_type = db.Column(
        db.String(30),
        nullable=False,
    )

    content_type = db.Column(
        db.String(100),
        nullable=False,
    )

    size = db.Column(
        db.BigInteger,
        default=0,
        nullable=False,
    )

    width = db.Column(
        db.Integer,
        nullable=True,
    )

    height = db.Column(
        db.Integer,
        nullable=True,
    )

    duration = db.Column(
        db.Float,
        nullable=True,
    )

    status = db.Column(
        db.String(30),
        default="uploaded",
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

    request_id = db.Column(
        db.Integer,
        db.ForeignKey(
            "advertising_requests.id",
            ondelete="SET NULL",
        ),
        nullable=True,
        index=True,
    )

    request = db.relationship(
        "AdvertisingRequest",
        back_populates="media_assets",
    )

    campaign_links = db.relationship(
        "CampaignMedia",
        back_populates="media",
        cascade="all, delete-orphan",
    )

    multipart_upload_id = db.Column(
        db.String(1000),
        nullable=True,
        index=True,
    )

    multipart_part_size = db.Column(
        db.BigInteger,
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

    def is_approved(self):
        return (
            self.status == "ready"
            and self.moderation_status == "approved"
        )

    def to_dict(self):
      return {
          "id": self.id,
          "name": self.name,
          "media_id": self.media_id,
          "object_key": self.object_key,
          "original_url": self.original_url,
          "thumbnail_key": self.thumbnail_key,
          "thumbnail_url": self.thumbnail_url,
          "media_type": self.media_type,
          "content_type": self.content_type,
          "size": self.size,
          "width": self.width,
          "height": self.height,
          "duration": self.duration,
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
          "request_id": self.request_id,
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
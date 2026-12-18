from datetime import datetime

from ...extensions import db


class AdvertiserProfileUpload(db.Model):
    __tablename__ = "advertiser_profile_uploads"

    id = db.Column(
        db.Integer,
        primary_key=True,
    )

    upload_id = db.Column(
        db.String(255),
        unique=True,
        nullable=False,
        index=True,
    )

    advertiser_id = db.Column(
        db.Integer,
        db.ForeignKey(
            "advertiser_users.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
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

    content_type = db.Column(
        db.String(100),
        nullable=False,
    )

    size = db.Column(
        db.BigInteger,
        nullable=False,
    )

    multipart_upload_id = db.Column(
        db.String(1000),
        nullable=True,
    )

    multipart_part_size = db.Column(
        db.BigInteger,
        nullable=False,
        default=0,
    )

    status = db.Column(
        db.String(30),
        nullable=False,
        default="initialized",
        index=True,
    )

    created_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow,
    )

    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )
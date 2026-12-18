from datetime import datetime

from passlib.hash import pbkdf2_sha256

from ...extensions import db


def utcnow():
    return datetime.utcnow()


class AdvertiserUser(db.Model):
    __tablename__ = "advertiser_users"

    id = db.Column(
        db.Integer,
        primary_key=True,
    )

    email = db.Column(
        db.String(255),
        unique=True,
        nullable=False,
        index=True,
    )

    password_hash = db.Column(
        db.String(255),
        nullable=True,
    )

    google_id = db.Column(
        db.String(255),
        unique=True,
        nullable=True,
        index=True,
    )

    company_name = db.Column(
        db.String(255),
        nullable=True,
    )

    # Company website or public profile URL
    profile_url = db.Column(
        db.String(2048),
        nullable=True,
    )

    # Public company profile image URL
    profile_image_url = db.Column(
        db.String(2000),
        nullable=True,
    )

    # R2 object key used to manage or delete the image
    profile_image_key = db.Column(
        db.String(1000),
        nullable=True,
    )

    currency = db.Column(
        db.String(10),
        default="NGN",
        nullable=True,
    )

    contact_name = db.Column(
        db.String(200),
        nullable=True,
    )

    phone = db.Column(
        db.String(50),
        nullable=True,
    )

    is_email_verified = db.Column(
        db.Boolean,
        default=False,
        nullable=False,
    )

    email_verification_token = db.Column(
        db.String(255),
        unique=True,
        nullable=True,
        index=True,
    )

    email_verification_expires_at = db.Column(
        db.DateTime,
        nullable=True,
    )

    password_reset_token = db.Column(
        db.String(255),
        unique=True,
        nullable=True,
        index=True,
    )

    password_reset_expires_at = db.Column(
        db.DateTime,
        nullable=True,
    )

    is_active = db.Column(
        db.Boolean,
        default=True,
        nullable=False,
    )

    token_version = db.Column(
        db.Integer,
        default=0,
        nullable=False,
    )

    email_verification_sent_at = db.Column(
        db.DateTime,
        nullable=True,
    )

    created_at = db.Column(
        db.DateTime,
        default=utcnow,
        nullable=False,
    )

    updated_at = db.Column(
        db.DateTime,
        default=utcnow,
        onupdate=utcnow,
        nullable=False,
    )

    def set_password(self, password):
        self.password_hash = (
            pbkdf2_sha256.hash(password)
        )

    def check_password(self, password):
        if not self.password_hash:
            return False

        return pbkdf2_sha256.verify(
            password,
            self.password_hash,
        )

    def to_dict(self):
        return {
            "id": self.id,
            "email": self.email,
            "company_name": self.company_name,
            "contact_name": self.contact_name,
            "currency": self.currency,
            "phone": self.phone,
            "profile_url": self.profile_url,
            "profile_image_url": self.profile_image_url,
            "is_email_verified": self.is_email_verified,
            "has_password": bool(
                self.password_hash
            ),
            "google_connected": bool(
                self.google_id
            ),
            "created_at": (
                self.created_at.isoformat()
                if self.created_at
                else None
            ),
        }
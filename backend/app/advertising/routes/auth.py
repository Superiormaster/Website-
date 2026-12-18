# app/advertising/routes/auth.py

from datetime import datetime, timedelta
import secrets
import re
import uuid
import json
import urllib.parse
import urllib.request
import urllib.error

from urllib.parse import urlsplit

from flask import (
    Blueprint,
    request,
    jsonify,
    current_app,
)
from botocore.exceptions import (
    ConnectionClosedError,
    ConnectTimeoutError,
    EndpointConnectionError,
    ReadTimeoutError,
)

from sqlalchemy.exc import SQLAlchemyError

from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from ...extensions import db
from ...models import AdvertiserUser, AdvertiserProfileUpload

from ...auth.advertiser_jwt import (
    generate_advertiser_jwt,
    generate_advertiser_refresh_jwt,
    advertiser_jwt_required,
    advertiser_refresh_required,
    get_current_advertiser,
)

from ..services.email import (
    send_verification_email,
    send_password_reset_email,
)


advertiser_auth_bp = Blueprint(
    "advertiser_auth",
    __name__,
    url_prefix="/auth",
)

PROFILE_IMAGE_MAX_SIZE = (
    5 * 1024 * 1024
)

PROFILE_IMAGE_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}


def validate_profile_url(value):
    value = (value or "").strip()

    if not value:
        return None

    if len(value) > 2048:
        raise ValueError(
            "Company website URL is too long."
        )

    # Require an explicit HTTP or HTTPS URL.
    try:
        parsed = urlsplit(value)
        hostname = parsed.hostname
    except ValueError:
        raise ValueError(
            "Enter a valid company website URL."
        )

    if (
        parsed.scheme.lower() not in {
            "http",
            "https",
        }
        or not hostname
        or parsed.username
        or parsed.password
    ):
        raise ValueError(
            "Enter a valid HTTP or HTTPS company website URL."
        )

    if any(
        character.isspace()
        for character in value
    ):
        raise ValueError(
            "Company website URL cannot contain spaces."
        )

    return value

def utcnow():
    return datetime.utcnow()


def valid_email(email):
    if not email:
        return False

    email = email.strip()

    return (
        "@" in email
        and "." in email.split("@")[-1]
    )


def generate_token():
    return secrets.token_urlsafe(32)


@advertiser_auth_bp.route(
    "/register",
    methods=["POST"],
)
def register():

    data = request.get_json(
        silent=True
    ) or {}

    email = (
        data.get("email")
        or ""
    ).strip().lower()

    password = data.get("password") or ""

    if not valid_email(email):
        return jsonify({
            "error": "A valid email address is required.",
        }), 400

    if len(password) < 8:
        return jsonify({
            "error": "Password must be at least 8 characters.",
        }), 400

    existing = AdvertiserUser.query.filter_by(
        email=email
    ).first()

    if existing:
        return jsonify({
            "error": "An account with this email already exists.",
        }), 409

    user = AdvertiserUser(
        email=email,
        company_name=None,
        is_email_verified=False,
    )

    user.set_password(password)

    # Generate a brand-new verification token
    user.email_verification_token = generate_token()

    # Verification token valid for 15 minutes
    user.email_verification_expires_at = (
        utcnow() + timedelta(minutes=15)
    )

    db.session.add(user)
    db.session.commit()

    email_result = send_verification_email(user)

    if email_result and email_result.get("success"):

        user.email_verification_sent_at = utcnow()
        db.session.commit()
    
    else:
        current_app.logger.error(
            "Failed to send advertiser verification email to %s",
            user.email,
        )

    return jsonify({
        "success": True,
        "message": (
            "Account created. "
            "Please check your email to verify your account."
        ),
    }), 201


# =========================================================
# VERIFY EMAIL
# =========================================================

@advertiser_auth_bp.route(
    "/verify-email/<token>",
    methods=["GET"],
)
def verify_email(token):

    token = (token or "").strip()

    if not token:
        return jsonify({
            "success": False,
            "error": "Verification token is required.",
        }), 400

    user = AdvertiserUser.query.filter_by(
        email_verification_token=token
    ).first()

    if not user:
        return jsonify({
            "success": False,
            "error": "Invalid verification link.",
        }), 400

    if user.is_email_verified:
        return jsonify({
            "success": True,
            "message": "Email is already verified.",
        }), 200

    if not user.email_verification_expires_at:
        return jsonify({
            "success": False,
            "error": "Verification link has expired.",
        }), 400

    if user.email_verification_expires_at < utcnow():
        return jsonify({
            "success": False,
            "error": "Verification link has expired.",
        }), 400

    # Verify account
    user.is_email_verified = True

    # Make token one-time use
    user.email_verification_token = None
    user.email_verification_expires_at = None

    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Email verified successfully.",
    }), 200


# =========================================================
# RESEND VERIFICATION
# =========================================================

@advertiser_auth_bp.route(
    "/resend-verification",
    methods=["POST"],
)
def resend_verification():

    data = request.get_json(
        silent=True
    ) or {}

    email = (
        data.get("email")
        or ""
    ).strip().lower()

    user = AdvertiserUser.query.filter_by(
        email=email
    ).first()

    if not user:
        return jsonify({
            "success": True,
            "message": (
                "If an account exists for that email, "
                "a verification email has been sent."
            ),
        }), 200

    if user.is_email_verified:
        return jsonify({
            "success": True,
            "message": "Email is already verified.",
        }), 200

    now = utcnow()

    if user.email_verification_sent_at:
    
        elapsed = (
            now - user.email_verification_sent_at
        ).total_seconds()
    
        if elapsed < 60:
    
            remaining = max(
                1,
                int(60 - elapsed)
            )
    
            return jsonify({
                "success": False,
                "error": (
                    "Please wait before requesting "
                    "another verification email."
                ),
                "retry_after": remaining,
            }), 429
    
    
    user.email_verification_token = generate_token()
    
    user.email_verification_expires_at = (
        now + timedelta(minutes=15)
    )
    
    db.session.commit()
    
    email_result = send_verification_email(user)
    
    if not email_result or not email_result.get("success"):
    
        current_app.logger.error(
            "Failed to resend advertiser verification email to %s",
            user.email,
        )
    
        return jsonify({
            "success": False,
            "error": "Unable to send verification email.",
        }), 500
    
    
    user.email_verification_sent_at = utcnow()
    
    db.session.commit()
    
    return jsonify({
        "success": True,
        "message": "Verification email sent.",
    }), 200


# =========================================================
# LOGIN
# =========================================================

@advertiser_auth_bp.route(
    "/login",
    methods=["POST"],
)
def login():

    data = request.get_json(
        silent=True
    ) or {}

    email = (
        data.get("email")
        or ""
    ).strip().lower()

    password = data.get("password") or ""

    user = AdvertiserUser.query.filter_by(
        email=email
    ).first()

    if not user:
        return jsonify({
            "error": "Invalid credentials.",
        }), 401

    if not user.password_hash:
        return jsonify({
            "error": (
                "This account uses Google login. "
                "Continue with Google."
            ),
        }), 400

    if not user.check_password(password):
        return jsonify({
            "error": "Invalid credentials.",
        }), 401

    if not user.is_active:
        return jsonify({
            "error": "Account is disabled.",
        }), 403

    if not user.is_email_verified:
        return jsonify({
            "error": "Please verify your email first.",
            "email_verified": False,
        }), 403

    access_token = generate_advertiser_jwt(user)
    refresh_token = generate_advertiser_refresh_jwt(user)

    return jsonify({
        "success": True,
        "access_token": access_token,
        "refresh_token": refresh_token,
        "user": user.to_dict(),
    }), 200


# =========================================================
# FORGOT PASSWORD
# =========================================================

@advertiser_auth_bp.route(
    "/forgot-password",
    methods=["POST"],
)
def forgot_password():

    data = request.get_json(
        silent=True
    ) or {}

    email = (
        data.get("email")
        or ""
    ).strip().lower()

    user = AdvertiserUser.query.filter_by(
        email=email
    ).first()

    if user and user.password_hash:

        user.password_reset_token = generate_token()

        user.password_reset_expires_at = (
            utcnow() + timedelta(minutes=30)
        )

        db.session.commit()

        email_result = send_password_reset_email(user)

        if not email_result or not email_result.get("success"):
            current_app.logger.error(
                "Failed to send password reset email to %s",
                user.email,
            )

    # Always return the same response.
    return jsonify({
        "success": True,
        "message": (
            "If an account exists for that email, "
            "a password reset link has been sent."
        ),
    })


# =========================================================
# RESET PASSWORD
# =========================================================

@advertiser_auth_bp.route(
    "/reset-password",
    methods=["POST"],
)
def reset_password():

    data = request.get_json(
        silent=True
    ) or {}

    token = (
        data.get("token")
        or ""
    ).strip()

    new_password = (
        data.get("password")
        or ""
    )

    if len(new_password) < 8:
        return jsonify({
            "error": "Password must be at least 8 characters.",
        }), 400

    user = AdvertiserUser.query.filter_by(
        password_reset_token=token
    ).first()

    if not user:
        return jsonify({
            "error": "Invalid or expired reset link.",
        }), 400

    if (
        not user.password_reset_expires_at
        or user.password_reset_expires_at < utcnow()
    ):
        return jsonify({
            "error": "Invalid or expired reset link.",
        }), 400

    user.set_password(new_password)

    # One-time-use token
    user.password_reset_token = None
    user.password_reset_expires_at = None

    # Invalidate existing sessions
    user.token_version += 1

    db.session.commit()

    return jsonify({
        "success": True,
        "message": (
            "Password reset successfully. "
            "Please log in again."
        ),
    })


@advertiser_auth_bp.route(
    "/google",
    methods=["POST"],
)
def google_login():

    data = request.get_json(silent=True) or {}

    code = (data.get("code") or "").strip()

    if not code:
        return jsonify({
            "error": "Google authorization code is required.",
        }), 400

    client_id = current_app.config.get("GOOGLE_CLIENT_ID")
    client_secret = current_app.config.get("GOOGLE_CLIENT_SECRET")

    if not client_id or not client_secret:
        current_app.logger.error(
            "Google OAuth client credentials are not configured."
        )

        return jsonify({
            "error": "Google login is not configured.",
        }), 500

    # Exchange authorization code for Google tokens.
    token_data = urllib.parse.urlencode({
        "code": code,
        "client_id": client_id,
        "client_secret": client_secret,
        "redirect_uri": "postmessage",
        "grant_type": "authorization_code",
    }).encode("utf-8")

    token_request = urllib.request.Request(
        "https://oauth2.googleapis.com/token",
        data=token_data,
        headers={
            "Content-Type": "application/x-www-form-urlencoded",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(
            token_request,
            timeout=15,
        ) as response:
            google_tokens = json.loads(
                response.read().decode("utf-8")
            )

        google_id_token = google_tokens.get("id_token")

        if not google_id_token:
            raise ValueError("Google did not return an ID token.")

        google_user = id_token.verify_oauth2_token(
            google_id_token,
            google_requests.Request(),
            client_id,
        )

    except Exception:
        current_app.logger.exception(
            "Google authorization-code exchange failed."
        )

        return jsonify({
            "error": "Google sign-in could not be verified.",
        }), 401

    google_id = google_user.get("sub")
    email = (
        google_user.get("email")
        or ""
    ).strip().lower()

    email_verified = google_user.get(
        "email_verified",
        False,
    )

    if not google_id or not email:
        return jsonify({
            "error": "Google account information is incomplete.",
        }), 400

    if not email_verified:
        return jsonify({
            "error": "Your Google email is not verified.",
        }), 400

    # First try Google ID
    user = AdvertiserUser.query.filter_by(
        google_id=google_id
    ).first()

    # If Google ID isn't connected, try email
    if not user:
        user = AdvertiserUser.query.filter_by(
            email=email
        ).first()

    if user:
        # Connect Google to existing account
        if not user.google_id:
            user.google_id = google_id

        user.is_email_verified = True

    else:
        # Create new advertiser account
        user = AdvertiserUser(
            email=email,
            google_id=google_id,
            company_name=None,
            is_email_verified=True,
            password_hash=None,
        )

        db.session.add(user)

    db.session.commit()

    access_token = generate_advertiser_jwt(user)
    refresh_token = generate_advertiser_refresh_jwt(user)

    return jsonify({
        "success": True,
        "access_token": access_token,
        "refresh_token": refresh_token,
        "user": user.to_dict(),
    }), 200


# =========================================================
# REFRESH ACCESS TOKEN
# =========================================================

@advertiser_auth_bp.route(
    "/refresh",
    methods=["POST"],
)
@advertiser_refresh_required
def refresh():

    user = get_current_advertiser()

    if not user:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    access_token = generate_advertiser_jwt(user)

    return jsonify({
        "success": True,
        "access_token": access_token,
        "user": user.to_dict(),
    }), 200


# =========================================================
# LOGOUT
# =========================================================

@advertiser_auth_bp.route(
    "/logout",
    methods=["POST"],
)
@advertiser_jwt_required
def logout():

    user = get_current_advertiser()

    if not user:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    user.token_version += 1

    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Logged out successfully.",
    }), 200


# =========================================================
# CURRENT USER
# =========================================================

@advertiser_auth_bp.route(
    "/me",
    methods=["GET"],
)
@advertiser_jwt_required
def me():

    user = get_current_advertiser()

    return jsonify({
        "success": True,
        "user": user.to_dict(),
    })

@advertiser_auth_bp.route(
    "/company",
    methods=["PATCH"],
)
@advertiser_jwt_required
def update_company():

    user = get_current_advertiser()

    if not user:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    data = request.get_json(
        silent=True
    ) or {}

    company_name = (
        data.get("company_name") or ""
    ).strip()

    contact_name = (
        data.get("contact_name") or ""
    ).strip()

    phone = (
        data.get("phone") or ""
    ).strip()

    currency = (
        data.get("currency") or ""
    ).strip().upper()

    try:
        profile_url = validate_profile_url(
            data.get("profile_url")
        )
    except ValueError as exc:
        return jsonify({
            "success": False,
            "error": str(exc),
        }), 400

    if not company_name:
        return jsonify({
            "success": False,
            "error": "Company name is required.",
        }), 400

    if len(company_name) > 255:
        return jsonify({
            "success": False,
            "error": "Company name is too long.",
        }), 400

    if not contact_name:
        return jsonify({
            "success": False,
            "error": "Contact name is required.",
        }), 400

    if len(contact_name) > 200:
        return jsonify({
            "success": False,
            "error": "Contact name is too long.",
        }), 400

    if len(phone) > 50:
        return jsonify({
            "success": False,
            "error": "Phone number is too long.",
        }), 400

    allowed_currencies = {
        "NGN",
        "USD",
        "EUR",
        "GBP",
    }

    if currency not in allowed_currencies:
        return jsonify({
            "success": False,
            "error": "Invalid currency selected.",
        }), 400

    try:
        user.company_name = company_name
        user.contact_name = contact_name
        user.phone = phone
        user.currency = currency
        user.profile_url = profile_url

        db.session.commit()

        return jsonify({
            "success": True,
            "user": user.to_dict(),
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        current_app.logger.exception(
            "Failed to update advertiser company profile."
        )

        return jsonify({
            "success": False,
            "error": "Unable to save company information.",
        }), 500

@advertiser_auth_bp.route(
    "/company/profile-image/initialize",
    methods=["POST"],
)
@advertiser_jwt_required
def initialize_company_profile_image():

    advertiser = get_current_advertiser()

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Unauthorized.",
        }), 401

    data = request.get_json(
        silent=True
    ) or {}

    content_type = (
        data.get("content_type") or ""
    ).split(";", 1)[0].strip().lower()

    try:
        size = int(data.get("size"))
    except (
        TypeError,
        ValueError,
    ):
        return jsonify({
            "success": False,
            "error": "Invalid image size.",
        }), 400

    if content_type not in PROFILE_IMAGE_TYPES:
        return jsonify({
            "success": False,
            "error": (
                "Upload a JPEG, PNG, or WebP image."
            ),
        }), 400

    if size <= 0 or size > PROFILE_IMAGE_MAX_SIZE:
        return jsonify({
            "success": False,
            "error": (
                "Company profile images must be "
                "smaller than or equal to 5 MB."
            ),
        }), 400

    try:
        from app.services.r2 import (
            initialize_ad_upload,
        )

        result = initialize_ad_upload(
            advertiser_id=advertiser.id,
            request_id=None,
            content_type=content_type,
            size=size,
        )

        # The existing R2 service must return a unique
        # media/object identifier and a valid upload URL.
        upload_id = str(uuid.uuid4())

        multipart_id = (
            result.get("multipart_upload_id")
            or result.get("upload_id")
        )

        part_size = (
            result.get("multipart_part_size")
            or result.get("part_size")
            or 0
        )

        upload_record = AdvertiserProfileUpload(
            upload_id=upload_id,
            advertiser_id=advertiser.id,
            object_key=result["object_key"],
            original_url=result.get("original_url"),
            content_type=content_type,
            size=size,
            multipart_upload_id=multipart_id,
            multipart_part_size=part_size,
            status="initialized",
        )

        db.session.add(upload_record)
        db.session.commit()

        return jsonify({
            "success": True,
            "upload_id": upload_id,
            "upload": result,
        }), 201

    except Exception:
        db.session.rollback()

        current_app.logger.exception(
            "Failed to initialize company profile image upload."
        )

        return jsonify({
            "success": False,
            "error": (
                "Unable to initialize profile image upload."
            ),
        }), 500

@advertiser_auth_bp.route(
    "/company/profile-image/complete",
    methods=["POST"],
)
@advertiser_jwt_required
def complete_company_profile_image():

    advertiser = get_current_advertiser()

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Unauthorized.",
        }), 401

    data = request.get_json(
        silent=True
    ) or {}

    upload_id = (
        data.get("upload_id") or ""
    ).strip()

    if not upload_id:
        return jsonify({
            "success": False,
            "error": "Upload ID is required.",
        }), 400

    upload_record = (
        AdvertiserProfileUpload.query
        .filter_by(
            upload_id=upload_id,
            advertiser_id=advertiser.id,
        )
        .with_for_update()
        .first()
    )

    if not upload_record:
        return jsonify({
            "success": False,
            "error": "Profile image upload not found.",
        }), 404

    if upload_record.status == "completed":
        return jsonify({
            "success": True,
            "profile_image_url": (
                advertiser.profile_image_url
            ),
        }), 200

    if upload_record.status != "initialized":
        return jsonify({
            "success": False,
            "error": "This upload cannot be completed.",
        }), 400

    parts = data.get("parts") or []

    try:
        from app.services.r2 import (
            verify_uploaded_object,
            complete_multipart_upload,
        )

        if upload_record.multipart_upload_id:
            if not isinstance(parts, list) or not parts:
                return jsonify({
                    "success": False,
                    "error": (
                        "Multipart upload parts are required."
                    ),
                }), 400

            complete_multipart_upload(
                object_key=upload_record.object_key,
                upload_id=(
                    upload_record.multipart_upload_id
                ),
                parts=parts,
            )

        verification = verify_uploaded_object(
            object_key=upload_record.object_key,
            expected_size=upload_record.size,
            expected_content_type=(
                upload_record.content_type
            ),
        )

        if not verification.get("exists"):
            return jsonify({
                "success": False,
                "error": (
                    "Uploaded profile image could not be verified."
                ),
            }), 400

        # The profile image is not sent through campaign
        # creative processing or moderation.
        #
        # Only associate the object with the account after
        # storage verification succeeds.

        advertiser.profile_image_url = (
            upload_record.original_url
        )

        advertiser.profile_image_key = (
            upload_record.object_key
        )

        upload_record.status = "completed"

        db.session.commit()

        return jsonify({
            "success": True,
            "profile_image_url": (
                advertiser.profile_image_url
            ),
        }), 200

    except (
        ConnectionClosedError,
        ConnectTimeoutError,
        EndpointConnectionError,
        ReadTimeoutError,
    ):
        db.session.rollback()

        current_app.logger.exception(
            "Temporary R2 connection failure while "
            "verifying company profile image."
        )

        return jsonify({
            "success": False,
            "error": (
                "Image storage is temporarily unavailable. "
                "Please retry completing the upload."
            ),
            "retryable": True,
        }), 503

    except Exception:
        db.session.rollback()

        current_app.logger.exception(
            "Failed to complete company profile image upload."
        )

        return jsonify({
            "success": False,
            "error": (
                "Unable to save the company profile image."
            ),
        }), 500

@advertiser_auth_bp.route(
    "/company/profile-image",
    methods=["DELETE"],
)
@advertiser_jwt_required
def delete_company_profile_image():

    advertiser = get_current_advertiser()

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Unauthorized.",
        }), 401

    try:
        advertiser.profile_image_url = None
        advertiser.profile_image_key = None

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Company profile image removed.",
            "user": advertiser.to_dict(),
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        current_app.logger.exception(
            "Failed to remove company profile image."
        )

        return jsonify({
            "success": False,
            "error": "Unable to remove company profile image.",
        }), 500
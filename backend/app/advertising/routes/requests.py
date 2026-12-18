# app/advertising/routes/requests.py

from datetime import datetime

import secrets

from flask import (
    Blueprint,
    request,
    jsonify,
    current_app,
)

from sqlalchemy.exc import SQLAlchemyError

from ...extensions import db

from ...models import (
    AdvertisingRequest,
    AdvertisingMedia,
    AdvertisingCampaign,
)

from ...auth.advertiser_jwt import (
    advertiser_jwt_required,
    get_current_advertiser,
)

from ..services.moderation import run_ad_check


advertising_requests_bp = Blueprint(
    "advertising_requests",
    __name__,
    url_prefix="/requests",
)


def utcnow():
    return datetime.utcnow()


def generate_public_token():
    """
    Generate a non-guessable public token.

    This token can be safely exposed to the advertiser
    for viewing their campaign/request without exposing
    the database ID as the public identifier.
    """
    return secrets.token_urlsafe(32)


def get_request(request_id):
    return AdvertisingRequest.query.filter_by(
        id=request_id
    ).first()


def get_advertiser_request(request_id, advertiser_id):
    """
    Return a request only if it belongs to the
    currently authenticated advertiser.
    """
    return (
        AdvertisingRequest.query
        .filter_by(
            id=request_id,
            advertiser_user_id=advertiser_id,
        )
        .first()
    )


def serialize_request(ad_request):
    return {
        "success": True,

        "id": ad_request.id,

        "public_token": ad_request.public_token,

        "advertiser_user_id": (
            ad_request.advertiser_user_id
        ),

        "company_name": ad_request.company_name,

        "contact_name": ad_request.contact_name,

        "email": ad_request.email,

        "phone": ad_request.phone,

        "advertising_goal": (
            ad_request.advertising_goal
        ),

        "message": ad_request.message,

        "source": ad_request.source,

        "status": ad_request.status,

        "moderation_status": (
            ad_request.moderation_status
        ),

        "moderation_reason": (
            ad_request.moderation_reason
        ),

        "moderation_provider": (
            ad_request.moderation_provider
        ),

        "moderation_score": (
            ad_request.moderation_score
        ),

        "moderated_at": (
            ad_request.moderated_at.isoformat()
            if ad_request.moderated_at
            else None
        ),

        "admin_notes": ad_request.admin_notes,

        "created_at": (
            ad_request.created_at.isoformat()
            if ad_request.created_at
            else None
        ),

        "updated_at": (
            ad_request.updated_at.isoformat()
            if ad_request.updated_at
            else None
        ),
    }


def serialize_campaign(campaign):
    if not campaign:
        return None

    return {
        "id": campaign.id,

        "request_id": campaign.request_id,

        "name": campaign.name,

        "description": campaign.description,

        "status": campaign.status,

        "budget": campaign.budget,

        "currency": campaign.currency,

        "start_date": (
            campaign.start_date.isoformat()
            if campaign.start_date
            else None
        ),

        "end_date": (
            campaign.end_date.isoformat()
            if campaign.end_date
            else None
        ),

        "impression_limit": (
            campaign.impression_limit
        ),

        "click_limit": (
            campaign.click_limit
        ),

        "impressions": campaign.impressions,

        "clicks": campaign.clicks,

        "created_at": (
            campaign.created_at.isoformat()
            if campaign.created_at
            else None
        ),
    }

@advertising_requests_bp.route(
    "",
    methods=["POST"],
)
@advertiser_jwt_required
def create_advertising_request():

    advertiser = get_current_advertiser()

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    if not advertiser.is_active:
        return jsonify({
            "success": False,
            "error": "Advertiser account is disabled.",
        }), 403

    # Company information must be completed first.
    if not advertiser.company_name:
        return jsonify({
            "success": False,
            "error": "Please complete your company information first.",
            "code": "COMPANY_PROFILE_REQUIRED",
        }), 400

    if not advertiser.contact_name:
        return jsonify({
            "success": False,
            "error": "Please complete your company information first.",
            "code": "COMPANY_PROFILE_REQUIRED",
        }), 400

    data = request.get_json(
        silent=True
    ) or {}

    advertising_goal = (
        data.get("advertising_goal")
        or ""
    ).strip()

    message = (
        data.get("message")
        or ""
    ).strip()

    if not message:
        return jsonify({
            "success": False,
            "error": "Campaign description is required.",
        }), 400

    try:

        public_token = generate_public_token()

        ad_request = AdvertisingRequest(
            public_token=public_token,

            source="public",

            advertiser_user_id=advertiser.id,

            # Snapshot advertiser information
            # at campaign creation time.
            company_name=advertiser.company_name,

            contact_name=advertiser.contact_name,

            email=advertiser.email,

            phone=advertiser.phone,

            advertising_goal=advertising_goal,

            message=message,

            status="pending",

            moderation_status="pending",
        )

        db.session.add(ad_request)

        db.session.commit()

        return jsonify({
            "success": True,

            "request_id": ad_request.id,

            "public_token": ad_request.public_token,

            "status": ad_request.status,

            "message": (
                "Advertising request created."
            ),

            "request": serialize_request(
                ad_request
            ),
        }), 201

    except SQLAlchemyError:

        db.session.rollback()

        current_app.logger.exception(
            "Failed to create advertising request"
        )

        return jsonify({
            "success": False,
            "error": (
                "Could not create advertising request."
            ),
        }), 500

@advertising_requests_bp.route(
    "/<int:request_id>/check",
    methods=["POST"],
)
@advertiser_jwt_required
def check_advertisement(request_id):

    advertiser = get_current_advertiser()

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    ad_request = get_advertiser_request(
        request_id,
        advertiser.id,
    )

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Advertising request not found.",
        }), 404

    media = (
        AdvertisingMedia.query
        .filter_by(
            request_id=ad_request.id
        )
        .order_by(
            AdvertisingMedia.id.desc()
        )
        .first()
    )

    if not media:
        return jsonify({
            "success": False,
            "error": (
                "Please upload an advertisement first."
            ),
        }), 400

    if media.status != "ready":
        return jsonify({
            "success": False,
            "error": (
                "Advertisement upload is not ready."
            ),
            "status": media.status,
        }), 400

    if media.moderation_status == "approved":

        return jsonify({
            "success": True,
            "approved": True,
            "moderation_status": "approved",
            "can_pay": True,
            "request": serialize_request(
                ad_request
            ),
        })

    try:

        result = run_ad_check(
            ad_request=ad_request,
            media=media,
        )

        moderation_status = (
            result.get("status")
            or "review_required"
        )

        reason = result.get("reason")

        if moderation_status not in {
            "approved",
            "rejected",
            "review_required",
        }:
            moderation_status = (
                "review_required"
            )

            reason = (
                "The advertisement could not "
                "be automatically verified."
            )

        media.moderation_status = (
            moderation_status
        )

        media.moderation_reason = reason

        ad_request.moderation_status = (
            moderation_status
        )

        ad_request.moderation_reason = reason

        ad_request.moderation_provider = (
            result.get("provider")
        )

        ad_request.moderation_score = (
            result.get("score")
        )

        ad_request.moderated_at = utcnow()

        if moderation_status == "approved":

            ad_request.status = (
                "approved_for_payment"
            )

        elif moderation_status == "rejected":

            ad_request.status = "rejected"

        else:

            ad_request.status = (
                "review_required"
            )

        db.session.commit()

        return jsonify({
            "success": True,

            "approved": (
                moderation_status == "approved"
            ),

            "moderation_status": (
                moderation_status
            ),

            "reason": reason,

            "can_pay": (
                moderation_status == "approved"
            ),

            "request": serialize_request(
                ad_request
            ),
        })

    except Exception:

        db.session.rollback()

        current_app.logger.exception(
            "Advertising moderation failed"
        )

        return jsonify({
            "success": False,
            "error": (
                "Advertisement check failed."
            ),
        }), 500


# =========================================================
# PREVIEW
# =========================================================

@advertising_requests_bp.route(
    "/<int:request_id>/preview",
    methods=["GET"],
)
@advertiser_jwt_required
def advertising_preview(request_id):

    advertiser = get_current_advertiser()

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    ad_request = get_advertiser_request(
        request_id,
        advertiser.id,
    )

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Advertising request not found.",
        }), 404

    campaign = (
        AdvertisingCampaign.query
        .filter_by(
            request_id=ad_request.id
        )
        .first()
    )

    media = (
        AdvertisingMedia.query
        .filter_by(
            request_id=ad_request.id
        )
        .order_by(
            AdvertisingMedia.id.desc()
        )
        .first()
    )

    can_pay = (
        ad_request.status
        == "approved_for_payment"
        and media is not None
        and media.status == "ready"
        and media.moderation_status
        == "approved"
    )

    return jsonify({
        "success": True,

        "can_pay": can_pay,

        "request": serialize_request(
            ad_request
        ),

        "media": (
            {
                "media_id": media.media_id,

                "url": media.original_url,

                "thumbnail_url": (
                    media.thumbnail_url
                ),

                "media_type": media.media_type,

                "content_type": (
                    media.content_type
                ),

                "width": media.width,

                "height": media.height,

                "duration": media.duration,

                "status": media.status,

                "moderation_status": (
                    media.moderation_status
                ),
            }
            if media
            else None
        ),

        "campaign": serialize_campaign(
            campaign
        ),
    })
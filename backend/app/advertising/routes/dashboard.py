from decimal import Decimal

from flask import (
    Blueprint,
    jsonify,
    current_app,
)
from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError
from app.services.currency import (
    convert_amount_with_fallback,
)

from ...extensions import db
from ...models import (
    AdvertiserUser,
    AdvertisingRequest,
    AdvertisingCampaign,
    AdvertisingPayment,
    AdvertisingMedia,
    CampaignMedia,
    AdvertisingCampaignTarget,
    AdvertisingCampaignAudience,
)

from .auth import (
    advertiser_jwt_required,
    get_current_advertiser,
)


advertising_dashboard_bp = Blueprint(
    "advertising_dashboard",
    __name__,
    url_prefix="/dashboard",
)

CURRENCIES = {
    "NGN": {
        "code": "NGN",
        "name": "Nigerian Naira",
        "symbol": "₦",
    },
    "USD": {
        "code": "USD",
        "name": "US Dollar",
        "symbol": "$",
    },
    "EUR": {
        "code": "EUR",
        "name": "Euro",
        "symbol": "€",
    },
    "GBP": {
        "code": "GBP",
        "name": "British Pound",
        "symbol": "£",
    },
}


def serialize_decimal(value):
    if value is None:
        return 0
    return float(value)


def serialize_request(ad_request):
    campaign = ad_request.campaign

    return {
        "id": ad_request.id,
        "public_token": ad_request.public_token,

        "company_name": ad_request.company_name,
        "contact_name": ad_request.contact_name,
        "email": ad_request.email,
        "phone": ad_request.phone,

        "advertising_goal": ad_request.advertising_goal,
        "message": ad_request.message,

        "source": ad_request.source,

        "status": ad_request.status,
        "moderation_status": ad_request.moderation_status,
        "moderation_reason": ad_request.moderation_reason,
        "moderation_provider": ad_request.moderation_provider,
        "moderation_score": ad_request.moderation_score,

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

        "campaign_id": (
            campaign.id
            if campaign
            else None
        ),

        "campaign_status": (
            campaign.status
            if campaign
            else None
        ),
    }


def serialize_campaign(campaign):
    return {
        "id": campaign.id,
        "request_id": campaign.request_id,

        "name": campaign.name,
        "description": campaign.description,

        "status": campaign.status,

        "budget": serialize_decimal(
            campaign.budget
        ),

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

        "impression_limit": campaign.impression_limit,
        "click_limit": campaign.click_limit,

        "impressions": campaign.impressions,
        "clicks": campaign.clicks,

        "is_active": campaign.is_active(),

        "targets": [
            {
                "id": target.id,
                "platform": target.platform,
                "placement": target.placement,
                "price": serialize_decimal(
                    target.price
                ),
                "currency": target.currency,
            }
            for target in campaign.targets
        ],

        "created_at": (
            campaign.created_at.isoformat()
            if campaign.created_at
            else None
        ),

        "updated_at": (
            campaign.updated_at.isoformat()
            if campaign.updated_at
            else None
        ),
    }


def serialize_payment(payment):
    campaign = payment.campaign

    return {
        "id": payment.id,

        "request_id": payment.request_id,
        "campaign_name": (
            campaign.name
            if campaign
            else None
        ),
        "campaign_id": payment.campaign_id,

        "provider": payment.provider,
        "reference": payment.reference,

        "provider_transaction_id": (
            payment.provider_transaction_id
        ),

        "amount": serialize_decimal(
            payment.amount
        ),

        "currency": payment.currency,

        "status": payment.status,

        "paid_at": (
            payment.paid_at.isoformat()
            if payment.paid_at
            else None
        ),

        "created_at": (
            payment.created_at.isoformat()
            if payment.created_at
            else None
        ),

        "updated_at": (
            payment.updated_at.isoformat()
            if payment.updated_at
            else None
        ),
    }


def serialize_media(media):
    campaign_links = (
        CampaignMedia.query
        .filter_by(media_id=media.id)
        .all()
    )

    campaigns = [
        link.campaign
        for link in campaign_links
        if link.campaign
    ]

    return {
        "id": media.id,
        "media_id": media.media_id,

        "name": media.name,

        "object_key": media.object_key,

        "original_url": media.original_url,
        "thumbnail_key": media.thumbnail_key,
        "thumbnail_url": media.thumbnail_url,

        "media_type": media.media_type,
        "content_type": media.content_type,

        "size": media.size,

        "width": media.width,
        "height": media.height,
        "duration": media.duration,

        "status": media.status,

        "moderation_status": media.moderation_status,
        "moderation_reason": media.moderation_reason,
        "moderation_provider": media.moderation_provider,
        "moderation_score": media.moderation_score,

        "moderated_at": (
            media.moderated_at.isoformat()
            if media.moderated_at
            else None
        ),

        "request_id": media.request_id,

        "campaign_id": (
            campaigns[0].id
            if campaigns
            else None
        ),

        "campaign_name": (
            campaigns[0].name
            if campaigns
            else None
        ),

        "campaigns": [
            {
                "id": campaign.id,
                "name": campaign.name,
                "status": campaign.status,
            }
            for campaign in campaigns
        ],

        "is_approved": media.is_approved(),

        "created_at": (
            media.created_at.isoformat()
            if media.created_at
            else None
        ),

        "updated_at": (
            media.updated_at.isoformat()
            if media.updated_at
            else None
        ),
    }


# ---------------------------------------------------------
# DASHBOARD
# ---------------------------------------------------------

@advertising_dashboard_bp.route(
    "",
    methods=["GET"],
)
@advertiser_jwt_required
def dashboard():

    user = get_current_advertiser()

    if not user:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    currency_code = (
        user.currency
        or "NGN"
    ).upper()

    if currency_code not in CURRENCIES:
        currency_code = "NGN"

    currency = CURRENCIES[currency_code]

    requests = (
        AdvertisingRequest.query
        .filter(
            AdvertisingRequest.advertiser_user_id == user.id
        )
        .order_by(
            AdvertisingRequest.created_at.desc()
        )
        .all()
    )

    request_ids = [
        ad_request.id
        for ad_request in requests
    ]

    campaigns = []

    if request_ids:
        campaigns = (
            AdvertisingCampaign.query
            .filter(
                AdvertisingCampaign.request_id.in_(
                    request_ids
                )
            )
            .order_by(
                AdvertisingCampaign.created_at.desc()
            )
            .all()
        )

    payments = []

    if request_ids:
        payments = (
            AdvertisingPayment.query
            .filter(
                AdvertisingPayment.request_id.in_(
                    request_ids
                )
            )
            .order_by(
                AdvertisingPayment.created_at.desc()
            )
            .all()
        )

    # ---------------------------------------------------------
    # ADVERTISER MEDIA LIBRARY
    # ---------------------------------------------------------
    
    media = (
        AdvertisingMedia.query
        .filter(
            AdvertisingMedia.advertiser_id == user.id
        )
        .order_by(
            AdvertisingMedia.created_at.desc()
        )
        .all()
    )

    campaign_count = len(campaigns)

    active_campaign_count = sum(
        1
        for campaign in campaigns
        if campaign.is_active()
    )
 
    total_budget = Decimal("0")
    budget_conversion_fallback = False

    for campaign in campaigns:

        if campaign.budget is None:
            continue

        campaign_currency = (
            campaign.currency or "NGN"
        ).upper()

        try:
            original_budget = Decimal(
                str(campaign.budget)
            )

            if campaign_currency == currency_code:

                converted_budget = original_budget

            else:

                conversion = convert_amount_with_fallback(
                    original_budget,
                    campaign_currency,
                    currency_code,
                )

                converted_budget = Decimal(
                    str(conversion["amount"])
                )

                if conversion.get("fallback"):
                    budget_conversion_fallback = True

            total_budget += converted_budget

        except Exception:

            budget_conversion_fallback = True

            current_app.logger.exception(
                "Failed to convert campaign budget | "
                "campaign_id=%s original_amount=%s "
                "original_currency=%s target_currency=%s",
                campaign.id,
                campaign.budget,
                campaign_currency,
                currency_code,
            )

    total_spent = Decimal("0")
    spent_conversion_fallback = False

    successful_payments = [
        payment
        for payment in payments
        if payment.status == "successful"
    ]

    for payment in successful_payments:

        if payment.amount is None:
            continue

        payment_currency = (
            payment.currency or "NGN"
        ).upper()

        try:
            original_amount = Decimal(
                str(payment.amount)
            )

            if payment_currency == currency_code:

                converted_amount = original_amount

            else:

                conversion = convert_amount_with_fallback(
                    original_amount,
                    payment_currency,
                    currency_code,
                )

                converted_amount = Decimal(
                    str(conversion["amount"])
                )

                if conversion.get("fallback"):
                    spent_conversion_fallback = True

            total_spent += converted_amount

        except Exception:

            spent_conversion_fallback = True

            current_app.logger.exception(
                "Failed to convert payment amount | "
                "payment_id=%s original_amount=%s "
                "original_currency=%s target_currency=%s",
                payment.id,
                payment.amount,
                payment_currency,
                currency_code,
            )

    total_impressions = sum(
        campaign.impressions or 0
        for campaign in campaigns
    )

    total_clicks = sum(
        campaign.clicks or 0
        for campaign in campaigns
    )

    request_statuses = {}

    for ad_request in requests:
        status = ad_request.status

        request_statuses[status] = (
            request_statuses.get(status, 0) + 1
        )

    payment_statuses = {}

    for payment in payments:
        status = payment.status

        payment_statuses[status] = (
            payment_statuses.get(status, 0) + 1
        )

    return jsonify({
        "success": True,

        "user": user.to_dict(),

        "currency": currency,

        "currency_options": list(
            CURRENCIES.values()
        ),

        "stats": {
            "campaigns": campaign_count,

            "active_campaigns": (
                active_campaign_count
            ),

            "total_budget": float(
                total_budget
            ),

            "budget_currency": currency_code,

            "budget_conversion_fallback": (
                budget_conversion_fallback
            ),

            "total_spent": float(
                total_spent
            ),

            "payments": len(payments),

            "successful_payments": len(
                successful_payments
            ),

            "impressions": total_impressions,

            "clicks": total_clicks,
        },

        "counts": {
            "requests": len(requests),
            "campaigns": campaign_count,
            "active_campaigns": active_campaign_count,
            "payments": len(payments),
            "media": len(media),
        },

        "request_statuses": request_statuses,

        "payment_statuses": payment_statuses,

        "requests": [
            serialize_request(ad_request)
            for ad_request in requests
        ],

        "campaigns": [
            serialize_campaign(campaign)
            for campaign in campaigns
        ],

        "payments": [
            serialize_payment(payment)
            for payment in payments
        ],

        "media": [
            serialize_media(item)
            for item in media
        ],
    }), 200

@advertising_dashboard_bp.route(
    "/campaigns/<int:campaign_id>",
    methods=["GET"],
)
@advertiser_jwt_required
def get_campaign(campaign_id):
    user = get_current_advertiser()

    if not user:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    campaign = (
        AdvertisingCampaign.query
        .join(
            AdvertisingRequest,
            AdvertisingCampaign.request_id
            == AdvertisingRequest.id,
        )
        .filter(
            AdvertisingCampaign.id == campaign_id,
            AdvertisingRequest.advertiser_user_id == user.id,
        )
        .first()
    )

    if not campaign:
        return jsonify({
            "success": False,
            "error": "Campaign not found.",
        }), 404

    ad_request = campaign.request

    media = (
        AdvertisingMedia.query
        .filter_by(
            request_id=ad_request.id,
        )
        .order_by(
            AdvertisingMedia.created_at.desc()
        )
        .all()
    )

    payments = (
        AdvertisingPayment.query
        .filter_by(
            campaign_id=campaign.id,
        )
        .order_by(
            AdvertisingPayment.created_at.desc()
        )
        .all()
    )

    return jsonify({
        "success": True,

        "campaign": serialize_campaign(
            campaign
        ),

        "request": serialize_request(
            ad_request
        ),

        "media": [
            serialize_media(item)
            for item in media
        ],

        "payments": [
            serialize_payment(payment)
            for payment in payments
        ],
    }), 200

@advertising_dashboard_bp.route(
    "/campaigns/<int:campaign_id>",
    methods=["DELETE"],
)
@advertiser_jwt_required
def delete_campaign(campaign_id):
    user = get_current_advertiser()

    if not user:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    campaign = (
        AdvertisingCampaign.query
        .join(
            AdvertisingRequest,
            AdvertisingCampaign.request_id
            == AdvertisingRequest.id,
        )
        .filter(
            AdvertisingCampaign.id == campaign_id,
            AdvertisingRequest.advertiser_user_id == user.id,
        )
        .first()
    )

    if not campaign:
        return jsonify({
            "success": False,
            "error": "Campaign not found.",
        }), 404

    if campaign.status != "draft":
        return jsonify({
            "success": False,
            "error": (
                "Only draft campaigns can be permanently "
                "deleted. Submitted or active campaigns "
                "must be cancelled instead."
            ),
            "code": "CAMPAIGN_NOT_DELETABLE",
        }), 400

    ad_request = campaign.request

    successful_payment = (
        AdvertisingPayment.query
        .filter(
            AdvertisingPayment.campaign_id == campaign.id,
            AdvertisingPayment.status == "successful",
        )
        .first()
    )

    if successful_payment:
        return jsonify({
            "success": False,
            "error": (
                "This campaign has a successful payment "
                "and cannot be permanently deleted."
            ),
            "code": "CAMPAIGN_HAS_PAYMENT",
        }), 400

    try:
        AdvertisingCampaignTarget.query.filter_by(
            campaign_id=campaign.id
        ).delete(
            synchronize_session=False
        )

        AdvertisingCampaignAudience.query.filter_by(
            campaign_id=campaign.id
        ).delete(
            synchronize_session=False
        )
  
        CampaignMedia.query.filter_by(
            campaign_id=campaign.id
        ).delete(
            synchronize_session=False
        )
  
        AdvertisingPayment.query.filter_by(
            campaign_id=campaign.id
        ).delete(
            synchronize_session=False
        )
  
        db.session.delete(campaign)
        db.session.delete(ad_request)

        db.session.commit()

        current_app.logger.info(
            "Advertising campaign deleted | "
            "campaign_id=%s request_id=%s advertiser_id=%s",
            campaign_id,
            ad_request.id,
            user.id,
        )

        return jsonify({
            "success": True,
            "message": "Campaign deleted successfully.",
            "campaign_id": campaign_id,
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        current_app.logger.exception(
            "Failed to delete advertising campaign | "
            "campaign_id=%s",
            campaign_id,
        )

        return jsonify({
            "success": False,
            "error": (
                "Could not delete the campaign. "
                "Please try again."
            ),
        }), 500
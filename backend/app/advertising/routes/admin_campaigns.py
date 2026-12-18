from flask import Blueprint, request, jsonify, current_app
from sqlalchemy.exc import SQLAlchemyError

from app.extensions import db

from app.advertising.services.campaign_submission import (
    activate_campaign,
)
from app.advertising.services.campaigns import (
    create_campaign_request,
    update_campaign,
)

from app.auth.jwt import (
    jwt_required_custom,
    roles_required,
)
from decimal import Decimal

from app.models import (
    AdvertisingCampaignTarget,
    AdvertisingCampaignAudience,
    AdvertisingMedia,
    AdvertisingRequest,
    AdvertisingCampaign,
    CampaignMedia,
)

from app.advertising.services.campaigns import (
    get_minimum_campaign_budget,
)
from app.advertising.services.ad_cache import (
    invalidate_campaign_cache,
)

from app.advertising.services.catalog import (
    get_placement_price,
    get_placement_spec,
)

from app.services.currency import convert_amount_with_fallback


admin_campaigns_bp = Blueprint(
    "admin_campaigns",
    __name__,
    url_prefix="/admin/requests",
)

@admin_campaigns_bp.route(
    "/draft",
    methods=["POST"],
)
@jwt_required_custom
@roles_required("admin")
def create_admin_campaign_draft():

    data = request.get_json(
        silent=True
    ) or {}

    admin = getattr(
        request,
        "admin_user",
        None,
    )

    if not admin:
        return jsonify({
            "success": False,
            "error": "Admin account not found.",
        }), 401

    try:

        ad_request, campaign = (
            create_campaign_request(
                source="admin",

                admin=admin,

                company_name=data.get(
                    "company_name"
                ),

                contact_name=data.get(
                    "contact_name"
                ),

                email=data.get(
                    "email"
                ),

                phone=data.get(
                    "phone"
                ),

                name=data.get(
                    "name",
                    "Untitled Campaign",
                ),

                platform=data.get(
                    "platform"
                ),

                placement=data.get(
                    "placement"
                ),
            )
        )

    except ValueError as exc:

        return jsonify({
            "success": False,
            "error": str(exc),
        }), 400

    except SQLAlchemyError:

        db.session.rollback()

        current_app.logger.exception(
            "Failed to create admin campaign"
        )

        return jsonify({
            "success": False,
            "error": (
                "Could not create campaign."
            ),
        }), 500

    invalidate_campaign_cache(
        campaign_id=campaign.id,
    )

    return jsonify({
        "success": True,

        "message": "Admin campaign draft created.",

        "request": {
            **ad_request.to_dict(),

            "source": "admin",

            "requires_payment": False,
        },

        "campaign": campaign.to_dict(),

        "resume": {
            "step": campaign.creation_step,

            "completed_steps": (
                campaign.completed_steps or []
            ),

            "status": campaign.status,
        },
    }), 201

@admin_campaigns_bp.route(
    "/<int:request_id>/campaign",
    methods=["GET"],
)
@jwt_required_custom
@roles_required("admin")
def get_admin_campaign_details(request_id):

    admin = getattr(
        request,
        "admin_user",
        None,
    )

    if not admin:
        return jsonify({
            "success": False,
            "error": "Admin account not found.",
        }), 401

    ad_request = (
        AdvertisingRequest.query
        .filter_by(
            id=request_id,
            source="admin",
        )
        .first()
    )

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Admin campaign not found.",
        }), 404

    campaign = (
        AdvertisingCampaign.query
        .filter_by(
            request_id=ad_request.id,
        )
        .first()
    )

    if not campaign:
        return jsonify({
            "success": False,
            "error": "Campaign not found.",
        }), 404

    # Admin-created campaigns use NGN.
    account_currency = "NGN"

    budget_display = (
        float(campaign.budget)
        if campaign.budget is not None
        else None
    )

    budget_conversion_fallback = False

    targets = []

    for target in campaign.targets:

        try:
            base_price = get_placement_price(
                target.platform,
                target.placement,
            )

            conversion = convert_amount_with_fallback(
                base_price,
                "NGN",
                campaign.currency or "NGN",
            )

            price = conversion["amount"]
            price_currency = conversion["currency"]

        except Exception:

            current_app.logger.exception(
                "Failed to calculate admin campaign "
                f"placement price for "
                f"{target.platform}/{target.placement}"
            )

            return jsonify({
                "success": False,
                "error": (
                    "Advertising pricing is temporarily "
                    "unavailable. Please try again."
                ),
            }), 503

        spec = get_placement_spec(
            target.platform,
            target.placement,
        )

        targets.append({
            "id": target.id,
            "platform": target.platform,
            "placement": target.placement,
            "price": float(price),
            "currency": price_currency,
            "base_price": float(base_price),
            "base_currency": "NGN",
            "conversion_fallback": conversion.get(
                "fallback",
                False,
            ),
            "spec": spec,
            "created_at": (
                target.created_at.isoformat()
                if target.created_at
                else None
            ),
        })

    pricing_currency = campaign.currency or "NGN"

    if any(
        target["conversion_fallback"]
        for target in targets
    ):
        pricing_currency = "NGN"

    pricing_total = sum(
        (
            Decimal(str(target["price"]))
            for target in targets
        ),
        Decimal("0"),
    )

    pricing = {
        "currency": pricing_currency,
        "base_currency": "NGN",
        "total": float(pricing_total),
        "conversion_fallback": (
            pricing_currency == "NGN"
            and campaign.currency != "NGN"
        ),
    }

    minimum_budget = get_minimum_campaign_budget(
        campaign.currency or "NGN"
    )

    minimum_budget_data = {
        "amount": float(minimum_budget["amount"]),
        "currency": minimum_budget["currency"],
        "base_amount": float(
            minimum_budget["base_amount"]
        ),
        "base_currency": minimum_budget[
            "base_currency"
        ],
        "conversion_fallback": minimum_budget[
            "conversion_fallback"
        ],
    }

    audience = None

    if campaign.audience:
        audience = campaign.audience.to_dict()

    media_assets = []

    for link in campaign.media_links:

        media = link.media

        if not media:
            continue

        media_assets.append({
            "id": media.id,
            "media_id": media.media_id,
            "name": media.name,

            "media_type": media.media_type,

            "is_video": (
                media.media_type == "video"
            ),

            "is_image": (
                media.media_type == "image"
            ),

            "is_gif": (
                media.media_type == "gif"
            ),

            "content_type": media.content_type,

            "original_url": media.original_url,
            "thumbnail_url": media.thumbnail_url,

            "size": media.size,
            "width": media.width,
            "height": media.height,
            "duration": media.duration,

            "status": media.status,

            "moderation_status": (
                media.moderation_status
            ),

            "moderation_reason": (
                media.moderation_reason
            ),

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

            "selected_at": (
                link.created_at.isoformat()
                if link.created_at
                else None
            ),
        })

    campaign_data = {
        "id": campaign.id,

        "request_id": campaign.request_id,

        "name": campaign.name,
        "format": campaign.format,

        "description": campaign.description,
        "destination_url": campaign.destination_url,
        "ad_network": campaign.ad_network,
        "code_type": campaign.code_type,
        "html_code": campaign.html_code,
        "html_review_status": campaign.html_review_status,

        "status": campaign.status,

        "creation_step": (
            campaign.creation_step or 1
        ),

        "completed_steps": (
            campaign.completed_steps or []
        ),

        "budget": (
            float(campaign.budget)
            if campaign.budget is not None
            else None
        ),

        "minimum_budget": minimum_budget_data,

        "currency": campaign.currency or "NGN",

        "account_currency": account_currency,

        "budget_display": budget_display,

        "budget_display_currency": account_currency,

        "budget_conversion_fallback": (
            budget_conversion_fallback
        ),

        "pricing": pricing,

        "audience": audience,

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

        "targets": targets,

        "media_assets": media_assets,
    }

    return jsonify({
        "success": True,

        "pricing": pricing,

        "minimum_budget": minimum_budget_data,

        "request": {
            **ad_request.to_dict(),

            "source": "admin",

            "requires_payment": False,
        },

        "campaign": campaign_data,

        "targets": targets,

        "resume": {
            "step": (
                campaign.creation_step or 1
            ),

            "completed_steps": (
                campaign.completed_steps or []
            ),

            "status": campaign.status,
        },

        "media": media_assets,

    }), 200

@admin_campaigns_bp.route(
    "/<int:request_id>/campaign",
    methods=["PATCH"],
)
@jwt_required_custom
@roles_required("admin")
def update_admin_campaign(request_id):

    admin = getattr(
        request,
        "admin_user",
        None,
    )

    if not admin:
        return jsonify({
            "success": False,
            "error": "Admin account not found.",
        }), 401

    ad_request = (
        AdvertisingRequest.query
        .filter_by(
            id=request_id,
            source="admin",
        )
        .first()
    )

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Admin campaign not found.",
        }), 404

    campaign = (
        AdvertisingCampaign.query
        .filter_by(
            request_id=ad_request.id
        )
        .first()
    )

    if not campaign:
        return jsonify({
            "success": False,
            "error": "Campaign not found.",
        }), 404

    data = request.get_json(
        silent=True
    ) or {}

    try:

        campaign = update_campaign(
            ad_request=ad_request,
            campaign=campaign,
            data=data,
        )

    except ValueError as exc:

        db.session.rollback()

        return jsonify({
            "success": False,
            "error": str(exc),
        }), 400

    except SQLAlchemyError:

        db.session.rollback()

        current_app.logger.exception(
            "Failed to update admin campaign"
        )

        return jsonify({
            "success": False,
            "error": (
                "Could not save campaign."
            ),
        }), 500

    invalidate_campaign_cache(
        campaign_id=campaign.id,
    )

    return jsonify({
        "success": True,

        "message": "Admin campaign saved.",

        "request": {
            **ad_request.to_dict(),

            "source": "admin",

            "requires_payment": False,
        },

        "campaign": campaign.to_dict(),

        "resume": {
            "step": campaign.creation_step,

            "completed_steps": (
                campaign.completed_steps or []
            ),

            "status": campaign.status,
        },
    }), 200


@admin_campaigns_bp.route(
    "/<int:request_id>/campaign/submit",
    methods=["POST"],
)
@jwt_required_custom
@roles_required("admin")
def submit_admin_campaign(request_id):

    admin = getattr(request, "admin_user", None)

    if not admin:
        return jsonify({
            "success": False,
            "error": "Admin account not found.",
        }), 401

    try:
        campaign = AdvertisingCampaign.query.filter_by(
            request_id=request_id,
        ).first()

        if not campaign:
            return jsonify({
                "success": False,
                "error": "Campaign not found.",
            }), 404

        is_network = (
            (campaign.ad_network or "custom_html")
            .strip()
            .lower() != "custom_html"
        )

        # Explicit admin submission approves the
        # network integration before activation.
        if is_network:
            campaign.html_review_status = "approved"

            db.session.flush()

        ad_request, campaign = activate_campaign(
            request_id=request_id,
            source="admin",
            admin_id=admin.id,
        )

    except Exception:
        db.session.rollback()
        raise

    return jsonify({
        "success": True,
        "message": "Admin campaign activated successfully.",
        "request": {
            **ad_request.to_dict(),
            "requires_payment": False,
        },
        "campaign": campaign.to_dict(),
    }), 200
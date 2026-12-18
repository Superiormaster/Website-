# app/advertising/routes/campaigns.py

from datetime import datetime

from flask import Blueprint, request, jsonify, current_app
from sqlalchemy.exc import SQLAlchemyError, IntegrityError
import secrets

from app.advertising.services.ad_cache import (
    invalidate_campaign_cache,
)
from app.advertising.services.campaign_submission import (
    activate_campaign,
)
from ...extensions import db
from ...models import (
    AdvertisingRequest,
    AdvertisingCampaign,
    AdvertisingCampaignTarget,
    AdvertisingCampaignAudience,
    AdvertisingMedia,
    CampaignMedia,
)
from app.advertising.services.campaigns import (
    create_campaign_request,
    update_campaign,
    get_minimum_campaign_budget,
)
from decimal import Decimal

from .auth import (
    advertiser_jwt_required,
    get_current_advertiser,
)
from app.advertising.services.catalog import (
    PLACEMENT_SPECS,
    BASE_CURRENCY,
    get_placement_spec,
    get_placement_price,
    get_all_placement_specs,
    FORMAT_PLACEMENT_RULES,
    cross_platform_formats,
)
from app.services.currency import (
    convert_amount_with_fallback,
)

ALLOWED_CURRENCIES = {
    "NGN",
    "USD",
    "EUR",
    "GBP",
}

def generate_public_token():
    return secrets.token_urlsafe(32)

advertising_campaigns_bp = Blueprint(
    "advertising_campaigns",
    __name__,
    url_prefix="/requests",
)

PLATFORMS = {
    "superior-news",
    "tribe",
}


def serialize_advertising_catalog(currency=None):
    """
    Return advertising placements and campaign formats.

    Placement prices are converted from the base currency
    into the requested display currency.

    Example:
        /api/advertising/requests/catalog?currency=USD
    """

    requested_currency = (
        currency or BASE_CURRENCY
    ).upper()

    if requested_currency not in ALLOWED_CURRENCIES:
        requested_currency = BASE_CURRENCY

    result = []

    for platform_id, platform_data in PLACEMENT_SPECS.items():
        platform = {
            "id": platform_id,
            "name": platform_data.get(
                "title",
                platform_id,
            ),
            "description": platform_data.get(
                "description",
                "",
            ),
            "placements": [],
            "formats": [],
        }

        # Physical advertising placements.
        for placement_id, spec in (
            platform_data.get("placements", {}).items()
        ):
            base_price = Decimal(
                str(
                    get_placement_price(
                        platform_id,
                        placement_id,
                    )
                )
            )

            base_currency = spec.get(
                "currency",
                BASE_CURRENCY,
            ).upper()

            conversion = convert_amount_with_fallback(
                base_price,
                base_currency,
                requested_currency,
            )

            conversion_fallback = conversion.get(
                "fallback",
                False,
            )

            # If conversion fails, display the original
            # price and currency together.
            if conversion_fallback:
                display_price = base_price
                display_currency = base_currency
            else:
                display_price = Decimal(
                    str(conversion["amount"])
                )
                display_currency = conversion.get(
                    "currency",
                    requested_currency,
                )

            platform["placements"].append({
                "id": placement_id,
                "platform": platform_id,
                "type": "placement",

                "name": spec.get(
                    "name",
                    placement_id,
                ),

                "description": spec.get(
                    "description",
                    "",
                ),

                "width": spec.get("width"),
                "height": spec.get("height"),
                "ratio": spec.get("ratio"),

                "recommended": spec.get(
                    "recommended",
                    False,
                ),

                "media_types": spec.get(
                    "formats",
                    [],
                ),

                # Converted price for display.
                "price": float(display_price),
                "currency": display_currency,

                # Original price for reference.
                "base_price": float(base_price),
                "base_currency": base_currency,

                "conversion_fallback": (
                    conversion_fallback
                ),
            })

        # Campaign formats and services.
        for format_id, spec in (
            platform_data.get("formats", {}).items()
        ):
            allowed_placements = (
                FORMAT_PLACEMENT_RULES
                .get(platform_id, {})
                .get(format_id, set())
            )

            platform["formats"].append({
                "id": format_id,
                "platform": platform_id,
                "type": "format",

                "name": spec.get(
                    "name",
                    format_id,
                ),

                "description": spec.get(
                    "description",
                    "",
                ),

                "media_types": spec.get(
                    "formats",
                    [],
                ),

                "available_placements": sorted(
                    allowed_placements
                ),
            })

        result.append(platform)

    return result

@advertising_campaigns_bp.route(
    "/draft",
    methods=["POST"],
)
@advertiser_jwt_required
def create_campaign_draft():

    advertiser = get_current_advertiser()

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    data = request.get_json(
        silent=True
    ) or {}

    try:

        ad_request, campaign = (
            create_campaign_request(
                source="public",
                advertiser=advertiser,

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
  
                ad_format=(
                    data.get("ad_format")
                    or data.get("format")
                ),
            )
        )

    except ValueError as exc:

        return jsonify({
            "success": False,
            "error": str(exc),
        }), 400

    except SQLAlchemyError:

        return jsonify({
            "success": False,
            "error": (
                "Could not create campaign draft."
            ),
        }), 500

    invalidate_campaign_cache(
        campaign_id=campaign.id,
    )

    return jsonify({
        "success": True,

        "message": "Campaign draft created.",

        "request": ad_request.to_dict(),

        "campaign": campaign.to_dict(),

        "resume": {
            "step": campaign.creation_step,

            "completed_steps": (
                campaign.completed_steps or []
            ),
        },
    }), 201


@advertising_campaigns_bp.route(
    "/<int:request_id>/campaign",
    methods=["GET"],
)
@advertiser_jwt_required
def get_campaign_draft(request_id):
    advertiser = get_current_advertiser()

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    ad_request = (
        AdvertisingRequest.query
        .filter_by(
            id=request_id,
            advertiser_user_id=advertiser.id,
        )
        .first()
    )

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Advertising request not found.",
        }), 404

    campaign = (
        AdvertisingCampaign.query
        .filter_by(request_id=ad_request.id)
        .first()
    )

    if not campaign:
        return jsonify({
            "success": False,
            "error": "Campaign draft not found.",
        }), 404

    # --------------------------------------------------
    # 1. GET THE ADVERTISER'S PREFERRED CURRENCY
    # --------------------------------------------------
    account_currency = (
        advertiser.currency or "NGN"
    ).upper()

    if account_currency not in ALLOWED_CURRENCIES:
        account_currency = "NGN"

    # Campaign budgets and base placement prices are
    # stored/calculated in NGN.
    base_currency = "NGN"

    # --------------------------------------------------
    # 2. CONVERT THE EXISTING CAMPAIGN BUDGET
    # --------------------------------------------------
    budget_display = None
    budget_conversion_fallback = False

    if campaign.budget is not None:
        budget_conversion = convert_amount_with_fallback(
            Decimal(str(campaign.budget)),
            base_currency,
            account_currency,
        )

        budget_display = float(
            budget_conversion["amount"]
        )

        budget_conversion_fallback = (
            budget_conversion.get("fallback", False)
        )

    # --------------------------------------------------
    # 3. CONVERT PLACEMENT PRICES
    # --------------------------------------------------
    targets = []

    for target in campaign.targets:
        try:
            base_price = Decimal(
                str(
                    get_placement_price(
                        target.platform,
                        target.placement,
                    )
                )
            )

            conversion = convert_amount_with_fallback(
                base_price,
                base_currency,
                account_currency,
            )

            price = Decimal(
                str(conversion["amount"])
            )

            price_currency = conversion.get(
                "currency",
                account_currency,
            )

            conversion_fallback = conversion.get(
                "fallback",
                False,
            )

            spec = get_placement_spec(
                target.platform,
                target.placement,
            )

        except Exception:
            current_app.logger.exception(
                "Failed to calculate placement price "
                f"for {target.platform}/{target.placement}"
            )

            return jsonify({
                "success": False,
                "error": (
                    "Advertising pricing is temporarily "
                    "unavailable. Please try again shortly."
                ),
            }), 503

        targets.append({
            "id": target.id,
            "platform": target.platform,
            "placement": target.placement,

            # Converted price for display.
            "price": float(price),
            "currency": price_currency,

            # Original price in NGN.
            "base_price": float(base_price),
            "base_currency": base_currency,

            "conversion_fallback": conversion_fallback,

            "spec": spec,

            "created_at": (
                target.created_at.isoformat()
                if target.created_at
                else None
            ),
        })

    # --------------------------------------------------
    # 4. BUILD THE PLACEMENT PRICING SUMMARY
    # --------------------------------------------------
    pricing_conversion_fallback = any(
        target["conversion_fallback"]
        for target in targets
    )

    # If conversion fails for any placement, show all
    # placement prices in NGN to keep the total consistent.
    if pricing_conversion_fallback:
        pricing_currency = base_currency

        pricing_total = sum(
            (
                Decimal(str(target["base_price"]))
                for target in targets
            ),
            Decimal("0"),
        )
    else:
        pricing_currency = account_currency

        pricing_total = sum(
            (
                Decimal(str(target["price"]))
                for target in targets
            ),
            Decimal("0"),
        )

    pricing = {
        "currency": pricing_currency,
        "base_currency": base_currency,
        "total": float(pricing_total),
        "conversion_fallback": pricing_conversion_fallback,
    }

    # --------------------------------------------------
    # 5. CONVERT THE MINIMUM CAMPAIGN BUDGET
    # --------------------------------------------------
    try:
        # The helper is expected to return the minimum
        # in NGN as amount/base_amount, and its currency.
        minimum_budget_base = get_minimum_campaign_budget(
            base_currency
        )

        minimum_base_amount = Decimal(
            str(minimum_budget_base["amount"])
        )

        minimum_conversion = convert_amount_with_fallback(
            minimum_base_amount,
            base_currency,
            account_currency,
        )

        minimum_conversion_fallback = (
            minimum_conversion.get("fallback", False)
        )

        if minimum_conversion_fallback:
            minimum_amount = minimum_base_amount
            minimum_currency = base_currency
        else:
            minimum_amount = Decimal(
                str(minimum_conversion["amount"])
            )
            minimum_currency = account_currency

        minimum_budget = {
            "amount": float(minimum_amount),
            "currency": minimum_currency,
            "base_amount": float(minimum_base_amount),
            "base_currency": base_currency,
            "conversion_fallback": minimum_conversion_fallback,
        }

    except Exception:
        current_app.logger.exception(
            "Failed to calculate minimum campaign budget"
        )

        return jsonify({
            "success": False,
            "error": (
                "Minimum campaign budget is temporarily "
                "unavailable. Please try again shortly."
            ),
        }), 503

    # --------------------------------------------------
    # 6. AUDIENCE
    # --------------------------------------------------
    audience = None

    if campaign.audience:
        audience = campaign.audience.to_dict()

    # --------------------------------------------------
    # 7. MEDIA ASSETS
    # --------------------------------------------------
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
            "is_video": media.media_type == "video",
            "is_image": media.media_type == "image",
            "is_gif": media.media_type == "gif",

            "content_type": media.content_type,

            "original_url": media.original_url,
            "thumbnail_url": media.thumbnail_url,

            "size": media.size,
            "width": media.width,
            "height": media.height,
            "duration": media.duration,

            "status": media.status,
            "moderation_status": media.moderation_status,
            "moderation_reason": media.moderation_reason,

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

    # --------------------------------------------------
    # 8. CAMPAIGN DATA
    # --------------------------------------------------
    campaign_data = {
        "id": campaign.id,
        "request_id": campaign.request_id,

        "name": campaign.name,
        "description": campaign.description,
        "format": campaign.format,
        "destination_url": campaign.destination_url,
        "ad_network": campaign.ad_network,
        "code_type": campaign.code_type,
        "html_code": campaign.html_code,
        "html_review_status": campaign.html_review_status,

        "status": campaign.status,

        "creation_step": campaign.creation_step or 1,
        "completed_steps": campaign.completed_steps or [],

        # Canonical amount used by the backend: NGN.
        "budget": (
            float(campaign.budget)
            if campaign.budget is not None
            else None
        ),

        "currency": base_currency,

        # Currency used for advertiser-facing display.
        "account_currency": account_currency,
        "display_currency": account_currency,

        "budget_display": budget_display,
        "budget_display_currency": account_currency,
        "budget_conversion_fallback": (
            budget_conversion_fallback
        ),

        "minimum_budget": minimum_budget,
        "pricing": pricing,
        "platform_scope": campaign.platform_scope,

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

    # --------------------------------------------------
    # 9. RESPONSE
    # --------------------------------------------------
    return jsonify({
        "success": True,

        "pricing": pricing,
        "minimum_budget": minimum_budget,

        "request": {
            "id": ad_request.id,

            "public_token": ad_request.public_token,
            "company_name": ad_request.company_name,
            "contact_name": ad_request.contact_name,

            "email": ad_request.email,
            "phone": ad_request.phone,

            "advertising_goal": ad_request.advertising_goal,
            "message": ad_request.message,

            "status": ad_request.status,
            "moderation_status": ad_request.moderation_status,
            "moderation_reason": ad_request.moderation_reason,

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
        },

        "campaign": campaign_data,
        "targets": targets,

        "resume": {
            "step": campaign.creation_step or 1,
            "completed_steps": campaign.completed_steps or [],
            "status": campaign.status,
        },

        "media": media_assets,
    }), 200

@advertising_campaigns_bp.route(
    "/<int:request_id>/campaign",
    methods=["PATCH"],
)
@advertiser_jwt_required
def update_campaign_draft(request_id):

    advertiser = get_current_advertiser()

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    ad_request = (
        AdvertisingRequest.query
        .filter_by(
            id=request_id,
            advertiser_user_id=advertiser.id,
        )
        .first()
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

    if not campaign:
        return jsonify({
            "success": False,
            "error": "Campaign draft not found.",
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
            "Failed to update campaign"
        )

        return jsonify({
            "success": False,
            "error": "Could not save campaign draft.",
        }), 500

    invalidate_campaign_cache(
        campaign_id=campaign.id,
    )

    return jsonify({
        "success": True,

        "message": "Campaign draft saved.",

        "campaign": campaign.to_dict(),

        "resume": {
            "step": campaign.creation_step,

            "completed_steps": (
                campaign.completed_steps or []
            ),

            "status": campaign.status,
        },
    }), 200

@advertising_campaigns_bp.route(
    "/<int:request_id>/campaign/media",
    methods=["GET"],
)
@advertiser_jwt_required
def get_campaign_media_library(request_id):

    advertiser = get_current_advertiser()

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    ad_request = (
        AdvertisingRequest.query
        .filter_by(
            id=request_id,
            advertiser_user_id=advertiser.id,
        )
        .first()
    )

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Advertising request not found.",
        }), 404

    campaign = (
        AdvertisingCampaign.query
        .filter_by(
            request_id=request_id,
        )
        .first()
    )

    if not campaign:
        return jsonify({
            "success": False,
            "error": "Campaign not found.",
        }), 404

    search = (
        request.args.get("search") or ""
    ).strip()

    media_type = (
        request.args.get("media_type") or ""
    ).strip().lower()

    query = (
        AdvertisingMedia.query
        .filter(
            AdvertisingMedia.advertiser_id
            == advertiser.id
        )
    )

    if search:
        query = query.filter(
            AdvertisingMedia.name.ilike(
                f"%{search}%"
            )
        )

    if media_type:
        if media_type not in {
            "image",
            "video",
            "gif",
        }:
            return jsonify({
                "success": False,
                "error": "Invalid media type.",
            }), 400

        query = query.filter(
            AdvertisingMedia.media_type
            == media_type
        )

    media_items = (
        query
        .order_by(
            AdvertisingMedia.created_at.desc()
        )
        .all()
    )

    selected_ids = {
        link.media_id
        for link in campaign.media_links
    }

    media = []

    for item in media_items:

        media.append({
            "id": item.id,

            "media_id": item.media_id,

            "name": item.name,

            "media_type": item.media_type,

            "is_video": (
                item.media_type == "video"
            ),

            "is_image": (
                item.media_type == "image"
            ),

            "is_gif": (
                item.media_type == "gif"
            ),

            "content_type": item.content_type,

            "thumbnail_url": (
                item.thumbnail_url
            ),

            "original_url": (
                item.original_url
            ),

            "width": item.width,

            "height": item.height,

            "duration": item.duration,

            "size": item.size,

            "status": item.status,

            "moderation_status": (
                item.moderation_status
            ),

            "is_approved": (
                item.is_approved()
            ),

            "selected": (
                item.id in selected_ids
            ),

            "created_at": (
                item.created_at.isoformat()
                if item.created_at
                else None
            ),
        })

    return jsonify({
        "success": True,

        "campaign_id": campaign.id,

        "request_id": request_id,

        "media": media,

    }), 200

@advertising_campaigns_bp.route(
    "/<int:request_id>/campaign/media",
    methods=["POST"],
)
@advertiser_jwt_required
def attach_campaign_media(request_id):
    """
    Attach one or more approved media items to an advertiser's
    draft campaign.

    Expected JSON:
    {
        "media_ids": [1, 2, 3]
    }
    """
    advertiser = get_current_advertiser()

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    # Ensure the advertising request belongs to this advertiser.
    ad_request = AdvertisingRequest.query.filter_by(
        id=request_id,
        advertiser_user_id=advertiser.id,
    ).first()

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Advertising request not found.",
        }), 404

    # Ensure the campaign belongs to this request.
    campaign = AdvertisingCampaign.query.filter_by(
        request_id=ad_request.id,
    ).first()

    if not campaign:
        return jsonify({
            "success": False,
            "error": "Campaign not found.",
        }), 404

    # Only draft campaigns may be edited.
    if campaign.status != "draft":
        return jsonify({
            "success": False,
            "error": "This campaign can no longer be edited.",
        }), 400

    payload = request.get_json(silent=True) or {}
    media_ids = payload.get("media_ids")

    if not isinstance(media_ids, list) or not media_ids:
        return jsonify({
            "success": False,
            "error": "media_ids must be a non-empty array.",
        }), 400

    # Normalize IDs and reject invalid values.
    normalized_ids = []

    for value in media_ids:
        # Reject booleans, even though bool is a subclass of int.
        if isinstance(value, bool):
            return jsonify({
                "success": False,
                "error": "Invalid media ID.",
            }), 400

        try:
            media_id = int(value)
        except (TypeError, ValueError):
            return jsonify({
                "success": False,
                "error": "Invalid media ID.",
            }), 400

        if media_id <= 0:
            return jsonify({
                "success": False,
                "error": "Media IDs must be positive integers.",
            }), 400

        if media_id not in normalized_ids:
            normalized_ids.append(media_id)

    # Fetch media from the advertiser's library.
    # Media can be reused across multiple advertising requests.
    media_items = AdvertisingMedia.query.filter(
        AdvertisingMedia.id.in_(normalized_ids),
        AdvertisingMedia.advertiser_id == advertiser.id,
    ).all()
    
    found_ids = {media.id for media in media_items}
    
    if found_ids != set(normalized_ids):
        return jsonify({
            "success": False,
            "error": (
                "Some media items do not belong to this advertiser "
                "or are unavailable."
            ),
        }), 400
    
    
    # All selected media must be approved.
    for media in media_items:
        if not media.is_approved():
            return jsonify({
                "success": False,
                "error": (
                    f"Media {media.id} is not approved "
                    "for advertising."
                ),
                "media_id": media.id,
                "moderation_status": media.moderation_status,
                "status": media.status,
            }), 400
    
    
    # Find items already attached to this campaign.
    existing_links = CampaignMedia.query.filter(
        CampaignMedia.campaign_id == campaign.id,
        CampaignMedia.media_id.in_(normalized_ids),
    ).all()
    
    already_attached = {
        link.media_id for link in existing_links
    }
    
    
    # Attach only items not already selected.
    try:
        for media in media_items:
            if media.id in already_attached:
                continue
    
            db.session.add(
                CampaignMedia(
                    campaign_id=campaign.id,
                    media_id=media.id,
                )
            )
    
        db.session.commit()
    
    except IntegrityError:
        db.session.rollback()
    
        return jsonify({
            "success": False,
            "error": "Media attachment conflict. Please try again.",
        }), 409
    
    except Exception:
        db.session.rollback()
        raise

    # Return the complete current selection, including items
    # that were attached before this request.
    selected_links = CampaignMedia.query.filter_by(
        campaign_id=campaign.id,
    ).all()

    selected_media = []

    for link in selected_links:
        media = AdvertisingMedia.query.get(link.media_id)

        if media:
            selected_media.append({
                **media.to_dict(),
                "selected": True,
                "selected_at": (
                    link.created_at.isoformat()
                    if link.created_at
                    else None
                ),
            })

    return jsonify({
        "success": True,
        "message": "Campaign media updated.",
        "request_id": ad_request.id,
        "media": selected_media,
        "count": len(selected_media),
    }), 200

@advertising_campaigns_bp.route(
    "/<int:request_id>/campaign/media/<int:media_id>",
    methods=["DELETE"],
)
@advertiser_jwt_required
def detach_campaign_media(
    request_id,
    media_id,
):

    advertiser = get_current_advertiser()

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    campaign = (
        AdvertisingCampaign.query
        .join(
            AdvertisingRequest,
            AdvertisingRequest.id
            == AdvertisingCampaign.request_id,
        )
        .filter(
            AdvertisingCampaign.request_id
            == request_id,
            AdvertisingRequest.advertiser_user_id
            == advertiser.id,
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
            "error": "This campaign can no longer be edited.",
        }), 400

    link = (
        CampaignMedia.query
        .filter_by(
            campaign_id=campaign.id,
            media_id=media_id,
        )
        .first()
    )

    if not link:
        return jsonify({
            "success": False,
            "error": "Media is not attached to this campaign.",
        }), 404

    db.session.delete(link)
    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Media removed from campaign.",
        "media_id": media_id,
    }), 200

@advertising_campaigns_bp.route(
    "/placement-specs",
    methods=["GET"],
)
@advertiser_jwt_required
def get_placement_specs():

    platforms = {}

    for platform_id, platform_data in (
        get_all_placement_specs().items()
    ):
        placements = {}

        for placement_id, spec in (
            platform_data.get("placements", {}).items()
        ):
            placements[placement_id] = {
                **spec,
                "id": placement_id,
                "placement": placement_id,
                "platform": platform_id,
                "base_price": float(
                    get_placement_price(
                        platform_id,
                        placement_id,
                    )
                ),
                "base_currency": BASE_CURRENCY,
            }

        platforms[platform_id] = {
            "id": platform_id,
            "name": platform_data.get(
                "title",
                platform_id,
            ),
            "description": platform_data.get(
                "description",
                "",
            ),
            "placements": placements,
        }

    return jsonify({
        "success": True,
        "platforms": platforms,
    }), 200

@advertising_campaigns_bp.route(
    "/catalog",
    methods=["GET"],
)
def advertising_catalog():
    currency = (
        request.args.get("currency")
        or BASE_CURRENCY
    ).strip().upper()

    if currency not in ALLOWED_CURRENCIES:
        return jsonify({
            "success": False,
            "error": "Unsupported currency.",
            "allowed_currencies": sorted(
                ALLOWED_CURRENCIES
            ),
        }), 400

    try:
        platforms = serialize_advertising_catalog(
            currency=currency,
        )

        return jsonify({
            "success": True,
            "currency": currency,
            "base_currency": BASE_CURRENCY,
            "platforms": platforms,
            "cross_platform_formats": cross_platform_formats,
        }), 200

    except Exception:
        current_app.logger.exception(
            "Failed to serialize advertising catalog"
        )

        return jsonify({
            "success": False,
            "error": (
                "Advertising prices are temporarily "
                "unavailable. Please try again."
            ),
        }), 503


@advertising_campaigns_bp.route(
    "/<int:request_id>/campaign/submit",
    methods=["POST"],
)
@advertiser_jwt_required
def submit_advertiser_campaign(request_id):

    advertiser = getattr(
        request,
        "advertiser_user",
        None,
    )

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    try:
        # IMPORTANT:
        # Check that this request belongs to the authenticated
        # advertiser before activation.
        ad_request = AdvertisingRequest.query.filter_by(
            id=request_id,
            source="public",
            advertiser_user_id=advertiser.id,
        ).first()

        if not ad_request:
            return jsonify({
                "success": False,
                "error": "Advertiser campaign not found.",
            }), 404

        ad_request, campaign = activate_campaign(
            request_id=request_id,
            source="public",
        )

    except Exception:
        db.session.rollback()
        raise

    return jsonify({
        "success": True,
        "message": "Advertiser campaign activated successfully.",
        "request": ad_request.to_dict(),
        "campaign": campaign.to_dict(),
    }), 200
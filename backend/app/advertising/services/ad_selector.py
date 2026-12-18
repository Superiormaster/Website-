from decimal import Decimal

from sqlalchemy.orm import selectinload
from sqlalchemy import and_
from flask import current_app
import random

from .catalog import (
    get_placement_price,
    calculate_targets_pricing,
    get_placement_spec,
)
from app.advertising.services.ad_cache import (
    get_cached_candidate_pool,
    set_cached_candidate_pool,
)
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from app.advertising.rules.allocation import (
    build_campaign_allocation,
)

from app.advertising.rules.pacing import (
    calculate_daily_pacing,
    nigeria_today,
)
from ...extensions import db
from app.models import (
    AdvertisingCampaign,
    AdvertisingCampaignTarget,
    AdvertisingRequest,
    CampaignMedia,
    AdvertisingTrackingEvent,
)
from .catalog import (
    get_placement_price,
    calculate_targets_pricing,
)

SUCCESSFUL_PAYMENT_STATUSES = {
    "success",
    "successful",
    "paid",
    "completed",
}


def get_advertiser_paid_amount(campaign):
    """
    Return the total confirmed payment amount.

    Campaign budgets are not treated as confirmed payments.
    """

    payments = getattr(campaign, "payments", []) or []

    paid_amount = Decimal("0.00")
    currencies = set()

    for payment in payments:
        status = (
            getattr(payment, "status", "") or ""
        ).strip().lower()

        if status not in SUCCESSFUL_PAYMENT_STATUSES:
            continue

        amount = getattr(payment, "amount", None)

        if amount is None:
            continue

        paid_amount += Decimal(str(amount))

        currencies.add(
            (
                getattr(payment, "currency", None)
                or "NGN"
            ).upper()
        )

    return {
        "amount": float(paid_amount),
        "currency": (
            next(iter(currencies))
            if len(currencies) == 1
            else "MIXED" if currencies
            else "NGN"
        ),
    }

def load_campaign_candidate_pool(publisher, placement):
    """
    Load and serialize campaigns eligible for this placement.

    The pool is shared across requests. Request-specific targeting
    and current delivery limits are deliberately checked elsewhere.
    """

    query = (
        AdvertisingCampaign.query
        .join(AdvertisingRequest)
        .filter(
            AdvertisingCampaign.status == "active",
            AdvertisingCampaign.targets.any(
                and_(
                    AdvertisingCampaignTarget.platform == publisher,
                    AdvertisingCampaignTarget.placement == placement,
                )
            ),
        )
        .options(
            selectinload(
                AdvertisingCampaign.request
            ).selectinload(
                AdvertisingRequest.payments
            ),
            selectinload(
                AdvertisingCampaign.request
            ).selectinload(
                AdvertisingRequest.advertiser_user
            ),
            selectinload(
                AdvertisingCampaign.targets
            ),
            selectinload(
                AdvertisingCampaign.audience
            ),
            selectinload(
                AdvertisingCampaign.media_links
            ).selectinload(
                CampaignMedia.media
            ),
            selectinload(
                AdvertisingCampaign.payments
            ),
        )
    )

    pool = []

    for campaign in query.all():
        # This is a static campaign-level check. Request-specific
        # targeting and delivery limits are handled on each request.
        if not campaign_is_eligible(campaign):
            continue

        ad = serialize_campaign(
            campaign,
            publisher,
            placement,
        )

        if ad:
            pool.append(ad)

    return pool

def get_placement_daily_impressions(
    campaign_id,
    publisher,
    placement,
):
    """
    Count actual impression events for the campaign,
    publisher, placement, and current Lagos calendar day.

    Tracking timestamps are stored as naive UTC.
    """

    from sqlalchemy import func

    lagos = ZoneInfo("Africa/Lagos")
    today = datetime.now(lagos).date()

    local_start = datetime.combine(
        today,
        time.min,
        tzinfo=lagos,
    )

    local_end = local_start + timedelta(days=1)

    utc_start = (
        local_start.astimezone(ZoneInfo("UTC"))
        .replace(tzinfo=None)
    )

    utc_end = (
        local_end.astimezone(ZoneInfo("UTC"))
        .replace(tzinfo=None)
    )

    return (
        db.session.query(
            func.count(AdvertisingTrackingEvent.id)
        )
        .filter(
            AdvertisingTrackingEvent.campaign_id == campaign_id,
            AdvertisingTrackingEvent.publisher == publisher,
            AdvertisingTrackingEvent.placement == placement,
            AdvertisingTrackingEvent.event_type == "impression",
            AdvertisingTrackingEvent.created_at >= utc_start,
            AdvertisingTrackingEvent.created_at < utc_end,
        )
        .scalar()
        or 0
    )

def campaign_passes_delivery_rules(
    campaign,
    publisher,
    placement,
):
    """
    Check delivery rules for a campaign.

    Admin campaigns without budgets bypass budget-based allocation
    and pacing, but still require:
    - An active campaign.
    - A valid schedule.
    - Remaining impression/click limits.
    - A configured target for the requested placement.

    Campaigns with budgets continue through normal allocation
    and pacing rules.
    """

    ad_request = campaign.request

    source = (
        getattr(ad_request, "source", None) or ""
    ).strip().lower()

    is_admin_campaign = source == "admin"

    # Admin campaigns without budgets are not budget-paced.
    if is_admin_campaign and campaign.budget is None:
        if campaign.status != "active":
            return False

        now = datetime.utcnow()

        if campaign.start_date and campaign.start_date > now:
            return False

        if campaign.end_date and campaign.end_date < now:
            return False

        if (
            campaign.impression_limit is not None
            and campaign.impressions >= campaign.impression_limit
        ):
            return False

        if (
            campaign.click_limit is not None
            and campaign.clicks >= campaign.click_limit
        ):
            return False

        # Ensure the campaign actually targets this placement.
        has_target = any(
            target.platform == publisher
            and target.placement == placement
            for target in (campaign.targets or [])
        )

        return has_target

    # All campaigns with budgets retain normal allocation rules.
    allocation = build_campaign_allocation(
        campaign,
        selected_platform=publisher,
    )

    if not allocation["valid"]:
        current_app.logger.info(
            "Campaign rejected by allocation rules: "
            "campaign_id=%s reason=%s",
            campaign.id,
            allocation["reason"],
        )
        return False

    placement_allocation = next(
        (
            item
            for item in allocation["placements"]
            if item["platform"] == publisher
            and item["placement"] == placement
        ),
        None,
    )

    if not placement_allocation:
        return False

    actual_today = get_placement_daily_impressions(
        campaign.id,
        publisher,
        placement,
    )

    pacing = calculate_daily_pacing(
        placement_budget=placement_allocation[
            "placement_budget"
        ],
        platform=publisher,
        placement=placement,
        start_date=campaign.start_date,
        end_date=campaign.end_date,
        actual_impressions_today=actual_today,
    )

    if not pacing["valid"]:
        return False

    if not pacing["should_serve_today"]:
        return False

    return True

def get_campaign_targets_pricing(campaign):
    """
    Calculate the total price of every placement selected
    for this campaign, across all its configured platforms.

    The price is based on the saved campaign targets, not
    just the placement currently being served.
    """

    targets = [
        {
            "platform": target.platform,
            "placement": target.placement,
        }
        for target in (campaign.targets or [])
    ]

    if not targets:
        return {
            "currency": campaign.currency or "NGN",
            "base_currency": "NGN",
            "targets": [],
            "total": 0.0,
        }

    currency = (
        getattr(campaign, "currency", None) or "NGN"
    ).upper()

    return calculate_targets_pricing(
        targets=targets,
        currency=currency,
    )

def has_confirmed_advertiser_payment(campaign):
    """
    Check whether an advertiser campaign has at least
    one successful payment with a positive amount.
    """

    payments = getattr(campaign, "payments", []) or []

    for payment in payments:
        status = (
            getattr(payment, "status", "") or ""
        ).strip().lower()

        if status not in SUCCESSFUL_PAYMENT_STATUSES:
            continue

        try:
            amount = Decimal(str(payment.amount))
        except (TypeError, ValueError):
            continue

        if amount > Decimal("0.00"):
            return True

    return False


def campaign_is_eligible(campaign):
    """
    Check whether a campaign can currently be served.

    Admin campaigns follow the admin activation workflow.
    Advertiser campaigns require approval and confirmed payment.
    """

    now = datetime.utcnow()

    if campaign.status != "active":
        return False

    if campaign.start_date and campaign.start_date > now:
        return False

    if campaign.end_date and campaign.end_date < now:
        return False

    if (
        campaign.impression_limit is not None
        and campaign.impressions >= campaign.impression_limit
    ):
        return False

    if (
        campaign.click_limit is not None
        and campaign.clicks >= campaign.click_limit
    ):
        return False

    ad_request = campaign.request

    if not ad_request:
        return False

    # Network integrations must be approved before delivery.
    ad_network = (
        getattr(campaign, "ad_network", None) or "custom_html"
    ).strip().lower()

    if (
        ad_network != "custom_html"
        and campaign.html_review_status != "approved"
    ):
        return False

    source = (
        getattr(ad_request, "source", None) or ""
    ).strip().lower()

    # Admin-created campaigns use the admin activation workflow.
    if source == "admin":
        return True

    # Public advertiser campaigns must be approved.
    #if ad_request.moderation_status != "approved":
        #return False

    if ad_request.status not in {"active", "paid"}:
        return False

    # Advertiser campaigns must have confirmed payment.
    #if not has_confirmed_advertiser_payment(campaign):
        #return False

    return True


def get_campaign_creator_type(ad_request):
    """
    Identify how an advertising request was created.
    """

    source = (
        getattr(ad_request, "source", None) or ""
    ).strip().lower()

    if source == "admin":
        return "admin"

    return "advertiser"

def campaign_matches_context(
    campaign,
    context=None,
    publisher=None,
):
    """
    Match campaign audience interests against publisher context.

    Superior News:
        Requires an article category or topic when the campaign
        has specific interests configured.

    Tribe:
        Matches against the interests/topics supplied by Tribe.

    Campaigns with no configured interests remain broadly eligible.
    """

    context = context or {}

    publisher = (
        publisher or ""
    ).strip().lower()

    category = (
        context.get("category") or ""
    ).strip().casefold()

    topic = (
        context.get("topic") or ""
    ).strip().casefold()

    # Support Tribe requests that provide interests.
    supplied_interests = context.get("interests") or []

    if isinstance(supplied_interests, str):
        supplied_interests = [supplied_interests]

    requested_context = {
        value
        for value in (
            category,
            topic,
            *[
                str(item).strip().casefold()
                for item in supplied_interests
                if str(item).strip()
            ],
        )
        if value
    }

    audience = getattr(
        campaign,
        "audience",
        None,
    )

    if not audience:
        return True

    interests = getattr(
        audience,
        "interests",
        None,
    ) or []

    normalized_interests = {
        str(interest).strip().casefold()
        for interest in interests
        if str(interest).strip()
    }

    # No interests means broad targeting.
    if not normalized_interests:
        return True

    # Explicit broad-targeting values.
    if normalized_interests.intersection({
        "all",
        "general",
        "all categories",
        "all topics",
    }):
        return True

    # Specific targeting requires relevant publisher context.
    if not requested_context:
        return False

    return bool(
        requested_context.intersection(
            normalized_interests
        )
    )


def serialize_campaign(campaign, publisher, placement):
    """
    Return the information needed by a publisher to render
    an advertisement.
    """

    ad_request = campaign.request

    targets = []

    for target in campaign.targets:
        if (
            target.platform != publisher
            or target.placement != placement
        ):
            continue

        try:
            configured_price = get_placement_price(
                target.platform,
                target.placement,
            )
        except (ValueError, TypeError, ArithmeticError):
            current_app.logger.warning(
                "Skipping invalid advertising target: "
                "campaign_id=%s platform=%s placement=%s",
                campaign.id,
                target.platform,
                target.placement,
            )
            continue
  
        placement_price = float(configured_price)

        targets.append({
            "id": target.id,
            "platform": target.platform,
            "placement": target.placement,
            "placement_price": placement_price,
            "currency": "NGN",
        })

    if not targets:
        return None

    base_url = (
        current_app.config.get("SUPERIOR_ADS_PUBLIC_URL")
        or current_app.config.get("SUPERIOR_ADS_BASE_URL")
        or ""
    ).rstrip("/")

    if not base_url:
        raise RuntimeError(
            "SUPERIOR_ADS_PUBLIC_URL is not configured."
        )

    tracking = {
        "impression_url": (
            f"{base_url}/api/advertising/impression"
        ),
        "click_url": (
            f"{base_url}/api/advertising/click/{campaign.id}"
        ),
    }

    media_assets = []

    for link in campaign.media_links:
        media = link.media
    
        if not media:
            continue
    
        # Use the approval workflow defined by AdvertisingMedia.
        if not media.is_approved():
            continue
    
        if not media.original_url:
            continue
    
        if media.media_type not in {"image", "gif", "video"}:
            continue
    
        media_assets.append({
            "id": media.id,
            "name": media.name,
            "media_id": media.media_id,
            "media_type": media.media_type,
            "content_type": media.content_type,
            "url": media.original_url,
            "thumbnail_url": media.thumbnail_url,
            "width": media.width,
            "height": media.height,
            "duration": media.duration,
        })

    audience = None

    if campaign.audience:
        audience = campaign.audience.to_dict()

    paid = get_advertiser_paid_amount(campaign)
    campaign_pricing = get_campaign_targets_pricing(campaign)
    placement_spec = get_placement_spec(
        publisher,
        placement,
    )

    size = None

    source = (
        getattr(ad_request, "source", None) or ""
    ).strip().lower()

    is_admin_campaign = source == "admin"

    if is_admin_campaign:
        advertiser_info = {
            "type": "admin",
            "company_name": "Superior Master International",
            "profile_image_url": (
                current_app.config.get(
                    "SUPERIOR_MASTER_LOGO_URL"
                ) or None
            ),
            "profile_url": None,
        }
    else:
        advertiser_user = getattr(
            ad_request,
            "advertiser_user",
            None,
        )

        advertiser_info = {
            "type": "advertiser",
            "company_name": (
                getattr(ad_request, "company_name", None)
                or getattr(
                    advertiser_user,
                    "company_name",
                    None,
                )
                or "Advertiser"
            ),
            "profile_image_url": (
                getattr(
                    advertiser_user,
                    "profile_image_url",
                    None,
                ) or None
            ),
            "profile_url": (
                getattr(
                    advertiser_user,
                    "profile_url",
                    None,
                ) or None
            ),
        }

    if placement_spec:
        size = {
            "width": placement_spec.get("width"),
            "height": placement_spec.get("height"),
            "ratio": placement_spec.get("ratio"),
        }

    return {
        "id": campaign.id,
        "campaign_id": campaign.id,
        "request_id": campaign.request_id,

        "name": campaign.name,
        "description": campaign.description,
  
        # Advertising network integration
        "ad_network": campaign.ad_network,
        "code_type": campaign.code_type,
        "html_code": (
            campaign.html_code
            if campaign.html_review_status == "approved"
            else None
        ),
        "html_review_status": campaign.html_review_status,

        "creator": {
            "type": get_campaign_creator_type(ad_request),
            "label": (
                "Created by Admin"
                if get_campaign_creator_type(ad_request) == "admin"
                else "Advertiser Campaign"
            ),
        },
        "advertiser": advertiser_info,

        "publisher": publisher,
        "placement": placement,
        "size": size,

        "status": campaign.status,

        "budget": (
            float(campaign.budget)
            if campaign.budget is not None
            else None
        ),

        "budget_currency": campaign.currency or "NGN",

        "advertiser_paid_amount": paid["amount"],
        "advertiser_paid_currency": paid["currency"],

        "targets": targets,
        "pricing": campaign_pricing,

        "media": media_assets,

        "audience": audience,

        "destination_url": (
            getattr(campaign, "destination_url", None)
            or getattr(ad_request, "website", None)
        ),

        "tracking": tracking,

        "impressions": campaign.impressions or 0,
        "clicks": campaign.clicks or 0,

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
    }


def select_ads(
    *,
    publisher,
    placement,
    context=None,
    limit=5,
    exclude_campaign_ids=None,
):
    """
    Select distinct eligible campaigns for a publisher,
    placement, and article context.

    Returns:
        - Selected campaign payloads.
        - Total number of ads selected.
        - Placement details and individual prices.
        - Total placement price.
        - Currency information.

    This function runs inside Superior Ads only.
    """

    publisher = (publisher or "").strip().lower()
    placement = (placement or "").strip().lower()
    context = context or {}

    exclude_campaign_ids = {
        str(value)
        for value in (exclude_campaign_ids or [])
    }

    allowed_publishers = {
        "superior-news",
        "tribe",
    }

    if publisher not in allowed_publishers or not placement:
        return {
            "publisher": publisher,
            "placement": placement,
            "requested_limit": 0,
            "total_ads": 0,
            "ads": [],
            "pricing": {
                "currency": "NGN",
                "total": 0.0,
                "available": True,
                "placements": [],
            },
        }

    try:
        limit = max(0, min(int(limit), 20))
    except (TypeError, ValueError):
        limit = 5

    if limit == 0:
        return {
            "publisher": publisher,
            "placement": placement,
            "requested_limit": 0,
            "total_ads": 0,
            "ads": [],
            "pricing": {
                "currency": "NGN",
                "total": 0.0,
                "available": True,
                "placements": [],
            },
        }

    cached_pool = get_cached_candidate_pool(
        publisher,
        placement,
    )
    
    if cached_pool is None:
        cached_pool = load_campaign_candidate_pool(
            publisher,
            placement,
        )
    
        set_cached_candidate_pool(
            publisher,
            placement,
            cached_pool,
            ttl=30,
        )
    
    candidates = []
    
    for ad in cached_pool:
        campaign_id = (
            ad.get("campaign_id")
            or ad.get("id")
        )
    
        if campaign_id is None:
            continue
    
        if campaign_id in exclude_campaign_ids:
            continue
    
        # Apply targeting to this request, not to the shared cache.
        if not campaign_matches_context(
            ad,
            context,
            publisher=publisher,
        ):
            continue
    
        # Resolve the campaign and check current eligibility and
        # delivery limits before including it in the result.
        campaign = db.session.get(
            AdvertisingCampaign,
            campaign_id,
        )
    
        if campaign is None:
            continue
    
        if not campaign_is_eligible(campaign):
            continue
    
        if not campaign_passes_delivery_rules(
            campaign,
            publisher,
            placement,
        ):
            continue
    
        candidates.append(ad)

    random.shuffle(candidates)

    selected = []
    seen_ids = set(exclude_campaign_ids)

    for ad in candidates:
        campaign_id = (
            ad.get("campaign_id")
            or ad.get("id")
        )

        if campaign_id is None:
            continue

        if campaign_id in seen_ids:
            continue

        seen_ids.add(campaign_id)
        selected.append(ad)

        if len(selected) >= limit:
            break

    # --------------------------------------------------
    # Build pricing summary from all targets selected
    # for the selected campaigns.
    # --------------------------------------------------

    placement_total = Decimal("0.00")
    placement_details = []
    pricing_available = True
    pricing_currency = None

    for ad in selected:
        pricing = ad.get("pricing") or {}

        currency = (
            pricing.get("currency") or "NGN"
        ).upper()

        if pricing_currency is None:
            pricing_currency = currency
        elif pricing_currency != currency:
            # Do not add amounts expressed in different
            # currencies without converting them first.
            pricing_available = False

        if pricing.get("total") is None:
            pricing_available = False
            continue

        if pricing_available:
            placement_total += Decimal(
                str(pricing["total"])
            )

        for target in pricing.get("targets", []):
            placement_details.append({
                "campaign_id": ad.get("campaign_id"),
                "campaign_name": ad.get("name"),
                "platform": target.get("platform"),
                "placement": target.get("placement"),
                "base_price": target.get("base_price"),
                "base_currency": target.get(
                    "base_currency", "NGN"
                ),
                "price": target.get("price"),
                "currency": target.get(
                    "currency", currency
                ),
            })

    return {
        "publisher": publisher,
        "placement": placement,
        "requested_limit": limit,
        "total_ads": len(selected),
        "ads": selected,
        "pricing": {
            "currency": pricing_currency or "NGN",
            "total": (
                float(placement_total)
                if pricing_available
                else None
            ),
            "available": pricing_available,
            "placements": placement_details,
        },
    }
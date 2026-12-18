from datetime import datetime, timezone

from flask import abort

from app.extensions import db
from app.models import (
    AdvertisingRequest,
    AdvertisingCampaign,
    AdvertisingMedia,
    AdvertisingPayment,
    CampaignMedia,
)
from decimal import Decimal
from app.advertising.services.ad_cache import (
    invalidate_campaign_cache,
)
from app.advertising.services.campaigns import (
    validate_destination_url,
)

from app.advertising.services.catalog import get_placement_price


SUCCESSFUL_PAYMENT_STATUSES = {
    "success",
    "successful",
    "paid",
    "completed",
}


def get_campaign_request(request_id, source):
    """
    Retrieve a campaign request for its intended submission workflow.
    """
    ad_request = AdvertisingRequest.query.filter_by(
        id=request_id,
        source=source,
    ).first()

    if not ad_request:
        abort(404, description="Campaign request not found.")

    return ad_request


def get_campaign_and_request(request_id, source):
    ad_request = get_campaign_request(request_id, source)

    campaign = AdvertisingCampaign.query.filter_by(
        request_id=ad_request.id,
    ).first()

    if not campaign:
        abort(404, description="Campaign not found.")

    return ad_request, campaign


def validate_campaign_media(campaign, source):
    """
    Require at least one approved, ready media asset.

    Admin campaigns may reuse admin-owned media.
    Advertiser campaigns must use media belonging to their request.
    """
    links = CampaignMedia.query.filter_by(
        campaign_id=campaign.id,
    ).all()

    if not links:
        abort(
            400,
            description="Attach at least one approved media asset.",
        )

    media_ids = [link.media_id for link in links]

    media_items = AdvertisingMedia.query.filter(
        AdvertisingMedia.id.in_(media_ids),
    ).all()

    media_by_id = {
        media.id: media for media in media_items
    }

    for media_id in media_ids:
        media = media_by_id.get(media_id)

        if not media:
            abort(
                400,
                description="A campaign media asset could not be found.",
            )

        if not media.is_approved():
            abort(
                400,
                description=(
                    f"Media {media.id} is not approved and ready."
                ),
            )

        if not media.original_url:
            abort(
                400,
                description=(
                    f"Media {media.id} does not have a usable URL."
                ),
            )

        if media.media_type not in {"image", "gif", "video"}:
            abort(
                400,
                description=(
                    f"Media {media.id} has an unsupported media type."
                ),
            )

        if source == "admin":
            if getattr(media, "owner_type", None) != "admin":
                abort(
                    400,
                    description=(
                        "Admin campaigns can only use admin-owned media."
                    ),
                )
        else:
            if getattr(media, "request_id", None) != campaign.request_id:
                abort(
                    400,
                    description=(
                        "Advertiser campaigns can only use their "
                        "own request's media."
                    ),
                )


def validate_network_campaign(campaign):
    """
    Validate admin-only third-party network integrations.

    Network code must pass administrative review
    before activation.
    """

    ad_request = campaign.request

    if not ad_request or ad_request.source != "admin":
        abort(
            403,
            description=(
                "Advertising network integrations are "
                "restricted to administrators."
            ),
        )

    ad_network = (
        campaign.ad_network or "custom_html"
    ).strip().lower()

    if ad_network == "custom_html":
        return

    allowed_networks = {
        "google_adsense",
        "monetag",
        "adsterra",
        "other",
    }

    allowed_code_types = {
        "html",
        "script",
        "external_script",
    }

    if ad_network not in allowed_networks:
        abort(
            400,
            description="Unsupported advertising network.",
        )

    if campaign.code_type not in allowed_code_types:
        abort(
            400,
            description="Unsupported advertising code type.",
        )

    if (
        not campaign.html_code
        or not campaign.html_code.strip()
    ):
        abort(
            400,
            description="Advertising network code is required.",
        )

    if len(campaign.html_code) > 50000:
        abort(
            400,
            description="Advertising network code is too long.",
        )

    if campaign.html_review_status != "approved":
        abort(
            400,
            description=(
                "Advertising network integration has not "
                "been approved."
            ),
        )


def validate_successful_payment(ad_request, campaign):
    """
    Require a positive successful payment linked to this request.

    Adapt the amount/currency checks if your payment model stores
    its canonical transaction amount in a different field.
    """
    payments = AdvertisingPayment.query.filter_by(
        request_id=ad_request.id,
    ).all()

    for payment in payments:
        status = (
            getattr(payment, "status", "") or ""
        ).strip().lower()

        if status not in SUCCESSFUL_PAYMENT_STATUSES:
            continue

        try:
            amount = float(payment.amount)
        except (TypeError, ValueError):
            continue

        if amount > 0:
            return payment

    abort(
        402,
        description=(
            "A successful advertiser payment is required "
            "before campaign activation."
        ),
    )


def validate_campaign_for_activation(campaign):
    """
    Validate the campaign's budget, schedule, and placements
    before activation.

    Does not require advertiser payment or advertiser moderation.
    """

    if campaign.budget is None:
        abort(
            400,
            description="Campaign budget is required.",
        )

    try:
        budget = Decimal(str(campaign.budget))
    except (TypeError, ValueError, ArithmeticError):
        abort(
            400,
            description="Campaign budget is invalid.",
        )

    if not budget.is_finite() or budget <= 0:
        abort(
            400,
            description="Campaign budget must be greater than zero.",
        )

    if not campaign.currency:
        abort(
            400,
            description="Campaign currency is required.",
        )

    if not campaign.start_date or not campaign.end_date:
        abort(
            400,
            description="Campaign start and end dates are required.",
        )

    if campaign.end_date < campaign.start_date:
        abort(
            400,
            description="Campaign end date cannot precede its start date.",
        )

    targets = list(campaign.targets or [])

    if not targets:
        abort(
            400,
            description="Select at least one valid advertising placement.",
        )

    seen = set()

    for target in targets:
        platform = (target.platform or "").strip().lower()
        placement = (target.placement or "").strip().lower()
        key = (platform, placement)

        if key in seen:
            abort(
                400,
                description="Campaign contains duplicate placements.",
            )

        seen.add(key)

        try:
            catalog_price = get_placement_price(
                platform,
                placement,
            )
        except (ValueError, TypeError, ArithmeticError):
            abort(
                400,
                description=(
                    f"Invalid placement: {platform}/{placement}."
                ),
            )

        try:
            saved_price = Decimal(str(target.price))
        except (TypeError, ValueError, ArithmeticError):
            abort(
                400,
                description="A placement has an invalid catalog price.",
            )

        saved_currency = (
            target.currency or ""
        ).strip().upper()

        if (
            saved_currency != "NGN"
            or saved_price != catalog_price
        ):
            abort(
                400,
                description=(
                    f"Placement price is invalid for "
                    f"{platform}/{placement}. Update the campaign "
                    "placement prices before activation."
                ),
            )


def activate_campaign(
    request_id,
    source,
    admin_id=None,
):
    """
    Activate a campaign after validating its workflow requirements.

    Admin submissions do not require payment.
    Advertiser submissions require confirmed payment.

    The campaign's scheduled start/end dates remain in effect.
    """
    ad_request, campaign = get_campaign_and_request(
        request_id,
        source,
    )

    if campaign.status != "draft":
        abort(
            400,
            description=(
                "This campaign cannot be submitted "
                "from its current state."
            ),
        )

    completed_steps = set(
        campaign.completed_steps or []
    )

    is_network = (
        (campaign.ad_network or "custom_html").strip().lower()
        != "custom_html"
    )

    if is_network:
        if source != "admin":
            abort(
                403,
                description=(
                    "Advertising network integrations are "
                    "restricted to administrators."
                ),
            )

    else:
        destination_url, destination_error = validate_destination_url(
            campaign.destination_url
        )
    
        if destination_error:
            abort(
                400,
                description=destination_error,
            )

        campaign.destination_url = destination_url

    if source == "admin":

        if is_network:
            required_steps = {1, 2, 3}
        else:
            required_steps = {1, 2, 3, 5}

    else:

        required_steps = {1, 2, 3, 4, 5, 6}

    missing_steps = sorted(
        required_steps - completed_steps
    )

    if missing_steps:
        abort(
            400,
            description="Campaign setup is incomplete.",
        )

    if is_network:
        # Network integrations are free admin-managed integrations.
        # They do not require advertiser budget or campaign dates.
        validate_network_campaign(campaign)
    
        if not campaign.targets:
            abort(
                400,
                description=(
                    "Select at least one placement for this "
                    "advertising network integration."
                ),
            )
    
    else:
        validate_campaign_for_activation(campaign)
        validate_campaign_media(campaign, source)

    if source == "admin":
        if admin_id is None:
            abort(401, description="Admin account not found.")

        # No payment requirement for admin-created campaigns.
    else:
        # Do not trust the frontend's claim that payment succeeded.
        # Verify the stored payment record on the server.
        validate_successful_payment(ad_request, campaign)

    now = datetime.now(timezone.utc).replace(tzinfo=None)

    campaign.status = "active"
    ad_request.status = "active"

    # The media has already been moderated and validated.
    # Record that the request's moderation workflow is complete.
    ad_request.moderation_status = "approved"
    ad_request.moderated_at = now

    if source == "admin":
        ad_request.moderated_by = admin_id

    ad_request.moderation_reason = None

    db.session.commit()
  
    invalidate_campaign_cache(
        campaign_id=campaign.id,
    )

    return ad_request, campaign
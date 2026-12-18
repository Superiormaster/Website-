from datetime import datetime
from decimal import Decimal
import secrets
from urllib.parse import urlparse

from flask import current_app
from sqlalchemy.exc import SQLAlchemyError

from ...extensions import db
from ...models import (
    AdvertisingRequest,
    AdvertisingCampaign,
    AdvertisingCampaignTarget,
    AdvertisingCampaignAudience,
    AdvertisingMedia,
    CampaignMedia,
)
from app.services.currency import convert_amount_with_fallback

from .catalog import (
    PLACEMENT_SPECS,
    VALID_FORMATS,
    get_placement_spec,
    validate_campaign_format,
    get_placement_price,
)


ALLOWED_CURRENCIES = {
    "NGN",
    "USD",
    "EUR",
    "GBP",
}

CROSS_PLATFORM_FORMAT = "cross_platform_campaign"

VALID_PLATFORM_SCOPES = {
    "superior-news",
    "tribe",
    "both",
}

ALLOWED_AD_NETWORKS = {
    "custom_html",
    "google_adsense",
    "monetag",
    "adsterra",
    "other",
}

ALLOWED_CODE_TYPES = {
    "html",
    "script",
    "external_script",
}


def is_network_campaign(campaign):
    return (
        (campaign.ad_network or "custom_html").strip().lower()
        != "custom_html"
    )


def get_next_campaign_step(campaign, current_step):
    """
    Admin network campaigns skip the Creative step.
    Advertiser campaigns always use the normal workflow.
    """

    ad_request = campaign.request

    is_admin_network = (
        ad_request
        and ad_request.source == "admin"
        and is_network_campaign(campaign)
    )

    if is_admin_network and current_step == 4:
        return 6

    return min(current_step + 1, 6)


def clear_campaign_media(campaign):
    """
    Remove creative attachments when switching to a network campaign.
    """

    CampaignMedia.query.filter_by(
        campaign_id=campaign.id
    ).delete(
        synchronize_session=False
    )


def validate_network_code(ad_network, code_type, html_code):
    if ad_network not in ALLOWED_AD_NETWORKS:
        raise ValueError("Unsupported advertising network.")

    if code_type not in ALLOWED_CODE_TYPES:
        raise ValueError("Unsupported advertising code type.")

    if ad_network == "custom_html":
        return

    if not isinstance(html_code, str) or not html_code.strip():
        raise ValueError(
            "Please provide your advertising network code."
        )

    if len(html_code) > 50000:
        raise ValueError(
            "Advertising code cannot exceed 50,000 characters."
        )


def normalize_platform_scope(value):
    value = (value or "").strip().lower()

    if value not in VALID_PLATFORM_SCOPES:
        raise ValueError(
            "Select Superior News, Tribe, or both platforms."
        )

    return value


def validate_format_for_scope(platform_scope, ad_format):
    platform_scope = normalize_platform_scope(
        platform_scope
    )

    ad_format = (ad_format or "").strip().lower()

    if not ad_format:
        raise ValueError(
            "Please select an advertising format."
        )

    if platform_scope == "both":
        if ad_format != CROSS_PLATFORM_FORMAT:
            raise ValueError(
                "Cross-platform campaigns must use the "
                "cross-platform campaign format."
            )

        return ad_format

    return validate_campaign_format(
        platform_scope,
        ad_format,
    )


# The minimum is defined once in the platform's base currency.
MINIMUM_CAMPAIGN_BUDGET_NGN = Decimal("5000")


def validate_destination_url(value):
    value = (value or "").strip()

    if not value:
        return None, "Destination URL is required."

    if len(value) > 2048:
        return None, "Destination URL is too long."

    try:
        parsed = urlparse(value)
        hostname = parsed.hostname

        if (
            parsed.scheme != "https"
            or not hostname
            or "." not in hostname
            or parsed.username
            or parsed.password
        ):
            return None, (
                "Enter a valid HTTPS destination URL."
            )

    except ValueError:
        return None, "Enter a valid destination URL."

    return value, None

def get_minimum_campaign_budget(currency="NGN"):
    """
    Return the minimum campaign budget converted from NGN
    into the requested campaign currency.
    """

    currency = (currency or "NGN").upper()

    if currency not in ALLOWED_CURRENCIES:
        raise ValueError(
            "Invalid campaign currency."
        )

    if currency == "NGN":
        return {
            "amount": MINIMUM_CAMPAIGN_BUDGET_NGN,
            "currency": "NGN",
            "base_amount": MINIMUM_CAMPAIGN_BUDGET_NGN,
            "base_currency": "NGN",
            "conversion_fallback": False,
        }

    conversion = convert_amount_with_fallback(
        MINIMUM_CAMPAIGN_BUDGET_NGN,
        "NGN",
        currency,
    )

    return {
        "amount": Decimal(
            str(conversion["amount"])
        ),
        "currency": conversion["currency"],
        "base_amount": MINIMUM_CAMPAIGN_BUDGET_NGN,
        "base_currency": "NGN",
        "conversion_fallback": conversion.get(
            "fallback",
            False,
        ),
    }


def generate_public_token():
    return secrets.token_urlsafe(32)


def validate_campaign_name(name):
    name = (name or "").strip()

    if not name:
        return None, "Campaign name is required."

    if len(name) > 200:
        return None, "Campaign name is too long."

    return name, None


def create_campaign_request(
    *,
    source,
    advertiser=None,
    admin=None,
    company_name=None,
    contact_name=None,
    email=None,
    phone=None,
    name="Untitled Campaign",
    platform=None,
    placement=None,
    ad_format=None,
    platform_scope=None,
):
    """
    Create a campaign request and its draft campaign.

    source:
        public -> advertiser-created
        admin  -> admin-created

    For admin-created campaigns, no advertiser/payment
    relationship is required.
    """

    source = (source or "").strip().lower()

    if source not in {"public", "admin"}:
        raise ValueError("Invalid campaign source.")

    if source == "public":

        if not advertiser:
            raise ValueError(
                "Advertiser account is required."
            )

        if not advertiser.is_active:
            raise ValueError(
                "Advertiser account is disabled."
            )

        if not advertiser.company_name:
            raise ValueError(
                "Please complete your company information first."
            )

        if not advertiser.contact_name:
            raise ValueError(
                "Please complete your company information first."
            )

        company_name = advertiser.company_name
        contact_name = advertiser.contact_name
        email = advertiser.email
        phone = advertiser.phone

    else:
        if not admin:
            raise ValueError(
                "Admin account is required."
            )

        if not company_name:
            company_name = "Superior Ads"

        if not contact_name:
            contact_name = admin.username

        if not email:
            email = None

    platform = (
        platform or ""
    ).strip().lower()

    placement = (
        placement or ""
    ).strip().lower()

    name, error = validate_campaign_name(name)

    if error:
        raise ValueError(error)

    # Validate platform and placement only when provided.
    # Both can be omitted when creating a blank campaign draft.
    
    if platform_scope:
        platform_scope = normalize_platform_scope(
            platform_scope
        )
    elif platform:
        platform_scope = platform
    elif placement:
        raise ValueError(
            "A platform is required when specifying a placement."
        )
    
    if platform_scope:
        if platform_scope == "both":
            if platform and platform not in PLACEMENT_SPECS:
                raise ValueError(
                    f"Invalid advertising platform: {platform}"
                )
    
            if ad_format:
                ad_format = validate_format_for_scope(
                    platform_scope,
                    ad_format,
                )
    
        else:
            if platform_scope not in PLACEMENT_SPECS:
                raise ValueError(
                    f"Invalid advertising platform: {platform_scope}"
                )
    
            if platform and platform != platform_scope:
                raise ValueError(
                    "The selected platform does not match "
                    "the campaign scope."
                )
    
            platform = platform_scope
    
            if ad_format:
                ad_format = validate_format_for_scope(
                    platform_scope,
                    ad_format,
                )
    
    if placement and not platform:
        raise ValueError(
            "A platform is required when specifying a placement."
        )
    
    if placement:
        spec = get_placement_spec(
            platform,
            placement,
        )
    
        if not spec:
            raise ValueError(
                f"Placement {placement} is not available "
                f"for {platform}."
            )

    if source == "public":

        currency = (
            advertiser.currency or "NGN"
        ).upper()

    else:
        currency = "NGN"

    if currency not in ALLOWED_CURRENCIES:
        currency = "NGN"

    try:

        ad_request = AdvertisingRequest(
            public_token=generate_public_token(),

            source=source,

            advertiser_user_id=(
                advertiser.id
                if advertiser
                else None
            ),

            created_by_admin_id=(
                admin.id
                if admin
                else None
            ),

            company_name=company_name,

            contact_name=contact_name,

            email=email,

            phone=phone,

            status="draft",
        )

        db.session.add(ad_request)
        db.session.flush()

        campaign = AdvertisingCampaign(
            request_id=ad_request.id,

            name=name,
            format=ad_format,
            platform_scope=platform_scope,

            description=None,

            status="draft",

            creation_step=1,

            completed_steps=[],

            currency=currency,
            destination_url=None,

            budget=None,

            start_date=None,

            end_date=None,

            impression_limit=None,

            click_limit=None,

            impressions=0,

            clicks=0,
        )

        db.session.add(campaign)
        db.session.flush()

        if placement:

            price=get_placement_price(
                platform,
                placement,
            )

            target = AdvertisingCampaignTarget(
                campaign_id=campaign.id,

                platform=platform,

                placement=placement,

                price=price,

                currency=currency,
            )

            db.session.add(target)

        db.session.commit()

        return ad_request, campaign

    except SQLAlchemyError:

        db.session.rollback()

        current_app.logger.exception(
            "Failed to create advertising campaign"
        )

        raise

def update_campaign(
    *,
    ad_request,
    campaign,
    data,
):
    """
    Shared campaign draft updater.

    Used by both advertisers and admins.
    """

    if campaign.status != "draft":
        raise ValueError(
            "This campaign can no longer be edited."
        )

    if not isinstance(data, dict):
        raise ValueError(
            "Invalid campaign data."
        )

    step = data.get("step")

    try:
        step = int(step)
    except (TypeError, ValueError):
        raise ValueError(
            "Invalid campaign step."
        )

    if step not in range(1, 7):
        raise ValueError(
            "Invalid campaign step."
        )

    if step == 1:

        if "name" in data:

            name, error = validate_campaign_name(
                data.get("name")
            )

            if error:
                raise ValueError(error)

            campaign.name = name

        if "description" in data:

            campaign.description = (
                data.get("description") or ""
            ).strip()
  
        if "format" in data or "ad_format" in data:
            ad_format = (
                data.get("format")
                or data.get("ad_format")
                or ""
            ).strip().lower()
        
            platform_scope = (
                data.get("platform_scope")
                or campaign.platform_scope
                or ""
            ).strip().lower()
        
            if not platform_scope:
                raise ValueError(
                    "Please select an advertising platform."
                )
        
            ad_format = validate_format_for_scope(
                platform_scope,
                ad_format,
            )
        
            campaign.platform_scope = platform_scope
            campaign.format = ad_format
  
        if "platform_scope" in data:
            campaign.platform_scope = normalize_platform_scope(
                data.get("platform_scope")
            )
        
            # Revalidate the existing format if the scope changes.
            if campaign.format:
                campaign.format = validate_format_for_scope(
                    campaign.platform_scope,
                    campaign.format,
                )
  
        # ------------------------------------------
        # ADMIN-ONLY NETWORK CONFIGURATION
        # ------------------------------------------

        network_fields = {
            "ad_network",
            "code_type",
            "html_code",
        }

        submitted_network_fields = (
            network_fields.intersection(data.keys())
        )

        is_admin_request = (
            ad_request.source == "admin"
        )

        # Advertisers cannot configure or modify ad networks.
        if submitted_network_fields and not is_admin_request:
            raise ValueError(
                "Advertising network configuration is restricted "
                "to administrators."
            )

        # Determine the network configuration that will be saved.
        if is_admin_request:

            previous_network = (
                campaign.ad_network or "custom_html"
            ).strip().lower()

            ad_network = (
                data.get("ad_network", previous_network)
                or "custom_html"
            ).strip().lower()

            code_type = (
                data.get("code_type", campaign.code_type)
                or "html"
            ).strip().lower()

            html_code = data.get(
                "html_code",
                campaign.html_code or "",
            )

            if not isinstance(html_code, str):
                raise ValueError(
                    "Advertising network code must be text."
                )

            validate_network_code(
                ad_network,
                code_type,
                html_code,
            )

            is_network = ad_network != "custom_html"

        else:
            # Existing advertiser campaigns must remain ordinary
            # campaigns, even if an old record contains network data.
            if is_network_campaign(campaign):
                raise ValueError(
                    "Advertiser campaigns cannot use advertising "
                    "network integrations."
                )

            is_network = False

        # ------------------------------------------
        # DESTINATION URL
        # ------------------------------------------
        # Normal campaigns require a valid HTTPS destination.
        # Admin network integrations do not: the provider's
        # approved code handles its own destination/click-through.

        if not is_network:

            destination_url = data.get(
                "destination_url",
                campaign.destination_url,
            )

            destination_url, error = validate_destination_url(
                destination_url
            )

            if error:
                raise ValueError(error)

            campaign.destination_url = destination_url

        else:
            # Do not require or validate a destination URL for
            # administrator-managed network integrations.
            campaign.destination_url = None

        # ------------------------------------------
        # SAVE ADMIN-ONLY NETWORK CONFIGURATION
        # ------------------------------------------

        if is_admin_request:

            network_changed = (
                previous_network != ad_network
            )

            code_changed = (
                (campaign.html_code or "") != html_code
            )

            code_type_changed = (
                (campaign.code_type or "html") != code_type
            )

            campaign.ad_network = ad_network
            campaign.code_type = code_type

            if ad_network == "custom_html":

                campaign.html_code = None

                if previous_network != "custom_html":
                    campaign.html_review_status = None

                    completed = list(
                        campaign.completed_steps or []
                    )

                    campaign.completed_steps = [
                        item for item in completed
                        if item != 5
                    ]

            else:

                campaign.html_code = html_code

                # Network integrations use provider code rather
                # than uploaded campaign creative.
                clear_campaign_media(campaign)

                completed = list(
                    campaign.completed_steps or []
                )

                campaign.completed_steps = [
                    item for item in completed
                    if item != 5
                ]

                # Any network configuration change requires
                # fresh administrator review before execution.
                if (
                    network_changed
                    or code_changed
                    or code_type_changed
                ):
                    campaign.html_review_status = "pending"
    
    elif step == 2:

        ad_format = data.get("format", campaign.format)

        if not ad_format:
            raise ValueError("Campaign format is required.")
        
        # A single campaign can target multiple placements on
        # the same platform. This design uses one format per campaign.
        platform_scope = campaign.platform_scope

        if not platform_scope:
            raise ValueError(
                "Campaign platform scope is required."
            )
        
        if platform_scope == "both":
            if campaign.format != CROSS_PLATFORM_FORMAT:
                raise ValueError(
                    "Invalid cross-platform campaign format."
                )
        else:
            validate_format_for_scope(
                platform_scope,
                campaign.format,
            )
        
        targets_data = data.get("targets")
        
        if not isinstance(targets_data, list) or not targets_data:
            raise ValueError(
                "Select at least one advertising placement."
            )
        
        unique_targets = []
        seen = set()
        
        for target_data in targets_data:
            if not isinstance(target_data, dict):
                raise ValueError("Invalid target configuration.")
        
            platform = (
                target_data.get("platform") or ""
            ).strip().lower()
        
            placement = (
                target_data.get("placement") or ""
            ).strip().lower()
        
            if platform not in PLACEMENT_SPECS:
                raise ValueError(
                    f"Invalid advertising platform: {platform}"
                )
        
            if platform_scope != "both" and platform != platform_scope:
                raise ValueError(
                    "The selected placement does not match "
                    "the campaign platform."
                )
        
            spec = get_placement_spec(platform, placement)
        
            if not spec:
                raise ValueError(
                    f"Placement {placement} is not available "
                    f"for {platform}."
                )
        
            key = (platform, placement)
        
            if key in seen:
                continue
        
            seen.add(key)
        
            unique_targets.append({
                "platform": platform,
                "placement": placement,
            })
        
        if not unique_targets:
            raise ValueError(
                "Select at least one valid advertising placement."
            )

        AdvertisingCampaignTarget.query.filter_by(
            campaign_id=campaign.id
        ).delete(
            synchronize_session=False
        )

        for target_data in unique_targets:

            target = AdvertisingCampaignTarget(
                campaign_id=campaign.id,

                platform=target_data["platform"],

                placement=target_data["placement"],

                price=get_placement_price(
                    target_data["platform"],
                    target_data["placement"],
                ),

                currency=campaign.currency,
            )

            db.session.add(target)

    elif step == 3:

        audience_data = data.get("audience")

        if not isinstance(audience_data, dict):
            raise ValueError(
                "Audience configuration is required."
            )

        if audience_data is None:
            pass

        else:

            audience_type = (
                audience_data.get("audience_type")
                or "broad"
            ).strip().lower()
    
            if audience_type not in {
                "broad",
                "custom",
            }:
                raise ValueError(
                    "Invalid audience type."
                )
    
            optimization = (
                audience_data.get("optimization")
                or "platform_optimized"
            ).strip().lower()
    
            if optimization not in {
                "platform_optimized",
            }:
                raise ValueError(
                    "Invalid audience optimization."
                )
    
            gender = (
                audience_data.get("gender")
                or "all"
            ).strip().lower()
    
            if gender not in {
                "all",
                "male",
                "female",
            }:
                raise ValueError(
                    "Invalid gender selection."
                )
    
            locations = audience_data.get(
                "locations",
                [],
            )
    
            interests = audience_data.get(
                "interests",
                [],
            )
    
            languages = audience_data.get(
                "languages",
                [],
            )
    
            if not isinstance(locations, list):
                raise ValueError(
                    "Locations must be an array."
                )
    
            if not isinstance(interests, list):
                raise ValueError(
                    "Interests must be an array."
                )
    
            if not isinstance(languages, list):
                raise ValueError(
                    "Languages must be an array."
                )
    
            min_age = audience_data.get(
                "min_age"
            )
    
            max_age = audience_data.get(
                "max_age"
            )
    
            if audience_type == "custom":
    
                try:
                    min_age = int(min_age)
                    max_age = int(max_age)
                except (TypeError, ValueError):
    
                    raise ValueError(
                        "Invalid age range."
                    )
    
                if min_age < 13 or max_age > 100:
                    raise ValueError(
                        "Age must be between 13 and 100."
                    )
    
                if min_age > max_age:
                    raise ValueError(
                        "Minimum age cannot exceed maximum age."
                    )
    
            else:
    
                min_age = None
                max_age = None
                gender = "all"
                locations = []
                interests = []
                languages = []
    
            audience = campaign.audience
    
            if audience is None:
    
                audience = AdvertisingCampaignAudience(
                    campaign_id=campaign.id
                )
    
                db.session.add(audience)
    
            audience.audience_type = audience_type
            audience.min_age = min_age
            audience.max_age = max_age
            audience.gender = gender
            audience.locations = locations
            audience.interests = interests
            audience.languages = languages
            audience.optimization = optimization

    elif step == 4:

        # GET ADVERTISER CURRENCY
        # ------------------------------------------
        # ------------------------------------------
        if ad_request.advertiser_user_id:
            advertiser = ad_request.advertiser_user

            account_currency = (
                advertiser.currency or "NGN"
            ).upper()
        else:
            # Admin-created campaigns use NGN.
            account_currency = "NGN"

        if account_currency not in ALLOWED_CURRENCIES:
            account_currency = "NGN"

        # All campaign budgets are stored in NGN.
        campaign.currency = "NGN"

        AdvertisingCampaignTarget.query.filter_by(
            campaign_id=campaign.id
        ).update(
            {"currency": "NGN"},
            synchronize_session=False,
        )

        # ------------------------------------------
        # ORIGINAL CAMPAIGN BUDGET AND CURRENCY
        # ------------------------------------------

        if "budget" in data or "currency" in data:

            # If the user changes only the currency, retain
            # the existing numeric budget. Never silently
            # convert the existing budget during this step.
            current_budget = campaign.budget

            raw_budget = data.get(
                "budget",
                current_budget,
            )

            if raw_budget is None or raw_budget == "":
                raise ValueError(
                    "Please enter a campaign budget."
                )

            try:
                entered_budget = Decimal(
                    str(raw_budget)
                )
            except (
                TypeError,
                ValueError,
                ArithmeticError,
            ):
                raise ValueError(
                    "Please enter a valid campaign budget."
                )

            if (
                not entered_budget.is_finite()
                or entered_budget <= 0
            ):
                raise ValueError(
                    "Budget must be greater than zero."
                )

            # ------------------------------------------
            # DETERMINE SELECTED CURRENCY
            # ------------------------------------------
            if "currency" in data:
                selected_currency = (
                    data.get("currency") or ""
                ).strip().upper()
            
            elif campaign.currency:
                selected_currency = campaign.currency.upper()
            
            elif (
                ad_request.advertiser_user_id
                and ad_request.advertiser_user
            ):
                selected_currency = (
                    ad_request.advertiser_user.currency or "NGN"
                ).upper()
            
            else:
                selected_currency = "NGN"
            
            if selected_currency not in ALLOWED_CURRENCIES:
                raise ValueError("Unsupported campaign currency.")
            
            
            # ------------------------------------------
            # GET BUDGET AMOUNT
            # ------------------------------------------
            raw_budget = data.get(
                "budget",
                campaign.budget,
            )
            
            if raw_budget is None or raw_budget == "":
                raise ValueError("Please enter a campaign budget.")
            
            try:
                entered_budget = Decimal(str(raw_budget))
            except (TypeError, ValueError, ArithmeticError):
                raise ValueError("Please enter a valid campaign budget.")
            
            if not entered_budget.is_finite() or entered_budget <= 0:
                raise ValueError("Budget must be greater than zero.")
            
            
            # ------------------------------------------
            # VALIDATE MINIMUM BUDGET
            # ------------------------------------------
            if selected_currency == "NGN":
                minimum_budget = MINIMUM_CAMPAIGN_BUDGET_NGN
            
            else:
                try:
                    conversion = convert_amount_with_fallback(
                        MINIMUM_CAMPAIGN_BUDGET_NGN,
                        "NGN",
                        selected_currency,
                    )
                except Exception:
                    current_app.logger.exception(
                        "Minimum campaign budget conversion failed."
                    )
                    raise ValueError(
                        "The exchange rate is temporarily unavailable. "
                        "Your budget has not been saved. Please try again."
                    )
            
                if conversion.get("fallback", False):
                    raise ValueError(
                        "The exchange rate is currently unavailable. "
                        "Your budget has not been saved. Please try again."
                    )
            
                if (
                    str(conversion.get("currency", "")).upper()
                    != selected_currency
                ):
                    raise ValueError(
                        "Could not validate the minimum campaign budget."
                    )
            
                try:
                    minimum_budget = Decimal(
                        str(conversion["amount"])
                    )
                except (KeyError, TypeError, ValueError, ArithmeticError):
                    raise ValueError(
                        "Could not validate the minimum campaign budget."
                    )
            
                if (
                    not minimum_budget.is_finite()
                    or minimum_budget <= 0
                ):
                    raise ValueError(
                        "Could not validate the minimum campaign budget."
                    )
            
            if entered_budget < minimum_budget:
                raise ValueError(
                    f"Minimum campaign budget is "
                    f"{minimum_budget.quantize(Decimal('0.01'))} "
                    f"{selected_currency}."
                )
            
            
            # ------------------------------------------
            # SAVE ORIGINAL AMOUNT AND CURRENCY
            # ------------------------------------------
            campaign.budget = entered_budget.quantize(
                Decimal("0.01")
            )
            
            campaign.currency = selected_currency
            
            # Placement catalog prices are denominated in NGN.
            # Keep target prices in NGN regardless of campaign currency.
            AdvertisingCampaignTarget.query.filter_by(
                campaign_id=campaign.id
            ).update(
                {"currency": "NGN"},
                synchronize_session=False,
            )

        # ------------------------------------------
        # IMPRESSION LIMIT
        # ------------------------------------------
        if "impression_limit" in data:

            value = data.get("impression_limit")

            if value in (None, ""):
                campaign.impression_limit = None
            else:
                try:
                    value = int(value)
                except (TypeError, ValueError):
                    raise ValueError(
                        "Invalid impression limit."
                    )

                if value <= 0:
                    raise ValueError(
                        "Impression limit must be greater than zero."
                    )

                campaign.impression_limit = value

        # ------------------------------------------
        # CLICK LIMIT
        # ------------------------------------------
        if "click_limit" in data:

            value = data.get("click_limit")

            if value in (None, ""):
                campaign.click_limit = None
            else:
                try:
                    value = int(value)
                except (TypeError, ValueError):
                    raise ValueError(
                        "Invalid click limit."
                    )

                if value <= 0:
                    raise ValueError(
                        "Click limit must be greater than zero."
                    )

                campaign.click_limit = value

        # ------------------------------------------
        # START DATE
        # ------------------------------------------
        if "start_date" in data:

            start_date = data.get("start_date")

            if not start_date:
                raise ValueError(
                    "Start date is required."
                )

            try:
                campaign.start_date = datetime.strptime(
                    start_date,
                    "%Y-%m-%d",
                )
            except (TypeError, ValueError):
                raise ValueError(
                    "Invalid start date. Expected YYYY-MM-DD."
                )

        # ------------------------------------------
        # END DATE
        # ------------------------------------------
        if "end_date" in data:

            end_date = data.get("end_date")

            if not end_date:
                raise ValueError(
                    "End date is required."
                )

            try:
                campaign.end_date = datetime.strptime(
                    end_date,
                    "%Y-%m-%d",
                )
            except (TypeError, ValueError):
                raise ValueError(
                    "Invalid end date. Expected YYYY-MM-DD."
                )

        # ------------------------------------------
        # VALIDATE DATES AND BUDGET
        # ------------------------------------------
        if campaign.start_date and campaign.end_date:
            if campaign.end_date < campaign.start_date:
                raise ValueError(
                    "End date cannot be earlier than start date."
                )

        if not campaign.start_date:
            raise ValueError("Start date is required.")

        if not campaign.end_date:
            raise ValueError("End date is required.")

        if (
            campaign.budget is None
            or campaign.budget < MINIMUM_CAMPAIGN_BUDGET_NGN
        ):
            raise ValueError(
                "Campaign budget must be at least NGN 5,000.00."
            )
  
    # ==========================================
    # STEP 5 — CREATIVE
    # ==========================================

    elif step == 5:

        if is_network_campaign(campaign):
            raise ValueError(
                "Network campaigns do not require a creative upload."
            )

        media_id = data.get("media_id")

        if not media_id:
            raise ValueError(
                "Please select an approved creative asset."
            )

        media = (
            AdvertisingMedia.query
            .filter_by(id=media_id)
            .first()
        )

        if not media:
            raise ValueError("Media not found.")

        if (
            ad_request.advertiser_user_id
            and media.advertiser_id != ad_request.advertiser_user_id
        ):
            raise ValueError("You do not own this media.")

        if not media.is_approved():
            raise ValueError(
                "This media is not approved for advertising."
            )

        existing = CampaignMedia.query.filter_by(
            campaign_id=campaign.id,
            media_id=media.id,
        ).first()

        if not existing:
            db.session.add(
                CampaignMedia(
                    campaign_id=campaign.id,
                    media_id=media.id,
                )
            )

    # ==========================================
    # STEP 6 — REVIEW
    # ==========================================

    elif step == 6:

        pass

    completed_steps = list(
        campaign.completed_steps or []
    )

    if step not in completed_steps:
        completed_steps.append(step)

    campaign.completed_steps = sorted(
        set(completed_steps)
    )

    campaign.creation_step = get_next_campaign_step(
        campaign,
        step,
    )

    campaign.updated_at = datetime.utcnow()

    db.session.commit()

    return campaign
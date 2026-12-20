# app/advertising/catalog.py

from decimal import Decimal

from app.services.currency import convert_amount


BASE_CURRENCY = "NGN"

FORMAT_PLACEMENT_RULES = {
    "superior-news": {
        "sponsored_article": set(),
        "featured_promotion": {
            "homepage_banner",
            "article_banner",
            "in_content",
        },
    },
    "tribe": {
        "community_promotion": {
            "community_feed",
            "in_feed",
        },
        "brand_campaign": {
            "in_feed",
            "community_feed",
            "reels",
            "sports",
            "challenges",
        },
        "app_promotion": {
            "in_feed",
            "community_feed",
            "reels",
        },
    },
}
## FORMAT RULES
"""
"sponsored_post": {
            "in_feed",
            "community_feed",
        },
"""

## TRIBE SPONSORED POST
"""
"sponsored_post": {
                "name": "Sponsored Post",
        
                "description": (
                    "Promote a product, service, business, "
                    "or announcement through sponsored content "
                    "that appears in the Tribe feed or community "
                    "feed. Designed for campaigns that need "
                    "a clear message and engaging creative."
                ),
        
                "formats": [
                    "image",
                    "video",
                ],
            },
"""

## SUPERIOR NEWS SPONSORED POST

"""
"sponsored_article": {
                "name": "Sponsored Article",
        
                "description": (
                    "Promote your business, product, service, "
                    "or announcement through a dedicated "
                    "sponsored article. Suitable for brand "
                    "stories, product introductions, company "
                    "announcements, and educational content. "
                    "Published content must be clearly identified "
                    "as sponsored."
                ),
        
                "formats": [
                    "image",
                ],
            },
"""

PLACEMENT_SPECS = {
    "superior-news": {
        "title": "Superior News",

        "description": (
            "Advertising opportunities across Superior News."
        ),

        "placements": {
            "homepage_banner": {
                "name": "Homepage Banner",

                "description": (
                    "Large banner displayed on the "
                    "Superior News homepage."
                ),

                "width": 1200,
                "height": 300,
                "ratio": "4:1",

                "recommended": True,

                "formats": [
                    "image",
                    "video",
                ],

                "price": "153296",  # Was 150000
                "currency": "NGN",
            },

            "article_banner": {
                "name": "Article Banner",

                "description": (
                    "Banner displayed within and around "
                    "news articles."
                ),

                "width": 1200,
                "height": 300,
                "ratio": "4:1",

                "recommended": True,

                "formats": [
                    "image",
                    "video",
                ],

                "price": "102198",  # Was 100000
                "currency": "NGN",
            },

            "in_content": {
                "name": "In-Content",

                "description": (
                    "Creative displayed naturally "
                    "inside article content."
                ),

                "width": 800,
                "height": 450,
                "ratio": "16:9",

                "recommended": True,

                "formats": [
                    "image",
                    "video",
                ],

                "price": "76648",  # Was 75000
                "currency": "NGN",
            },
        },

        "formats": {
            "featured_promotion": {
                "name": "Featured Promotion",
        
                "description": (
                    "Give your product, service, campaign, "
                    "or announcement greater visibility through "
                    "selected advertising placements across "
                    "Superior News. Choose the placements that "
                    "best suit your campaign."
                ),
        
                "formats": [
                    "image",
                    "video",
                ],
            },
        },
    },

    "tribe": {
        "title": "Tribe",

        "description": (
            "Advertising opportunities across the "
            "Tribe discovery and community experience."
        ),

        "placements": {
            "in_feed": {
                "name": "In Feed",

                "description": (
                    "Native creative displayed inside "
                    "the Tribe feed."
                ),

                "width": 1080,
                "height": 1350,
                "ratio": "4:5",

                "recommended": True,

                "formats": [
                    "image",
                    "video",
                ],

                "price": "81758",  # Was 80000
                "currency": "NGN",
            },

            "reels": {
                "name": "Reels",

                "description": (
                    "Vertical creative displayed in "
                    "Tribe Reels."
                ),

                "width": 1080,
                "height": 1920,
                "ratio": "9:16",

                "recommended": True,

                "formats": [
                    "image",
                    "video",
                ],

                "price": "102198",  # Was 100000
                "currency": "NGN",
            },

            "community_feed": {
                "name": "Community Feed",

                "description": (
                    "Creative displayed inside Tribe "
                    "community feeds."
                ),

                "width": 1080,
                "height": 1350,
                "ratio": "4:5",

                "recommended": True,

                "formats": [
                    "image",
                    "video",
                ],

                "price": "61319",  # Was 60000
                "currency": "NGN",
            },

            "sports": {
                "name": "Tribe Sports",

                "description": (
                    "Creative displayed inside "
                    "Tribe sports."
                ),

                "width": 1080,
                "height": 1350,
                "ratio": "4:5",

                "recommended": True,

                "formats": [
                    "image",
                    "video",
                ],

                "price": "81758",  # Was 80000
                "currency": "NGN",
            },

            "challenges": {
                "name": "Tribe Challenges",

                "description": (
                    "Creative displayed inside "
                    "Tribe challenges."
                ),

                "width": 1080,
                "height": 1350,
                "ratio": "4:5",

                "recommended": True,

                "formats": [
                    "image",
                    "video",
                ],

                "price": "81758",  # Was 80000
                "currency": "NGN",
            },
        },

        "formats": {
            "community_promotion": {
                "name": "Community Promotion",
        
                "description": (
                    "Promote your product, service, event, "
                    "or campaign within relevant Tribe community "
                    "experiences. Designed to help your message "
                    "reach people around shared interests."
                ),
        
                "formats": [
                    "image",
                    "video",
                ],
            },
        
            "brand_campaign": {
                "name": "Brand Campaign",
        
                "description": (
                    "Build a broader campaign around your brand, "
                    "product, or service using multiple supported "
                    "Tribe placements. Suitable for increasing "
                    "brand awareness and promoting coordinated "
                    "marketing campaigns."
                ),
        
                "formats": [
                    "image",
                    "video",
                ],
            },
        
            "app_promotion": {
                "name": "App Promotion",
        
                "description": (
                    "Promote a mobile application, website, "
                    "digital product, or online service through "
                    "supported Tribe feed, community feed, "
                    "and Reels placements."
                ),
        
                "formats": [
                    "image",
                    "video",
                ],
            },
        },
    },
}


def get_placement_spec(
    platform,
    placement,
):
    platform = (
        platform or ""
    ).strip().lower()

    placement = (
        placement or ""
    ).strip().lower()

    return (
        PLACEMENT_SPECS
        .get(platform, {})
        .get("placements", {})
        .get(placement)
    )


def get_all_placement_specs():
    return PLACEMENT_SPECS


def get_placement_price(
    platform: str,
    placement: str,
) -> Decimal:

    spec = get_placement_spec(
        platform,
        placement,
    )

    if not spec:
        raise ValueError(
            f"Placement {placement} is not available "
            f"for {platform}."
        )

    price = spec.get("price")

    if price is None:
        raise ValueError(
            f"No pricing configuration exists "
            f"for {platform}/{placement}."
        )

    return Decimal(
        str(price)
    )


def get_all_placement_prices():

    result = {}

    for platform, platform_data in (
        PLACEMENT_SPECS.items()
    ):

        result[platform] = {}

        for placement, spec in (
            platform_data
            .get("placements", {})
            .items()
        ):

            result[platform][placement] = (
                Decimal(
                    str(spec["price"])
                )
            )

    return result


def calculate_targets_pricing(
    targets,
    currency,
):
    currency = (
        currency or BASE_CURRENCY
    ).upper()

    results = []

    total = Decimal("0")

    for target in targets:

        platform = (
            target.get("platform") or ""
        ).strip().lower()

        placement = (
            target.get("placement") or ""
        ).strip().lower()

        base_price = get_placement_price(
            platform,
            placement,
        )

        converted_price = convert_amount(
            base_price,
            BASE_CURRENCY,
            currency,
        )

        total += converted_price

        results.append({
            "platform": platform,

            "placement": placement,

            "base_price": float(
                base_price
            ),

            "base_currency": (
                BASE_CURRENCY
            ),

            "price": float(
                converted_price
            ),

            "currency": currency,
        })

    return {
        "currency": currency,

        "base_currency": (
            BASE_CURRENCY
        ),

        "targets": results,

        "total": float(total),
    }

cross_platform_formats = [
    {
        "id": "cross_platform_campaign",
        "platform": "both",
        "type": "format",
        "name": "Cross-Platform Campaign",
        "description": (
            "Coordinate a campaign across compatible "
            "Superior News and Tribe placements."
        ),
        "media_types": ["image", "video"],
        "available_placements": [],
    }
]

VALID_FORMATS = {
    "superior-news": {
        "sponsored_article",
        "featured_promotion",
    },
    "tribe": {
        "sponsored_post",
        "community_promotion",
        "brand_campaign",
        "app_promotion",
    },
}


def validate_campaign_format(platform, ad_format):
    platform = (platform or "").strip().lower()
    ad_format = (ad_format or "").strip().lower()

    allowed_formats = VALID_FORMATS.get(platform, set())

    if ad_format not in allowed_formats:
        raise ValueError(
            f"Format '{ad_format}' is not available "
            f"for platform '{platform}'."
        )

    return ad_format

def validate_format_targets(
    platform,
    ad_format,
    targets,
):
    platform = (
        platform or ""
    ).strip().lower()

    ad_format = (
        ad_format or ""
    ).strip().lower()

    targets = targets or []

    allowed_placements = (
        FORMAT_PLACEMENT_RULES
        .get(platform, {})
        .get(ad_format)
    )

    if allowed_placements is None:
        raise ValueError(
            "Unsupported format for this platform."
        )

    # Sponsored articles are content services and
    # do not require physical ad placements.
    if ad_format == "sponsored_article":
        if targets:
            raise ValueError(
                "Sponsored articles cannot use "
                "physical advertising placements."
            )

        return

    # All other formats in this configuration
    # require at least one compatible placement.
    if not targets:
        raise ValueError(
            "Select at least one advertising placement."
        )

    seen = set()

    for target in targets:
        placement = (
            target.get("placement") or ""
        ).strip().lower()

        target_platform = (
            target.get("platform") or platform
        ).strip().lower()

        if target_platform != platform:
            raise ValueError(
                "All placements must belong to "
                "the selected platform."
            )

        if placement not in allowed_placements:
            raise ValueError(
                f"Format '{ad_format}' cannot use "
                f"placement '{placement}'."
            )

        key = (
            target_platform,
            placement,
        )

        if key in seen:
            raise ValueError(
                f"Duplicate placement: {placement}."
            )

        seen.add(key)
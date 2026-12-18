from decimal import Decimal

DEFAULT_CURRENCY = "NGN"

DEFAULT_PLATFORM_ORDER = (
    "superior-news",
    "tribe",
)

CAMPAIGN_TIMEZONE = "Africa/Lagos"

PAUSE_ON_DAILY_IMPRESSION_LIMIT = True

CPM_RATES = {
    "superior-news": {
        "homepage_banner": Decimal("7000"),
        "article_banner": Decimal("7000"),
        "in_content": Decimal("7000"),
        "sidebar": Decimal("7000"),
    },
    "tribe": {
        "in_feed": Decimal("7000"),
        "reels": Decimal("7000"),
        "community_feed": Decimal("7000"),
        "sports": Decimal("7000"),
        "challenges": Decimal("7000"),
    },
}
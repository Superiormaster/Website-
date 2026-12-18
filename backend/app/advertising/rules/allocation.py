from decimal import Decimal, ROUND_DOWN

from app.advertising.services.catalog import get_placement_price


ZERO = Decimal("0.00")


def money(value):
    return Decimal(str(value)).quantize(
        Decimal("0.01")
    )


def build_campaign_allocation(
    campaign,
    selected_platform=None,
):
    """
    Allocate the campaign budget proportionally across
    its saved placement targets.

    Only placements saved against the campaign are eligible.

    The selected platform receives only its calculated share.
    Unused allocations are not transferred between platforms.
    """

    currency = (
        getattr(campaign, "currency", None)
        or "NGN"
    ).upper()

    if campaign.budget is None:
        return {
            "valid": False,
            "reason": "missing_budget",
            "currency": currency,
            "placements": [],
            "platform_allocations": {},
        }

    budget = Decimal(str(campaign.budget))

    if budget <= ZERO:
        return {
            "valid": False,
            "reason": "invalid_budget",
            "currency": currency,
            "placements": [],
            "platform_allocations": {},
        }

    targets = list(campaign.targets or [])

    if not targets:
        return {
            "valid": False,
            "reason": "no_selected_placements",
            "currency": currency,
            "placements": [],
            "platform_allocations": {},
        }

    normalized_targets = []
    seen = set()

    for target in targets:
        platform = (
            target.platform or ""
        ).strip().lower()

        placement = (
            target.placement or ""
        ).strip().lower()

        key = (platform, placement)

        if key in seen:
            return {
                "valid": False,
                "reason": "duplicate_target",
                "currency": currency,
                "placements": [],
                "platform_allocations": {},
            }

        seen.add(key)

        try:
            catalog_price = get_placement_price(
                platform,
                placement,
            )
        except (ValueError, TypeError, ArithmeticError):
            return {
                "valid": False,
                "reason": "invalid_catalog_target",
                "currency": currency,
                "placements": [],
                "platform_allocations": {},
            }

        saved_price = Decimal(str(target.price))

        saved_currency = (
            target.currency or "NGN"
        ).strip().upper()

        # Do not allocate a target whose saved pricing
        # conflicts with the authoritative catalog.
        if saved_currency != "NGN":
            return {
                "valid": False,
                "reason": "unsupported_target_currency",
                "currency": currency,
                "placements": [],
                "platform_allocations": {},
            }

        if saved_price != catalog_price:
            return {
                "valid": False,
                "reason": "target_price_mismatch",
                "currency": currency,
                "placements": [],
                "platform_allocations": {},
            }

        normalized_targets.append({
            "platform": platform,
            "placement": placement,
            "price": catalog_price,
        })

    total_price = sum(
        (item["price"] for item in normalized_targets),
        ZERO,
    )

    if total_price <= ZERO:
        return {
            "valid": False,
            "reason": "invalid_total_target_price",
            "currency": currency,
            "placements": [],
            "platform_allocations": {},
        }

    platform_prices = {}

    for item in normalized_targets:
        platform = item["platform"]

        platform_prices[platform] = (
            platform_prices.get(platform, ZERO)
            + item["price"]
        )

    platform_allocations = {}

    for platform, price in platform_prices.items():
        platform_allocations[platform] = money(
            budget * price / total_price
        )

    # Assign any rounding remainder deterministically.
    allocated_total = sum(
        platform_allocations.values(),
        ZERO,
    )

    remainder = money(budget - allocated_total)

    if remainder:
        first_platform = next(
            platform
            for platform in (
                "superior-news",
                "tribe",
            )
            if platform in platform_allocations
        )

        platform_allocations[first_platform] += remainder

    placements = []

    for item in normalized_targets:
        platform = item["platform"]

        platform_targets = [
            target
            for target in normalized_targets
            if target["platform"] == platform
        ]

        platform_price_total = sum(
            (
                target["price"]
                for target in platform_targets
            ),
            ZERO,
        )

        platform_budget = platform_allocations[platform]

        placement_budget = money(
            platform_budget
            * item["price"]
            / platform_price_total
        )

        placements.append({
            "platform": platform,
            "placement": item["placement"],
            "catalog_price": str(item["price"]),
            "currency": currency,
            "platform_budget": str(platform_budget),
            "placement_budget": str(placement_budget),
        })

    if selected_platform:
        selected_platform = (
            selected_platform.strip().lower()
        )

        placements = [
            item
            for item in placements
            if item["platform"] == selected_platform
        ]

    return {
        "valid": True,
        "reason": None,
        "currency": currency,
        "campaign_budget": str(budget),
        "total_target_price": str(total_price),
        "platform_allocations": {
            platform: str(amount)
            for platform, amount in platform_allocations.items()
        },
        "placements": placements,
    }
from decimal import Decimal, ROUND_DOWN

from .config import CPM_RATES


def get_cpm_rate(platform, placement):
    platform = (platform or "").strip().lower()
    placement = (placement or "").strip().lower()

    return (
        CPM_RATES
        .get(platform, {})
        .get(placement)
    )


def estimate_impressions(
    delivery_budget,
    platform,
    placement,
):
    cpm = get_cpm_rate(platform, placement)

    if cpm is None or cpm <= 0:
        return 0

    budget = Decimal(str(delivery_budget))

    if budget <= 0:
        return 0

    result = (
        budget / cpm * Decimal("1000")
    ).to_integral_value(
        rounding=ROUND_DOWN
    )

    return max(0, int(result))
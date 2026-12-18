"""Placement-level budget and pacing eligibility."""

from .allocation import build_campaign_allocation
from .delivery import estimate_impressions, get_cpm_rate
from .pacing import calculate_daily_pacing
from .config import PAUSE_ON_DAILY_IMPRESSION_LIMIT


def evaluate_placement_delivery(
    campaign,
    *,
    platform,
    placement,
    start_date,
    end_date,
    actual_impressions_today,
    today=None,
):
    """
    Evaluate the delivery budget and daily allowance for one placement.

    `actual_impressions_today` must come from authoritative tracking.

    This function plans eligibility; it does not record impressions
    or prove that an advertiser has paid.
    """

    allocation = build_campaign_allocation(
        campaign,
        selected_platform=platform,
    )

    if not allocation.get("success"):
        return {
            "eligible": False,
            "reason": "allocation_failed",
            "allocation": allocation,
        }

    target_platform = str(platform).strip().lower()
    target_placement = str(placement).strip().casefold()

    selected = None

    for item in allocation.get("placements", []):
        if (
            item.get("platform") == target_platform
            and str(item.get("placement", "")).strip().casefold()
            == target_placement
        ):
            selected = item
            break

    if selected is None:
        return {
            "eligible": False,
            "reason": "placement_not_selected",
            "allocation": allocation,
        }

    placement_budget = selected.get("placement_budget_allocation")

    cpm = get_cpm_rate(
        platform=platform,
        placement=placement,
    )

    if cpm is None:
        return {
            "eligible": False,
            "reason": "missing_cpm_configuration",
            "allocation": allocation,
            "placement_allocation": selected,
        }

    estimated_total = estimate_impressions(
        placement_budget,
        platform=platform,
        placement=placement,
    )

    pacing = calculate_daily_pacing(
        placement_budget=placement_budget,
        start_date=start_date,
        end_date=end_date,
        daily_cpm=cpm,
        today=today,
        actual_impressions_today=actual_impressions_today,
    )

    if not pacing.get("success"):
        return {
            "eligible": False,
            "reason": "pacing_calculation_failed",
            "allocation": allocation,
            "placement_allocation": selected,
            "pacing": pacing,
        }

    if (
        PAUSE_ON_DAILY_IMPRESSION_LIMIT
        and not pacing["should_serve_today"]
    ):
        return {
            "eligible": False,
            "reason": "daily_limit_reached_or_campaign_inactive",
            "allocation": allocation,
            "placement_allocation": selected,
            "estimated_total_impressions": estimated_total,
            "pacing": pacing,
        }

    return {
        "eligible": True,
        "reason": "eligible",
        "allocation": allocation,
        "placement_allocation": selected,
        "cpm": str(cpm),
        "estimated_total_impressions": estimated_total,
        "pacing": pacing,
    }
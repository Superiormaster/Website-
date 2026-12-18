from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from .delivery import estimate_impressions, get_cpm_rate
from .config import (
    CAMPAIGN_TIMEZONE,
    PAUSE_ON_DAILY_IMPRESSION_LIMIT,
)


CAMPAIGN_TZ = ZoneInfo(CAMPAIGN_TIMEZONE)


def nigeria_today():
    return datetime.now(CAMPAIGN_TZ).date()


def calculate_daily_pacing(
    *,
    placement_budget,
    platform,
    placement,
    start_date,
    end_date,
    actual_impressions_today,
    today=None,
):
    today = today or nigeria_today()

    if not start_date or not end_date:
        return {
            "valid": False,
            "should_serve_today": False,
            "reason": "missing_campaign_dates",
        }

    start_day = start_date.date()
    end_day = end_date.date()

    if end_day < start_day:
        return {
            "valid": False,
            "should_serve_today": False,
            "reason": "invalid_campaign_dates",
        }

    duration_days = (
        end_day - start_day
    ).days + 1

    total_impressions = estimate_impressions(
        placement_budget,
        platform,
        placement,
    )

    daily_limit = (
        max(
            1,
            (total_impressions + duration_days - 1)
            // duration_days,
        )
        if total_impressions > 0
        else 0
    )

    active_today = (
        start_day <= today <= end_day
    )

    actual = max(
        0,
        int(actual_impressions_today or 0),
    )

    remaining = max(
        0,
        daily_limit - actual,
    )

    daily_limit_passed = actual >= daily_limit

    should_serve = (
        active_today
        and total_impressions > 0
        and (
            not PAUSE_ON_DAILY_IMPRESSION_LIMIT
            or not daily_limit_passed
        )
    )

    return {
        "valid": True,
        "should_serve_today": should_serve,
        "reason": (
            "outside_campaign_dates"
            if not active_today
            else "daily_limit_reached"
            if daily_limit_passed
            else None
        ),
        "today": today.isoformat(),
        "duration_days": duration_days,
        "placement_budget": str(placement_budget),
        "cpm": str(
            get_cpm_rate(platform, placement)
            or 0
        ),
        "estimated_total_impressions": total_impressions,
        "daily_impression_limit": daily_limit,
        "actual_impressions_today": actual,
        "remaining_impressions_today": remaining,
    }
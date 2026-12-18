from decimal import Decimal, ROUND_HALF_UP
from datetime import datetime, timedelta, timezone
import threading

import requests


FRANKFURTER_URL = "https://api.frankfurter.dev/v2/rate"

# Public endpoint; verify availability and terms before production use.
EXCHANGERATE_API_URL = (
    "https://open.er-api.com/v6/latest"
)

EXCHANGE_RATE_CACHE_TIMEOUT = 60 * 60
STALE_RATE_MAX_AGE = 24 * 60 * 60

BASE_CURRENCY = "NGN"

SUPPORTED_CURRENCIES = {
    "NGN",
    "USD",
    "EUR",
    "GBP",
}

FOREIGN_CURRENCIES = {
    "USD",
    "EUR",
    "GBP",
}

CENT = Decimal("0.01")

_exchange_rate_cache = {}
_cache_lock = threading.Lock()


def utc_now():
    return datetime.now(timezone.utc)


def validate_currency(currency):
    currency = (currency or "").strip().upper()

    if currency not in SUPPORTED_CURRENCIES:
        raise ValueError(
            f"Unsupported currency: {currency}"
        )

    return currency


def _cache_key(base, target):
    return f"{base}:{target}"


def _save_rate(base, target, rate):
    """Cache a validated exchange rate in memory."""

    if not rate.is_finite() or rate <= 0:
        raise ValueError(
            "Invalid exchange rate."
        )

    now = utc_now()

    with _cache_lock:
        _exchange_rate_cache[
            _cache_key(base, target)
        ] = {
            "rate": rate,
            "updated_at": now,
            "expires_at": now + timedelta(
                seconds=EXCHANGE_RATE_CACHE_TIMEOUT
            ),
        }


def _fetch_frankfurter_rate(base, target):
    response = requests.get(
        f"{FRANKFURTER_URL}/{base.lower()}/{target.lower()}",
        timeout=8,
    )

    response.raise_for_status()

    data = response.json()

    rate = Decimal(str(data["rate"]))

    if not rate.is_finite() or rate <= 0:
        raise ValueError(
            "Frankfurter returned an invalid exchange rate."
        )

    return rate


def _fetch_open_er_api_rate(base, target):
    """
    Fetch a rate from the open.er-api.com endpoint.

    The endpoint returns rates relative to the requested base.
    """

    response = requests.get(
        f"{EXCHANGERATE_API_URL}/{base}",
        timeout=10,
    )

    response.raise_for_status()

    data = response.json()

    if data.get("result") != "success":
        raise ValueError(
            "The exchange-rate provider returned an error."
        )

    rates = data.get("rates") or {}

    if target not in rates:
        raise ValueError(
            f"The provider does not support {base}/{target}."
        )

    rate = Decimal(str(rates[target]))

    if not rate.is_finite() or rate <= 0:
        raise ValueError(
            "The provider returned an invalid exchange rate."
        )

    return rate


def _fetch_exchange_rate(base, target):
    """
    Fetch a direct exchange rate.

    Try Frankfurter first, then the alternate provider.
    Never invent or hardcode an exchange rate.
    """

    errors = []

    providers = (
        _fetch_frankfurter_rate,
        _fetch_open_er_api_rate,
    )

    for provider in providers:
        try:
            return provider(base, target)

        except Exception as exc:
            errors.append(
                f"{provider.__name__}: {exc}"
            )

    raise RuntimeError(
        "All exchange-rate providers failed for "
        f"{base}/{target}. "
        + " | ".join(errors)
    )


def refresh_exchange_rate(base_currency, target_currency):
    base = validate_currency(base_currency)
    target = validate_currency(target_currency)

    if base == target:
        return True

    try:
        rate = _fetch_exchange_rate(base, target)
        _save_rate(base, target, rate)
        return True

    except Exception:
        return False


def refresh_all_exchange_rates():
    """
    Refresh the rates needed by the advertising platform.
    """

    results = {}

    for target in sorted(FOREIGN_CURRENCIES):
        results[target] = refresh_exchange_rate(
            BASE_CURRENCY,
            target,
        )

        # Also cache the reverse direction.
        if results[target]:
            info = get_exchange_rate_info(
                BASE_CURRENCY,
                target,
                refresh_if_missing=False,
            )

            if info["rate"] is not None:
                reverse_rate = (
                    Decimal("1") / info["rate"]
                )

                _save_rate(
                    target,
                    BASE_CURRENCY,
                    reverse_rate,
                )

    return results


def get_exchange_rate_info(
    base_currency,
    target_currency,
    refresh_if_missing=True,
):
    base = validate_currency(base_currency)
    target = validate_currency(target_currency)

    if base == target:
        now = utc_now()

        return {
            "base_currency": base,
            "currency": target,
            "rate": Decimal("1"),
            "updated_at": now,
            "expires_at": now + timedelta(
                seconds=EXCHANGE_RATE_CACHE_TIMEOUT
            ),
            "expired": False,
            "stale": False,
            "usable": True,
        }

    key = _cache_key(base, target)

    with _cache_lock:
        cached = _exchange_rate_cache.get(key)

    if cached is None and refresh_if_missing:
        refresh_exchange_rate(base, target)

        with _cache_lock:
            cached = _exchange_rate_cache.get(key)

    if cached is None:
        return {
            "base_currency": base,
            "currency": target,
            "rate": None,
            "updated_at": None,
            "expires_at": None,
            "expired": True,
            "stale": True,
            "usable": False,
        }

    now = utc_now()

    expired = now >= cached["expires_at"]

    stale_age = (
        now - cached["updated_at"]
    ).total_seconds()

    usable = stale_age <= STALE_RATE_MAX_AGE

    # Refresh expired rates when requested.
    if expired and refresh_if_missing:
        refresh_exchange_rate(base, target)

        with _cache_lock:
            refreshed = _exchange_rate_cache.get(key)

        if refreshed is not None:
            cached = refreshed

            stale_age = (
                now - cached["updated_at"]
            ).total_seconds()

            expired = now >= cached["expires_at"]
            usable = stale_age <= STALE_RATE_MAX_AGE

    return {
        "base_currency": base,
        "currency": target,
        "rate": cached["rate"],
        "updated_at": cached["updated_at"],
        "expires_at": cached["expires_at"],
        "expired": expired,
        "stale": expired,
        "usable": usable,
    }


def get_exchange_rate(base_currency, target_currency):
    info = get_exchange_rate_info(
        base_currency,
        target_currency,
    )

    if not info["usable"] or info["rate"] is None:
        raise RuntimeError(
            "Exchange rate is unavailable. "
            "Please try again later."
        )

    return info["rate"]


def convert_amount(
    amount,
    base_currency,
    target_currency,
):
    amount = Decimal(str(amount))

    if not amount.is_finite():
        raise ValueError("Invalid amount.")

    base = validate_currency(base_currency)
    target = validate_currency(target_currency)

    if base == target:
        return amount.quantize(
            CENT,
            rounding=ROUND_HALF_UP,
        )

    rate = get_exchange_rate(base, target)

    return (amount * rate).quantize(
        CENT,
        rounding=ROUND_HALF_UP,
    )


def get_currency_rates():
    result = {
        "base_currency": BASE_CURRENCY,
        "rates": {},
        "cache_timeout_seconds": (
            EXCHANGE_RATE_CACHE_TIMEOUT
        ),
        "stale_max_age_seconds": (
            STALE_RATE_MAX_AGE
        ),
        "checked_at": utc_now().isoformat(),
    }

    for currency in sorted(FOREIGN_CURRENCIES):
        info = get_exchange_rate_info(
            BASE_CURRENCY,
            currency,
            refresh_if_missing=False,
        )

        result["rates"][currency] = {
            "rate": (
                str(info["rate"])
                if info["rate"] is not None
                else None
            ),
            "updated_at": (
                info["updated_at"].isoformat()
                if info["updated_at"]
                else None
            ),
            "expires_at": (
                info["expires_at"].isoformat()
                if info["expires_at"]
                else None
            ),
            "expired": info["expired"],
            "stale": info["stale"],
            "usable": info["usable"],
        }

    return result


def convert_amount_with_fallback(
    amount,
    base_currency,
    target_currency,
):
    amount = Decimal(str(amount))

    if not amount.is_finite():
        raise ValueError("Invalid amount.")

    base = validate_currency(base_currency)
    target = validate_currency(target_currency)

    if base == target:
        return {
            "amount": amount.quantize(
                CENT,
                rounding=ROUND_HALF_UP,
            ),
            "currency": base,
            "converted": False,
            "fallback": False,
            "rate_stale": False,
        }

    info = get_exchange_rate_info(
        base,
        target,
    )

    if info["usable"] and info["rate"] is not None:
        converted = (
            amount * info["rate"]
        ).quantize(
            CENT,
            rounding=ROUND_HALF_UP,
        )

        return {
            "amount": converted,
            "currency": target,
            "converted": True,
            "fallback": False,
            "rate_stale": info["stale"],
            "rate_updated_at": (
                info["updated_at"].isoformat()
                if info["updated_at"]
                else None
            ),
            "rate_expires_at": (
                info["expires_at"].isoformat()
                if info["expires_at"]
                else None
            ),
        }

    # Display-only fallback. Never use it to save a payment
    # or a budget denominated in a different currency.
    return {
        "amount": amount.quantize(
            CENT,
            rounding=ROUND_HALF_UP,
        ),
        "currency": base,
        "converted": False,
        "fallback": True,
        "rate_stale": True,
        "rate_updated_at": (
            info["updated_at"].isoformat()
            if info["updated_at"]
            else None
        ),
        "rate_expires_at": (
            info["expires_at"].isoformat()
            if info["expires_at"]
            else None
        ),
    }
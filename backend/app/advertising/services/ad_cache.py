"""
Superior Ads in-memory candidate-pool cache.

Caches reusable campaign payloads by publisher and placement.

Does NOT cache:
- Final personalized selections.
- Today's impression counts.
- Campaign delivery-limit decisions.

No Redis or additional dependency required.
"""

import threading
import time

from copy import deepcopy


DEFAULT_TTL_SECONDS = 30
MAX_CACHE_ENTRIES = 200


_lock = threading.RLock()

# key -> {"expires_at": float, "value": object}
_cache = {}


def _make_key(publisher, placement):
    return (
        str(publisher or "").strip().lower(),
        str(placement or "").strip().lower(),
    )


def get_cached_candidate_pool(publisher, placement):
    """
    Return a copy of an unexpired cached candidate pool.

    Returns None on a cache miss.
    """

    key = _make_key(publisher, placement)
    now = time.monotonic()

    with _lock:
        entry = _cache.get(key)

        if entry is None:
            return None

        if entry["expires_at"] <= now:
            _cache.pop(key, None)
            return None

        # Move recently used entry to the end.
        _cache.pop(key)
        _cache[key] = entry

        return deepcopy(entry["value"])


def set_cached_candidate_pool(
    publisher,
    placement,
    candidate_pool,
    ttl=DEFAULT_TTL_SECONDS,
):
    """
    Store a reusable candidate pool.

    The caller must not include user-specific final selections
    or cached impression counts.
    """

    key = _make_key(publisher, placement)

    try:
        ttl = max(1, int(ttl))
    except (TypeError, ValueError):
        ttl = DEFAULT_TTL_SECONDS

    now = time.monotonic()

    with _lock:
        # Remove expired entries before enforcing the size limit.
        expired_keys = [
            existing_key
            for existing_key, entry in _cache.items()
            if entry["expires_at"] <= now
        ]

        for expired_key in expired_keys:
            _cache.pop(expired_key, None)

        # Keep the cache bounded.
        while (
            key not in _cache
            and len(_cache) >= MAX_CACHE_ENTRIES
        ):
            oldest_key = next(iter(_cache), None)

            if oldest_key is None:
                break

            _cache.pop(oldest_key, None)

        _cache.pop(key, None)

        _cache[key] = {
            "expires_at": now + ttl,
            "value": deepcopy(candidate_pool),
        }


def invalidate_placement_cache(publisher, placement):
    """Invalidate one publisher/placement pool."""

    key = _make_key(publisher, placement)

    with _lock:
        _cache.pop(key, None)


def invalidate_campaign_cache(campaign_id=None):
    """
    Invalidate all candidate pools.

    Campaign changes can affect multiple publishers and placements.
    Clearing the small, bounded cache is safer than trying to infer
    every affected placement from a potentially changed campaign.

    campaign_id is accepted for convenient call sites and logging;
    invalidation intentionally clears all pools.
    """

    with _lock:
        _cache.clear()


def clear_ad_cache():
    """Clear every cached candidate pool."""

    with _lock:
        _cache.clear()


def get_ad_cache_stats():
    """Return basic diagnostic information."""

    now = time.monotonic()

    with _lock:
        expired = [
            key
            for key, entry in _cache.items()
            if entry["expires_at"] <= now
        ]

        for key in expired:
            _cache.pop(key, None)

        return {
            "entries": len(_cache),
            "max_entries": MAX_CACHE_ENTRIES,
            "ttl_seconds": DEFAULT_TTL_SECONDS,
        }


def run_ad_check(
    *,
    ad_request,
    media,
):
    """
    Compatibility wrapper for the advertising media manager.

    The actual moderation system is responsible for deciding
    whether the media is approved, rejected, or requires review.
    """

    from app.services.advertising.moderation import (
        moderate_media,
        apply_media_moderation,
    )

    result = moderate_media(
        media
    )

    apply_media_moderation(
        media,
        result,
    )

    return result
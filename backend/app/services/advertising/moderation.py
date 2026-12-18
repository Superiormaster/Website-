import logging
from datetime import datetime

from .text_moderation import moderate_advertising_text
from .image_moderation import moderate_advertising_image
from .video_moderation import moderate_advertising_video


logger = logging.getLogger(__name__)

VALID_STATUSES = {
    "approved",
    "review_required",
    "rejected",
}


def normalize_result(result):
    """
    Ensure every moderation service returns the same structure.
    """

    if not isinstance(result, dict):
        return {
            "status": "review_required",
            "reason": "Moderation returned an invalid result.",
            "score": None,
            "provider": "unknown",
        }

    status = str(
        result.get("status", "review_required")
    ).lower().strip()

    if status not in VALID_STATUSES:
        status = "review_required"

    score = result.get("score")

    try:
        if score is not None:
            score = float(score)
            score = max(0.0, min(1.0, score))
    except (TypeError, ValueError):
        score = None

    return {
        "status": status,
        "reason": result.get("reason"),
        "score": score,
        "provider": result.get(
            "provider",
            "openai",
        ),
    }

def moderate_text(text):
    """
    Moderate advertising text.

    Returns:
        approved
        review_required
        rejected
    """

    if not text or not text.strip():
        return {
            "status": "approved",
            "reason": None,
            "score": 0.0,
            "provider": "system",
        }

    try:
        result = moderate_advertising_text(
            text=text
        )

        return normalize_result(
            result
        )

    except Exception:
        logger.exception(
            "Advertising text moderation failed."
        )

        return {
            "status": "review_required",
            "reason": (
                "Automatic text moderation could not "
                "be completed."
            ),
            "score": None,
            "provider": "openai",
        }

def moderate_image(media):
    """
    Moderate an AdvertisingMedia image/GIF.

    The image moderator is responsible for retrieving
    the actual file from R2.
    """

    try:
        result = moderate_advertising_image(
            media=media
        )

        return normalize_result(
            result
        )

    except Exception:
        logger.exception(
            "Advertising image moderation failed. "
            "media_id=%s",
            getattr(media, "media_id", None),
        )

        return {
            "status": "review_required",
            "reason": (
                "Automatic image moderation could not "
                "be completed."
            ),
            "score": None,
            "provider": "openai",
        }

def moderate_video(media):
    """
    Moderate an AdvertisingMedia video.

    The video moderator extracts representative frames
    and checks them individually.
    """

    try:
        result = moderate_advertising_video(
            media=media
        )

        return normalize_result(
            result
        )

    except Exception:
        logger.exception(
            "Advertising video moderation failed. "
            "media_id=%s",
            getattr(media, "media_id", None),
        )

        return {
            "status": "review_required",
            "reason": (
                "Automatic video moderation could not "
                "be completed."
            ),
            "score": None,
            "provider": "openai",
        }

def moderate_media(media):
    """
    Automatically choose the correct moderation method
    based on AdvertisingMedia.media_type.
    """

    media_type = (
        getattr(
            media,
            "media_type",
            "",
        )
        or ""
    ).lower()

    if media_type == "image":
        return moderate_image(
            media
        )

    if media_type == "gif":
        return moderate_image(
            media
        )

    if media_type == "video":
        return moderate_video(
            media
        )

    return {
        "status": "review_required",
        "reason": (
            f"Unsupported advertising media type: "
            f"{media_type or 'unknown'}"
        ),
        "score": None,
        "provider": "system",
    }

def apply_media_moderation(media, result):
    """
    Save the moderation result directly onto AdvertisingMedia.
    """

    result = normalize_result(
        result
    )

    media.moderation_status = result[
        "status"
    ]

    media.moderation_reason = result.get(
        "reason"
    )

    media.moderation_provider = result.get(
        "provider"
    )

    media.moderation_score = result.get(
        "score"
    )

    media.moderated_at = datetime.utcnow()

    return result

def moderate_request_text(request_obj):
    """
    Moderate the advertiser's text fields.

    This checks the information supplied with the
    advertising request before payment.
    """

    pieces = []

    if request_obj.company_name:
        pieces.append(
            f"Company: {request_obj.company_name}"
        )

    if request_obj.advertising_goal:
        pieces.append(
            f"Advertising goal: "
            f"{request_obj.advertising_goal}"
        )

    if request_obj.message:
        pieces.append(
            f"Advertisement/message: "
            f"{request_obj.message}"
        )

    combined_text = "\n".join(
        pieces
    ).strip()

    return moderate_text(
        combined_text
    )

def moderate_advertising_request(
    request_obj,
    media_assets=None,
):
    """
    Run complete moderation for an advertising request.

    Checks:

        1. Advertiser text
        2. Images/GIFs
        3. Videos

    Final result:

        approved
        review_required
        rejected

    IMPORTANT:

    This function does NOT activate a campaign
    and does NOT process payment.

    It only determines whether the request is
    eligible to proceed to payment.
    """

    if media_assets is None:
        media_assets = (
            request_obj.media_assets or []
        )

    results = []

    text_result = moderate_request_text(
        request_obj
    )

    results.append({
        "type": "text",
        "result": text_result,
    })

    for media in media_assets:

        try:
            result = moderate_media(
                media
            )

            apply_media_moderation(
                media,
                result,
            )

            results.append({
                "type": "media",
                "media_id": media.media_id,
                "media_type": media.media_type,
                "result": result,
            })

        except Exception:
            logger.exception(
                "Failed moderating media %s",
                getattr(
                    media,
                    "media_id",
                    None,
                ),
            )

            result = {
                "status": "review_required",
                "reason": (
                    "Media moderation failed."
                ),
                "score": None,
                "provider": "openai",
            }

            apply_media_moderation(
                media,
                result,
            )

            results.append({
                "type": "media",
                "media_id": getattr(
                    media,
                    "media_id",
                    None,
                ),
                "media_type": getattr(
                    media,
                    "media_type",
                    None,
                ),
                "result": result,
            })

    statuses = [
        item["result"]["status"]
        for item in results
    ]

    if "rejected" in statuses:

        final_status = "rejected"

    elif "review_required" in statuses:

        final_status = "review_required"

    else:

        final_status = "approved"

    reasons = []

    for item in results:

        reason = item["result"].get(
            "reason"
        )

        if reason:
            reasons.append(
                str(reason)
            )

    reason_text = (
        "; ".join(reasons)
        if reasons
        else None
    )

    scores = []

    for item in results:

        score = item["result"].get(
            "score"
        )

        if score is not None:
            try:
                scores.append(
                    float(score)
                )
            except (
                TypeError,
                ValueError,
            ):
                pass

    average_score = (
        sum(scores) / len(scores)
        if scores
        else None
    )

    return {
        "status": final_status,
        "reason": reason_text,
        "score": average_score,
        "provider": "openai",
        "results": results,
    }

def apply_request_moderation(
    request_obj,
    result,
):
    """
    Save the overall moderation result to
    AdvertisingRequest.

    This also changes the request status.

    approved
        -> approved_for_payment

    review_required
        -> review_required

    rejected
        -> rejected
    """

    result = normalize_result(
        result
    )

    status = result[
        "status"
    ]

    request_obj.moderation_status = status

    request_obj.moderation_reason = (
        result.get("reason")
    )

    request_obj.moderation_provider = (
        result.get("provider")
    )

    request_obj.moderation_score = (
        result.get("score")
    )

    request_obj.moderated_at = (
        datetime.utcnow()
    )

    if status == "approved":

        request_obj.status = (
            "approved_for_payment"
        )

    elif status == "review_required":

        request_obj.status = (
            "review_required"
        )

    elif status == "rejected":

        request_obj.status = (
            "rejected"
        )

    return result

def run_advertising_moderation(
    request_obj,
    media_assets=None,
):
    """
    Complete moderation pipeline.

    This function:

        1. Marks request as checking
        2. Moderates text
        3. Moderates image/GIF/video media
        4. Saves media moderation results
        5. Determines overall result
        6. Updates request status

    It does NOT:
        - create payment
        - verify payment
        - activate campaign
        - serve advertisement
    """

    request_obj.status = "checking"

    result = moderate_advertising_request(
        request_obj=request_obj,
        media_assets=media_assets,
    )

    apply_request_moderation(
        request_obj,
        result,
    )

    return result

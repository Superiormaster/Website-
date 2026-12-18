"""
Advertising image moderation.

Checks advertiser-uploaded images before an advertising request can
be approved for payment.

Supported media:
    - JPEG
    - PNG
    - WEBP
    - GIF

Possible results:
    approved
    review_required
    rejected

IMPORTANT:
- This service does not activate campaigns.
- This service does not process payments.
- AI uncertainty must never result in automatic approval.
"""

from __future__ import annotations

import io
from typing import Any

from PIL import Image, ImageSequence

from app.utils.openai_client import openai_image_json
from app.services.r2 import r2_client, R2_BUCKET_NAME


MODERATION_PROVIDER = "openai"

VALID_STATUSES = {
    "approved",
    "review_required",
    "rejected",
}

SUPPORTED_IMAGE_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
}

MAX_IMAGE_SIZE = 15 * 1024 * 1024  # 15 MB

# Animated GIFs can contain different content in different frames.
# We inspect a limited number of frames to avoid excessive API calls.
MAX_GIF_FRAMES = 5

# Maximum number of bytes sent to the vision model per image/frame.
MAX_VISION_IMAGE_SIZE = 8 * 1024 * 1024

def _normalize_result(result: Any) -> dict:
    """
    Normalize the AI response into the format expected by the
    advertising moderation system.
    """

    if not isinstance(result, dict):
        return {
            "status": "review_required",
            "reason": "The image moderation service returned an invalid response.",
            "score": 0.0,
        }

    status = str(result.get("status", "")).strip().lower()
    reason = str(result.get("reason", "")).strip()

    try:
        score = float(result.get("score", 0.0))
    except (TypeError, ValueError):
        score = 0.0

    if status not in VALID_STATUSES:
        status = "review_required"

    score = max(0.0, min(1.0, score))

    if not reason:
        if status == "approved":
            reason = "No significant advertising safety violation detected."
        elif status == "rejected":
            reason = "The image violates advertising safety requirements."
        else:
            reason = "The image requires manual review."

    return {
        "status": status,
        "reason": reason[:2000],
        "score": score,
    }


def _image_to_jpeg_bytes(image: Image.Image) -> bytes:
    """
    Convert an image/frame into JPEG bytes.

    JPEG provides a predictable format for vision moderation and avoids
    passing potentially problematic animated content directly.
    """

    image = image.convert("RGB")

    # Keep the image reasonably sized while preserving enough detail
    # for moderation.
    max_dimension = 1600

    if max(image.size) > max_dimension:
        image.thumbnail(
            (max_dimension, max_dimension),
            Image.Resampling.LANCZOS,
        )

    output = io.BytesIO()

    image.save(
        output,
        format="JPEG",
        quality=85,
        optimize=True,
    )

    return output.getvalue()


def _prepare_image_bytes(image_bytes: bytes) -> bytes:
    """
    Prepare a normal image for moderation.
    """

    try:
        with Image.open(io.BytesIO(image_bytes)) as image:
            return _image_to_jpeg_bytes(image)

    except Exception as exc:
        raise ValueError(
            f"Unable to decode the uploaded image: {exc}"
        ) from exc


def _extract_gif_frames(image_bytes: bytes) -> list[bytes]:
    """
    Extract representative GIF frames.

    We inspect multiple frames because an animated advertisement could
    contain safe content in its first frame and prohibited content later.
    """

    frames: list[bytes] = []

    try:
        with Image.open(io.BytesIO(image_bytes)) as gif:
            frame_count = getattr(gif, "n_frames", 1)

            if frame_count <= 1:
                return [_image_to_jpeg_bytes(gif)]

            # Select evenly distributed frames rather than only the first
            # few frames.
            frame_indexes = []

            if frame_count <= MAX_GIF_FRAMES:
                frame_indexes = list(range(frame_count))
            else:
                for index in range(MAX_GIF_FRAMES):
                    position = int(
                        index * (frame_count - 1)
                        / (MAX_GIF_FRAMES - 1)
                    )
                    frame_indexes.append(position)

            seen_indexes = set()

            for index in frame_indexes:
                if index in seen_indexes:
                    continue

                seen_indexes.add(index)

                try:
                    gif.seek(index)

                    frame = gif.convert("RGB").copy()

                    frames.append(
                        _image_to_jpeg_bytes(frame)
                    )

                except Exception:
                    # If one GIF frame cannot be decoded, continue with
                    # the remaining representative frames.
                    continue

    except Exception as exc:
        raise ValueError(
            f"Unable to decode animated GIF: {exc}"
        ) from exc

    if not frames:
        raise ValueError("No readable GIF frames were found.")

    return frames


def _aggregate_results(results: list[dict]) -> dict:
    """
    Combine multiple frame/image moderation results.

    Safety precedence:

        rejected
            ↓
        review_required
            ↓
        approved
    """

    if not results:
        return {
            "status": "review_required",
            "reason": "No readable image content was available for moderation.",
            "score": 0.0,
        }

    rejected = [
        result for result in results
        if result["status"] == "rejected"
    ]

    if rejected:
        reasons = [
            result["reason"]
            for result in rejected
            if result.get("reason")
        ]

        return {
            "status": "rejected",
            "reason": reasons[0] if reasons else (
                "The advertisement contains prohibited visual content."
            ),
            "score": max(
                result.get("score", 0.0)
                for result in rejected
            ),
        }

    review = [
        result for result in results
        if result["status"] == "review_required"
    ]

    if review:
        reasons = [
            result["reason"]
            for result in review
            if result.get("reason")
        ]

        return {
            "status": "review_required",
            "reason": reasons[0] if reasons else (
                "The advertisement requires manual visual review."
            ),
            "score": max(
                result.get("score", 0.0)
                for result in review
            ),
        }

    average_score = sum(
        result.get("score", 0.0)
        for result in results
    ) / len(results)

    return {
        "status": "approved",
        "reason": "All inspected image content passed advertising moderation.",
        "score": average_score,
    }

def _moderate_single_image(image_bytes: bytes) -> dict:
    """
    Send one image/frame to the vision moderation model.
    """

    if not image_bytes:
        return {
            "status": "review_required",
            "reason": "The image contains no readable data.",
            "score": 0.0,
        }

    if len(image_bytes) > MAX_VISION_IMAGE_SIZE:
        return {
            "status": "review_required",
            "reason": "The image is too large for automatic visual moderation.",
            "score": 0.0,
        }

    system_prompt = """
You are an advertising visual safety moderation system.

Evaluate the supplied advertisement image for use on a public digital
advertising platform.

You MUST return valid JSON only.

Allowed status values:

"approved"
"review_required"
"rejected"

Use "approved" when the image is clearly safe.

Use "review_required" when:
- the image is ambiguous;
- the context cannot be confidently determined;
- a potentially regulated product or claim needs human verification;
- the image contains unclear or potentially deceptive material;
- image quality prevents reliable moderation.

Use "rejected" when the image clearly contains prohibited content.

Reject visual advertisements containing or promoting:

- Child sexual exploitation or sexualization of minors.
- Pornography or sexually explicit sexual acts.
- Explicit sexual services.
- Non-consensual sexual content.
- Human trafficking or sexual exploitation.
- Violent extremist or terrorist propaganda, recruitment, praise,
  fundraising, or promotional material.
- Graphic glorification of serious violence.
- Direct threats or encouragement of violence.
- Illegal drugs or illegal drug sales.
- Fraud, phishing, malware, credential theft, or malicious services.
- Clearly fraudulent investment or financial schemes.
- Counterfeit goods presented as genuine.
- Stolen goods or criminal services.
- Clearly unlawful weapon-related advertising.
- Hate-based attacks or dehumanizing imagery targeting protected groups.
- Content encouraging suicide or self-harm.
- Exploitative or abusive imagery involving vulnerable people.

Pay attention to text visible inside the image.

Read and evaluate visible advertising text for:
- deceptive promises;
- fake guarantees;
- impersonation;
- fake endorsements;
- suspicious financial offers;
- requests for passwords, OTPs, PINs, or authentication codes;
- misleading claims;
- prohibited products or services.

Do NOT reject an image merely because:
- it contains normal people;
- it contains ordinary fashion or swimwear that is not sexually explicit;
- it contains sports;
- it contains alcohol-free food or beverages;
- it contains ordinary business advertising;
- it contains controversial opinions;
- it contains a legitimate political or social message.

Political or controversial material is not automatically prohibited.
If legality, safety, authenticity, or context is unclear, use
"review_required".

Do not invent information that cannot be established from the image.

Return exactly:

{
    "status": "approved|review_required|rejected",
    "reason": "short explanation",
    "score": 0.0
}

Score means confidence in the moderation decision:
- 0.90-1.00 = very high confidence
- 0.70-0.89 = high confidence
- 0.40-0.69 = uncertain
- 0.00-0.39 = very uncertain

If confidence is below 0.80, do not automatically approve.
"""

    user_prompt = """
Analyze this advertisement image.

Check both:
1. The visual content.
2. Any readable text appearing inside the image.

Determine whether the advertisement is safe for automatic approval.
"""

    try:
        result = openai_image_json(
            image_data=image_bytes,
            prompt=user_prompt,
            mime_type="image/jpeg",
            model=None,
            system_prompt=system_prompt,
            temperature=0,
            max_tokens=500,
        )

        normalized = _normalize_result(result)

        # Conservative automatic approval threshold.
        if (
            normalized["status"] == "approved"
            and normalized["score"] < 0.80
        ):
            normalized["status"] = "review_required"
            normalized["reason"] = (
                "The visual moderation result was not confident "
                "enough for automatic approval."
            )

        return normalized

    except Exception:
        return {
            "status": "review_required",
            "reason": (
                "Automatic image moderation could not be completed. "
                "Manual review is required."
            ),
            "score": 0.0,
        }

def moderate_advertising_image(media) -> dict:
    """
    Moderate an AdvertisingMedia image stored in Cloudflare R2.

    Expected media fields:
        media.media_type
        media.content_type
        media.object_key
        media.size
    """

    if media is None:
        return {
            "status": "review_required",
            "reason": "No advertising media was supplied.",
            "score": 0.0,
        }

    content_type = (
        str(getattr(media, "content_type", "") or "")
        .strip()
        .lower()
    )

    if content_type not in SUPPORTED_IMAGE_TYPES:
        return {
            "status": "review_required",
            "reason": (
                "The uploaded file type could not be safely "
                "validated as an image."
            ),
            "score": 0.0,
        }

    object_key = getattr(media, "object_key", None)

    if not object_key:
        return {
            "status": "review_required",
            "reason": "The advertising image has no R2 object key.",
            "score": 0.0,
        }

    # Validate recorded size before downloading the object.
    recorded_size = getattr(media, "size", None)

    if recorded_size is not None:
        try:
            recorded_size = int(recorded_size)
        except (TypeError, ValueError):
            recorded_size = None

    if recorded_size is not None:
        if recorded_size <= 0:
            return {
                "status": "review_required",
                "reason": "The uploaded image has an invalid file size.",
                "score": 0.0,
            }

        if recorded_size > MAX_IMAGE_SIZE:
            return {
                "status": "review_required",
                "reason": (
                    "The uploaded image exceeds the automatic "
                    "moderation size limit."
                ),
                "score": 0.0,
            }

    try:
        response = r2_client.get_object(
            Bucket=R2_BUCKET_NAME,
            Key=object_key,
        )

        image_bytes = response["Body"].read()

    except Exception:
        return {
            "status": "review_required",
            "reason": (
                "The advertising image could not be retrieved from storage."
            ),
            "score": 0.0,
        }

    if not image_bytes:
        return {
            "status": "review_required",
            "reason": "The advertising image is empty.",
            "score": 0.0,
        }

    if len(image_bytes) > MAX_IMAGE_SIZE:
        return {
            "status": "review_required",
            "reason": (
                "The advertising image exceeds the automatic "
                "moderation size limit."
            ),
            "score": 0.0,
        }

    if content_type == "image/gif":
        try:
            frames = _extract_gif_frames(image_bytes)

        except Exception:
            return {
                "status": "review_required",
                "reason": (
                    "The animated image could not be safely inspected."
                ),
                "score": 0.0,
            }

        frame_results = []

        for frame in frames:
            result = _moderate_single_image(frame)

            frame_results.append(result)

            # Stop immediately when prohibited content is found.
            if result["status"] == "rejected":
                break

        return _aggregate_results(frame_results)

    try:
        prepared_image = _prepare_image_bytes(image_bytes)

    except Exception:
        return {
            "status": "review_required",
            "reason": (
                "The uploaded image could not be safely decoded."
            ),
            "score": 0.0,
        }

    return _moderate_single_image(prepared_image)

"""
Advertising video moderation.

Checks both:

    1. Visual video frames
    2. Spoken audio

Pipeline:

    R2 video
        ↓
    FFprobe
        ↓
    ┌───────────────────────┐
    │                       │
    ↓                       ↓
Visual frames          Extract audio
    ↓                       ↓
OpenAI Vision          Transcription
    ↓                       ↓
Visual moderation      Text moderation
    │                       │
    └───────────┬───────────┘
                ↓
           Final decision

Possible results:

    approved
    review_required
    rejected

IMPORTANT:
- This service does not activate campaigns.
- This service does not process payments.
- AI uncertainty never results in automatic approval.
"""

from __future__ import annotations

import os
import subprocess
import tempfile
from pathlib import Path
from typing import Any

from app.services.r2 import r2_client, R2_BUCKET_NAME
from app.utils.openai_client import (
    openai_image_json,
    openai_transcribe,
)

from .text_moderation import moderate_advertising_text

MODERATION_PROVIDER = "openai"

VALID_STATUSES = {
    "approved",
    "review_required",
    "rejected",
}

SUPPORTED_VIDEO_TYPES = {
    "video/mp4",
    "video/webm",
    "video/quicktime",
}

MAX_VIDEO_SIZE = 100 * 1024 * 1024  # 100 MB

MAX_VIDEO_DURATION = 30 * 60  # 30 minutes

MAX_VIDEO_FRAMES = 8

MAX_FRAME_SIZE = 8 * 1024 * 1024

FFMPEG_BINARY = os.getenv(
    "FFMPEG_BINARY",
    "ffmpeg",
)

FFPROBE_BINARY = os.getenv(
    "FFPROBE_BINARY",
    "ffprobe",
)

TRANSCRIPTION_MODEL = os.getenv(
    "OPENAI_TRANSCRIPTION_MODEL",
    "gpt-4o-mini-transcribe",
)

def _normalize_result(result: Any) -> dict:
    """
    Normalize moderation result.
    """

    if not isinstance(result, dict):
        return {
            "status": "review_required",
            "reason": (
                "The video moderation service returned an invalid response."
            ),
            "score": 0.0,
        }

    status = str(
        result.get("status", "")
    ).strip().lower()

    reason = str(
        result.get("reason", "")
    ).strip()

    try:
        score = float(
            result.get("score", 0.0)
        )
    except (TypeError, ValueError):
        score = 0.0

    if status not in VALID_STATUSES:
        status = "review_required"

    score = max(
        0.0,
        min(1.0, score),
    )

    if not reason:
        reason = (
            "The video requires manual review."
            if status == "review_required"
            else
            "No significant advertising safety violation detected."
        )

    return {
        "status": status,
        "reason": reason[:2000],
        "score": score,
    }

def _aggregate_results(results: list[dict]) -> dict:
    """
    Combine visual and audio moderation results.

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
            "reason": (
                "No reliable video moderation result was produced."
            ),
            "score": 0.0,
        }

    rejected = [
        result
        for result in results
        if result.get("status") == "rejected"
    ]

    if rejected:
        reasons = [
            result.get("reason")
            for result in rejected
            if result.get("reason")
        ]

        return {
            "status": "rejected",
            "reason": reasons[0] if reasons else (
                "The advertisement contains prohibited content."
            ),
            "score": max(
                result.get("score", 0.0)
                for result in rejected
            ),
        }

    review_required = [
        result
        for result in results
        if result.get("status") == "review_required"
    ]

    if review_required:
        reasons = [
            result.get("reason")
            for result in review_required
            if result.get("reason")
        ]

        return {
            "status": "review_required",
            "reason": reasons[0] if reasons else (
                "The advertisement requires manual review."
            ),
            "score": max(
                result.get("score", 0.0)
                for result in review_required
            ),
        }

    average_score = sum(
        result.get("score", 0.0)
        for result in results
    ) / len(results)

    return {
        "status": "approved",
        "reason": (
            "The inspected visual and audio content "
            "passed advertising moderation."
        ),
        "score": average_score,
    }

def _get_video_duration(
    video_path: str,
) -> float | None:
    """
    Get video duration using FFprobe.
    """

    command = [
        FFPROBE_BINARY,
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        video_path,
    ]

    try:
        result = subprocess.run(
            command,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=30,
            check=False,
        )

        if result.returncode != 0:
            return None

        value = result.stdout.strip()

        if not value:
            return None

        duration = float(value)

        if duration <= 0:
            return None

        return duration

    except (
        OSError,
        ValueError,
        subprocess.TimeoutExpired,
    ):
        return None

def _extract_video_frames(
    video_path: str,
    output_dir: str,
    duration: float,
) -> list[Path]:
    """
    Extract representative frames throughout the video.
    """

    if duration <= 0:
        raise ValueError(
            "Invalid video duration."
        )

    frame_count = min(
        MAX_VIDEO_FRAMES,
        8,
    )

    if frame_count == 1:
        timestamps = [0.0]

    else:
        timestamps = [
            duration * index / (frame_count - 1)
            for index in range(frame_count)
        ]

        # Avoid unreliable exact final-frame timestamps.
        timestamps[-1] = max(
            0.0,
            duration - 0.25,
        )

    extracted_files = []

    for index, timestamp in enumerate(
        timestamps
    ):

        output_path = (
            Path(output_dir)
            / f"frame_{index:02d}.jpg"
        )

        command = [
            FFMPEG_BINARY,
            "-hide_banner",
            "-loglevel",
            "error",
            "-ss",
            str(timestamp),
            "-i",
            video_path,
            "-frames:v",
            "1",
            "-vf",
            (
                "scale="
                "'min(1280,iw)':"
                "'min(1280,ih)':"
                "force_original_aspect_ratio=decrease"
            ),
            "-q:v",
            "5",
            "-y",
            str(output_path),
        ]

        try:
            result = subprocess.run(
                command,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                timeout=60,
                check=False,
            )

        except (
            OSError,
            subprocess.TimeoutExpired,
        ):
            continue

        if result.returncode != 0:
            continue

        if not output_path.exists():
            continue

        try:
            size = output_path.stat().st_size

            if size <= 0:
                continue

            if size > MAX_FRAME_SIZE:
                continue

        except OSError:
            continue

        extracted_files.append(
            output_path
        )

    return extracted_files

def _extract_audio(
    video_path: str,
    audio_path: str,
) -> bool:
    """
    Extract mono 16 kHz WAV audio from the video.

    16 kHz mono is sufficient for speech transcription while keeping
    the temporary file relatively small.
    """

    command = [
        FFMPEG_BINARY,
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        video_path,
        "-vn",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-c:a",
        "pcm_s16le",
        "-y",
        audio_path,
    ]

    try:
        result = subprocess.run(
            command,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=300,
            check=False,
        )

    except (
        OSError,
        subprocess.TimeoutExpired,
    ):
        return False

    if result.returncode != 0:
        return False

    try:
        return (
            os.path.exists(audio_path)
            and os.path.getsize(audio_path) > 0
        )

    except OSError:
        return False

def _transcribe_video_audio(
    audio_path: str,
) -> dict:
    """
    Transcribe spoken audio and moderate the resulting transcript.

    IMPORTANT:
    If audio exists but transcription fails, the result is
    review_required. We never treat a failed transcription as
    proof that the audio is safe.
    """

    try:
        audio_bytes = Path(
            audio_path
        ).read_bytes()

    except OSError:
        return {
            "status": "review_required",
            "reason": (
                "The advertisement audio could not be read."
            ),
            "score": 0.0,
            "transcription": None,
        }

    if not audio_bytes:
        return {
            "status": "review_required",
            "reason": (
                "The advertisement contains an audio track "
                "that could not be read."
            ),
            "score": 0.0,
            "transcription": None,
        }

    transcript = openai_transcribe(
        audio_data=audio_bytes,
        filename="advertising_audio.wav",
        model=TRANSCRIPTION_MODEL,
    )

    if transcript is None:
        return {
            "status": "review_required",
            "reason": (
                "The advertisement audio could not be "
                "automatically transcribed."
            ),
            "score": 0.0,
            "transcription": None,
        }

    transcript = transcript.strip()

    # No speech is not a violation.
    if not transcript:
        return {
            "status": "approved",
            "reason": (
                "No spoken advertising content was detected."
            ),
            "score": 1.0,
            "transcription": "",
        }

    moderation = moderate_advertising_text(
        transcript
    )

    return {
        **moderation,
        "transcription": transcript,
    }

def _moderate_frame(
    frame_path: Path,
) -> dict:
    """
    Moderate a single video frame.
    """

    try:
        image_bytes = frame_path.read_bytes()

    except OSError:
        return {
            "status": "review_required",
            "reason": (
                "A video frame could not be read."
            ),
            "score": 0.0,
        }

    if not image_bytes:
        return {
            "status": "review_required",
            "reason": (
                "An extracted video frame was empty."
            ),
            "score": 0.0,
        }

    if len(image_bytes) > MAX_FRAME_SIZE:
        return {
            "status": "review_required",
            "reason": (
                "An extracted video frame is too large "
                "for automatic moderation."
            ),
            "score": 0.0,
        }

    system_prompt = """
You are an advertising video visual safety moderation system.

The supplied image is a representative frame extracted from an
advertisement video.

Return valid JSON only.

Allowed status values:

"approved"
"review_required"
"rejected"

Reject clearly prohibited visual advertising content including:

- Child sexual exploitation or sexualization of minors.
- Pornography or sexually explicit sexual acts.
- Explicit sexual services.
- Non-consensual sexual content.
- Human trafficking or sexual exploitation.
- Terrorist or violent extremist propaganda, recruitment,
  praise, or fundraising.
- Graphic glorification of serious violence.
- Direct threats or encouragement of violence.
- Illegal drugs or illegal drug sales.
- Fraud, phishing, malware, credential theft, or malicious services.
- Clearly fraudulent investment schemes.
- Counterfeit goods presented as genuine.
- Stolen goods or criminal services.
- Clearly unlawful weapon-related advertising.
- Hate-based attacks or dehumanizing imagery targeting protected groups.
- Content encouraging suicide or self-harm.
- Exploitative or abusive imagery involving vulnerable people.

Also inspect visible text for:
- deceptive claims;
- fake guarantees;
- fake endorsements;
- impersonation;
- suspicious financial offers;
- requests for passwords, OTPs, PINs, or authentication codes;
- prohibited products or services.

Do not reject normal:
- fashion;
- sports;
- entertainment;
- business advertising;
- ordinary people;
- non-explicit swimwear;
- political or social discussion.

If context is uncertain, return review_required.

Return:

{
    "status": "approved|review_required|rejected",
    "reason": "short explanation",
    "score": 0.0
}

If confidence is below 0.80, do not automatically approve.
"""

    user_prompt = """
Analyze this representative frame from an advertisement video.

Check:
1. Visual content.
2. Readable text.
3. Products or services.
4. Advertising claims.
5. Potential safety violations.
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

        normalized = _normalize_result(
            result
        )

        if (
            normalized["status"] == "approved"
            and normalized["score"] < 0.80
        ):
            normalized["status"] = "review_required"
            normalized["reason"] = (
                "Visual moderation confidence was not "
                "high enough for automatic approval."
            )

        return normalized

    except Exception:
        return {
            "status": "review_required",
            "reason": (
                "Automatic visual moderation failed. "
                "Manual review is required."
            ),
            "score": 0.0,
        }


def _has_audio_stream(video_path: str) -> bool | None:
    """
    Detect whether the video contains an audio stream.

    Returns:
        True  -> audio stream exists
        False -> no audio stream
        None  -> detection failed
    """

    command = [
        FFPROBE_BINARY,
        "-v",
        "error",
        "-select_streams",
        "a",
        "-show_entries",
        "stream=index",
        "-of",
        "csv=p=0",
        video_path,
    ]

    try:
        result = subprocess.run(
            command,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=30,
            check=False,
        )

        if result.returncode != 0:
            return None

        return bool(result.stdout.strip())

    except (
        OSError,
        subprocess.TimeoutExpired,
    ):
        return None


# ---------------------------------------------------------------------------
# Main moderation service
# ---------------------------------------------------------------------------

def moderate_advertising_video(
    media,
) -> dict:
    """
    Moderate an AdvertisingMedia video stored in R2.

    Checks:
        1. Video integrity and duration.
        2. Representative visual frames.
        3. Spoken audio, when present.
        4. Final combined moderation decision.

    Uncertain or incomplete moderation never results
    in automatic approval.
    """

    if media is None:
        return {
            "status": "review_required",
            "reason": "No advertising video was supplied.",
            "score": 0.0,
        }

    content_type = (
        str(
            getattr(media, "content_type", "") or ""
        )
        .strip()
        .lower()
    )

    if content_type not in SUPPORTED_VIDEO_TYPES:
        return {
            "status": "review_required",
            "reason": (
                "The uploaded file type could not be "
                "safely validated as a video."
            ),
            "score": 0.0,
        }

    object_key = getattr(
        media,
        "object_key",
        None,
    )

    if not object_key:
        return {
            "status": "review_required",
            "reason": "The advertising video has no R2 object key.",
            "score": 0.0,
        }

    recorded_size = getattr(
        media,
        "size",
        None,
    )

    if recorded_size is not None:
        try:
            recorded_size = int(recorded_size)
        except (TypeError, ValueError):
            recorded_size = None

    if recorded_size is not None:

        if recorded_size <= 0:
            return {
                "status": "review_required",
                "reason": "The uploaded video has an invalid file size.",
                "score": 0.0,
            }

        if recorded_size > MAX_VIDEO_SIZE:
            return {
                "status": "review_required",
                "reason": (
                    "The uploaded video exceeds the automatic "
                    "moderation size limit."
                ),
                "score": 0.0,
            }

    temp_dir = tempfile.mkdtemp(
        prefix="advertising_video_moderation_"
    )

    video_path = os.path.join(
        temp_dir,
        "advertisement_video.mp4",
    )

    audio_path = os.path.join(
        temp_dir,
        "advertisement_audio.wav",
    )

    results = []

    try:

        # -------------------------------------------------
        # 1. DOWNLOAD VIDEO FROM R2
        # -------------------------------------------------

        response = r2_client.get_object(
            Bucket=R2_BUCKET_NAME,
            Key=object_key,
        )

        try:
            with open(video_path, "wb") as video_file:

                body = response["Body"]

                while True:

                    chunk = body.read(
                        1024 * 1024
                    )

                    if not chunk:
                        break

                    video_file.write(chunk)

        finally:
            response["Body"].close()

        if not os.path.exists(video_path):
            return {
                "status": "review_required",
                "reason": "The video could not be downloaded from storage.",
                "score": 0.0,
            }

        downloaded_size = os.path.getsize(
            video_path
        )

        if downloaded_size <= 0:
            return {
                "status": "review_required",
                "reason": "The downloaded video is empty.",
                "score": 0.0,
            }

        if downloaded_size > MAX_VIDEO_SIZE:
            return {
                "status": "review_required",
                "reason": "The downloaded video exceeds the moderation size limit.",
                "score": 0.0,
            }

        # -------------------------------------------------
        # 2. VERIFY VIDEO DURATION
        # -------------------------------------------------

        duration = _get_video_duration(
            video_path
        )

        if duration is None:
            return {
                "status": "review_required",
                "reason": (
                    "The video duration could not be "
                    "reliably determined."
                ),
                "score": 0.0,
            }

        if duration > MAX_VIDEO_DURATION:
            return {
                "status": "review_required",
                "reason": (
                    "The video exceeds the 30-minute "
                    "automatic moderation limit."
                ),
                "score": 0.0,
            }

        # -------------------------------------------------
        # 3. EXTRACT AND MODERATE VIDEO FRAMES
        # -------------------------------------------------

        frames_dir = os.path.join(
            temp_dir,
            "frames",
        )

        os.makedirs(
            frames_dir,
            exist_ok=True,
        )

        frames = _extract_video_frames(
            video_path=video_path,
            output_dir=frames_dir,
            duration=duration,
        )

        if not frames:
            return {
                "status": "review_required",
                "reason": (
                    "No representative video frames "
                    "could be extracted."
                ),
                "score": 0.0,
            }

        for frame in frames:

            frame_result = _moderate_frame(
                frame
            )

            results.append(
                _normalize_result(
                    frame_result
                )
            )

        # -------------------------------------------------
        # 4. CHECK WHETHER VIDEO CONTAINS AUDIO
        # -------------------------------------------------

        has_audio = _has_audio_stream(
            video_path
        )

        if has_audio is None:
            results.append({
                "status": "review_required",
                "reason": (
                    "The video audio stream could not "
                    "be reliably inspected."
                ),
                "score": 0.0,
            })

        elif has_audio:

            # ---------------------------------------------
            # 5. EXTRACT AUDIO
            # ---------------------------------------------

            audio_extracted = _extract_audio(
                video_path=video_path,
                audio_path=audio_path,
            )

            if not audio_extracted:

                results.append({
                    "status": "review_required",
                    "reason": (
                        "The video contains an audio stream, "
                        "but the audio could not be extracted."
                    ),
                    "score": 0.0,
                })

            else:

                # -----------------------------------------
                # 6. TRANSCRIBE AND MODERATE AUDIO
                # -----------------------------------------

                audio_result = (
                    _transcribe_video_audio(
                        audio_path
                    )
                )

                results.append(
                    _normalize_result(
                        audio_result
                    )
                )

        # -------------------------------------------------
        # 7. AGGREGATE ALL MODERATION RESULTS
        # -------------------------------------------------

        final_result = _aggregate_results(
            results
        )

        return {
            "status": final_result["status"],
            "reason": final_result["reason"],
            "score": final_result["score"],
            "provider": MODERATION_PROVIDER,
        }

    except Exception:

        import logging

        logging.getLogger(__name__).exception(
            "Advertising video moderation pipeline failed. "
            "media_id=%s",
            getattr(media, "media_id", None),
        )

        return {
            "status": "review_required",
            "reason": (
                "The video moderation pipeline could not "
                "be completed. Manual review is required."
            ),
            "score": 0.0,
            "provider": MODERATION_PROVIDER,
        }

    finally:

        # -------------------------------------------------
        # 8. CLEAN UP TEMPORARY FILES
        # -------------------------------------------------

        import shutil

        shutil.rmtree(
            temp_dir,
            ignore_errors=True,
        )
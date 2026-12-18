# media/services/thumbnail.py

import io
import os
import subprocess
import tempfile

from PIL import Image

from .r2 import (
    R2_BUCKET_NAME,
    R2_PUBLIC_URL,
    r2_client,
)

IMAGE_THUMBNAIL_SIZE = 720

VIDEO_THUMBNAIL_WIDTH = 720
VIDEO_THUMBNAIL_HEIGHT = 1280

VIDEO_THUMBNAIL_QUALITY = 4

def get_thumbnail_url(object_key: str) -> str:
    """
    Convert an R2 object key into its public URL.
    """

    return f"{R2_PUBLIC_URL.rstrip('/')}/{object_key.lstrip('/')}"


def generate_image_thumbnail(media):
    """
    Download an advertising image from R2,
    resize/compress it,
    upload a WebP thumbnail back to R2.

    Expected model:
        AdvertisingMedia

    Required fields:
        media.object_key
        media.media_id
        media.request_id
    """

    if not media.object_key:
        raise ValueError(
            "Advertising media has no object key."
        )

    if not media.media_id:
        raise ValueError(
            "Advertising media has no media ID."
        )

    response = None

    try:
        response = r2_client.get_object(
            Bucket=R2_BUCKET_NAME,
            Key=media.object_key,
        )

        image_data = response["Body"].read()

        if not image_data:
            raise RuntimeError(
                "R2 returned an empty image."
            )

        image = Image.open(
            io.BytesIO(image_data)
        )

        # For GIFs, use the first frame.
        if getattr(image, "is_animated", False):
            image.seek(0)

        # Convert everything to RGB so WebP encoding works
        # consistently.
        image = image.convert("RGB")

        image.thumbnail(
            (
                IMAGE_THUMBNAIL_SIZE,
                IMAGE_THUMBNAIL_SIZE,
            ),
            Image.Resampling.LANCZOS,
        )

        output = io.BytesIO()

        image.save(
            output,
            format="WEBP",
            quality=75,
            method=6,
        )

        output.seek(0)

        thumbnail_key = (
            "advertising/"
            f"requests/{media.request_id}/"
            "thumbnails/"
            f"{media.media_id}.webp"
        )

        r2_client.upload_fileobj(
            output,
            R2_BUCKET_NAME,
            thumbnail_key,
            ExtraArgs={
                "ContentType": "image/webp",
                "CacheControl": (
                    "public, "
                    "max-age=31536000, "
                    "immutable"
                ),
            },
        )

        return {
            "key": thumbnail_key,
            "url": get_thumbnail_url(
                thumbnail_key
            ),
        }

    finally:
        if response:
            try:
                response["Body"].close()
            except Exception:
                pass


def generate_video_thumbnail(media):
    """
    Download an advertising video from R2,
    extract a frame using FFmpeg,
    upload the thumbnail to R2.

    FFmpeg works entirely on a local temporary file.

    Required model fields:
        media.object_key
        media.media_id
        media.request_id
    """

    if not media.object_key:
        raise ValueError(
            "Advertising media has no object key."
        )

    if not media.media_id:
        raise ValueError(
            "Advertising media has no media ID."
        )

    input_path = None
    output_path = None
    response = None

    try:
        with tempfile.NamedTemporaryFile(
            suffix=".mp4",
            delete=False,
        ) as input_file:

            input_path = input_file.name

        response = r2_client.get_object(
            Bucket=R2_BUCKET_NAME,
            Key=media.object_key,
        )

        try:
            with open(
                input_path,
                "wb",
            ) as video_file:

                while True:
                    chunk = response["Body"].read(
                        1024 * 1024
                    )

                    if not chunk:
                        break

                    video_file.write(chunk)

        finally:
            response["Body"].close()
            response = None

        with tempfile.NamedTemporaryFile(
            suffix=".jpg",
            delete=False,
        ) as thumbnail_file:

            output_path = thumbnail_file.name

        command = [
            "ffmpeg",

            "-y",

            # Seek approximately one second into video.
            "-ss",
            "1",

            "-i",
            input_path,

            # Extract one frame.
            "-frames:v",
            "1",

            # Preserve aspect ratio.
            "-vf",
            (
                "scale="
                f"{VIDEO_THUMBNAIL_WIDTH}:"
                f"{VIDEO_THUMBNAIL_HEIGHT}:"
                "force_original_aspect_ratio=decrease"
            ),

            # JPEG quality.
            "-q:v",
            str(VIDEO_THUMBNAIL_QUALITY),

            output_path,
        ]

        result = subprocess.run(
            command,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=60,
        )

        if result.returncode != 0:
            raise RuntimeError(
                "FFmpeg failed:\n"
                + result.stderr.decode(
                    "utf-8",
                    errors="ignore",
                )
            )

        with open(
            output_path,
            "rb",
        ) as thumbnail_file:

            thumbnail_data = thumbnail_file.read()

        if not thumbnail_data:
            raise RuntimeError(
                "FFmpeg generated an empty thumbnail."
            )

        thumbnail_key = (
            "advertising/"
            f"requests/{media.request_id}/"
            "thumbnails/"
            f"{media.media_id}.jpg"
        )

        r2_client.put_object(
            Bucket=R2_BUCKET_NAME,
            Key=thumbnail_key,
            Body=thumbnail_data,
            ContentType="image/jpeg",
            CacheControl=(
                "public, "
                "max-age=31536000, "
                "immutable"
            ),
        )

        return {
            "key": thumbnail_key,
            "url": get_thumbnail_url(
                thumbnail_key
            ),
        }

    finally:

        if input_path:
            try:
                os.remove(input_path)
            except OSError:
                pass

        if output_path:
            try:
                os.remove(output_path)
            except OSError:
                pass


def generate_thumbnail(media):
    """
    Generate the appropriate thumbnail.

    Returns:

        {
            "key": "...",
            "url": "..."
        }
    """

    if media.media_type == "image":
        return generate_image_thumbnail(media)

    if media.media_type == "video":
        return generate_video_thumbnail(media)

    if media.media_type == "gif":
        return generate_image_thumbnail(media)

    raise ValueError(
        f"Unsupported media type: {media.media_type}"
    )
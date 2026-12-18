import os
import uuid
import math
import subprocess

import boto3
from botocore.config import Config as BotoConfig
from botocore.exceptions import ClientError
from dotenv import load_dotenv

from flask import current_app


load_dotenv()


R2_ACCOUNT_ID = os.getenv("R2_ACCOUNT_ID")
R2_ACCESS_KEY_ID = os.getenv("R2_ACCESS_KEY_ID")
R2_SECRET_ACCESS_KEY = os.getenv("R2_SECRET_ACCESS_KEY")
R2_BUCKET_NAME = os.getenv("R2_BUCKET_NAME")
R2_ENDPOINT_URL = os.getenv("R2_ENDPOINT_URL")
R2_PUBLIC_URL = os.getenv(
    "R2_PUBLIC_URL",
    "",
).rstrip("/")


# 8 MB parts
PART_SIZE = 8 * 1024 * 1024

# Files below 8 MB use a normal presigned PUT.
# Files 8 MB and above use multipart upload.
MULTIPART_THRESHOLD = 8 * 1024 * 1024

# Presigned multipart URLs remain valid for 2 hours.
MULTIPART_URL_EXPIRES = 7200

MAX_MULTIPART_PARTS = 10_000


def validate_r2_config():
    required = {
        "R2_ACCOUNT_ID": R2_ACCOUNT_ID,
        "R2_ACCESS_KEY_ID": R2_ACCESS_KEY_ID,
        "R2_SECRET_ACCESS_KEY": R2_SECRET_ACCESS_KEY,
        "R2_BUCKET_NAME": R2_BUCKET_NAME,
        "R2_ENDPOINT_URL": R2_ENDPOINT_URL,
        "R2_PUBLIC_URL": R2_PUBLIC_URL,
    }

    missing = [
        key
        for key, value in required.items()
        if not value
    ]

    if missing:
        raise RuntimeError(
            "Missing R2 environment variables: "
            + ", ".join(missing)
        )


validate_r2_config()


r2_client = boto3.client(
    "s3",
    endpoint_url=R2_ENDPOINT_URL,
    aws_access_key_id=R2_ACCESS_KEY_ID,
    aws_secret_access_key=R2_SECRET_ACCESS_KEY,
    region_name="auto",
    config=BotoConfig(
        signature_version="s3v4",
        retries={
            "max_attempts": 3,
            "mode": "standard",
        },
    ),
)


def get_public_url(object_key: str) -> str:
    """
    Convert an R2 object key into its public CDN URL.
    """

    if not object_key:
        return ""

    return (
        f"{R2_PUBLIC_URL}/"
        f"{object_key.lstrip('/')}"
    )


def object_exists(object_key: str) -> bool:
    """
    Check whether an object exists in R2.
    """

    if not object_key:
        return False

    try:
        r2_client.head_object(
            Bucket=R2_BUCKET_NAME,
            Key=object_key,
        )

        return True

    except ClientError as exc:

        error_code = (
            exc.response
            .get("Error", {})
            .get("Code")
        )

        if error_code in {
            "404",
            "NoSuchKey",
            "NotFound",
        }:
            return False

        current_app.logger.exception(
            "R2 object_exists failed: %s",
            exc,
        )

        return False


def get_object_metadata(object_key: str):
    """
    Return R2 object metadata.
    """

    if not object_key:
        raise ValueError(
            "R2 object key is required."
        )

    return r2_client.head_object(
        Bucket=R2_BUCKET_NAME,
        Key=object_key,
    )


def delete_object(object_key: str):
    """
    Delete an R2 object.
    """

    if not object_key:
        return

    r2_client.delete_object(
        Bucket=R2_BUCKET_NAME,
        Key=object_key,
    )

ALLOWED_MEDIA_TYPES = {
    "image/jpeg": "image",
    "image/png": "image",
    "image/webp": "image",
    "image/gif": "gif",

    "video/mp4": "video",
    "video/webm": "video",
    "video/quicktime": "video",
}


def normalize_content_type(
    content_type: str,
) -> str:
    """
    Normalize values such as:

        image/jpeg
        image/jpeg; charset=UTF-8

    into:

        image/jpeg
    """

    if not content_type:
        return ""

    return (
        content_type
        .split(";", 1)[0]
        .strip()
        .lower()
    )


def detect_media_type(
    content_type: str,
) -> str:

    content_type = normalize_content_type(
        content_type
    )

    media_type = ALLOWED_MEDIA_TYPES.get(
        content_type
    )

    if not media_type:
        raise ValueError(
            "Unsupported advertising media type: "
            f"{content_type}"
        )

    return media_type


def get_extension(
    content_type: str,
) -> str:

    content_type = normalize_content_type(
        content_type
    )

    extensions = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif",

        "video/mp4": "mp4",
        "video/webm": "webm",
        "video/quicktime": "mov",
    }

    extension = extensions.get(
        content_type
    )

    if not extension:
        raise ValueError(
            "Unsupported advertising file type."
        )

    return extension


def generate_media_id():
    return uuid.uuid4().hex


def build_advertising_object_key(
    advertiser_id,
    media_id,
    filename=None,
    request_id=None,
):
    """
    Build the R2 object key for AdvertisingMedia.

    REQUEST-SCOPED MEDIA:

        advertising/
            advertiser-5/
                request-24/
                    abc123

    GLOBAL MEDIA LIBRARY:

        advertising/
            advertiser-5/
                library/
                    abc123

    filename is intentionally not used.

    The generated media_id is already unique and prevents
    problematic filenames from becoming part of the object key.
    """

    if not advertiser_id:
        raise ValueError(
            "advertiser_id is required."
        )

    if not media_id:
        raise ValueError(
            "media_id is required."
        )

    if request_id is not None:
        prefix = (
            "advertising/"
            f"advertiser-{advertiser_id}/"
            f"request-{request_id}/"
        )

    else:
        prefix = (
            "advertising/"
            f"advertiser-{advertiser_id}/"
            "library/"
        )

    return (
        f"{prefix}"
        f"{media_id}"
    )


def generate_ad_object_key(
    campaign_id: int,
    content_type: str,
):
    """
    Used for campaign advertisement creatives.

    Example:

        advertisements/
            campaign-15/
                creatives/
                    abc123.mp4
    """

    if not campaign_id:
        raise ValueError(
            "campaign_id is required."
        )

    media_id = generate_media_id()

    extension = get_extension(
        content_type
    )

    object_key = (
        "advertisements/"
        f"campaign-{campaign_id}/"
        "creatives/"
        f"{media_id}.{extension}"
    )

    return media_id, object_key


def generate_request_object_key(
    request_id: int,
    content_type: str,
):
    """
    Used by the normal creation/request media flow.

    Example:

        advertising-requests/
            request-24/
                uploads/
                    abc123.jpg
    """

    if not request_id:
        raise ValueError(
            "request_id is required."
        )

    media_id = generate_media_id()

    extension = get_extension(
        content_type
    )

    object_key = (
        "advertising-requests/"
        f"request-{request_id}/"
        "uploads/"
        f"{media_id}.{extension}"
    )

    return media_id, object_key


def generate_library_object_key(
    advertiser_id: int,
    content_type: str,
):
    """
    Used by the GLOBAL advertiser Media Library.

    Example:

        advertising/
            advertiser-5/
                library/
                    abc123
    """

    if not advertiser_id:
        raise ValueError(
            "advertiser_id is required."
        )

    media_id = generate_media_id()

    object_key = build_advertising_object_key(
        advertiser_id=advertiser_id,
        media_id=media_id,
        request_id=None,
    )

    return media_id, object_key


def create_presigned_upload_url(
    object_key: str,
    content_type: str,
    expires_in: int = 900,
):
    """
    Generate a presigned URL allowing the browser
    to upload directly to R2.
    """

    if not object_key:
        raise ValueError(
            "object_key is required."
        )

    normalized_type = normalize_content_type(
        content_type
    )

    if not normalized_type:
        raise ValueError(
            "content_type is required."
        )

    current_app.logger.info(
        "Creating R2 presigned PUT | "
        "bucket=%s object_key=%s "
        "content_type=%s expires=%s",
        R2_BUCKET_NAME,
        object_key,
        normalized_type,
        expires_in,
    )

    url = r2_client.generate_presigned_url(
        "put_object",
        Params={
            "Bucket": R2_BUCKET_NAME,
            "Key": object_key,
            "ContentType": normalized_type,
        },
        ExpiresIn=expires_in,
        HttpMethod="PUT",
    )

    current_app.logger.info(
        "R2 presigned PUT generated successfully | "
        "url_present=%s",
        bool(url),
    )

    return url


def calculate_part_count(
    size: int,
    part_size: int = PART_SIZE,
) -> int:

    if size <= 0:
        raise ValueError(
            "Invalid file size."
        )

    count = math.ceil(
        size / part_size
    )

    if count > MAX_MULTIPART_PARTS:
        raise ValueError(
            "File is too large for multipart upload."
        )

    return count


def create_multipart_upload(
    object_key: str,
    content_type: str,
):

    if not object_key:
        raise ValueError(
            "object_key is required."
        )

    response = r2_client.create_multipart_upload(
        Bucket=R2_BUCKET_NAME,
        Key=object_key,
        ContentType=normalize_content_type(
            content_type
        ),
    )

    return response["UploadId"]


def create_presigned_part_url(
    object_key: str,
    upload_id: str,
    part_number: int,
    expires_in: int = MULTIPART_URL_EXPIRES,
):

    if not object_key:
        raise ValueError(
            "object_key is required."
        )

    if not upload_id:
        raise ValueError(
            "upload_id is required."
        )

    if part_number <= 0:
        raise ValueError(
            "Invalid part number."
        )

    return r2_client.generate_presigned_url(
        "upload_part",
        Params={
            "Bucket": R2_BUCKET_NAME,
            "Key": object_key,
            "UploadId": upload_id,
            "PartNumber": part_number,
        },
        ExpiresIn=expires_in,
        HttpMethod="PUT",
    )


def create_presigned_part_urls(
    object_key: str,
    upload_id: str,
    part_count: int,
):

    if part_count <= 0:
        raise ValueError(
            "Invalid multipart part count."
        )

    urls = []

    for part_number in range(
        1,
        part_count + 1,
    ):

        urls.append({
            "part_number": part_number,
            "upload_url": (
                create_presigned_part_url(
                    object_key=object_key,
                    upload_id=upload_id,
                    part_number=part_number,
                )
            ),
        })

    return urls


def complete_multipart_upload(
    object_key: str,
    upload_id: str,
    parts: list,
):

    if not object_key:
        raise ValueError(
            "object_key is required."
        )

    if not upload_id:
        raise ValueError(
            "upload_id is required."
        )

    if not parts:
        raise ValueError(
            "Multipart upload parts are required."
        )

    formatted_parts = []

    for part in parts:

        part_number = int(
            part["part_number"]
        )

        etag = str(
            part["etag"]
        )

        formatted_parts.append({
            "PartNumber": part_number,
            "ETag": etag,
        })

    formatted_parts.sort(
        key=lambda item:
            item["PartNumber"]
    )

    return r2_client.complete_multipart_upload(
        Bucket=R2_BUCKET_NAME,
        Key=object_key,
        UploadId=upload_id,
        MultipartUpload={
            "Parts": formatted_parts,
        },
    )


def abort_multipart_upload(
    object_key: str,
    upload_id: str,
):

    if not upload_id:
        return

    try:

        r2_client.abort_multipart_upload(
            Bucket=R2_BUCKET_NAME,
            Key=object_key,
            UploadId=upload_id,
        )

    except Exception as exc:

        current_app.logger.warning(
            "Failed to abort R2 multipart upload: %s",
            exc,
        )


def list_multipart_parts(
    object_key: str,
    upload_id: str,
):

    if not object_key:
        raise ValueError(
            "object_key is required."
        )

    if not upload_id:
        raise ValueError(
            "upload_id is required."
        )

    parts = []

    response = r2_client.list_parts(
        Bucket=R2_BUCKET_NAME,
        Key=object_key,
        UploadId=upload_id,
    )

    for part in response.get(
        "Parts",
        [],
    ):

        parts.append({
            "part_number":
                part["PartNumber"],
            "etag":
                part["ETag"],
            "size":
                part["Size"],
        })

    while response.get(
        "IsTruncated"
    ):

        response = r2_client.list_parts(
            Bucket=R2_BUCKET_NAME,
            Key=object_key,
            UploadId=upload_id,
            PartNumberMarker=
                response[
                    "NextPartNumberMarker"
                ],
        )

        for part in response.get(
            "Parts",
            [],
        ):

            parts.append({
                "part_number":
                    part["PartNumber"],
                "etag":
                    part["ETag"],
                "size":
                    part["Size"],
            })

    return parts

def get_media_duration(
    object_key: str,
):

    if not object_key:
        return None

    media_url = get_public_url(
        object_key
    )

    try:

        result = subprocess.run(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                media_url,
            ],
            capture_output=True,
            text=True,
            timeout=30,
        )

        if result.returncode != 0:
            return None

        value = result.stdout.strip()

        if not value:
            return None

        try:
            duration = float(value)

        except (
            TypeError,
            ValueError,
        ):
            return None

        if not math.isfinite(duration):
            return None

        if duration <= 0:
            return None

        return duration

    except subprocess.TimeoutExpired:

        return None

    except Exception:

        return None


def initialize_ad_upload(
    *,
    request_id: int = None,
    advertiser_id: int = None,
    content_type: str,
    size: int = 0,
):
    """
    Initialize an advertising media upload.

    TWO SUPPORTED FLOWS
    ===================

    1. NORMAL CREATION / REQUEST MEDIA

        initialize_ad_upload(
            request_id=24,
            content_type="image/jpeg",
            size=123456,
        )

    This keeps the existing request-scoped media flow.

    2. GLOBAL ADVERTISER MEDIA LIBRARY

        initialize_ad_upload(
            advertiser_id=5,
            content_type="image/jpeg",
            size=123456,
        )

    This creates media inside the advertiser's global library.

    Exactly ONE of request_id or advertiser_id must be provided.
    """

    if request_id is not None and advertiser_id is not None:
        raise ValueError(
            "Provide either request_id or advertiser_id, "
            "not both."
        )

    if request_id is None and advertiser_id is None:
        raise ValueError(
            "Either request_id or advertiser_id is required."
        )

    content_type = normalize_content_type(
        content_type
    )

    media_type = detect_media_type(
        content_type
    )

    if size <= 0:
        raise ValueError(
            "File size is required."
        )

    if request_id is not None:

        media_id, object_key = (
            generate_request_object_key(
                request_id=request_id,
                content_type=content_type,
            )
        )

        upload_scope = "request"

    else:

        media_id, object_key = (
            generate_library_object_key(
                advertiser_id=advertiser_id,
                content_type=content_type,
            )
        )

        upload_scope = "library"

    public_url = get_public_url(
        object_key
    )

    if size < MULTIPART_THRESHOLD:

        upload_url = (
            create_presigned_upload_url(
                object_key=object_key,
                content_type=content_type,
            )
        )

        return {
            "success": True,

            "media_id": media_id,

            "object_key": object_key,

            "original_url": public_url,

            "upload_url": upload_url,

            "media_type": media_type,

            "content_type": content_type,

            "size": size,

            "upload_mode": "direct",

            "multipart": False,

            "scope": upload_scope,
        }

    part_count = calculate_part_count(
        size
    )

    upload_id = (
        create_multipart_upload(
            object_key=object_key,
            content_type=content_type,
        )
    )

    part_urls = (
        create_presigned_part_urls(
            object_key=object_key,
            upload_id=upload_id,
            part_count=part_count,
        )
    )

    return {
        "success": True,

        "media_id": media_id,

        "object_key": object_key,

        "original_url": public_url,

        "media_type": media_type,

        "content_type": content_type,

        "size": size,

        "upload_mode": "multipart",

        "multipart": True,

        "upload_id": upload_id,

        "part_size": PART_SIZE,

        "part_count": part_count,

        "parts": part_urls,

        "scope": upload_scope,
    }


def verify_uploaded_object(
    object_key: str,
    expected_size: int = None,
    expected_content_type: str = None,
):
    """
    Verify that an uploaded object exists in R2
    and matches the expected metadata.
    """

    if not object_key:
        raise ValueError(
            "R2 object key is required."
        )

    try:

        metadata = get_object_metadata(
            object_key
        )

    except ClientError as exc:

        error_code = (
            exc.response
            .get("Error", {})
            .get("Code")
        )

        if error_code in {
            "404",
            "NoSuchKey",
            "NotFound",
        }:

            return {
                "exists": False,
                "size": 0,
                "content_type": None,
                "etag": None,
            }

        raise

    actual_size = metadata.get(
        "ContentLength",
        0,
    )

    actual_content_type = normalize_content_type(
        metadata.get(
            "ContentType",
            "",
        )
    )

    if (
        expected_size is not None
        and actual_size != expected_size
    ):
        raise ValueError(
            "Uploaded file size does not match."
        )

    if (
        expected_content_type
        and actual_content_type
        != normalize_content_type(
            expected_content_type
        )
    ):
        raise ValueError(
            "Uploaded content type does not match."
        )

    return {
        "exists": True,
        "size": actual_size,
        "content_type": actual_content_type,
        "etag": metadata.get("ETag"),
    }
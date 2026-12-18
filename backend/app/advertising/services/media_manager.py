import logging
from datetime import datetime

from ...extensions import db
from ...models import AdvertisingMedia

from app.services.r2 import verify_uploaded_object
from app.services.thumbnail import generate_thumbnail
from app.services.advertising.moderation import moderate_media, apply_media_moderation


logger = logging.getLogger(__name__)


def process_advertising_media(
    media_id,
):
    """
    Complete the processing lifecycle for one
    AdvertisingMedia record.

    Pipeline:

        verify R2
            ↓
        processing
            ↓
        thumbnail
            ↓
        moderation
            ↓
        ready / failed

    Moderation status is stored independently from
    technical processing status.
    """

    media = (
        AdvertisingMedia.query
        .filter_by(id=media_id)
        .first()
    )

    if not media:
        logger.error(
            "Advertising media %s not found.",
            media_id,
        )
        return None

    try:

        verification = verify_uploaded_object(
            object_key=media.object_key,
            expected_size=media.size,
            expected_content_type=media.content_type,
        )

        if not verification.get("exists"):
            raise ValueError(
                "Uploaded advertising object does not exist."
            )

        media.status = "processing"
        media.updated_at = datetime.utcnow()

        db.session.commit()

        thumbnail = generate_thumbnail(
            media
        )

        if thumbnail:
            media.thumbnail_key = (
                thumbnail.get("key")
            )

            media.thumbnail_url = (
                thumbnail.get("url")
            )

        moderation_result = moderate_media(
            media
        )

        apply_media_moderation(
            media,
            moderation_result,
        )

        media.status = "ready"
        media.updated_at = datetime.utcnow()

        # Multipart upload no longer needs to be retained.
        media.multipart_upload_id = None
        media.multipart_part_size = 0

        db.session.commit()

        logger.info(
            "Advertising media processed successfully. "
            "media_id=%s status=%s moderation=%s",
            media.media_id,
            media.status,
            media.moderation_status,
        )

        return media

    except Exception as exc:

        db.session.rollback()

        logger.exception(
            "Advertising media processing failed. "
            "media_id=%s",
            getattr(
                media,
                "media_id",
                None,
            ),
        )

        media = (
            AdvertisingMedia.query
            .filter_by(id=media_id)
            .first()
        )

        if media:

            media.status = "failed"

            media.moderation_status = (
                "review_required"
            )

            media.moderation_reason = (
                str(exc)[:2000]
                or
                "Advertising media processing failed."
            )

            media.moderation_provider = (
                "system"
            )

            media.updated_at = (
                datetime.utcnow()
            )

            db.session.commit()

        return media
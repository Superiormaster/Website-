from flask import (
    Blueprint,
    request,
    jsonify,
    current_app,
)
from datetime import datetime
from sqlalchemy.exc import SQLAlchemyError
from ...extensions import db
from ...models import (
    AdvertisingRequest,
    AdvertisingMedia,
    CampaignMedia,
    AdvertisingCampaign,
)

from .auth import (
    advertiser_jwt_required,
    get_current_advertiser,
)


advertising_media_bp = Blueprint(
    "advertising_media",
    __name__,
    url_prefix="/media",
)


ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "video/mp4",
    "video/webm",
    "video/quicktime",
}


MAX_UPLOAD_SIZE = (
    100 * 1024 * 1024
)


def clean_content_type(value):

    if not value:
        return None

    return (
        value
        .split(";", 1)[0]
        .strip()
        .lower()
    )

def serialize_media(media):
    data = media.to_dict()

    data.update({
        "is_image": media.media_type == "image",
        "is_video": media.media_type == "video",
        "is_gif": media.media_type == "gif",
        "is_approved": media.is_approved(),
    })

    return data


def get_owned_request(request_id):
    advertiser = get_current_advertiser()

    if not advertiser:
        return None, None

    ad_request = (
        AdvertisingRequest.query
        .filter_by(
            id=request_id,
            advertiser_user_id=advertiser.id,
        )
        .first()
    )

    if not ad_request:
        return None, advertiser

    return ad_request, advertiser

def get_owned_media(media_id):
    advertiser = get_current_advertiser()

    if not advertiser:
        return None, None

    media = (
        AdvertisingMedia.query
        .filter_by(
            media_id=media_id,
            advertiser_id=advertiser.id,
        )
        .first()
    )

    return media, advertiser

@advertising_media_bp.route(
    "/<int:request_id>/media/initialize",
    methods=["POST"],
)
@advertiser_jwt_required
def initialize_media_upload(
    request_id,
):

    ad_request, advertiser = (
        get_owned_request(
            request_id
        )
    )

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Unauthorized.",
        }), 401

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Advertising request not found.",
        }), 404

    data = (
        request.get_json(
            silent=True
        )
        or {}
    )

    name = (
        data.get("name")
        or ""
    ).strip()

    if not name:
        return jsonify({
            "success": False,
            "error": "Media name is required.",
        }), 400

    if len(name) > 255:
        return jsonify({
            "success": False,
            "error": "Media name is too long.",
        }), 400

    if ad_request.status in {
        "rejected",
        "cancelled",
        "paid",
        "active",
    }:
        return jsonify({
            "success": False,
            "error": "Media upload is not allowed.",
        }), 400

    content_type = clean_content_type(
        data.get("content_type")
    )

    try:
        size = int(
            data.get("size")
        )
    except (
        TypeError,
        ValueError,
    ):
        return jsonify({
            "success": False,
            "error": "Invalid file size.",
        }), 400

    if content_type not in ALLOWED_CONTENT_TYPES:

        return jsonify({
            "success": False,
            "error": (
                "Unsupported advertising media type."
            ),
        }), 400

    if size <= 0:

        return jsonify({
            "success": False,
            "error": "Invalid file size.",
        }), 400

    if size > MAX_UPLOAD_SIZE:

        return jsonify({
            "success": False,
            "error": (
                "Advertising file is too large."
            ),
            "max_size": MAX_UPLOAD_SIZE,
        }), 400

    try:

        from app.services.r2 import (
            initialize_ad_upload,
        )

        result = initialize_ad_upload(
            request_id=ad_request.id,
            content_type=content_type,
            size=size,
        )
  
        current_app.logger.info(
            "R2 AD UPLOAD INITIALIZED | "
            "request_id=%s media_id=%s "
            "upload_mode=%s multipart=%s "
            "object_key=%s size=%s content_type=%s",
            ad_request.id,
            result.get("media_id"),
            result.get("upload_mode"),
            result.get("multipart"),
            result.get("object_key"),
            result.get("size"),
            result.get("content_type"),
        )
  
        current_app.logger.info(
            "R2 AD UPLOAD URL PRESENT: %s",
            bool(result.get("upload_url")),
        )

        current_app.logger.info(
            "R2 AD MULTIPART PART COUNT: %s",
            result.get("part_count"),
        )

        media = AdvertisingMedia(
            media_id=result["media_id"],
            advertiser_id=advertiser.id,
            name=data.get("name") or "Untitled media",
            object_key=result["object_key"],
            original_url=result["original_url"],
            media_type=result["media_type"],
            content_type=result["content_type"],
            size=result["size"],
            status="initialized",
            moderation_status="pending",
            request_id=ad_request.id,
        )

        media.multipart_upload_id = (
            result.get("upload_id")
        )

        media.multipart_part_size = (
            result.get("part_size") or 0
        )

        db.session.add(
            media
        )

        db.session.commit()

        return jsonify({
            "success": True,
            "request_id": ad_request.id,
            "media_id": media.media_id,
            "upload": result,
            "media": media.to_dict(),
        }), 201

    except ValueError as exc:

        db.session.rollback()

        return jsonify({
            "success": False,
            "error": str(exc),
        }), 400

    except Exception:

        db.session.rollback()

        current_app.logger.exception(
            "Failed to initialize advertising upload."
        )

        return jsonify({
            "success": False,
            "error": (
                "Could not initialize advertising upload."
            ),
        }), 500

@advertising_media_bp.route(
    "/<int:request_id>/media/<media_id>/complete",
    methods=["POST"],
)
@advertiser_jwt_required
def complete_media_upload(
    request_id,
    media_id,
):

    ad_request, advertiser = (
        get_owned_request(
            request_id
        )
    )

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Unauthorized.",
        }), 401

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Advertising request not found.",
        }), 404

    media = (
        AdvertisingMedia.query
        .filter_by(
            media_id=media_id,
            request_id=request_id,
        )
        .first()
    )

    if not media:
        return jsonify({
            "success": False,
            "error": "Advertising media not found.",
        }), 404

    if media.status in {
        "processing",
        "ready",
    }:
        return jsonify({
            "success": True,
            "message": "Media has already been completed.",
            "media": media.to_dict(),
        }), 200

    if media.status not in {
        "initialized",
        "uploaded",
    }:
        return jsonify({
            "success": False,
            "error": (
                "This media cannot be completed "
                "from its current state."
            ),
        }), 400

    data = (
        request.get_json(
            silent=True
        )
        or {}
    )

    try:

        from app.services.r2 import (
            complete_multipart_upload,
            verify_uploaded_object,
        )

        if (
            media.multipart_upload_id
        ):

            parts = data.get(
                "parts"
            )

            if not isinstance(
                parts,
                list,
            ) or not parts:

                return jsonify({
                    "success": False,
                    "error": (
                        "Multipart upload parts are required."
                    ),
                }), 400

            complete_multipart_upload(
                object_key=media.object_key,
                upload_id=(
                    media.multipart_upload_id
                ),
                parts=parts,
            )

        verification = (
            verify_uploaded_object(
                object_key=media.object_key,
                expected_size=media.size,
                expected_content_type=(
                    media.content_type
                ),
            )
        )

        if not verification.get(
            "exists"
        ):
            return jsonify({
                "success": False,
                "error": (
                    "Uploaded media could not be verified."
                ),
            }), 400

        # --------------------------------------------------
        # Processing
        # --------------------------------------------------

        media.status = "processing"
        media.moderation_status = "pending"
        media.updated_at = datetime.utcnow()

        media.multipart_upload_id = None
        media.multipart_part_size = 0

        db.session.commit()

        # --------------------------------------------------
        # Process media
        # --------------------------------------------------

        from ..services.media_manager import (
            process_advertising_media,
        )

        processed_media = (
            process_advertising_media(
                media.id
            )
        )

        if not processed_media:

            return jsonify({
                "success": False,
                "error": (
                    "Media processing failed."
                ),
            }), 500

        return jsonify({
            "success": True,
            "message": (
                "Media upload completed and "
                "processing finished."
            ),
            "media": (
                processed_media.to_dict()
            ),
        }), 200

    except ValueError as exc:

        db.session.rollback()

        return jsonify({
            "success": False,
            "error": str(exc),
        }), 400

    except Exception:

        db.session.rollback()

        current_app.logger.exception(
            "Failed to complete advertising media upload."
        )

        return jsonify({
            "success": False,
            "error": (
                "Could not complete advertising media."
            ),
        }), 500

@advertising_media_bp.route(
    "",
    methods=["GET"],
)
@advertiser_jwt_required
def list_library_media():
    advertiser = get_current_advertiser()

    search = (
        request.args.get("search") or ""
    ).strip()

    media_type = (
        request.args.get("media_type") or ""
    ).strip().lower()

    status = (
        request.args.get("status") or ""
    ).strip().lower()

    moderation_status = (
        request.args.get("moderation_status") or ""
    ).strip().lower()

    query = AdvertisingMedia.query.filter(
        AdvertisingMedia.advertiser_id
        == advertiser.id
    )

    if search:
        query = query.filter(
            AdvertisingMedia.name.ilike(
                f"%{search}%"
            )
        )

    if media_type:
        if media_type not in {
            "image",
            "video",
            "gif",
        }:
            return jsonify({
                "success": False,
                "error": "Invalid media type.",
            }), 400

        query = query.filter(
            AdvertisingMedia.media_type
            == media_type
        )

    if status:
        query = query.filter(
            AdvertisingMedia.status
            == status
        )

    if moderation_status:
        query = query.filter(
            AdvertisingMedia.moderation_status
            == moderation_status
        )

    media_items = (
        query
        .order_by(
            AdvertisingMedia.created_at.desc()
        )
        .all()
    )

    return jsonify({
        "success": True,
        "media": [
            serialize_media(item)
            for item in media_items
        ],
    }), 200

@advertising_media_bp.route(
    "/<int:request_id>/media",
    methods=["GET"],
)
@advertiser_jwt_required
def list_selected_campaign_media(request_id):
    ad_request, advertiser = get_owned_request(request_id)

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Unauthorized.",
        }), 401

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Advertising request not found.",
        }), 404

    campaign = AdvertisingCampaign.query.filter_by(
        request_id=ad_request.id,
    ).first()

    if not campaign:
        return jsonify({
            "success": False,
            "error": "Campaign not found.",
        }), 404

    # Load media through the campaign-media relationship.
    attached_rows = (
        CampaignMedia.query
        .filter_by(campaign_id=campaign.id)
        .all()
    )

    media_items = []

    for row in attached_rows:
        media = AdvertisingMedia.query.filter_by(
            id=row.media_id,
            advertiser_id=advertiser.id,
        ).first()

        if media:
            item = media.to_dict()
            item["selected"] = True
            media_items.append(item)

    return jsonify({
        "success": True,
        "request_id": ad_request.id,
        "campaign_id": campaign.id,
        "media": media_items,
        "count": len(media_items),
    }), 200


@advertising_media_bp.route(
    "/initialize",
    methods=["POST"],
)
@advertiser_jwt_required
def initialize_global_media_upload():
    advertiser = get_current_advertiser()

    data = (
        request.get_json(
            silent=True
        )
        or {}
    )

    name = (
        data.get("name") or ""
    ).strip()

    content_type = clean_content_type(
        data.get("content_type")
    )

    size = data.get("size")

    if not name:
        return jsonify({
            "success": False,
            "error": "Media name is required.",
        }), 400

    if len(name) > 255:
        return jsonify({
            "success": False,
            "error": (
                "Media name must not exceed "
                "255 characters."
            ),
        }), 400

    if content_type not in ALLOWED_CONTENT_TYPES:
        return jsonify({
            "success": False,
            "error": "Unsupported media type.",
        }), 400

    try:
        size = int(size)
    except (
        TypeError,
        ValueError,
    ):
        return jsonify({
            "success": False,
            "error": "Invalid media size.",
        }), 400

    if size <= 0:
        return jsonify({
            "success": False,
            "error": "Media size must be greater than zero.",
        }), 400

    if size > MAX_UPLOAD_SIZE:
        return jsonify({
            "success": False,
            "error": (
                "Media exceeds the 100 MB upload limit."
            ),
        }), 400

    try:
        from app.services.r2 import (
            initialize_ad_upload,
        )

        result = initialize_ad_upload(
            advertiser_id=advertiser.id,
            request_id=None,
            content_type=content_type,
            size=size,
        )

        media = AdvertisingMedia(
            media_id=result["media_id"],
            advertiser_id=advertiser.id,
            name=name,
            object_key=result["object_key"],
            original_url=result.get(
                "original_url"
            ),
            media_type=result["media_type"],
            content_type=result["content_type"],
            size=result["size"],
            status="initialized",
            moderation_status="pending",
            request_id=None,
        )

        if result.get("multipart_upload_id"):
            media.multipart_upload_id = (
                result["multipart_upload_id"]
            )

        if result.get("multipart_part_size"):
            media.multipart_part_size = (
                result["multipart_part_size"]
            )

        db.session.add(media)
        db.session.commit()

        return jsonify({
            "success": True,
            "media": serialize_media(media),
            "upload": result,
        }), 201

    except Exception as exc:
        db.session.rollback()

        return jsonify({
            "success": False,
            "error": (
                "Unable to initialize media upload."
            ),
            "message": str(exc),
        }), 500

@advertising_media_bp.route(
    "/<media_id>/complete",
    methods=["POST"],
)
@advertiser_jwt_required
def complete_global_media_upload(media_id):
    media, advertiser = get_owned_media(
        media_id
    )

    if not media:
        return jsonify({
            "success": False,
            "error": "Media not found.",
        }), 404

    if media.status in {
        "processing",
        "ready",
    }:
        return jsonify({
            "success": True,
            "message": "Media has already been completed.",
            "media": serialize_media(media),
        }), 200

    if media.status not in {
        "initialized",
        "uploaded",
    }:
        return jsonify({
            "success": False,
            "error": (
                f"Media cannot be completed "
                f"from status '{media.status}'."
            ),
        }), 400

    try:
        from app.services.r2 import (
            verify_uploaded_object,
        )

        from app.services.r2 import (
            complete_multipart_upload,
        )

        data = (
            request.get_json(
                silent=True
            )
            or {}
        )

        parts = data.get("parts") or []

        if media.multipart_upload_id:
            complete_multipart_upload(
                object_key=media.object_key,
                upload_id=media.multipart_upload_id,
                parts=parts,
            )

        verification = verify_uploaded_object(
            object_key=media.object_key,
            expected_size=media.size,
            expected_content_type=media.content_type,
        )

        if not verification.get("exists"):
            media.status = "failed"
            media.moderation_status = (
                "review_required"
            )
            media.moderation_reason = (
                "Uploaded object could not be verified."
            )
            media.updated_at = datetime.utcnow()

            db.session.commit()

            return jsonify({
                "success": False,
                "error": (
                    "Uploaded media could not be verified."
                ),
                "media": serialize_media(media),
            }), 400

        media.status = "processing"
        media.moderation_status = "pending"
        media.updated_at = datetime.utcnow()

        db.session.commit()

        from ..services.media_manager import (
            process_advertising_media,
        )

        processed_media = (
            process_advertising_media(
                media.id
            )
        )

        if not processed_media:
            return jsonify({
                "success": False,
                "error": (
                    "Media processing failed."
                ),
            }), 500

        return jsonify({
            "success": True,
            "message": (
                "Media uploaded and processed."
            ),
            "media": serialize_media(
                processed_media
            ),
        }), 200

    except Exception as exc:
        db.session.rollback()

        media = (
            AdvertisingMedia.query
            .filter_by(
                media_id=media_id,
                advertiser_id=advertiser.id,
            )
            .first()
        )

        if media:
            media.status = "failed"
            media.moderation_status = (
                "review_required"
            )
            media.moderation_reason = (
                str(exc)[:2000]
            )
            media.updated_at = datetime.utcnow()

            db.session.commit()

        return jsonify({
            "success": False,
            "error": (
                "Unable to complete media upload."
            ),
            "message": str(exc),
        }), 500


@advertising_media_bp.route(
    "/<media_id>/process",
    methods=["POST"],
)
@advertiser_jwt_required
def process_global_media(media_id):
    media, advertiser = get_owned_media(
        media_id
    )

    if not media:
        return jsonify({
            "success": False,
            "error": "Media not found.",
        }), 404

    if (
        media.status == "ready"
        and media.moderation_status == "approved"
    ):
        return jsonify({
            "success": True,
            "message": "Media is already approved.",
            "media": serialize_media(media),
        }), 200

    if media.status not in {
        "processing",
        "failed",
        "network_failed",
    }:
        return jsonify({
            "success": False,
            "error": (
                "Media is not in a retryable state."
            ),
        }), 400

    try:
        from app.services.r2 import (
            verify_uploaded_object,
        )

        verification = verify_uploaded_object(
            object_key=media.object_key,
            expected_size=media.size,
            expected_content_type=media.content_type,
        )

        if not verification.get("exists"):
            media.status = "failed"
            media.moderation_status = (
                "review_required"
            )
            media.moderation_reason = (
                "Uploaded object could not be found."
            )
            media.updated_at = datetime.utcnow()

            db.session.commit()

            return jsonify({
                "success": False,
                "error": (
                    "The uploaded file could not be found."
                ),
                "media": serialize_media(media),
            }), 400

        media.status = "processing"
        media.moderation_status = "pending"
        media.moderation_reason = None
        media.moderation_provider = None
        media.moderation_score = None
        media.moderated_at = None
        media.updated_at = datetime.utcnow()

        db.session.commit()

        from ..services.media_manager import (
            process_advertising_media,
        )

        processed_media = (
            process_advertising_media(
                media.id
            )
        )

        if not processed_media:
            return jsonify({
                "success": False,
                "error": (
                    "Media processing failed."
                ),
            }), 500

        return jsonify({
            "success": True,
            "message": (
                "Media processing completed."
            ),
            "media": serialize_media(
                processed_media
            ),
        }), 200

    except Exception as exc:
        db.session.rollback()

        media = (
            AdvertisingMedia.query
            .filter_by(
                media_id=media_id,
                advertiser_id=advertiser.id,
            )
            .first()
        )

        if media:
            media.status = "failed"
            media.moderation_status = (
                "review_required"
            )
            media.moderation_reason = (
                str(exc)[:2000]
            )
            media.updated_at = datetime.utcnow()

            db.session.commit()

        return jsonify({
            "success": False,
            "error": (
                "Unable to process media."
            ),
            "message": str(exc),
        }), 500

@advertising_media_bp.route(
    "/<int:request_id>/media/<media_id>/process",
    methods=["POST"],
)
@advertiser_jwt_required
def retry_media_processing(
    request_id,
    media_id,
):

    ad_request, advertiser = (
        get_owned_request(
            request_id
        )
    )

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Unauthorized.",
        }), 401

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Advertising request not found.",
        }), 404

    media = (
        AdvertisingMedia.query
        .filter_by(
            media_id=media_id,
            request_id=request_id,
            advertiser_id=advertiser.id,
        )
        .first()
    )

    if not media:
        return jsonify({
            "success": False,
            "error": "Advertising media not found.",
        }), 404

    if (
        media.status == "ready"
        and media.moderation_status == "approved"
    ):
        return jsonify({
            "success": True,
            "message": "Media is already ready and approved.",
            "media": media.to_dict(),
        }), 200

    retryable_statuses = {
        "processing",
        "failed",
    }

    if media.status not in retryable_statuses:
        return jsonify({
            "success": False,
            "error": (
                "This media cannot be processed again "
                "from its current state."
            ),
            "status": media.status,
        }), 400

    try:

        verification = verify_uploaded_object(
            object_key=media.object_key,
            expected_size=media.size,
            expected_content_type=media.content_type,
        )

        if not verification.get("exists"):
            media.status = "failed"
            media.moderation_status = "review_required"
            media.moderation_reason = (
                "The uploaded media object could not "
                "be found in storage."
            )
            media.moderation_provider = "system"
            media.updated_at = datetime.utcnow()

            db.session.commit()

            return jsonify({
                "success": False,
                "error": (
                    "The uploaded media could not be "
                    "found in storage."
                ),
                "media": media.to_dict(),
            }), 400

        media.status = "processing"
        media.moderation_status = "pending"
        media.moderation_reason = None
        media.moderation_provider = None
        media.moderation_score = None
        media.moderated_at = None
        media.updated_at = datetime.utcnow()

        db.session.commit()

        from app.advertising.services.media_manager import (
            process_advertising_media,
        )

        processed_media = (
            process_advertising_media(
                media.id
            )
        )

        if not processed_media:

            return jsonify({
                "success": False,
                "error": (
                    "Media processing failed."
                ),
            }), 500

        return jsonify({
            "success": True,
            "message": (
                "Media was processed and "
                "moderated successfully."
            ),
            "media": (
                processed_media.to_dict()
            ),
        }), 200

    except ValueError as exc:

        db.session.rollback()

        return jsonify({
            "success": False,
            "error": str(exc),
        }), 400

    except Exception:

        db.session.rollback()

        current_app.logger.exception(
            "Failed to retry advertising media processing. "
            "request_id=%s media_id=%s",
            request_id,
            media_id,
        )

        return jsonify({
            "success": False,
            "error": (
                "Could not process advertising media."
            ),
        }), 500

advertising_media_bp.route(
    "/<media_id>/rename",
    methods=["PATCH"],
)
@advertiser_jwt_required
def rename_global_media(media_id):
    media, advertiser = get_owned_media(
        media_id
    )

    if not media:
        return jsonify({
            "success": False,
            "error": "Media not found.",
        }), 404

    data = (
        request.get_json(
            silent=True
        )
        or {}
    )

    name = (
        data.get("name") or ""
    ).strip()

    if not name:
        return jsonify({
            "success": False,
            "error": "Media name is required.",
        }), 400

    if len(name) > 255:
        return jsonify({
            "success": False,
            "error": (
                "Media name must not exceed "
                "255 characters."
            ),
        }), 400

    try:
        media.name = name
        media.updated_at = datetime.utcnow()

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Media renamed successfully.",
            "media": serialize_media(media),
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "success": False,
            "error": "Unable to rename media.",
        }), 500

@advertising_media_bp.route(
    "/<media_id>",
    methods=["DELETE"],
)
@advertiser_jwt_required
def delete_global_media(media_id):
    media, advertiser = get_owned_media(
        media_id
    )

    if not media:
        return jsonify({
            "success": False,
            "error": "Media not found.",
        }), 404

    if media.status in {
        "initialized",
        "processing",
    }:
        return jsonify({
            "success": False,
            "error": (
                "This media is currently being "
                "uploaded or processed."
            ),
        }), 400

    attached = (
        CampaignMedia.query
        .filter_by(
            media_id=media.id
        )
        .first()
    )

    if attached:
        return jsonify({
            "success": False,
            "error": (
                "This media is attached to a campaign. "
                "Remove it from the campaign first."
            ),
        }), 400

    try:
        db.session.delete(media)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Media deleted successfully.",
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "success": False,
            "error": "Unable to delete media.",
        }), 500
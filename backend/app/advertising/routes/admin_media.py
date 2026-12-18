from flask import Blueprint, jsonify, request

from app.advertising.services.campaign_shared import (
    get_admin_campaign,
    get_admin_campaign_request,
    get_available_media,
    get_selected_media,
    attach_media_to_campaign,
    detach_media_from_campaign,
)

from datetime import datetime

from flask import (
    Blueprint,
    request,
    jsonify,
    current_app,
)

from ...extensions import db
from app.models import (
    AdvertisingRequest,
    AdvertisingMedia,
    AdvertisingCampaign,
    CampaignMedia,
)

from ..services.media_manager import (
    process_advertising_media,
)

from app.auth.jwt import (
    jwt_required_custom,
    roles_required,
)


admin_media_bp = Blueprint(
    "admin_media",
    __name__,
    url_prefix="/admin/requests",
)

@admin_media_bp.get("/<int:request_id>/campaign/media")
@jwt_required_custom
@roles_required("admin")
def list_campaign_media(request_id):
    """
    List approved media uploaded by the authenticated admin.
    """
    from flask_jwt_extended import get_jwt_identity

    admin_request = get_admin_campaign_request(
        request_id
    )

    try:
        admin_id = int(get_jwt_identity())
    except (TypeError, ValueError):
        return jsonify({
            "success": False,
            "error": "Invalid administrator identity.",
        }), 401

    search = (
        request.args.get("search") or ""
    ).strip()

    media_type = (
        request.args.get("media_type") or ""
    ).strip().lower()

    if media_type and media_type not in {
        "image",
        "video",
        "gif",
    }:
        return jsonify({
            "success": False,
            "error": "Invalid media type.",
        }), 400

    media_items = get_available_media(
        admin_request,
        admin_id=admin_id,
        search=search,
        media_type=media_type,
    )

    return jsonify({
        "success": True,
        "request_id": admin_request.id,
        "media": media_items,
        "count": len(media_items),
    }), 200

@admin_media_bp.get("/media/library")
@jwt_required_custom
@roles_required("admin")
def list_admin_media_library():
    """
    List all advertising media owned by the authenticated admin.

    Supports:
        ?search=summer
        ?media_type=image
        ?media_type=video
        ?media_type=gif
    """
    from flask_jwt_extended import get_jwt_identity
    from app.models import AdminUser

    search = (request.args.get("search") or "").strip()
    media_type = (
        request.args.get("media_type") or ""
    ).strip().lower()

    if media_type and media_type not in {
        "image",
        "video",
        "gif",
    }:
        return jsonify({
            "success": False,
            "error": "Invalid media type.",
        }), 400

    # Resolve the authenticated admin.
    identity = get_jwt_identity()

    try:
        admin_id = int(identity)
    except (TypeError, ValueError):
        return jsonify({
            "success": False,
            "error": "Invalid administrator identity.",
        }), 401

    admin = AdminUser.query.filter_by(
        id=admin_id
    ).first()

    if not admin:
        return jsonify({
            "success": False,
            "error": "Administrator not found.",
        }), 401

    # Include media explicitly owned by this admin.
    query = AdvertisingMedia.query.filter(
        AdvertisingMedia.uploaded_by_admin_id == admin.id,
        AdvertisingMedia.owner_type == "admin",
    )

    if search:
        query = query.filter(
            AdvertisingMedia.name.ilike(
                f"%{search}%"
            )
        )

    if media_type:
        query = query.filter(
            AdvertisingMedia.media_type == media_type
        )

    media_items = (
        query
        .order_by(AdvertisingMedia.created_at.desc())
        .all()
    )

    return jsonify({
        "success": True,
        "media": [
            admin_media_response(item)
            for item in media_items
        ],
        "count": len(media_items),
    }), 200

@admin_media_bp.get("/<int:request_id>/campaign/selected-media")
@jwt_required_custom
@roles_required("admin")
def list_selected_campaign_media(request_id):
    """
    Return media currently attached to the campaign.
    """
    _, campaign = get_admin_campaign(request_id)

    media_items = get_selected_media(campaign)

    return jsonify({
        "success": True,
        "request_id": request_id,
        "campaign_id": campaign.id,
        "media": media_items,
        "count": len(media_items),
    }), 200


@admin_media_bp.post("/<int:request_id>/campaign/media")
@jwt_required_custom
@roles_required("admin")
def attach_campaign_media(request_id):
    """
    Attach approved media uploaded by this admin.

    JSON:
    {
        "media_ids": [1, 2, 3]
    }
    """
    from flask_jwt_extended import get_jwt_identity

    payload = request.get_json(silent=True) or {}
    media_ids = payload.get("media_ids")

    if not isinstance(media_ids, list) or not media_ids:
        return jsonify({
            "success": False,
            "error": "media_ids must be a non-empty array.",
        }), 400

    try:
        admin_id = int(get_jwt_identity())
    except (TypeError, ValueError):
        return jsonify({
            "success": False,
            "error": "Invalid administrator identity.",
        }), 401

    selected = attach_media_to_campaign(
        request_id=request_id,
        media_ids=media_ids,
        admin_id=admin_id,
    )

    return jsonify({
        "success": True,
        "message": "Campaign media updated.",
        "request_id": request_id,
        "media": selected,
        "count": len(selected),
    }), 200


@admin_media_bp.delete(
    "/<int:request_id>/campaign/media/<int:media_id>"
)
@jwt_required_custom
@roles_required("admin")
def detach_campaign_media(request_id, media_id):
    """
    Detach media from the campaign without deleting the file.
    """
    result = detach_media_from_campaign(
        request_id,
        media_id,
    )

    return jsonify({
        "success": True,
        **result,
    }), 200


ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "video/mp4",
    "video/webm",
    "video/quicktime",
}

MAX_UPLOAD_SIZE = 100 * 1024 * 1024


def clean_content_type(value):
    if not value:
        return None

    return (
        value.split(";", 1)[0]
        .strip()
        .lower()
    )


def get_admin_request(request_id):
    return AdvertisingRequest.query.filter_by(
        id=request_id,
        source="admin",
    ).first()


def admin_media_response(media):
    data = media.to_dict()

    data.update({
        "is_image": media.media_type == "image",
        "is_video": media.media_type == "video",
        "is_gif": media.media_type == "gif",
        "is_approved": media.is_approved(),
    })

    return data


def resolve_admin_media_owner(ad_request):
    """
    Resolve the owner of media uploaded to an admin campaign.

    Public advertiser ownership remains unchanged.
    Admin-created campaigns may use their creating admin
    when no advertiser is associated with the request.
    """
    if ad_request is None:
        return None

    # Prefer an explicitly associated advertiser.
    advertiser_id = ad_request.advertiser_user_id

    if advertiser_id is not None:
        from app.models import AdvertiserUser

        advertiser = AdvertiserUser.query.filter_by(
            id=advertiser_id,
            is_active=True,
        ).first()

        if advertiser is None:
            return None

        return {
            "owner_type": "advertiser",
            "advertiser_id": advertiser.id,
            "admin_id": None,
        }

    # Only admin-created requests may fall back to admin ownership.
    if ad_request.source != "admin":
        return None

    admin_id = ad_request.created_by_admin_id

    if admin_id is None:
        return None

    from app.models import AdminUser

    admin = AdminUser.query.filter_by(
        id=admin_id,
    ).first()

    if admin is None:
        return None

    return {
        "owner_type": "admin",
        "advertiser_id": None,
        "admin_id": admin.id,
    }


@admin_media_bp.route(
    "/<int:request_id>/campaign/media/upload/initialize",
    methods=["POST"],
)
@jwt_required_custom
@roles_required("admin")
def initialize_admin_campaign_upload(request_id):
    ad_request = get_admin_request(request_id)

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Admin campaign request not found.",
        }), 404

    campaign = AdvertisingCampaign.query.filter_by(
        request_id=ad_request.id,
    ).first()

    if not campaign:
        return jsonify({
            "success": False,
            "error": "Campaign not found.",
        }), 404

    if ad_request.status in {
        "rejected",
        "cancelled",
        "paid",
        "active",
    }:
        return jsonify({
            "success": False,
            "error": "Media upload is not allowed for this request.",
        }), 400

    data = request.get_json(silent=True) or {}

    name = (data.get("name") or "").strip()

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

    content_type = clean_content_type(
        data.get("content_type")
    )

    if content_type not in ALLOWED_CONTENT_TYPES:
        return jsonify({
            "success": False,
            "error": "Unsupported advertising media type.",
        }), 400

    try:
        size = int(data.get("size"))
    except (TypeError, ValueError):
        return jsonify({
            "success": False,
            "error": "Invalid file size.",
        }), 400

    if size <= 0 or size > MAX_UPLOAD_SIZE:
        return jsonify({
            "success": False,
            "error": "File size must be between 1 byte and 100 MB.",
            "max_size": MAX_UPLOAD_SIZE,
        }), 400

    ownership = resolve_admin_media_owner(ad_request)

    if ownership is None:
        return jsonify({
            "success": False,
            "error": (
                "Could not resolve the advertiser or admin "
                "responsible for this campaign's media."
            ),
            "code": "MEDIA_OWNER_RESOLUTION_FAILED",
        }), 409

    try:
        from app.services.r2 import initialize_ad_upload

        result = initialize_ad_upload(
            request_id=ad_request.id,
            content_type=content_type,
            size=size,
        )

        media = AdvertisingMedia(
            media_id=result["media_id"],
        
            advertiser_id=ownership["advertiser_id"],
            owner_type=ownership["owner_type"],
            uploaded_by_admin_id=ownership["admin_id"],
        
            name=name,
            object_key=result["object_key"],
            original_url=result["original_url"],
            media_type=result["media_type"],
            content_type=result["content_type"],
            size=result["size"],
        
            status="initialized",
            moderation_status="pending",
            request_id=ad_request.id,
        )

        media.multipart_upload_id = result.get("upload_id")
        media.multipart_part_size = result.get("part_size") or 0

        db.session.add(media)
        db.session.commit()

        return jsonify({
            "success": True,
            "request_id": ad_request.id,
            "media_id": media.media_id,
            "media": admin_media_response(media),
            "upload": result,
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
            "Failed to initialize admin campaign media upload."
        )

        return jsonify({
            "success": False,
            "error": "Could not initialize media upload.",
        }), 500


@admin_media_bp.route(
    "/<int:request_id>/campaign/media/upload/<media_id>/complete",
    methods=["POST"],
)
@jwt_required_custom
@roles_required("admin")
def complete_admin_campaign_upload(request_id, media_id):
    ad_request = get_admin_request(request_id)

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Admin campaign request not found.",
        }), 404

    media = AdvertisingMedia.query.filter_by(
        media_id=media_id,
        request_id=ad_request.id,
    ).first()

    if not media:
        return jsonify({
            "success": False,
            "error": "Admin campaign media not found.",
        }), 404

    if media.status in {"processing", "ready"}:
        return jsonify({
            "success": True,
            "message": "Media has already been completed.",
            "media": admin_media_response(media),
        }), 200

    if media.status not in {"initialized", "uploaded"}:
        return jsonify({
            "success": False,
            "error": "Media cannot be completed from its current state.",
        }), 400

    data = request.get_json(silent=True) or {}

    try:
        from app.services.r2 import (
            complete_multipart_upload,
            verify_uploaded_object,
        )

        if media.multipart_upload_id:
            parts = data.get("parts")

            if not isinstance(parts, list) or not parts:
                return jsonify({
                    "success": False,
                    "error": "Multipart upload parts are required.",
                }), 400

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
            return jsonify({
                "success": False,
                "error": "Uploaded media could not be verified.",
            }), 400

        media.status = "processing"
        media.moderation_status = "pending"
        media.updated_at = datetime.utcnow()
        media.multipart_upload_id = None
        media.multipart_part_size = 0

        db.session.commit()

        processed_media = process_advertising_media(media.id)

        if not processed_media:
            return jsonify({
                "success": False,
                "error": "Media processing failed.",
            }), 500

        return jsonify({
            "success": True,
            "message": "Media uploaded and processed.",
            "media": admin_media_response(processed_media),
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
            "Failed to complete admin campaign media upload."
        )

        return jsonify({
            "success": False,
            "error": "Could not complete media upload.",
        }), 500
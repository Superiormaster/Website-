from flask import abort
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import (
    AdvertisingRequest,
    AdvertisingCampaign,
    AdvertisingMedia,
    CampaignMedia,
)


def get_admin_campaign_request(request_id):
    """
    Only return requests created through the admin campaign flow.
    """
    request = AdvertisingRequest.query.filter_by(
        id=request_id,
        source="admin",
    ).first()

    if not request:
        abort(404, description="Admin campaign request not found.")

    return request


def get_admin_campaign(request_id):
    """
    Retrieve the admin-owned request and its campaign.
    """
    request = get_admin_campaign_request(request_id)

    campaign = AdvertisingCampaign.query.filter_by(
        request_id=request.id
    ).first()

    if not campaign:
        abort(404, description="Campaign not found.")

    return request, campaign


def serialize_media(media, selected=False, selected_at=None):
    """
    Return a consistent media response for the admin interface.
    """
    data = media.to_dict()

    data["selected"] = selected
    data["selected_at"] = (
        selected_at.isoformat() if selected_at else None
    )

    return data


def get_selected_media(campaign):
    """
    Return media currently attached to the campaign.
    """
    links = CampaignMedia.query.filter_by(
        campaign_id=campaign.id
    ).all()

    result = []

    for link in links:
        media = AdvertisingMedia.query.get(link.media_id)

        if media:
            result.append(
                serialize_media(
                    media,
                    selected=True,
                    selected_at=link.created_at,
                )
            )

    return result

def get_available_media(
    request,
    admin_id,
    search=None,
    media_type=None,
):
    """
    Return approved media uploaded by this admin.

    Media can be reused across multiple admin campaigns.
    Media belonging to advertisers or other admins is excluded.
    """
    query = AdvertisingMedia.query.filter(
        AdvertisingMedia.owner_type == "admin",
        AdvertisingMedia.uploaded_by_admin_id == admin_id,
    )

    if media_type:
        query = query.filter(
            AdvertisingMedia.media_type == media_type
        )

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            AdvertisingMedia.name.ilike(term)
        )

    media_items = (
        query
        .order_by(AdvertisingMedia.created_at.desc())
        .all()
    )

    return [
        serialize_media(media)
        for media in media_items
        if media.is_approved()
    ]

def attach_media_to_campaign(
    request_id,
    media_ids,
    admin_id,
):
    """
    Attach approved media uploaded by the authenticated admin
    to an admin campaign.

    Media can be reused across multiple campaigns. Attaching it
    does not change AdvertisingMedia.request_id or duplicate the file.
    """
    request, campaign = get_admin_campaign(request_id)

    if not isinstance(media_ids, list) or not media_ids:
        abort(
            400,
            description="Provide at least one media ID.",
        )

    normalized_ids = []

    for value in media_ids:
        try:
            media_id = int(value)
        except (TypeError, ValueError):
            abort(
                400,
                description="Invalid media ID.",
            )

        if media_id <= 0:
            abort(
                400,
                description="Invalid media ID.",
            )

        if media_id not in normalized_ids:
            normalized_ids.append(media_id)

    # Only media uploaded by this authenticated admin is selectable.
    media_items = AdvertisingMedia.query.filter(
        AdvertisingMedia.id.in_(normalized_ids),
        AdvertisingMedia.owner_type == "admin",
        AdvertisingMedia.uploaded_by_admin_id == admin_id,
    ).all()

    found_ids = {
        media.id for media in media_items
    }

    missing_ids = (
        set(normalized_ids) - found_ids
    )

    if missing_ids:
        abort(
            403,
            description=(
                "Some media items are unavailable or do not "
                "belong to this administrator."
            ),
        )

    # Validate every item before modifying the database.
    for media in media_items:
        if not media.is_approved():
            abort(
                400,
                description=(
                    f"Media {media.id} is not approved and ready."
                ),
            )

    existing_links = CampaignMedia.query.filter(
        CampaignMedia.campaign_id == campaign.id,
        CampaignMedia.media_id.in_(normalized_ids),
    ).all()

    already_attached = {
        link.media_id for link in existing_links
    }

    try:
        for media in media_items:
            if media.id in already_attached:
                continue

            db.session.add(
                CampaignMedia(
                    campaign_id=campaign.id,
                    media_id=media.id,
                )
            )

        db.session.commit()

    except IntegrityError:
        db.session.rollback()
        abort(
            409,
            description="Media attachment conflict.",
        )

    except Exception:
        db.session.rollback()
        raise

    return get_selected_media(campaign)


def detach_media_from_campaign(request_id, media_id):
    """
    Remove media from a campaign without deleting the underlying file.
    """
    _, campaign = get_admin_campaign(request_id)

    link = CampaignMedia.query.filter_by(
        campaign_id=campaign.id,
        media_id=media_id,
    ).first()

    if not link:
        abort(404, description="Selected media not found.")

    db.session.delete(link)
    db.session.commit()

    return {
        "message": "Media removed from campaign.",
        "media_id": media_id,
    }
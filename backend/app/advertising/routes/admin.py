from datetime import datetime
from decimal import Decimal

from flask import Blueprint, jsonify, request, current_app
from sqlalchemy.orm import selectinload

from ...extensions import db
from ...models import (
    AdvertisingRequest,
    AdvertisingCampaign,
    AdvertisingCampaignTarget,
    AdvertisingPayment,
)

from app.auth.jwt import (
    jwt_required_custom
)


admin_advertising_bp = Blueprint(
    "admin_advertising",
    __name__,
    url_prefix="/admin",
)


@admin_advertising_bp.route("", methods=["GET"])
@jwt_required_custom
def list_advertising():
    """
    List advertising requests and their campaigns.

    Admin authentication is required.
    """

    status_filter = (
        request.args.get("status") or "all"
    ).strip().lower()

    search = (
        request.args.get("search") or ""
    ).strip()

    page = max(
        request.args.get("page", 1, type=int),
        1,
    )

    per_page = min(
        max(
            request.args.get(
                "per_page",
                20,
                type=int,
            ),
            1,
        ),
        100,
    )

    query = (
        AdvertisingRequest.query
        .options(
            selectinload(
                AdvertisingRequest.campaign
            ).selectinload(
                AdvertisingCampaign.targets
            ),
            selectinload(
                AdvertisingRequest.payments
            ),
        )
        .order_by(
            AdvertisingRequest.created_at.desc()
        )
    )

    if status_filter != "all":

        if status_filter in {
            "draft",
            "payment_pending",
            "paid",
            "active",
            "completed",
            "cancelled",
            "rejected",
        }:

            query = query.filter(
                AdvertisingRequest.status
                == status_filter
            )

        elif status_filter in {
            "scheduled",
        }:

            query = query.join(
                AdvertisingCampaign,
                AdvertisingCampaign.request_id
                == AdvertisingRequest.id,
            ).filter(
                AdvertisingCampaign.status
                == "scheduled"
            )

        elif status_filter == "campaign_active":

            query = query.join(
                AdvertisingCampaign,
                AdvertisingCampaign.request_id
                == AdvertisingRequest.id,
            ).filter(
                AdvertisingCampaign.status
                == "active"
            )

        else:
            return jsonify({
                "success": False,
                "error": "Invalid status filter.",
            }), 400

    if search:

        pattern = f"%{search}%"

        query = query.filter(
            db.or_(
                AdvertisingRequest.company_name.ilike(
                    pattern
                ),
                AdvertisingRequest.contact_name.ilike(
                    pattern
                ),
                AdvertisingRequest.email.ilike(
                    pattern
                ),
                AdvertisingRequest.public_token.ilike(
                    pattern
                ),
            )
        )

    pagination = query.paginate(
        page=page,
        per_page=per_page,
        error_out=False,
    )

    results = []

    now = datetime.utcnow()

    for ad_request in pagination.items:

        campaign = ad_request.campaign

        targets = []
        payments = []

        if campaign:

            for target in campaign.targets:

                targets.append({
                    "id": target.id,
                    "platform": target.platform,
                    "placement": target.placement,
                })

        successful_payments = []
        pending_payments = []

        for payment in ad_request.payments:

            payment_status = (
                getattr(payment, "status", "")
                or ""
            ).lower()

            payment_data = {
                "id": payment.id,
                "reference": getattr(
                    payment,
                    "reference",
                    None,
                ),
                "amount": (
                    float(payment.amount)
                    if payment.amount is not None
                    else None
                ),
                "currency": getattr(
                    payment,
                    "currency",
                    "NGN",
                ),
                "status": payment_status,
                "created_at": (
                    payment.created_at.isoformat()
                    if getattr(
                        payment,
                        "created_at",
                        None,
                    )
                    else None
                ),
            }

            payments.append(payment_data)

            if payment_status in {
                "success",
                "successful",
                "paid",
                "completed",
            }:
                successful_payments.append(
                    payment_data
                )

            elif payment_status in {
                "pending",
                "processing",
                "initialized",
            }:
                pending_payments.append(
                    payment_data
                )

        campaign_status = (
            campaign.status
            if campaign
            else "not_created"
        )

        start_date = (
            campaign.start_date
            if campaign
            else None
        )

        end_date = (
            campaign.end_date
            if campaign
            else None
        )

        # This is a reporting indicator, not an
        # automatic activation or billing operation.
        is_running = (
            campaign is not None
            and campaign_status == "active"
            and (
                start_date is None
                or start_date <= now
            )
            and (
                end_date is None
                or end_date >= now
            )
        )

        results.append({
            "id": ad_request.id,
            "request_id": ad_request.id,
            "public_token": ad_request.public_token,

            "source": ad_request.source,

            "company_name": (
                ad_request.company_name
            ),

            "contact_name": (
                ad_request.contact_name
            ),

            "email": ad_request.email,
            "phone": ad_request.phone,

            "request_status": ad_request.status,

            "campaign": (
                {
                    "id": campaign.id,
                    "name": campaign.name,
                    "description": campaign.description,

                    "status": campaign.status,

                    "budget": (
                        float(campaign.budget)
                        if campaign.budget is not None
                        else None
                    ),

                    "currency": (
                        campaign.currency or "NGN"
                    ),

                    "start_date": (
                        start_date.isoformat()
                        if start_date
                        else None
                    ),

                    "end_date": (
                        end_date.isoformat()
                        if end_date
                        else None
                    ),

                    "impressions": (
                        campaign.impressions or 0
                    ),

                    "clicks": (
                        campaign.clicks or 0
                    ),

                    "targets": targets,

                    "is_running": is_running,
                }
                if campaign
                else None
            ),

            "payment_status": (
                "paid"
                if successful_payments
                else (
                    "pending"
                    if pending_payments
                    else "unpaid"
                )
            ),

            "payments": payments,

            "created_at": (
                ad_request.created_at.isoformat()
                if ad_request.created_at
                else None
            ),

            "updated_at": (
                ad_request.updated_at.isoformat()
                if ad_request.updated_at
                else None
            ),
        })

    return jsonify({
        "success": True,

        "requests": results,

        "pagination": {
            "page": pagination.page,
            "per_page": pagination.per_page,
            "total": pagination.total,
            "pages": pagination.pages,
        },
    }), 200

@admin_advertising_bp.route("/campaigns", methods=["GET"])
@jwt_required_custom
def list_admin_campaigns():
    try:
        # Query parameters
        status_filter = (
            request.args.get("status", "all")
            .strip()
            .lower()
        )

        platform_filter = (
            request.args.get("platform", "all")
            .strip()
            .lower()
        )

        search = (
            request.args.get("search", "")
            .strip()
        )

        page = max(
            request.args.get("page", 1, type=int) or 1,
            1,
        )

        per_page = min(
            max(
                request.args.get(
                    "per_page",
                    10,
                    type=int,
                ) or 10,
                1,
            ),
            100,
        )

        # Base query
        query = (
            AdvertisingCampaign.query
            .options(
                selectinload(
                    AdvertisingCampaign.request
                ),
                selectinload(
                    AdvertisingCampaign.targets
                ),
            )
        )

        # Filter by campaign status
        valid_statuses = {
            "draft",
            "scheduled",
            "active",
            "paused",
            "completed",
            "cancelled",
        }

        if status_filter != "all":
            if status_filter not in valid_statuses:
                return jsonify({
                    "success": False,
                    "message": "Invalid status filter.",
                }), 400

            query = query.filter(
                AdvertisingCampaign.status
                == status_filter
            )

        # Search campaign name, description,
        # company name, and advertiser email.
        if search:
            pattern = f"%{search}%"

            query = query.join(
                AdvertisingCampaign.request
            ).filter(
                db.or_(
                    AdvertisingCampaign.name.ilike(
                        pattern
                    ),
                    AdvertisingCampaign.description.ilike(
                        pattern
                    ),
                    AdvertisingRequest.company_name.ilike(
                        pattern
                    ),
                    AdvertisingRequest.email.ilike(
                        pattern
                    ),
                )
            )

        # Filter by target platform
        if platform_filter != "all":
            query = query.filter(
                AdvertisingCampaign.targets.any(
                    AdvertisingCampaignTarget.platform.ilike(
                        platform_filter
                    )
                )
            )

        # Paginate
        pagination = (
            query
            .order_by(
                AdvertisingCampaign.created_at.desc()
            )
            .paginate(
                page=page,
                per_page=per_page,
                error_out=False,
            )
        )

        results = []

        for campaign in pagination.items:
            ad_request = campaign.request

            targets = campaign.targets or []

            platforms = list(dict.fromkeys(
                target.platform
                for target in targets
                if target.platform
            ))

            placements = list(dict.fromkeys(
                target.placement
                for target in targets
                if target.placement
            ))

            results.append({
                "id": campaign.id,
                "request_id": campaign.request_id,

                "name": campaign.name,
                "description": campaign.description,

                "company_name": (
                    ad_request.company_name
                    if ad_request
                    else None
                ),

                "advertiser": (
                    ad_request.company_name
                    if ad_request
                    else "Superior Ads"
                ),

                "platform": (
                    platforms[0]
                    if len(platforms) == 1
                    else ", ".join(platforms)
                    if platforms
                    else None
                ),

                "platforms": platforms,
                "placements": placements,

                "format": (
                    placements[0]
                    if len(placements) == 1
                    else ", ".join(placements)
                    if placements
                    else None
                ),

                "budget": (
                    float(campaign.budget)
                    if campaign.budget is not None
                    else None
                ),

                "currency": campaign.currency or "NGN",

                "start_date": (
                    campaign.start_date.isoformat()
                    if campaign.start_date
                    else None
                ),

                "end_date": (
                    campaign.end_date.isoformat()
                    if campaign.end_date
                    else None
                ),

                "status": campaign.status,

                "impressions": campaign.impressions or 0,
                "clicks": campaign.clicks or 0,

                "created_at": (
                    campaign.created_at.isoformat()
                    if campaign.created_at
                    else None
                ),

                "updated_at": (
                    campaign.updated_at.isoformat()
                    if campaign.updated_at
                    else None
                ),
            })

        return jsonify({
            "success": True,
            "campaigns": results,

            "pagination": {
                "page": pagination.page,
                "per_page": pagination.per_page,
                "total": pagination.total,
                "pages": pagination.pages,
                "has_next": pagination.has_next,
                "has_prev": pagination.has_prev,
            },
        }), 200

    except Exception:
        current_app.logger.exception(
            "Failed to list admin campaigns"
        )

        return jsonify({
            "success": False,
            "message": "Unable to load campaigns.",
        }), 500

@admin_advertising_bp.route(
    "/campaigns/<int:campaign_id>",
    methods=["PATCH"],
)
@jwt_required_custom
def update_admin_campaign(campaign_id):
    campaign = AdvertisingCampaign.query.get(
        campaign_id
    )

    if campaign is None:
        return jsonify({
            "success": False,
            "message": "Campaign not found.",
        }), 404

    data = request.get_json(silent=True)

    if not isinstance(data, dict) or not data:
        return jsonify({
            "success": False,
            "message": "A JSON object with fields to update is required.",
        }), 400

    allowed_fields = {
        "name",
        "description",
        "status",
        "budget",
        "currency",
        "start_date",
        "end_date",
        "impression_limit",
        "click_limit",
    }

    unknown_fields = set(data.keys()) - allowed_fields

    if unknown_fields:
        return jsonify({
            "success": False,
            "message": "Unsupported fields.",
            "fields": sorted(unknown_fields),
        }), 400

    valid_statuses = {
        "draft",
        "scheduled",
        "active",
        "paused",
        "completed",
        "cancelled",
    }

    try:
        if "name" in data:
            name = data["name"]

            if not isinstance(name, str) or not name.strip():
                return jsonify({
                    "success": False,
                    "message": "Campaign name cannot be empty.",
                }), 400

            if len(name.strip()) > 200:
                return jsonify({
                    "success": False,
                    "message": "Campaign name cannot exceed 200 characters.",
                }), 400

            campaign.name = name.strip()

        if "description" in data:
            description = data["description"]

            if (
                description is not None
                and not isinstance(description, str)
            ):
                return jsonify({
                    "success": False,
                    "message": "Description must be a string or null.",
                }), 400

            campaign.description = description

        if "status" in data:
            status = data["status"]

            if (
                not isinstance(status, str)
                or status.strip().lower() not in valid_statuses
            ):
                return jsonify({
                    "success": False,
                    "message": "Invalid campaign status.",
                    "valid_statuses": sorted(valid_statuses),
                }), 400

            status = status.strip().lower()

            # Prevent activation before payment is confirmed.
            if status == "active":
                ad_request = campaign.request

                if ad_request is None:
                    return jsonify({
                        "success": False,
                        "message": "The campaign has no linked advertising request.",
                    }), 409

                successful_payment = any(
                    (
                        payment.status or ""
                    ).lower() in {
                        "success",
                        "successful",
                        "paid",
                        "completed",
                    }
                    for payment in ad_request.payments
                )

                if (
                    ad_request.source != "admin"
                    and not successful_payment
                ):
                    return jsonify({
                        "success": False,
                        "message": "This campaign cannot be activated until payment is confirmed.",
                    }), 409

            campaign.status = status

        if "budget" in data:
            value = data["budget"]

            if value is None:
                campaign.budget = None
            else:
                try:
                    budget = Decimal(str(value))
                except Exception:
                    return jsonify({
                        "success": False,
                        "message": "Budget must be a valid number.",
                    }), 400

                if not budget.is_finite() or budget < 0:
                    return jsonify({
                        "success": False,
                        "message": "Budget must be a finite, non-negative amount.",
                    }), 400

                campaign.budget = budget

        if "currency" in data:
            currency = data["currency"]

            if (
                not isinstance(currency, str)
                or len(currency.strip()) < 3
                or len(currency.strip()) > 10
            ):
                return jsonify({
                    "success": False,
                    "message": "Invalid currency.",
                }), 400

            campaign.currency = currency.strip().upper()

        def parse_datetime(value, field):
            if value is None or value == "":
                return None

            if not isinstance(value, str):
                raise ValueError(
                    f"{field} must be an ISO 8601 date string or null."
                )

            try:
                parsed = datetime.fromisoformat(
                    value.replace("Z", "+00:00")
                )
            except ValueError:
                raise ValueError(
                    f"{field} must be a valid ISO 8601 date."
                )

            # Store UTC-naive datetimes, matching the model's
            # existing datetime.utcnow() convention.
            if parsed.utcoffset() is not None:
                from datetime import timezone

                parsed = (
                    parsed.astimezone(timezone.utc)
                    .replace(tzinfo=None)
                )

            return parsed

        if "start_date" in data:
            campaign.start_date = parse_datetime(
                data["start_date"],
                "start_date",
            )

        if "end_date" in data:
            campaign.end_date = parse_datetime(
                data["end_date"],
                "end_date",
            )

        if (
            campaign.start_date is not None
            and campaign.end_date is not None
            and campaign.end_date <= campaign.start_date
        ):
            return jsonify({
                "success": False,
                "message": "End date must be later than start date.",
            }), 400

        for field in (
            "impression_limit",
            "click_limit",
        ):
            if field in data:
                value = data[field]

                if value is None:
                    setattr(campaign, field, None)
                    continue

                if isinstance(value, bool):
                    return jsonify({
                        "success": False,
                        "message": f"{field} must be a non-negative integer or null.",
                    }), 400

                try:
                    number = int(value)
                except (TypeError, ValueError):
                    return jsonify({
                        "success": False,
                        "message": f"{field} must be a non-negative integer or null.",
                    }), 400

                if number < 0 or str(number) != str(value).strip():
                    return jsonify({
                        "success": False,
                        "message": f"{field} must be a non-negative integer or null.",
                    }), 400

                setattr(campaign, field, number)

        # Synchronize request status only for corresponding
        # campaign states. Do not mark a request paid here.
        if campaign.request is not None:
            request_status_by_campaign = {
                "active": "active",
                "completed": "completed",
                "cancelled": "cancelled",
            }

            linked_status = request_status_by_campaign.get(
                campaign.status
            )

            if linked_status:
                campaign.request.status = linked_status

            elif (
                campaign.status in {"draft", "scheduled", "paused"}
                and campaign.request.status in {
                    "active",
                    "completed",
                    "cancelled",
                }
            ):
                campaign.request.status = "paid"

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Campaign updated successfully.",
            "campaign": campaign.to_dict(),
        }), 200

    except ValueError as exc:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": str(exc),
        }), 400

    except Exception:
        db.session.rollback()

        current_app.logger.exception(
            "Failed to update admin campaign %s",
            campaign_id,
        )

        return jsonify({
            "success": False,
            "message": "Unable to update campaign.",
        }), 500

@admin_advertising_bp.route(
    "/campaigns/<int:campaign_id>",
    methods=["DELETE"],
)
@jwt_required_custom
def delete_admin_campaign(campaign_id):
    try:
        campaign = AdvertisingCampaign.query.get(
            campaign_id
        )

        if campaign is None:
            return jsonify({
                "success": False,
                "message": "Campaign not found.",
            }), 404

        ad_request = campaign.request

        # Do not delete payment history.
        # A campaign with recorded payments should be
        # cancelled instead of permanently deleted.
        if campaign.payments:
            return jsonify({
                "success": False,
                "message": (
                    "This campaign has payment records and cannot "
                    "be deleted. Cancel it instead."
                ),
            }), 409

        # Preserve the advertising request and its history.
        if ad_request is not None:
            ad_request.status = "draft"

        db.session.delete(campaign)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Campaign deleted successfully.",
            "campaign_id": campaign_id,
        }), 200

    except Exception:
        db.session.rollback()

        current_app.logger.exception(
            "Failed to delete admin campaign %s",
            campaign_id,
        )

        return jsonify({
            "success": False,
            "message": "Unable to delete campaign.",
        }), 500
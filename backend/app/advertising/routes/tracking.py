from flask import (
    Blueprint,
    current_app,
    request,
    jsonify,
    redirect,
)

from ..services.tracking import (
    record_impression,
    record_click,
)


advertising_tracking_bp = Blueprint(
    "advertising_tracking",
    __name__,
)


@advertising_tracking_bp.after_request
def add_tracking_cors_headers(response):
    """
    Permit tracking requests only from configured publisher origins.

    SUPERIOR_ADS_ALLOWED_ORIGINS should contain complete origins,
    for example https://superiornews.app.
    """

    origin = request.headers.get("Origin")

    allowed_origins = current_app.config.get(
        "SUPERIOR_ADS_ALLOWED_ORIGINS",
        [],
    )

    if isinstance(allowed_origins, str):
        allowed_origins = [
            item.strip()
            for item in allowed_origins.split(",")
            if item.strip()
        ]

    if origin and origin in allowed_origins:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Vary"] = "Origin"

    return response


@advertising_tracking_bp.route(
    "/impression",
    methods=["POST"],
)
def impression():
    # The publisher sends text/plain to avoid a JSON preflight
    # request. Parse the JSON body explicitly.
    data = request.get_json(
        force=True,
        silent=True,
    ) or {}

    campaign_id = data.get("campaign_id")
    event_id = data.get("event_id")
    publisher = data.get("publisher")
    placement = data.get("placement")

    if not all([
        campaign_id,
        event_id,
        publisher,
        placement,
    ]):
        return jsonify({
            "success": False,
            "error": (
                "campaign_id, event_id, publisher and "
                "placement are required."
            ),
        }), 400

    try:
        result = record_impression(
            campaign_id=campaign_id,
            event_id=event_id,
            publisher=publisher,
            placement=placement,
        )

    except Exception:
        current_app.logger.exception(
            "Failed to record advertising impression"
        )

        return jsonify({
            "success": False,
            "error": "Unable to record impression.",
        }), 500

    if not result.get("recorded"):
        return jsonify({
            "success": False,
            **result,
        }), 409

    return jsonify({
        "success": True,
        **result,
    }), 200


@advertising_tracking_bp.route(
    "/click/<int:campaign_id>",
    methods=["GET"],
)
def click(campaign_id):
    event_id = request.args.get("event_id")
    publisher = request.args.get("publisher")
    placement = request.args.get("placement")

    if not all([event_id, publisher, placement]):
        return jsonify({
            "success": False,
            "error": "Missing tracking parameters.",
        }), 400

    result = record_click(
        campaign_id=campaign_id,
        event_id=event_id,
        publisher=publisher,
        placement=placement,
    )

    destination = result.get("destination")

    if not destination:
        return jsonify({
            "success": False,
            "error": result.get(
                "error",
                "Unable to resolve advertiser destination.",
            ),
        }), 409

    # A successful new click, a duplicate click, or a click
    # that reached its counting limit can still redirect.
    if not result.get("recorded") and not result.get("redirect"):
        return jsonify({
            "success": False,
            "error": result.get(
                "error",
                "Click tracking failed.",
            ),
        }), 409

    return redirect(destination, code=302)
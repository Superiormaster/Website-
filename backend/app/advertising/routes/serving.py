from flask import Blueprint, request, jsonify

from ..services.ad_selector import select_ads


advertising_serving_bp = Blueprint(
    "advertising_serving",
    __name__,
    url_prefix="/serve",
)


@advertising_serving_bp.route("", methods=["GET"])
def serve_ad():
    publisher = (
        request.args.get("publisher") or ""
    ).strip().lower()

    placement = (
        request.args.get("placement") or ""
    ).strip().lower()

    if not publisher:
        return jsonify({
            "success": False,
            "error": "Publisher is required.",
        }), 400

    if not placement:
        return jsonify({
            "success": False,
            "error": "Placement is required.",
        }), 400

    category = request.args.get("category")
    topic = request.args.get("topic")
    interests = request.args.getlist("interests")

    context = {
        "category": category,
        "topic": topic,
        "interests": interests,
    }

    try:
        limit = int(request.args.get("limit", 5))
    except (TypeError, ValueError):
        limit = 5

    limit = max(0, min(limit, 20))

    result = select_ads(
        publisher=publisher,
        placement=placement,
        context=context,
        limit=limit,
    )

    return jsonify({
        "success": True,
        "publisher": publisher,
        "placement": placement,
        "category": category,
        "topic": topic,
        **result,
    }), 200
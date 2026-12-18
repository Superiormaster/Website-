from flask import Blueprint, jsonify

from app.services.currency import (
    get_currency_rates,
    refresh_all_exchange_rates,
)


currency_bp = Blueprint(
    "currency",
    __name__,
    url_prefix="/api/currency",
)


@currency_bp.route("/rates", methods=["GET"])
def currency_rates():
    return jsonify({
        "success": True,
        **get_currency_rates(),
    }), 200


@currency_bp.route("/refresh", methods=["POST"])
def refresh_currency_rates():
    results = refresh_all_exchange_rates()

    failed = [
        currency
        for currency, success in results.items()
        if not success
    ]

    return jsonify({
        "success": not failed,
        "results": results,
        "failed_currencies": failed,
        **get_currency_rates(),
    }), (200 if not failed else 503)
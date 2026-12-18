from flask import Blueprint, request, jsonify, current_app, flash
import traceback
from sqlalchemy import func
from ..extensions import db, socketio
from ..models import ContactMessage
import os
import requests

bp = Blueprint("public", __name__)

# -----------------------------
@bp.route("/contact", methods=["POST"])
def contact():
    data = request.json

    if not data.get("email") or not data.get("message"):
        return jsonify({"error": "Email and message required"}), 400

    msg = ContactMessage(
        name=data.get("name"),
        email=data.get("email"),
        message=data.get("message")
    )

    db.session.add(msg)
    db.session.commit()

    socketio.emit(
        "new_message",
        msg.to_dict(),
        namespace="/admin"
    )

    return jsonify({"success": True}), 201

# -----------------------------------------
# TRIBE ACCOUNT DELETION REQUEST
# -----------------------------------------

TRIBE_ACCOUNT_API_URL = os.getenv(
    "TRIBE_API_BASE_URL",
    "",
).rstrip("/")

TRIBE_ACCOUNT_SERVICE_TOKEN = os.getenv(
    "TRIBE_ACCOUNT_DELETION_SERVICE_TOKEN",
    "",
).strip()


@bp.route(
    "/tribe/delete-account/request",
    methods=["POST"],
)
def tribe_delete_account_request():

    data = request.get_json(silent=True) or {}

    username = str(
        data.get("username", "")
    ).strip()

    email = str(
        data.get("email", "")
    ).strip().lower()

    full_name = str(
        data.get("full_name", "")
    ).strip()

    if not email:
        return jsonify({
            "success": False,
            "message": "Please enter your Tribe account email.",
        }), 400

    if not username and not full_name:
        return jsonify({
            "success": False,
            "message": (
                "Enter your Tribe username or your full name."
            ),
        }), 400

    if not TRIBE_ACCOUNT_API_URL:
        current_app.logger.error(
            "Tribe account API URL is not configured."
        )

        return jsonify({
            "success": False,
            "message": (
                "Account deletion service is temporarily unavailable."
            ),
        }), 503

    if not TRIBE_ACCOUNT_SERVICE_TOKEN:
        current_app.logger.error(
            "Tribe account deletion service token is not configured."
        )

        return jsonify({
            "success": False,
            "message": (
                "Account deletion service is temporarily unavailable."
            ),
        }), 503

    payload = {
        "username": username,
        "email": email,
        "full_name": full_name,
    }

    headers = {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "X-Tribe-Service-Token": TRIBE_ACCOUNT_SERVICE_TOKEN,
    }

    try:

        response = requests.post(
            (
                f"{TRIBE_ACCOUNT_API_URL}"
                "/api/users/external/delete-account/request/"
            ),
            json=payload,
            headers=headers,
            timeout=20,
        )

        try:
            result = response.json()
        except ValueError:
            result = {}

        if response.status_code in (200, 202):

            return jsonify({
                "success": result.get("success", True),
                "message": result.get(
                    "message",
                    "Your deletion request has been received.",
                ),
            }), response.status_code

        if response.status_code in (400, 401, 403):

            return jsonify({
                "success": False,
                "message": result.get(
                    "message",
                    "We could not process your request.",
                ),
            }), response.status_code

        current_app.logger.error(
            "Tribe deletion request failed. Status: %s",
            response.status_code,
        )

        return jsonify({
            "success": False,
            "message": (
                "We could not process your request right now. "
                "Please try again later."
            ),
        }), 502

    except requests.Timeout:

        current_app.logger.warning(
            "Tribe account deletion request timed out."
        )

        return jsonify({
            "success": False,
            "message": (
                "The request timed out. Please try again."
            ),
        }), 504

    except requests.RequestException:

        current_app.logger.exception(
            "Could not connect to Tribe account API."
        )

        return jsonify({
            "success": False,
            "message": (
                "Unable to connect to the account deletion service."
            ),
        }), 502
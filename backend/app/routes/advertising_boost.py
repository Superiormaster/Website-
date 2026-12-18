import os

import requests

from flask import Blueprint, jsonify, request, current_app
from app.extensions import db
from datetime import date

boost_bp = Blueprint(
    "advertising_boost",
    __name__,
    url_prefix="/api/advertising/boost",
)


TRIBE_API_BASE_URL = os.getenv(
    "TRIBE_API_BASE_URL", ""
).rstrip("/")

TRIBE_POSTS_API_PATH = os.getenv(
    "TRIBE_POSTS_API_PATH",
    "/api/users/boost-session/posts/",
)

TRIBE_API_SERVICE_TOKEN = os.getenv(
    "TRIBE_API_SERVICE_TOKEN",
    "",
).strip()
print("TRIBE_API_SERVICE_TOKEN configured:",
      bool(TRIBE_API_SERVICE_TOKEN))

DEFAULT_TIMEOUT = 15


def _tribe_url(path=None):
    """Build a Tribe API URL. Return None if not configured."""

    if not TRIBE_API_BASE_URL:
        return None

    path = path or TRIBE_POSTS_API_PATH

    if not path.startswith("/"):
        path = f"/{path}"

    return f"{TRIBE_API_BASE_URL}{path}"


def _forward_headers():
    """
    Forward the caller's authorization header and, if configured,
    Superior's service token.

    Tribe must validate the credentials it receives.
    """

    headers = {
        "Accept": "application/json",
    }

    authorization = request.headers.get("Authorization")

    if authorization:
        headers["Authorization"] = authorization

    boost_session = request.headers.get("X-Boost-Session")
    if boost_session:
        headers["X-Boost-Session"] = boost_session

    if TRIBE_API_SERVICE_TOKEN:
        headers["X-Tribe-Service-Token"] = TRIBE_API_SERVICE_TOKEN

    return headers


def _normalise_posts(payload):
    """Normalize supported list response shapes."""

    if isinstance(payload, list):
        return payload

    if not isinstance(payload, dict):
        return []

    for key in ("posts", "results", "data", "items"):
        value = payload.get(key)

        if isinstance(value, list):
            return value

    return []


def _unavailable(message, status=200):
    return jsonify({
        "success": False,
        "available": False,
        "source": "tribe",
        "posts": [],
        "message": message,
    }), status

# Tribe endpoints used by the Superior Boost manager.

TRIBE_BOOST_CREATE_PATH = os.getenv(
    "TRIBE_BOOST_CREATE_PATH",
    "/api/advertising/boosts/",
).strip()

TRIBE_BOOST_UPDATE_PATH = os.getenv(
    "TRIBE_BOOST_UPDATE_PATH",
    "/api/advertising/boosts/{boost_id}/update/",
).strip()

TRIBE_BOOST_DETAIL_PATH = os.getenv(
    "TRIBE_BOOST_DETAIL_PATH",
    "/api/advertising/boosts/{boost_id}/",
).strip()

TRIBE_BOOST_CONFIRM_PATH = os.getenv(
    "TRIBE_BOOST_CONFIRM_PATH",
    "/api/advertising/boosts/{boost_id}/confirm/",
).strip()


def _boost_session_headers():
    """
    Forward the temporary Boost session to Tribe.

    Never accept a Tribe user ID as proof of identity.
    Tribe resolves the user from the session token.
    """

    token = request.headers.get(
        "X-Boost-Session",
        "",
    ).strip()

    if not token:
        return None

    headers = {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "X-Boost-Session": token,
    }

    # This authenticates Superior as a service.
    # It does NOT replace the user's Boost session.
    if TRIBE_API_SERVICE_TOKEN:
        headers["X-Tribe-Service-Token"] = (
            TRIBE_API_SERVICE_TOKEN
        )

    return headers


def _tribe_json_request(
    method,
    path,
    *,
    headers=None,
    json_body=None,
    params=None,
):
    """
    Send a request to Tribe and safely decode its response.

    Returns:
        response, payload
    """

    url = _tribe_url(path)

    if not url:
        return None, None

    response = requests.request(
        method=method,
        url=url,
        headers=headers or {},
        json=json_body,
        params=params,
        timeout=DEFAULT_TIMEOUT,
    )

    try:
        payload = response.json()
    except ValueError:
        payload = {}

    return response, payload


def _tribe_error_response(response, payload):
    """
    Translate a Tribe API error into a safe Superior response.
    """

    code = response.status_code

    if code in (401, 403):
        return jsonify({
            "success": False,
            "code": "BOOST_SESSION_INVALID",
            "message": (
                payload.get("message")
                or "Your Boost session is invalid or expired. "
                   "Return to Tribe and reopen Boost."
            ),
        }), code

    if code == 404:
        return jsonify({
            "success": False,
            "code": "BOOST_NOT_FOUND",
            "message": (
                payload.get("message")
                or "The requested Boost campaign or post was not found."
            ),
        }), 404

    if code == 400:
        return jsonify({
            "success": False,
            "code": (
                payload.get("code")
                or "BOOST_REQUEST_INVALID"
            ),
            "message": (
                payload.get("message")
                or "Tribe rejected the Boost request."
            ),
            "details": payload.get("errors"),
        }), 400

    if code == 409:
        return jsonify({
            "success": False,
            "code": (
                payload.get("code")
                or "BOOST_CONFLICT"
            ),
            "message": (
                payload.get("message")
                or "The Boost request conflicts with its current state."
            ),
        }), 409

    return jsonify({
        "success": False,
        "code": "TRIBE_API_ERROR",
        "message": (
            "Tribe could not complete the request. Please try again."
        ),
    }), 502


@boost_bp.get("/tribe/posts")
def get_tribe_posts():
    """
    Fetch the authenticated user's eligible Tribe posts.

    GET /api/advertising/boost/tribe/posts
    """

    tribe_url = _tribe_url()

    if not tribe_url:
        return _unavailable("Tribe API is not configured yet.")

    query_params = {}

    allowed_params = (
        "page",
        "limit",
        "search",
        "community_id",
        "tribe_id",
        "cursor",
    )

    for key in allowed_params:
        value = request.args.get(key)

        if value not in (None, ""):
            query_params[key] = value

    try:
        response = requests.get(
            tribe_url,
            headers=_forward_headers(),
            params=query_params,
            timeout=DEFAULT_TIMEOUT,
        )

        if response.status_code in (401, 403):
            return jsonify({
                "success": False,
                "available": True,
                "source": "tribe",
                "posts": [],
                "trbc_balance": 0,
                "tribes": [],
                "message": "Authentication with Tribe is required.",
            }), response.status_code

        if response.status_code >= 400:
            return _unavailable(
                "Tribe posts are temporarily unavailable."
            )

        content_type = response.headers.get(
            "Content-Type", ""
        ).lower()

        if "application/json" not in content_type:
            return _unavailable(
                "Tribe returned an unsupported response."
            )

        payload = response.json()
        posts = _normalise_posts(payload)

        return jsonify({
            "success": True,
            "available": True,
            "source": "tribe",
            "posts": posts,
            "trbc_balance": payload.get("trbc_balance", "0"),
            "tribes": payload.get("tribes", []),
            "pagination": (
                payload.get("pagination")
                if isinstance(payload, dict)
                else None
            ),
            "next": (
                payload.get("next")
                if isinstance(payload, dict)
                else None
            ),
            "previous": (
                payload.get("previous")
                if isinstance(payload, dict)
                else None
            ),
        }), 200

    except requests.Timeout:
        return _unavailable("Tribe API request timed out.")

    except requests.RequestException:
        return _unavailable("Could not connect to Tribe.")

    except ValueError:
        return _unavailable("Tribe returned invalid JSON.")

    except Exception:
        return _unavailable(
            "Unable to load Tribe posts right now."
        )

@boost_bp.post("/tribe/handoff/exchange")
def exchange_tribe_handoff():
    """
    Exchange a short-lived Tribe Boost handoff code.

    The browser sends the handoff code to Superior.
    Superior then exchanges it server-to-server with Tribe.
    """

    if not TRIBE_API_BASE_URL:
        return jsonify({
            "success": False,
            "available": False,
            "message": "Tribe API is not configured yet.",
        }), 503

    data = request.get_json(silent=True) or {}

    handoff_code = data.get("handoff_code")

    if not handoff_code:
        return jsonify({
            "success": False,
            "available": True,
            "message": "Boost handoff code is required.",
        }), 400

    tribe_url = _tribe_url(
        "/api/users/boost-handoff/exchange/"
    )

    if not TRIBE_API_SERVICE_TOKEN:
        return jsonify({
            "success": False,
            "available": False,
            "message": "Tribe service authentication is not configured.",
        }), 503

    headers = {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "X-Tribe-Service-Token": TRIBE_API_SERVICE_TOKEN,
    }

    try:
        response = requests.post(
            tribe_url,
            headers=headers,
            json={
                "handoff_code": handoff_code,
            },
            timeout=DEFAULT_TIMEOUT,
        )

        content_type = response.headers.get(
            "Content-Type",
            "",
        ).lower()

        if "application/json" not in content_type:
            return jsonify({
                "success": False,
                "available": False,
                "message": "Tribe returned an unsupported response.",
            }), 502

        payload = response.json()

        if response.status_code >= 400:
            return jsonify({
                "success": False,
                "available": True,
                "message": payload.get(
                    "message",
                    "Unable to exchange the Tribe Boost handoff.",
                ),
            }), response.status_code

        if not payload.get("success"):
            return jsonify({
                "success": False,
                "available": True,
                "message": payload.get(
                    "message",
                    "The Tribe Boost handoff could not be verified.",
                ),
            }), 401

        return jsonify({
            "success": True,
            "available": True,
            "source": "tribe",
            "user": payload.get("user"),
            "post_id": payload.get("post_id"),
            "tribes": payload.get("tribes", []),
            "trbc_balance": payload.get("trbc_balance", "0"),
            "post": payload.get("post"),
            "boost_session_token": payload.get("boost_session_token"),
            "expires_in": payload.get("expires_in"),
        }), 200

    except requests.Timeout:
        return jsonify({
            "success": False,
            "available": False,
            "message": "Tribe API request timed out.",
        }), 504

    except requests.RequestException:
        return jsonify({
            "success": False,
            "available": False,
            "message": "Could not connect to Tribe.",
        }), 502

    except ValueError:
        return jsonify({
            "success": False,
            "available": False,
            "message": "Tribe returned invalid JSON.",
        }), 502

    except Exception:
        return jsonify({
            "success": False,
            "available": False,
            "message": "Unable to exchange the Tribe Boost handoff.",
        }), 500

def _parse_boost_date(value, field_name):
    """
    Convert an ISO date string into a Python date object.
    SQLAlchemy db.Date fields require date objects.
    """

    if isinstance(value, date):
        return value

    if not isinstance(value, str) or not value.strip():
        raise ValueError(
            f"{field_name} is required."
        )

    try:
        return date.fromisoformat(value.strip())
    except ValueError:
        raise ValueError(
            f"{field_name} must use YYYY-MM-DD format."
        )

@boost_bp.post("/campaigns/drafts")
def create_boost_campaign_draft():
    """
    Create an unpaid BoostCampaign in Tribe.

    Superior does not create the authoritative campaign record
    and does not deduct TRBC.
    """

    if not TRIBE_API_BASE_URL:
        return jsonify({
            "success": False,
            "message": "Tribe API is not configured.",
        }), 503

    if not TRIBE_API_SERVICE_TOKEN:
        return jsonify({
            "success": False,
            "message": "Tribe service authentication is not configured.",
        }), 503

    headers = _boost_session_headers()

    if not headers:
        return jsonify({
            "success": False,
            "code": "BOOST_SESSION_REQUIRED",
            "message": (
                "Your Boost session is missing. "
                "Return to Tribe and reopen Boost."
            ),
        }), 401

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "message": "A valid JSON campaign payload is required.",
        }), 400

    # Only accept campaign creation fields.
    # Never accept user_id, payment status or payment references
    # as authoritative browser-supplied values.
    allowed_fields = {
        "tribe_post_id",
        "objective",
        "budget",
        "audience",
        "schedule",
    }

    campaign_data = {
        key: data[key]
        for key in allowed_fields
        if key in data
    }

    try:
        response, payload = _tribe_json_request(
            "POST",
            TRIBE_BOOST_CREATE_PATH,
            headers=headers,
            json_body=campaign_data,
        )

    except requests.Timeout:
        return jsonify({
            "success": False,
            "code": "TRIBE_TIMEOUT",
            "message": (
                "Tribe did not respond in time. "
                "Check your campaigns before submitting again."
            ),
        }), 504

    except requests.RequestException:
        return jsonify({
            "success": False,
            "code": "TRIBE_UNAVAILABLE",
            "message": "Could not connect to Tribe.",
        }), 502

    if response is None:
        return jsonify({
            "success": False,
            "message": "Tribe API is not configured.",
        }), 503

    if response.status_code >= 400:
        return _tribe_error_response(
            response,
            payload,
        )

    if not payload.get("success"):
        return jsonify({
            "success": False,
            "message": (
                payload.get("message")
                or "Tribe could not create the Boost campaign."
            ),
        }), 502

    boost = payload.get("boost")

    if not isinstance(boost, dict) or not boost.get("id"):
        return jsonify({
            "success": False,
            "message": (
                "Tribe did not return a saved Boost campaign ID."
            ),
        }), 502

    return jsonify({
        "success": True,
        "source": "tribe",
        "boost": boost,
        "message": (
            payload.get("message")
            or "Boost campaign created. Payment is still required."
        ),
    }), response.status_code

@boost_bp.patch("/campaigns/drafts/<int:boost_id>")
def update_boost_campaign_draft(boost_id):
    """
    Update an existing Boost campaign through Tribe.

    Superior Ads does not create the campaign or process payment.
    """

    if not TRIBE_API_BASE_URL:
        return jsonify({
            "success": False,
            "message": "Tribe API is not configured.",
        }), 503

    if not TRIBE_API_SERVICE_TOKEN:
        return jsonify({
            "success": False,
            "message": "Tribe service authentication is not configured.",
        }), 503

    headers = _boost_session_headers()

    if not headers:
        return jsonify({
            "success": False,
            "code": "BOOST_SESSION_REQUIRED",
            "message": "Your Boost session is missing.",
        }), 401

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "message": "A valid JSON campaign payload is required.",
        }), 400

    allowed_fields = {
        "tribe_post_id",
        "objective",
        "budget",
        "budget_trbc",
        "audience",
        "schedule",
    }

    campaign_data = {
        key: data[key]
        for key in allowed_fields
        if key in data
    }

    path = TRIBE_BOOST_UPDATE_PATH.format(
        boost_id=boost_id,
    )

    try:
        response, payload = _tribe_json_request(
            "PATCH",
            path,
            headers=headers,
            json_body=campaign_data,
        )

    except requests.Timeout:
        return jsonify({
            "success": False,
            "code": "TRIBE_TIMEOUT",
            "message": (
                "Tribe did not respond in time. "
                "Check the campaign before retrying."
            ),
        }), 504

    except requests.RequestException:
        return jsonify({
            "success": False,
            "code": "TRIBE_UNAVAILABLE",
            "message": "Could not connect to Tribe.",
        }), 502

    if response is None:
        return jsonify({
            "success": False,
            "message": "Tribe API is not configured.",
        }), 503

    if response.status_code >= 400:
        return _tribe_error_response(
            response,
            payload,
        )

    if not payload.get("success"):
        return jsonify({
            "success": False,
            "message": (
                payload.get("message")
                or "Tribe could not update the Boost campaign."
            ),
        }), 502

    return jsonify(payload), response.status_code

@boost_bp.get("/campaigns/drafts/<int:boost_id>")
def get_boost_campaign_draft(boost_id):
    """
    Retrieve a campaign and wallet balance from Tribe.
    """

    if not TRIBE_API_BASE_URL:
        return jsonify({
            "success": False,
            "message": "Tribe API is not configured.",
        }), 503

    headers = _boost_session_headers()

    if not headers:
        return jsonify({
            "success": False,
            "code": "BOOST_SESSION_REQUIRED",
            "message": "Your Boost session is missing.",
        }), 401

    path = TRIBE_BOOST_DETAIL_PATH.format(
        boost_id=boost_id,
    )

    try:
        response, payload = _tribe_json_request(
            "GET",
            path,
            headers=headers,
        )

    except requests.Timeout:
        return jsonify({
            "success": False,
            "message": "Tribe API request timed out.",
        }), 504

    except requests.RequestException:
        return jsonify({
            "success": False,
            "message": "Could not connect to Tribe.",
        }), 502

    if response is None:
        return jsonify({
            "success": False,
            "message": "Tribe API is not configured.",
        }), 503

    if response.status_code >= 400:
        return _tribe_error_response(
            response,
            payload,
        )

    return jsonify(payload), response.status_code

@boost_bp.post("/campaigns/drafts/<int:boost_id>/confirm")
def confirm_boost_campaign_payment(boost_id):
    """
    Confirm payment through Tribe's authoritative wallet service.

    Repeated requests are handled by Django's payment idempotency
    and paid-campaign delivery retry logic.
    """

    if not TRIBE_API_BASE_URL:
        return jsonify({
            "success": False,
            "message": "Tribe API is not configured.",
        }), 503

    if not TRIBE_API_SERVICE_TOKEN:
        return jsonify({
            "success": False,
            "message": "Tribe service authentication is not configured.",
        }), 503

    headers = _boost_session_headers()

    if not headers:
        return jsonify({
            "success": False,
            "code": "BOOST_SESSION_REQUIRED",
            "message": "Your Boost session is missing.",
        }), 401

    path = TRIBE_BOOST_CONFIRM_PATH.format(
        boost_id=boost_id,
    )

    # Payment parameters are deliberately not accepted from the
    # browser. Tribe determines the amount from its saved campaign.
    try:
        response, payload = _tribe_json_request(
            "POST",
            path,
            headers=headers,
            json_body={},
        )

    except requests.Timeout:
        return jsonify({
            "success": False,
            "code": "PAYMENT_RESULT_UNKNOWN",
            "message": (
                "Tribe did not respond in time. "
                "Check the campaign's payment status before retrying."
            ),
        }), 504

    except requests.RequestException:
        return jsonify({
            "success": False,
            "code": "PAYMENT_RESULT_UNKNOWN",
            "message": (
                "The payment result could not be confirmed. "
                "Check your campaign status before trying again."
            ),
        }), 502

    if response is None:
        return jsonify({
            "success": False,
            "message": "Tribe API is not configured.",
        }), 503

    # Preserve HTTP 202 when payment succeeded but delivery is pending.
    if response.status_code >= 400:
        return _tribe_error_response(
            response,
            payload,
        )

    return jsonify(payload), response.status_code
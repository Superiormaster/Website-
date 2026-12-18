from functools import wraps
from datetime import timedelta

from flask import jsonify
from flask_jwt_extended import (
    get_jwt,
    get_jwt_identity,
    verify_jwt_in_request,
    create_access_token,
    create_refresh_token,
)

from ..models import AdvertiserUser


ACCESS_TOKEN_MINUTES = 20
REFRESH_TOKEN_DAYS = 30


def generate_advertiser_jwt(user):
    """
    Generate a short-lived advertiser access token.
    """

    return create_access_token(
        identity=str(user.id),
        additional_claims={
            "account_type": "advertiser",
            "token_version": user.token_version,
            "token_type": "access",
        },
        expires_delta=timedelta(
            minutes=20
        ),
    )

def generate_advertiser_refresh_jwt(user):
    """
    Generate a long-lived advertiser refresh token.
    """

    return create_refresh_token(
        identity=str(user.id),
        additional_claims={
            "account_type": "advertiser",
            "token_version": user.token_version,
            "token_type": "refresh",
        },
        expires_delta=timedelta(
            days=30
        ),
    )

def advertiser_jwt_required(func):

    @wraps(func)
    def wrapper(*args, **kwargs):

        try:
            verify_jwt_in_request()

        except Exception as exc:
            return jsonify({
                "success": False,
                "error": "Unauthorized",
                "message": str(exc),
            }), 401

        claims = get_jwt()

        if claims.get("token_type") != "access":
            return jsonify({
                "success": False,
                "error": "Access token required.",
            }), 401

        if claims.get("account_type") != "advertiser":
            return jsonify({
                "success": False,
                "error": "Advertiser account required.",
            }), 403

        user_id = get_jwt_identity()

        user = AdvertiserUser.query.get(user_id)

        if not user:
            return jsonify({
                "success": False,
                "error": "Advertiser account not found.",
            }), 401

        if not user.is_active:
            return jsonify({
                "success": False,
                "error": "Advertiser account is disabled.",
            }), 403

        if (
            claims.get("token_version")
            != user.token_version
        ):
            return jsonify({
                "success": False,
                "error": "Session expired. Please login again.",
            }), 401

        return func(*args, **kwargs)

    return wrapper

def advertiser_refresh_required(func):

    @wraps(func)
    def wrapper(*args, **kwargs):

        try:
            verify_jwt_in_request(
                refresh=True
            )

        except Exception as exc:
            return jsonify({
                "success": False,
                "error": "Invalid refresh token.",
                "message": str(exc),
            }), 401

        claims = get_jwt()

        if claims.get("token_type") != "refresh":
            return jsonify({
                "success": False,
                "error": "Refresh token required.",
            }), 401

        if claims.get("account_type") != "advertiser":
            return jsonify({
                "success": False,
                "error": "Advertiser account required.",
            }), 403

        user_id = get_jwt_identity()

        user = AdvertiserUser.query.get(user_id)

        if not user:
            return jsonify({
                "success": False,
                "error": "Advertiser account not found.",
            }), 401

        if not user.is_active:
            return jsonify({
                "success": False,
                "error": "Advertiser account is disabled.",
            }), 403

        if (
            claims.get("token_version")
            != user.token_version
        ):
            return jsonify({
                "success": False,
                "error": "Refresh token has expired.",
            }), 401

        return func(*args, **kwargs)

    return wrapper

def get_current_advertiser():

    user_id = get_jwt_identity()

    return AdvertiserUser.query.get(
        user_id
    )
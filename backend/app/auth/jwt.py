from functools import wraps
from flask import request, jsonify
from flask_jwt_extended import (
    create_access_token,
    get_jwt_identity, get_jwt,
    verify_jwt_in_request
)
from ..extensions import db
from ..models import AdminUser

def roles_required(*roles):
    """
    Decorator to check if the current admin has one of the allowed roles.
    """
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user_id = get_jwt_identity()
            if not user_id:
                return jsonify({"error": "Unauthorized"}), 401
            user = AdminUser.query.get(user_id)
            if not user or user.role not in roles:
                return jsonify({"error": "Access denied"}), 403
            claims = get_jwt()
            if claims.get("role") not in roles:
                return {"msg": "Access denied"}, 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator

def generate_jwt(user, expires_delta=None):
    """
    Generate a JWT token for a given identity (e.g., admin user id)
    """
    return create_access_token(
        identity=str(user.id),
        additional_claims={
            "role": user.role,
            "token_version": user.token_version
        }, expires_delta=expires_delta
    )

def jwt_required_custom(func):
    """
    Authenticate the admin JWT, validate its token version,
    and attach the authenticated admin to Flask's request context.
    """
    @wraps(func)
    def wrapper(*args, **kwargs):
        try:
            verify_jwt_in_request()

            claims = get_jwt()
            user_id = get_jwt_identity()

            if not user_id:
                return jsonify({
                    "success": False,
                    "error": "Unauthorized",
                }), 401

            user = db.session.get(
                AdminUser,
                user_id,
            )

            if not user:
                return jsonify({
                    "success": False,
                    "error": "Admin account not found.",
                }), 401

            if (
                claims.get("token_version")
                != user.token_version
            ):
                return jsonify({
                    "success": False,
                    "error": "Session expired. Please log in again.",
                }), 401

            # Make the authenticated admin available to
            # protected route handlers.
            request.admin_user = user

            return func(*args, **kwargs)

        except Exception as exc:
            from flask_jwt_extended.exceptions import JWTExtendedException

            if isinstance(exc, JWTExtendedException):
                return jsonify({
                    "success": False,
                    "error": "Unauthorized",
                    "message": str(exc),
                }), 401

            raise

    return wrapper


def get_current_user_id():
    """
    Get the identity (admin id) from the current JWT
    """
    return get_jwt_identity()
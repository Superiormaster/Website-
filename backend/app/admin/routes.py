from flask import Blueprint, request, jsonify, current_app, make_response, render_template, Response
from ..extensions import db
from passlib.hash import pbkdf2_sha256
from ..models import AdminUser, ContactMessage
from sqlalchemy import func
from datetime import datetime, timedelta
from ..auth.jwt import generate_jwt, jwt_required_custom, roles_required, get_current_user_id
from functools import wraps
import pyotp
from io import StringIO

admin_bp = Blueprint("admin", __name__)

secret = pyotp.random_base32()

@admin_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    
    if not username or not password:
        return jsonify({
            "success": False,
            "error": "Username and password are required."
        }), 400
    
    user = AdminUser.query.filter_by(
        username=username,
        is_deleted=False
    ).first()
    
    if (
        not user
        or not user.password_hash
        or not pbkdf2_sha256.verify(
            password,
            user.password_hash
        )
    ):
        return jsonify({
            "success": False,
            "error": "Invalid credentials."
        }), 401
    
    access_token = generate_jwt(user)
    
    return jsonify({
        "success": True,
        "access_token": access_token,
        "token": access_token,
        "role": user.role
    }), 200

@admin_bp.route("/settings/password", methods=["POST"])
@jwt_required_custom
def change_password():
    data = request.json
    new_password = data.get("password")

    if not new_password or len(new_password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400

    user = AdminUser.query.get(get_current_user_id())
    user.password_hash = pbkdf2_sha256.hash(new_password)
    db.session.commit()

    return jsonify({"success": True})

@admin_bp.route("/me", methods=["GET"])
@jwt_required_custom
def current_admin():
    user = AdminUser.query.get(get_current_user_id())
    return jsonify(user.to_dict())

@admin_bp.route("/dashboard", methods=["GET"])
@jwt_required_custom
@roles_required("admin")
def dashboard_stats():
    from app.models import (
        AdvertisingRequest,
        AdvertisingCampaign,
        AdminUser,
    )

    total_messages = ContactMessage.query.count()

    recent_messages = (
        ContactMessage.query
        .order_by(ContactMessage.id.desc())
        .limit(5)
        .all()
    )

    # Contact message analytics
    messages = (
        db.session.query(
            func.date(ContactMessage.created_at),
            func.count(ContactMessage.id),
        )
        .group_by(func.date(ContactMessage.created_at))
        .all()
    )

    # Advertising request statistics
    total_advertising_requests = (
        AdvertisingRequest.query.count()
    )

    pending_requests = (
        AdvertisingRequest.query
        .filter_by(status="payment_pending")
        .count()
    )

    paid_requests = (
        AdvertisingRequest.query
        .filter_by(status="paid")
        .count()
    )

    rejected_requests = (
        AdvertisingRequest.query
        .filter_by(status="rejected")
        .count()
    )

    # Campaign statistics
    total_campaigns = (
        AdvertisingCampaign.query.count()
    )

    active_campaigns = (
        AdvertisingCampaign.query
        .filter_by(status="active")
        .count()
    )

    scheduled_campaigns = (
        AdvertisingCampaign.query
        .filter_by(status="scheduled")
        .count()
    )

    paused_campaigns = (
        AdvertisingCampaign.query
        .filter_by(status="paused")
        .count()
    )

    completed_campaigns = (
        AdvertisingCampaign.query
        .filter_by(status="completed")
        .count()
    )

    draft_campaigns = (
        AdvertisingCampaign.query
        .filter_by(status="draft")
        .count()
    )

    cancelled_campaigns = (
        AdvertisingCampaign.query
        .filter_by(status="cancelled")
        .count()
    )

    return jsonify({
        "success": True,

        "counts": {
            "messages": total_messages,

            "advertising_requests":
                total_advertising_requests,

            "pending_requests":
                pending_requests,

            "paid_requests":
                paid_requests,

            "rejected_requests":
                rejected_requests,

            "campaigns": total_campaigns,

            "active_campaigns":
                active_campaigns,

            "scheduled_campaigns":
                scheduled_campaigns,

            "paused_campaigns":
                paused_campaigns,

            "completed_campaigns":
                completed_campaigns,

            "draft_campaigns":
                draft_campaigns,

            "cancelled_campaigns":
                cancelled_campaigns,
        },

        "recent_messages": [
            message.to_dict()
            for message in recent_messages
        ],

        "analytics": {
            "messages": [
                {
                    "date": str(day),
                    "count": count,
                }
                for day, count in messages
            ]
        },
    }), 200

@admin_bp.route("/analytics/messages", methods=["GET"])
@jwt_required_custom
def messages_analytics():
    days = int(request.args.get("days", 7))
    today = datetime.utcnow().date()
    start_date = today - timedelta(days=days-1)
    
    results = (
        db.session.query(
            func.date(ContactMessage.created_at).label("day"),
            func.count(ContactMessage.id)
        )
        .filter(ContactMessage.created_at >= start_date)
        .group_by(func.date(ContactMessage.created_at))
        .order_by(func.date(ContactMessage.created_at))
        .all()
    )

    data = {str(day): count for day, count in results}

    output = []
    for i in range(days):
        d = start_date + timedelta(days=i)
        output.append({"date": str(d), "count": data.get(str(d), 0)})

    return jsonify(output)

@admin_bp.route("/messages", methods=["GET"])
@jwt_required_custom
def messages():
    msgs = ContactMessage.query.order_by(ContactMessage.id.desc()).all()
    return jsonify([m.to_dict() for m in msgs])

@admin_bp.route("/logout-all", methods=["POST"])
@jwt_required_custom
@roles_required("admin")
def logout_all():
    user_id = get_jwt_identity()
    user = AdminUser.query.get(user_id)

    user.token_version += 1
    db.session.commit()

    return jsonify({
        "success": True,
        "message": "All sessions invalidated"
    })

@admin_bp.route("/logout", methods=["POST"])
@jwt_required_custom
def logout():
    return jsonify({"success": True})
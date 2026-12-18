# app/advertising/__init__.py

from flask import Blueprint


advertising_bp = Blueprint(
    "advertising",
    __name__,
    url_prefix="/api/advertising",
)


from .routes.requests import advertising_requests_bp
from .routes.campaigns import advertising_campaigns_bp
from .routes.media import advertising_media_bp
from .routes.payments import advertising_payments_bp
from .routes.serving import advertising_serving_bp
from .routes.tracking import advertising_tracking_bp
from .routes.auth import advertiser_auth_bp
from .routes.dashboard import advertising_dashboard_bp
from .routes.admin_campaigns import admin_campaigns_bp
from app.advertising.routes.admin import admin_advertising_bp
from app.advertising.routes.admin_media import admin_media_bp


advertising_bp.register_blueprint(
    advertising_requests_bp
)

advertising_bp.register_blueprint(
    advertising_campaigns_bp
)

advertising_bp.register_blueprint(
    advertising_media_bp
)

advertising_bp.register_blueprint(
    advertising_payments_bp
)

advertising_bp.register_blueprint(
    advertising_serving_bp
)

advertising_bp.register_blueprint(
    advertising_tracking_bp
)

advertising_bp.register_blueprint(
    advertiser_auth_bp
)

advertising_bp.register_blueprint(
    advertising_dashboard_bp,
)

advertising_bp.register_blueprint(
    admin_campaigns_bp,
)

advertising_bp.register_blueprint(
    admin_advertising_bp
)


advertising_bp.register_blueprint(
    admin_media_bp,
)
from flask import Flask, render_template, request, redirect, url_for, flash, jsonify, send_file
from .extensions import db, cache, jwt, socketio
from flask_cors import CORS
from flask_migrate import Migrate
import logging, os
from config import Config
from .routes.public_routes import bp as public_bp
from .routes.advertising import advertising_bp
from .routes.advertising_boost import boost_bp
from .routes.currency import currency_bp
from app.services.currency_worker import (
    start_currency_worker,
)
from .admin.routes import admin_bp
from dotenv import load_dotenv
from datetime import datetime, timezone

load_dotenv()

def create_app(config_object=Config):
    app = Flask(__name__, static_folder="../frontend/dist", static_url_path="/")

    app.config.from_object(config_object)
    app.config["DEBUG"] = True
    app.config["PROPAGATE_EXCEPTIONS"] = True
    app.config.setdefault(
        "CACHE_TYPE",
        "RedisCache",
    )

    app.config.setdefault(
        "CACHE_DEFAULT_TIMEOUT",
        30,
    )
    
    app.logger.info(
        "Brevo configured: %s",
        bool(app.config.get("BREVO_API_KEY"))
    )

    app.logger.info(
        "Email sender configured: %s",
        bool(app.config.get("DEFAULT_EMAIL_SENDER"))
    )

    # simple logging config
    handler = logging.StreamHandler()
    handler.setLevel(logging.INFO)
    formatter = logging.Formatter(
        "[%(asctime)s] %(levelname)s in %(module)s: %(message)s"
    )
    handler.setFormatter(formatter)
    app.logger.addHandler(handler)
    app.logger.setLevel(logging.INFO)

    frontend_urls = app.config.get("FRONTEND_URLS", [])

    if not frontend_urls:
        raise RuntimeError("FRONTEND_URLS is not configured!")
    
    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": frontend_urls
            }
        },
        supports_credentials=True
    )

    db.init_app(app)
    jwt.init_app(app)
    cache.init_app(app)
    socketio.init_app(
        app,
        async_mode="threading",
        cors_allowed_origins=frontend_urls
    )
    migrate = Migrate(app, db)

    @app.context_processor
    def inject_template_globals():
        return {
            "current_year": datetime.now(timezone.utc).year
        }

    @app.errorhandler(Exception)
    def handle_exception(e):
        # Log the error
        app.logger.exception(e)
        # Return JSON error to frontend
        return jsonify({
            "success": False,
            "error": str(e),
            "type": type(e).__name__
        }), 500

    with app.app_context():
      app.register_blueprint(public_bp, url_prefix="/api/public")
      app.register_blueprint(advertising_bp, url_prefix="/api/advertising")
      app.register_blueprint(currency_bp)
      app.register_blueprint(boost_bp)
      app.register_blueprint(admin_bp, url_prefix="/api/admin")

    start_currency_worker(app)

    return app
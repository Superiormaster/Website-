import os
from pathlib import Path
from datetime import timedelta

from dotenv import load_dotenv


# backend/.env
BASE_DIR = Path(__file__).resolve().parent
ENV_FILE = BASE_DIR / ".env"

load_dotenv(ENV_FILE)


class Config:

    BREVO_API_KEY = os.getenv("BREVO_API_KEY")

    FLW_SECRET_KEY = os.getenv("FLW_SECRET_KEY")
    FLW_SECRET_HASH = os.getenv("FLW_SECRET_HASH")
    TRIBE_FLUTTERWAVE_WEBHOOK_URL = os.getenv("TRIBE_FLUTTERWAVE_WEBHOOK_URL")

    AD_PAYMENT_REDIRECT_URL = os.getenv(
        "AD_PAYMENT_REDIRECT_URL",
        "https://superiornews.app/advertising/payment/callback",
    )

    FRONTEND_URLS = [
        url.strip().rstrip("/")
        for url in os.getenv(
            "FRONTEND_URLS",
            os.getenv("FRONTEND_URL", "")
        ).split(",")
        if url.strip()
    ]

    DEFAULT_EMAIL_SENDER = os.getenv(
        "DEFAULT_EMAIL_SENDER"
    )

    SUPERIOR_ADS_BASE_URL = os.getenv(
        "SUPERIOR_ADS_BASE_URL",
        "http://127.0.0.1:5001",
    ).rstrip("/")

    SUPERIOR_ADS_PUBLIC_URL = os.getenv(
        "SUPERIOR_ADS_PUBLIC_URL",
        "http://127.0.0.1:5001",
    ).rstrip("/")

    SUPERIOR_MASTER_LOGO_URL = os.getenv(
        "SUPERIOR_MASTER_LOGO_URL",
        "https://media.tribe-app.app/advertising/advertiser-2/library/c1a4a2354a3e49e1b9874dc5926e2a4d",
    ).strip()

    SUPERIOR_ADS_ALLOWED_ORIGINS = [
        "https://superiornews.app",
        "https://www.superiornews.app",
        "https://tribe-app.app",
        "http://127.0.0.1:8080",
        "http://localhost:3000",
    ]

    DEFAULT_EMAIL_SENDER_NAME = os.getenv(
        "DEFAULT_EMAIL_SENDER_NAME",
        "Superior Masters Int'l",
    )

    SECRET_KEY = os.getenv("SECRET_KEY")

    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")

    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=2)
    GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
    GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")

    SQLALCHEMY_DATABASE_URI = os.getenv(
        "SQLALCHEMY_DATABASE_URI",
        "sqlite:///database.db",
    )

    SQLALCHEMY_TRACK_MODIFICATIONS = False

    ALLOWED_EXTENSIONS = {
        "png",
        "jpg",
        "jpeg",
        "gif",
        "webp",
    }

    JSON_SORT_KEYS = False
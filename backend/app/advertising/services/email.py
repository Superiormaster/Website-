# app/advertising/services/email.py

import os

from flask import (
    current_app,
    render_template,
)

from ...services.email import send_email


def get_advertising_website_url():

    return (
        current_app.config.get(
            "ADVERTISING_WEBSITE_URL"
        )
        or os.getenv(
            "ADVERTISING_WEBSITE_URL",
            "http://localhost:5173",
        )
    ).rstrip("/")


def send_verification_email(user):

    if not user.email_verification_token:
        raise ValueError(
            "Cannot send verification email without a token."
        )

    website_url = get_advertising_website_url()

    verification_url = (
        f"{website_url}"
        f"/advertiser/verify-email/"
        f"{user.email_verification_token}"
    )

    html_content = render_template(
        "emails/advertising/verify_email.html",
        verification_url=verification_url,
    )

    text_content = f"""Welcome to Superior Ads.

Please verify your email address:

{verification_url}

This verification link expires in 15 minutes.

If you did not create a Superior Ads account,
you can safely ignore this email.

Superior Ads Team
"""

    return send_email(
        to=user.email,
        subject="Verify your Superior Ads account",
        html_content=html_content,
        text_content=text_content,
    )


def send_password_reset_email(user):

    if not user.password_reset_token:
        raise ValueError(
            "Cannot send password reset email without a token."
        )

    website_url = get_advertising_website_url()

    reset_url = (
        f"{website_url}"
        f"/advertiser/reset-password/"
        f"{user.password_reset_token}"
    )

    html_content = render_template(
        "emails/advertising/forgot_password.html",
        reset_url=reset_url,
    )

    text_content = f"""Reset your Superior Ads password.

We received a request to reset the password for your account.

Reset your password here:

{reset_url}

This password reset link expires in 1 hour.

If you did not request a password reset,
you can safely ignore this email.

Superior Ads Team
"""

    return send_email(
        to=user.email,
        subject="Reset your Superior Ads password",
        html_content=html_content,
        text_content=text_content,
    )
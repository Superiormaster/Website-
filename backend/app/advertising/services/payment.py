from decimal import Decimal, InvalidOperation
from uuid import uuid4

import requests
from flask import current_app

from app.advertising.services.catalog import (
    BASE_CURRENCY,
    get_placement_price,
)
from app.services.currency import (
    convert_amount,
)


FLUTTERWAVE_BASE_URL = (
    "https://api.flutterwave.com/v3"
)


SUPPORTED_PAYMENT_CURRENCIES = {
    "NGN",
    "USD",
    "EUR",
    "GBP",
}

def flutterwave_headers():
    secret_key = (
        current_app.config.get("FLW_SECRET_KEY") or ""
    ).strip()

    if not secret_key:
        raise RuntimeError(
            "FLW_SECRET_KEY is not configured."
        )

    return {
        "Authorization": f"Bearer {secret_key}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }


def generate_payment_reference(
    prefix="ADS"
):
    return (
        f"{prefix}-{uuid4().hex}"
    )

def json_safe(value):
    """
    Convert values used in payment metadata into
    JSON-serializable values.

    Decimal values are stored as strings to avoid
    floating-point precision problems.
    """

    if isinstance(value, Decimal):
        return str(value)

    if isinstance(value, dict):
        return {
            key: json_safe(item)
            for key, item in value.items()
        }

    if isinstance(value, list):
        return [
            json_safe(item)
            for item in value
        ]

    if isinstance(value, tuple):
        return [
            json_safe(item)
            for item in value
        ]

    return value

def normalize_currency(currency):

    currency = (
        currency or ""
    ).strip().upper()

    if currency not in SUPPORTED_PAYMENT_CURRENCIES:
        raise ValueError(
            f"Unsupported payment currency: "
            f"{currency}"
        )

    return currency

def calculate_campaign_price(
    campaign,
    currency=None,
):
    """
    Return the advertiser-selected campaign budget.

    Placement catalog prices are used as inventory/rate
    references, not as the amount charged to the advertiser.
    """

    currency = normalize_currency(
        currency or campaign.currency
    )

    if not campaign.budget:
        raise ValueError(
            "Campaign budget is required."
        )

    amount = Decimal(
        str(campaign.budget)
    )

    if amount <= 0:
        raise ValueError(
            "Campaign budget must be greater than zero."
        )

    target_prices = []

    for target in campaign.targets:

        base_price = get_placement_price(
            target.platform,
            target.placement,
        )

        target_prices.append({
            "platform": target.platform,
            "placement": target.placement,
            "reference_rate": base_price,
            "base_currency": BASE_CURRENCY,
        })

    return {
        "amount": amount,
        "currency": currency,
        "base_amount": None,
        "base_currency": BASE_CURRENCY,
        "duration_days": None,
        "targets": target_prices,
    }

def initialize_flutterwave_card_payment(
    *,
    amount,
    currency,
    tx_ref,
    redirect_url,
    customer_email,
    customer_name="",
    customer_phone="",
    title="Superior Ads",
):
    """
    Initialize Flutterwave hosted checkout.

    This does NOT activate the campaign.

    The campaign remains pending until payment is
    independently verified.
    """

    currency = normalize_currency(
        currency
    )

    if not customer_email:
        raise ValueError(
            "Customer email is required."
        )

    if not tx_ref:
        raise ValueError(
            "Transaction reference is required."
        )

    try:

        amount = Decimal(
            str(amount)
        )

    except (
        InvalidOperation,
        TypeError,
        ValueError,
    ) as exc:

        raise ValueError(
            "Invalid payment amount."
        ) from exc

    if amount <= 0:
        raise ValueError(
            "Payment amount must be greater than zero."
        )

    payload = {
      "amount": str(amount),
      "currency": currency,
      "tx_ref": tx_ref,
      
      "redirect_url": redirect_url,
      
      # Restrict this transaction to card payments.
      "payment_options": "card",
      
      "customer": {
          "email": customer_email,
          "name": customer_name,
          "phone_number": customer_phone,
      },
      
      "customizations": {
          "title": title,
          "description": (
              "Advertising campaign payment."
          ),
      },
      
    }

    try:

        response = requests.post(
            f"{FLUTTERWAVE_BASE_URL}/payments",
            headers=flutterwave_headers(),
            json=payload,
            timeout=20,
        )

    except requests.exceptions.Timeout as exc:

        raise RuntimeError(
            "Flutterwave took too long to "
            "initialize the payment."
        ) from exc

    except requests.exceptions.RequestException as exc:

        raise RuntimeError(
            "Unable to connect to Flutterwave."
        ) from exc

    try:

        data = response.json()

    except ValueError as exc:

        raise RuntimeError(
            "Flutterwave returned an invalid response."
        ) from exc

    current_app.logger.info(
        "Flutterwave initialization response: status=%s, message=%s",
        response.status_code,
        data.get("message"),
    )
  
    if response.status_code >= 400:

        raise ValueError(
            data.get(
                "message",
                "Flutterwave rejected the payment.",
            )
        )

    if data.get("status") != "success":

        raise ValueError(
            data.get(
                "message",
                "Unable to initialize payment.",
            )
        )

    link = (
        data
        .get("data", {})
        .get("link")
    )

    if not link:

        raise ValueError(
            "Flutterwave did not return "
            "a checkout link."
        )

    return {
        "checkout_url": link,

        "tx_ref": tx_ref,

        "amount": amount,

        "currency": currency,
    }

def create_flutterwave_transfer_payment(
    *,
    amount,
    currency,
    email,
    tx_ref,
    firstname="",
    lastname="",
    phonenumber="",
    expires=3600,
    narration="Advertising Campaign",
):
    """
    Create a temporary Flutterwave virtual account.

    IMPORTANT:

    Bank transfer is ONLY available for NGN.
    """

    currency = normalize_currency(
        currency
    )

    if currency != "NGN":

        raise ValueError(
            "Bank transfer is only available "
            "for NGN payments."
        )

    if not email:

        raise ValueError(
            "Customer email is required."
        )

    if not tx_ref:

        raise ValueError(
            "Transaction reference is required."
        )

    try:

        amount = Decimal(
            str(amount)
        )

    except (
        InvalidOperation,
        TypeError,
        ValueError,
    ) as exc:

        raise ValueError(
            "Invalid transfer amount."
        ) from exc

    if amount <= 0:

        raise ValueError(
            "Transfer amount must be greater "
            "than zero."
        )

    payload = {
        "email": email,

        "amount": int(
            amount
        ),

        "currency": "NGN",

        "tx_ref": tx_ref,

        "firstname": firstname,

        "lastname": lastname,

        "phonenumber": phonenumber,

        "is_permanent": False,

        "expires": expires,

        "narration": narration,
    }

    try:

        response = requests.post(
            (
                f"{FLUTTERWAVE_BASE_URL}"
                "/virtual-account-numbers"
            ),
            headers=flutterwave_headers(),
            json=payload,
            timeout=20,
        )

    except requests.exceptions.Timeout as exc:

        raise RuntimeError(
            "Flutterwave took too long to "
            "create the transfer account."
        ) from exc

    except requests.exceptions.RequestException as exc:

        raise RuntimeError(
            "Unable to connect to Flutterwave."
        ) from exc

    try:

        data = response.json()

    except ValueError as exc:

        raise RuntimeError(
            "Flutterwave returned an invalid response."
        ) from exc

    if response.status_code >= 400:

        raise ValueError(
            data.get(
                "message",
                "Flutterwave rejected the transfer request.",
            )
        )

    if data.get("status") != "success":

        raise ValueError(
            data.get(
                "message",
                "Unable to create transfer account.",
            )
        )

    account = data.get("data")

    if not account:

        raise ValueError(
            "Flutterwave did not return "
            "transfer account details."
        )

    account_number = account.get(
        "account_number"
    )

    if not account_number:

        raise ValueError(
            "Flutterwave did not return "
            "an account number."
        )

    return {
        "tx_ref": tx_ref,

        "amount": amount,

        "currency": "NGN",

        "account": account,
    }

def initialize_ad_payment(
    *,
    ad_request,
    campaign,
    advertiser,
    payment_method,
):
    """
    Initialize an advertising payment.

    payment_method:

        card
        transfer

    Card:
        Available for supported advertiser currencies.

    Transfer:
        ONLY available when advertiser.currency == NGN.

    This function does NOT activate the campaign.
    """

    if not advertiser:

        raise ValueError(
            "Advertiser account is required."
        )

    if not campaign:

        raise ValueError(
            "Campaign is required."
        )

    if not ad_request:

        raise ValueError(
            "Advertising request is required."
        )

    if campaign.status != "draft":

        raise ValueError(
            "Only draft campaigns can be paid for."
        )

    currency = normalize_currency(
        advertiser.currency
    )

    pricing = calculate_campaign_price(
        campaign,
        currency=currency,
    )

    amount = pricing["amount"]

    if amount <= 0:

        raise ValueError(
            "Campaign payment amount must be "
            "greater than zero."
        )

    payment_method = (
        payment_method or ""
    ).strip().lower()

    if payment_method not in {
        "card",
        "transfer",
    }:

        raise ValueError(
            "Invalid payment method."
        )

    email = (
        advertiser.email
        or ad_request.email
    )

    if not email:

        raise ValueError(
            "Advertiser email is required."
        )

    customer_name = (
        advertiser.contact_name
        or advertiser.company_name
        or ad_request.contact_name
        or ""
    )

    customer_phone = (
        advertiser.phone
        or ad_request.phone
        or ""
    )

    tx_ref = generate_payment_reference(
        "ADS"
    )

    if payment_method == "card":

        redirect_url = current_app.config.get(
            "AD_PAYMENT_REDIRECT_URL"
        )

        if not redirect_url:

            raise RuntimeError(
                "AD_PAYMENT_REDIRECT_URL "
                "is not configured."
            )

        payment = (
            initialize_flutterwave_card_payment(
                amount=amount,
                currency=currency,
                tx_ref=tx_ref,
                redirect_url=redirect_url,
                customer_email=email,
                customer_name=customer_name,
                customer_phone=customer_phone,
                title="Superior Ads",
            )
        )

        return {
            "success": True,

            "payment_method": "card",

            "tx_ref": tx_ref,

            "amount": amount,

            "currency": currency,

            "pricing": pricing,

            "checkout_url": (
                payment["checkout_url"]
            ),
        }

    if payment_method == "transfer":

        if currency != "NGN":

            raise ValueError(
                "Bank transfer is only available "
                "for advertisers using NGN."
            )

        name_parts = (
            customer_name.strip().split()
            if customer_name
            else []
        )

        firstname = (
            name_parts[0]
            if name_parts
            else ""
        )

        lastname = (
            " ".join(name_parts[1:])
            if len(name_parts) > 1
            else ""
        )

        payment = (
            create_flutterwave_transfer_payment(
                amount=amount,
                currency=currency,
                email=email,
                tx_ref=tx_ref,
                firstname=firstname,
                lastname=lastname,
                phonenumber=customer_phone,
                narration=(
                    f"Advertising Campaign "
                    f"{campaign.id}"
                ),
            )
        )

        return {
            "success": True,

            "payment_method": "transfer",

            "tx_ref": tx_ref,

            "amount": amount,

            "currency": "NGN",

            "pricing": pricing,

            "transfer": payment["account"],
        }

    raise ValueError(
        "Unsupported payment method."
    )

def verify_flutterwave_transaction(
    transaction_id,
):
    """
    Verify a Flutterwave transaction.

    Do not trust the redirect alone.
    """

    if not transaction_id:

        raise ValueError(
            "Flutterwave transaction ID is required."
        )

    try:

        response = requests.get(
            (
                f"{FLUTTERWAVE_BASE_URL}"
                f"/transactions/{transaction_id}/verify"
            ),
            headers=flutterwave_headers(),
            timeout=20,
        )

    except requests.exceptions.Timeout as exc:

        raise RuntimeError(
            "Flutterwave took too long to "
            "verify the transaction."
        ) from exc

    except requests.exceptions.RequestException as exc:

        raise RuntimeError(
            "Unable to connect to Flutterwave."
        ) from exc

    try:

        data = response.json()

    except ValueError as exc:

        raise RuntimeError(
            "Flutterwave returned an invalid response."
        ) from exc

    if response.status_code >= 400:

        raise ValueError(
            data.get(
                "message",
                "Unable to verify transaction.",
            )
        )

    if (
        data.get("status") != "success"
        or not data.get("data")
    ):

        raise ValueError(
            data.get(
                "message",
                "Unable to verify payment.",
            )
        )

    return data["data"]

def verify_flutterwave_transaction_by_reference(tx_ref):
    """
    Verify a Flutterwave transaction using its reference.

    Provider errors are kept separate from unsuccessful
    transactions so the application does not mistake an
    API outage for an unpaid transaction.
    """

    tx_ref = str(tx_ref or "").strip()

    if not tx_ref:
        raise ValueError(
            "A valid transaction reference is required."
        )

    headers = flutterwave_headers()

    url = (
        f"{FLUTTERWAVE_BASE_URL}"
        "/transactions/verify_by_reference"
    )

    try:
        response = requests.get(
            url,
            headers=headers,
            params={"tx_ref": tx_ref},
            timeout=30,
        )

    except requests.exceptions.Timeout as exc:
        current_app.logger.exception(
            "Flutterwave reference verification timed out."
        )

        raise RuntimeError(
            "Flutterwave verification timed out. Please try again."
        ) from exc

    except requests.exceptions.RequestException as exc:
        current_app.logger.exception(
            "Flutterwave reference verification connection failed."
        )

        raise RuntimeError(
            "Flutterwave verification is temporarily unavailable."
        ) from exc

    try:
        result = response.json()
    except ValueError:
        result = {}

    if response.status_code >= 500:
        raise RuntimeError(
            "Flutterwave is temporarily unavailable."
        )

    if response.status_code >= 400:
        raise ValueError(
            result.get(
                "message",
                "Could not verify this payment."
            )
        )

    if (
        result.get("status") != "success"
        or not isinstance(result.get("data"), dict)
    ):
        raise ValueError(
            "Flutterwave has not confirmed this transaction."
        )

    return result["data"]

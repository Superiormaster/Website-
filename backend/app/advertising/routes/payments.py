from flask import Blueprint, jsonify, request, current_app

from app.extensions import db
import requests

from decimal import Decimal, InvalidOperation
import hmac

from app.advertising.services.payment import (
    initialize_ad_payment,
    verify_flutterwave_transaction_by_reference,
    json_safe,
)

from app.auth.advertiser_jwt import (
    advertiser_jwt_required,
    get_current_advertiser,
)

from app.models import (
    AdvertisingRequest,
    AdvertisingCampaign,
    AdvertisingPayment,
)


advertising_payments_bp = Blueprint(
    "advertising_payment",
    __name__,
    url_prefix="/requests",
)


def get_owned_request(request_id, advertiser):
    return (
        AdvertisingRequest.query
        .filter(
            AdvertisingRequest.id == request_id,
            AdvertisingRequest.advertiser_user_id == advertiser.id,
        )
        .first()
    )


def get_payment_data(request_id, payment_method):
    advertiser = get_current_advertiser()

    if not advertiser:
        return None, (
            jsonify({
                "success": False,
                "error": "Advertiser account not found.",
            }),
            401,
        )

    ad_request = get_owned_request(
        request_id,
        advertiser,
    )

    if not ad_request:
        return None, (
            jsonify({
                "success": False,
                "error": "Advertising request not found.",
            }),
            404,
        )

    campaign = ad_request.campaign

    if not campaign:
        return None, (
            jsonify({
                "success": False,
                "error": "Campaign has not been created.",
            }),
            400,
        )

    if campaign.status != "draft":
        return None, (
            jsonify({
                "success": False,
                "error": "This campaign can no longer be edited or paid for.",
            }),
            400,
        )

    if ad_request.source == "admin":
        return None, (
            jsonify({
                "success": False,
                "error": "Admin-created campaigns do not require payment.",
            }),
            400,
        )

    if ad_request.status not in {
        "draft",
        "payment_pending",
    }:
        return None, (
            jsonify({
                "success": False,
                "error": "This advertising request cannot be paid for.",
                "status": ad_request.status,
            }),
            400,
        )

    payment_method = (
        payment_method or ""
    ).strip().lower()

    if payment_method not in {
        "card",
        "transfer",
    }:
        return None, (
            jsonify({
                "success": False,
                "error": "Invalid payment method.",
            }),
            400,
        )

    if payment_method == "transfer":
        if (advertiser.currency or "").upper() != "NGN":
            return None, (
                jsonify({
                    "success": False,
                    "error": (
                        "Bank transfer is only available "
                        "for advertisers using NGN."
                    ),
                }),
                400,
            )

    return {
        "advertiser": advertiser,
        "request": ad_request,
        "campaign": campaign,
    }, None


def create_pending_payment(
    *,
    ad_request,
    campaign,
    result,
    payment_method,
):
    payment = AdvertisingPayment(
        request_id=ad_request.id,
        campaign_id=campaign.id,
        provider="flutterwave",
        payment_method=payment_method,
        reference=result["tx_ref"],
        amount=Decimal(str(result["amount"])),
        currency=result["currency"],
        status="pending",
        metadata_json=json_safe({
            "payment_method": payment_method,
            "pricing": result.get("pricing"),
            "transfer": (
                result.get("transfer")
                if payment_method == "transfer"
                else None
            ),
            "checkout_url": (
                result.get("checkout_url")
                if payment_method == "card"
                else None
            ),
        }),
    )

    db.session.add(payment)

    return payment

def verify_payment_record(payment, ad_request):
    """
    Verify a pending advertising payment directly with Flutterwave.

    Never trust payment information supplied by the frontend.
    """

    if payment.provider != "flutterwave":
        raise ValueError("Unsupported payment provider.")

    if payment.request_id != ad_request.id:
        raise ValueError("Payment does not belong to this request.")

    if payment.status == "successful":
        campaign = ad_request.campaign
    
        if not campaign:
            raise ValueError(
                "Campaign not found for this payment."
            )
    
        completed_steps = list(
            campaign.completed_steps or []
        )
    
        if 6 not in completed_steps:
            completed_steps.append(6)
    
        campaign.completed_steps = sorted(
            set(completed_steps)
        )
    
        ad_request.status = "paid"
        ad_request.moderation_status = "pending"
    
        return True, "Payment has already been confirmed."
  
    if payment.status in {"failed", "cancelled", "refunded"}:
        raise ValueError(
            "This payment can no longer be verified."
        )

    transaction = verify_flutterwave_transaction_by_reference(
        payment.reference
    )

    provider_reference = str(
        transaction.get("tx_ref") or ""
    ).strip()

    if provider_reference != payment.reference:
        raise ValueError(
            "Transaction reference does not match."
        )

    provider_status = str(
        transaction.get("status") or ""
    ).strip().lower()

    if provider_status != "successful":
        return False, "Payment has not been confirmed yet."

    provider_currency = str(
        transaction.get("currency") or ""
    ).strip().upper()

    expected_currency = str(
        payment.currency or ""
    ).strip().upper()

    if provider_currency != expected_currency:
        raise ValueError(
            "Payment currency does not match the expected currency."
        )

    try:
        provider_amount = Decimal(
            str(transaction.get("amount"))
        )

        expected_amount = Decimal(
            str(payment.amount)
        )

    except (InvalidOperation, TypeError, ValueError):
        raise ValueError(
            "Invalid transaction amount returned by Flutterwave."
        )

    if not provider_amount.is_finite():
        raise ValueError("Invalid transaction amount.")

    if provider_amount < expected_amount:
        raise ValueError(
            "The amount received is less than the required payment."
        )

    transaction_id = transaction.get("id")

    if not transaction_id:
        raise ValueError(
            "Flutterwave transaction ID is missing."
        )

    payment.provider_transaction_id = str(transaction_id)
    payment.status = "successful"
    
    from datetime import datetime
    
    payment.paid_at = datetime.utcnow()
    
    ad_request.status = "paid"
    ad_request.moderation_status = "pending"
    
    campaign = ad_request.campaign
    
    if not campaign:
        raise ValueError(
            "Campaign not found for this payment."
        )
    
    # Step 6 represents successful payment.
    completed_steps = list(
        campaign.completed_steps or []
    )
    
    if 6 not in completed_steps:
        completed_steps.append(6)
    
    campaign.completed_steps = sorted(
        set(completed_steps)
    )
    
    return True, "Payment successfully confirmed."

@advertising_payments_bp.route(
    "/<int:request_id>/payment/card",
    methods=["POST"],
)
@advertiser_jwt_required
def initialize_card_payment(request_id):
    context, error = get_payment_data(
        request_id,
        "card",
    )

    if error:
        return error

    advertiser = context["advertiser"]
    ad_request = context["request"]
    campaign = context["campaign"]

    try:
        result = initialize_ad_payment(
            ad_request=ad_request,
            campaign=campaign,
            advertiser=advertiser,
            payment_method="card",
        )

        payment = create_pending_payment(
            ad_request=ad_request,
            campaign=campaign,
            result=result,
            payment_method="card",
        )

        # Store the amount calculated by the payment service
        # on the campaign as the current campaign budget.
        campaign.budget = result["amount"]
        campaign.currency = result["currency"]

        ad_request.status = "payment_pending"

        db.session.commit()

        return jsonify({
            "success": True,
            "payment": payment.to_dict(),
            "checkout_url": result["checkout_url"],
            "tx_ref": result["tx_ref"],
            "amount": float(result["amount"]),
            "currency": result["currency"],
            "pricing": result.get("pricing"),
        }), 200

    except ValueError as exc:
        db.session.rollback()

        return jsonify({
            "success": False,
            "error": str(exc),
        }), 400

    except RuntimeError as exc:
        db.session.rollback()

        return jsonify({
            "success": False,
            "error": str(exc),
        }), 502

    except Exception as exc:
      db.session.rollback()
  
      current_app.logger.exception(
          "Unable to initialize card payment"
      )
  
      return jsonify({
          "success": False,
          "error": "Unable to initialize card payment.",
          "details": str(exc),
      }), 500


@advertising_payments_bp.route(
    "/<int:request_id>/payment/transfer",
    methods=["POST"],
)
@advertiser_jwt_required
def initialize_transfer_payment(request_id):
    context, error = get_payment_data(
        request_id,
        "transfer",
    )

    if error:
        return error

    advertiser = context["advertiser"]
    ad_request = context["request"]
    campaign = context["campaign"]

    try:
        result = initialize_ad_payment(
            ad_request=ad_request,
            campaign=campaign,
            advertiser=advertiser,
            payment_method="transfer",
        )

        payment = create_pending_payment(
            ad_request=ad_request,
            campaign=campaign,
            result=result,
            payment_method="transfer",
        )

        campaign.budget = result["amount"]
        campaign.currency = result["currency"]

        ad_request.status = "payment_pending"

        db.session.commit()

        transfer = result.get("transfer") or {}

        return jsonify({
            "success": True,
            "payment": payment.to_dict(),
            "tx_ref": result["tx_ref"],
            "amount": float(result["amount"]),
            "currency": result["currency"],
            "pricing": result.get("pricing"),

            "transfer": {
                "account_number": transfer.get("account_number"),
                "account_name": transfer.get("account_name"),
                "bank_name": transfer.get("bank_name"),
                "bank_code": transfer.get("bank_code"),
                "expires": (
                    transfer.get("expiry_date")
                    or transfer.get("expires")
                ),
                "note": transfer.get("note"),
            },
        }), 200

    except ValueError as exc:
        db.session.rollback()

        return jsonify({
            "success": False,
            "error": str(exc),
        }), 400

    except RuntimeError as exc:
        db.session.rollback()

        return jsonify({
            "success": False,
            "error": str(exc),
        }), 502

    except Exception:
        db.session.rollback()

        return jsonify({
            "success": False,
            "error": "Unable to initialize bank transfer.",
        }), 500

@advertising_payments_bp.route(
    "/<int:request_id>/payment/verify",
    methods=["POST"],
)
@advertiser_jwt_required
def verify_advertiser_payment(request_id):

    advertiser = get_current_advertiser()

    if not advertiser:
        return jsonify({
            "success": False,
            "error": "Advertiser account not found.",
        }), 401

    ad_request = get_owned_request(
        request_id,
        advertiser,
    )

    if not ad_request:
        return jsonify({
            "success": False,
            "error": "Advertising request not found.",
        }), 404

    if ad_request.source != "public":
        return jsonify({
            "success": False,
            "error": "This endpoint is only available to public advertisers.",
        }), 400

    campaign = ad_request.campaign

    if not campaign:
        return jsonify({
            "success": False,
            "error": "Campaign not found.",
        }), 404

    data = request.get_json(silent=True) or {}

    tx_ref = str(
        data.get("tx_ref") or ""
    ).strip()

    query = AdvertisingPayment.query.filter_by(
        request_id=ad_request.id,
        campaign_id=campaign.id,
        provider="flutterwave",
    )

    if tx_ref:
        query = query.filter_by(
            reference=tx_ref,
        )
    else:
        query = query.filter_by(
            status="pending",
        )

    payment = (
        query
        .order_by(AdvertisingPayment.created_at.desc())
        .first()
    )

    if not payment:
        return jsonify({
            "success": False,
            "error": "No matching payment was found.",
        }), 404

    try:

        # An already-confirmed payment is safe to return.
        if payment.status == "successful":
            return jsonify({
                "success": True,
                "confirmed": True,
                "message": "Payment has already been confirmed.",
                "payment": payment.to_dict(),
                "request": ad_request.to_dict(),
                "campaign": campaign.to_dict(),
            }), 200

        confirmed, message = verify_payment_record(
            payment,
            ad_request,
        )

        if not confirmed:
            db.session.commit()

            return jsonify({
                "success": True,
                "confirmed": False,
                "message": message,
                "payment": payment.to_dict(),
            }), 202

        db.session.commit()

        return jsonify({
            "success": True,
            "confirmed": True,
            "message": message,
            "payment": payment.to_dict(),
            "request": ad_request.to_dict(),
            "campaign": campaign.to_dict(),
        }), 200

    except ValueError as exc:

        db.session.rollback()

        return jsonify({
            "success": False,
            "confirmed": False,
            "error": str(exc),
        }), 400

    except Exception:

        db.session.rollback()

        current_app.logger.exception(
            "Advertiser payment verification failed. "
            "Request ID: %s",
            request_id,
        )

        return jsonify({
            "success": False,
            "confirmed": False,
            "error": (
                "Payment verification is temporarily unavailable. "
                "Please try again."
            ),
        }), 502

def forward_tribe_flutterwave_webhook(payload, signature):
    """
    Forward Tribe Coin payment notifications to Django.

    Flask remains the central Flutterwave webhook receiver.
    Django independently verifies the Flutterwave notification.
    """

    webhook_url = (
        current_app.config.get(
            "TRIBE_FLUTTERWAVE_WEBHOOK_URL"
        ) or ""
    ).strip()

    if not webhook_url:
        current_app.logger.error(
            "TRIBE_FLUTTERWAVE_WEBHOOK_URL is not configured."
        )

        raise RuntimeError(
            "Tribe webhook URL is not configured."
        )

    try:
        response = requests.post(
            webhook_url,
            json=payload,
            headers={
                "Content-Type": "application/json",
                "verif-hash": signature,
            },
            timeout=25,
        )

    except requests.exceptions.Timeout as exc:
        current_app.logger.exception(
            "Tribe Django webhook forwarding timed out."
        )

        raise RuntimeError(
            "Tribe webhook forwarding timed out."
        ) from exc

    except requests.exceptions.RequestException as exc:
        current_app.logger.exception(
            "Unable to forward webhook to Tribe Django."
        )

        raise RuntimeError(
            "Unable to connect to Tribe backend."
        ) from exc

    if response.status_code < 200 or response.status_code >= 300:
        current_app.logger.error(
            "Tribe webhook returned HTTP %s: %s",
            response.status_code,
            response.text[:500],
        )

        raise RuntimeError(
            "Tribe backend could not process the webhook."
        )

    current_app.logger.info(
        "Tribe Flutterwave webhook forwarded successfully."
    )

    return True

@advertising_payments_bp.route(
    "/webhooks/flutterwave",
    methods=["POST"],
)
def flutterwave_payment_webhook():
    """
    Flutterwave payment webhook.

    The webhook notification is not trusted on its own.
    Every matching payment is independently verified
    against Flutterwave before updating our database.
    """

    secret_hash = (
        current_app.config.get("FLW_SECRET_HASH") or ""
    ).strip()

    signature = (
        request.headers.get("verif-hash") or ""
    ).strip()

    if not secret_hash:
        current_app.logger.error(
            "FLW_SECRET_HASH is not configured."
        )

        return jsonify({
            "success": False,
            "error": "Webhook configuration error.",
        }), 500

    if not signature or not hmac.compare_digest(
        signature,
        secret_hash,
    ):
        current_app.logger.warning(
            "Rejected Flutterwave webhook: invalid signature."
        )

        return "", 401

    payload = request.get_json(silent=True) or {}

    event = payload.get("event")

    if event != "charge.completed":
        return jsonify({
            "success": True,
            "message": "Event ignored.",
        }), 200

    transaction = payload.get("data") or {}

    tx_ref = str(
        transaction.get("tx_ref") or ""
    ).strip()

    if not tx_ref:
        current_app.logger.warning(
            "Flutterwave webhook received without tx_ref."
        )

        return jsonify({
            "success": True,
            "message": "No transaction reference.",
        }), 200

    # -------------------------------------------------
    # TRIBE COIN WEBHOOK DISPATCH
    # -------------------------------------------------

    if tx_ref.startswith("TRBC-PURCHASE-"):

        try:
            forward_tribe_flutterwave_webhook(
                payload=payload,
                signature=signature,
            )

            return jsonify({
                "success": True,
                "message": (
                    "Tribe payment webhook forwarded."
                ),
            }), 200

        except RuntimeError:
            current_app.logger.exception(
                "Failed to forward Tribe payment webhook: %s",
                tx_ref,
            )

            # Return 500 so Flutterwave can retry.
            return jsonify({
                "success": False,
                "message": (
                    "Unable to process Tribe payment webhook."
                ),
            }), 500

    payment = AdvertisingPayment.query.filter_by(
        provider="flutterwave",
        reference=tx_ref,
    ).first()

    if not payment:
        current_app.logger.warning(
            "Flutterwave webhook reference not found: %s",
            tx_ref,
        )

        # Unknown references are acknowledged to avoid
        # endless retries for payments outside our system.
        return jsonify({
            "success": True,
            "message": "Payment reference not found.",
        }), 200

    ad_request = AdvertisingRequest.query.get(
        payment.request_id
    )

    if not ad_request:
        current_app.logger.error(
            "Payment request missing for reference: %s",
            tx_ref,
        )

        return "", 500

    try:
        confirmed, message = verify_payment_record(
            payment,
            ad_request,
        )

        db.session.commit()

        current_app.logger.info(
            "Flutterwave webhook processed: ref=%s confirmed=%s",
            tx_ref,
            confirmed,
        )

        return jsonify({
            "success": True,
            "confirmed": confirmed,
            "message": message,
        }), 200

    except RuntimeError:
        db.session.rollback()

        current_app.logger.exception(
            "Flutterwave webhook verification temporarily failed: %s",
            tx_ref,
        )

        # A 5xx response allows Flutterwave to retry.
        return "", 500

    except ValueError as exc:
        db.session.rollback()

        current_app.logger.warning(
            "Flutterwave webhook payment not confirmed: %s - %s",
            tx_ref,
            str(exc),
        )

        return jsonify({
            "success": True,
            "confirmed": False,
            "message": str(exc),
        }), 200

    except Exception:
        db.session.rollback()

        current_app.logger.exception(
            "Unexpected Flutterwave webhook error: %s",
            tx_ref,
        )

        return "", 500

from decimal import Decimal

from flask import Blueprint, jsonify, request, current_app

from app.extensions import db
from app.advertising.services.payment import initialize_ad_payment, json_safe
from app.auth.advertiser_jwt import advertiser_jwt_required, get_current_advertiser

from app.models import AdvertisingRequest, AdvertisingCampaign, AdvertisingPayment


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
        "paid",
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
                "account_number": transfer.get(
                    "account_number"
                ),
                "account_name": transfer.get(
                    "account_name"
                ),
                "bank_name": transfer.get(
                    "bank_name"
                ),
                "bank_code": transfer.get(
                    "bank_code"
                ),
                "expires": transfer.get(
                    "expires"
                ),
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
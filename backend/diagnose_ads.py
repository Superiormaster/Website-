from datetime import datetime
from sqlalchemy.orm import selectinload

from app import create_app
from app.models import AdvertisingCampaign, AdvertisingRequest

app = create_app()

def show_value(obj, field, default="NOT FOUND"):
    return getattr(obj, field, default)


with app.app_context():
    campaigns = (
        AdvertisingCampaign.query
        .options(
            selectinload(AdvertisingCampaign.request)
                .selectinload(AdvertisingRequest.payments),
            selectinload(AdvertisingCampaign.targets),
            selectinload(AdvertisingCampaign.audience),
            selectinload(AdvertisingCampaign.payments),
            selectinload(AdvertisingCampaign.media_links),
        )
        .order_by(AdvertisingCampaign.id.desc())
        .all()
    )

    now = datetime.utcnow()

    print("\n" + "=" * 70)
    print("SUPERIOR ADS DIAGNOSTIC")
    print("=" * 70)
    print(f"Total campaigns: {len(campaigns)}")

    active = [
        campaign for campaign in campaigns
        if str(campaign.status or "").lower() == "active"
    ]

    print(f"Active campaigns: {len(active)}")

    for campaign in active:
        request_obj = campaign.request

        print("\n" + "-" * 70)
        print(f"CAMPAIGN ID: {campaign.id}")
        print(f"NAME: {campaign.name}")
        print(f"CAMPAIGN STATUS: {campaign.status}")
        print(f"START DATE: {campaign.start_date}")
        print(f"END DATE: {campaign.end_date}")
        print(f"IMPRESSIONS: {campaign.impressions}")
        print(f"IMPRESSION LIMIT: {campaign.impression_limit}")
        print(f"CLICKS: {campaign.clicks}")
        print(f"CLICK LIMIT: {campaign.click_limit}")

        if campaign.start_date and campaign.start_date > now:
            print("WARNING: Campaign start date is in the future.")

        if campaign.end_date and campaign.end_date < now:
            print("WARNING: Campaign has expired.")

        if (
            campaign.impression_limit is not None
            and (campaign.impressions or 0) >= campaign.impression_limit
        ):
            print("WARNING: Impression limit reached.")

        if (
            campaign.click_limit is not None
            and (campaign.clicks or 0) >= campaign.click_limit
        ):
            print("WARNING: Click limit reached.")

        if request_obj is None:
            print("REQUEST: MISSING")
        else:
            source = (
                getattr(request_obj, "source", None) or ""
            ).strip().lower()

            print(f"REQUEST ID: {request_obj.id}")
            print(f"REQUEST SOURCE: {source or 'NOT SET'}")
            print(f"REQUEST STATUS: {request_obj.status}")
            print(
                "MODERATION STATUS: "
                f"{request_obj.moderation_status}"
            )

            if source != "admin":
                if request_obj.moderation_status != "approved":
                    print("WARNING: Request is not approved.")

                if request_obj.status not in {"active", "paid"}:
                    print(
                        "WARNING: Request status is not active or paid."
                    )

        print("PLACEMENT TARGETS:")

        targets = list(campaign.targets or [])

        if not targets:
            print("  NONE")

        for target in targets:
            print(
                f"  platform={target.platform!r}, "
                f"placement={target.placement!r}"
            )

        audience = campaign.audience

        if audience:
            print(f"AUDIENCE INTERESTS: {audience.interests}")
        else:
            print("AUDIENCE: NONE")

        print("MEDIA:")

        media_links = list(campaign.media_links or [])

        if not media_links:
            print("  NO LINKED MEDIA")

        for link in media_links:
            media = getattr(link, "media", None)

            if media is None:
                print("  LINKED MEDIA RECORD NOT FOUND")
                continue

            print(
                f"  media_id={getattr(media, 'id', None)}, "
                f"type={getattr(media, 'media_type', None)}, "
                f"approved={getattr(media, 'status', None)}, "
                f"url_exists={bool(getattr(media, 'original_url', None))}"
            )

        payments = list(campaign.payments or [])
        print("SUCCESSFUL PAYMENTS:")

        successful = [
            payment for payment in payments
            if str(getattr(payment, "status", "") or "").lower()
            in {"success", "successful", "paid", "completed"}
        ]

        if not successful:
            print("  NONE")

        for payment in successful:
            print(
                f"  amount={getattr(payment, 'amount', None)}, "
                f"currency={getattr(payment, 'currency', None)}, "
                f"status={getattr(payment, 'status', None)}"
            )

    print("\n" + "=" * 70)
    print("END OF DIAGNOSTIC")
    print("=" * 70)

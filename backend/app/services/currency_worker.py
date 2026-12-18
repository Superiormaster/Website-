import threading
import time

from app.services.currency import (
    refresh_all_exchange_rates,
    EXCHANGE_RATE_CACHE_TIMEOUT,
)


_worker_started = False
_worker_lock = threading.Lock()


def _currency_worker(app):
    with app.app_context():
        while True:
            try:
                results = refresh_all_exchange_rates()

                failed = [
                    currency
                    for currency, success in results.items()
                    if not success
                ]

                if failed:
                    app.logger.warning(
                        "Currency refresh failed for: %s",
                        ", ".join(failed),
                    )
                else:
                    app.logger.info(
                        "Currency exchange rates refreshed."
                    )

            except Exception:
                app.logger.exception(
                    "Currency background worker failed."
                )

            time.sleep(EXCHANGE_RATE_CACHE_TIMEOUT)


def start_currency_worker(app):
    global _worker_started

    with _worker_lock:
        if _worker_started:
            return

        _worker_started = True

        thread = threading.Thread(
            target=_currency_worker,
            args=(app,),
            daemon=True,
            name="currency-refresh-worker",
        )

        thread.start()
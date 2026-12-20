/* =========================================================
   SHARED NETWORK RETRY POLICY
========================================================= */

export const NETWORK_TIMEOUT_MS = 60000;

export const MAX_RETRIES = 3;

export const BASE_RETRY_DELAY_MS = 1000;

export const MAX_RETRY_DELAY_MS = 8000;

export const RETRYABLE_STATUS_CODES = [
  408,
  425,
  429,
  500,
  502,
  503,
  504,
];

/*
 * Only methods that are safe to repeat automatically.
 *
 * POST and PATCH are intentionally excluded.
 * Payment and campaign operations must not be repeated
 * without backend idempotency protection.
 */
export const RETRYABLE_METHODS = [
  "GET",
  "HEAD",
];


/* =========================================================
   METHOD CHECK
========================================================= */

export function isRetryableMethod(method = "GET") {
  return RETRYABLE_METHODS.includes(
    String(method).toUpperCase()
  );
}


/* =========================================================
   HTTP STATUS CHECK
========================================================= */

export function isRetryableStatus(status) {
  return RETRYABLE_STATUS_CODES.includes(
    Number(status)
  );
}


/* =========================================================
   RETRY-AFTER SUPPORT
========================================================= */

export function getRetryAfterMs(headers) {
  if (!headers) {
    return null;
  }

  let value = null;

  if (typeof headers.get === "function") {
    value = headers.get("Retry-After");
  } else {
    value =
      headers["retry-after"] ??
      headers["Retry-After"] ??
      null;
  }

  if (!value) {
    return null;
  }

  // Retry-After can be expressed in seconds.
  const seconds = Number(value);

  if (Number.isFinite(seconds)) {
    return Math.max(0, seconds * 1000);
  }

  // Or it can be an HTTP date.
  const retryDate = Date.parse(value);

  if (!Number.isNaN(retryDate)) {
    return Math.max(0, retryDate - Date.now());
  }

  return null;
}


/* =========================================================
   EXPONENTIAL BACKOFF WITH JITTER
========================================================= */

export function getRetryDelay(attempt, retryAfterMs = null) {
  if (
    Number.isFinite(retryAfterMs) &&
    retryAfterMs >= 0
  ) {
    return Math.min(
      retryAfterMs,
      30000
    );
  }

  const exponentialDelay = Math.min(
    BASE_RETRY_DELAY_MS *
      Math.pow(2, Math.max(0, attempt - 1)),
    MAX_RETRY_DELAY_MS
  );

  // Add 20–40% random jitter.
  const jitter =
    exponentialDelay *
    (0.2 + Math.random() * 0.2);

  return Math.round(
    exponentialDelay + jitter
  );
}


/* =========================================================
   DEFAULT RETRY CONFIGURATION
========================================================= */

export const DEFAULT_RETRY_OPTIONS = {
  timeout: NETWORK_TIMEOUT_MS,
  retries: MAX_RETRIES,
};
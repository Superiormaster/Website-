import {
  DEFAULT_RETRY_OPTIONS,
  isRetryableMethod,
  isRetryableStatus,
  getRetryAfterMs,
  getRetryDelay,
} from "./retryPolicy";

import {
  isAbortError,
  createNetworkError,
} from "./networkErrors";


/* =========================================================
   DELAY
========================================================= */

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}


/* =========================================================
   FETCH WITH TIMEOUT
========================================================= */

async function fetchWithTimeout(
  input,
  init = {},
  timeout = DEFAULT_RETRY_OPTIONS.timeout
) {
  const controller = new AbortController();

  const externalSignal = init.signal;

  let timedOut = false;

  let externalAborted = false;

  const abortFromExternalSignal = () => {
    externalAborted = true;
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal?.aborted) {
    abortFromExternalSignal();

    throw (
      externalSignal.reason ||
      new DOMException(
        "The request was aborted.",
        "AbortError"
      )
    );
  }

  if (externalSignal) {
    externalSignal.addEventListener(
      "abort",
      abortFromExternalSignal,
      { once: true }
    );
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;

    controller.abort();
  }, timeout);

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    if (externalAborted || externalSignal?.aborted) {
      throw (
        externalSignal?.reason ||
        error
      );
    }

    if (timedOut) {
      const timeoutError = createNetworkError(
        `Request timed out after ${timeout}ms.`,
        "ETIMEDOUT"
      );

      timeoutError.isTimeout = true;

      throw timeoutError;
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);

    if (externalSignal) {
      externalSignal.removeEventListener(
        "abort",
        abortFromExternalSignal
      );
    }
  }
}


/* =========================================================
   FETCH WITH AUTOMATIC RETRIES
========================================================= */

/**
 * @param {RequestInfo | URL} input
 * @param {RequestInit} init
 * @param {Object} retryOptions
 *
 * retryOptions:
 *   timeout: milliseconds
 *   retries: maximum retry attempts
 */

export async function requestWithRetry(
  input,
  init = {},
  retryOptions = {}
) {
  const options = {
    ...DEFAULT_RETRY_OPTIONS,
    ...retryOptions,
  };

  const method = String(
    init.method || "GET"
  ).toUpperCase();

  const canRetry = isRetryableMethod(method);

  let attempt = 0;

  while (true) {
    if (init.signal?.aborted) {
      throw (
        init.signal.reason ||
        new DOMException(
          "The request was aborted.",
          "AbortError"
        )
      );
    }

    try {
      const response = await fetchWithTimeout(
        input,
        init,
        options.timeout
      );

      const shouldRetry =
        canRetry &&
        isRetryableStatus(response.status) &&
        attempt < options.retries;

      if (!shouldRetry) {
        return response;
      }

      attempt += 1;

      const retryAfter = getRetryAfterMs(
        response.headers
      );

      const delay = getRetryDelay(
        attempt,
        retryAfter
      );

      console.warn(
        `[NETWORK] HTTP ${response.status}. Retrying ${attempt}/${options.retries} in ${delay}ms.`,
        input
      );

      // Release the previous response body.
      try {
        await response.body?.cancel();
      } catch {
        // Ignore body cancellation errors.
      }

      await sleep(delay);
    } catch (error) {
      if (
        isAbortError(error) ||
        init.signal?.aborted
      ) {
        throw error;
      }

      const shouldRetry =
        canRetry &&
        attempt < options.retries;

      if (!shouldRetry) {
        throw error;
      }

      attempt += 1;

      const delay = getRetryDelay(attempt);

      console.warn(
        `[NETWORK] Request failed. Retrying ${attempt}/${options.retries} in ${delay}ms.`,
        {
          url: String(input),
          error: error.message,
        }
      );

      await sleep(delay);
    }
  }
}


export default requestWithRetry;
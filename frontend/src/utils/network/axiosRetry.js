import {
  DEFAULT_RETRY_OPTIONS,
  isRetryableMethod,
  isRetryableStatus,
  getRetryAfterMs,
  getRetryDelay,
} from "./retryPolicy";

import {
  isAbortError,
  isTimeoutError,
  isNetworkError,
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
   INSTALL AXIOS RETRY INTERCEPTOR
========================================================= */

export function installAxiosRetry(
  axiosInstance,
  retryOptions = {}
) {
  if (!axiosInstance?.interceptors?.response) {
    throw new Error(
      "installAxiosRetry requires a valid Axios instance."
    );
  }

  const options = {
    ...DEFAULT_RETRY_OPTIONS,
    ...retryOptions,
  };

  return axiosInstance.interceptors.response.use(
    (response) => response,

    async (error) => {
      const config = error.config;

      if (!config) {
        return Promise.reject(error);
      }

      // Never retry cancelled requests.
      if (
        isAbortError(error) ||
        config.signal?.aborted
      ) {
        return Promise.reject(error);
      }

      const method = String(
        config.method || "GET"
      ).toUpperCase();

      // Only GET and HEAD can be retried.
      if (!isRetryableMethod(method)) {
        return Promise.reject(error);
      }

      // Avoid retrying requests explicitly disabled.
      if (config.retry === false) {
        return Promise.reject(error);
      }

      const currentAttempt =
        config._networkRetryCount || 0;

      if (currentAttempt >= options.retries) {
        return Promise.reject(error);
      }

      const status = error.response?.status;

      const retryableHttpError =
        status != null &&
        isRetryableStatus(status);

      const retryableNetworkError =
        !error.response &&
        (
          isNetworkError(error) ||
          isTimeoutError(error)
        );

      if (
        !retryableHttpError &&
        !retryableNetworkError
      ) {
        return Promise.reject(error);
      }

      config._networkRetryCount =
        currentAttempt + 1;

      const retryAfter = getRetryAfterMs(
        error.response?.headers
      );

      const delay = getRetryDelay(
        config._networkRetryCount,
        retryAfter
      );

      console.warn(
        `[AXIOS NETWORK] Retrying ${method} request ${config._networkRetryCount}/${options.retries} in ${delay}ms.`,
        {
          url: config.url,
          status: status || null,
          error: error.message,
        }
      );

      await sleep(delay);

      // A user may cancel the request while waiting.
      if (config.signal?.aborted) {
        return Promise.reject(error);
      }

      // Reuse the original Axios instance.
      return axiosInstance(config);
    }
  );
}


export default installAxiosRetry;
/* =========================================================
   NETWORK ERROR DETECTION
========================================================= */

export function isAbortError(error) {
  return (
    error?.name === "AbortError" ||
    error?.code === "ERR_CANCELED" ||
    error?.__CANCEL__ === true
  );
}


export function isTimeoutError(error) {
  return (
    error?.code === "ETIMEDOUT" ||
    error?.code === "ECONNABORTED" ||
    error?.name === "TimeoutError" ||
    error?.isTimeout === true
  );
}


export function isNetworkError(error) {
  if (!error) {
    return false;
  }

  if (isAbortError(error)) {
    return false;
  }

  if (isTimeoutError(error)) {
    return true;
  }

  return (
    error.code === "ERR_NETWORK" ||
    error.code === "ECONNRESET" ||
    error.code === "ECONNREFUSED" ||
    error.code === "ENOTFOUND" ||
    (
      !error.response &&
      Boolean(error.request)
    )
  );
}


/* =========================================================
   ERROR CLASSIFICATION
========================================================= */

export function classifyNetworkError(error) {
  if (!error) {
    return "unknown";
  }

  if (isAbortError(error)) {
    return "aborted";
  }

  if (isTimeoutError(error)) {
    return "timeout";
  }

  if (error.response?.status) {
    return "http";
  }

  if (isNetworkError(error)) {
    if (
      typeof navigator !== "undefined" &&
      navigator.onLine === false
    ) {
      return "offline";
    }

    return "network";
  }

  return "unknown";
}


/* =========================================================
   USER-FRIENDLY ERROR MESSAGES
========================================================= */

export function getNetworkErrorMessage(error) {
  const type = classifyNetworkError(error);

  switch (type) {
    case "offline":
      return "Your internet connection appears to be offline. Please reconnect and try again.";

    case "timeout":
      return "The server is taking too long to respond. Please try again.";

    case "network":
      return "Unable to reach the server. Please check your connection and try again.";

    case "aborted":
      return "The request was cancelled.";

    case "http":
      return (
        error.response?.data?.message ||
        error.response?.data?.error ||
        `The server returned an error (${error.response.status}).`
      );

    default:
      return (
        error.message ||
        "Something went wrong. Please try again."
      );
  }
}


/* =========================================================
   CREATE STANDARD NETWORK ERROR
========================================================= */

export function createNetworkError(
  message,
  code = "ERR_NETWORK"
) {
  const error = new Error(message);

  error.name = "NetworkError";
  error.code = code;

  return error;
}
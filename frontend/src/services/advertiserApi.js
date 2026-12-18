import axios from "axios";

import {
  getAdvertiserToken,
  getAdvertiserRefreshToken,
  setAdvertiserTokens,
  removeAdvertiserTokens,
} from "../utils/advertiserAuth";

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:5000";

const advertiserApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

let refreshPromise = null;


/* =========================================================
   REQUEST LOGGER
========================================================= */

const logRequest = (config) => {
  console.group(
    `%c[ADVERTISER API] → ${(
      config.method || "GET"
    ).toUpperCase()} ${config.baseURL || ""}${config.url || ""}`,
    "color: #2563eb; font-weight: bold;"
  );

  console.log("Method:", (
    config.method || "GET"
  ).toUpperCase());

  console.log(
    "URL:",
    `${config.baseURL || ""}${config.url || ""}`
  );

  console.log(
    "Params:",
    config.params || null
  );

  console.log(
    "Body:",
    config.data || null
  );

  console.log(
    "Headers:",
    config.headers || null
  );

  console.groupEnd();
};


/* =========================================================
   RESPONSE LOGGER
========================================================= */

const logResponse = (response) => {
  console.group(
    `%c[ADVERTISER API] ← ${response.status} ${(
      response.config.method || "GET"
    ).toUpperCase()} ${response.config.url || ""}`,
    "color: #16a34a; font-weight: bold;"
  );

  console.log(
    "Status:",
    response.status
  );

  console.log(
    "Status Text:",
    response.statusText
  );

  console.log(
    "URL:",
    `${response.config.baseURL || ""}${response.config.url || ""}`
  );

  console.log(
    "Request Body:",
    response.config.data || null
  );

  console.log(
    "Response:",
    response.data
  );

  console.log(
    "Headers:",
    response.headers
  );

  console.groupEnd();
};


/* =========================================================
   ERROR LOGGER
========================================================= */

const logError = (error) => {
  const config = error.config;

  console.group(
    `%c[ADVERTISER API] ✕ ERROR ${
      error.response?.status || "NETWORK"
    } ${(
      config?.method || "GET"
    ).toUpperCase()} ${config?.url || ""}`,
    "color: #dc2626; font-weight: bold;"
  );

  console.log(
    "Message:",
    error.message
  );

  console.log(
    "Method:",
    (
      config?.method || "GET"
    ).toUpperCase()
  );

  console.log(
    "URL:",
    `${config?.baseURL || ""}${config?.url || ""}`
  );

  console.log(
    "Params:",
    config?.params || null
  );

  console.log(
    "Request Body:",
    config?.data || null
  );

  console.log(
    "Status:",
    error.response?.status || null
  );

  console.log(
    "Response:",
    error.response?.data || null
  );

  console.log(
    "Response Headers:",
    error.response?.headers || null
  );

  console.log(
    "Request Object:",
    error.request || null
  );

  console.groupEnd();
};


/* =========================================================
   REFRESH ACCESS TOKEN
========================================================= */

const refreshAdvertiserAccessToken = async () => {
  const refreshToken =
    getAdvertiserRefreshToken();

  if (!refreshToken) {
    throw new Error(
      "No advertiser refresh token."
    );
  }

  if (!refreshPromise) {

    refreshPromise =
      axios
        .post(
          `${API_BASE_URL}/api/advertising/auth/refresh`,
          {},
          {
            headers: {
              Authorization:
                `Bearer ${refreshToken}`,
            },

            timeout: 30000,
          }
        )

        .then((response) => {

          console.log(
            "%c[ADVERTISER AUTH] Refresh successful",
            "color: #16a34a; font-weight: bold;"
          );

          console.log(
            "Refresh response:",
            response.data
          );

          const newAccessToken =
            response.data?.access_token;

          if (!newAccessToken) {
            throw new Error(
              "Refresh succeeded but no access token was returned."
            );
          }

          setAdvertiserTokens(
            newAccessToken,
            refreshToken
          );

          return newAccessToken;
        })

        .catch((error) => {

          console.error(
            "%c[ADVERTISER AUTH] Refresh failed",
            "color: #dc2626; font-weight: bold;"
          );

          console.error(
            "Refresh error:",
            error.response?.data ||
            error.message
          );

          throw error;
        })

        .finally(() => {
          refreshPromise = null;
        });
  }

  return refreshPromise;
};


/* =========================================================
   REQUEST INTERCEPTOR
========================================================= */

advertiserApi.interceptors.request.use(

  (config) => {

    const token =
      getAdvertiserToken();

    if (token) {

      config.headers =
        config.headers || {};

      config.headers.Authorization =
        `Bearer ${token}`;
    }

    logRequest(config);

    return config;
  },

  (error) => {

    console.error(
      "%c[ADVERTISER API] Request interceptor error",
      "color: #dc2626; font-weight: bold;",
      error
    );

    return Promise.reject(error);
  }
);


/* =========================================================
   RESPONSE INTERCEPTOR
========================================================= */

advertiserApi.interceptors.response.use(

  (response) => {

    logResponse(response);

    return response;
  },

  async (error) => {

    logError(error);

    const originalRequest =
      error.config;

    if (error.response) {

      if (
        error.response.status === 401 &&
        originalRequest &&
        !originalRequest._retry &&
        !originalRequest.url?.includes(
          "/auth/login"
        ) &&
        !originalRequest.url?.includes(
          "/auth/google"
        ) &&
        !originalRequest.url?.includes(
          "/auth/refresh"
        )
      ) {

        console.group(
          "%c[ADVERTISER AUTH] 401 → Attempting token refresh",
          "color: #d97706; font-weight: bold;"
        );

        console.log(
          "Original request:",
          originalRequest.url
        );

        console.groupEnd();

        originalRequest._retry = true;

        try {

          const newAccessToken =
            await refreshAdvertiserAccessToken();

          originalRequest.headers =
            originalRequest.headers || {};

          originalRequest.headers.Authorization =
            `Bearer ${newAccessToken}`;

          console.log(
            "%c[ADVERTISER AUTH] Retrying original request",
            "color: #16a34a; font-weight: bold;",
            originalRequest.url
          );

          return advertiserApi(
            originalRequest
          );

        } catch (refreshError) {

          console.error(
            "%c[ADVERTISER AUTH] Token refresh failed",
            "color: #dc2626; font-weight: bold;",
            refreshError
          );

          removeAdvertiserTokens();

          if (
            window.location.pathname.startsWith(
              "/advertiser"
            ) &&
            !window.location.pathname.includes(
              "/advertiser/login"
            )
          ) {

            window.location.href =
              "/advertiser/login";
          }

          return Promise.reject(
            refreshError
          );
        }
      }

      /*
       * Refresh itself failed.
       */
      if (
        error.response.status === 401 &&
        originalRequest?.url?.includes(
          "/auth/refresh"
        )
      ) {

        console.error(
          "%c[ADVERTISER AUTH] Refresh token rejected",
          "color: #dc2626; font-weight: bold;",
          error.response.data
        );

        removeAdvertiserTokens();

        if (
          window.location.pathname.startsWith(
            "/advertiser"
          ) &&
          !window.location.pathname.includes(
            "/advertiser/login"
          )
        ) {

          window.location.href =
            "/advertiser/login";
        }
      }

    } else if (error.request) {

      console.error(
        "%c[ADVERTISER API] No response from server",
        "color: #dc2626; font-weight: bold;"
      );

      console.error(
        "Request:",
        error.request
      );

    } else {

      console.error(
        "%c[ADVERTISER API] Request configuration error",
        "color: #dc2626; font-weight: bold;"
      );

      console.error(
        error.message
      );
    }

    return Promise.reject(error);
  }
);

export default advertiserApi;
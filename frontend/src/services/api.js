import axios from "axios";
import { getToken } from "../utils/auth";
import { installAxiosRetry } from "../utils/network/axiosRetry";
import { NETWORK_TIMEOUT_MS } from "../utils/network/retryPolicy";

const API_BASE_URL = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: NETWORK_TIMEOUT_MS,
});

/* =========================================================
   REQUEST LOGGER
========================================================= */

const logRequest = (config) => {
  console.group(
    `%c[API] → ${(config.method || "GET").toUpperCase()} ${config.baseURL || ""}${config.url || ""}`,
    "color: #2563eb; font-weight: bold;"
  );

  console.log("Method:", (config.method || "GET").toUpperCase());
  console.log("URL:", `${config.baseURL || ""}${config.url || ""}`);
  console.log("Params:", config.params ?? null);
  console.log("Request Body:", config.data ?? null);
  console.groupEnd();
};

/* =========================================================
   SUCCESS RESPONSE LOGGER
========================================================= */

const logResponse = (response) => {
  console.group(
    `%c[API] ← ${response.status} ${(response.config.method || "GET").toUpperCase()} ${response.config.url || ""}`,
    "color: #16a34a; font-weight: bold;"
  );

  console.log("Status:", response.status);
  console.log("URL:", `${response.config.baseURL || ""}${response.config.url || ""}`);
  console.log("Response Data:", response.data);
  console.groupEnd();
};

/* =========================================================
   ERROR LOGGER
========================================================= */

const logError = (error) => {
  const config = error.config;

  console.group(
    `%c[API] ✕ ${error.response?.status ?? "NETWORK ERROR"} ${(config?.method || "GET").toUpperCase()} ${config?.url || ""}`,
    "color: #dc2626; font-weight: bold;"
  );

  console.log("Error Message:", error.message);
  console.log("Method:", (config?.method || "GET").toUpperCase());
  console.log("URL:", `${config?.baseURL || ""}${config?.url || ""}`);
  console.log("HTTP Status:", error.response?.status ?? null);
  console.log("Backend Error:", error.response?.data ?? null);
  console.log("Full Error:", error);

  console.groupEnd();
};

/* =========================================================
   REQUEST INTERCEPTOR
   PRESERVES NORMAL USER AUTHENTICATION
========================================================= */

api.interceptors.request.use(
  (config) => {
    const token = getToken();

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    logRequest(config);

    return config;
  },
  (error) => {
    console.error("[API] Request interceptor error:", error);
    return Promise.reject(error);
  }
);

/* =========================================================
   RESPONSE LOGGER
========================================================= */

api.interceptors.response.use(
  (response) => {
    logResponse(response);
    return response;
  },
  (error) => {
    logError(error);
    return Promise.reject(error);
  }
);

/* =========================================================
   AUTOMATIC NETWORK RETRIES
   GET / HEAD ONLY
========================================================= */

installAxiosRetry(api);

export default api;
import axios from "axios";
import { getToken } from "../utils/auth";

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:5000";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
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

  console.log(
    "URL:",
    `${config.baseURL || ""}${config.url || ""}`
  );

  console.log("Params:", config.params ?? null);

  console.log("Request Body:", config.data ?? null);

  console.log("Headers:", config.headers ?? null);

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

  console.log("Status Text:", response.statusText);

  console.log(
    "URL:",
    `${response.config.baseURL || ""}${response.config.url || ""}`
  );

  console.log("Request Body:", response.config.data ?? null);

  console.log("Response Data:", response.data);

  console.log("Response Headers:", response.headers);

  console.log("Full Axios Response:", response);

  console.groupEnd();
};

/* =========================================================
   ERROR RESPONSE LOGGER
========================================================= */

const logError = (error) => {
  const config = error.config;

  console.group(
    `%c[API] ✕ ${error.response?.status ?? "NETWORK ERROR"} ${(config?.method || "GET").toUpperCase()} ${config?.url || ""}`,
    "color: #dc2626; font-weight: bold;"
  );

  console.log("Error Message:", error.message);

  console.log(
    "Method:",
    (config?.method || "GET").toUpperCase()
  );

  console.log(
    "URL:",
    `${config?.baseURL || ""}${config?.url || ""}`
  );

  console.log("Request Params:", config?.params ?? null);

  console.log("Request Body:", config?.data ?? null);

  console.log("Request Headers:", config?.headers ?? null);

  console.log("HTTP Status:", error.response?.status ?? null);

  console.log("Status Text:", error.response?.statusText ?? null);

  console.log("Backend Error Response:", error.response?.data ?? null);

  console.log("Response Headers:", error.response?.headers ?? null);

  console.log("Request Object:", error.request ?? null);

  console.log("Full Axios Error:", error);

  console.groupEnd();
};

/* =========================================================
   REQUEST INTERCEPTOR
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
    console.error(
      "%c[API] Request interceptor error",
      "color: #dc2626; font-weight: bold;",
      error
    );

    return Promise.reject(error);
  }
);

/* =========================================================
   RESPONSE INTERCEPTOR
========================================================= */

api.interceptors.response.use(
  (response) => {
    // Logs every successful HTTP response.
    logResponse(response);

    return response;
  },
  (error) => {
    // Logs backend errors, network failures, and timeouts.
    logError(error);

    return Promise.reject(error);
  }
);

export default api;
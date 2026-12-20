import axios from "axios";

import { installAxiosRetry } from "./utils/network/axiosRetry";

import {
  NETWORK_TIMEOUT_MS,
} from "./utils/network/retryPolicy";

export const BASE_URL =
  import.meta.env.VITE_API_URL;

const API = axios.create({
  baseURL: BASE_URL,
  timeout: NETWORK_TIMEOUT_MS,
});

/*
 * This client intentionally remains unauthenticated.
 * Only safe GET and HEAD requests are retried.
 */

installAxiosRetry(API);

export default API;
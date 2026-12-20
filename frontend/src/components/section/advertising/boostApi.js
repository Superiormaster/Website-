const API_BASE_URL = (
  import.meta.env.VITE_API_URL || ""
).replace(/\/+$/, "");
import { requestWithRetry } from "../../../utils/network/requestWithRetry";


function buildUrl(path) {
  if (!API_BASE_URL) {
    return path;
  }

  return `${API_BASE_URL}${path}`;
}

// Keep this near the top of boostApi.js,
// after API_BASE_URL and buildUrl are defined.

const handoffRequests = new Map();

export function exchangeTribeBoostHandoff(handoffCode) {
  if (!handoffCode) {
    return Promise.resolve({
      success: false,
      available: true,
      user: null,
      postId: null,
      post: null,
      boostToken: null,
      expiresIn: null,
      trbcBalance: null,
      tribes: [],
      message: "Missing Boost handoff.",
    });
  }

  const existingRequest = handoffRequests.get(handoffCode);

  if (existingRequest) {
    console.log(
      "[Boost API] Reusing in-flight handoff exchange."
    );

    return existingRequest;
  }

  const url = buildUrl(
    "/api/advertising/boost/tribe/handoff/exchange"
  );

  const request = (async () => {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          handoff_code: handoffCode,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        return {
          success: false,
          available: data?.available !== false,
          user: null,
          postId: null,
          post: null,
          boostToken: null,
          expiresIn: null,
          trbcBalance: null,
          tribes: [],
          message:
            data?.message ||
            "Unable to verify the Tribe Boost handoff.",
        };
      }

      return {
        success: Boolean(data?.success),
        available: Boolean(data?.available),
        user: data?.user || null,
        postId: data?.post_id || null,
        post: data?.post || null,
        boostToken: data?.boost_session_token || null,
        expiresIn: data?.expires_in || null,
        trbcBalance: data?.trbc_balance ?? "0",
        tribes: Array.isArray(data?.tribes)
          ? data.tribes
          : [],
        message: data?.message || "",
      };
    } catch (error) {
      console.error(
        "[Boost API] Handoff exchange failed:",
        error
      );

      return {
        success: false,
        available: false,
        user: null,
        postId: null,
        post: null,
        boostToken: null,
        expiresIn: null,
        trbcBalance: null,
        tribes: [],
        message:
          "Tribe could not verify the Boost request right now. Please reconnect.",
      };
    }
  })();

  handoffRequests.set(handoffCode, request);

  // Remove only this request when it finishes.
  request.finally(() => {
    if (handoffRequests.get(handoffCode) === request) {
      handoffRequests.delete(handoffCode);
    }
  });

  return request;
}

export async function fetchTribePosts({
  page = 1,
  limit = 20,
  search = "",
  community_id,
  tribe_id,
  cursor,
  signal,
  boostToken,
} = {}) {
  const params = new URLSearchParams();

  params.set("page", String(page));
  params.set("limit", String(limit));

  if (search.trim()) {
    params.set("search", search.trim());
  }

  if (community_id != null) {
    params.set("community_id", String(community_id));
  }

  if (tribe_id != null) {
    params.set("tribe_id", String(tribe_id));
  }

  if (cursor) {
    params.set("cursor", String(cursor));
  }

  try {
    const response = await requestWithRetry(
      buildUrl(
        `/api/advertising/boost/tribe/posts?${params.toString()}`
      ),
      {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
          ...(boostToken
            ? {
                "X-Boost-Session": boostToken,
              }
            : {}),
        },
        signal,
      }
    );

    const data = await response.json().catch(() => ({}));

    const sessionExpired =
      response.status === 401;

    if (!response.ok || !data.success) {
      return {
        success: false,
        available:
          data?.available !== false,
        posts: [],
        trbcBalance: data?.trbc_balance ?? null,
        tribes: [],
        pagination:
          data?.pagination ?? null,
        next:
          data?.next ?? null,
        previous:
          data?.previous ?? null,
        sessionExpired,
        message:
          data?.message ||
          "Unable to load Tribe posts.",
      };
    }

    return {
      success: true,
      available: true,
      tribes: Array.isArray(data?.tribes)
        ? data.tribes
        : [],
      trbcBalance: data?.trbc_balance ?? "0",
      posts: Array.isArray(data.posts)
        ? data.posts
        : [],
      pagination:
        data?.pagination ?? null,
      next:
        data?.next ?? null,
      previous:
        data?.previous ?? null,
      sessionExpired: false,
      message: "",
    };
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }

    return {
      success: false,
      available: false,
      trbcBalance: null,
      tribes: [],
      posts: [],
      pagination: null,
      next: null,
      previous: null,
      sessionExpired: false,
      message:
        "Could not connect to Superior.",
    };
  }
}

export async function createBoostCampaign({
  tribePostId,
  objective,
  budget,
  audience,
  startDate,
  endDate,
  boostToken,
  signal,
} = {}) {
  if (!boostToken) {
    return {
      success: false,
      boost: null,
      message:
        "Your Tribe Boost session is missing. Please reopen Boost from Tribe.",
    };
  }

  if (!tribePostId) {
    return {
      success: false,
      boost: null,
      message: "Please select a valid Tribe post.",
    };
  }

  const numericBudget = Number(budget);

  if (
    !Number.isFinite(numericBudget) ||
    numericBudget < 100
  ) {
    return {
      success: false,
      boost: null,
      message: "The minimum Boost budget is 100 TRBC.",
    };
  }

  if (
    !["engagement", "reach", "traffic"].includes(objective)
  ) {
    return {
      success: false,
      boost: null,
      message: "Please select a valid campaign objective.",
    };
  }

  if (
    !startDate ||
    !endDate ||
    endDate < startDate
  ) {
    return {
      success: false,
      boost: null,
      message: "Please select a valid campaign schedule.",
    };
  }

  const payload = {
    tribe_post_id: tribePostId,
    objective,
    budget: String(numericBudget),

    audience: {
      type: audience?.type || "all",

      countries: Array.isArray(audience?.countries)
        ? audience.countries
        : [],

      tribes: Array.isArray(audience?.tribes)
        ? audience.tribes
        : [],

      age_min: Number(
        audience?.ageMin ?? audience?.age_min ?? 18
      ),

      age_max: Number(
        audience?.ageMax ?? audience?.age_max ?? 65
      ),

      gender: audience?.gender || "all",
    },

    schedule: {
      start_date: startDate,
      end_date: endDate,
    },
  };
  console.log("payload", payload)

  try {
    const response = await fetch(
      buildUrl(
        "/api/advertising/boost/campaigns/drafts"
      ),
      {
        method: "POST",
        credentials: "include",
        signal,

        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-Boost-Session": boostToken,
        },

        body: JSON.stringify(payload),
      }
    );

    const data = await response.json().catch(() => ({}));
    console.log("create response", data)

    if (
      !response.ok ||
      data?.success !== true ||
      !data?.boost?.id
    ) {
      return {
        success: false,
        boost: null,
        status: response.status,
        code: data?.code || null,
        message:
          data?.message ||
          "Unable to create your Boost campaign.",
      };
    }

    return {
      success: true,
      boost: data.boost,
      message:
        data.message ||
        "Boost campaign saved successfully.",
    };
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }

    return {
      success: false,
      boost: null,
      message:
        "Could not connect to Superior. Please try again.",
    };
  }
}

async function parseBoostResponse(response) {
  let data = {};
  
  try {
    data = await response.json();
  } catch {
    data = {};
  }
  
  if (!response.ok || data?.success === false) {
    const error = new Error(
      data?.message || "The Boost request failed."
    );
    
    error.status = response.status;
    error.code = data?.code || null;
    error.data = data;
    
    throw error;
  }
  
  return data;
}

export async function getBoostCampaign({
  boostToken,
  boostId,
  signal,
} = {}) {
  if (!boostToken) {
    throw new Error(
      "Your Boost session has expired. Please reopen Boost from Tribe."
    );
  }

  if (
    boostId === undefined ||
    boostId === null ||
    String(boostId).trim() === ""
  ) {
    throw new Error(
      "A valid Boost campaign ID is required."
    );
  }

  const response = await requestWithRetry(
    buildUrl(
      `/api/advertising/boost/campaigns/drafts/${encodeURIComponent(
        String(boostId).trim()
      )}`
    ),
    {
      method: "GET",
      credentials: "include",
      signal,
      headers: {
        Accept: "application/json",
        "X-Boost-Session": boostToken,
      },
    }
  );

  const result = await parseBoostResponse(response);

  console.log("[Boost API] Campaign loaded:", result);

  return result;
}

export async function updateBoostCampaign({
  boostId,
  tribePostId,
  objective,
  budget,
  audience,
  startDate,
  endDate,
  boostToken,
  signal,
}) {
  if (!boostId) {
    throw new Error("Campaign ID is required to edit a Boost.");
  }

  if (!boostToken) {
    throw new Error("Your Boost session is missing.");
  }

  const response = await fetch(
    buildUrl(
      `/api/advertising/boost/campaigns/drafts/${encodeURIComponent(
        String(boostId)
      )}`
    ),
    {
      method: "PATCH",
      credentials: "include",
      signal,
      headers: {
        "Content-Type": "application/json",
        "X-Boost-Session": boostToken,
      },
      body: JSON.stringify({
        tribe_post_id: tribePostId,
        objective,
        budget: String(budget),
        audience,
        schedule: {
          start_date: startDate,
          end_date: endDate,
        },
      }),
    }
  );

  return parseBoostResponse(response);
}

export async function confirmBoostCampaignPayment({
  boostToken,
  boostId,
  signal,
} = {}) {
  if (!boostToken) {
    throw new Error(
      "Your Boost session has expired. Please reopen Boost from Tribe."
    );
  }

  if (
    boostId === undefined ||
    boostId === null ||
    String(boostId).trim() === ""
  ) {
    throw new Error("A valid Boost campaign ID is required.");
  }

  const response = await fetch(
    buildUrl(
      `/api/advertising/boost/campaigns/drafts/${encodeURIComponent(
        String(boostId).trim()
      )}/confirm`
    ),
    {
      method: "POST",
      credentials: "include",
      signal,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Boost-Session": boostToken,
      },
      body: JSON.stringify({}),
    }
  );

  const result = await parseBoostResponse(response);

  console.log("payment response", result);
  
  return result;
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}
import advertiserApi from "./advertiserApi";

const ADMIN_PREFIX =
  "/api/advertising/admin/requests";

const ADVERTISER_MEDIA_PREFIX =
  "/api/advertising/media";

const ADVERTISER_CAMPAIGN_PREFIX =
  "/api/advertising/requests";

const ADMIN_LIBRARY_URL =
  "/api/advertising/admin/requests/media/library";

const ADVERTISER_LIBRARY_URL =
  "/api/advertising/media";

function getMediaBase(requestId, mode) {
  if (mode === "admin") {
    return `${ADMIN_PREFIX}/${requestId}/campaign/media`;
  }

  return `${ADVERTISER_MEDIA_PREFIX}/${requestId}/media`;
}

const advertisingMediaApi = {
  // List media available to a specific campaign/request.
  list(
    requestId,
    apiClient = advertiserApi,
    mode = "advertiser"
  ) {
    return apiClient.get(
      getMediaBase(requestId, mode)
    );
  },

  // List the complete media library.
  library(
    apiClient = advertiserApi,
    mode = "advertiser",
    params = {}
  ) {
    const url =
      mode === "admin"
        ? ADMIN_LIBRARY_URL
        : ADVERTISER_LIBRARY_URL;

    return apiClient.get(url, { params });
  },

  // Initialize an upload.
  initialize(
    requestId,
    file,
    apiClient = advertiserApi,
    mode = "advertiser"
  ) {
    const url =
      mode === "admin"
        ? `${getMediaBase(requestId, mode)}/upload/initialize`
        : `${ADVERTISER_MEDIA_PREFIX}/${requestId}/media/initialize`;

    return apiClient.post(url, {
      name: file.name,
      content_type: file.type,
      size: file.size,
    });
  },

  // Complete an upload.
  complete(
    requestId,
    mediaId,
    parts = null,
    apiClient = advertiserApi,
    mode = "advertiser"
  ) {
    const url =
      mode === "admin"
        ? `${getMediaBase(requestId, mode)}/upload/${mediaId}/complete`
        : `${ADVERTISER_MEDIA_PREFIX}/${requestId}/media/${mediaId}/complete`;

    return apiClient.post(
      url,
      parts ? { parts } : {}
    );
  },

  // Attach existing media to a campaign.
  attachToCampaign(
    requestId,
    mediaIds,
    apiClient = advertiserApi,
    mode = "advertiser"
  ) {
    const url =
      mode === "admin"
        ? `${ADMIN_PREFIX}/${requestId}/campaign/media`
        : `${ADVERTISER_CAMPAIGN_PREFIX}/${requestId}/campaign/media`;

    return apiClient.post(url, {
      media_ids: Array.isArray(mediaIds)
        ? mediaIds
        : [mediaIds],
    });
  },

  // Detach media without deleting the underlying file.
  detachFromCampaign(
    requestId,
    mediaId,
    apiClient = advertiserApi,
    mode = "advertiser"
  ) {
    const url =
      mode === "admin"
        ? `${ADMIN_PREFIX}/${requestId}/campaign/media/${mediaId}`
        : `${ADVERTISER_CAMPAIGN_PREFIX}/${requestId}/campaign/media/${mediaId}`;

    return apiClient.delete(url);
  },

  // Retrieve media currently selected for a campaign.
  selected(
    requestId,
    apiClient = advertiserApi,
    mode = "advertiser"
  ) {
    const url =
      mode === "admin"
        ? `${ADMIN_PREFIX}/${requestId}/campaign/selected-media`
        : `${ADVERTISER_CAMPAIGN_PREFIX}/${requestId}/campaign/media`;

    return apiClient.get(url);
  },

  // Delete media from the advertiser library.
  remove(
    mediaId,
    apiClient = advertiserApi,
    mode = "advertiser"
  ) {
    if (mode === "admin") {
      throw new Error(
        "Admin media must be detached from its campaign. Admin deletion is not configured."
      );
    }

    return apiClient.delete(
      `${ADVERTISER_MEDIA_PREFIX}/${mediaId}`
    );
  },

  // Process uploaded advertiser media.
  process(
    requestId,
    mediaId,
    apiClient = advertiserApi,
    mode = "advertiser"
  ) {
    if (mode === "admin") {
      throw new Error(
        "Admin media processing occurs during upload completion."
      );
    }

    return apiClient.post(
      `${ADVERTISER_MEDIA_PREFIX}/${requestId}/media/${mediaId}/process`
    );
  },
};

export default advertisingMediaApi;
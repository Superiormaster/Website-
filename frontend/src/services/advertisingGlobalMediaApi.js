import advertiserApi from "./advertiserApi";

const advertisingGlobalMediaApi = {
  list: async (params = {}) => {
    const response = await advertiserApi.get(
      "/api/advertising/media",
      {
        params,
      }
    );

    return response.data;
  },

  initialize: async ({
    name,
    contentType,
    size,
  }) => {
    const response = await advertiserApi.post(
      "/api/advertising/media/initialize",
      {
        name,
        content_type: contentType,
        size,
      }
    );

    return response.data;
  },

  complete: async (
    mediaId,
    parts = []
  ) => {
    const response = await advertiserApi.post(
      `/api/advertising/media/${encodeURIComponent(
        mediaId
      )}/complete`,
      {
        parts,
      }
    );

    return response.data;
  },

  process: async (mediaId) => {
    const response = await advertiserApi.post(
      `/api/advertising/media/${encodeURIComponent(
        mediaId
      )}/process`
    );

    return response.data;
  },

  rename: async (
    mediaId,
    name
  ) => {
    const response = await advertiserApi.patch(
      `/api/advertising/media/${encodeURIComponent(
        mediaId
      )}/rename`,
      {
        name,
      }
    );

    return response.data;
  },

  remove: async (mediaId) => {
    const response = await advertiserApi.delete(
      `/api/advertising/media/${encodeURIComponent(
        mediaId
      )}`
    );

    return response.data;
  },

  // Keep these for your existing campaign/request
  // media functionality.

  requestList: async (requestId) => {
    const response = await advertiserApi.get(
      `/api/advertising/media/${requestId}/media`
    );

    return response.data;
  },

  requestRemove: async (
    mediaId
  ) => {
    const response = await advertiserApi.delete(
      `/api/advertising/media/${mediaId}`
    );

    return response.data;
  },

  requestProcess: async (
    requestId,
    mediaId
  ) => {
    const response = await advertiserApi.post(
      `/api/advertising/media/${requestId}/media/${mediaId}/process`
    );

    return response.data;
  },
};

export default advertisingGlobalMediaApi;
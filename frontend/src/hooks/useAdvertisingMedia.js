import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import advertisingMediaApi from "../services/advertisingMediaApi";
import advertiserApi from "../services/advertiserApi";

const MAX_FILE_SIZE =
  100 * 1024 * 1024;

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

export default function useAdvertisingMedia(
  requestId,
  {
    apiClient = advertiserApi,
    mode = "advertiser",
  } = {}
) {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] =
    useState(true);

  const [uploading, setUploading] =
    useState(false);

  const [uploadProgress, setUploadProgress] =
    useState({});

  const [processingIds, setProcessingIds] =
    useState([]);

  const [error, setError] =
    useState("");

  const processingRef =
    useRef(new Set());

  const loadMedia = useCallback(async () => {
    if (!requestId) {
      setMedia([]);
      setLoading(false);
      return [];
    }
  
    try {
      setError("");
  
      console.log("[AdvertisingMedia] API client:", {
        hasClient: Boolean(apiClient),
        hasGetMethod: typeof apiClient?.get === "function",
      });
  
      const response = await advertisingMediaApi.list(
        requestId,
        apiClient,
        mode,
      );
  
      const data = response.data;
  
      if (!data.success) {
        throw new Error(
          data.error || "Unable to load advertising media."
        );
      }
  
      const items = data.media || [];
  
      setMedia(items);
  
      return items;
    } catch (err) {
      console.error(
        "[AdvertisingMedia] Failed to load media:",
        err.response?.status,
        err.response?.data || err
      );
  
      setError(
        err?.response?.data?.error ||
          err?.message ||
          "Unable to load advertising media."
      );
  
      return [];
    } finally {
      setLoading(false);
    }
  }, [requestId, apiClient, mode]);

  const processMedia =
    useCallback(
      async (item) => {
        if (!requestId || !item?.id) {
          return null;
        }

        const mediaId =
          item.id;

        if (
          processingRef.current.has(
            mediaId
          )
        ) {
          return null;
        }

        processingRef.current.add(
          mediaId
        );

        setProcessingIds(
          previous =>
            previous.includes(mediaId)
              ? previous
              : [
                  ...previous,
                  mediaId,
                ]
        );

        try {
          const response =
            await advertisingMediaApi.process(
              requestId,
              mediaId,
              apiClient,
              mode,
            );

          const data =
            response.data;

          if (!data.success) {
            throw new Error(
              data.error ||
                "Unable to process advertising media."
            );
          }

          if (data.media) {
            setMedia(
              previous =>
                previous.map(
                  existing =>
                    existing.id === mediaId
                      ? data.media
                      : existing
                )
            );
          }

          return data.media || null;

        } catch (err) {
          console.error(
            `Failed to process media ${mediaId}:`,
            err
          );

          setError(
            err?.response?.data?.error ||
              err?.message ||
              "Unable to process advertising media."
          );

          throw err;

        } finally {
          processingRef.current.delete(
            mediaId
          );

          setProcessingIds(
            previous =>
              previous.filter(
                id => id !== mediaId
              )
          );
        }
      },
      [requestId, apiClient, mode]
    );

  const processPendingMedia =
    useCallback(
      async (items) => {
        if (
          !requestId ||
          !Array.isArray(items) ||
          !items.length
        ) {
          return;
        }

        const pending =
          items.filter(
            item =>
              (
                item.status ===
                  "uploaded" ||
                item.status ===
                  "failed"
              ) &&
              !processingRef.current.has(
                item.id
              )
          );

        if (!pending.length) {
          return;
        }

        for (const item of pending) {
          try {
            await processMedia(
              item
            );
          } catch {
            /*
             * One failed item should not prevent
             * the remaining media from processing.
             */
          }
        }

        await loadMedia();
      },
      [
        requestId,
        processMedia,
        loadMedia,
      ]
    );

  useEffect(() => {
    let cancelled = false;
  
    const initialize = async () => {
      console.log(
        "[AdvertisingMedia] Loading media for request:",
        requestId
      );
  
      const items = await loadMedia();
  
      console.log(
        "[AdvertisingMedia] Loaded media:",
        items
      );
  
      if (cancelled) {
        return;
      }
  
      console.log(
        "[AdvertisingMedia] Checking pending media..."
      );
  
      await processPendingMedia(items);
    };
  
    initialize();
  
    return () => {
      cancelled = true;
    };
  }, [
    loadMedia,
    processPendingMedia,
    requestId,
  ]);

  const uploadDirect = async (
    uploadUrl,
    file,
    mediaId
  ) => {
    setUploadProgress(
      previous => ({
        ...previous,
        [mediaId]: 0,
      })
    );

    try {
      const response =
        await fetch(
          uploadUrl,
          {
            method: "PUT",
            headers: {
              "Content-Type":
                file.type,
            },
            body: file,
          }
        );

      if (!response.ok) {
        let responseText = "";

        try {
          responseText =
            await response.text();
        } catch {
          // Ignore response parsing errors.
        }

        throw new Error(
          `R2 upload failed for ${file.name}: ${response.status} ${response.statusText}${
            responseText
              ? ` - ${responseText}`
              : ""
          }`
        );
      }

      setUploadProgress(
        previous => ({
          ...previous,
          [mediaId]: 100,
        })
      );

    } catch (error) {
      console.error(
        "[R2] Direct upload failed:",
        error
      );

      throw error;
    }
  };

  const uploadMultipart = async (
    upload,
    file,
    mediaId
  ) => {
    const parts =
      upload.parts || [];

    const partSize =
      upload.part_size;

    if (
      !parts.length ||
      !partSize
    ) {
      throw new Error(
        "Invalid multipart upload information."
      );
    }

    const completedParts =
      [];

    for (
      let index = 0;
      index < parts.length;
      index++
    ) {
      const part =
        parts[index];

      const start =
        index * partSize;

      const end =
        Math.min(
          start + partSize,
          file.size
        );

      const chunk =
        file.slice(
          start,
          end
        );

      const response =
        await fetch(
          part.upload_url,
          {
            method: "PUT",
            body: chunk,
          }
        );

      if (!response.ok) {
        const body =
          await response.text();

        throw new Error(
          `Failed to upload part ${part.part_number}: ${response.status} ${body}`
        );
      }

      const etag =
        response.headers.get(
          "ETag"
        );

      if (!etag) {
        throw new Error(
          "R2 did not return an ETag for an uploaded part."
        );
      }

      completedParts.push({
        part_number:
          part.part_number,
        etag,
      });

      const progress =
        Math.round(
          (
            (index + 1) /
            parts.length
          ) * 100
        );

      setUploadProgress(
        previous => ({
          ...previous,
          [mediaId]: progress,
        })
      );
    }

    return completedParts;
  };

  const uploadFile =
    useCallback(
      async file => {
        if (!requestId) {
          throw new Error(
            "Advertising request ID is missing."
          );
        }

        if (!file) {
          throw new Error(
            "No file selected."
          );
        }

        if (file.size <= 0) {
          throw new Error(
            `${file.name} is empty.`
          );
        }

        if (
          file.size >
          MAX_FILE_SIZE
        ) {
          throw new Error(
            `${file.name} exceeds the 100 MB limit.`
          );
        }

        if (
          !ALLOWED_TYPES.has(
            file.type
          )
        ) {
          throw new Error(
            `${file.name} is not a supported advertising format.`
          );
        }

        setError("");
        setUploading(true);

        let mediaId = null;
        let r2UploadStarted =
          false;
        let r2UploadCompleted =
          false;

        try {
          const initializeResponse =
            await advertisingMediaApi.initialize(
              requestId,
              file,
              apiClient,
              mode,
            );

          const initializeData =
            initializeResponse.data;

          if (
            !initializeData.success
          ) {
            throw new Error(
              initializeData.error ||
                "Unable to initialize upload."
            );
          }

          mediaId =
            initializeData.media_id;

          const upload =
            initializeData.upload;

          if (!mediaId) {
            throw new Error(
              "Upload initialization did not return a media ID."
            );
          }

          if (!upload) {
            throw new Error(
              "Upload initialization did not return upload information."
            );
          }

          r2UploadStarted = true;

          let parts = null;

          if (
            upload.upload_mode ===
            "multipart"
          ) {
            parts =
              await uploadMultipart(
                upload,
                file,
                mediaId
              );
          } else {
            await uploadDirect(
              upload.upload_url,
              file,
              mediaId
            );
          }

          r2UploadCompleted =
            true;

          const completeResponse =
            await advertisingMediaApi.complete(
              requestId,
              mediaId,
              parts,
              apiClient,
              mode,
            );

          const completeData =
            completeResponse.data;

          if (
            !completeData.success
          ) {
            throw new Error(
              completeData.error ||
                "Unable to complete advertising upload."
            );
          }

          let processedMedia = completeData.media;

          if (mode !== "admin") {
            try {
              const processResponse =
                await advertisingMediaApi.process(
                  requestId,
                  mediaId,
                  apiClient
                );
  
              if (
                processResponse.data.success &&
                processResponse.data.media
              ) {
                processedMedia = processResponse.data.media;
              }
            } catch (processError) {
              console.error(
                "Advertising media processing failed:",
                processError
              );
  
              setError(
                processError?.response?.data?.error ||
                  processError?.message ||
                  "Media uploaded but processing failed."
              );
            }
          }

          await loadMedia();

          setUploadProgress(
            previous => {
              const next = {
                ...previous,
              };

              delete next[mediaId];

              return next;
            }
          );

          return (
            processedMedia ||
            completeData.media
          );

        } catch (err) {
          console.error(
            "Advertising media upload failed:",
            err
          );

          if (
            mediaId &&
            r2UploadStarted &&
            !r2UploadCompleted
          ) {
            try {
              await advertisingMediaApi.remove(
                mediaId,
                apiClient,
                mode,
              );
            } catch (cleanupError) {
              console.error(
                "Failed to clean up initialized advertising media:",
                cleanupError
              );
            }
          }

          setError(
            err?.response?.data?.error ||
              err?.message ||
              "Unable to upload advertising media."
          );

          throw err;

        } finally {
          setUploading(false);
        }
      },
      [
        requestId,
        loadMedia,
        apiClient,
        mode,
      ]
    );

  const uploadFiles =
    useCallback(
      async files => {
        const uploaded = [];

        for (
          const file of files
        ) {
          try {
            const result =
              await uploadFile(
                file
              );

            uploaded.push(
              result
            );
          } catch (error) {
            console.error(
              `Failed to upload ${file.name}:`,
              error
            );
          }
        }

        await loadMedia();

        return uploaded;
      },
      [
        uploadFile,
        loadMedia,
      ]
    );

  const removeMedia =
    useCallback(
      async mediaId => {
        try {
          setError("");

          await advertisingMediaApi.remove(
            mediaId,
            apiClient,
            mode,
          );

          setUploadProgress(
            previous => {
              const next = {
                ...previous,
              };

              delete next[mediaId];

              return next;
            }
          );

          processingRef.current.delete(
            mediaId
          );

          setProcessingIds(
            previous =>
              previous.filter(
                id =>
                  id !== mediaId
              )
          );

          await loadMedia();

        } catch (err) {
          setError(
            err?.response?.data?.error ||
              err?.message ||
              "Unable to delete media."
          );

          throw err;
        }
      },
      [
        requestId,
        loadMedia,
        apiClient,
        mode,
      ]
    );

  return {
    media,
    loading,
    uploading,
    uploadProgress,

    processingIds,

    isProcessing: mediaId =>
      processingIds.includes(
        mediaId
      ),

    error,
    setError,

    loadMedia,

    processMedia,
    processPendingMedia,

    uploadFile,
    uploadFiles,

    removeMedia,
  };
}
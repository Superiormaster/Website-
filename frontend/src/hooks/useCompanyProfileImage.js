import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import advertiserApi from "../services/advertiserApi";

const MAX_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function putWithProgress(uploadUrl, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    
    xhr.open("PUT", uploadUrl);
    
    xhr.setRequestHeader("Content-Type", file.type);
    
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(
          Math.min(
            99,
            Math.round((event.loaded / event.total) * 100),
          ),
        );
      }
    };
    
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(
          new Error(`Image upload failed: HTTP ${xhr.status}`),
        );
      }
    };
    
    xhr.onerror = () => {
      reject(
        new Error("Network error while uploading the image."),
      );
    };
    
    xhr.onabort = () => {
      reject(new Error("Image upload was cancelled."));
    };
    
    xhr.send(file);
  
  });
}

function uploadMultipart({
  upload,
  file,
  onProgress,
}) {
  return new Promise(async (resolve, reject) => {
    try {
      const parts = upload.parts;
    
      const partSize = Number(upload.multipart_part_size);
    
      if (
        !Array.isArray(parts) ||
        parts.length === 0 ||
        !Number.isFinite(partSize) ||
        partSize <= 0
      ) {
        throw new Error(
          "The server returned incomplete multipart upload information.",
        );
      }
    
      const completedParts = [];
      let uploadedBytes = 0;
    
      for (const part of parts) {
        const partNumber = Number(part.part_number);
        const uploadUrl = part.upload_url;
    
        if (
          !Number.isInteger(partNumber) ||
          partNumber < 1 ||
          !uploadUrl
        ) {
          throw new Error(
            "The server returned an invalid multipart upload part.",
          );
        }
    
        const start = (partNumber - 1) * partSize;
        const end = Math.min(start + partSize, file.size);
    
        if (start >= file.size) {
          throw new Error(
            "The server returned an invalid multipart part range.",
          );
        }
    
        const chunk = file.slice(start, end);
    
        const etag = await new Promise((resolvePart, rejectPart) => {
          const xhr = new XMLHttpRequest();
    
          xhr.open("PUT", uploadUrl);
          xhr.setRequestHeader("Content-Type", file.type);
    
          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
              const currentPartBytes = Math.min(
                event.loaded,
                chunk.size,
              );
    
              const percentage = Math.round(
                ((uploadedBytes + currentPartBytes) / file.size) * 100,
              );
    
              onProgress(Math.min(99, percentage));
            }
          };
    
          xhr.onload = () => {
            if (xhr.status < 200 || xhr.status >= 300) {
              rejectPart(
                new Error(
                  `Image part ${partNumber} failed: HTTP ${xhr.status}`,
                ),
              );
              return;
            }
    
            const responseEtag = xhr.getResponseHeader("ETag");
    
            if (!responseEtag) {
              rejectPart(
                new Error(
                  "The upload response did not include an ETag. Check your R2 CORS configuration.",
                ),
              );
              return;
            }
    
            resolvePart(responseEtag);
          };
    
          xhr.onerror = () => {
            rejectPart(
              new Error(
                `Network error while uploading image part ${partNumber}.`,
              ),
            );
          };
    
          xhr.onabort = () => {
            rejectPart(
              new Error(
                `Image part ${partNumber} upload was cancelled.`,
              ),
            );
          };
    
          xhr.send(chunk);
        });
    
        completedParts.push({
          part_number: partNumber,
          etag,
        });
    
        uploadedBytes += chunk.size;
    
        onProgress(
          Math.min(99, Math.round((uploadedBytes / file.size) * 100)),
        );
      }
    
      resolve(completedParts);
    } catch (error) {
      reject(error);
    }
  
  });
}

export default function useCompanyProfileImage(initialImage = "") {
  const [imageUrl, setImageUrlState] = useState(initialImage);
  const [previewUrl, setPreviewUrl] = useState(initialImage);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  
  const objectUrlRef = useRef(null);
  const savedImageRef = useRef(initialImage);
  const mountedRef = useRef(true);
  const operationRef = useRef(false);
  
  const clearPreview = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);
  
  const setImageUrl = useCallback(
    (url) => {
      const nextUrl = url || "";
      
        savedImageRef.current = nextUrl;
        setImageUrlState(nextUrl);
      
        // Do not replace a local preview during an active upload.
        if (!operationRef.current) {
          clearPreview();
          setPreviewUrl(nextUrl);
        }
      },
      [clearPreview],
    );

  useEffect(() => {
    mountedRef.current = true;
    
    return () => {
      mountedRef.current = false;
      clearPreview();
    };
  
  }, [clearPreview]);
  
  const uploadImage = useCallback(
    async (file) => {
      if (operationRef.current) {
        throw new Error("An image upload is already in progress.");
      }
    
      setError("");
    
      if (!file) {
        const message = "Please select an image.";
        setError(message);
        throw new Error(message);
      }
    
      if (!ALLOWED_TYPES.has(file.type)) {
        const message = "Choose a JPEG, PNG, or WebP image.";
        setError(message);
        throw new Error(message);
      }
    
      if (file.size <= 0 || file.size > MAX_SIZE) {
        const message =
          "The image must be smaller than or equal to 5 MB.";
        setError(message);
        throw new Error(message);
      }
    
      operationRef.current = true;
    
      // Capture the existing saved image so failed replacements
      // can restore it without losing the previous logo.
      const previousImage = savedImageRef.current;
    
      clearPreview();
    
      const localPreview = URL.createObjectURL(file);
      objectUrlRef.current = localPreview;
    
      // Immediate local preview: no server round-trip required.
      setPreviewUrl(localPreview);
      setProgress(0);
      setUploading(true);
    
      try {
        const initializeResponse = await advertiserApi.post(
          "/api/advertising/auth/company/profile-image/initialize",
          {
            content_type: file.type,
            size: file.size,
          },
        );
    
        const initializeData = initializeResponse.data;
    
        if (
          !initializeData?.success ||
          !initializeData.upload_id ||
          !initializeData.upload
        ) {
          throw new Error(
            initializeData?.error ||
              "Unable to initialize image upload.",
          );
        }
    
        const { upload_id, upload } = initializeData;
    
        let completedParts = null;
    
        if (upload.upload_mode === "multipart") {
          completedParts = await uploadMultipart({
            upload,
            file,
            onProgress: (value) => {
              if (mountedRef.current) setProgress(value);
            },
          });
        } else {
          if (!upload.upload_url) {
            throw new Error("The upload URL is missing.");
          }
    
          await putWithProgress(
            upload.upload_url,
            file,
            (value) => {
              if (mountedRef.current) setProgress(value);
            },
          );
        }
    
        const completePayload = { upload_id };
    
        if (completedParts) {
          completePayload.parts = completedParts;
        }
    
        const completeResponse = await advertiserApi.post(
          "/api/advertising/auth/company/profile-image/complete",
          completePayload,
        );
    
        const completeData = completeResponse.data;
    
        if (
          !completeData?.success ||
          !completeData.profile_image_url
        ) {
          throw new Error(
            completeData?.error ||
              "Unable to save company profile image.",
          );
        }
    
        const finalUrl = completeData.profile_image_url;
    
        savedImageRef.current = finalUrl;
    
        if (mountedRef.current) {
          setImageUrlState(finalUrl);
          setPreviewUrl(finalUrl);
          setProgress(100);
        }
    
        clearPreview();
    
        return finalUrl;
      } catch (err) {
        const message =
          err.response?.data?.error ||
          err.message ||
          "Unable to upload company profile image.";
    
        if (mountedRef.current) {
          setError(message);
          setImageUrlState(previousImage);
    
          // Keep the selected local image visible after a failed
          // upload so the user can retry without selecting it again.
          setPreviewUrl(objectUrlRef.current || previousImage);
          setProgress(0);
        }
    
        throw err;
      } finally {
        operationRef.current = false;
    
        if (mountedRef.current) {
          setUploading(false);
        }
      }
    },
    [clearPreview],
  
  );
  
  const removeImage = useCallback(async () => {
    if (operationRef.current) {
      throw new Error(
        "Wait for the current image operation to finish.",
      );
    }
    
    operationRef.current = true;
    setError("");
    
    try {
      await advertiserApi.delete(
        "/api/advertising/auth/company/profile-image",
      );
    
      savedImageRef.current = "";
    
      clearPreview();
    
      if (mountedRef.current) {
        setImageUrlState("");
        setPreviewUrl("");
        setProgress(0);
      }
    } catch (err) {
      const message =
        err.response?.data?.error ||
        "Unable to remove company profile image.";
    
      if (mountedRef.current) {
        setError(message);
      }
    
      throw err;
    } finally {
      operationRef.current = false;
    }
  
  }, [clearPreview]);
  
  return {
    imageUrl,
    previewUrl,
    progress,
    uploading,
    error,
    uploadImage,
    removeImage,
    setImageUrl,
  };
}
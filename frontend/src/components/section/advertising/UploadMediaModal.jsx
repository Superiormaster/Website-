import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FileImage,
  FileVideo,
  Loader2,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import advertisingGlobalMediaApi from "../../../services/advertisingGlobalMediaApi";


const MAX_SIZE = 100 * 1024 * 1024;

const formatSize = (bytes) => {
  if (!bytes || bytes <= 0) {
    return "0 B";
  }

  const units = [
    "B",
    "KB",
    "MB",
    "GB",
  ];

  const index = Math.min(
    Math.floor(
      Math.log(bytes) /
        Math.log(1024)
    ),
    units.length - 1
  );

  return `${(
    bytes /
    1024 ** index
  ).toFixed(
    index ? 1 : 0
  )} ${units[index]}`;
};


const getFileType = (file) => {
  if (
    file.type.startsWith(
      "image/"
    )
  ) {
    return "image";
  }

  if (
    file.type.startsWith(
      "video/"
    )
  ) {
    return "video";
  }

  return null;
};


const createUploadItem = (
  file
) => ({
  id:
    `${file.name}-${file.size}-${file.lastModified}`,
  file,
  name: file.name.replace(
    /\.[^/.]+$/,
    ""
  ),
  type: getFileType(file),
  status: "queued",
  progress: 0,
  media: null,
  error: "",
});


export default function UploadMediaModal({
  open,
  type = "image",
  onClose,
  onComplete,
}) {
  const [
    items,
    setItems,
  ] = useState([]);

  const [
    dragging,
    setDragging,
  ] = useState(false);

  const [
    uploading,
    setUploading,
  ] = useState(false);

  const [
    globalError,
    setGlobalError,
  ] = useState("");

  useEffect(() => {
    if (!open) {
      setItems([]);
      setUploading(false);
      setGlobalError("");
    }
  }, [open]);

  const allowedMimeTypes = useMemo(() => {
    if (type === "video") {
      return [
        "video/mp4",
        "video/webm",
        "video/quicktime",
      ];
    }
  
    if (type === "all") {
      return [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        "video/mp4",
        "video/webm",
        "video/quicktime",
      ];
    }
  
    return [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];
  }, [type]);


  if (!open) {
    return null;
  }


  const addFiles = (
    incomingFiles
  ) => {
    const files =
      Array.from(
        incomingFiles || []
      );

    if (!files.length) {
      return;
    }

    const newItems = [];

    for (const file of files) {
      if (
        !allowedMimeTypes.includes(
          file.type
        )
      ) {
        setGlobalError(
          `${file.name} is not a supported ${type} file.`
        );

        continue;
      }

      if (file.size > MAX_SIZE) {
        setGlobalError(
          `${file.name} exceeds the 100 MB upload limit.`
        );

        continue;
      }

      newItems.push(
        createUploadItem(file)
      );
    }

    if (newItems.length) {
      setGlobalError("");

      setItems((current) => [
        ...current,
        ...newItems,
      ]);
    }
  };


  const handleInputChange = (
    event
  ) => {
    addFiles(
      event.target.files
    );

    event.target.value = "";
  };


  const handleDrop = (
    event
  ) => {
    event.preventDefault();

    setDragging(false);

    addFiles(
      event.dataTransfer.files
    );
  };


  const removeItem = (
    id
  ) => {
    if (uploading) {
      return;
    }

    setItems((current) =>
      current.filter(
        (item) =>
          item.id !== id
      )
    );
  };


  const updateName = (
    id,
    name
  ) => {
    setItems((current) =>
      current.map(
        (item) =>
          item.id === id
            ? {
                ...item,
                name,
              }
            : item
      )
    );
  };


  const updateItem = (
    id,
    updates
  ) => {
    setItems((current) =>
      current.map(
        (item) =>
          item.id === id
            ? {
                ...item,
                ...updates,
              }
            : item
      )
    );
  };


  const uploadSingleItem =
    async (item) => {
      try {
        updateItem(
          item.id,
          {
            status:
              "initializing",
            progress: 0,
            error: "",
          }
        );

        if (
          !item.name.trim()
        ) {
          throw new Error(
            "Media name is required."
          );
        }

        /*
         * Create the database media
         * record and obtain the R2
         * upload instructions.
         */
        const initialized =
          await advertisingGlobalMediaApi.initialize(
            {
              name:
                item.name.trim(),
              contentType:
                item.file.type,
              size:
                item.file.size,
            }
          );

        const media =
          initialized?.media;

        const upload =
          initialized?.upload;

        if (!media) {
          throw new Error(
            "Media initialization did not return a media record."
          );
        }

        updateItem(
          item.id,
          {
            media,
            status:
              "uploading",
            progress: 5,
          }
        );


        /*
         * Single PUT upload.
         *
         * Your existing R2 initialization
         * should return upload_url for
         * direct browser upload.
         */
        const uploadUrl =
          upload?.upload_url ||
          upload?.url;

        if (!uploadUrl) {
          throw new Error(
            "Upload URL was not returned by the server."
          );
        }


        await uploadWithProgress(
          uploadUrl,
          item.file,
          (progress) => {
            updateItem(
              item.id,
              {
                progress:
                  Math.max(
                    5,
                    Math.min(
                      progress,
                      95
                    )
                  ),
              }
            );
          }
        );


        updateItem(
          item.id,
          {
            status:
              "processing",
            progress: 97,
          }
        );


        /*
         * Complete the upload.
         *
         * For single-part uploads
         * there are no multipart parts.
         */
        const completed =
          await advertisingGlobalMediaApi.complete(
            media.media_id,
            []
          );


        const processedMedia =
          completed?.media ||
          media;


        const isApproved =
          processedMedia
            ?.moderation_status ===
          "approved";

        const isRejected =
          processedMedia
            ?.moderation_status ===
          "rejected";


        if (isRejected) {
          updateItem(
            item.id,
            {
              media:
                processedMedia,
              status:
                "rejected",
              progress: 100,
              error:
                processedMedia
                  ?.moderation_reason ||
                "Media was rejected during moderation.",
            }
          );

          return;
        }


        if (
          processedMedia?.status ===
            "ready" &&
          isApproved
        ) {
          updateItem(
            item.id,
            {
              media:
                processedMedia,
              status:
                "ready",
              progress: 100,
            }
          );

          return;
        }


        updateItem(
          item.id,
          {
            media:
              processedMedia,
            status:
              "processing",
            progress: 100,
          }
        );

      } catch (error) {
        console.error(
          "Media upload failed:",
          error
        );

        updateItem(
          item.id,
          {
            status:
              "failed",
            error:
              error.response
                ?.data?.error ||
              error.message ||
              "Unable to upload media.",
          }
        );
      }
    };


  const handleUpload = async () => {
    if (
      uploading ||
      !items.length
    ) {
      return;
    }

    const invalidName =
      items.find(
        (item) =>
          !item.name.trim()
      );

    if (invalidName) {
      setGlobalError(
        `Enter a name for ${invalidName.file.name}.`
      );

      return;
    }

    setGlobalError("");
    setUploading(true);

    /*
     * Sequential upload is deliberate.
     *
     * It prevents a phone/browser from
     * opening too many large R2 uploads
     * simultaneously.
     */
    for (const item of items) {
      if (
        item.status === "ready"
      ) {
        continue;
      }

      await uploadSingleItem(
        item
      );
    }

    setUploading(false);

    if (onComplete) {
      onComplete();
    }
  };


  const retryItem = async (
    item
  ) => {
    if (!item.media?.media_id) {
      return;
    }

    updateItem(
      item.id,
      {
        status:
          "processing",
        progress: 0,
        error: "",
      }
    );

    try {
      const response =
        await advertisingGlobalMediaApi.process(
          item.media.media_id
        );

      const media =
        response?.media;

      if (!media) {
        throw new Error(
          "Processing response did not contain media."
        );
      }

      if (
        media.moderation_status ===
        "rejected"
      ) {
        updateItem(
          item.id,
          {
            media,
            status:
              "rejected",
            progress: 100,
            error:
              media.moderation_reason ||
              "Media was rejected.",
          }
        );

        return;
      }

      if (
        media.status === "ready"
      ) {
        updateItem(
          item.id,
          {
            media,
            status:
              "ready",
            progress: 100,
            error: "",
          }
        );

        return;
      }

      updateItem(
        item.id,
        {
          media,
          status:
            "processing",
          progress: 100,
        }
      );

    } catch (error) {
      updateItem(
        item.id,
        {
          status:
            "failed",
          error:
            error.response
              ?.data?.error ||
            error.message ||
            "Unable to process media.",
        }
      );
    }
  };


  const readyCount =
    items.filter(
      (item) =>
        item.status ===
        "ready"
    ).length;

  const rejectedCount =
    items.filter(
      (item) =>
        item.status ===
        "rejected"
    ).length;

  const failedCount =
    items.filter(
      (item) =>
        item.status ===
        "failed"
    ).length;


  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">

      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-gray-900"
        onClick={(event) =>
          event.stopPropagation()
        }
      >

        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5 dark:border-gray-800">

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Creative library
            </p>

            <h2 className="mt-1 text-xl font-black text-gray-900 dark:text-white">
              Upload{" "}
              {type === "all"
                ? "images & videos"
                : type === "video"
                  ? "videos"
                  : "images"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Upload, process and moderate your creatives.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="rounded-xl p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-gray-800 dark:hover:text-white"
          >
            <X size={20} />
          </button>

        </div>


        {/* BODY */}

        <div className="flex-1 overflow-y-auto p-6">

          {globalError && (
            <div className="mb-5 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/40 dark:bg-red-950/20">

              <AlertTriangle
                size={19}
                className="mt-0.5 shrink-0 text-red-600"
              />

              <p className="text-sm text-red-700 dark:text-red-300">
                {globalError}
              </p>

            </div>
          )}


          {/* DROPZONE */}

          {!uploading && (
            <label
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() =>
                setDragging(false)
              }
              onDrop={
                handleDrop
              }
              className={`mb-6 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                dragging
                  ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/20"
                  : "border-gray-300 hover:border-indigo-400 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/50"
              }`}
            >

              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
                <Upload size={23} />
              </div>

              <p className="font-bold text-gray-900 dark:text-white">
                Drop files here or click to browse
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Maximum 100 MB per file
              </p>

              <input
                type="file"
                multiple
                accept={allowedMimeTypes.join(
                  ","
                )}
                className="hidden"
                onChange={
                  handleInputChange
                }
              />

            </label>
          )}


          {/* FILES */}

          {items.length > 0 && (
            <div className="space-y-3">

              {items.map(
                (item) => (
                  <UploadItem
                    key={item.id}
                    item={item}
                    uploading={
                      uploading
                    }
                    onRemove={() =>
                      removeItem(
                        item.id
                      )
                    }
                    onNameChange={(
                      name
                    ) =>
                      updateName(
                        item.id,
                        name
                      )
                    }
                    onRetry={() =>
                      retryItem(
                        item
                      )
                    }
                  />
                )
              )}

            </div>
          )}


          {/* SUMMARY */}

          {items.length > 0 && (
            <div className="mt-5 grid grid-cols-3 gap-3">

              <Summary
                label="Ready"
                value={
                  readyCount
                }
                icon={
                  CheckCircle2
                }
              />

              <Summary
                label="Rejected"
                value={
                  rejectedCount
                }
                icon={
                  ShieldCheck
                }
              />

              <Summary
                label="Failed"
                value={
                  failedCount
                }
                icon={
                  AlertTriangle
                }
              />

            </div>
          )}

        </div>


        {/* FOOTER */}

        <div className="flex flex-col-reverse gap-3 border-t border-gray-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">

          <p className="text-xs text-gray-500">
            {items.length
              ? `${readyCount} of ${items.length} ready`
              : "No files selected"}
          </p>

          <div className="flex gap-3">

            <button
              type="button"
              disabled={uploading}
              onClick={onClose}
              className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              {readyCount ===
                items.length &&
              items.length
                ? "Close"
                : "Cancel"}
            </button>

            {items.length > 0 &&
              readyCount !==
                items.length && (
                <button
                  type="button"
                  disabled={
                    uploading
                  }
                  onClick={
                    handleUpload
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >

                  {uploading ? (
                    <>
                      <Loader2
                        size={17}
                        className="animate-spin"
                      />

                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload
                        size={17}
                      />

                      Upload & moderate
                    </>
                  )}

                </button>
              )}

          </div>

        </div>

      </div>
    </div>
  );
}


function UploadItem({
  item,
  uploading,
  onRemove,
  onNameChange,
  onRetry,
}) {
  const isVideo =
    item.type === "video";

  const Icon = isVideo
    ? FileVideo
    : FileImage;


  const statusLabel = {
    queued: "Waiting",
    initializing:
      "Preparing upload",
    uploading:
      "Uploading",
    processing:
      "Processing & moderating",
    ready:
      "Approved",
    rejected:
      "Rejected",
    failed:
      "Failed",
  }[item.status];


  const statusClass = {
    queued:
      "text-gray-500",
    initializing:
      "text-indigo-600",
    uploading:
      "text-indigo-600",
    processing:
      "text-amber-600",
    ready:
      "text-emerald-600",
    rejected:
      "text-red-600",
    failed:
      "text-red-600",
  }[item.status];


  return (
    <div className="rounded-2xl border border-gray-200 p-4 dark:border-gray-800">

      <div className="flex gap-3">

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-500 dark:bg-gray-800">
          {item.status ===
          "processing" ? (
            <Loader2
              size={20}
              className="animate-spin"
            />
          ) : item.status ===
            "ready" ? (
            <CheckCircle2
              size={20}
              className="text-emerald-600"
            />
          ) : item.status ===
            "rejected" ||
            item.status ===
              "failed" ? (
            <AlertTriangle
              size={20}
              className="text-red-600"
            />
          ) : (
            <Icon size={20} />
          )}
        </div>


        <div className="min-w-0 flex-1">

          {!uploading ? (
            <input
              value={
                item.name
              }
              onChange={(event) =>
                onNameChange(
                  event.target.value
                )
              }
              className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-semibold outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            />
          ) : (
            <p className="truncate text-sm font-bold text-gray-900 dark:text-white">
              {item.name}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">

            <span className="text-gray-500">
              {formatSize(
                item.file.size
              )}
            </span>

            <span
              className={`font-bold ${statusClass}`}
            >
              {statusLabel}
            </span>

          </div>

        </div>


        {!uploading &&
          item.status !==
            "ready" && (
            <button
              type="button"
              onClick={onRemove}
              className="self-start rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/20"
            >
              <X size={17} />
            </button>
          )}

      </div>


      {/* PROGRESS */}

      {(item.status ===
        "uploading" ||
        item.status ===
          "initializing" ||
        item.status ===
          "processing") && (
        <div className="mt-4">

          <div className="mb-1 flex items-center justify-between text-[11px] text-gray-500">
            <span>
              {item.status ===
              "processing"
                ? "Processing and moderation..."
                : "Upload progress"}
            </span>

            <span>
              {item.progress}%
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{
                width: `${item.progress}%`,
              }}
            />
          </div>

        </div>
      )}


      {/* ERROR */}

      {item.error && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 dark:bg-red-950/20">

          <AlertTriangle
            size={15}
            className="mt-0.5 shrink-0 text-red-600"
          />

          <div className="flex-1">

            <p className="text-xs text-red-700 dark:text-red-300">
              {item.error}
            </p>

            {(item.status ===
              "failed" ||
              item.status ===
                "rejected") &&
              item.media?.media_id && (
                <button
                  type="button"
                  onClick={
                    onRetry
                  }
                  className="mt-2 text-xs font-bold text-indigo-600 hover:text-indigo-700"
                >
                  Retry processing
                </button>
              )}

          </div>

        </div>
      )}

    </div>
  );
}


function Summary({
  label,
  value,
  icon: Icon,
}) {
  return (
    <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/60">

      <div className="flex items-center gap-2">

        <Icon
          size={15}
          className="text-gray-500"
        />

        <span className="text-xs text-gray-500">
          {label}
        </span>

      </div>

      <p className="mt-1 text-lg font-black text-gray-900 dark:text-white">
        {value}
      </p>

    </div>
  );
}


function uploadWithProgress(
  url,
  file,
  onProgress
) {
  return new Promise(
    (resolve, reject) => {
      const xhr =
        new XMLHttpRequest();

      xhr.open(
        "PUT",
        url,
        true
      );

      xhr.setRequestHeader(
        "Content-Type",
        file.type
      );

      xhr.upload.onprogress =
        (event) => {
          if (
            event.lengthComputable
          ) {
            const percent =
              Math.round(
                (event.loaded /
                  event.total) *
                  100
              );

            onProgress(
              percent
            );
          }
        };

      xhr.onload = () => {
        if (
          xhr.status >= 200 &&
          xhr.status < 300
        ) {
          resolve();
        } else {
          reject(
            new Error(
              `Storage upload failed with status ${xhr.status}.`
            )
          );
        }
      };

      xhr.onerror = () => {
        reject(
          new Error(
            "Network error while uploading the file."
          )
        );
      };

      xhr.onabort = () => {
        reject(
          new Error(
            "Upload was cancelled."
          )
        );
      };

      xhr.send(file);
    }
  );
}
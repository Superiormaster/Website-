import {
  useRef, useState, useEffect
} from "react";

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
  Video,
  XCircle,
  Library,
} from "lucide-react";
import advertisingMediaApi from "../../../services/advertisingMediaApi";

import MediaPickerModal from "./MediaPickerModal";
import useAdvertisingMedia from "../../../hooks/useAdvertisingMedia";
import CreativePlacementPreview from "./CreativePlacementPreview";


function formatBytes(bytes) {

  if (!bytes) {
    return "0 B";
  }

  const units = [
    "B",
    "KB",
    "MB",
    "GB",
  ];

  const index =
    Math.floor(
      Math.log(bytes) /
      Math.log(1024)
    );

  return (
    `${(
      bytes /
      Math.pow(
        1024,
        index
      )
    ).toFixed(
      index === 0
        ? 0
        : 1
    )} ${units[index]}`
  );
}


function StatusBadge({
  status,
}) {

  if (
    status === "approved"
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Approved
      </span>
    );
  }

  if (
    status === "rejected"
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-400">
        <XCircle className="h-3.5 w-3.5" />
        Rejected
      </span>
    );
  }
  
  if (status === "initialized") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-500/10 px-3 py-1.5 text-xs font-bold text-gray-400">
        <Clock3 className="h-3.5 w-3.5" />
        Uploading
      </span>
    );
  }

  if (
    status === "review_required"
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-400">
        <Clock3 className="h-3.5 w-3.5" />
        Manual review
      </span>
    );
  }

  if (
    status === "processing" ||
    status === "pending"
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 px-3 py-1.5 text-xs font-bold text-indigo-400">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Processing
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 text-xs font-bold text-gray-500">
      <Clock3 className="h-3.5 w-3.5" />
      {status || "Pending"}
    </span>
  );
}


export default function Creative({
  mode = "advertiser",
  apiClient,
  campaign,
  request,
  onNext,
  targets = [],
  onRemovePlacement,
}) {
  const isAdmin = mode === "admin";

  const inputRef =
    useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedMediaId, setSelectedMediaId] = useState(null);
  const [
    mediaPickerOpen,
    setMediaPickerOpen,
  ] = useState(false);

  const {
    media,
    loading,
    loadMedia,
    uploading,
    uploadProgress,
    error,
    setError,
    uploadFiles,
    removeMedia,
    processingIds,
    processMedia,
    processPendingMedia,
    isProcessing,
  } = useAdvertisingMedia(request?.id, {
    apiClient,
    mode,
  });
  
  useEffect(() => {
    const approvedMedia = media.filter(
      item =>
        item.status === "ready" &&
        (
          item.is_approved === true ||
          item.moderation_status === "approved"
        )
    );
  
    setSelectedMediaId(currentId => {
      const currentStillAvailable = approvedMedia.some(
        item => Number(item.id) === Number(currentId)
      );
  
      if (currentStillAvailable) {
        return currentId;
      }
  
      return approvedMedia.length
        ? approvedMedia[0].id
        : null;
    });
  }, [media]);
  
  const handleFiles = (event) => {
    const file = event.target.files?.[0];
  
    event.target.value = "";
  
    if (!file) {
      return;
    }
  
    setError("");
    setSelectedFile(file);
  };

  const handleContinue = () => {
    const selectedMedia = media.find(
      item =>
        Number(item.id) === Number(selectedMediaId)
    );
  
    if (!selectedMedia) {
      setError(
        "Select an advertising creative before continuing."
      );
      return;
    }
  
    const approved =
      selectedMedia.status === "ready" &&
      (
        selectedMedia.is_approved === true ||
        selectedMedia.moderation_status === "approved"
      );
  
    if (!approved) {
      setError(
        "The selected creative has not been approved for advertising."
      );
      return;
    }
  
    console.log(
      "[Creative] Submitting approved media:",
      {
        id: selectedMedia.id,
        externalMediaId: selectedMedia.media_id,
        moderationStatus: selectedMedia.moderation_status,
      }
    );
  
    onNext({
      media_id: selectedMedia.id,
    });
  };

  const handleRemoveMedia = async (item) => {
    if (!item?.id || !request?.id) {
      return;
    }
  
    try {
      setError("");
      
      if (item.selected) {
        await advertisingMediaApi.detachFromCampaign(
          request.id,
          item.id,
          apiClient,
          mode
        );
      } else if (isAdmin) {
        throw new Error(
          "This creative is not attached to the campaign. Admin media deletion is not configured yet."
        );
      } else {
        await removeMedia(item.media_id);
      }
  
      await loadMedia();
  
    } catch (error) {
      console.error(
        "Failed to remove advertising media:",
        error
      );
      
      setError(
        error?.response?.data?.error ||
          error?.message ||
          "Unable to remove creative."
      );
    
    }
  };

  return (
    <div className="space-y-8 lg:grid-cols-[1fr_360px]">

      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">

        <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
          Step 5
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Upload your creative
        </h2>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Upload the image or video that will be used in
          your selected advertising placements.
        </p>


        {error && (
          <div className="mt-6 flex gap-3 rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">

            <AlertCircle className="h-5 w-5 shrink-0" />

            <span>
              {error}
            </span>

          </div>
        )}

        <div className="mt-8 grid gap-3 sm:grid-cols-2">

          <button
            type="button"
            onClick={() =>
              inputRef.current?.click()
            }
            disabled={uploading}
            className="flex items-center justify-center gap-3 rounded-2xl border border-indigo-400/30 bg-indigo-500/10 px-5 py-4 text-sm font-bold text-indigo-300 transition hover:border-indigo-400/50 hover:bg-indigo-500/15 disabled:opacity-50"
          >
            <Upload className="h-5 w-5" />
        
            Upload new creative
          </button>
        
        
          <button
            type="button"
            onClick={() =>
              setMediaPickerOpen(true)
            }
            disabled={uploading}
            className="flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 text-sm font-bold text-gray-300 transition hover:border-white/20 hover:bg-white/[0.06] disabled:opacity-50"
          >
            <Library className="h-5 w-5 text-indigo-400" />
        
            Select from Media Library
          </button>
        
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
          onChange={handleFiles}
          className="hidden"
        />

        {selectedFile && (
          <div className="mt-6">
            <CreativePlacementPreview
              file={selectedFile}
              targets={targets}
              onClearFile={() => {
                setSelectedFile(null);
                setError("");
              }}
              onRemovePlacement={onRemovePlacement}
              uploading={uploading}
              onUpload={async () => {
                setError("");
  
                try {
                  const uploaded = await uploadFiles([
                  selectedFile,
                  ]);
    
                  const uploadedMedia = uploaded?.[0];
                  
                  if (!uploadedMedia?.id) {
                    throw new Error(
                      "Upload completed but no media record was returned."
                    );
                  }
    
                  const response =
                    await advertisingMediaApi.attachToCampaign(
                      request.id,
                      [uploadedMedia.id],
                      apiClient,
                      mode
                    );
  
                  const data = response.data;
    
                  if (
                    data.success === false ||
                    data.error
                  ) {
                    throw new Error(
                      data.error ||
                        "Creative uploaded but could not be attached to the campaign."
                    );
                  }
    
                  setSelectedMediaId(uploadedMedia.id);

                  await loadMedia();
                  
                  setSelectedFile(null);
                  setError("");
    
                } catch (error) {
                  console.error(
                      "Failed to upload and attach creative:",
                      error
                  );
    
                  setError(
                      error?.response?.data?.error ||
                        error?.message ||
                        "Unable to attach creative to campaign."
                  );
                }
              }}
            />
          </div>
        )}

        {loading ? (

          <div className="mt-8 flex items-center justify-center rounded-2xl border border-white/10 bg-gray-900/60 p-8 text-sm text-gray-500">

            <Loader2 className="mr-2 h-4 w-4 animate-spin" />

            Loading creatives...

          </div>

        ) : media.length > 0 ? (

          <div className="mt-8 space-y-4">

            {media.map(
              item => {

                const isVideo =
                  item.media_type ===
                    "video" ||
                  item.content_type?.startsWith(
                    "video/"
                  );

                const progress = uploadProgress[item.id];
  
                const approved =
                  item.status === "ready" &&
                  (
                    item.is_approved === true ||
                    item.moderation_status === "approved"
                  );

                const isSelected =
                  Number(selectedMediaId) === Number(item.id);

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/10 bg-gray-900/60 p-4"
                  >

                    <div className="flex items-center gap-4">

                      <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-white/5">

                        {item.thumbnail_url ? (

                          <img
                            src={
                              item.thumbnail_url
                            }
                            alt=""
                            className="h-full w-full object-cover"
                          />

                        ) : (

                          <div className="flex h-full w-full items-center justify-center text-indigo-400">
                            {isVideo ? (
                              <Video className="h-5 w-5" />
                            ) : (
                              <ImageIcon className="h-5 w-5" />
                            )}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">

                        <p className="truncate text-sm font-bold">
                          {item.media_id}
                        </p>

                        <p className="mt-1 text-xs text-gray-600">
                          {item.media_type}
                          {" • "}
                          {formatBytes(
                            item.size
                          )}
                        </p>

                        {progress != null &&
                          progress < 100 && (
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">

                              <div
                                className="h-full rounded-full bg-indigo-500 transition-all"
                                style={{
                                  width: `${progress}%`,
                                }}
                              />

                            </div>
                          )}
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-2">

                        <StatusBadge
                          status={
                            item.status ===
                            "ready"
                              ? item.moderation_status
                              : item.status
                          }
                        />
  
                        <button
                          type="button"
                          disabled={!approved}
                          onClick={() => {
                            setSelectedMediaId(item.id);
                            setError("");
                          }}
                          className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                            isSelected
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20"
                          } disabled:cursor-not-allowed disabled:opacity-40`}
                        >
                          {isSelected ? "Selected creative" : "Use this creative"}
                        </button>

                        <button
                          type="button"
                          disabled={
                            uploading ||
                            item.status === "processing"
                          }
                          onClick={() =>
                            handleRemoveMedia(item)
                          }
                          title={
                            item.selected
                              ? "Remove from campaign"
                              : "Delete media"
                          }
                          className="rounded-lg p-2 text-gray-600 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>

                      </div>

                    </div>


                    {item.moderation_reason && (
                      <div className="mt-4 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3 text-xs leading-5 text-gray-500">

                        {item.moderation_reason}

                      </div>
                    )}

                  </div>
                );
              }
            )}

          </div>

        ) : null}


        <div className="mt-8 flex justify-end">

          <button
            type="button"
            onClick={handleContinue}
            disabled={
              uploading ||
              loading ||
              !media.some(
                item =>
                  item.status === "ready" &&
                  (
                    item.is_approved === true ||
                    item.moderation_status === "approved"
                  )
              )
            }
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-bold disabled:cursor-not-allowed disabled:opacity-40"
          >

            Continue

            <ArrowRight className="h-4 w-4" />

          </button>

        </div>

      </section>


      <aside className="h-fit rounded-3xl border border-white/10 bg-white/[0.03] p-6">

        <p className="text-xs font-bold uppercase tracking-widest text-indigo-400">
          Creative Review
        </p>
      
        <h3 className="mt-3 text-xl font-black">
          Safety review
        </h3>
      
        <p className="mt-3 text-sm leading-6 text-gray-500">
          Every uploaded creative is processed before it can
          be used by the campaign.
        </p>
      
        {/* Desktop recommendation */}
        <div className="mt-6 rounded-2xl border border-indigo-400/20 bg-indigo-500/5 p-4">
          <div className="flex gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />
      
            <div>
              <p className="text-sm font-bold text-white">
                Desktop recommended
              </p>
      
              <p className="mt-1 text-xs leading-5 text-gray-500">
                For the most accurate placement preview, review
                your creative on a desktop or larger screen.
                This lets you see how it will fit across each
                selected advertising placement.
              </p>
            </div>
          </div>
        </div>
      
        <div className="mt-6 space-y-3 text-sm">
      
          <div className="flex items-center gap-3 text-gray-500">
            <CheckCircle2 className="h-4 w-4 text-indigo-400" />
            File verification
          </div>
      
          <div className="flex items-center gap-3 text-gray-500">
            <CheckCircle2 className="h-4 w-4 text-indigo-400" />
            Thumbnail generation
          </div>
      
          <div className="flex items-center gap-3 text-gray-500">
            <CheckCircle2 className="h-4 w-4 text-indigo-400" />
            Content moderation
          </div>
      
          <div className="flex items-center gap-3 text-gray-500">
            <CheckCircle2 className="h-4 w-4 text-indigo-400" />
            Manual review when necessary
          </div>
      
        </div>
      
      </aside>
  
      <MediaPickerModal
        open={mediaPickerOpen}
        requestId={request?.id}
        mode={mode}
        apiClient={apiClient}
        onClose={() => setMediaPickerOpen(false)}
        onSelected={async (item) => {
          if (item && item.selected === true) {
            setSelectedMediaId(item.id);
            setError("");
          } else if (
            item &&
            item.selected === false &&
            Number(selectedMediaId) === Number(item.id)
          ) {
            setSelectedMediaId(null);
          }
        
          await loadMedia();
        }}
      />

    </div>
  );
}
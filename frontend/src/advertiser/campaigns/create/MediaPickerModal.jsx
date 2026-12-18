import {
  Check,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Search,
  Video,
  X,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import advertisingMediaApi from "../../../services/advertisingMediaApi";
import advertiserApi from "../../../services/advertiserApi";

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

  const index = Math.min(
    Math.floor(
      Math.log(bytes) / Math.log(1024)
    ),
    units.length - 1
  );

  return (
    `${(
      bytes /
      Math.pow(1024, index)
    ).toFixed(
      index === 0 ? 0 : 1
    )} ${units[index]}`
  );
}


function MediaThumbnail({ media }) {
  const isVideo =
    media.media_type === "video" ||
    media.content_type?.startsWith("video/");

  const thumbnail =
    media.thumbnail_url ||
    (!isVideo ? media.original_url : "");

  if (thumbnail) {
    return (
      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-white/5">
        <img
          src={thumbnail}
          alt={media.name || "Advertising media"}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl bg-white/5 text-indigo-400">
      {isVideo ? (
        <Video className="h-6 w-6" />
      ) : (
        <ImageIcon className="h-6 w-6" />
      )}
    </div>
  );
}

export default function MediaPickerModal({
  open,
  requestId,
  onClose,
  onSelected,
  mode = "advertiser",
  apiClient = advertiserApi,
}) {
  const [media, setMedia] =
    useState([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [mediaType, setMediaType] =
    useState("all");

  const [selectedIds, setSelectedIds] =
    useState(new Set());

  const [savingId, setSavingId] =
    useState(null);

  const loadMedia = async () => {
    try {
      setLoading(true);
      setError("");
  
      // Load the authenticated user's entire media library.
      const params = {};
  
      if (search.trim()) {
        params.search = search.trim();
      }
  
      if (mediaType !== "all") {
        params.media_type = mediaType;
      }
  
      const availableResponse =
        await advertisingMediaApi.library(
          apiClient,
          mode,
          params
        );
  
      const availableData = availableResponse.data;
  
      if (
        availableData.success === false ||
        !Array.isArray(availableData.media)
      ) {
        throw new Error(
          availableData.error ||
            "Unable to load your media library."
        );
      }
  
      let items = availableData.media;
  
      // Admin mode: also retrieve media already attached
      // to this advertising request.
      if (mode === "admin" && requestId) {
        const selectedResponse =
          await advertisingMediaApi.selected(
            requestId,
            apiClient,
            mode
          );
  
        const selectedData = selectedResponse.data;
  
        if (selectedData.success === false) {
          throw new Error(
            selectedData.error ||
              "Unable to load selected campaign media."
          );
        }
  
        const selectedItems = (
          selectedData.media || []
        ).map((item) => ({
          ...item,
          selected: true,
        }));
  
        const combined = new Map();
  
        // Start with all media belonging to the user.
        for (const item of items) {
          combined.set(String(item.id), {
            ...item,
            selected: false,
          });
        }
  
        // Merge selected campaign media without duplicates.
        for (const item of selectedItems) {
          const key = String(item.id);
  
          combined.set(key, {
            ...combined.get(key),
            ...item,
            selected: true,
          });
        }
  
        items = Array.from(combined.values());
      }
  
      setMedia(items);
  
      setSelectedIds(
        new Set(
          items
            .filter((item) => item.selected)
            .map((item) => item.id)
        )
      );
    } catch (err) {
      console.error(
        "Failed to load media library:",
        err
      );
  
      setMedia([]);
      setSelectedIds(new Set());
  
      setError(
        err?.response?.data?.error ||
          err?.message ||
          "Unable to load your media library."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) {
      return;
    }

    loadMedia();
  }, [
    open,
    requestId,
    search,
    mediaType,
  ]);


  /*
   * ------------------------------------------------
   * FILTERED MEDIA
   * ------------------------------------------------
   */

  const filteredMedia =
    useMemo(() => {
      return media;
    }, [media]);

  const toggleMedia = async item => {
    if (savingId === item.id) {
      return;
    }
  
    setSavingId(item.id);
    setError("");
  
    const currentlySelected =
      selectedIds.has(item.id);
  
    try {
      if (currentlySelected) {
        await advertisingMediaApi.detachFromCampaign(
          requestId,
          item.id,
          apiClient,
          mode
        );
  
        setSelectedIds(previous => {
          const next = new Set(previous);
          next.delete(item.id);
          return next;
        });
  
        setMedia(previous =>
          previous.map(mediaItem =>
            mediaItem.id === item.id
              ? { ...mediaItem, selected: false }
              : mediaItem
          )
        );
  
        onSelected?.({
          ...item,
          selected: false,
        });
      } else {
        if (!item.is_approved) {
          throw new Error(
            "This media is not approved for advertising yet."
          );
        }
  
        const response =
          await advertisingMediaApi.attachToCampaign(
            requestId,
            [item.id],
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
              "Unable to attach media to campaign."
          );
        }
  
        setSelectedIds(previous => {
          const next = new Set(previous);
          next.add(item.id);
          return next;
        });
        
        const updatedItem = {
          ...item,
          selected: true,
        };
        
        setMedia(previous =>
          previous.map(mediaItem =>
            mediaItem.id === item.id
              ? updatedItem
              : mediaItem
          )
        );
        
        onSelected?.(updatedItem);
      }
    } catch (err) {
      console.error(
        "Failed to update campaign media:",
        err
      );
  
      setError(
        err?.response?.data?.error ||
          err?.message ||
          "Unable to update campaign media."
      );
    } finally {
      setSavingId(null);
    }
  };

  if (!open) {
    return null;
  }


  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">

      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-gray-950 shadow-2xl">

        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
              Media Library
            </p>

            <h2 className="mt-1 text-xl font-black text-white">
              Select campaign creative
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Choose media you have already uploaded.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-gray-500 transition hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>

        </div>


        {/* FILTERS */}

        <div className="border-b border-white/10 p-5">

          <div className="flex flex-col gap-3 sm:flex-row">

            <div className="relative flex-1">

              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-600" />

              <input
                value={search}
                onChange={event =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Search your media..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-gray-600 focus:border-indigo-400/40"
              />

            </div>


            <select
              value={mediaType}
              onChange={event =>
                setMediaType(
                  event.target.value
                )
              }
              className="rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white outline-none"
            >
              <option value="all">
                All media
              </option>

              <option value="image">
                Images
              </option>

              <option value="video">
                Videos
              </option>

              <option value="gif">
                GIFs
              </option>
            </select>

          </div>


          {error && (
            <div className="mt-4 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

        </div>


        {/* MEDIA */}

        <div className="min-h-0 flex-1 overflow-y-auto p-5">

          {loading ? (

            <div className="flex min-h-[300px] items-center justify-center text-sm text-gray-500">

              <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-400" />

              Loading your media library...

            </div>

          ) : filteredMedia.length === 0 ? (

            <div className="flex min-h-[300px] flex-col items-center justify-center text-center">

              <ImageIcon className="h-10 w-10 text-gray-700" />

              <p className="mt-4 font-bold text-gray-400">
                No media found
              </p>

              <p className="mt-1 max-w-sm text-sm text-gray-600">
                Upload media from your Media Library first,
                then return here to select it.
              </p>

            </div>

          ) : (

            <div className="grid gap-3">

              {filteredMedia.map(
                item => {
                  const selected =
                    selectedIds.has(
                      item.id
                    );

                  const saving =
                    savingId ===
                    item.id;

                  const approved =
                    item.is_approved;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        toggleMedia(
                          item
                        )
                      }
                      disabled={
                        saving ||
                        !approved
                      }
                      className={`group flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${
                        selected
                          ? "border-indigo-400/40 bg-indigo-500/10"
                          : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
                      } ${
                        !approved
                          ? "cursor-not-allowed opacity-60"
                          : ""
                      }`}
                    >

                      <MediaThumbnail
                        media={item}
                      />


                      <div className="min-w-0 flex-1">

                        <div className="flex items-center gap-2">

                          <p className="truncate text-sm font-bold text-white">
                            {item.name ||
                              item.media_id}
                          </p>

                          {selected && (
                            <span className="shrink-0 rounded-full bg-indigo-500/10 px-2 py-1 text-[10px] font-bold uppercase text-indigo-300">
                              Selected
                            </span>
                          )}

                        </div>


                        <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-gray-600">

                          <span>
                            {item.media_type}
                          </span>

                          <span>
                            •
                          </span>

                          <span>
                            {formatBytes(
                              item.size
                            )}
                          </span>

                        </div>


                        <div className="mt-2">

                          {approved ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">

                              <CheckCircle2 className="h-3.5 w-3.5" />

                              Approved

                            </span>
                          ) : (

                            <span className="text-xs font-semibold text-amber-400">
                              {item.status ===
                                "processing"
                                ? "Processing..."
                                : item.moderation_status ===
                                  "review_required"
                                ? "Manual review"
                                : "Not available"}
                            </span>

                          )}

                        </div>

                      </div>


                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? "border-indigo-400 bg-indigo-500 text-white"
                            : "border-white/10 bg-white/5 text-transparent"
                        }`}
                      >

                        {saving ? (
                          <Loader2 className="h-4 w-4 animate-spin text-white" />
                        ) : (
                          <Check className="h-4 w-4" />
                        )}

                      </div>

                    </button>
                  );
                }
              )}

            </div>

          )}

        </div>


        {/* FOOTER */}

        <div className="flex items-center justify-between border-t border-white/10 px-6 py-4">

          <p className="text-sm text-gray-500">
            {selectedIds.size} media selected
          </p>

          <button
            type="button"
            onClick={async () => {
              try {
                await onSelected?.();
                onClose();
              } catch (err) {
                console.error(
                  "Failed to refresh selected creative:",
                  err
                );
          
                setError(
                  "Media was selected, but the creative list could not be refreshed."
                );
              }
            }}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500"
          >
            Done
          </button>

        </div>

      </div>

    </div>
  );
}
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Image as ImageIcon,
  Loader2,
  MoreVertical,
  Pencil,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import advertiserApi from "../../../services/advertiserApi";
import advertisingMediaApi from "../../../services/advertisingMediaApi";
import advertisingGlobalMediaApi from "../../../services/advertisingGlobalMediaApi";
import UploadMediaModal from "./UploadMediaModal";

const formatSize = (bytes) => {
  if (!bytes || bytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB"];

  const index = Math.min(
    Math.floor(
      Math.log(bytes) / Math.log(1024)
    ),
    units.length - 1
  );

  return `${(
    bytes /
    1024 ** index
  ).toFixed(index ? 1 : 0)} ${units[index]}`;
};


const formatDate = (value) => {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(
    undefined,
    {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }
  ).format(date);
};

export default function Media() {
  const [dashboard, setDashboard] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [uploadError, setUploadError] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [filter, setFilter] =
    useState("all");

  const [activeTab, setActiveTab] =
    useState("image");

  const [menuId, setMenuId] =
    useState(null);

  const [renameMedia, setRenameMedia] =
    useState(null);
  const [
    uploadModalOpen,
    setUploadModalOpen,
  ] = useState(false);

  const [deleteMedia, setDeleteMedia] =
    useState(null);

  const [processingId, setProcessingId] =
    useState(null);

  const fileInputRef =
    useRef(null);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response =
        await advertiserApi.get(
          "/api/advertising/dashboard"
        );

      setDashboard(
        response.data
      );

    } catch (error) {
      console.error(
        "Unable to load media dashboard:",
        error
      );

      setError(
        error.response?.data?.error ||
          "Unable to load your media library."
      );

    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    loadDashboard();
  }, []);

  const media =
    dashboard?.media || [];

  const campaigns =
    dashboard?.campaigns || [];


  const campaignMap = useMemo(() => {
    return new Map(
      campaigns.map(
        (campaign) => [
          campaign.id,
          campaign,
        ]
      )
    );
  }, [campaigns]);


  const getCampaignName = (
    item
  ) => {
    const campaign =
      campaignMap.get(
        item.campaign_id
      );

    return (
      campaign?.name ||
      (
        item.campaign_id
          ? `Campaign #${item.campaign_id}`
          : "Unassigned"
      )
    );
  };

  const imageMedia =
    useMemo(
      () =>
        media.filter(
          (item) =>
            item.media_type ===
            "image"
        ),
      [media]
    );


  const videoMedia =
    useMemo(
      () =>
        media.filter(
          (item) =>
            item.media_type ===
            "video"
        ),
      [media]
    );


  const tabMedia =
    activeTab === "image"
      ? imageMedia
      : videoMedia;

  const filteredMedia =
    useMemo(() => {
      const query =
        search
          .trim()
          .toLowerCase();

      return tabMedia.filter(
        (item) => {
          const campaignName =
            getCampaignName(item);

          const searchText = [
            item.name,
            item.media_id,
            item.object_key,
            item.media_type,
            item.content_type,
            item.status,
            item.moderation_status,
            campaignName,
            item.campaign_id,
            item.request_id,
          ]
            .filter(
              (value) =>
                value !== null &&
                value !== undefined
            )
            .join(" ")
            .toLowerCase();

          const matchesSearch =
            !query ||
            searchText.includes(
              query
            );

          const matchesFilter =
            filter === "all" ||
            item.status === filter ||
            item.moderation_status ===
              filter;

          return (
            matchesSearch &&
            matchesFilter
          );
        }
      );
    }, [
      tabMedia,
      search,
      filter,
      campaignMap,
    ]);

  const totalAssets =
    media.length;

  const approvedCount =
    media.filter(
      (item) =>
        item.moderation_status ===
          "approved" &&
        item.is_approved
    ).length;

  const processingCount =
    media.filter(
      (item) =>
        item.status ===
        "processing"
    ).length;

  const needsAttentionCount =
    media.filter(
      (item) =>
        item.moderation_status ===
          "rejected" ||
        item.moderation_status ===
          "review_required" ||
        item.status ===
          "network_failed" ||
        item.status ===
          "failed"
    ).length;

  const handleUploadClick = () => {
    setUploadError("");
    setUploadModalOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteMedia) {
      return;
    }
  
    try {
      setError("");
  
      await advertisingGlobalMediaApi.remove(
        deleteMedia.media_id
      );
  
      setDeleteMedia(null);
      setMenuId(null);
  
      await loadDashboard();
  
    } catch (error) {
      console.error(
        "Delete media failed:",
        error
      );
  
      setError(
        error.response?.data?.error ||
          error.message ||
          "Unable to delete media."
      );
    }
  };
  
  const refreshDashboardSilently = async () => {
    try {
      const response = await advertiserApi.get(
        "/api/advertising/dashboard"
      );
  
      setDashboard(response.data);
  
      return response.data;
  
    } catch (error) {
      console.error(
        "Dashboard refresh failed:",
        error
      );
  
      return null;
    }
  };
  
  const handleProcess = async (item) => {
    const mediaId = item.media_id;
  
    setProcessingId(item.id);
    setMenuId(null);
    setError("");
  
    let requestTimedOut = false;
  
    try {
      await advertisingGlobalMediaApi.process(
        mediaId
      );
  
    } catch (error) {
      const isTimeout =
        error.code === "ECONNABORTED" ||
        error.code === "ETIMEDOUT" ||
        error.message?.toLowerCase().includes(
          "timeout"
        );
  
      if (!isTimeout) {
        console.error(
          "Process media failed:",
          error
        );
  
        setError(
          error.response?.data?.error ||
            error.message ||
            "Unable to process media."
        );
  
        await refreshDashboardSilently();
  
        setProcessingId(null);
        return;
      }
  
      // The server may still be processing the media.
      requestTimedOut = true;
  
      console.warn(
        "Media processing request timed out. Checking server status.",
        mediaId
      );
    }
  
    try {
      // Check the actual backend state.
      // Do not assume that an HTTP timeout means failure.
  
      const maxAttempts = requestTimedOut ? 40 : 5;
  
      for (
        let attempt = 0;
        attempt < maxAttempts;
        attempt++
      ) {
        const data =
          await refreshDashboardSilently();
  
        if (!data) {
          await new Promise((resolve) =>
            setTimeout(resolve, 3000)
          );
  
          continue;
        }
  
        const processedMedia = (
          data.media || []
        ).find(
          (media) =>
            media.media_id === mediaId
        );
  
        if (!processedMedia) {
          break;
        }
  
        if (
          processedMedia.status === "ready" ||
          processedMedia.status === "failed"
        ) {
          if (
            processedMedia.status === "failed"
          ) {
            setError(
              processedMedia.processing_error ||
                "Media processing failed."
            );
          }
  
          return;
        }
  
        await new Promise((resolve) =>
          setTimeout(resolve, 3000)
        );
      }
  
      // Processing has not reached a terminal state.
      if (requestTimedOut) {
        setError(
          "Media processing is taking longer than expected. Your upload has not necessarily failed. Refresh the page shortly to check its status."
        );
      }
  
    } finally {
      setProcessingId(null);
    }
  };

  const handleRename = async (
    id,
    name
  ) => {
    try {
      setError("");
  
      await advertisingGlobalMediaApi.rename(
        id,
        name
      );
  
      setRenameMedia(null);
  
      await loadDashboard();
  
    } catch (error) {
      console.error(
        "Rename media failed:",
        error
      );
  
      setError(
        error.response?.data?.error ||
          error.message ||
          "Unable to rename media."
      );
  
      throw error;
    }
  };

  if (loading) {
    return <LoadingState />;
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              Creative library
            </p>

            <h1 className="mt-1 text-3xl font-black text-gray-900 dark:text-white">
              Media
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-400">
              Manage the image and video
              creatives used by your
              advertising campaigns.
            </p>
          </div>

          <button
            type="button"
            onClick={
              handleUploadClick
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
          >
            <Upload size={18} />

            Upload{" "}
            {activeTab ===
            "image"
              ? "image"
              : "video"}
          </button>
        </div>


        {/* ERROR */}

        {(error ||
          uploadError) && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/40 dark:bg-red-950/20">

            <AlertTriangle
              size={20}
              className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
            />

            <div className="flex-1">
              <p className="text-sm font-bold text-red-800 dark:text-red-300">
                Media action failed
              </p>

              <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                {uploadError ||
                  error}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setError("");
                setUploadError("");
              }}
              className="text-red-500 hover:text-red-700"
            >
              <X size={18} />
            </button>
          </div>
        )}


        {/* TOP STATS */}

        <section className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">

          <Stat
            icon={ImageIcon}
            label="Total assets"
            value={
              totalAssets
            }
          />

          <Stat
            icon={CheckCircle2}
            label="Approved"
            value={
              approvedCount
            }
          />

          <Stat
            icon={Clock3}
            label="Processing"
            value={
              processingCount
            }
          />

          <Stat
            icon={ShieldAlert}
            label="Needs attention"
            value={
              needsAttentionCount
            }
          />

        </section>


        {/* TYPE TABS */}

        <div className="mb-6 border-b border-gray-200 dark:border-gray-800">
          <div className="flex gap-6">

            <Tab
              active={
                activeTab ===
                "image"
              }
              onClick={() => {
                setActiveTab(
                  "image"
                );
                setSearch("");
                setFilter(
                  "all"
                );
              }}
              icon={ImageIcon}
              label="Images"
              count={
                imageMedia.length
              }
            />

            <Tab
              active={
                activeTab ===
                "video"
              }
              onClick={() => {
                setActiveTab(
                  "video"
                );
                setSearch("");
                setFilter(
                  "all"
                );
              }}
              icon={Video}
              label="Videos"
              count={
                videoMedia.length
              }
            />

          </div>
        </div>


        {/* SEARCH / FILTER */}

        <section className="mb-5 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:flex-row">

          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
              placeholder={`Search ${
                activeTab ===
                "image"
                  ? "images"
                  : "videos"
              }...`}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            />
          </div>

          <select
            value={filter}
            onChange={(event) =>
              setFilter(
                event.target.value
              )
            }
            className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none dark:border-gray-700 dark:bg-gray-950 dark:text-white"
          >
            <option value="all">
              All
            </option>

            <option value="ready">
              Ready
            </option>

            <option value="uploaded">
              Uploaded
            </option>

            <option value="processing">
              Processing
            </option>

            <option value="failed">
              Failed
            </option>

            <option value="network_failed">
              Network failed
            </option>

            <option value="approved">
              Approved
            </option>

            <option value="pending">
              Pending
            </option>

            <option value="review_required">
              Review required
            </option>

            <option value="rejected">
              Rejected
            </option>

            <option value="cancelled">
              Cancelled
            </option>
          </select>

        </section>


        {/* RESULT COUNT */}

        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Showing{" "}
            <span className="font-bold text-gray-800 dark:text-gray-300">
              {
                filteredMedia.length
              }
            </span>{" "}
            of{" "}
            <span className="font-bold text-gray-800 dark:text-gray-300">
              {
                tabMedia.length
              }
            </span>{" "}
            {activeTab ===
            "image"
              ? "images"
              : "videos"}
          </p>
        </div>


        {/* MEDIA GRID */}

        {filteredMedia.length ===
        0 ? (
          <EmptyState
            type={
              activeTab
            }
            filtered={
              Boolean(
                search
              ) ||
              filter !==
                "all"
            }
            onUpload={
              handleUploadClick
            }
          />
        ) : (
          <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

            {filteredMedia.map(
              (item) => (
                <MediaCard
                  key={
                    item.id
                  }
                  item={
                    item
                  }
                  campaignName={getCampaignName(
                    item
                  )}
                  menuOpen={
                    menuId ===
                    item.id
                  }
                  processing={
                    processingId ===
                    item.id
                  }
                  onMenu={() =>
                    setMenuId(
                      menuId ===
                        item.id
                        ? null
                        : item.id
                    )
                  }
                  onDelete={() =>
                    setDeleteMedia(
                      item
                    )
                  }
                  onRename={() =>
                    setRenameMedia(
                      item
                    )
                  }
                  onProcess={() =>
                    handleProcess(
                      item
                    )
                  }
                />
              )
            )}

          </section>
        )}

      </div>


      {/* RENAME */}

      {renameMedia && (
        <RenameModal
          media={
            renameMedia
          }
          onClose={() =>
            setRenameMedia(
              null
            )
          }
          onRename={(
            id,
            name
          ) =>
            handleRename(
              id,
              name,
              renameMedia.request_id
            )
          }
        />
      )}


      {/* DELETE */}

      {deleteMedia && (
        <DeleteModal
          media={
            deleteMedia
          }
          onClose={() =>
            setDeleteMedia(
              null
            )
          }
          onDelete={
            handleDelete
          }
        />
      )}

      {uploadModalOpen && (
        <UploadMediaModal
          open={uploadModalOpen}
          type={activeTab}
          onClose={() =>
            setUploadModalOpen(false)
          }
          onComplete={async () => {
            await loadDashboard();
          }}
        />
      )}

    </main>
  );
}

function MediaCard({
  item,
  campaignName,
  menuOpen,
  onMenu,
  onDelete,
  onRename,
  onProcess,
  processing,
}) {
  const isVideo =
    item.media_type ===
    "video";

  const previewUrl =
    item.thumbnail_url ||
    item.original_url;

  const moderation =
    item.moderation_status ||
    "pending";

  const canProcess =
    item.status === "processing" ||
    item.status === "network_failed" ||
    item.status === "failed" ||
    item.moderation_status ===
      "review_required";

  return (
    <article className="overflow-visible rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">

      {/* PREVIEW */}

      <div className="relative aspect-video overflow-hidden rounded-t-2xl bg-gray-100 dark:bg-gray-950">

        {previewUrl ? (
          isVideo ? (
            <video
              src={
                item.original_url
              }
              poster={
                item.thumbnail_url ||
                undefined
              }
              className="h-full w-full object-cover"
              muted
              playsInline
              controls
            />
          ) : (
            <img
              src={
                previewUrl
              }
              alt={
                item.name ||
                item.media_id ||
                "Advertising media"
              }
              className="h-full w-full object-cover"
              loading="lazy"
            />
          )
        ) : (
          <div className="flex h-full items-center justify-center">
            {isVideo ? (
              <Video
                size={42}
                className="text-gray-400"
              />
            ) : (
              <ImageIcon
                size={42}
                className="text-gray-400"
              />
            )}
          </div>
        )}


        {/* TYPE */}

        <div className="absolute left-3 top-3">
          <span className="flex items-center gap-1.5 rounded-lg bg-black/70 px-2.5 py-1 text-xs font-bold text-white">
            {isVideo ? (
              <Video
                size={13}
              />
            ) : (
              <ImageIcon
                size={13}
              />
            )}

            {isVideo
              ? "Video"
              : "Image"}
          </span>
        </div>


        {/* MENU */}

        <div className="absolute right-3 top-3">
          <button
            type="button"
            onClick={
              onMenu
            }
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/70 text-white transition hover:bg-black/90"
          >
            <MoreVertical
              size={18}
            />
          </button>


          {menuOpen && (
            <div className="absolute right-0 z-30 mt-2 w-52 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-xl dark:border-gray-700 dark:bg-gray-900">

              {/* RENAME */}

              <button
                type="button"
                onClick={
                  onRename
                }
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <Pencil
                  size={16}
                />

                Rename media
              </button>


              {/* PROCESS */}

              {canProcess && (
                <button
                  type="button"
                  onClick={
                    onProcess
                  }
                  disabled={
                    processing
                  }
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-indigo-600 hover:bg-indigo-50 disabled:opacity-50 dark:text-indigo-400 dark:hover:bg-indigo-950/30"
                >
                  {processing ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <RefreshCw
                      size={16}
                    />
                  )}

                  {processing
                    ? "Processing..."
                    : "Process media"}
                </button>
              )}


              {/* DELETE */}

              <button
                type="button"
                onClick={
                  onDelete
                }
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
              >
                <Trash2
                  size={16}
                />

                Delete media
              </button>

            </div>
          )}
        </div>


        {/* PROCESSING */}

        {item.status ===
          "processing" && (
          <div className="absolute inset-x-3 bottom-3 rounded-xl bg-black/75 px-3 py-2.5 text-white backdrop-blur">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Loader2
                size={14}
                className="animate-spin"
              />

              Processing media
            </div>
          </div>
        )}


        {/* NETWORK FAILED */}

        {item.status ===
          "network_failed" && (
          <div className="absolute inset-x-3 bottom-3 rounded-xl bg-red-600/90 px-3 py-2.5 text-xs font-bold text-white">
            Network failed — process again
          </div>
        )}

      </div>


      {/* CONTENT */}

      <div className="p-5">

        <div className="min-w-0">
          <h3 className="truncate font-bold text-gray-900 dark:text-white">
            {item.name ||
              item.media_id ||
              `Media #${item.id}`}
          </h3>

          <p className="mt-1 truncate text-xs text-gray-500">
            {item.content_type ||
              "Unknown format"}
          </p>
        </div>


        {/* BADGES */}

        <div className="mt-4 flex flex-wrap gap-2">

          <StatusBadge
            status={
              item.status
            }
          />

          <ModerationBadge
            status={
              moderation
            }
          />

        </div>


        {/* MODERATION */}

        <div className="mt-5 border-t border-gray-100 pt-4 dark:border-gray-800">

          <div className="flex items-center justify-between">

            <span className="text-xs font-semibold text-gray-500">
              Moderation
            </span>

            <span className="text-xs font-bold capitalize text-gray-700 dark:text-gray-300">
              {moderation.replaceAll(
                "_",
                " "
              )}
            </span>

          </div>


          {item.moderation_reason && (
            <div className="mt-3 rounded-xl bg-red-50 p-3 dark:bg-red-950/20">

              <p className="text-xs font-bold text-red-700 dark:text-red-300">
                Moderation note
              </p>

              <p className="mt-1 text-xs leading-5 text-red-600 dark:text-red-400">
                {
                  item.moderation_reason
                }
              </p>

            </div>
          )}


          {item.moderation_score !==
            null &&
            item.moderation_score !==
              undefined && (
              <div className="mt-3">

                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">
                    Confidence
                  </span>

                  <span className="font-bold text-gray-700 dark:text-gray-300">
                    {(
                      Number(
                        item.moderation_score
                      ) *
                      100
                    ).toFixed(
                      0
                    )}
                    %
                  </span>
                </div>

                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">

                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{
                      width: `${Math.min(
                        Math.max(
                          Number(
                            item.moderation_score
                          ) *
                            100,
                          0
                        ),
                        100
                      )}%`,
                    }}
                  />

                </div>

              </div>
            )}

        </div>


        {/* DETAILS */}

        <div className="mt-4 grid grid-cols-2 gap-3">

          <Detail
            label="Size"
            value={formatSize(
              item.size
            )}
          />

          <Detail
            label="Dimensions"
            value={
              item.width &&
              item.height
                ? `${item.width} × ${item.height}`
                : "—"
            }
          />

          <Detail
            label="Duration"
            value={
              item.duration !==
                null &&
              item.duration !==
                undefined
                ? `${item.duration}s`
                : "—"
            }
          />

          <Detail
            label="Campaign"
            value={
              campaignName
            }
          />

          <Detail
            label="Request"
            value={
              item.request_id
                ? `#${item.request_id}`
                : "—"
            }
          />

        </div>


        {/* APPROVAL */}

        <div className="mt-5 border-t border-gray-100 pt-4 dark:border-gray-800">

          {item.is_approved ? (
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2
                size={15}
              />

              Approved for campaign use
            </div>
          ) : moderation ===
            "rejected" ? (
            <div className="flex items-center gap-2 text-xs font-bold text-red-600 dark:text-red-400">
              <ShieldAlert
                size={15}
              />

              Not approved
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400">
              <Clock3
                size={15}
              />

              Awaiting approval
            </div>
          )}

        </div>


        {/* DATE */}

        <div className="mt-4 border-t border-gray-100 pt-4 text-xs dark:border-gray-800">

          <div className="flex justify-between gap-3">

            <span className="text-gray-500">
              Updated
            </span>

            <span className="text-right font-medium text-gray-700 dark:text-gray-300">
              {formatDate(
                item.updated_at
              )}
            </span>

          </div>

        </div>

      </div>
    </article>
  );
}

function Tab({
  active,
  onClick,
  icon: Icon,
  label,
  count,
}) {
  return (
    <button
      type="button"
      onClick={
        onClick
      }
      className={`relative flex items-center gap-2 pb-4 text-sm font-bold transition ${
        active
          ? "text-indigo-600 dark:text-indigo-400"
          : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-300"
      }`}
    >
      <Icon size={17} />

      {label}

      <span
        className={`rounded-full px-2 py-0.5 text-xs ${
          active
            ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
            : "bg-gray-100 text-gray-500 dark:bg-gray-800"
        }`}
      >
        {count}
      </span>

      {active && (
        <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-indigo-600" />
      )}
    </button>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">

      <div className="flex items-center justify-between">

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
          <Icon size={19} />
        </div>

        <span className="text-2xl font-black text-gray-900 dark:text-white">
          {value}
        </span>

      </div>

      <p className="mt-4 text-sm font-semibold text-gray-500">
        {label}
      </p>

    </div>
  );
}

function StatusBadge({
  status,
}) {
  const config = {
    ready: [
      "Ready",
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    ],

    processing: [
      "Processing",
      "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
    ],

    uploaded: [
      "Uploaded",
      "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    ],

    failed: [
      "Failed",
      "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
    ],

    network_failed: [
      "Network failed",
      "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
    ],

    cancelled: [
      "Cancelled",
      "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
    ],
  };

  const [
    label,
    className,
  ] =
    config[status] || [
      status ||
        "Unknown",
      "bg-gray-100 text-gray-600",
    ];

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-bold ${className}`}
    >
      {label}
    </span>
  );
}

function ModerationBadge({
  status,
}) {
  const config = {
    pending: [
      "Pending",
      "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
    ],

    approved: [
      "Approved",
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    ],

    review_required: [
      "Review required",
      "bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
    ],

    rejected: [
      "Rejected",
      "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
    ],
  };

  const [
    label,
    className,
  ] =
    config[status] || [
      "Pending",
      "bg-gray-100 text-gray-600",
    ];

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-bold ${className}`}
    >
      {label}
    </span>
  );
}

function Detail({
  label,
  value,
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </p>

      <p className="mt-1 truncate text-xs font-semibold text-gray-700 dark:text-gray-300">
        {value}
      </p>
    </div>
  );
}

function EmptyState({
  type,
  filtered,
  onUpload,
}) {
  const isImage =
    type === "image";

  return (
    <div className="rounded-3xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-900">

      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
        {filtered ? (
          <Search size={30} />
        ) : isImage ? (
          <ImageIcon size={30} />
        ) : (
          <Video size={30} />
        )}
      </div>

      <h2 className="mt-5 text-lg font-black text-gray-900 dark:text-white">
        {filtered
          ? "No media found"
          : `No ${
              isImage
                ? "images"
                : "videos"
            } yet`}
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
        {filtered
          ? "Try changing your search or filter."
          : `Upload your first ${
              isImage
                ? "image"
                : "video"
            } creative.`}
      </p>

      {!filtered && (
        <button
          type="button"
          onClick={
            onUpload
          }
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700"
        >
          <Upload
            size={17}
          />

          Upload{" "}
          {isImage
            ? "image"
            : "video"}
        </button>
      )}

    </div>
  );
}

function RenameModal({
  media,
  onClose,
  onRename,
}) {
  const [
    name,
    setName,
  ] = useState(
    media.name ||
      media.media_id ||
      ""
  );

  const [
    saving,
    setSaving,
  ] = useState(false);

  const handleSubmit =
    async (event) => {
      event.preventDefault();

      const trimmed =
        name.trim();

      if (!trimmed) {
        return;
      }

      try {
        setSaving(true);

        await onRename(
          media.id,
          trimmed
        );

      } catch {
        // Parent handles error.
      } finally {
        setSaving(false);
      }
    };

  return (
    <Modal>

      <form
        onSubmit={
          handleSubmit
        }
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900"
      >

        <div className="flex items-center justify-between">

          <h2 className="text-lg font-black text-gray-900 dark:text-white">
            Rename media
          </h2>

          <button
            type="button"
            onClick={
              onClose
            }
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X size={18} />
          </button>

        </div>


        <label className="mt-6 block text-sm font-bold text-gray-700 dark:text-gray-300">
          Media name
        </label>

        <input
          autoFocus
          value={name}
          onChange={(event) =>
            setName(
              event.target.value
            )
          }
          className="mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
        />


        <div className="mt-6 flex justify-end gap-3">

          <button
            type="button"
            onClick={
              onClose
            }
            className="rounded-xl px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={
              saving ||
              !name.trim()
            }
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {saving && (
              <Loader2
                size={15}
                className="animate-spin"
              />
            )}

            Save name
          </button>

        </div>

      </form>

    </Modal>
  );
}

function DeleteModal({
  media,
  onClose,
  onDelete,
}) {
  const [
    deleting,
    setDeleting,
  ] = useState(false);

  const handleDelete =
    async () => {
      try {
        setDeleting(true);

        await onDelete();

      } finally {
        setDeleting(false);
      }
    };

  return (
    <Modal>

      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400">
          <Trash2 size={22} />
        </div>

        <h2 className="mt-5 text-lg font-black text-gray-900 dark:text-white">
          Delete media?
        </h2>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          This will remove{" "}
          <span className="font-bold text-gray-700 dark:text-gray-300">
            {media.name ||
              media.media_id ||
              "this media"}
          </span>{" "}
          from your media library.
        </p>

        <div className="mt-6 flex justify-end gap-3">

          <button
            type="button"
            onClick={
              onClose
            }
            className="rounded-xl px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={
              handleDelete
            }
            disabled={
              deleting
            }
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {deleting && (
              <Loader2
                size={15}
                className="animate-spin"
              />
            )}

            Delete media
          </button>

        </div>

      </div>

    </Modal>
  );
}

function Modal({
  children,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      {children}
    </div>
  );
}

function LoadingState() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">

      <div className="mx-auto max-w-7xl">

        <div className="h-8 w-48 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800" />

        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map(
            (item) => (
              <div
                key={item}
                className="h-32 animate-pulse rounded-2xl bg-white dark:bg-gray-900"
              />
            )
          )}
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map(
            (item) => (
              <div
                key={item}
                className="h-[450px] animate-pulse rounded-2xl bg-white dark:bg-gray-900"
              />
            )
          )}
        </div>

      </div>

    </main>
  );
}
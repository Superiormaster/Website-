import {
  Eye,
  Image as ImageIcon,
  MessageCircle,
  Play,
  ThumbsUp,
  Video,
} from "lucide-react";

export default function TribePostCard({
  post,
  onBoost,
  selectable = true,
  compact = false,
}) {
  const text = getPostText(post);
  const author = getAuthor(post);
  const media = getPostMedia(post);

  const likes = getNumber(
    post?.like_count ??
      post?.likes_count ??
      post?.likes
  );

  const comments = getNumber(
    post?.comment_count ??
      post?.comments_count ??
      post?.comments
  );

  const views = getNumber(
    post?.view_count ??
      post?.views_count ??
      post?.views
  );

  const createdAt =
    post?.created_at ||
    post?.published_at ||
    post?.createdAt;

  return (
    <article
      className={`overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition ${
        selectable
          ? "hover:border-indigo-400/20 hover:bg-white/[0.045]"
          : ""
      }`}
    >
      <div
        className={`relative overflow-hidden bg-gray-900 ${
          compact ? "aspect-[16/9]" : "aspect-[4/3]"
        }`}
      >
        {media ? (
          <MediaPreview media={media} />
        ) : (
          <NoMedia />
        )}

        <div className="absolute left-3 top-3 rounded-full border border-white/10 bg-black/60 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-300 backdrop-blur">
          Tribe
        </div>
      </div>

      <div className={compact ? "p-4" : "p-5"}>
        <div className="flex items-center gap-3">
          <Avatar
            src={author.avatar}
            name={author.name}
          />

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">
              {author.name}
            </p>

            {author.username && (
              <p className="truncate text-xs text-gray-600">
                @{author.username}
              </p>
            )}
          </div>

          {createdAt && (
            <span className="shrink-0 text-[10px] text-gray-600">
              {formatDate(createdAt)}
            </span>
          )}
        </div>

        {text && (
          <p
            className={`mt-4 text-sm leading-6 text-gray-400 ${
              compact ? "line-clamp-3" : "line-clamp-4"
            }`}
          >
            {text}
          </p>
        )}

        <div className="mt-5 flex items-center gap-4 border-t border-white/5 pt-4 text-xs text-gray-600">
          <Stat
            icon={<ThumbsUp className="h-3.5 w-3.5" />}
            value={likes}
          />

          <Stat
            icon={<MessageCircle className="h-3.5 w-3.5" />}
            value={comments}
          />

          <Stat
            icon={<Eye className="h-3.5 w-3.5" />}
            value={views}
          />
        </div>

        {selectable && onBoost && (
          <button
            type="button"
            onClick={() => onBoost(post)}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-500 active:scale-[0.99]"
          >
            <BoostIcon />
            Boost this post
          </button>
        )}
      </div>
    </article>
  );
}

function BoostIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13 2 3 14h7l-1 8 10-12h-7l1-8Z"
      />
    </svg>
  );
}

function MediaPreview({ media }) {
  const type = String(
    media?.media_type ||
      media?.mediaType ||
      media?.type ||
      media?.content_type ||
      media?.contentType ||
      ""
  ).toLowerCase();

  const url =
    media?.url ||
    media?.media_url ||
    media?.mediaUrl ||
    media?.file_url ||
    media?.fileUrl ||
    media?.original_url ||
    media?.originalUrl ||
    media?.image_url ||
    media?.imageUrl ||
    media?.video_url ||
    media?.videoUrl;

  const thumbnail =
    media?.thumbnail_url ||
    media?.thumbnailUrl ||
    media?.thumbnail ||
    media?.poster ||
    media?.poster_url ||
    media?.posterUrl;

  if (!url && !thumbnail) {
    return <NoMedia />;
  }

  const isVideo =
    type.includes("video") ||
    type === "mp4" ||
    type === "webm" ||
    type === "mov" ||
    Boolean(media?.duration);

  if (isVideo) {
    return (
      <>
        {thumbnail ? (
          <img
            src={thumbnail}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gray-900">
            <Video className="h-10 w-10 text-gray-700" />
          </div>
        )}

        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-black/65 text-white shadow-xl backdrop-blur">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </div>
        </div>

        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-lg bg-black/65 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
          <Video className="h-3 w-3" />
          Video
        </div>
      </>
    );
  }

  return (
    <img
      src={url || thumbnail}
      alt=""
      className="h-full w-full object-cover"
      loading="lazy"
      onError={(event) => {
        event.currentTarget.style.display = "none";
      }}
    />
  );
}

function NoMedia() {
  return (
    <div className="flex h-full flex-col items-center justify-center bg-gray-900 text-gray-700">
      <ImageIcon className="h-10 w-10" />

      <span className="mt-3 text-[10px] font-bold uppercase tracking-wider">
        No media
      </span>
    </div>
  );
}

function Avatar({ src, name }) {
  const initials = getInitials(name);

  if (src) {
    return (
      <img
        src={src}
        alt=""
        className="h-9 w-9 shrink-0 rounded-full object-cover"
        loading="lazy"
        onError={(event) => {
          event.currentTarget.style.display = "none";
          event.currentTarget.nextElementSibling?.classList.remove(
            "hidden"
          );
        }}
      />
    );
  }

  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500/10 text-xs font-black text-indigo-400">
      {initials}
    </div>
  );
}

function Stat({ icon, value }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {icon}
      {formatNumber(value)}
    </span>
  );
}

function getPostText(post) {
  return (
    post?.text ||
    post?.content ||
    post?.caption ||
    post?.body ||
    post?.description ||
    ""
  );
}

function getAuthor(post) {
  const author =
    post?.author ||
    post?.user ||
    post?.creator ||
    post?.owner ||
    {};

  const name =
    author?.display_name ||
    author?.displayName ||
    author?.full_name ||
    author?.fullName ||
    author?.name ||
    post?.author_name ||
    post?.authorName ||
    post?.username ||
    "Tribe User";

  const username =
    author?.username ||
    author?.handle ||
    post?.author_username ||
    post?.authorUsername ||
    post?.username ||
    "";

  const avatar =
    author?.avatar_url ||
    author?.avatarUrl ||
    author?.avatar ||
    author?.profile_image ||
    author?.profileImage ||
    author?.profile_picture ||
    author?.profilePicture ||
    post?.author_avatar ||
    post?.authorAvatar ||
    "";

  return {
    name,
    username,
    avatar,
  };
}

function getPostMedia(post) {
  const directMedia =
    post?.media ||
    post?.media_asset ||
    post?.mediaAsset ||
    post?.attachment ||
    post?.attachments;

  if (Array.isArray(directMedia)) {
    return directMedia[0] || null;
  }

  if (directMedia && typeof directMedia === "object") {
    return directMedia;
  }

  if (
    post?.media_url ||
    post?.mediaUrl ||
    post?.image_url ||
    post?.imageUrl ||
    post?.video_url ||
    post?.videoUrl
  ) {
    return {
      url:
        post?.media_url ||
        post?.mediaUrl ||
        post?.image_url ||
        post?.imageUrl ||
        post?.video_url ||
        post?.videoUrl,
      thumbnail_url:
        post?.thumbnail_url ||
        post?.thumbnailUrl ||
        post?.thumbnail,
      media_type:
        post?.media_type ||
        post?.mediaType ||
        post?.type,
    };
  }

  return null;
}

function getNumber(value) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : 0;
  }

  if (Array.isArray(value)) {
    return value.length;
  }

  if (value && typeof value === "object") {
    if (typeof value.count === "number") {
      return value.count;
    }

    if (typeof value.length === "number") {
      return value.length;
    }
  }

  return 0;
}

function formatNumber(value) {
  const number = getNumber(value);

  if (number >= 1_000_000) {
    return `${(number / 1_000_000).toFixed(1)}M`;
  }

  if (number >= 1_000) {
    return `${(number / 1_000).toFixed(1)}K`;
  }

  return String(number);
}

function getInitials(name) {
  const value = String(name || "Tribe User")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (value.length === 0) {
    return "TU";
  }

  if (value.length === 1) {
    return value[0].slice(0, 2).toUpperCase();
  }

  return `${value[0][0]}${value[1][0]}`.toUpperCase();
}

function formatDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
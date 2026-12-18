// ============================================================
// src/components/section/advertising/AdvertisingFormatPage.jsx
// ============================================================


import {
  ArrowRight,
  ExternalLink,
  Image as ImageIcon,
  Layers3,
  Loader2,
  Newspaper,
  Smartphone,
  FileText,
  Megaphone,
  Users,
  Target,
  Smartphone as AppIcon,
} from "lucide-react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import advertiserApi from "../../../services/advertiserApi";

function getFormatDetails(item) {
  const details = {
    sponsored_article: {
      icon: FileText,
      label: "Sponsored editorial content",
      explanation:
        "A dedicated sponsored article that tells your brand story.",
      features: [
        "Dedicated article content",
        "Brand or product storytelling",
        "Clearly disclosed sponsored content",
      ],
    },

    featured_promotion: {
      icon: Megaphone,
      label: "Multi-placement promotion",
      explanation:
        "Promote a campaign, product, or announcement through supported Superior News placements.",
      features: [
        "Choose supported placements",
        "Image or video creatives",
        "Campaign-focused promotion",
      ],
    },

    community_promotion: {
      icon: Users,
      label: "Community-focused promotion",
      explanation:
        "Create a campaign intended for relevant Tribe community experiences.",
      features: [
        "Community-focused messaging",
        "Supported feed placements",
        "Image or video creatives",
      ],
    },

    brand_campaign: {
      icon: Target,
      label: "Broader brand campaign",
      explanation:
        "Coordinate your brand promotion across multiple supported Tribe placements.",
      features: [
        "Multiple supported placements",
        "Image or video creatives",
        "Brand awareness campaigns",
      ],
    },

    app_promotion: {
      icon: AppIcon,
      label: "App and digital product promotion",
      explanation:
        "Promote an app, website, or digital service to the Tribe audience.",
      features: [
        "App and website promotion",
        "Feed and community-feed placements",
        "Reels placement where supported",
      ],
    },
  };

  return details[item.id] || {
    icon: Layers3,
    label: "Advertising campaign",
    explanation: item.description,
    features: [],
  };
}

/*sponsored_post: {
      icon: ImageIcon,
      label: "Sponsored social content",
      explanation:
        "Promote your business or announcement through sponsored Tribe content.",
      features: [
        "Image or video creatives",
        "Feed or community-feed placement",
        "Product and service promotion",
      ],
    },*/

export default function AdvertisingFormatPage({
  type,
}) {
  const navigate = useNavigate();

  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isCrossPlatform =
    type === "cross-platform";

  const isSuperiorNews =
    type === "superior-news";

  const platformId =
    isSuperiorNews
      ? "superior-news"
      : "tribe";

  useEffect(() => {
    let mounted = true;

    const loadCatalog = async () => {
      try {
        setLoading(true);
        setError("");

        const response =
          await advertiserApi.get(
            "/api/advertising/requests/catalog"
          );

        const data = response.data;

        console.log(
          "[Advertising Catalog]",
          data
        );

        if (!data?.success) {
          throw new Error(
            data?.error ||
              data?.message ||
              "Unable to load advertising catalog."
          );
        }

        if (!mounted) {
          return;
        }

        setCatalog(
          Array.isArray(data.platforms)
            ? data.platforms
            : []
        );
      } catch (err) {
        console.error(
          "Failed to load advertising catalog:",
          err
        );

        if (!mounted) {
          return;
        }

        setError(
          err?.response?.data?.error ||
            err?.response?.data?.message ||
            err?.message ||
            "Unable to load advertising catalog."
        );
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadCatalog();

    return () => {
      mounted = false;
    };
  }, []);

  const superiorNews =
    useMemo(
      () =>
        catalog.find(
          (platform) =>
            platform.id === "superior-news"
        ) || null,
      [catalog]
    );

  const tribe =
    useMemo(
      () =>
        catalog.find(
          (platform) =>
            platform.id === "tribe"
        ) || null,
      [catalog]
    );

  const selectedPlatform =
    useMemo(
      () =>
        catalog.find(
          (platform) =>
            platform.id === platformId
        ) || null,
      [catalog, platformId]
    );

  const handleSelect = (item) => {
    if (!item?.platform || !item?.id) {
      console.error(
        "[Advertising Format] Invalid selection:",
        item
      );
      return;
    }
  
    const params = new URLSearchParams();
  
    params.set("platform", item.platform);
  
    if (item.type === "placement") {
      params.set("placement", item.id);
    } else if (item.type === "format") {
      params.set("format", item.id);
    } else {
      console.error(
        "[Advertising Format] Unknown item type:",
        item
      );
      return;
    }
  
    console.log(
      "[Advertising Format] Selected:",
      {
        platform: item.platform,
        type: item.type,
        id: item.id,
        url: `/advertise/request?${params.toString()}`,
      }
    );
  
    navigate(
      `/advertise/request?${params.toString()}`
    );
  };

  return (
    <main className="min-h-screen bg-gray-900 text-white">

      <Hero
        type={type}
        isCrossPlatform={
          isCrossPlatform
        }
        isSuperiorNews={
          isSuperiorNews
        }
      />

      {loading ? (
        <CatalogLoading />
      ) : error ? (
        <CatalogError
          message={error}
        />
      ) : isCrossPlatform ? (
        <>
          <PlatformSection
            title={
              superiorNews?.name ||
              "Superior News"
            }
            eyebrow="News Platform"
            description={
              superiorNews?.description ||
              "Advertising opportunities across Superior News."
            }
            icon={
              <Newspaper className="h-5 w-5" />
            }
            platform={superiorNews}
            onSelect={handleSelect}
          />

          <PlatformSection
            title={
              tribe?.name ||
              "Tribe"
            }
            eyebrow="Social Platform"
            description={
              tribe?.description ||
              "Advertising opportunities across Tribe."
            }
            icon={
              <Smartphone className="h-5 w-5" />
            }
            platform={tribe}
            dark
            onSelect={handleSelect}
          />
        </>
      ) : (
        <PlatformSection
          title={
            selectedPlatform?.name ||
            (isSuperiorNews
              ? "Superior News"
              : "Tribe")
          }
          eyebrow={
            isSuperiorNews
              ? "Superior News"
              : "Tribe"
          }
          description={
            selectedPlatform?.description ||
            (isSuperiorNews
              ? "Choose an advertising opportunity across Superior News."
              : "Choose an advertising opportunity across Tribe.")
          }
          icon={
            isSuperiorNews ? (
              <Newspaper className="h-5 w-5" />
            ) : (
              <Smartphone className="h-5 w-5" />
            )
          }
          platform={selectedPlatform}
          onSelect={handleSelect}
        />
      )}

      <section className="border-t border-white/10 px-6 py-20">
        <div className="mx-auto max-w-4xl text-center">

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
            <Layers3 className="h-6 w-6" />
          </div>

          <h2 className="mt-6 text-3xl font-black">
            Want to combine multiple placements?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl leading-7 text-gray-500">
            Start with one advertising opportunity
            and add additional Superior News or Tribe
            placements from the campaign builder.
          </p>

          <Link
            to="/advertise/cross-platform"
            className="mt-7 inline-flex items-center gap-2 rounded-xl border border-white/10 px-6 py-3 font-bold text-gray-300 transition hover:bg-white/5"
          >
            Explore All Formats
            <ArrowRight className="h-4 w-4" />
          </Link>

        </div>
      </section>

    </main>
  );
}

function Hero({
  isCrossPlatform,
  isSuperiorNews,
}) {
  const eyebrow =
    isCrossPlatform
      ? "Cross-Platform Advertising"
      : isSuperiorNews
        ? "Superior News"
        : "Tribe";

  const title =
    isCrossPlatform
      ? "Build a campaign across Superior News and Tribe."
      : isSuperiorNews
        ? "Advertise on Superior News."
        : "Advertise on Tribe.";

  const description =
    isCrossPlatform
      ? "Choose advertising opportunities from both platforms and combine them into one coordinated campaign."
      : isSuperiorNews
        ? "Put your brand alongside digital news and content through advertising and promotional opportunities."
        : "Connect your brand with people through social, community and content-driven advertising opportunities.";

  return (
    <section className="border-b border-white/10 px-6 py-20 sm:py-24">

      <div className="mx-auto max-w-5xl text-center">

        <p className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-400">
          {eyebrow}
        </p>

        <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
          {title}
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-gray-400 sm:text-lg">
          {description}
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">

          {isCrossPlatform ? (
            <Link
              to="/advertise/request"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-bold transition hover:bg-indigo-500"
            >
              Start Campaign
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              to="/advertise/cross-platform"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-6 py-3 font-bold text-gray-300 transition hover:bg-white/5"
            >
              Explore Other Formats
            </Link>
          )}

          <a
            href={
              isSuperiorNews
                ? "https://superiornews.app"
                : isCrossPlatform
                  ? "/platforms"
                  : "https://tribe-app.app"
            }
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-6 py-3 font-bold text-gray-300 transition hover:bg-white/5"
          >
            Visit{" "}
            {isCrossPlatform
              ? "Our Platforms"
              : isSuperiorNews
                ? "Superior News"
                : "Tribe"}

            <ExternalLink className="h-4 w-4" />
          </a>

        </div>

      </div>

    </section>
  );
}


// ============================================================
// PLATFORM SECTION
// ============================================================

function PlatformSection({
  title,
  eyebrow,
  description,
  icon,
  platform,
  dark = false,
  onSelect,
}) {
  if (!platform) {
    return null;
  }

  const placements =
    Array.isArray(platform.placements)
      ? platform.placements
      : [];

  const formats =
    Array.isArray(platform.formats)
      ? platform.formats
      : [];

  return (
    <section
      className={`px-6 py-24 ${
        dark
          ? "border-y border-white/10 bg-white/[0.02]"
          : ""
      }`}
    >
      <div className="mx-auto max-w-7xl">

        <div className="max-w-2xl">

          <div className="flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              {icon}
            </div>

            <p className="text-sm font-bold uppercase tracking-widest text-indigo-400">
              {eyebrow}
            </p>

          </div>

          <h2 className="mt-4 text-3xl font-black sm:text-4xl">
            {title}
          </h2>

          <p className="mt-4 leading-7 text-gray-500">
            {description}
          </p>

        </div>


        {/* ==================================================
            PHYSICAL PLACEMENTS
        ================================================== */}

        {placements.length > 0 && (
          <>
            <div className="mt-12">

              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-600">
                Advertising Placements
              </p>

              <h3 className="mt-2 text-xl font-black">
                Physical inventory
              </h3>

            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">

              {placements.map(
                (placement) => (
                  <FormatCard
                    key={`${placement.platform}:${placement.id}`}
                    item={placement}
                    onSelect={onSelect}
                  />
                )
              )}

            </div>
          </>
        )}


        {/* ==================================================
            HIGH-LEVEL FORMATS
        ================================================== */}

        {formats.length > 0 && (
          <>
            <div className="mt-16">

              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-600">
                Advertising Formats
              </p>

              <h3 className="mt-2 text-xl font-black">
                Campaign formats
              </h3>

            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">

              {formats.map(
                (format) => (
                  <FormatCard
                    key={`${format.platform}:${format.id}`}
                    item={format}
                    onSelect={onSelect}
                  />
                )
              )}

            </div>
          </>
        )}

      </div>
    </section>
  );
}


// ============================================================
// FORMAT CARD
// ============================================================

function FormatCard({
  item,
  onSelect,
}) {
  const isPlacement =
    item.type === "placement";

  const hasDimensions =
    isPlacement &&
    Number.isFinite(Number(item.width)) &&
    Number.isFinite(Number(item.height));

  const mediaTypes =
    Array.isArray(item.media_types)
      ? item.media_types
      : [];

  const details =
    !isPlacement
      ? getFormatDetails(item)
      : null;

  const FormatIcon =
    details?.icon || ImageIcon;

  const formatPlacements =
    Array.isArray(item.available_placements)
      ? item.available_placements
      : [];

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition duration-300 hover:-translate-y-1 hover:border-indigo-400/30">

      {/* Header / Preview */}

      <div className="relative flex min-h-44 items-center justify-center overflow-hidden border-b border-white/5 bg-gradient-to-br from-indigo-950/70 via-gray-950 to-gray-900 p-8">

        <div className="text-center">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-400/20 bg-indigo-500/10 text-indigo-300 transition group-hover:scale-105">
            {isPlacement ? (
              <ImageIcon className="h-8 w-8" />
            ) : (
              <FormatIcon className="h-8 w-8" />
            )}
          </div>

          <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-gray-500">
            {isPlacement
              ? "Advertising placement"
              : "Campaign format"}
          </p>

          <p className="mt-1 text-sm font-semibold text-gray-300">
            {item.name}
          </p>

        </div>

        {item.recommended && (
          <span className="absolute right-4 top-4 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            Recommended
          </span>
        )}

      </div>


      {/* Content */}

      <div className="flex flex-1 flex-col p-6">

        <p className="text-xs font-bold uppercase tracking-[0.15em] text-indigo-400">
          {item.platform === "tribe"
            ? "Tribe"
            : "Superior News"}
        </p>

        <h3 className="mt-2 text-xl font-black leading-tight text-white">
          {item.name}
        </h3>

        <p className="mt-3 text-sm leading-7 text-gray-400">
          {item.description}
        </p>


        {/* Campaign-format explanation */}

        {!isPlacement && details && (
          <div className="mt-5 rounded-xl border border-white/10 bg-gray-950/60 p-4">

            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              What this means
            </p>

            <p className="mt-2 text-sm leading-6 text-gray-300">
              {details.explanation}
            </p>

            {details.features.length > 0 && (
              <ul className="mt-4 space-y-2">

                {details.features.map(
                  (feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-sm text-gray-400"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />

                      <span>
                        {feature}
                      </span>
                    </li>
                  )
                )}

              </ul>
            )}

          </div>
        )}


        {/* Physical-placement specifications only */}

        {isPlacement && (
          <div className="mt-5 space-y-3">

            {hasDimensions && (
              <div className="grid grid-cols-2 gap-3">

                <div className="rounded-xl border border-white/10 bg-gray-950/60 p-3">

                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                    Dimensions
                  </p>

                  <p className="mt-1 text-sm font-bold text-gray-200">
                    {item.width} × {item.height}px
                  </p>

                </div>

                {item.ratio && (
                  <div className="rounded-xl border border-white/10 bg-gray-950/60 p-3">

                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                      Aspect ratio
                    </p>

                    <p className="mt-1 text-sm font-bold text-gray-200">
                      {item.ratio}
                    </p>

                  </div>
                )}

              </div>
            )}

          </div>
        )}


        {/* Supported media */}

        {mediaTypes.length > 0 && (
          <div className="mt-5">

            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
              Supported creative
            </p>

            <div className="flex flex-wrap gap-2">

              {mediaTypes.map(
                (mediaType) => (
                  <span
                    key={mediaType}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-semibold capitalize text-gray-300"
                  >
                    {mediaType}
                  </span>
                )
              )}

            </div>

          </div>
        )}


        {/* Compatible placements for formats */}

        {!isPlacement && formatPlacements.length > 0 && (
          <div className="mt-5">

            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
              Available placements
            </p>

            <div className="flex flex-wrap gap-2">

              {formatPlacements.map(
                (placement) => (
                  <span
                    key={placement}
                    className="rounded-lg border border-indigo-400/15 bg-indigo-400/5 px-2.5 py-1.5 text-xs font-medium text-indigo-200"
                  >
                    {formatPlacementName(placement)}
                  </span>
                )
              )}

            </div>

          </div>
        )}


        {/* Price: placements only */}

        {isPlacement &&
          item.base_price != null && (
            <div className="mt-6 border-t border-white/10 pt-5">

              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                Starting placement price
              </p>

              <p className="mt-1 text-2xl font-black text-white">
                {formatCurrency(
                  item.base_price,
                  item.base_currency
                )}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Final campaign cost depends on the selected options.
              </p>

            </div>
          )}


        {/* Action */}

        <div className="mt-auto pt-6">

          <button
            type="button"
            onClick={() => onSelect(item)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-500"
          >
            {isPlacement
              ? "Choose Placement"
              : "Select Format"}

            <ArrowRight className="h-4 w-4" />

          </button>

        </div>

      </div>

    </article>
  );
}


function formatPlacementName(placement) {
  return placement
    .split("_")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() +
        word.slice(1)
    )
    .join(" ");
}


// ============================================================
// LOADING
// ============================================================

function CatalogLoading() {
  return (
    <section className="px-6 py-24">

      <div className="mx-auto flex max-w-7xl items-center justify-center">

        <div className="flex items-center gap-3 text-gray-500">

          <Loader2 className="h-5 w-5 animate-spin" />

          <span className="text-sm font-semibold">
            Loading advertising options...
          </span>

        </div>

      </div>

    </section>
  );
}


// ============================================================
// ERROR
// ============================================================

function CatalogError({
  message,
}) {
  return (
    <section className="px-6 py-24">

      <div className="mx-auto max-w-xl rounded-2xl border border-red-400/20 bg-red-400/5 p-6 text-center">

        <h2 className="text-lg font-black text-red-300">
          Unable to load advertising options
        </h2>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          {message}
        </p>

      </div>

    </section>
  );
}

function formatCurrency(
  amount,
  currency
) {
  const numericAmount =
    Number(amount);

  if (!Number.isFinite(numericAmount)) {
    return "";
  }

  try {
    return new Intl.NumberFormat(
      "en-NG",
      {
        style: "currency",
        currency:
          currency || "NGN",
        maximumFractionDigits: 0,
      }
    ).format(numericAmount);
  } catch {
    return `${currency || "NGN"} ${numericAmount.toLocaleString()}`;
  }
}
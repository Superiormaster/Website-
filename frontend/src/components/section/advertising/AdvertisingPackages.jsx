// src/components/section/advertising/AdvertisingPackages.jsx

import {
  ArrowRight,
  Check,
  Layers3,
  Loader2,
  Megaphone,
  Newspaper,
  Smartphone,
  Sparkles,
  Target,
  Wallet,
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

const PLATFORM_DETAILS = {
  "superior-news": {
    name: "Superior News",
    description:
      "Reach readers through news, articles, and digital content.",
    icon: Newspaper,
  },

  tribe: {
    name: "Tribe",
    description:
      "Promote your brand through feeds, communities, Reels, and other supported placements.",
    icon: Smartphone,
  },
};

const FORMAT_DESCRIPTIONS = {
  sponsored_article: {
    summary:
      "Tell your brand story through a dedicated sponsored article.",
    suitableFor:
      "Company announcements, product introductions, brand stories, and educational content.",
  },

  featured_promotion: {
    summary:
      "Promote a product, service, campaign, or announcement through supported Superior News placements.",
    suitableFor:
      "Businesses and organizations seeking additional visibility for a specific campaign.",
  },

  community_promotion: {
    summary:
      "Design a promotion for relevant Tribe community experiences.",
    suitableFor:
      "Products, services, events, and campaigns related to community interests.",
  },

  brand_campaign: {
    summary:
      "Coordinate a brand campaign across multiple supported Tribe placements.",
    suitableFor:
      "Brand awareness, product launches, and broader promotional campaigns.",
  },

  app_promotion: {
    summary:
      "Promote an application, website, digital product, or online service on Tribe.",
    suitableFor:
      "App installs, website awareness, and digital product promotion.",
  },
};

/*sponsored_post: {
    summary:
      "Promote a product, service, or announcement through sponsored content on Tribe.",
    suitableFor:
      "Product promotion, business announcements, and promotional messages.",
  },*/

const PLACEMENT_LABELS = {
  homepage_banner: "Homepage Banner",
  article_banner: "Article Banner",
  in_content: "In-Content",
  in_feed: "In Feed",
  reels: "Reels",
  community_feed: "Community Feed",
  sports: "Tribe Sports",
  challenges: "Tribe Challenges",
};

export default function AdvertisingPackages() {
  const navigate = useNavigate();

  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadCatalog() {
      try {
        setLoading(true);
        setError("");

        const response = await advertiserApi.get(
          "/api/advertising/requests/catalog"
        );

        const data = response.data;

        if (!data?.success) {
          throw new Error(
            data?.error ||
              data?.message ||
              "Unable to load advertising packages."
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
        if (!mounted) {
          return;
        }

        setError(
          err?.response?.data?.error ||
            err?.response?.data?.message ||
            err?.message ||
            "Unable to load advertising packages."
        );
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadCatalog();

    return () => {
      mounted = false;
    };
  }, []);

  const placementCount = useMemo(
    () =>
      catalog.reduce(
        (total, platform) =>
          total +
          (Array.isArray(platform.placements)
            ? platform.placements.length
            : 0),
        0
      ),
    [catalog]
  );

  const formatCount = useMemo(
    () =>
      catalog.reduce(
        (total, platform) =>
          total +
          (Array.isArray(platform.formats)
            ? platform.formats.length
            : 0),
        0
      ),
    [catalog]
  );

  const startSinglePlacement = (placement) => {
    if (!placement?.platform || !placement?.id) {
      return;
    }

    const params = new URLSearchParams();

    params.set("platform", placement.platform);
    params.set("placement", placement.id);

    navigate(
      `/advertise/request?${params.toString()}`
    );
  };

  const startFormat = (format) => {
    if (!format?.platform || !format?.id) {
      return;
    }

    const params = new URLSearchParams();

    params.set("platform", format.platform);
    params.set("format", format.id);

    navigate(
      `/advertise/request?${params.toString()}`
    );
  };

  const startCombinedCampaign = () => {
    navigate("/advertise/request");
  };

  return (
    <main className="min-h-screen bg-gray-900 text-white">

      {/* HERO */}

      <section className="relative overflow-hidden border-b border-white/10 px-6 py-20 sm:py-28">

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-950/50 via-gray-900 to-gray-900" />

        <div className="relative mx-auto max-w-5xl text-center">

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-400/20 bg-indigo-500/10 text-indigo-300">
            <Megaphone className="h-7 w-7" />
          </div>

          <p className="mt-6 text-xs font-bold uppercase tracking-[0.25em] text-indigo-400">
            Superior Ads
          </p>

          <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
            Advertising Packages
          </h1>

          <p className="mx-auto mt-6 max-w-3xl text-base leading-8 text-gray-400 sm:text-lg">
            Choose a single advertising placement or combine
            multiple placements across Superior News and Tribe.
            Find an advertising format that fits your campaign
            and build it around your goals.
          </p>

          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">

            <button
              type="button"
              onClick={startCombinedCampaign}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 font-bold text-white transition hover:bg-indigo-500"
            >
              Build Your Campaign
              <ArrowRight className="h-4 w-4" />
            </button>

            <a
              href="#placement-options"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-6 py-3.5 font-bold text-gray-300 transition hover:bg-white/5"
            >
              Explore Packages
            </a>

          </div>

          {!loading && !error && (
            <div className="mt-10 flex flex-wrap justify-center gap-3">

              <StatBadge
                value={catalog.length}
                label="Platforms"
              />

              <StatBadge
                value={placementCount}
                label="Placements"
              />

              <StatBadge
                value={formatCount}
                label="Campaign formats"
              />

            </div>
          )}

        </div>

      </section>


      {/* PACKAGE TYPES */}

      <section className="px-6 py-20">

        <div className="mx-auto max-w-7xl">

          <SectionHeading
            eyebrow="Choose your approach"
            title="Three ways to advertise"
            description="Start with one placement, combine several placements, or select a campaign format that matches your promotional needs."
          />

          <div className="mt-12 grid gap-6 md:grid-cols-3">

            <PackageTypeCard
              icon={Target}
              number="01"
              title="Single Placement"
              description="Choose one advertising location on Superior News or Tribe."
              examples={[
                "Superior News homepage banner",
                "Tribe in-feed advertisement",
                "Article or community-feed placement",
              ]}
              action="Explore Placements"
              href="#placement-options"
            />

            <PackageTypeCard
              icon={Layers3}
              number="02"
              title="Combined Placements"
              description="Build one campaign using multiple compatible advertising placements."
              examples={[
                "Combine multiple placements",
                "Use both platforms in one campaign",
                "Review the combined campaign cost",
              ]}
              action="Build Combined Campaign"
              onClick={startCombinedCampaign}
              featured
            />

            <PackageTypeCard
              icon={Sparkles}
              number="03"
              title="Campaign Formats"
              description="Choose a promotional service designed for a specific campaign purpose."
              examples={[
                "Sponsored Article",
                "Sponsored Post",
                "Brand or App Promotion",
              ]}
              action="Explore Formats"
              href="#campaign-formats"
            />

          </div>

        </div>

      </section>


      {/* LOADING / ERROR */}

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => window.location.reload()}
        />
      ) : (
        <>

          {/* SINGLE PLACEMENTS */}

          <section
            id="placement-options"
            className="scroll-mt-20 border-y border-white/10 bg-white/[0.02] px-6 py-20"
          >

            <div className="mx-auto max-w-7xl">

              <SectionHeading
                eyebrow="Advertising inventory"
                title="Choose a single placement"
                description="Select where you want your advertisement to appear. Each placement displays its configured starting price and available creative specifications."
              />

              <div className="mt-12 space-y-16">

                {catalog.map((platform) => {
                  const details =
                    PLATFORM_DETAILS[platform.id];

                  const PlatformIcon =
                    details?.icon || Megaphone;

                  const placements =
                    Array.isArray(platform.placements)
                      ? platform.placements
                      : [];

                  return (
                    <div key={platform.id}>

                      <div className="flex items-start gap-4">

                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-500/10 text-indigo-300">
                          <PlatformIcon className="h-6 w-6" />
                        </div>

                        <div>

                          <h3 className="text-2xl font-black">
                            {platform.name}
                          </h3>

                          <p className="mt-2 max-w-2xl text-sm leading-7 text-gray-400">
                            {platform.description}
                          </p>

                        </div>

                      </div>

                      {placements.length > 0 ? (
                        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

                          {placements.map((placement) => (
                            <PlacementPackageCard
                              key={`${platform.id}:${placement.id}`}
                              placement={placement}
                              onSelect={startSinglePlacement}
                            />
                          ))}

                        </div>
                      ) : (
                        <p className="mt-6 text-sm text-gray-500">
                          No placements are currently listed for this platform.
                        </p>
                      )}

                    </div>
                  );
                })}

              </div>

            </div>

          </section>


          {/* COMBINED PLACEMENTS */}

          <section className="px-6 py-20">

            <div className="mx-auto max-w-6xl">

              <div className="overflow-hidden rounded-3xl border border-indigo-400/20 bg-gradient-to-br from-indigo-950/70 via-gray-900 to-gray-900 p-7 sm:p-12">

                <div className="grid gap-10 md:grid-cols-[1fr_auto] md:items-center">

                  <div>

                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                      <Layers3 className="h-6 w-6" />
                    </div>

                    <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-indigo-300">
                      One campaign, multiple placements
                    </p>

                    <h2 className="mt-3 text-3xl font-black sm:text-4xl">
                      Combine placements to build your campaign.
                    </h2>

                    <p className="mt-5 max-w-2xl text-sm leading-7 text-gray-400 sm:text-base">
                      Select compatible advertising locations
                      from Superior News, Tribe, or both. Review
                      the available options and let the campaign
                      builder calculate the total from the
                      configured placement prices.
                    </p>

                    <div className="mt-6 grid gap-3 sm:grid-cols-2">

                      <FeatureItem>
                        Multiple placements in one campaign
                      </FeatureItem>

                      <FeatureItem>
                        Superior News and Tribe options
                      </FeatureItem>

                      <FeatureItem>
                        Combined price calculation
                      </FeatureItem>

                      <FeatureItem>
                        Campaign configuration in one place
                      </FeatureItem>

                    </div>

                  </div>

                  <div className="md:min-w-52">

                    <button
                      type="button"
                      onClick={startCombinedCampaign}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-4 font-bold transition hover:bg-indigo-500"
                    >
                      Build Campaign
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="mt-3 text-center text-xs leading-5 text-gray-500">
                      Choose your placements in the campaign builder.
                    </p>

                  </div>

                </div>

              </div>

            </div>

          </section>


          {/* CAMPAIGN FORMATS */}

          <section
            id="campaign-formats"
            className="scroll-mt-20 border-y border-white/10 bg-white/[0.02] px-6 py-20"
          >

            <div className="mx-auto max-w-7xl">

              <SectionHeading
                eyebrow="Advertising services"
                title="Explore campaign formats"
                description="Campaign formats describe the type of promotion you want to run. Available placements, pricing, and requirements depend on the selected format."
              />

              <div className="mt-12 space-y-16">

                {catalog.map((platform) => {
                  const formats =
                    Array.isArray(platform.formats)
                      ? platform.formats
                      : [];

                  if (!formats.length) {
                    return null;
                  }

                  return (
                    <div key={platform.id}>

                      <h3 className="text-2xl font-black">
                        {platform.name}
                      </h3>

                      <p className="mt-2 text-sm text-gray-400">
                        Choose a campaign format available on this platform.
                      </p>

                      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

                        {formats.map((format) => (
                          <CampaignFormatCard
                            key={`${platform.id}:${format.id}`}
                            format={format}
                            onSelect={startFormat}
                          />
                        ))}

                      </div>

                    </div>
                  );
                })}

              </div>

            </div>

          </section>

        </>
      )}


      {/* FINAL CTA */}

      <section className="px-6 py-20">

        <div className="mx-auto max-w-4xl text-center">

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-300">
            <Wallet className="h-6 w-6" />
          </div>

          <h2 className="mt-6 text-3xl font-black sm:text-4xl">
            Ready to create your campaign?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-gray-400 sm:text-base">
            Choose your advertising platform, select the
            placements or campaign format you need, and
            continue to the campaign builder.
          </p>

          <button
            type="button"
            onClick={startCombinedCampaign}
            className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-7 py-4 font-bold transition hover:bg-indigo-500"
          >
            Explore Campaign Options
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="mt-4 text-xs leading-5 text-gray-500">
            Prices shown for individual placements are
            based on the current catalog configuration.
          </p>

        </div>

      </section>

    </main>
  );
}


// ============================================================
// SECTION HEADING
// ============================================================

function SectionHeading({
  eyebrow,
  title,
  description,
}) {
  return (
    <div className="max-w-3xl">

      <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
        {eyebrow}
      </p>

      <h2 className="mt-3 text-3xl font-black sm:text-4xl">
        {title}
      </h2>

      <p className="mt-4 text-sm leading-7 text-gray-400 sm:text-base">
        {description}
      </p>

    </div>
  );
}


// ============================================================
// PACKAGE TYPE CARD
// ============================================================

function PackageTypeCard({
  icon: Icon,
  number,
  title,
  description,
  examples,
  action,
  href,
  onClick,
  featured = false,
}) {
  const content = (
    <article
      className={`flex h-full flex-col rounded-2xl border p-6 transition ${
        featured
          ? "border-indigo-400/30 bg-indigo-500/[0.07]"
          : "border-white/10 bg-white/[0.025] hover:border-white/20"
      }`}
    >

      <div className="flex items-center justify-between">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-300">
          <Icon className="h-6 w-6" />
        </div>

        <span className="text-sm font-black tracking-widest text-gray-600">
          {number}
        </span>

      </div>

      <h3 className="mt-6 text-xl font-black">
        {title}
      </h3>

      <p className="mt-3 text-sm leading-7 text-gray-400">
        {description}
      </p>

      <ul className="mt-5 space-y-3">

        {examples.map((example) => (
          <FeatureItem key={example}>
            {example}
          </FeatureItem>
        ))}

      </ul>

      <div className="mt-auto pt-7">

        <span className="inline-flex items-center gap-2 text-sm font-bold text-indigo-300">
          {action}
          <ArrowRight className="h-4 w-4" />
        </span>

      </div>

    </article>
  );

  if (href) {
    return (
      <a
        href={href}
        className="block h-full"
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="block h-full w-full text-left"
    >
      {content}
    </button>
  );
}


// ============================================================
// SINGLE PLACEMENT PACKAGE
// ============================================================

function PlacementPackageCard({
  placement,
  onSelect,
}) {
  const hasDimensions =
    placement.width != null &&
    placement.height != null;

  const mediaTypes =
    Array.isArray(placement.media_types)
      ? placement.media_types
      : [];

  return (
    <article className="flex h-full flex-col rounded-2xl border border-white/10 bg-gray-900/80 p-5 transition hover:border-indigo-400/30">

      <div className="flex items-start justify-between gap-3">

        <div>

          <p className="text-xs font-bold uppercase tracking-widest text-indigo-400">
            {placement.platform === "tribe"
              ? "Tribe"
              : "Superior News"}
          </p>

          <h4 className="mt-2 text-lg font-black">
            {placement.name}
          </h4>

        </div>

        {placement.recommended && (
          <span className="rounded-full border border-emerald-400/20 bg-emerald-400/5 px-2 py-1 text-[10px] font-bold uppercase text-emerald-300">
            Recommended
          </span>
        )}

      </div>

      <p className="mt-3 text-sm leading-7 text-gray-400">
        {placement.description}
      </p>

      {hasDimensions && (
        <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-3">

          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
            Creative dimensions
          </p>

          <p className="mt-1 text-sm font-bold text-gray-200">
            {placement.width} × {placement.height}px
          </p>

          {placement.ratio && (
            <p className="mt-1 text-xs text-gray-500">
              Aspect ratio: {placement.ratio}
            </p>
          )}

        </div>
      )}

      {mediaTypes.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">

          {mediaTypes.map((type) => (
            <span
              key={type}
              className="rounded-full border border-white/10 px-2.5 py-1 text-xs capitalize text-gray-300"
            >
              {type}
            </span>
          ))}

        </div>
      )}

      <div className="mt-auto border-t border-white/10 pt-5 mt-6">

        {placement.base_price != null && (
          <>
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
              Starting price
            </p>

            <p className="mt-1 text-2xl font-black text-white">
              {formatCurrency(
                placement.base_price,
                placement.base_currency
              )}
            </p>
          </>
        )}

        <button
          type="button"
          onClick={() => onSelect(placement)}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold transition hover:bg-indigo-500"
        >
          Choose Placement
          <ArrowRight className="h-4 w-4" />
        </button>

      </div>

    </article>
  );
}


// ============================================================
// CAMPAIGN FORMAT CARD
// ============================================================

function CampaignFormatCard({
  format,
  onSelect,
}) {
  const details =
    FORMAT_DESCRIPTIONS[format.id] || {};

  const mediaTypes =
    Array.isArray(format.media_types)
      ? format.media_types
      : [];

  const availablePlacements =
    Array.isArray(format.available_placements)
      ? format.available_placements
      : [];

  return (
    <article className="flex h-full flex-col rounded-2xl border border-white/10 bg-gray-900/80 p-6 transition hover:border-indigo-400/30">

      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-300">
        <Sparkles className="h-6 w-6" />
      </div>

      <h4 className="mt-5 text-xl font-black">
        {format.name}
      </h4>

      <p className="mt-3 text-sm leading-7 text-gray-400">
        {format.description}
      </p>

      {details.suitableFor && (
        <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4">

          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
            Suitable for
          </p>

          <p className="mt-2 text-sm leading-6 text-gray-300">
            {details.suitableFor}
          </p>

        </div>
      )}

      {mediaTypes.length > 0 && (
        <div className="mt-4">

          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
            Supported creative
          </p>

          <div className="flex flex-wrap gap-2">

            {mediaTypes.map((type) => (
              <span
                key={type}
                className="rounded-full border border-white/10 px-2.5 py-1 text-xs capitalize text-gray-300"
              >
                {type}
              </span>
            ))}

          </div>

        </div>
      )}

      {availablePlacements.length > 0 && (
        <div className="mt-5">

          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
            Supported placements
          </p>

          <div className="flex flex-wrap gap-2">

            {availablePlacements.map((placement) => (
              <span
                key={placement}
                className="rounded-lg border border-indigo-400/15 bg-indigo-400/5 px-2.5 py-1.5 text-xs text-indigo-200"
              >
                {PLACEMENT_LABELS[placement] ||
                  humanize(placement)}
              </span>
            ))}

          </div>

        </div>
      )}

      <div className="mt-auto pt-6">

        <button
          type="button"
          onClick={() => onSelect(format)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-4 py-3 text-sm font-bold text-indigo-200 transition hover:bg-indigo-500/20"
        >
          Select Format
          <ArrowRight className="h-4 w-4" />
        </button>

      </div>

    </article>
  );
}


// ============================================================
// SMALL COMPONENTS
// ============================================================

function FeatureItem({
  children,
}) {
  return (
    <li className="flex items-start gap-2 text-sm leading-6 text-gray-400">

      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />

      <span>
        {children}
      </span>

    </li>
  );
}


function StatBadge({
  value,
  label,
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">

      <p className="text-xl font-black text-white">
        {value}
      </p>

      <p className="mt-1 text-xs text-gray-500">
        {label}
      </p>

    </div>
  );
}


function LoadingState() {
  return (
    <section className="px-6 py-20">

      <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 text-gray-400">

        <Loader2 className="h-5 w-5 animate-spin" />

        <span className="text-sm font-semibold">
          Loading advertising packages...
        </span>

      </div>

    </section>
  );
}


function ErrorState({
  message,
  onRetry,
}) {
  return (
    <section className="px-6 py-20">

      <div className="mx-auto max-w-xl rounded-2xl border border-red-400/20 bg-red-400/5 p-6 text-center">

        <h2 className="text-lg font-black text-red-300">
          Unable to load advertising packages
        </h2>

        <p className="mt-3 text-sm leading-7 text-gray-400">
          {message}
        </p>

        <button
          type="button"
          onClick={onRetry}
          className="mt-5 rounded-xl bg-red-500/10 px-5 py-3 text-sm font-bold text-red-200 transition hover:bg-red-500/20"
        >
          Try Again
        </button>

      </div>

    </section>
  );
}


// ============================================================
// HELPERS
// ============================================================

function humanize(value) {
  return String(value)
    .split("_")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() +
        word.slice(1)
    )
    .join(" ");
}


function formatCurrency(
  amount,
  currency = "NGN"
) {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) {
    return "";
  }

  try {
    return new Intl.NumberFormat(
      "en-NG",
      {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }
    ).format(numericAmount);
  } catch {
    return `${currency} ${numericAmount.toLocaleString()}`;
  }
}
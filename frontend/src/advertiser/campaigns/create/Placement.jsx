import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Trash2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import advertiserApi from "../../../services/advertiserApi";

export default function Placement({
  campaign,
  format,
  onNext,
}) {
  const [catalog, setCatalog] = useState([]);
  const [targets, setTargets] = useState(() =>
    (campaign?.targets || []).map((target) => ({
      platform: target.platform,
      placement: target.placement,
    }))
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadCatalog() {
      try {
        setLoading(true);
        setError("");

        console.log(
          "[Placement] Fetching advertising catalog..."
        );

        const currency = campaign?.account_currency || "NGN";

        const response = await advertiserApi.get(
          "/api/advertising/requests/catalog",
          {
            params: { currency },
          }
        );
        
        const data = response.data;
        
        if (!data?.success) {
          throw new Error(
            data?.error || "Failed to load advertising catalog."
          );
        }

        if (mounted) {
          setCatalog(
            Array.isArray(data.platforms)
              ? data.platforms
              : []
          );
        }
      } catch (err) {
        console.error(
          "[Placement] Catalog request failed:",
          err
        );

        if (mounted) {
          setError(
            err?.response?.data?.error ||
              err?.response?.data?.message ||
              err?.message ||
              "Unable to load advertising placements."
          );
        }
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

  const selectedPlatformScope =
    campaign?.platform_scope ||
    campaign?.platform ||
    campaign?.targets?.[0]?.platform ||
    "both";
  
  const platforms = useMemo(() => {
    const normalizedCatalog = catalog.map((platform) => ({
      ...platform,
      placements: Array.isArray(platform.placements)
        ? platform.placements
        : [],
    }));
  
    // Both means the advertiser can choose placements
    // from Superior News and Tribe.
    if (selectedPlatformScope === "both") {
      return normalizedCatalog;
    }
  
    // Otherwise, show only the selected platform.
    return normalizedCatalog.filter(
      (platform) =>
        platform.id === selectedPlatformScope
    );
  }, [catalog, selectedPlatformScope]);

  const togglePlacement = (platform, placement) => {
    setTargets((current) => {
      const exists = current.some(
        (target) =>
          target.platform === platform &&
          target.placement === placement
      );

      if (exists) {
        return current.filter(
          (target) =>
            !(
              target.platform === platform &&
              target.placement === placement
            )
        );
      }

      return [
        ...current,
        {
          platform,
          placement,
        },
      ];
    });
  };

  const selectedCount = targets.length;

  const selectedText = useMemo(() => {
    if (!selectedCount) {
      return "No placements selected.";
    }

    return `${selectedCount} placement${
      selectedCount === 1 ? "" : "s"
    } selected`;
  }, [selectedCount]);
  
  useEffect(() => {
    const allowedPlatforms =
      selectedPlatformScope === "both"
        ? ["superior-news", "tribe"]
        : [selectedPlatformScope];
  
    setTargets(
      (campaign?.targets || [])
        .filter((target) =>
          allowedPlatforms.includes(target.platform)
        )
        .map((target) => ({
          platform: target.platform,
          placement: target.placement,
        }))
    );
  }, [
    campaign?.targets,
    selectedPlatformScope,
  ]);

  const handleContinue = () => {
    if (!targets.length) {
      return;
    }

    onNext({
      targets,
    });
  };
  
  const formatPrice = (price, currency) => {
    if (price == null || !currency) {
      return "Price unavailable";
    }
  
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(price);
  };
  
  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 text-gray-400">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading advertising placements...
      </div>
    );
  }
  
  if (error && !catalog.length) {
    return (
      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-8">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-400" />
  
          <div>
            <h2 className="font-bold">
              Unable to load placements
            </h2>
  
            <p className="mt-2 text-sm text-gray-400">
              {error}
            </p>
  
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-indigo-600 px-5 py-3 font-bold text-white"
            >
              Retry
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">

      {/* Main */}

      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">

        <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
          Step 2
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Choose where your campaign appears
        </h2>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Select one or more advertising placements.
        </p>

        <div className="mt-8 space-y-8">
          {platforms.map((platform) => {
            const availablePlacements = platform.placements;
        
            if (!availablePlacements.length) {
              return null;
            }
        
            return (
              <div key={platform.id}>
                <div>
                  <h3 className="font-black">
                    {platform.name}
                  </h3>
        
                  <p className="mt-1 text-sm text-gray-600">
                    {platform.description}
                  </p>
                </div>
        
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {availablePlacements.map((placement) => {
                    const selected = targets.some(
                      (target) =>
                        target.platform === platform.id &&
                        target.placement === placement.id
                    );
        
                    return (
                      <button
                        key={placement.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          togglePlacement(
                            platform.id,
                            placement.id
                          )
                        }
                        className={[
                          "rounded-2xl border p-5 text-left transition",
                          selected
                            ? "border-indigo-500 bg-indigo-500/10"
                            : "border-white/10 bg-gray-900/50 hover:border-white/20",
                        ].join(" ")}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="font-black">
                              {placement.name}
                            </p>
        
                            <p className="mt-2 text-sm leading-6 text-gray-500">
                              {placement.description}
                            </p>
        
                            {placement.width && placement.height && (
                              <p className="mt-2 text-xs text-gray-600">
                                {placement.width} × {placement.height}
                                {placement.ratio
                                  ? ` · ${placement.ratio}`
                                  : ""}
                              </p>
                            )}
        
                            {placement.base_price != null && (
                              <p className="mt-3 text-sm font-bold text-indigo-300">
                                {formatPrice(placement.price, placement.currency)}
                              </p>
                            )}
                          </div>
        
                          <span
                            className={[
                              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                              selected
                                ? "border-indigo-400 bg-indigo-600"
                                : "border-white/10",
                            ].join(" ")}
                          >
                            {selected && (
                              <Check className="h-3.5 w-3.5" />
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-6">

          <p className="text-sm text-gray-500">
            {selectedText}
          </p>

          <button
            type="button"
            onClick={handleContinue}
            disabled={!targets.length}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-bold disabled:cursor-not-allowed disabled:opacity-40"
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>

        </div>
      </section>

      {/* Selected placements */}

      <aside className="h-fit rounded-3xl border border-white/10 bg-white/[0.03] p-6">

        <p className="text-xs font-bold uppercase tracking-widest text-indigo-400">
          Selected
        </p>

        <div className="mt-5 space-y-3">

          {!targets.length && (
            <p className="text-sm text-gray-600">
              Nothing selected yet.
            </p>
          )}

          {targets.map((target) => (
            <div
              key={`${target.platform}-${target.placement}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-gray-900/60 p-3"
            >
              <div>
                <p className="text-xs font-bold text-indigo-400">
                  {target.platform === "superior-news"
                    ? "Superior News"
                    : "Tribe"}
                </p>

                <p className="mt-1 text-sm font-bold">
                  {target.placement}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  togglePlacement(
                    target.platform,
                    target.placement
                  )
                }
                className="rounded-lg p-2 text-gray-600 hover:bg-white/5 hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}

        </div>
      </aside>

    </div>
  );
}
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Eye,
  MousePointerClick,
  Target,
  TrendingUp,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import advertiserApi from "../../../services/advertiserApi";

const money = (value, currency = "NGN") => {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  } catch {
    return `${currency || "NGN"} ${Number(value || 0).toLocaleString()}`;
  }
};

const number = (value) =>
  new Intl.NumberFormat("en-NG").format(
    Number(value || 0)
  );

const percentage = (value) =>
  `${Number(value || 0).toFixed(2)}%`;

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
};

const formatPlatform = (platform) => {
  if (platform === "superior-news") {
    return "Superior News";
  }

  if (platform === "tribe") {
    return "Tribe";
  }

  return platform || "Unknown";
};

const formatPlacement = (placement) => {
  if (!placement) return "Unknown";

  return placement
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
};

const getCTR = (impressions, clicks) => {
  const impressionCount = Number(impressions || 0);
  const clickCount = Number(clicks || 0);

  if (impressionCount <= 0) {
    return 0;
  }

  return (clickCount / impressionCount) * 100;
};

const STATUS_STYLES = {
  draft:
    "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",

  scheduled:
    "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",

  active:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",

  paused:
    "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",

  completed:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300",

  cancelled:
    "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
};

export default function Analytics() {
  const [dashboard, setDashboard] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [selectedId, setSelectedId] =
    useState("");

  useEffect(() => {
    let mounted = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await advertiserApi.get(
          "/api/advertising/dashboard"
        );

        if (!mounted) return;

        const data = response.data;

        setDashboard(data);

        const campaigns = data?.campaigns || [];

        if (campaigns.length > 0) {
          setSelectedId(
            String(campaigns[0].id)
          );
        }
      } catch (error) {
        if (!mounted) return;

        setError(
          error.response?.data?.error ||
            "Unable to load advertising analytics."
        );
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      mounted = false;
    };
  }, []);

  const campaigns = dashboard?.campaigns || [];

  const selectedCampaign =
    campaigns.find(
      (campaign) =>
        campaign.id === Number(selectedId)
    ) || campaigns[0];

  const totalImpressions = useMemo(() => {
    return campaigns.reduce(
      (sum, campaign) =>
        sum +
        Number(campaign.impressions || 0),
      0
    );
  }, [campaigns]);

  const totalClicks = useMemo(() => {
    return campaigns.reduce(
      (sum, campaign) =>
        sum +
        Number(campaign.clicks || 0),
      0
    );
  }, [campaigns]);

  const budgetsByCurrency = useMemo(() => {
    return campaigns.reduce(
      (result, campaign) => {
        const currency =
          campaign.currency || "NGN";

        result[currency] =
          (result[currency] || 0) +
          Number(campaign.budget || 0);

        return result;
      },
      {}
    );
  }, [campaigns]);

  const overallCTR = getCTR(
    totalImpressions,
    totalClicks
  );

  const selectedCTR = selectedCampaign
    ? getCTR(
        selectedCampaign.impressions,
        selectedCampaign.clicks
      )
    : 0;

  const targetAnalytics = useMemo(() => {
    return selectedCampaign?.targets || [];
  }, [selectedCampaign]);

  const impressionPercentage =
    selectedCampaign?.impression_limit
      ? Math.min(
          (Number(
            selectedCampaign.impressions || 0
          ) /
            Number(
              selectedCampaign.impression_limit
            )) *
            100,
          100
        )
      : 0;

  const clickPercentage =
    selectedCampaign?.click_limit
      ? Math.min(
          (Number(
            selectedCampaign.clicks || 0
          ) /
            Number(
              selectedCampaign.click_limit
            )) *
            100,
          100
        )
      : 0;

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl">

          <div className="mb-8">
            <div className="h-4 w-28 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

            <div className="mt-3 h-10 w-48 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

            <div className="mt-3 h-4 w-80 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-32 animate-pulse rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
              />
            ))}
          </div>

          <div className="mt-8 h-64 animate-pulse rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900" />

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {[1, 2].map((item) => (
              <div
                key={item}
                className="h-32 animate-pulse rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
              />
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900/40 dark:bg-red-950/20">
            <div className="flex items-start gap-4">
              <AlertCircle
                size={24}
                className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
              />

              <div>
                <h2 className="font-bold text-red-800 dark:text-red-300">
                  Unable to load analytics
                </h2>

                <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                  {error}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!campaigns.length) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl">

          <div className="mb-8">
            <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              Performance
            </p>

            <h1 className="mt-1 text-3xl font-black text-gray-900 dark:text-white">
              Analytics
            </h1>

            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Understand how your advertising campaigns are performing.
            </p>
          </div>

          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-900">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/40">
              <BarChart3
                size={25}
                className="text-indigo-600 dark:text-indigo-400"
              />
            </div>

            <h2 className="mt-5 font-bold text-gray-900 dark:text-white">
              No campaign analytics yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              Once you have advertising campaigns,
              their impressions, clicks, CTR and
              placement performance will appear here.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              Performance
            </p>

            <h1 className="mt-1 text-3xl font-black text-gray-900 dark:text-white">
              Analytics
            </h1>

            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Understand how your advertising campaigns are performing.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">

            {/* CAMPAIGN SELECTOR */}
            <div className="relative">
              <BarChart3
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <select
                value={selectedId}
                onChange={(event) =>
                  setSelectedId(event.target.value)
                }
                className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-10 text-sm font-semibold text-gray-800 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white sm:w-auto"
              >
                {campaigns.map((campaign) => (
                  <option
                    key={campaign.id}
                    value={campaign.id}
                  >
                    {campaign.name}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
            </div>

            {/* PERIOD */}
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
            >
              <CalendarDays size={17} />
              Campaign lifetime
            </button>
          </div>
        </div>

        {/* OVERALL METRICS */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">

          <Metric
            icon={Eye}
            label="Total impressions"
            value={number(totalImpressions)}
          />

          <Metric
            icon={MousePointerClick}
            label="Total clicks"
            value={number(totalClicks)}
          />

          <Metric
            icon={Target}
            label="Overall CTR"
            value={percentage(overallCTR)}
          />

          <BudgetMetric
            budgets={budgetsByCurrency}
          />

        </section>

        {/* SELECTED CAMPAIGN */}
        {selectedCampaign && (
          <>
            <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">

              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">

                <div>
                  <div className="flex flex-wrap items-center gap-3">

                    <h2 className="text-xl font-black text-gray-900 dark:text-white">
                      {selectedCampaign.name}
                    </h2>

                    <StatusBadge
                      status={
                        selectedCampaign.status
                      }
                    />

                    {selectedCampaign.is_active && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <CheckCircle2 size={13} />
                        Delivering
                      </span>
                    )}
                  </div>

                  {selectedCampaign.description && (
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
                      {selectedCampaign.description}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-500">
                    <span>
                      Campaign #{selectedCampaign.id}
                    </span>

                    <span>
                      Request #
                      {selectedCampaign.request_id}
                    </span>

                    {selectedCampaign.start_date && (
                      <span>
                        Starts{" "}
                        {formatDate(
                          selectedCampaign.start_date
                        )}
                      </span>
                    )}

                    {selectedCampaign.end_date && (
                      <span>
                        Ends{" "}
                        {formatDate(
                          selectedCampaign.end_date
                        )}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-left lg:text-right">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Campaign budget
                  </p>

                  <p className="mt-1 text-xl font-black text-gray-900 dark:text-white">
                    {money(
                      selectedCampaign.budget,
                      selectedCampaign.currency
                    )}
                  </p>
                </div>
              </div>

              {/* SELECTED METRICS */}
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

                <LargeMetric
                  label="Impressions"
                  value={number(
                    selectedCampaign.impressions
                  )}
                  icon={Eye}
                />

                <LargeMetric
                  label="Clicks"
                  value={number(
                    selectedCampaign.clicks
                  )}
                  icon={MousePointerClick}
                />

                <LargeMetric
                  label="Click-through rate"
                  value={percentage(
                    selectedCTR
                  )}
                  icon={Target}
                />

                <LargeMetric
                  label="Budget"
                  value={money(
                    selectedCampaign.budget,
                    selectedCampaign.currency
                  )}
                  icon={TrendingUp}
                />
              </div>
            </section>

            {/* LIMITS */}
            <section className="mt-5 grid gap-5 lg:grid-cols-2">

              <LimitCard
                title="Impression delivery"
                current={
                  selectedCampaign.impressions
                }
                limit={
                  selectedCampaign.impression_limit
                }
                percentage={
                  impressionPercentage
                }
              />

              <LimitCard
                title="Click delivery"
                current={
                  selectedCampaign.clicks
                }
                limit={
                  selectedCampaign.click_limit
                }
                percentage={
                  clickPercentage
                }
              />

            </section>

            {/* PLACEMENT PERFORMANCE */}
            <section className="mt-5 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">

              <div className="border-b border-gray-200 p-5 dark:border-gray-800">
                <h2 className="font-bold text-gray-900 dark:text-white">
                  Placement and Price
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Price by platform and advertising placement.
                </p>
              </div>

              {targetAnalytics.length === 0 ? (
                <div className="p-8 text-center">
                  <Target
                    size={25}
                    className="mx-auto text-gray-400"
                  />

                  <p className="mt-3 text-sm text-gray-500">
                    No placement targets have been
                    configured for this campaign.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[800px]">
                    <thead className="bg-gray-50 dark:bg-gray-950">
                      <tr>

                        <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-gray-500">
                          Platform
                        </th>

                        <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-gray-500">
                          Placement
                        </th>

                        <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-gray-500">
                          Price
                        </th>

                        {/*}<th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-gray-500">
                          Impressions
                        </th>

                        <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-gray-500">
                          Clicks
                        </th>

                        <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-gray-500">
                          CTR
                        </th>*/}

                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-200 dark:divide-gray-800">

                      {targetAnalytics.map(
                        (target) => {
                          /*
                           * Your current backend does NOT return
                           * impressions/clicks on targets.
                           *
                           * Therefore these values default to 0.
                           *
                           * Once target-level delivery tracking is
                           * added to the backend, this page will
                           * automatically use those values.
                           */

                          const targetImpressions =
                            Number(
                              target.impressions || 0
                            );

                          const targetClicks =
                            Number(
                              target.clicks || 0
                            );

                          const ctr = getCTR(
                            targetImpressions,
                            targetClicks
                          );

                          return (
                            <tr
                              key={
                                target.id ||
                                `${target.platform}-${target.placement}`
                              }
                            >

                              <td className="px-5 py-5 text-sm font-bold text-gray-900 dark:text-white">
                                {formatPlatform(
                                  target.platform
                                )}
                              </td>

                              <td className="px-5 py-5 text-sm text-gray-600 dark:text-gray-400">
                                {formatPlacement(
                                  target.placement
                                )}
                              </td>

                              <td className="px-5 py-5 text-sm font-semibold text-gray-900 dark:text-white">
                                {money(
                                  target.price,
                                  target.currency ||
                                    selectedCampaign.currency
                                )}
                              </td>

                              {/*}<td className="px-5 py-5 text-sm text-gray-600 dark:text-gray-400">
                                {number(
                                  targetImpressions
                                )}
                              </td>

                              <td className="px-5 py-5 text-sm text-gray-600 dark:text-gray-400">
                                {number(
                                  targetClicks
                                )}
                              </td>

                              <td className="px-5 py-5 text-sm font-bold text-indigo-600 dark:text-indigo-400">
                                {percentage(ctr)}
                              </td>*/}

                            </tr>
                          );
                        }
                      )}

                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* TARGET CARDS */}{/*
            {targetAnalytics.length > 0 && (
              <section className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                {targetAnalytics.map(
                  (target) => {
                    const targetImpressions =
                      Number(
                        target.impressions || 0
                      );

                    const targetClicks =
                      Number(
                        target.clicks || 0
                      );

                    const targetCTR =
                      getCTR(
                        targetImpressions,
                        targetClicks
                      );

                    return (
                      <div
                        key={
                          target.id ||
                          `${target.platform}-${target.placement}`
                        }
                        className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
                      >

                        <div className="flex items-start justify-between gap-3">

                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                              {formatPlatform(
                                target.platform
                              )}
                            </p>

                            <h3 className="mt-1 font-bold text-gray-900 dark:text-white">
                              {formatPlacement(
                                target.placement
                              )}
                            </h3>
                          </div>

                          <Target
                            size={19}
                            className="text-indigo-500"
                          />

                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-4">

                          <div>
                            <p className="text-xs text-gray-500">
                              Price
                            </p>

                            <p className="mt-1 font-bold text-gray-900 dark:text-white">
                              {money(
                                target.price,
                                target.currency ||
                                  selectedCampaign.currency
                              )}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              CTR
                            </p>

                            <p className="mt-1 font-bold text-indigo-600 dark:text-indigo-400">
                              {percentage(
                                targetCTR
                              )}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              Impressions
                            </p>

                            <p className="mt-1 font-bold text-gray-900 dark:text-white">
                              {number(
                                targetImpressions
                              )}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              Clicks
                            </p>

                            <p className="mt-1 font-bold text-gray-900 dark:text-white">
                              {number(
                                targetClicks
                              )}
                            </p>
                          </div>

                        </div>
                      </div>
                    );
                  }
                )}

              </section>
            )}*/}
          </>
        )}

        {/* REPORTING STATUS */}
        <section className="mt-5 rounded-2xl border border-dashed border-gray-300 bg-white p-6 dark:border-gray-700 dark:bg-gray-900">

          <div className="flex items-start gap-4">

            <div className="rounded-xl bg-indigo-50 p-3 dark:bg-indigo-950/40">
              <BarChart3 className="text-indigo-600 dark:text-indigo-400" />
            </div>

            <div>
              <h2 className="font-bold text-gray-900 dark:text-white">
                Campaign delivery reporting
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
                The figures above are based on the campaign
                delivery counters currently available from
                your advertising system.
              </p>

              <div className="mt-4 flex flex-wrap gap-3">

                <span className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                  <Eye size={13} />
                  Campaign impressions
                </span>

                <span className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                  <MousePointerClick size={13} />
                  Campaign clicks
                </span>

                <span className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                  <Target size={13} />
                  CTR
                </span>

              </div>
            </div>

          </div>
        </section>
      </div>
    </main>
  );
}

// =========================================================
// METRIC
// =========================================================

function Metric({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">

      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/40">
        <Icon
          size={19}
          className="text-indigo-600 dark:text-indigo-400"
        />
      </div>

      <p className="mt-4 text-2xl font-black text-gray-900 dark:text-white">
        {value}
      </p>

      <p className="mt-1 text-sm text-gray-500">
        {label}
      </p>

    </div>
  );
}

// =========================================================
// BUDGET METRIC
// =========================================================

function BudgetMetric({
  budgets,
}) {
  const entries = Object.entries(budgets);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">

      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/40">
        <TrendingUp
          size={19}
          className="text-indigo-600 dark:text-indigo-400"
        />
      </div>

      {entries.length === 0 ? (
        <>
          <p className="mt-4 text-2xl font-black text-gray-900 dark:text-white">
            —
          </p>

          <p className="mt-1 text-sm text-gray-500">
            Campaign budget
          </p>
        </>
      ) : (
        <>
          <div className="mt-4 space-y-1">
            {entries.map(
              ([currency, value]) => (
                <p
                  key={currency}
                  className="text-xl font-black text-gray-900 dark:text-white"
                >
                  {money(value, currency)}
                </p>
              )
            )}
          </div>

          <p className="mt-1 text-sm text-gray-500">
            Campaign budget
          </p>
        </>
      )}

    </div>
  );
}

function LargeMetric({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-950">

      <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
        <Icon size={15} />
        {label}
      </div>

      <p className="mt-2 text-xl font-black text-gray-900 dark:text-white">
        {value}
      </p>

    </div>
  );
}

function LimitCard({
  title,
  current,
  limit,
  percentage: deliveryPercentage,
}) {
  const currentValue = Number(
    current || 0
  );

  const limitValue = Number(
    limit || 0
  );

  const percentageValue =
    deliveryPercentage ??
    (limitValue > 0
      ? Math.min(
          (currentValue / limitValue) * 100,
          100
        )
      : 0);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">

      <div className="flex justify-between gap-4">

        <div>
          <h3 className="font-bold text-gray-900 dark:text-white">
            {title}
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            {number(currentValue)}

            {limitValue > 0
              ? ` of ${number(limitValue)}`
              : " delivered"}
          </p>
        </div>

        <span className="font-bold text-indigo-600 dark:text-indigo-400">
          {percentageValue.toFixed(1)}%
        </span>

      </div>

      <div className="mt-5 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">

        <div
          className="h-full rounded-full bg-indigo-600 transition-all"
          style={{
            width: `${percentageValue}%`,
          }}
        />

      </div>

      {limitValue <= 0 && (
        <p className="mt-2 text-xs text-gray-400">
          No delivery limit configured.
        </p>
      )}

    </div>
  );
}

function StatusBadge({
  status,
}) {
  const className =
    STATUS_STYLES[status] ||
    STATUS_STYLES.draft;

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${className}`}
    >
      {status || "unknown"}
    </span>
  );
}
import {
  BarChart3,
  CalendarDays,
  ChevronRight,
  Clock3,
  Eye,
  Filter,
  Loader2,
  Megaphone,
  MousePointerClick,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Target,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import advertiserApi from "../../../services/advertiserApi";

const statusConfig = {
  draft: {
    label: "Draft",
    className:
      "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  },

  scheduled: {
    label: "Scheduled",
    className:
      "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  },

  active: {
    label: "Active",
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  },

  paused: {
    label: "Paused",
    className:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },

  completed: {
    label: "Completed",
    className:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300",
  },

  cancelled: {
    label: "Cancelled",
    className:
      "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
  },
};

const formatMoney = (value, currency = "NGN") => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatNumber = (value) => {
  return new Intl.NumberFormat("en-NG").format(
    Number(value || 0)
  );
};

export default function Campaigns() {
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const loadDashboard = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await advertiserApi.get(
        "/api/advertising/dashboard"
      );

      setDashboard(response.data);
    } catch (error) {
      console.error("Failed to load campaigns:", error);

      setError(
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to load your campaigns."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const campaigns = dashboard?.campaigns || [];

  const currencyCode =
    dashboard?.currency?.code ||
    dashboard?.user?.currency ||
    "NGN";

  const filteredCampaigns = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return campaigns.filter((campaign) => {
      const name = campaign.name?.toLowerCase() || "";
      const description =
        campaign.description?.toLowerCase() || "";

      const matchesSearch =
        !searchTerm ||
        name.includes(searchTerm) ||
        description.includes(searchTerm);

      const matchesStatus =
        status === "all" ||
        campaign.status === status;

      return matchesSearch && matchesStatus;
    });
  }, [campaigns, search, status]);

  const totals = useMemo(() => {
    return {
      campaigns: campaigns.length,
  
      active: campaigns.filter(
        (item) => item.status === "active"
      ).length,
  
      budget: Number(
        dashboard?.stats?.total_budget || 0
      ),
  
      impressions: campaigns.reduce(
        (total, item) =>
          total + Number(item.impressions || 0),
        0
      ),
    };
  }, [campaigns, dashboard]);

  if (loading) {
    return <LoadingState />;
  }

  if (error && !dashboard) {
    return (
      <ErrorState
        message={error}
        onRetry={() => loadDashboard()}
      />
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              Advertising
            </p>

            <h1 className="mt-1 text-3xl font-black text-gray-900 dark:text-white">
              Campaigns
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-gray-600 dark:text-gray-400">
              Create, monitor and manage your advertising campaigns.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => loadDashboard(true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              <RefreshCw
                size={17}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={() =>
                navigate("/advert")
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
            >
              <Plus size={18} />
              Create campaign
            </button>
          </div>
        </div>

        {/* API error while old data is still visible */}
        {error && dashboard && (
          <div className="mb-5 flex items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
            <span>{error}</span>

            <button
              type="button"
              onClick={() => loadDashboard(true)}
              className="font-bold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Summary */}
        <section className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <SummaryCard
            icon={Megaphone}
            label="Total campaigns"
            value={totals.campaigns}
          />

          <SummaryCard
            icon={Play}
            label="Active campaigns"
            value={totals.active}
          />

          <SummaryCard
            icon={Wallet}
            label="Total budget"
            value={formatMoney(
              totals.budget,
              currencyCode
            )}
          />

          <SummaryCard
            icon={Eye}
            label="Total impressions"
            value={formatNumber(
              totals.impressions
            )}
          />
        </section>

        {/* Filters */}
        <section className="mb-5 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col gap-3 md:flex-row">

            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search campaigns..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              />
            </div>

            <div className="relative">
              <Filter
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <select
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value)
                }
                className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 py-3 pl-9 pr-10 text-sm outline-none dark:border-gray-700 dark:bg-gray-950 dark:text-white md:w-48"
              >
                <option value="all">
                  All statuses
                </option>

                <option value="draft">
                  Draft
                </option>

                <option value="scheduled">
                  Scheduled
                </option>

                <option value="active">
                  Active
                </option>

                <option value="paused">
                  Paused
                </option>

                <option value="completed">
                  Completed
                </option>

                <option value="cancelled">
                  Cancelled
                </option>
              </select>
            </div>
          </div>
        </section>

        {/* Campaign list */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">

          <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
            <div>
              <h2 className="font-bold text-gray-900 dark:text-white">
                Your campaigns
              </h2>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {filteredCampaigns.length}{" "}
                {filteredCampaigns.length === 1
                  ? "campaign"
                  : "campaigns"}
              </p>
            </div>

            {dashboard?.currency?.code && (
              <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                {dashboard.currency.symbol}{" "}
                {dashboard.currency.code}
              </span>
            )}
          </div>

          {filteredCampaigns.length === 0 ? (
            campaigns.length === 0 ? (
              <NoCampaigns
                onCreate={() =>
                  navigate("/advertise/request")
                }
              />
            ) : (
              <EmptyState
                title="No campaigns found"
                description="Try changing your search or status filter."
              />
            )
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-800">
              {filteredCampaigns.map(
                (campaign) => (
                  <CampaignRow
                    key={campaign.id}
                    campaign={campaign}
                    onView={() =>
                      navigate(
                        `/advertiser/campaigns/${campaign.id}`
                      )
                    }
                    onEdit={() =>
                      navigate(
                        `/advertiser/campaigns/${campaign.id}/edit`
                      )
                    }
                  />
                )
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function CampaignRow({
  campaign,
  onView,
  onEdit,
}) {
  const config =
    statusConfig[campaign.status] ||
    statusConfig.draft;

  const impressions =
    Number(campaign.impressions || 0);

  const clicks =
    Number(campaign.clicks || 0);

  const ctr =
    impressions > 0
      ? (clicks / impressions) * 100
      : 0;

  return (
    <div className="p-5 transition hover:bg-gray-50 dark:hover:bg-gray-800/40">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">

        {/* Campaign information */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              {campaign.name}
            </h3>

            <span
              className={`rounded-full px-2.5 py-1 text-xs font-bold ${config.className}`}
            >
              {config.label}
            </span>
          </div>

          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            {campaign.description ||
              "No description provided."}
          </p>

          {/* Targets */}
          {campaign.targets?.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {campaign.targets.map(
                (target, index) => (
                  <span
                    key={`${target.platform}-${target.placement}-${index}`}
                    className="rounded-lg bg-gray-100 px-2.5 py-1.5 text-xs font-semibold capitalize text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                  >
                    {formatPlatform(
                      target.platform
                    )}{" "}
                    ·{" "}
                    {formatPlacement(
                      target.placement
                    )}
                  </span>
                )
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={onView}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            View
            <ChevronRight size={16} />
          </button>

          <button
            type="button"
            onClick={onEdit}
            className="rounded-xl border border-gray-200 p-2.5 text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            title="Edit campaign"
          >
            <Pencil size={16} />
          </button>
        </div>
      </div>

      {/* Campaign metrics */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">

        <InfoItem
          icon={Wallet}
          label="Budget"
          value={formatMoney(
            campaign.budget,
            campaign.currency
          )}
        />

        <InfoItem
          icon={CalendarDays}
          label="Period"
          value={`${formatDate(
            campaign.start_date
          )} → ${formatDate(
            campaign.end_date
          )}`}
        />

        <InfoItem
          icon={Eye}
          label="Impressions"
          value={formatNumber(impressions)}
        />

        <InfoItem
          icon={MousePointerClick}
          label="Clicks"
          value={formatNumber(clicks)}
        />

        <InfoItem
          icon={Target}
          label="CTR"
          value={`${ctr.toFixed(2)}%`}
        />
      </div>

      {/* Limits */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">

        <ProgressStat
          label="Impression limit"
          current={impressions}
          limit={campaign.impression_limit}
        />

        <ProgressStat
          label="Click limit"
          current={clicks}
          limit={campaign.click_limit}
        />

      </div>
    </div>
  );
}

function SummaryCard({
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

      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        {label}
      </p>
    </div>
  );
}

function InfoItem({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
        <Icon size={14} />
        {label}
      </div>

      <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
        {value}
      </p>
    </div>
  );
}

function ProgressStat({
  label,
  current,
  limit,
}) {
  const percentage = limit
    ? Math.min(
        (Number(current || 0) /
          Number(limit)) *
          100,
        100
      )
    : 0;

  return (
    <div>
      <div className="mb-2 flex justify-between gap-4 text-xs">
        <span className="font-semibold text-gray-500 dark:text-gray-400">
          {label}
        </span>

        <span className="font-bold text-gray-700 dark:text-gray-300">
          {limit
            ? `${formatNumber(
                current
              )} / ${formatNumber(limit)}`
            : "No limit"}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all"
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>
    </div>
  );
}

function EmptyState({
  title,
  description,
}) {
  return (
    <div className="px-6 py-16 text-center">
      <Clock3 className="mx-auto h-8 w-8 text-gray-400" />

      <h3 className="mt-4 font-bold text-gray-900 dark:text-white">
        {title}
      </h3>

      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        {description}
      </p>
    </div>
  );
}

function NoCampaigns({ onCreate }) {
  return (
    <div className="px-6 py-16 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/40">
        <Megaphone
          size={25}
          className="text-indigo-600 dark:text-indigo-400"
        />
      </div>

      <h3 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">
        No campaigns yet
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
        Create your first advertising campaign
        and choose where you want your
        advertisement to appear.
      </p>

      <button
        type="button"
        onClick={onCreate}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
      >
        <Plus size={18} />
        Start advertising
      </button>
    </div>
  );
}

function LoadingState() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-950">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8">
          <div className="h-4 w-24 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

          <div className="mt-3 h-9 w-48 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />

          <div className="mt-3 h-4 w-80 max-w-full animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
        </div>

        <div className="flex items-center justify-center py-24">
          <div className="text-center">
            <Loader2
              size={32}
              className="mx-auto animate-spin text-indigo-600"
            />

            <p className="mt-4 text-sm font-medium text-gray-500 dark:text-gray-400">
              Loading campaigns...
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

function ErrorState({
  message,
  onRetry,
}) {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-950">
      <div className="mx-auto max-w-2xl py-24 text-center">

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/30">
          <Megaphone
            size={24}
            className="text-red-600 dark:text-red-400"
          />
        </div>

        <h1 className="mt-5 text-xl font-bold text-gray-900 dark:text-white">
          Unable to load campaigns
        </h1>

        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          {message}
        </p>

        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <RefreshCw size={17} />
          Try again
        </button>
      </div>
    </main>
  );
}

function formatPlatform(platform) {
  if (platform === "superior-news") {
    return "Superior News";
  }

  if (platform === "tribe") {
    return "Tribe";
  }

  return platform
    ?.replaceAll("-", " ")
    ?.replace(/\b\w/g, (char) =>
      char.toUpperCase()
    );
}

function formatPlacement(placement) {
  if (!placement) return "";

  return placement
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) =>
      char.toUpperCase()
    );
}
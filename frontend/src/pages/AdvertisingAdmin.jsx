import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock3,
  Eye,
  XCircle,
  Filter,
  Mail,
  Megaphone,
  RefreshCw,
  Search,
  Target,
  Users,
  Plus,
  X,
} from "lucide-react";

import api from "../services/api";
import AdminLayout from "../portfolio_admin/AdminLayout";

const PAGE_SIZE = 8;

const STATUS_OPTIONS = [
  "all",
  "not_created",
  "draft",
  "payment_pending",
  "paid",
  "scheduled",
  "active",
  "completed",
  "cancelled",
  "rejected",
];

export default function AdvertisingAdmin() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [selectedRequest, setSelectedRequest] = useState(null);

  const loadRequests = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
  
      setError("");
  
      const response = await api.get("/api/advertising/admin");
  
      const payload = response?.data;
  
      const items = Array.isArray(payload)
        ? payload
        : payload?.requests ||
          payload?.advertising_requests ||
          [];
  
      setRequests(items);
    } catch (err) {
      console.error(
        "Failed to load advertising requests:",
        err
      );
  
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Unable to load advertising requests."
      );
  
      setRequests([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, platform, status]);

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();
  
    return requests.filter((item) => {
      const campaign = item?.campaign;
  
      const targets = Array.isArray(campaign?.targets)
        ? campaign.targets
        : [];
  
      const platforms = targets
        .map((target) => target?.platform)
        .filter(Boolean);
  
      const requestPlatform = platforms
        .join(" ")
        .toLowerCase();
  
      const requestStatus = String(
        campaign?.status ||
          item?.request_status ||
          "not_created"
      ).toLowerCase();
  
      const searchableText = [
        item?.company_name,
        item?.contact_name,
        item?.email,
        item?.phone,
        item?.public_token,
        campaign?.name,
        campaign?.description,
        ...platforms,
        ...targets.map((target) => target?.placement),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
  
      const matchesSearch =
        !query || searchableText.includes(query);
  
      const matchesPlatform =
        platform === "all" ||
        platforms.some(
          (value) =>
            value.toLowerCase() === platform.toLowerCase()
        );
  
      const matchesStatus =
        status === "all" ||
        requestStatus === status.toLowerCase();
  
      return (
        matchesSearch &&
        matchesPlatform &&
        matchesStatus
      );
    });
  }, [requests, search, platform, status]);
  
  const totalPages = Math.max(
    1,
    Math.ceil(filteredRequests.length / PAGE_SIZE)
  );
  
  const visibleRequests = filteredRequests.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );
  
  const counts = useMemo(() => {
    return {
      total: requests.length,
  
      active: requests.filter(
        (item) => item?.campaign?.is_running === true
      ).length,
  
      noCampaign: requests.filter(
        (item) => !item?.campaign
      ).length,
  
      completed: requests.filter(
        (item) =>
          String(
            item?.campaign?.status ||
              item?.request_status ||
              ""
          ).toLowerCase() === "completed"
      ).length,
    };
  }, [requests]);

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#080b12] px-4 py-6 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">

          {/* Header */}
          <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm text-gray-400">
                <Megaphone size={16} />
                <span>Advertising</span>
                <span>/</span>
                <span className="text-gray-300">
                  Requests
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Advertising Requests
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
                Review, manage and track advertising enquiries
                submitted for Superior News and Tribe.
              </p>
            </div>

            <button
              type="button"
              onClick={() => loadRequests(true)}
              disabled={refreshing}
              className="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={16}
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
              onClick={() => navigate("/admin/advertising/create")}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
            >
              <Plus size={16} />
              Create Campaign
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-red-500/20 bg-red-500/10 px-5 py-4 text-sm text-red-300">
              <span>{error}</span>

              <button
                type="button"
                onClick={() => setError("")}
                className="shrink-0 text-red-300 transition hover:text-white"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* Summary */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
              icon={Megaphone}
              label="Total Requests"
              value={counts.total}
              loading={loading}
            />
          
            <SummaryCard
              icon={Eye}
              label="Currently Running"
              value={counts.active}
              loading={loading}
            />
          
            <SummaryCard
              icon={Clock3}
              label="No Campaign Created"
              value={counts.noCampaign}
              loading={loading}
            />
          
            <SummaryCard
              icon={CheckCircle2}
              label="Completed"
              value={counts.completed}
              loading={loading}
            />
          </div>

          {/* Filters */}
          <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">

              <div className="relative w-full xl:max-w-md">
                <Search
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search requests..."
                  className="w-full rounded-xl border border-white/10 bg-black/20 py-3 pl-11 pr-4 text-sm text-white outline-none placeholder:text-gray-600 focus:border-white/20"
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative">
                  <Filter
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <select
                    value={platform}
                    onChange={(event) =>
                      setPlatform(event.target.value)
                    }
                    className="w-full appearance-none rounded-xl border border-white/10 bg-black/20 py-3 pl-9 pr-9 text-sm text-gray-300 outline-none focus:border-white/20 sm:w-44"
                  >
                    <option value="all">
                      All Platforms
                    </option>
                    <option value="superior news">
                      Superior News
                    </option>
                    <option value="tribe">
                      Tribe
                    </option>
                  </select>
                </div>

                <select
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value)
                  }
                  className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-gray-300 outline-none focus:border-white/20 sm:w-40"
                >
                  {STATUS_OPTIONS.map(
                    (option) => (
                      <option
                        key={option}
                        value={option}
                      >
                        {capitalize(option)}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>
          </section>

          {/* Requests */}
          <section className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">

            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <h2 className="font-semibold">
                  Requests
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  {filteredRequests.length.toLocaleString()}{" "}
                  matching request
                  {filteredRequests.length === 1
                    ? ""
                    : "s"}
                </p>
              </div>

              <div className="hidden items-center gap-2 text-xs text-gray-500 sm:flex">
                <BarChart3 size={14} />
                <span>{counts.active} currently running</span>
              </div>
            </div>

            {loading ? (
              <LoadingState />
            ) : visibleRequests.length === 0 ? (
              <EmptyState />
            ) : (
              <>
                {/* Desktop */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[900px]">
                    <thead>
                      <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-gray-600">
                        <th className="px-5 py-4 font-medium">
                          Advertiser
                        </th>

                        <th className="px-5 py-4 font-medium">
                          Platform
                        </th>

                        <th className="px-5 py-4 font-medium">
                          Format
                        </th>

                        <th className="px-5 py-4 font-medium">
                          Status
                        </th>

                        <th className="px-5 py-4 font-medium">
                          Date
                        </th>

                        <th className="px-5 py-4 text-right font-medium">
                          Action
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {visibleRequests.map(
                        (request) => (
                          <RequestRow
                            key={getRequestId(request)}
                            request={request}
                            onOpen={() =>
                              setSelectedRequest(
                                request
                              )
                            }
                          />
                        )
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile */}
                <div className="divide-y divide-white/10 md:hidden">
                  {visibleRequests.map(
                    (request) => (
                      <MobileRequestCard
                        key={getRequestId(request)}
                        request={request}
                        onOpen={() =>
                          setSelectedRequest(
                            request
                          )
                        }
                      />
                    )
                  )}
                </div>
              </>
            )}

            {/* Pagination */}
            {!loading &&
              filteredRequests.length > 0 && (
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              )}
          </section>

          {/* Business overview */}
          <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoCard
              icon={Target}
              title="Campaign Planning"
              description="Review advertiser goals and match campaigns with the appropriate Superior Master platform."
            />

            <InfoCard
              icon={Building2}
              title="Business Enquiries"
              description="Keep company, contact and campaign information organized for follow-up."
            />

            <InfoCard
              icon={BarChart3}
              title="Performance"
              description="Campaign performance reporting can be connected here when advertising analytics are available."
            />
          </section>
        </div>
      </div>

      {/* Request modal */}
      {selectedRequest && (
        <RequestModal
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
        />
      )}
    </AdminLayout>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  loading,
}) {
  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 12,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
    >
      <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-white/5">
        <Icon size={20} />
      </div>

      <p className="text-2xl font-bold">
        {loading
          ? "—"
          : Number(value || 0).toLocaleString()}
      </p>

      <p className="mt-1 text-sm text-gray-500">
        {label}
      </p>
    </motion.div>
  );
}

function RequestRow({ request, onOpen }) {
  const campaign = request?.campaign;

  const targets = Array.isArray(campaign?.targets)
    ? campaign.targets
    : [];

  const platforms = [
    ...new Set(
      targets
        .map((target) => target?.platform)
        .filter(Boolean)
    ),
  ];

  const placements = [
    ...new Set(
      targets
        .map((target) => target?.placement)
        .filter(Boolean)
    ),
  ];

  const status =
    campaign?.status ||
    request?.request_status ||
    "not_created";

  const isRunning = campaign?.is_running === true;

  return (
    <tr className="border-b border-white/5 transition hover:bg-white/[0.025]">
      <td className="px-5 py-4">
        <button
          type="button"
          onClick={onOpen}
          className="text-left"
        >
          <p className="font-medium text-gray-200">
            {request?.company_name ||
              request?.contact_name ||
              "Unknown advertiser"}
          </p>

          <p className="mt-1 text-xs text-gray-600">
            {request?.email || "No email"}
          </p>
        </button>
      </td>

      <td className="px-5 py-4">
        <div className="flex flex-wrap gap-2">
          {platforms.length > 0 ? (
            platforms.map((item) => (
              <PlatformBadge
                key={item}
                platform={item}
              />
            ))
          ) : (
            <span className="text-sm text-gray-600">
              —
            </span>
          )}
        </div>
      </td>

      <td className="px-5 py-4 text-sm text-gray-400">
        {placements.length > 0
          ? placements.join(", ")
          : "—"}
      </td>

      <td className="px-5 py-4">
        <div className="flex flex-col items-start gap-2">
          <StatusBadge status={status} />

          <span
            className={`text-xs ${
              isRunning
                ? "text-green-400"
                : "text-gray-500"
            }`}
          >
            {isRunning
              ? "Currently running"
              : "Not running"}
          </span>
        </div>
      </td>

      <td className="px-5 py-4 text-sm text-gray-500">
        {formatDate(request?.created_at)}
      </td>

      <td className="px-5 py-4 text-right">
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-gray-400 transition hover:bg-white/5 hover:text-white"
        >
          View
          <ArrowRight size={14} />
        </button>
      </td>
    </tr>
  );
}

function MobileRequestCard({ request, onOpen }) {
  const campaign = request?.campaign;

  const targets = Array.isArray(campaign?.targets)
    ? campaign.targets
    : [];

  const platforms = [
    ...new Set(
      targets
        .map((target) => target?.platform)
        .filter(Boolean)
    ),
  ];

  const placements = [
    ...new Set(
      targets
        .map((target) => target?.placement)
        .filter(Boolean)
    ),
  ];

  const status =
    campaign?.status ||
    request?.request_status ||
    "not_created";

  const isRunning = campaign?.is_running === true;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="block w-full p-5 text-left transition hover:bg-white/[0.03]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-medium text-gray-200">
            {request?.company_name ||
              request?.contact_name ||
              "Unknown advertiser"}
          </p>

          <p className="mt-1 truncate text-xs text-gray-600">
            {request?.email || "No email"}
          </p>
        </div>

        <StatusBadge status={status} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {platforms.length > 0 ? (
          platforms.map((item) => (
            <PlatformBadge
              key={item}
              platform={item}
            />
          ))
        ) : (
          <span className="text-xs text-gray-600">
            No target platform
          </span>
        )}
      </div>

      <p className="mt-3 text-sm text-gray-400">
        Campaign: {campaign?.name || "Not created"}
      </p>

      <p
        className={`mt-2 text-xs ${
          isRunning ? "text-green-400" : "text-gray-500"
        }`}
      >
        {isRunning ? "Currently running" : "Not running"}
      </p>

      {placements.length > 0 && (
        <p className="mt-2 text-xs text-gray-500">
          {placements.join(", ")}
        </p>
      )}

      <div className="mt-4 flex items-center justify-between text-xs text-gray-600">
        <span>{formatDate(request?.created_at)}</span>

        <span className="flex items-center gap-1 text-gray-400">
          View
          <ArrowRight size={13} />
        </span>
      </div>
    </button>
  );
}

function StatusBadge({ status }) {
  const normalized = String(
    status || "not_created"
  ).toLowerCase();

  const config = {
    not_created: {
      icon: Clock3,
      className:
        "bg-gray-400/10 text-gray-400 border-gray-400/10",
    },

    draft: {
      icon: Clock3,
      className:
        "bg-gray-400/10 text-gray-300 border-gray-400/10",
    },

    payment_pending: {
      icon: Clock3,
      className:
        "bg-yellow-400/10 text-yellow-300 border-yellow-400/10",
    },

    paid: {
      icon: CheckCircle2,
      className:
        "bg-blue-400/10 text-blue-300 border-blue-400/10",
    },

    scheduled: {
      icon: Clock3,
      className:
        "bg-purple-400/10 text-purple-300 border-purple-400/10",
    },

    active: {
      icon: CheckCircle2,
      className:
        "bg-green-400/10 text-green-300 border-green-400/10",
    },

    completed: {
      icon: CheckCircle2,
      className:
        "bg-white/10 text-gray-300 border-white/10",
    },

    cancelled: {
      icon: XCircle,
      className:
        "bg-gray-400/10 text-gray-400 border-gray-400/10",
    },

    rejected: {
      icon: XCircle,
      className:
        "bg-red-400/10 text-red-300 border-red-400/10",
    },
  };

  const current = config[normalized] || config.not_created;
  const Icon = current.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${current.className}`}
    >
      <Icon size={13} />
      {capitalize(normalized.replaceAll("_", " "))}
    </span>
  );
}

function PlatformBadge({
  platform,
}) {
  const normalized =
    String(platform || "").toLowerCase();

  const isTribe =
    normalized.includes("tribe");

  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-gray-400">
      {isTribe ? (
        <Users size={13} />
      ) : (
        <Building2 size={13} />
      )}

      {platform}
    </span>
  );
}

function RequestModal({ request, onClose }) {
  const campaign = request?.campaign;

  const targets = Array.isArray(campaign?.targets)
    ? campaign.targets
    : [];

  const isRunning = campaign?.is_running === true;

  const fields = [
    ["Advertiser", request?.company_name],
    ["Contact", request?.contact_name],
    ["Email", request?.email],
    ["Phone", request?.phone],
    ["Request ID", request?.request_id],
    ["Request Source", request?.source],
    ["Request Status", request?.request_status],
    ["Campaign", campaign?.name],
    ["Campaign ID", campaign?.id],
    ["Campaign Status", campaign?.status],
    [
      "Activity",
      isRunning ? "Currently running" : "Not running",
    ],
    [
      "Budget",
      campaign?.budget != null
        ? `${campaign.currency || "NGN"} ${Number(
            campaign.budget
          ).toLocaleString()}`
        : null,
    ],
    ["Payment Status", request?.payment_status],
    ["Start Date", formatDate(campaign?.start_date)],
    ["End Date", formatDate(campaign?.end_date)],
    [
      "Impressions",
      campaign?.impressions != null
        ? Number(campaign.impressions).toLocaleString()
        : null,
    ],
    [
      "Clicks",
      campaign?.clicks != null
        ? Number(campaign.clicks).toLocaleString()
        : null,
    ],
    ["Request Date", formatDate(request?.created_at)],
  ].filter(([, value]) => value !== null && value !== undefined && value !== "");

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-[#0c1018] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-semibold">
              Advertising Request
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Read-only request and campaign details
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition hover:bg-white/5 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[calc(90vh-140px)] overflow-y-auto px-5 py-6 sm:px-6">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <StatusBadge
              status={
                campaign?.status ||
                request?.request_status ||
                "not_created"
              }
            />

            <span
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                isRunning
                  ? "bg-green-400/10 text-green-300"
                  : "bg-gray-400/10 text-gray-400"
              }`}
            >
              {isRunning
                ? "Currently running"
                : "Not running"}
            </span>
          </div>

          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
            Request and campaign information
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
              >
                <p className="text-[11px] uppercase tracking-wide text-gray-600">
                  {label}
                </p>

                <p className="mt-2 break-words text-sm text-gray-300">
                  {value}
                </p>
              </div>
            ))}
          </div>

          {targets.length > 0 && (
            <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                Campaign targets
              </h3>

              <div className="space-y-3">
                {targets.map((target, index) => (
                  <div
                    key={target?.id ?? index}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/5 bg-black/10 p-3"
                  >
                    <span className="text-sm text-gray-300">
                      {target?.platform || "Unknown platform"}
                    </span>

                    <span className="text-xs text-gray-500">
                      {target?.placement || "No placement specified"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {campaign?.description && (
            <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Campaign description
              </h3>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-400">
                {campaign.description}
              </p>
            </div>
          )}

          {request?.message && (
            <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Request message
              </h3>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-400">
                {request.message}
              </p>
            </div>
          )}

          {Array.isArray(request?.payments) &&
            request.payments.length > 0 && (
              <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Payment history
                </h3>

                <div className="space-y-3">
                  {request.payments.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-3 last:border-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm text-gray-300">
                          {payment.currency || "NGN"}{" "}
                          {payment.amount != null
                            ? Number(
                                payment.amount
                              ).toLocaleString()
                            : "—"}
                        </p>

                        <p className="mt-1 text-xs text-gray-600">
                          {formatDate(payment.created_at)}
                        </p>
                      </div>

                      <StatusBadge
                        status={payment.status}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
        </div>

        <div className="flex justify-end border-t border-white/10 px-5 py-4 sm:px-6">
          {request?.email && (
            <a
              href={`mailto:${request.email}`}
              className="mr-3 inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-gray-300 transition hover:bg-white/10"
            >
              <Mail size={16} />
              Reply
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-gray-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function Pagination({
  page,
  totalPages,
  onPageChange,
}) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = [];

  for (
    let index = 1;
    index <= totalPages;
    index++
  ) {
    if (
      index === 1 ||
      index === totalPages ||
      Math.abs(index - page) <= 1
    ) {
      pages.push(index);
    }
  }

  const uniquePages = [...new Set(pages)];

  return (
    <div className="flex flex-col gap-3 border-t border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-gray-600">
        Page {page} of {totalPages}
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page === 1}
          onClick={() =>
            onPageChange(page - 1)
          }
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-gray-500 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ArrowRight
            size={15}
            className="rotate-180"
          />
        </button>

        {uniquePages.map(
          (pageNumber, index) => {
            const previous =
              uniquePages[index - 1];

            const needsGap =
              previous &&
              pageNumber - previous > 1;

            return (
              <div
                key={pageNumber}
                className="flex items-center"
              >
                {needsGap && (
                  <span className="px-2 text-xs text-gray-700">
                    …
                  </span>
                )}

                <button
                  type="button"
                  onClick={() =>
                    onPageChange(
                      pageNumber
                    )
                  }
                  className={`flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-xs font-medium transition ${
                    page === pageNumber
                      ? "bg-white text-black"
                      : "text-gray-500 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {pageNumber}
                </button>
              </div>
            );
          }
        )}

        <button
          type="button"
          disabled={
            page === totalPages
          }
          onClick={() =>
            onPageChange(page + 1)
          }
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-gray-500 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}

function InfoCard({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white/5">
        <Icon size={18} />
      </div>

      <h3 className="font-semibold">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-gray-500">
        {description}
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-3 p-5">
      {[1, 2, 3, 4].map(
        (item) => (
          <div
            key={item}
            className="h-16 animate-pulse rounded-xl bg-white/5"
          />
        )
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5">
        <Megaphone
          size={23}
          className="text-gray-500"
        />
      </div>

      <h3 className="mt-5 font-semibold">
        No advertising requests
      </h3>

      <p className="mt-2 max-w-md text-sm leading-6 text-gray-600">
        There are no advertising requests matching
        your current filters.
      </p>
    </div>
  );
}

function getRequestId(request) {
  return String(
    request?.id ||
      request?._id ||
      request?.request_id ||
      `${request?.email || "request"}-${
        request?.created_at || Date.now()
      }`
  );
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString(
    undefined,
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
}

function capitalize(value) {
  if (!value) {
    return "";
  }

  return value.charAt(0).toUpperCase() +
    value.slice(1);
}
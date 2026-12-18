import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  DollarSign,
  Eye,
  Filter,
  Megaphone,
  RefreshCw,
  Search,
  Target,
  TrendingUp,
  Users,
  X,
  XCircle,
} from "lucide-react";

import api from "../services/api";
import AdminLayout from "../portfolio_admin/AdminLayout";

const PAGE_SIZE = 8;

const STATUS_OPTIONS = [
  "all",
  "draft",
  "scheduled",
  "active",
  "paused",
  "completed",
  "cancelled",
];

export default function CampaignsAdmin() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    per_page: PAGE_SIZE,
    total: 0,
    pages: 0,
    has_next: false,
    has_prev: false,
  });
  const [selectedCampaign, setSelectedCampaign] =
    useState(null);

  const [updatingId, setUpdatingId] = useState(null);

  const loadCampaigns = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
  
      setError("");
  
      const response = await api.get(
        "/api/advertising/admin/campaigns",
        {
          params: {
            page,
            per_page: PAGE_SIZE,
            status,
            platform,
            search: search.trim(),
          },
        }
      );
  
      setCampaigns(
        response.data.campaigns || []
      );
  
      setPagination(
        response.data.pagination || {
          page: 1,
          per_page: PAGE_SIZE,
          total: 0,
          pages: 0,
          has_next: false,
          has_prev: false,
        }
      );
    } catch (err) {
      console.error(
        "Failed to load campaigns:",
        err
      );
  
      setError(
        err?.response?.data?.message ||
          "Unable to load campaigns."
      );
  
      setCampaigns([]);
  
      setPagination({
        page: 1,
        per_page: PAGE_SIZE,
        total: 0,
        pages: 0,
        has_next: false,
        has_prev: false,
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadCampaigns();
  }, [page, status, platform, search]);

  useEffect(() => {
    setPage(1);
  }, [search, platform, status]);

  const visibleCampaigns = campaigns;

  const totalPages = pagination.pages;
  
  const counts = useMemo(() => ({
    total: pagination.total,
  
    active: campaigns.filter(
      (campaign) =>
        String(campaign.status || "").toLowerCase() ===
        "active"
    ).length,
  
    scheduled: campaigns.filter(
      (campaign) =>
        String(campaign.status || "").toLowerCase() ===
        "scheduled"
    ).length,
  
    completed: campaigns.filter(
      (campaign) =>
        String(campaign.status || "").toLowerCase() ===
        "completed"
    ).length,
  }), [campaigns, pagination.total]);
  
  const totalBudget = useMemo(() => {
    return campaigns.reduce(
      (total, campaign) =>
        total + parseAmount(campaign.budget),
      0
    );
  }, [campaigns]);

  const updateCampaignStatus = async (campaign, newStatus) => {
    const id = getCampaignId(campaign);
  
    if (!campaign?.id && !campaign?._id && !campaign?.campaign_id) {
      setError("Campaign ID is missing.");
      return;
    }
  
    try {
      setUpdatingId(id);
      setError("");
  
      const response = await api.patch(
        `/api/advertising/admin/campaigns/${id}`,
        { status: newStatus }
      );
  
      const updatedCampaign = {
        ...campaign,
        ...(response.data.campaign || {}),
        status: response.data.campaign?.status || newStatus,
      };
  
      setCampaigns((current) =>
        current.map((item) =>
          getCampaignId(item) === id ? updatedCampaign : item
        )
      );
  
      setSelectedCampaign((current) =>
        current && getCampaignId(current) === id
          ? updatedCampaign
          : current
      );
    } catch (err) {
      console.error("Failed to update campaign:", err);
  
      setError(
        err?.response?.data?.message ||
          "Unable to update campaign."
      );
    } finally {
      setUpdatingId(null);
    }
  };
  
  const updateCampaign = async (campaign, changes) => {
    const id = getCampaignId(campaign);
  
    try {
      setUpdatingId(id);
      setError("");
  
      const response = await api.patch(
        `/api/advertising/admin/campaigns/${id}`,
        changes
      );
  
      const updatedCampaign = {
        ...campaign,
        ...(response.data.campaign || changes),
      };
  
      setCampaigns((current) =>
        current.map((item) =>
          getCampaignId(item) === id ? updatedCampaign : item
        )
      );
  
      setSelectedCampaign(updatedCampaign);
      setEditingCampaign(null);
    } catch (err) {
      console.error("Failed to edit campaign:", err);
  
      setError(
        err?.response?.data?.message ||
          "Unable to update campaign."
      );
    } finally {
      setUpdatingId(null);
    }
  };
  
  const deleteCampaign = async (campaign) => {
    const id = getCampaignId(campaign);
  
    const confirmed = window.confirm(
      `Delete "${campaign.name || "this campaign"}"? This action cannot be undone.`
    );
  
    if (!confirmed) return;
  
    try {
      setDeletingId(id);
      setError("");
  
      await api.delete(
        `/api/advertising/admin/campaigns/${id}`
      );
  
      setCampaigns((current) =>
        current.filter((item) => getCampaignId(item) !== id)
      );
  
      setSelectedCampaign(null);
  
      // Refresh the current page and server-side totals.
      await loadCampaigns(true);
    } catch (err) {
      console.error("Failed to delete campaign:", err);
  
      setError(
        err?.response?.data?.message ||
          "Unable to delete campaign."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#080b12] px-4 py-6 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">

          {/* Header */}
          <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm text-gray-400">
                <Megaphone size={16} />
                <span>
                  Advertising
                </span>
                <span>/</span>
                <span className="text-gray-300">
                  Campaigns
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Campaigns
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
                Manage advertising campaigns running
                across Superior News and Tribe.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                loadCampaigns(true)
              }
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
          </div>

          {/* Error */}
          {error && (
            <div className="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-red-500/20 bg-red-500/10 px-5 py-4 text-sm text-red-300">
              <span>{error}</span>

              <button
                type="button"
                onClick={() =>
                  setError("")
                }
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
              label="Total Campaigns"
              value={counts.total}
              loading={loading}
            />

            <SummaryCard
              icon={TrendingUp}
              label="Active"
              value={counts.active}
              loading={loading}
            />

            <SummaryCard
              icon={CalendarDays}
              label="Scheduled"
              value={counts.scheduled}
              loading={loading}
            />

            <SummaryCard
              icon={CheckCircle2}
              label="Completed"
              value={counts.completed}
              loading={loading}
            />
          </div>

          {/* Budget overview */}
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/5">
                  <DollarSign size={20} />
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-600">
                    Total Campaign Budget
                  </p>

                  <p className="mt-1 text-xl font-bold">
                    {loading
                      ? "—"
                      : formatCurrency(
                          totalBudget
                        )}
                  </p>
                </div>
              </div>

              <div className="text-sm text-gray-500">
                Across{" "}
                {campaigns.length.toLocaleString()}{" "}
                campaign
                {campaigns.length === 1
                  ? ""
                  : "s"}
              </div>
            </div>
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
                    setSearch(
                      event.target.value
                    )
                  }
                  placeholder="Search campaigns..."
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
                      setPlatform(
                        event.target.value
                      )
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
                    setStatus(
                      event.target.value
                    )
                  }
                  className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-gray-300 outline-none focus:border-white/20 sm:w-40"
                >
                  {STATUS_OPTIONS.map(
                    (option) => (
                      <option
                        key={option}
                        value={option}
                      >
                        {capitalize(
                          option
                        )}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>
          </section>

          {/* Campaign list */}
          <section className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">

            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <h2 className="font-semibold">
                  Campaign List
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  {pagination.total.toLocaleString()}{" "}
                  matching campaign
                  {pagination.total ===
                  1
                    ? ""
                    : "s"}
                </p>
              </div>

              <div className="hidden items-center gap-2 text-xs text-gray-500 sm:flex">
                <Target size={14} />

                <span>
                  {counts.active} active
                </span>
              </div>
            </div>

            {loading ? (
              <LoadingState />
            ) : visibleCampaigns.length ===
              0 ? (
              <EmptyState />
            ) : (
              <>
                {/* Desktop */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[950px]">
                    <thead>
                      <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-gray-600">
                        <th className="px-5 py-4 font-medium">
                          Campaign
                        </th>

                        <th className="px-5 py-4 font-medium">
                          Platform
                        </th>

                        <th className="px-5 py-4 font-medium">
                          Budget
                        </th>

                        <th className="px-5 py-4 font-medium">
                          Schedule
                        </th>

                        <th className="px-5 py-4 font-medium">
                          Status
                        </th>

                        <th className="px-5 py-4 text-right font-medium">
                          Action
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {visibleCampaigns.map(
                        (campaign) => (
                          <CampaignRow
                            key={getCampaignId(
                              campaign
                            )}
                            campaign={
                              campaign
                            }
                            onOpen={() =>
                              setSelectedCampaign(
                                campaign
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
                  {visibleCampaigns.map(
                    (campaign) => (
                      <MobileCampaignCard
                        key={getCampaignId(
                          campaign
                        )}
                        campaign={
                          campaign
                        }
                        onOpen={() =>
                          setSelectedCampaign(
                            campaign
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
              pagination.total >
                0 && (
                <Pagination
                  page={page}
                  totalPages={
                    totalPages
                  }
                  onPageChange={
                    setPage
                  }
                />
              )}
          </section>

          {/* Campaign operations */}
          <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoCard
              icon={Target}
              title="Campaign Strategy"
              description="Organize campaigns according to advertiser objectives, audience and platform."
            />

            <InfoCard
              icon={BarChart3}
              title="Performance"
              description="Connect impressions, clicks, engagement and conversions as campaign analytics become available."
            />

            <InfoCard
              icon={Users}
              title="Advertisers"
              description="Keep campaign activity connected to the businesses and organizations purchasing advertising."
            />
          </section>
        </div>
      </div>

      {/* Campaign modal */}
      {selectedCampaign && (
        <CampaignModal
          campaign={selectedCampaign}
          updating={Boolean(
            updatingId &&
              String(updatingId) === getCampaignId(selectedCampaign)
          )}
          deleting={
            deletingId === getCampaignId(selectedCampaign)
          }
          onClose={() => setSelectedCampaign(null)}
          onStatusChange={(newStatus) =>
            updateCampaignStatus(selectedCampaign, newStatus)
          }
          onEdit={() => {
            const requestId =
              selectedCampaign.request_id ||
              selectedCampaign.request?.id;
          
            if (!requestId) {
              setError("Campaign request ID is missing.");
              return;
            }
          
            setSelectedCampaign(null);
          
            navigate(`/admin/advertising/edit/${requestId}`);
          }}
          onDelete={() => deleteCampaign(selectedCampaign)}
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
          : Number(
              value || 0
            ).toLocaleString()}
      </p>

      <p className="mt-1 text-sm text-gray-500">
        {label}
      </p>
    </motion.div>
  );
}

function CampaignRow({
  campaign,
  onOpen,
}) {
  const name =
    campaign?.name ||
    campaign?.campaign_name ||
    "Untitled campaign";

  const company =
    campaign?.company ||
    campaign?.company_name ||
    campaign?.advertiser ||
    campaign?.client ||
    "No advertiser";

  const platform =
    campaign?.platform ||
    campaign?.target_platform ||
    "—";

  const budget =
    campaign?.budget ||
    campaign?.campaign_budget ||
    campaign?.amount;

  const status =
    campaign?.status ||
    "draft";

  return (
    <tr className="border-b border-white/5 transition hover:bg-white/[0.025]">
      <td className="px-5 py-4">
        <button
          type="button"
          onClick={onOpen}
          className="text-left"
        >
          <p className="font-medium text-gray-200">
            {name}
          </p>

          <p className="mt-1 text-xs text-gray-600">
            {company}
          </p>
        </button>
      </td>

      <td className="px-5 py-4">
        <PlatformBadge
          platform={platform}
        />
      </td>

      <td className="px-5 py-4 text-sm text-gray-400">
        {budget
          ? formatCurrency(
              parseAmount(budget)
            )
          : "—"}
      </td>

      <td className="px-5 py-4">
        <div className="text-xs text-gray-500">
          {formatDate(
            campaign?.start_date ||
              campaign?.startDate
          )}
        </div>

        <div className="mt-1 text-xs text-gray-700">
          to{" "}
          {formatDate(
            campaign?.end_date ||
              campaign?.endDate
          )}
        </div>
      </td>

      <td className="px-5 py-4">
        <StatusBadge
          status={status}
        />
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

function MobileCampaignCard({
  campaign,
  onOpen,
}) {
  const name =
    campaign?.name ||
    campaign?.campaign_name ||
    "Untitled campaign";

  const company =
    campaign?.company ||
    campaign?.company_name ||
    campaign?.advertiser ||
    campaign?.client ||
    "No advertiser";

  return (
    <button
      type="button"
      onClick={onOpen}
      className="block w-full p-5 text-left transition hover:bg-white/[0.03]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-medium text-gray-200">
            {name}
          </p>

          <p className="mt-1 truncate text-xs text-gray-600">
            {company}
          </p>
        </div>

        <StatusBadge
          status={
            campaign?.status ||
            "draft"
          }
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <PlatformBadge
          platform={
            campaign?.platform ||
            campaign?.target_platform ||
            "—"
          }
        />

        <span className="rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-gray-500">
          {campaign?.format ||
            campaign?.ad_format ||
            "Advertising"}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-600">
            Budget
          </p>

          <p className="mt-1 text-sm text-gray-400">
            {campaign?.budget ||
            campaign?.campaign_budget ||
            campaign?.amount
              ? formatCurrency(
                  parseAmount(
                    campaign?.budget ||
                      campaign?.campaign_budget ||
                      campaign?.amount
                  )
                )
              : "—"}
          </p>
        </div>

        <span className="flex items-center gap-1 text-xs text-gray-400">
          View
          <ArrowRight size={13} />
        </span>
      </div>
    </button>
  );
}

function CampaignModal({
  campaign,
  updating,
  deleting,
  onClose,
  onStatusChange,
  onEdit,
  onDelete,
}) {
  const fields = [
    [
      "Campaign",
      campaign?.name ||
        campaign?.campaign_name,
    ],

    [
      "Advertiser",
      campaign?.company ||
        campaign?.company_name ||
        campaign?.advertiser ||
        campaign?.client,
    ],

    [
      "Platform",
      campaign?.platform ||
        campaign?.target_platform,
    ],

    [
      "Format",
      campaign?.format ||
        campaign?.ad_format,
    ],

    [
      "Budget",
      campaign?.budget ||
        campaign?.campaign_budget ||
        campaign?.amount
        ? formatCurrency(
            parseAmount(
              campaign?.budget ||
                campaign?.campaign_budget ||
                campaign?.amount
            )
          )
        : null,
    ],

    [
      "Start Date",
      campaign?.start_date ||
        campaign?.startDate,
    ],

    [
      "End Date",
      campaign?.end_date ||
        campaign?.endDate,
    ],

    [
      "Audience",
      campaign?.audience ||
        campaign?.target_audience,
    ],
  ].filter(([, value]) => value);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-[#0c1018] shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-semibold">
              Campaign Details
            </h2>

            <p className="mt-1 text-xs text-gray-600">
              Review and manage campaign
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

        {/* Body */}
        <div className="max-h-[calc(90vh-150px)] overflow-y-auto px-5 py-6 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(
              ([label, value]) => (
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
              )
            )}
          </div>

          {(campaign?.description ||
            campaign?.message ||
            campaign?.details) && (
            <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <p className="text-[11px] uppercase tracking-wide text-gray-600">
                Description
              </p>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-400">
                {campaign?.description ||
                  campaign?.message ||
                  campaign?.details}
              </p>
            </div>
          )}

          {/* Status */}
          <div className="mt-6">
            <p className="mb-3 text-xs uppercase tracking-wide text-gray-600">
              Campaign Status
            </p>

            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.filter(
                (item) =>
                  item !== "all"
              ).map((item) => (
                <button
                  key={item}
                  type="button"
                  disabled={updating}
                  onClick={() =>
                    onStatusChange(
                      item
                    )
                  }
                  className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    String(
                      campaign?.status ||
                        "draft"
                    ).toLowerCase() ===
                    item
                      ? "border-white/20 bg-white/10 text-white"
                      : "border-white/10 bg-white/[0.02] text-gray-500 hover:bg-white/5 hover:text-gray-300"
                  } disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  {capitalize(
                    item
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onEdit}
            disabled={updating || deleting}
            className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 disabled:opacity-50"
          >
            Edit Campaign
          </button>
        
          <button
            type="button"
            onClick={onDelete}
            disabled={updating || deleting}
            className="rounded-xl bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50"
          >
            {deleting ? "Deleting..." : "Delete Campaign"}
          </button>
        </div>
  
        <div className="flex justify-end border-t border-white/10 px-5 py-4 sm:px-6">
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

function StatusBadge({
  status,
}) {
  const normalized =
    String(
      status || "draft"
    ).toLowerCase();

  const config = {
    draft: {
      icon: Clock3,
      className:
        "bg-white/5 text-gray-400 border-white/10",
    },

    scheduled: {
      icon: CalendarDays,
      className:
        "bg-blue-400/10 text-blue-300 border-blue-400/10",
    },

    active: {
      icon: TrendingUp,
      className:
        "bg-green-400/10 text-green-300 border-green-400/10",
    },

    paused: {
      icon: Clock3,
      className:
        "bg-yellow-400/10 text-yellow-300 border-yellow-400/10",
    },

    completed: {
      icon: CheckCircle2,
      className:
        "bg-white/10 text-gray-300 border-white/10",
    },

    cancelled: {
      icon: XCircle,
      className:
        "bg-red-400/10 text-red-300 border-red-400/10",
    },
  };

  const current =
    config[normalized] ||
    config.draft;

  const Icon = current.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${current.className}`}
    >
      <Icon size={13} />
      {capitalize(
        normalized
      )}
    </span>
  );
}

function PlatformBadge({
  platform,
}) {
  const normalized =
    String(
      platform || ""
    ).toLowerCase();

  const isTribe =
    normalized.includes(
      "tribe"
    );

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
      Math.abs(
        index - page
      ) <= 1
    ) {
      pages.push(index);
    }
  }

  const uniquePages = [
    ...new Set(pages),
  ];

  return (
    <div className="flex flex-col gap-3 border-t border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-gray-600">
        Page {page} of{" "}
        {totalPages}
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page === 1}
          onClick={() =>
            onPageChange(
              page - 1
            )
          }
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-gray-500 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ArrowRight
            size={15}
            className="rotate-180"
          />
        </button>

        {uniquePages.map(
          (
            pageNumber,
            index
          ) => {
            const previous =
              uniquePages[
                index - 1
              ];

            const needsGap =
              previous &&
              pageNumber -
                previous >
                1;

            return (
              <div
                key={
                  pageNumber
                }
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
                    page ===
                    pageNumber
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
            page ===
            totalPages
          }
          onClick={() =>
            onPageChange(
              page + 1
            )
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
        No campaigns found
      </h3>

      <p className="mt-2 max-w-md text-sm leading-6 text-gray-600">
        There are no campaigns matching
        your current filters.
      </p>
    </div>
  );
}

function getCampaignId(
  campaign
) {
  return String(
    campaign?.id ||
      campaign?._id ||
      campaign?.campaign_id ||
      `${campaign?.name || "campaign"}-${
        campaign?.created_at ||
        Date.now()
      }`
  );
}

function parseAmount(value) {
  if (
    value === null ||
    value === undefined
  ) {
    return 0;
  }

  if (
    typeof value ===
    "number"
  ) {
    return value;
  }

  const cleaned =
    String(value)
      .replace(
        /[^0-9.-]/g,
        ""
      );

  const number =
    Number(cleaned);

  return Number.isFinite(
    number
  )
    ? number
    : 0;
}

function formatCurrency(
  value
) {
  return new Intl.NumberFormat(
    "en-NG",
    {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0,
    }
  ).format(
    Number(value) || 0
  );
}

function formatDate(
  value
) {
  if (!value) {
    return "—";
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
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

function capitalize(
  value
) {
  if (!value) {
    return "";
  }

  return (
    value.charAt(0).toUpperCase() +
    value.slice(1)
  );
}
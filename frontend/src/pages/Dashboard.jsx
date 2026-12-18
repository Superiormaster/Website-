import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Globe,
  Megaphone,
  MessageSquare,
  Newspaper,
  RefreshCw,
  TrendingUp,
  Users,
  ExternalLink,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

import api from "@/services/api";
import Skeleton from "@/dashboard-files/Skeleton";
import DateFilter from "@/dashboard-files/DateFilter";
import AdminLayout from "../portfolio_admin/AdminLayout";

export default function Dashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [range, setRange] = useState("7");

  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingChart, setLoadingChart] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = async () => {
    try {
      setLoadingStats(true);

      const res = await api.get("/api/admin/dashboard");

      setStats(res.data);
    } catch (error) {
      console.error("Failed to load dashboard:", error);
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    const fetchChart = async () => {
      try {
        setLoadingChart(true);

        const res = await api.get(
          `/api/admin/analytics/messages?days=${range}`
        );

        setChartData(
          Array.isArray(res.data)
            ? res.data
            : []
        );
      } catch (error) {
        console.error("Failed to load analytics:", error);
        setChartData([]);
      } finally {
        setLoadingChart(false);
      }
    };

    fetchChart();
  }, [range]);

  const refreshDashboard = async () => {
    try {
      setRefreshing(true);

      await fetchStats();

      await new Promise((resolve) => setTimeout(resolve, 300));
    } finally {
      setRefreshing(false);
    }
  };

  if (loadingStats && !stats) {
    return (
      <AdminLayout>
        <div className="min-h-screen bg-[#080b11] p-4 md:p-6">
          <Skeleton />
        </div>
      </AdminLayout>
    );
  }

  const counts = stats?.counts || {};

  const recentMessages = Array.isArray(stats?.recent_messages)
    ? stats.recent_messages
    : [];

  const contacts =
    counts.contacts ??
    counts.messages ??
    0;

  const advertisingRequests =
    counts.advertising_requests ??
    counts.advertisements ??
    0;

  const campaigns =
    counts.campaigns ??
    0;

  const users =
    counts.users ??
    0;

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#080b12] text-gray-100">

        <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 lg:px-8">

          {/* =====================================================
              HEADER
          ====================================================== */}

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

              <div>
                <div className="mb-2 flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/50" />

                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
                    Superior Master Int'l
                  </span>
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">
                  Admin Dashboard
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
                  Monitor your digital platforms, advertising activity,
                  messages and business operations from one place.
                </p>
              </div>

              <button
                type="button"
                onClick={refreshDashboard}
                disabled={refreshing}
                className="
                  inline-flex items-center justify-center gap-2
                  rounded-xl border border-white/[0.08]
                  bg-white/[0.03]
                  px-4 py-2.5
                  text-sm font-medium text-gray-300
                  transition
                  hover:bg-white/[0.07]
                  hover:text-white
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? "animate-spin" : ""}
                />

                {refreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </motion.div>

          {/* =====================================================
              QUICK ACTIONS
          ====================================================== */}

          <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">

            <QuickAction
              icon={Megaphone}
              label="Advertising"
              description="Manage requests"
              onClick={() => navigate("/admin/advertising")}
            />

            <QuickAction
              icon={MessageSquare}
              label="Messages"
              description="View inquiries"
              onClick={() => navigate("/admin/messages")}
            />

            <QuickAction
              icon={Newspaper}
              label="Superior News"
              description="Manage platform"
              onClick={() => navigate("/admin/superior-news")}
            />

            <QuickAction
              icon={Globe}
              label="Tribe"
              description="Manage platform"
              onClick={() => navigate("/admin/tribe")}
            />

          </div>

          {/* =====================================================
              STATS
          ====================================================== */}

          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

            <StatCard
              title="Contact Messages"
              value={counts.messages ?? 0}
              icon={MessageSquare}
              description="Business inquiries"
            />
          
            <StatCard
              title="All Ad Requests"
              value={counts.advertising_requests ?? 0}
              icon={Megaphone}
              description="Every advertising request"
            />
          
            <StatCard
              title="Active Campaigns"
              value={counts.active_campaigns ?? 0}
              icon={Activity}
              description="Campaigns marked active"
            />
          
            <StatCard
              title="Total Campaigns"
              value={counts.campaigns ?? 0}
              icon={BarChart3}
              description="All campaign statuses"
            />
          
            <StatCard
              title="Pending Payments"
              value={counts.pending_requests ?? 0}
              icon={TrendingUp}
              description="Requests awaiting payment"
            />
          
            <StatCard
              title="Rejected Requests"
              value={counts.rejected_requests ?? 0}
              icon={Users}
              description="Rejected advertising requests"
            />
          
          </div>

          {/* =====================================================
              PLATFORM OVERVIEW
          ====================================================== */}

          <section className="mb-8">

            <SectionHeader
              title="Digital Platforms"
              description="Overview of the Superior Master ecosystem."
            />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

              <PlatformCard
                icon={Newspaper}
                name="Superior News"
                description="Digital news and media platform."
                href="https://superiornews.app"
                status="Live"
                statusType="live"
              />

              <PlatformCard
                icon={Globe}
                name="Tribe"
                description="Social and community platform."
                onClick={() => navigate("/admin/tribe")}
                status="Active"
                statusType="active"
              />

            </div>

          </section>

          {/* =====================================================
              ANALYTICS
          ====================================================== */}

          <section className="mb-8">

            <SectionHeader
              title="Activity Analytics"
              description={`Message activity over the last ${range} days.`}
            />

            <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0d1118]">

              <div className="flex flex-col gap-4 border-b border-white/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10">
                    <TrendingUp
                      size={19}
                      className="text-indigo-400"
                    />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-white">
                      Messages
                    </p>

                    <p className="text-xs text-gray-500">
                      Incoming business activity
                    </p>
                  </div>
                </div>

                <DateFilter
                  value={range}
                  onChange={setRange}
                />

              </div>

              <div className="h-[320px] w-full p-4 md:p-6">

                {loadingChart ? (
                  <Skeleton />
                ) : chartData.length === 0 ? (
                  <EmptyState
                    icon={BarChart3}
                    title="No activity yet"
                    description="Message analytics will appear here when data becomes available."
                  />
                ) : (
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >
                    <LineChart
                      data={chartData}
                      margin={{
                        top: 10,
                        right: 10,
                        left: -20,
                        bottom: 0,
                      }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(255,255,255,0.05)"
                      />

                      <XAxis
                        dataKey="date"
                        stroke="#6b7280"
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                      />

                      <YAxis
                        allowDecimals={false}
                        stroke="#6b7280"
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                      />

                      <Tooltip
                        cursor={{
                          stroke: "rgba(129,140,248,0.2)",
                        }}
                        contentStyle={{
                          backgroundColor: "#0b0f16",
                          border: "1px solid rgba(255,255,255,0.08)",
                          borderRadius: "12px",
                          color: "#fff",
                        }}
                      />

                      <Line
                        type="monotone"
                        dataKey="count"
                        stroke="#818cf8"
                        strokeWidth={3}
                        dot={false}
                        activeDot={{
                          r: 5,
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}

              </div>

            </div>

          </section>

          {/* =====================================================
              RECENT BUSINESS ACTIVITY
          ====================================================== */}

          <section>

            <div className="mb-4 flex items-end justify-between gap-4">

              <SectionHeader
                title="Recent Activity"
                description="Latest business messages and inquiries."
              />

              <button
                type="button"
                onClick={() => navigate("/admin/messages")}
                className="
                  hidden items-center gap-1
                  text-xs font-medium text-indigo-400
                  transition hover:text-indigo-300
                  sm:flex
                "
              >
                View all
                <ArrowRight size={14} />
              </button>

            </div>

            <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0d1118]">

              {recentMessages.length === 0 ? (
                <EmptyState
                  icon={Activity}
                  title="No recent activity"
                  description="New contact and business inquiries will appear here."
                />
              ) : (
                <div className="divide-y divide-white/[0.06]">

                  {recentMessages.slice(0, 6).map((message) => (
                    <ActivityRow
                      key={message.id}
                      message={message}
                    />
                  ))}

                </div>
              )}

            </div>

            <button
              type="button"
              onClick={() => navigate("/admin/messages")}
              className="
                mt-3 flex w-full items-center
                justify-center gap-2 rounded-xl
                border border-white/[0.07]
                bg-white/[0.02]
                py-3 text-sm font-medium
                text-gray-400
                transition
                hover:bg-white/[0.05]
                hover:text-white
                sm:hidden
              "
            >
              View all messages
              <ArrowRight size={15} />
            </button>

          </section>

        </div>
      </div>
    </AdminLayout>
  );
}

/* ================================================================
   STAT CARD
================================================================ */

function StatCard({
  title,
  value,
  icon: Icon,
  description,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="
        group relative overflow-hidden
        rounded-2xl border border-white/[0.07]
        bg-[#0d1118]
        p-5
        transition
        hover:border-white/[0.12]
      "
    >
      <div className="flex items-start justify-between gap-4">

        <div>
          <p className="text-xs font-medium text-gray-500">
            {title}
          </p>

          <p className="mt-2 text-3xl font-bold tracking-tight text-white">
            {value}
          </p>

          <p className="mt-1 text-xs text-gray-600">
            {description}
          </p>
        </div>

        <div className="
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-xl
          bg-indigo-500/10
          text-indigo-400
          transition
          group-hover:bg-indigo-500/15
        ">
          <Icon size={19} />
        </div>

      </div>
    </motion.div>
  );
}

/* ================================================================
   QUICK ACTION
================================================================ */

function QuickAction({
  icon: Icon,
  label,
  description,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="
        group flex items-center gap-3
        rounded-xl
        border border-white/[0.07]
        bg-[#0d1118]
        p-3
        text-left
        transition
        hover:border-indigo-500/20
        hover:bg-white/[0.04]
      "
    >
      <div className="
        flex h-9 w-9 shrink-0
        items-center justify-center
        rounded-lg
        bg-white/[0.05]
        text-gray-400
        transition
        group-hover:bg-indigo-500/10
        group-hover:text-indigo-400
      ">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <p className="truncate text-xs font-semibold text-white">
          {label}
        </p>

        <p className="mt-0.5 truncate text-[10px] text-gray-600">
          {description}
        </p>
      </div>
    </button>
  );
}

/* ================================================================
   PLATFORM CARD
================================================================ */

function PlatformCard({
  icon: Icon,
  name,
  description,
  href,
  onClick,
  status,
  statusType,
}) {
  const content = (
    <>
      <div className="flex items-center gap-4">

        <div className="
          flex h-12 w-12 shrink-0
          items-center justify-center
          rounded-xl
          bg-white/[0.05]
          text-gray-300
        ">
          <Icon size={22} />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">
              {name}
            </h3>

            <span
              className={`
                rounded-full px-2 py-0.5
                text-[9px] font-semibold
                uppercase tracking-wide
                ${
                  statusType === "live"
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-indigo-500/10 text-indigo-400"
                }
              `}
            >
              {status}
            </span>
          </div>

          <p className="mt-1 text-xs text-gray-500">
            {description}
          </p>
        </div>

      </div>

      <ArrowRight
        size={17}
        className="
          shrink-0 text-gray-600
          transition
          group-hover:translate-x-1
          group-hover:text-gray-300
        "
      />
    </>
  );

  const className = `
    group flex items-center justify-between
    gap-4 rounded-2xl
    border border-white/[0.07]
    bg-[#0d1118]
    p-5
    text-left
    transition
    hover:border-white/[0.12]
    hover:bg-white/[0.025]
  `;

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full ${className}`}
    >
      {content}
    </button>
  );
}

/* ================================================================
   SECTION HEADER
================================================================ */

function SectionHeader({
  title,
  description,
}) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-semibold text-white">
        {title}
      </h2>

      <p className="mt-1 text-xs text-gray-600">
        {description}
      </p>
    </div>
  );
}

/* ================================================================
   ACTIVITY ROW
================================================================ */

function ActivityRow({ message }) {
  return (
    <div className="flex items-center gap-4 p-4 transition hover:bg-white/[0.02]">

      <div className="
        flex h-10 w-10 shrink-0
        items-center justify-center
        rounded-xl
        bg-indigo-500/10
        text-indigo-400
      ">
        <MessageSquare size={17} />
      </div>

      <div className="min-w-0 flex-1">

        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">

          <p className="truncate text-sm font-medium text-gray-200">
            {message.email || "Unknown sender"}
          </p>

          {message.created_at && (
            <span className="shrink-0 text-[10px] text-gray-600">
              {formatDate(message.created_at)}
            </span>
          )}

        </div>

        <p className="mt-1 truncate text-xs text-gray-500">
          {message.message || "No message content"}
        </p>

      </div>

    </div>
  );
}

/* ================================================================
   EMPTY STATE
================================================================ */

function EmptyState({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div className="flex h-full min-h-[220px] flex-col items-center justify-center px-6 text-center">

      <div className="
        mb-4 flex h-12 w-12
        items-center justify-center
        rounded-2xl
        bg-white/[0.04]
        text-gray-600
      ">
        <Icon size={21} />
      </div>

      <h3 className="text-sm font-semibold text-gray-300">
        {title}
      </h3>

      <p className="mt-1 max-w-sm text-xs leading-5 text-gray-600">
        {description}
      </p>

    </div>
  );
}

/* ================================================================
   DATE FORMAT
================================================================ */

function formatDate(date) {
  try {
    return new Date(date).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
}
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BarChart3,
  ExternalLink,
  Globe,
  Newspaper,
  RefreshCw,
  Users,
  Eye,
  MessageSquare,
  TrendingUp,
} from "lucide-react";

import api from "../services/api";
import AdminLayout from "../portfolio_admin/AdminLayout";

export default function SuperiorNewsAdmin() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const loadData = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      /*
       * Keep this endpoint flexible.
       *
       * If the backend already provides Superior News statistics,
       * they can be returned from:
       *
       * GET /api/admin/superior-news
       *
       * Until then, the page safely falls back to zero values.
       */
      const response = await api.get("/api/admin/superior-news");

      setData(response?.data || {});
    } catch (err) {
      console.error("Failed to load Superior News admin data:", err);

      setError(
        err?.response?.data?.message ||
          "Unable to load Superior News data."
      );

      setData({});
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const stats = [
    {
      label: "Published Articles",
      value: data?.articles ?? data?.published_articles ?? 0,
      icon: Newspaper,
    },
    {
      label: "Total Views",
      value: data?.views ?? data?.total_views ?? 0,
      icon: Eye,
    },
    {
      label: "Registered Users",
      value: data?.users ?? data?.registered_users ?? 0,
      icon: Users,
    },
    {
      label: "Comments",
      value: data?.comments ?? data?.total_comments ?? 0,
      icon: MessageSquare,
    },
  ];

  const platformFeatures = [
    {
      title: "News Publishing",
      description:
        "Monitor the publication activity and content performance of Superior News.",
      icon: Newspaper,
    },
    {
      title: "Audience",
      description:
        "Track readers, registered users and audience growth across the platform.",
      icon: Users,
    },
    {
      title: "Performance",
      description:
        "Monitor traffic, views and engagement to understand how the platform is performing.",
      icon: TrendingUp,
    },
    {
      title: "Analytics",
      description:
        "Review platform-level statistics and identify opportunities for growth.",
      icon: BarChart3,
    },
  ];

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#080b12] px-4 py-6 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">

          {/* Header */}
          <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm text-gray-400">
                <Globe size={16} />
                <span>Platforms</span>
                <span>/</span>
                <span className="text-gray-300">Superior News</span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Superior News
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
                Manage and monitor the Superior News platform from the
                Superior Master administration console.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => loadData(true)}
                disabled={refreshing}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <a
                href="https://superiornews.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-gray-200"
              >
                Visit Superior News
                <ExternalLink size={16} />
              </a>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-5 py-4 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* Stats */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat, index) => {
              const Icon = stat.icon;

              return (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/5">
                      <Icon size={20} className="text-gray-300" />
                    </div>

                    <span className="text-xs font-medium text-gray-500">
                      Platform
                    </span>
                  </div>

                  <p className="text-2xl font-bold text-white">
                    {loading ? "—" : stat.value.toLocaleString()}
                  </p>

                  <p className="mt-1 text-sm text-gray-400">
                    {stat.label}
                  </p>
                </motion.div>
              );
            })}
          </div>

          {/* Main content */}
          <div className="mt-6 grid gap-6 lg:grid-cols-3">

            {/* Platform overview */}
            <section className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">
                    Platform Overview
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Superior News at a glance.
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5">
                  <Newspaper size={18} />
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <div className="h-2.5 w-2.5 rounded-full bg-green-400" />
                      <span className="text-sm font-medium text-green-300">
                        Platform Active
                      </span>
                    </div>

                    <h3 className="text-xl font-semibold">
                      Superior News
                    </h3>

                    <p className="mt-2 max-w-xl text-sm leading-6 text-gray-400">
                      The news platform operated by Superior Master
                      International, delivering news and information to
                      its growing audience.
                    </p>
                  </div>

                  <a
                    href="https://superiornews.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-gray-300 transition hover:text-white"
                  >
                    Open platform
                    <ArrowUpRight size={16} />
                  </a>
                </div>
              </div>

              {/* Feature grid */}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {platformFeatures.map((feature) => {
                  const Icon = feature.icon;

                  return (
                    <div
                      key={feature.title}
                      className="rounded-2xl border border-white/10 bg-black/10 p-5 transition hover:bg-white/[0.04]"
                    >
                      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white/5">
                        <Icon size={18} />
                      </div>

                      <h3 className="font-semibold text-white">
                        {feature.title}
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-gray-500">
                        {feature.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Quick actions */}
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <div className="mb-6">
                <h2 className="text-lg font-semibold">
                  Quick Actions
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Common Superior News actions.
                </p>
              </div>

              <div className="space-y-3">
                <a
                  href="https://superiornews.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:bg-white/[0.07]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5">
                      <Globe size={18} />
                    </div>

                    <div>
                      <p className="text-sm font-medium">
                        Open Website
                      </p>
                      <p className="text-xs text-gray-500">
                        Visit Superior News
                      </p>
                    </div>
                  </div>

                  <ArrowUpRight size={17} className="text-gray-500" />
                </a>

                <button
                  type="button"
                  onClick={() => loadData(true)}
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:bg-white/[0.07]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5">
                      <BarChart3 size={18} />
                    </div>

                    <div>
                      <p className="text-sm font-medium">
                        Refresh Analytics
                      </p>
                      <p className="text-xs text-gray-500">
                        Update platform statistics
                      </p>
                    </div>
                  </div>

                  <RefreshCw size={17} className="text-gray-500" />
                </button>
              </div>

              {/* Growth placeholder */}
              <div className="mt-6 rounded-2xl border border-dashed border-white/10 p-5">
                <div className="mb-3 flex items-center gap-2">
                  <TrendingUp size={17} />
                  <span className="text-sm font-medium">
                    Growth Analytics
                  </span>
                </div>

                <p className="text-sm leading-6 text-gray-500">
                  Detailed audience growth, article performance and
                  traffic analytics can be connected here as the
                  Superior News admin API expands.
                </p>
              </div>
            </section>
          </div>

          {/* Bottom information */}
          <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-semibold">
                  Superior News Administration
                </h2>

                <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-500">
                  This section is the corporate control layer. Content
                  publishing, advertising, campaign management and
                  detailed newsroom operations can be connected to
                  their respective backend services independently.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-gray-500">
                <ActivityIcon />
                <span>Superior Master Admin</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}

function ActivityIcon() {
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5">
      <BarChart3 size={15} />
    </div>
  );
}
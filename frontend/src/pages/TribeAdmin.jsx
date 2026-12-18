import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  ExternalLink,
  Globe,
  MessageCircle,
  RefreshCw,
  Users,
  Video,
  Heart,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

import api from "../services/api";
import AdminLayout from "../portfolio_admin/AdminLayout";

export default function TribeAdmin() {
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
       * This endpoint can be connected to the Tribe backend later.
       *
       * Expected future endpoint:
       * GET /api/admin/tribe
       *
       * The defensive fallbacks below allow the page to work even
       * before all Tribe analytics have been implemented.
       */
      const response = await api.get("/api/admin/tribe");

      setData(response?.data || {});
    } catch (err) {
      console.error("Failed to load Tribe admin data:", err);

      setError(
        err?.response?.data?.message ||
          "Unable to load Tribe platform data."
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
      label: "Registered Users",
      value: data?.users ?? data?.registered_users ?? 0,
      icon: Users,
    },
    {
      label: "Posts",
      value: data?.posts ?? data?.total_posts ?? 0,
      icon: Activity,
    },
    {
      label: "Communities",
      value: data?.communities ?? data?.tribes ?? 0,
      icon: Globe,
    },
    {
      label: "Messages",
      value: data?.messages ?? data?.total_messages ?? 0,
      icon: MessageCircle,
    },
  ];

  const features = [
    {
      title: "Community",
      description:
        "Monitor Tribes, community activity and the growth of the platform's social ecosystem.",
      icon: Users,
    },
    {
      title: "Posts & Engagement",
      description:
        "Track posts, reactions, comments and other engagement activity across Tribe.",
      icon: Heart,
    },
    {
      title: "Chat",
      description:
        "Monitor the platform's messaging ecosystem and communication activity.",
      icon: MessageCircle,
    },
    {
      title: "Reels",
      description:
        "Keep track of short-form video activity and the growth of Tribe's creator ecosystem.",
      icon: Video,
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
                <span className="text-gray-300">Tribe</span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Tribe
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
                Manage and monitor Tribe, the community and social
                platform operated by Superior Master International.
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
                href="/tribe"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-gray-200"
              >
                View Tribe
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
                      Tribe
                    </span>
                  </div>

                  <p className="text-2xl font-bold text-white">
                    {loading
                      ? "—"
                      : Number(stat.value || 0).toLocaleString()}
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
                    Tribe activity and ecosystem overview.
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5">
                  <Activity size={18} />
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
                      Tribe
                    </h3>

                    <p className="mt-2 max-w-xl text-sm leading-6 text-gray-400">
                      A social and community platform built to connect
                      people, creators and communities in one ecosystem.
                    </p>
                  </div>

                  <a
                    href="/tribe"
                    className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-gray-300 transition hover:text-white"
                  >
                    View platform
                    <ArrowUpRight size={16} />
                  </a>
                </div>
              </div>

              {/* Feature grid */}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {features.map((feature) => {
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
                  Common Tribe administration actions.
                </p>
              </div>

              <div className="space-y-3">

                {/* View Tribe */}
                <a
                  href="/tribe"
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:bg-white/[0.07]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5">
                      <Globe size={18} />
                    </div>

                    <div>
                      <p className="text-sm font-medium">
                        View Tribe
                      </p>

                      <p className="text-xs text-gray-500">
                        Open the corporate Tribe page
                      </p>
                    </div>
                  </div>

                  <ArrowUpRight
                    size={17}
                    className="text-gray-500"
                  />
                </a>

                {/* Refresh */}
                <button
                  type="button"
                  onClick={() => loadData(true)}
                  disabled={refreshing}
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:bg-white/[0.07] disabled:opacity-50"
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
                        Update Tribe statistics
                      </p>
                    </div>
                  </div>

                  <RefreshCw
                    size={17}
                    className={
                      refreshing
                        ? "animate-spin text-gray-500"
                        : "text-gray-500"
                    }
                  />
                </button>
              </div>

              {/* Mobile / app */}
              <div className="mt-6 rounded-2xl border border-white/10 bg-black/10 p-5">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5">
                    <Smartphone size={18} />
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold">
                      Mobile Experience
                    </h3>

                    <p className="text-xs text-gray-500">
                      Tribe app ecosystem
                    </p>
                  </div>
                </div>

                <p className="text-sm leading-6 text-gray-500">
                  Android, iOS and PWA access can be connected here
                  once the official application links are finalized.
                </p>
              </div>
            </section>
          </div>

          {/* Management areas */}
          <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold">
                Tribe Management Areas
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Core areas that can be connected to the Tribe backend.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <ManagementCard
                icon={Users}
                title="Users"
                description="Manage and monitor Tribe accounts."
              />

              <ManagementCard
                icon={Globe}
                title="Communities"
                description="Monitor Tribes and community activity."
              />

              <ManagementCard
                icon={MessageCircle}
                title="Messages"
                description="Monitor platform communication."
              />

              <ManagementCard
                icon={ShieldCheck}
                title="Moderation"
                description="Handle reports and platform safety."
              />
            </div>
          </section>

          {/* Bottom information */}
          <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-semibold">
                  Tribe Administration
                </h2>

                <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-500">
                  This section provides the corporate control layer
                  for Tribe. Detailed user, community, content,
                  moderation and analytics controls can be connected
                  independently to the Tribe backend.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Activity size={15} />
                <span>Superior Master Admin</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}

function ManagementCard({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/10 p-5 transition hover:bg-white/[0.04]">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white/5">
        <Icon size={18} />
      </div>

      <h3 className="font-semibold text-white">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-gray-500">
        {description}
      </p>
    </div>
  );
}
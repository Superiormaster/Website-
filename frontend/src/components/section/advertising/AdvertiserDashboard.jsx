import {
  BarChart3,
  CreditCard,
  FileText,
  Image,
  Megaphone,
  Plus,
  Wallet,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import CurrencyRefreshButton from "./CurrencyRefreshButton";
import advertiserApi from "../../../services/advertiserApi";
import { useAdvertiser } from "../../../context/AdvertiserContext";

export default function AdvertiserDashboard() {
  const navigate = useNavigate();
  const { user } = useAdvertiser();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
  
        const response = await advertiserApi.get(
          "/api/advertising/dashboard"
        );
  
        setDashboard(response.data);
      } catch (error) {
        setError(
          error.response?.data?.error ||
          "Unable to load your advertising dashboard."
        );
      } finally {
        setLoading(false);
      }
    };
  
    loadDashboard();
  }, []);

  const currency = dashboard?.currency?.symbol || "₦";

  const stats = [
    {
      label: "Campaigns",
      value: dashboard?.stats?.campaigns ?? 0,
      icon: Megaphone,
    },
    {
      label: "Active Campaigns",
      value: dashboard?.stats?.active_campaigns ?? 0,
      icon: BarChart3,
    },
    {
      label: "Total Spent",
      value: `${currency}${(
        dashboard?.stats?.total_spent ?? 0
      ).toLocaleString()}`,
      icon: Wallet,
    },
    {
      label: "Payments",
      value: dashboard?.stats?.payments ?? 0,
      icon: CreditCard,
    },
  ];

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
              Advertiser Dashboard
            </p>

            <h1 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
              Welcome, {user?.contact_name || "Advertiser"}
            </h1>

            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Manage your advertising campaigns, media and payments.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/advert")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus size={18} />
            Create Campaign
          </button>
        </div>
        <div className="mb-6">
          <CurrencyRefreshButton />
        </div>

        {/* Company Profile */}
        <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              {/* Company Profile Image */}
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
                {user?.profile_image_url ? (
                  <img
                    src={user.profile_image_url}
                    alt={`${user?.company_name || "Company"} `}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <Image
                    size={30}
                    className="text-gray-400"
                    aria-hidden="true"
                  />
                )}
              </div>
    
              {/* Company Details */}
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Company Profile
                </p>
    
                <h2 className="mt-1 break-words text-lg font-bold text-gray-900 dark:text-white">
                  {user?.company_name || "Company"}
                </h2>
    
                <p className="mt-1 break-all text-sm text-gray-600 dark:text-gray-400">
                  {user?.email}
                </p>
    
                {user?.profile_url ? (
                  <a
                    href={user.profile_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex max-w-full items-center gap-1 break-all text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:underline dark:text-indigo-400"
                  >
                    <span className="truncate">
                      {user.profile_url.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
                    </span>
                    <span aria-hidden="true">↗</span>
                  </a>
                ) : (
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    No company website added yet.
                  </p>
                )}
              </div>
            </div>
    
            <button
              type="button"
              onClick={() => navigate("/advertiser/company")}
              className="shrink-0 rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Edit company
            </button>
          </div>
        </section>

        {/* Stats */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-xl bg-indigo-50 p-3 dark:bg-indigo-950/40">
                    <Icon
                      size={20}
                      className="text-indigo-600 dark:text-indigo-400"
                    />
                  </div>
                </div>

                <p className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">
                  {stat.value}
                </p>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {stat.label}
                </p>
              </div>
            );
          })}
        </section>

        {/* Dashboard sections */}
        <section className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">

          <DashboardCard
            icon={Megaphone}
            title="Campaigns"
            description="Create and manage your advertising campaigns."
            onClick={() => navigate("/advertiser/campaigns")}
          />

          <DashboardCard
            icon={CreditCard}
            title="Payments"
            description="View your advertising payments and transactions."
            onClick={() => navigate("/advertiser/payments")}
          />

          <DashboardCard
            icon={Image}
            title="Media"
            description="Manage your uploaded advertising creatives."
            onClick={() => navigate("/advertiser/media")}
          />

          <DashboardCard
            icon={BarChart3}
            title="Analytics"
            description="View impressions, clicks and campaign performance."
            onClick={() => navigate("/advertiser/analytics")}
          />

        </section>

        {/* Empty state */}
        <section className="mt-8 rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-900">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/40">
            <FileText
              size={24}
              className="text-indigo-600 dark:text-indigo-400"
            />
          </div>

          <h2 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">
            No campaigns yet
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm text-gray-600 dark:text-gray-400">
            Create your first advertising campaign and choose where you want
            your advertisement to appear.
          </p>

          <button
            type="button"
            onClick={() => navigate("/advertise/request")}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus size={18} />
            Start advertising
          </button>
        </section>
      </div>
    </main>
  );
}

function DashboardCard({
  icon: Icon,
  title,
  description,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/40">
        <Icon
          size={20}
          className="text-indigo-600 dark:text-indigo-400"
        />
      </div>

      <h3 className="mt-4 font-bold text-gray-900 dark:text-white">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
        {description}
      </p>

      <span className="mt-4 inline-block text-sm font-semibold text-indigo-600 dark:text-indigo-400">
        Open →
      </span>
    </button>
  );
}
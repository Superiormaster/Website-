import {
  CheckCircle2,
  Clock3,
  CreditCard,
  Download,
  ExternalLink,
  Filter,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import advertiserApi from "../../../services/advertiserApi";

const STATUS = {
  pending: {
    label: "Pending",
    icon: Clock3,
    className:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },

  processing: {
    label: "Processing",
    icon: Clock3,
    className:
      "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  },

  successful: {
    label: "Successful",
    icon: CheckCircle2,
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  },

  failed: {
    label: "Failed",
    icon: XCircle,
    className:
      "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
  },

  refunded: {
    label: "Refunded",
    icon: ExternalLink,
    className:
      "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300",
  },

  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    className:
      "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  },
};

const formatMoney = (amount, currency = "NGN") => {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number(amount || 0));
  } catch {
    return `${currency} ${Number(amount || 0).toLocaleString()}`;
  }
};

const formatDate = (value) => {
  if (!value) return "—";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
};

const formatStatus = (status) => {
  if (!status) return "Unknown";

  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const formatProvider = (provider) => {
  if (!provider) return "—";

  return provider
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

export default function Payments() {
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
      setError(
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to load your payments."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const payments = dashboard?.payments || [];

  const currency = dashboard?.currency?.code || "NGN";

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const searchableText = [
        payment.reference,
        payment.provider,
        payment.provider_transaction_id,
        payment.request_id,
        payment.campaign_id,
        payment.status,
      ]
        .filter(
          (value) =>
            value !== null &&
            value !== undefined
        )
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !query || searchableText.includes(query);

      const matchesStatus =
        status === "all" ||
        payment.status === status;

      return matchesSearch && matchesStatus;
    });
  }, [payments, search, status]);

  const successfulPayments = payments.filter(
    (payment) => payment.status === "successful"
  );

  const pendingPayments = payments.filter(
    (payment) =>
      payment.status === "pending" ||
      payment.status === "processing"
  );

  const successfulTotal = successfulPayments.reduce(
    (sum, payment) =>
      sum + Number(payment.amount || 0),
    0
  );

  const pendingTotal = pendingPayments.reduce(
    (sum, payment) =>
      sum + Number(payment.amount || 0),
    0
  );

  const failedPayments = payments.filter(
    (payment) => payment.status === "failed"
  );

  const totalTransactions = payments.length;

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl">
          <div className="animate-pulse">
            <div className="h-4 w-24 rounded bg-gray-200 dark:bg-gray-800" />

            <div className="mt-3 h-9 w-48 rounded bg-gray-200 dark:bg-gray-800" />

            <div className="mt-3 h-4 w-80 max-w-full rounded bg-gray-200 dark:bg-gray-800" />

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-32 rounded-2xl bg-white dark:bg-gray-900"
                />
              ))}
            </div>

            <div className="mt-8 h-20 rounded-2xl bg-white dark:bg-gray-900" />

            <div className="mt-5 h-96 rounded-2xl bg-white dark:bg-gray-900" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-gray-900">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              Billing
            </p>

            <h1 className="mt-1 text-3xl font-black text-gray-900 dark:text-white">
              Payments
            </h1>

            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Track payments made for your advertising campaigns.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <RefreshCw
              size={16}
              className={
                refreshing
                  ? "animate-spin"
                  : ""
              }
            />

            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* Error */}
        {error && (
          <section className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-bold text-red-800 dark:text-red-300">
                  Unable to load payments
                </p>

                <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                  {error}
                </p>
              </div>

              <button
                type="button"
                onClick={() => loadDashboard()}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Try again
              </button>
            </div>
          </section>
        )}

        {/* Summary */}
        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Summary
            icon={CreditCard}
            label="Successful payments"
            value={formatMoney(
              successfulTotal,
              currency
            )}
          />

          <Summary
            icon={Clock3}
            label="Pending payments"
            value={formatMoney(
              pendingTotal,
              currency
            )}
          />

          <Summary
            icon={CheckCircle2}
            label="Successful transactions"
            value={successfulPayments.length}
          />

          <Summary
            icon={XCircle}
            label="Failed transactions"
            value={failedPayments.length}
          />
        </section>

        {/* Filters */}
        <section className="mb-5 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col gap-3 md:flex-row">
            {/* Search */}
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
                placeholder="Search reference, campaign, provider or transaction..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm text-gray-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              />
            </div>

            {/* Status */}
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
                className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 py-3 pl-9 pr-9 text-sm text-gray-900 outline-none dark:border-gray-700 dark:bg-gray-950 dark:text-white md:w-48"
              >
                <option value="all">
                  All statuses
                </option>

                <option value="pending">
                  Pending
                </option>

                <option value="processing">
                  Processing
                </option>

                <option value="successful">
                  Successful
                </option>

                <option value="failed">
                  Failed
                </option>

                <option value="refunded">
                  Refunded
                </option>

                <option value="cancelled">
                  Cancelled
                </option>
              </select>
            </div>

            {/* Export */}{/*
            <button
              type="button"
              onClick={() =>
                exportPayments(filteredPayments)
              }
              disabled={!filteredPayments.length}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              <Download size={16} />
              Export
            </button>*/}
          </div>
        </section>

        {/* Result count */}
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Showing{" "}
            <span className="font-semibold text-gray-700 dark:text-gray-200">
              {filteredPayments.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-gray-700 dark:text-gray-200">
              {totalTransactions}
            </span>{" "}
            transactions
          </p>
        </div>

        {/* Empty */}
        {filteredPayments.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-900">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/40">
              <CreditCard
                size={24}
                className="text-indigo-600 dark:text-indigo-400"
              />
            </div>

            <h2 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">
              {payments.length === 0
                ? "No payments yet"
                : "No payments found"}
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">
              {payments.length === 0
                ? "Payments for your advertising campaigns will appear here once transactions are created."
                : "Try changing your search or payment status filter."}
            </p>

            {(search || status !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatus("all");
                }}
                className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Clear filters
              </button>
            )}
          </section>
        ) : (
          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">

            {/* Desktop */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[1050px]">
                <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
                  <tr>
                    <TableHeading>
                      Payment
                    </TableHeading>

                    <TableHeading>
                      Campaign
                    </TableHeading>

                    <TableHeading>
                      Amount
                    </TableHeading>

                    <TableHeading>
                      Provider
                    </TableHeading>

                    <TableHeading>
                      Status
                    </TableHeading>

                    <TableHeading>
                      Date
                    </TableHeading>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {filteredPayments.map(
                    (payment) => {
                      const config =
                        STATUS[payment.status] ||
                        STATUS.pending;

                      const Icon = config.icon;

                      return (
                        <tr
                          key={payment.id}
                          className="transition hover:bg-gray-50 dark:hover:bg-gray-800/40"
                        >
                          <td className="px-5 py-5">
                            <p className="font-bold text-gray-900 dark:text-white">
                              {payment.reference ||
                                `Payment #${payment.id}`}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              ID: {payment.id}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Transaction:{" "}
                              {payment.provider_transaction_id ||
                                "Not available"}
                            </p>
                          </td>

                          <td className="px-5 py-5">
                            <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                              Campaign #
                              {payment.campaign_id}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Request #
                              {payment.request_id}
                            </p>
                          </td>

                          <td className="px-5 py-5">
                            <p className="text-sm font-black text-gray-900 dark:text-white">
                              {formatMoney(
                                payment.amount,
                                payment.currency
                              )}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              {payment.currency}
                            </p>
                          </td>

                          <td className="px-5 py-5 text-sm font-medium text-gray-600 dark:text-gray-400">
                            {formatProvider(
                              payment.provider
                            )}
                          </td>

                          <td className="px-5 py-5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${config.className}`}
                            >
                              <Icon size={14} />
                              {config.label}
                            </span>
                          </td>

                          <td className="px-5 py-5">
                            <p className="text-sm text-gray-700 dark:text-gray-300">
                              {formatDate(
                                payment.paid_at ||
                                  payment.created_at
                              )}
                            </p>

                            {payment.paid_at && (
                              <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                                Paid
                              </p>
                            )}
                          </td>
                        </tr>
                      );
                    }
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile */}
            <div className="divide-y divide-gray-200 md:hidden dark:divide-gray-800">
              {filteredPayments.map(
                (payment) => {
                  const config =
                    STATUS[payment.status] ||
                    STATUS.pending;

                  const Icon = config.icon;

                  return (
                    <article
                      key={payment.id}
                      className="p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-bold text-gray-900 dark:text-white">
                            {payment.reference ||
                              `Payment #${payment.id}`}
                          </p>

                          <p className="mt-1 text-sm text-gray-500">
                            Campaign #
                            {payment.campaign_id}
                          </p>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs font-bold ${config.className}`}
                        >
                          <Icon size={13} />
                          {config.label}
                        </span>
                      </div>

                      <p className="mt-5 text-2xl font-black text-gray-900 dark:text-white">
                        {formatMoney(
                          payment.amount,
                          payment.currency
                        )}
                      </p>

                      <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 text-sm">
                        <Detail
                          label="Provider"
                          value={formatProvider(
                            payment.provider
                          )}
                        />

                        <Detail
                          label="Request"
                          value={`#${payment.request_id}`}
                        />

                        <Detail
                          label="Transaction"
                          value={
                            payment.provider_transaction_id ||
                            "Not available"
                          }
                        />

                        <Detail
                          label="Date"
                          value={formatDate(
                            payment.paid_at ||
                              payment.created_at
                          )}
                        />
                      </div>
                    </article>
                  );
                }
              )}
            </div>
          </section>
        )}

        {/* Payment information */}
        {payments.length > 0 && (
          <section className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5 dark:border-indigo-900/40 dark:bg-indigo-950/20">
            <div className="flex gap-3">
              <div className="mt-0.5">
                <CreditCard
                  size={19}
                  className="text-indigo-600 dark:text-indigo-400"
                />
              </div>

              <div>
                <h3 className="font-bold text-gray-900 dark:text-white">
                  Payment records
                </h3>

                <p className="mt-1 text-sm leading-6 text-gray-600 dark:text-gray-400">
                  Payment references and transaction IDs are
                  retained so you can match each payment with
                  your advertising campaign and payment
                  provider.
                </p>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function Summary({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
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

function TableHeading({ children }) {
  return (
    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-gray-500">
      {children}
    </th>
  );
}

function Detail({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-gray-500">
        {label}
      </p>

      <p className="mt-1 truncate font-semibold text-gray-800 dark:text-gray-300">
        {value}
      </p>
    </div>
  );
}

function exportPayments(payments) {
  if (!payments.length) return;

  const headers = [
    "ID",
    "Reference",
    "Request ID",
    "Campaign ID",
    "Provider",
    "Provider Transaction ID",
    "Amount",
    "Currency",
    "Status",
    "Paid At",
    "Created At",
  ];

  const rows = payments.map((payment) => [
    payment.id,
    payment.reference,
    payment.request_id,
    payment.campaign_id,
    payment.provider,
    payment.provider_transaction_id || "",
    payment.amount,
    payment.currency,
    payment.status,
    payment.paid_at || "",
    payment.created_at || "",
  ]);

  const csv = [
    headers,
    ...rows,
  ]
    .map((row) =>
      row
        .map((value) => {
          const stringValue = String(
            value ?? ""
          );

          return `"${stringValue.replace(
            /"/g,
            '""'
          )}"`;
        })
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = `advertising-payments-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}
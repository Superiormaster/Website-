// src/pages/DeletedItems.jsx

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  FileText,
  Megaphone,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  Users,
  X,
} from "lucide-react";

import api from "../services/api";
import AdminLayout from "../portfolio_admin/AdminLayout";

const PAGE_SIZE = 8;

const normalizeItems = (data) => {
  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.deleted_items)) return data.deleted_items;

  return [];
};

const getId = (item) =>
  item?.id ??
  item?.item_id ??
  item?.uuid ??
  item?.pk ??
  null;

const getTitle = (item) =>
  item?.title ||
  item?.name ||
  item?.subject ||
  item?.headline ||
  "Deleted Record";

const getDescription = (item) =>
  item?.description ||
  item?.message ||
  item?.content ||
  item?.text ||
  "";

const getType = (item) =>
  String(
    item?.type ||
      item?.record_type ||
      item?.entity_type ||
      item?.content_type ||
      "other"
  ).toLowerCase();

const getDeletedDate = (item) =>
  item?.deleted_at ||
  item?.deleted_on ||
  item?.removed_at ||
  item?.updated_at ||
  null;

const getDeletedBy = (item) =>
  item?.deleted_by_name ||
  item?.deleted_by ||
  item?.deleted_user ||
  "Administrator";

const formatDate = (value) => {
  if (!value) return "Unknown date";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatType = (type) => {
  if (!type) return "Other";

  return type
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getTypeIcon = (type) => {
  if (
    type.includes("message") ||
    type.includes("contact")
  ) {
    return MessageSquare;
  }

  if (
    type.includes("advert") ||
    type.includes("campaign")
  ) {
    return Megaphone;
  }

  if (
    type.includes("user") ||
    type.includes("member")
  ) {
    return Users;
  }

  if (
    type.includes("article") ||
    type.includes("news") ||
    type.includes("post")
  ) {
    return FileText;
  }

  return Trash2;
};

function TypeBadge({ type }) {
  const Icon = getTypeIcon(type);

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-gray-300">
      <Icon size={13} />
      {formatType(type)}
    </span>
  );
}

function DeleteConfirmModal({
  item,
  loading,
  onCancel,
  onConfirm,
}) {
  if (!item) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-red-500/20 bg-[#111216] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-2.5">
              <AlertTriangle
                size={19}
                className="text-red-300"
              />
            </div>

            <div>
              <h2 className="font-semibold text-white">
                Delete permanently
              </h2>

              <p className="text-xs text-gray-500">
                This action cannot be undone.
              </p>
            </div>
          </div>

          <button
            onClick={onCancel}
            disabled={loading}
            className="rounded-xl p-2 text-gray-500 transition hover:bg-white/[0.05] hover:text-white disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5">
          <p className="text-sm leading-6 text-gray-400">
            You are about to permanently delete:
          </p>

          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-sm font-semibold text-white">
              {getTitle(item)}
            </p>

            <div className="mt-2">
              <TypeBadge type={getType(item)} />
            </div>
          </div>

          <p className="mt-4 text-xs leading-5 text-red-300/70">
            The record will be permanently removed from the
            system and cannot be restored afterwards.
          </p>

          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              onClick={onCancel}
              disabled={loading}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-gray-300 transition hover:bg-white/[0.07] disabled:opacity-40"
            >
              Cancel
            </button>

            <button
              onClick={onConfirm}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 size={16} />

              {loading
                ? "Deleting..."
                : "Delete Forever"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TrashRow({
  item,
  onRestore,
  onDelete,
  restoring,
}) {
  const type = getType(item);
  const description = getDescription(item);

  return (
    <div className="border-b border-white/5 p-4 transition hover:bg-white/[0.02] sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="mt-0.5 rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
            {(() => {
              const Icon = getTypeIcon(type);

              return (
                <Icon
                  size={18}
                  className="text-gray-400"
                />
              );
            })()}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-semibold text-white">
                {getTitle(item)}
              </h3>

              <TypeBadge type={type} />
            </div>

            {description && (
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500">
                {description}
              </p>
            )}

            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-600">
              <span>
                Deleted {formatDate(getDeletedDate(item))}
              </span>

              <span>
                By {getDeletedBy(item)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 gap-2">
          <button
            onClick={() => onRestore(item)}
            disabled={restoring}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-2.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-400/10 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
          >
            <RotateCcw size={14} />

            {restoring ? "Restoring..." : "Restore"}
          </button>

          <button
            onClick={() => onDelete(item)}
            disabled={restoring}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-400/15 bg-red-400/[0.05] px-3 py-2.5 text-xs font-medium text-red-300 transition hover:bg-red-400/10 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
          >
            <Trash2 size={14} />
            Delete Forever
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DeletedItems() {
  const [items, setItems] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [restoringId, setRestoringId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [selectedForDelete, setSelectedForDelete] =
    useState(null);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);

  const fetchDeletedItems = async (showRefresh = false) => {
    try {
      setError("");

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await api.get("/api/admin/trash");

      setItems(normalizeItems(response?.data));
    } catch (err) {
      console.error("Failed to load trash:", err);

      setItems([]);

      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Unable to load deleted records."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDeletedItems();
  }, []);

  const availableTypes = useMemo(() => {
    const types = new Set();

    items.forEach((item) => {
      const type = getType(item);

      if (type) {
        types.add(type);
      }
    });

    return Array.from(types).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return items.filter((item) => {
      const title = getTitle(item).toLowerCase();
      const description = getDescription(item).toLowerCase();
      const type = getType(item);

      const matchesSearch =
        !query ||
        title.includes(query) ||
        description.includes(query) ||
        type.includes(query);

      const matchesType =
        typeFilter === "all" || type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [items, search, typeFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / PAGE_SIZE)
  );

  const visibleItems = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;

    return filteredItems.slice(
      start,
      start + PAGE_SIZE
    );
  }, [filteredItems, page]);

  useEffect(() => {
    setPage(1);
  }, [search, typeFilter]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const restoreItem = async (item) => {
    const id = getId(item);

    if (!id) {
      setMessage("This record does not have a valid ID.");
      return;
    }

    try {
      setRestoringId(id);
      setMessage("");
      setError("");

      await api.post(`/api/admin/trash/${id}/restore`);

      setItems((current) =>
        current.filter(
          (record) => getId(record) !== id
        )
      );

      setMessage(
        `${getTitle(item)} was restored successfully.`
      );
    } catch (err) {
      console.error("Failed to restore item:", err);

      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to restore this record."
      );
    } finally {
      setRestoringId(null);
    }
  };

  const permanentlyDelete = async () => {
    if (!selectedForDelete) return;

    const id = getId(selectedForDelete);

    if (!id) {
      setError("This record does not have a valid ID.");
      setSelectedForDelete(null);
      return;
    }

    try {
      setDeleting(true);
      setMessage("");
      setError("");

      await api.delete(`/api/admin/trash/${id}`);

      setItems((current) =>
        current.filter(
          (record) => getId(record) !== id
        )
      );

      setMessage(
        `${getTitle(selectedForDelete)} was permanently deleted.`
      );

      setSelectedForDelete(null);
    } catch (err) {
      console.error(
        "Failed to permanently delete item:",
        err
      );

      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to permanently delete this record."
      );
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("all");
  };

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#090a0c] text-white">
        <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

          {/* Header */}
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                System Management
              </p>

              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Trash
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
                Review deleted corporate records and restore
                them when necessary.
              </p>
            </div>

            <button
              onClick={() => fetchDeletedItems(true)}
              disabled={refreshing}
              className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={
                  refreshing ? "animate-spin" : ""
                }
              />

              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {/* Notice */}
          {message && (
            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.05] p-4">
              <CheckIcon />

              <p className="text-sm text-emerald-300">
                {message}
              </p>

              <button
                onClick={() => setMessage("")}
                className="ml-auto text-emerald-300/50 transition hover:text-emerald-300"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-red-400/15 bg-red-400/[0.05] p-4">
              <AlertTriangle
                size={18}
                className="mt-0.5 shrink-0 text-red-300"
              />

              <p className="text-sm text-red-300">
                {error}
              </p>

              <button
                onClick={() => setError("")}
                className="ml-auto text-red-300/50 transition hover:text-red-300"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Main */}
          <div className="mt-7 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">

            {/* Toolbar */}
            <div className="border-b border-white/10 p-4 sm:p-5">
              <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                <div className="relative w-full xl:max-w-md">
                  <Search
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Search deleted records..."
                    className="w-full rounded-xl border border-white/10 bg-black/20 py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-gray-600 focus:border-white/20"
                  />
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <select
                    value={typeFilter}
                    onChange={(event) =>
                      setTypeFilter(event.target.value)
                    }
                    className="rounded-xl border border-white/10 bg-[#111216] px-3 py-2.5 text-sm text-gray-300 outline-none focus:border-white/20"
                  >
                    <option value="all">
                      All record types
                    </option>

                    {availableTypes.map((type) => (
                      <option key={type} value={type}>
                        {formatType(type)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                <span>
                  {filteredItems.length} deleted{" "}
                  {filteredItems.length === 1
                    ? "record"
                    : "records"}
                </span>

                {(search || typeFilter !== "all") && (
                  <button
                    onClick={clearFilters}
                    className="underline underline-offset-4 transition hover:text-white"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>

            {/* Loading */}
            {loading ? (
              <div className="divide-y divide-white/5">
                {Array.from({ length: 6 }).map(
                  (_, index) => (
                    <div
                      key={index}
                      className="p-5"
                    >
                      <div className="flex gap-3">
                        <div className="h-10 w-10 animate-pulse rounded-xl bg-white/[0.06]" />

                        <div className="flex-1">
                          <div className="h-4 w-48 animate-pulse rounded bg-white/[0.06]" />

                          <div className="mt-2 h-3 w-72 animate-pulse rounded bg-white/[0.04]" />
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="flex min-h-[380px] flex-col items-center justify-center px-5 text-center">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <Trash2
                    size={26}
                    className="text-gray-500"
                  />
                </div>

                <h2 className="mt-4 text-base font-semibold text-white">
                  Trash is empty
                </h2>

                <p className="mt-1 max-w-sm text-sm leading-6 text-gray-500">
                  {search || typeFilter !== "all"
                    ? "No deleted records match your current filters."
                    : "Deleted corporate records will appear here."}
                </p>
              </div>
            ) : (
              <>
                <div>
                  {visibleItems.map((item, index) => (
                    <TrashRow
                      key={
                        getId(item) ??
                        `${getTitle(item)}-${index}`
                      }
                      item={item}
                      restoring={
                        restoringId === getId(item)
                      }
                      onRestore={restoreItem}
                      onDelete={setSelectedForDelete}
                    />
                  ))}
                </div>

                {/* Pagination */}
                <div className="flex flex-col gap-3 border-t border-white/10 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <p className="text-xs text-gray-500">
                    Page {page} of {totalPages}
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setPage((current) =>
                          Math.max(1, current - 1)
                        )
                      }
                      disabled={page === 1}
                      className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-gray-300 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft size={15} />
                      Previous
                    </button>

                    <button
                      onClick={() =>
                        setPage((current) =>
                          Math.min(
                            totalPages,
                            current + 1
                          )
                        )
                      }
                      disabled={page === totalPages}
                      className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-gray-300 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Security note */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex gap-3">
              <Shield
                size={18}
                className="mt-0.5 shrink-0 text-gray-500"
              />

              <div>
                <p className="text-sm font-medium text-gray-300">
                  Permanent deletion
                </p>

                <p className="mt-1 text-xs leading-5 text-gray-500">
                  Restore records whenever possible. Permanent
                  deletion should be restricted to authorized
                  administrators and recorded by the backend
                  audit system.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <DeleteConfirmModal
        item={selectedForDelete}
        loading={deleting}
        onCancel={() =>
          !deleting && setSelectedForDelete(null)
        }
        onConfirm={permanentlyDelete}
      />
    </AdminLayout>
  );
}

function CheckIcon() {
  return (
    <div className="mt-0.5 shrink-0">
      <div className="flex h-5 w-5 items-center justify-center rounded-full border border-emerald-400/20 bg-emerald-400/10">
        <span className="text-xs text-emerald-300">
          ✓
        </span>
      </div>
    </div>
  );
}
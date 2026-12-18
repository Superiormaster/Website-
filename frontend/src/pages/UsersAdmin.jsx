// src/pages/UsersAdmin.jsx

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  Mail,
  RefreshCw,
  Search,
  Shield,
  User,
  UserCheck,
  UserX,
  Users,
  X,
} from "lucide-react";

import api from "../services/api";
import AdminLayout from "../portfolio_admin/AdminLayout";

const PAGE_SIZE = 8;

const normalizeUsers = (data) => {
  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data)) return data.data;

  return [];
};

const getUserId = (user) =>
  user?.id ??
  user?.user_id ??
  user?.uuid ??
  user?.pk ??
  null;

const getUserName = (user) =>
  user?.name ||
  user?.full_name ||
  user?.username ||
  user?.display_name ||
  "Unnamed User";

const getUserEmail = (user) =>
  user?.email ||
  user?.email_address ||
  "No email";

const getUserRole = (user) =>
  String(user?.role || user?.user_role || "user").toLowerCase();

const getUserStatus = (user) => {
  if (
    user?.is_active === false ||
    user?.active === false ||
    String(user?.status || "").toLowerCase() === "inactive" ||
    String(user?.status || "").toLowerCase() === "suspended"
  ) {
    return "inactive";
  }

  return String(user?.status || "active").toLowerCase();
};

const getJoinedDate = (user) =>
  user?.created_at ||
  user?.date_joined ||
  user?.joined_at ||
  user?.registered_at ||
  null;

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getInitials = (user) => {
  const name = getUserName(user);

  if (!name || name === "Unnamed User") return "U";

  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

function StatCard({ icon: Icon, label, value, description }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-400">{label}</p>

          <p className="mt-2 text-2xl font-bold text-white">
            {value.toLocaleString()}
          </p>

          {description && (
            <p className="mt-1 text-xs text-gray-500">{description}</p>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
          <Icon size={20} className="text-gray-300" />
        </div>
      </div>
    </motion.div>
  );
}

function StatusBadge({ status }) {
  const normalized = String(status || "active").toLowerCase();

  const config = {
    active: {
      label: "Active",
      icon: CheckCircle2,
      className: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    },
    inactive: {
      label: "Inactive",
      icon: UserX,
      className: "border-red-400/20 bg-red-400/10 text-red-300",
    },
    suspended: {
      label: "Suspended",
      icon: UserX,
      className: "border-red-400/20 bg-red-400/10 text-red-300",
    },
    pending: {
      label: "Pending",
      icon: Clock3,
      className: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    },
  };

  const item = config[normalized] || config.active;
  const Icon = item.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${item.className}`}
    >
      <Icon size={13} />
      {item.label}
    </span>
  );
}

function RoleBadge({ role }) {
  const normalized = String(role || "user").toLowerCase();

  const isAdmin = normalized === "admin";
  const isStaff =
    normalized === "staff" ||
    normalized === "moderator" ||
    normalized === "manager";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
        isAdmin
          ? "border-purple-400/20 bg-purple-400/10 text-purple-300"
          : isStaff
          ? "border-blue-400/20 bg-blue-400/10 text-blue-300"
          : "border-white/10 bg-white/[0.05] text-gray-300"
      }`}
    >
      {isAdmin || isStaff ? <Shield size={13} /> : <User size={13} />}

      {normalized.charAt(0).toUpperCase() + normalized.slice(1)}
    </span>
  );
}

function UserAvatar({ user }) {
  const image =
    user?.avatar ||
    user?.avatar_url ||
    user?.profile_image ||
    user?.profile_picture ||
    user?.image;

  if (image) {
    return (
      <img
        src={image}
        alt={getUserName(user)}
        className="h-11 w-11 rounded-full border border-white/10 object-cover"
      />
    );
  }

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-sm font-semibold text-white">
      {getInitials(user)}
    </div>
  );
}

function UserModal({ user, onClose }) {
  if (!user) return null;

  const name = getUserName(user);
  const email = getUserEmail(user);
  const role = getUserRole(user);
  const status = getUserStatus(user);
  const id = getUserId(user);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/10 bg-[#101114] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-gray-500">
              User profile
            </p>

            <h2 className="mt-1 text-xl font-semibold text-white">
              User Details
            </h2>
          </div>

          <button
            onClick={onClose}
            className="rounded-xl p-2 text-gray-400 transition hover:bg-white/[0.06] hover:text-white"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <UserAvatar user={user} />

            <div className="min-w-0 flex-1">
              <h3 className="truncate text-xl font-semibold text-white">
                {name}
              </h3>

              <p className="mt-1 truncate text-sm text-gray-400">{email}</p>

              <div className="mt-3 flex flex-wrap gap-2">
                <RoleBadge role={role} />
                <StatusBadge status={status} />
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">
                User ID
              </p>

              <p className="mt-2 break-all text-sm text-white">
                {id ?? "Not available"}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">
                Joined
              </p>

              <p className="mt-2 text-sm text-white">
                {formatDate(getJoinedDate(user))}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-gray-500">
              Contact
            </p>

            <div className="mt-3 flex flex-wrap gap-3">
              {email !== "No email" ? (
                <a
                  href={`mailto:${email}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-gray-200 transition hover:bg-white/[0.08]"
                >
                  <Mail size={16} />
                  Email User
                </a>
              ) : (
                <span className="text-sm text-gray-500">
                  No email address available.
                </span>
              )}
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-amber-400/10 bg-amber-400/[0.04] p-4">
            <p className="text-sm font-medium text-amber-200">
              Account management
            </p>

            <p className="mt-1 text-xs leading-5 text-gray-500">
              User activation, suspension, role changes, and deletion should
              only be enabled here after the corresponding backend permissions
              and audit controls are implemented.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function UsersAdmin() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);

  const fetchUsers = async (showRefresh = false) => {
    try {
      setError("");

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await api.get("/api/admin/users");

      setUsers(normalizeUsers(response?.data));
    } catch (err) {
      console.error("Failed to load admin users:", err);

      setUsers([]);

      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Unable to load users right now."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const stats = useMemo(() => {
    const total = users.length;

    const active = users.filter(
      (user) => getUserStatus(user) === "active"
    ).length;

    const inactive = users.filter((user) => {
      const status = getUserStatus(user);
      return status === "inactive" || status === "suspended";
    }).length;

    const admins = users.filter(
      (user) => getUserRole(user) === "admin"
    ).length;

    return {
      total,
      active,
      inactive,
      admins,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((user) => {
      const name = getUserName(user).toLowerCase();
      const email = getUserEmail(user).toLowerCase();
      const username = String(user?.username || "").toLowerCase();

      const matchesSearch =
        !query ||
        name.includes(query) ||
        email.includes(query) ||
        username.includes(query);

      const role = getUserRole(user);
      const status = getUserStatus(user);

      const matchesRole =
        roleFilter === "all" || role === roleFilter;

      const matchesStatus =
        statusFilter === "all" ||
        status === statusFilter ||
        (statusFilter === "inactive" &&
          (status === "inactive" || status === "suspended"));

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / PAGE_SIZE)
  );

  const visibleUsers = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;

    return filteredUsers.slice(start, start + PAGE_SIZE);
  }, [filteredUsers, page]);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, statusFilter]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const pageStart =
    filteredUsers.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;

  const pageEnd = Math.min(
    page * PAGE_SIZE,
    filteredUsers.length
  );

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#090a0c] text-white">
        <div className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          {/* Header */}
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                Management
              </p>

              <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Users
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
                Manage and monitor users across Superior Master
                International's digital platforms.
              </p>
            </div>

            <button
              onClick={() => fetchUsers(true)}
              disabled={refreshing}
              className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />

              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {/* Stats */}
          <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={Users}
              label="Total users"
              value={stats.total}
              description="Accounts returned by the admin API"
            />

            <StatCard
              icon={UserCheck}
              label="Active users"
              value={stats.active}
              description="Currently active accounts"
            />

            <StatCard
              icon={UserX}
              label="Inactive users"
              value={stats.inactive}
              description="Inactive or suspended accounts"
            />

            <StatCard
              icon={Shield}
              label="Administrators"
              value={stats.admins}
              description="Accounts with admin role"
            />
          </div>

          {/* Main panel */}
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
                    placeholder="Search users..."
                    className="w-full rounded-xl border border-white/10 bg-black/20 py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-gray-600 focus:border-white/20"
                  />
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <select
                    value={roleFilter}
                    onChange={(event) =>
                      setRoleFilter(event.target.value)
                    }
                    className="rounded-xl border border-white/10 bg-[#111216] px-3 py-2.5 text-sm text-gray-300 outline-none focus:border-white/20"
                  >
                    <option value="all">All roles</option>
                    <option value="user">Users</option>
                    <option value="staff">Staff</option>
                    <option value="moderator">Moderators</option>
                    <option value="admin">Admins</option>
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(event) =>
                      setStatusFilter(event.target.value)
                    }
                    className="rounded-xl border border-white/10 bg-[#111216] px-3 py-2.5 text-sm text-gray-300 outline-none focus:border-white/20"
                  >
                    <option value="all">All statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                <span>
                  Showing {pageStart}–{pageEnd} of{" "}
                  {filteredUsers.length} users
                </span>

                {(search ||
                  roleFilter !== "all" ||
                  statusFilter !== "all") && (
                  <button
                    onClick={() => {
                      setSearch("");
                      setRoleFilter("all");
                      setStatusFilter("all");
                    }}
                    className="text-gray-300 underline underline-offset-4 hover:text-white"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>

            {/* Error */}
            {error && !loading && (
              <div className="m-4 rounded-2xl border border-red-400/10 bg-red-400/[0.05] p-4">
                <p className="text-sm font-medium text-red-300">
                  {error}
                </p>

                <button
                  onClick={() => fetchUsers()}
                  className="mt-2 text-xs text-gray-400 underline underline-offset-4 hover:text-white"
                >
                  Try again
                </button>
              </div>
            )}

            {/* Loading */}
            {loading ? (
              <div className="divide-y divide-white/5">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-4 p-5"
                  >
                    <div className="h-11 w-11 animate-pulse rounded-full bg-white/[0.06]" />

                    <div className="flex-1">
                      <div className="h-4 w-40 animate-pulse rounded bg-white/[0.06]" />
                      <div className="mt-2 h-3 w-56 animate-pulse rounded bg-white/[0.04]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="flex min-h-[360px] flex-col items-center justify-center px-5 text-center">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <Users size={25} className="text-gray-500" />
                </div>

                <h3 className="mt-4 text-base font-semibold text-white">
                  No users found
                </h3>

                <p className="mt-1 max-w-sm text-sm leading-6 text-gray-500">
                  {search ||
                  roleFilter !== "all" ||
                  statusFilter !== "all"
                    ? "Try changing your search or filters."
                    : "There are no users available from the admin API yet."}
                </p>
              </div>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full min-w-[900px]">
                    <thead>
                      <tr className="border-b border-white/10 text-left">
                        <th className="px-5 py-4 text-xs font-medium uppercase tracking-wide text-gray-500">
                          User
                        </th>

                        <th className="px-5 py-4 text-xs font-medium uppercase tracking-wide text-gray-500">
                          Role
                        </th>

                        <th className="px-5 py-4 text-xs font-medium uppercase tracking-wide text-gray-500">
                          Status
                        </th>

                        <th className="px-5 py-4 text-xs font-medium uppercase tracking-wide text-gray-500">
                          Joined
                        </th>

                        <th className="px-5 py-4 text-right text-xs font-medium uppercase tracking-wide text-gray-500">
                          Action
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-white/5">
                      {visibleUsers.map((user, index) => (
                        <motion.tr
                          key={
                            getUserId(user) ??
                            `${getUserEmail(user)}-${index}`
                          }
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{
                            delay: Math.min(index * 0.03, 0.2),
                          }}
                          className="transition hover:bg-white/[0.025]"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <UserAvatar user={user} />

                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-white">
                                  {getUserName(user)}
                                </p>

                                <p className="mt-0.5 truncate text-xs text-gray-500">
                                  {getUserEmail(user)}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <RoleBadge role={getUserRole(user)} />
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge
                              status={getUserStatus(user)}
                            />
                          </td>

                          <td className="px-5 py-4 text-sm text-gray-400">
                            {formatDate(getJoinedDate(user))}
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              onClick={() =>
                                setSelectedUser(user)
                              }
                              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-gray-300 transition hover:bg-white/[0.08] hover:text-white"
                            >
                              <Eye size={14} />
                              View
                            </button>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile cards */}
                <div className="divide-y divide-white/5 lg:hidden">
                  {visibleUsers.map((user, index) => (
                    <motion.div
                      key={
                        getUserId(user) ??
                        `${getUserEmail(user)}-${index}`
                      }
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: Math.min(index * 0.03, 0.2),
                      }}
                      className="p-4 sm:p-5"
                    >
                      <div className="flex items-start gap-3">
                        <UserAvatar user={user} />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">
                            {getUserName(user)}
                          </p>

                          <p className="mt-1 truncate text-xs text-gray-500">
                            {getUserEmail(user)}
                          </p>

                          <div className="mt-3 flex flex-wrap gap-2">
                            <RoleBadge role={getUserRole(user)} />
                            <StatusBadge
                              status={getUserStatus(user)}
                            />
                          </div>
                        </div>

                        <button
                          onClick={() => setSelectedUser(user)}
                          className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-gray-400 transition hover:bg-white/[0.08] hover:text-white"
                          aria-label={`View ${getUserName(user)}`}
                        >
                          <Eye size={16} />
                        </button>
                      </div>

                      <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
                        <span>
                          Joined {formatDate(getJoinedDate(user))}
                        </span>

                        {getUserId(user) && (
                          <span className="max-w-[150px] truncate">
                            ID: {getUserId(user)}
                          </span>
                        )}
                      </div>
                    </motion.div>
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
                          Math.min(totalPages, current + 1)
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

          {/* Admin note */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex gap-3">
              <Shield
                size={18}
                className="mt-0.5 shrink-0 text-gray-500"
              />

              <div>
                <p className="text-sm font-medium text-gray-300">
                  Administration & security
                </p>

                <p className="mt-1 text-xs leading-5 text-gray-500">
                  This page is intentionally read-focused for now.
                  Destructive actions and permission changes should
                  be connected only after backend authorization,
                  confirmation flows, and audit logging are in place.
                </p>
              </div>
            </div>
          </div>
        </div>

        <UserModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      </div>
    </AdminLayout>
  );
}
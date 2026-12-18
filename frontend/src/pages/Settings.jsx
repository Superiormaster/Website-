// src/pages/Settings.jsx

import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  LogOut,
  Shield,
  Trash2,
  User,
} from "lucide-react";

import api from "@/services/api";
import AdminLayout from "../portfolio_admin/AdminLayout";
import { UserContext } from "@/portfolio_admin/UserContext";

export default function Settings() {
  const { user } = useContext(UserContext);
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  if (!user) {
    return (
      <AdminLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <p className="text-sm text-gray-500">
            Loading settings...
          </p>
        </div>
      </AdminLayout>
    );
  }

  const updatePassword = async () => {
    if (!password || !confirmPassword) {
      alert("Please enter and confirm your new password.");
      return;
    }

    if (password.length < 8) {
      alert("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await api.post("/api/admin/settings/password", {
        password,
      });

      alert("Password updated successfully.");

      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error("Password update failed:", error);

      alert(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Failed to update password."
      );
    } finally {
      setLoading(false);
    }
  };

  const logoutAllSessions = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to log out all active sessions?"
    );

    if (!confirmed) return;

    setLogoutLoading(true);

    try {
      await api.post("/api/admin/logout-all");

      alert("All active sessions have been logged out.");
    } catch (error) {
      console.error("Logout all sessions failed:", error);

      alert(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Failed to log out all sessions."
      );
    } finally {
      setLogoutLoading(false);
    }
  };

  const role = user?.role || user?.user_role || "Admin";
  const username =
    user?.username ||
    user?.name ||
    user?.full_name ||
    "Administrator";

  const email = user?.email || "Not available";

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#090a0c] text-white">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

          {/* Header */}
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
              Administration
            </p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Settings
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
              Manage your administrator account, security and
              important system controls.
            </p>
          </div>

          <div className="space-y-5">

            {/* Admin Profile */}
            <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
              <div className="border-b border-white/10 px-5 py-5 sm:px-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.05] p-2.5">
                    <User size={19} className="text-gray-300" />
                  </div>

                  <div>
                    <h2 className="font-semibold text-white">
                      Administrator Profile
                    </h2>

                    <p className="mt-0.5 text-xs text-gray-500">
                      Your current admin account information.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-px bg-white/5 sm:grid-cols-2">
                <div className="bg-[#0d0e11] p-5">
                  <p className="text-xs uppercase tracking-wide text-gray-500">
                    Username
                  </p>

                  <p className="mt-2 text-sm font-medium text-white">
                    {username}
                  </p>
                </div>

                <div className="bg-[#0d0e11] p-5">
                  <p className="text-xs uppercase tracking-wide text-gray-500">
                    Email
                  </p>

                  <p className="mt-2 break-all text-sm font-medium text-white">
                    {email}
                  </p>
                </div>

                <div className="bg-[#0d0e11] p-5">
                  <p className="text-xs uppercase tracking-wide text-gray-500">
                    Role
                  </p>

                  <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-purple-400/20 bg-purple-400/10 px-3 py-1.5 text-xs font-medium capitalize text-purple-300">
                    <Shield size={13} />
                    {role}
                  </div>
                </div>

                <div className="bg-[#0d0e11] p-5">
                  <p className="text-xs uppercase tracking-wide text-gray-500">
                    Account status
                  </p>

                  <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
                    <CheckCircle2 size={13} />
                    Active
                  </div>
                </div>
              </div>
            </section>

            {/* Security */}
            <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
              <div className="border-b border-white/10 px-5 py-5 sm:px-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.05] p-2.5">
                    <KeyRound size={19} className="text-gray-300" />
                  </div>

                  <div>
                    <h2 className="font-semibold text-white">
                      Security
                    </h2>

                    <p className="mt-0.5 text-xs text-gray-500">
                      Keep your administrator account secure.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6">
                <div className="max-w-xl">
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    New Password
                  </label>

                  <input
                    type="password"
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-white/25"
                  />

                  <label className="mb-2 mt-4 block text-sm font-medium text-gray-300">
                    Confirm New Password
                  </label>

                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-white/25"
                  />

                  <p className="mt-2 text-xs text-gray-500">
                    Use at least 8 characters and avoid using
                    easily guessed information.
                  </p>

                  <button
                    onClick={updatePassword}
                    disabled={loading}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.08] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/[0.13] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <KeyRound size={16} />

                    {loading
                      ? "Updating..."
                      : "Update Password"}
                  </button>
                </div>
              </div>
            </section>

            {/* System Management */}
            <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
              <div className="border-b border-white/10 px-5 py-5 sm:px-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.05] p-2.5">
                    <Shield size={19} className="text-gray-300" />
                  </div>

                  <div>
                    <h2 className="font-semibold text-white">
                      System Management
                    </h2>

                    <p className="mt-0.5 text-xs text-gray-500">
                      Access important administrative areas.
                    </p>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-white/5">
                <button
                  onClick={() => navigate("/admin/trash")}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left transition hover:bg-white/[0.03]"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                      <Trash2
                        size={18}
                        className="text-gray-400"
                      />
                    </div>

                    <div>
                      <p className="text-sm font-medium text-white">
                        Trash
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        Review and manage deleted administrative
                        records.
                      </p>
                    </div>
                  </div>

                  <ChevronRight
                    size={18}
                    className="shrink-0 text-gray-600"
                  />
                </button>
              </div>
            </section>

            {/* Danger Zone */}
            <section className="overflow-hidden rounded-3xl border border-red-500/20 bg-red-500/[0.04]">
              <div className="border-b border-red-500/10 px-5 py-5 sm:px-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-2.5">
                    <AlertTriangle
                      size={19}
                      className="text-red-300"
                    />
                  </div>

                  <div>
                    <h2 className="font-semibold text-red-200">
                      Danger Zone
                    </h2>

                    <p className="mt-0.5 text-xs text-red-300/50">
                      Actions that affect administrator sessions.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-200">
                      Logout all sessions
                    </p>

                    <p className="mt-1 max-w-xl text-xs leading-5 text-gray-500">
                      Sign out this administrator from all active
                      sessions and devices.
                    </p>
                  </div>

                  <button
                    onClick={logoutAllSessions}
                    disabled={logoutLoading}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <LogOut size={16} />

                    {logoutLoading
                      ? "Logging out..."
                      : "Logout All Sessions"}
                  </button>
                </div>
              </div>
            </section>

          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
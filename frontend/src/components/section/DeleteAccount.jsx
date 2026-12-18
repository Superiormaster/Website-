import { useState } from "react";
import { Link } from "react-router-dom";
import {
  UserX,
  ShieldCheck,
  Database,
  Mail,
  Loader2,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

import API from "../../api";

export default function DeleteAccount() {
  const [form, setForm] = useState({
    username: "",
    full_name: "",
    email: "",
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setResult(null);

    if (!form.email.trim()) {
      setResult({
        success: false,
        message: "Please enter your Tribe account email.",
      });
      return;
    }

    if (!form.username.trim() && !form.full_name.trim()) {
      setResult({
        success: false,
        message: "Enter your Tribe username or your full name.",
      });
      return;
    }

    setLoading(true);

    try {
      const response = await API.post(
        "/api/public/tribe/delete-account/request",
        {
          username: form.username.trim(),
          full_name: form.full_name.trim(),
          email: form.email.trim(),
        }
      );

      setResult({
        success: true,
        message:
          response.data.message ||
          "Your deletion request has been received.",
      });

      setForm({
        username: "",
        full_name: "",
        email: "",
      });

    } catch (error) {
      setResult({
        success: false,
        message:
          error.response?.data?.message ||
          error.response?.data?.error ||
          "Unable to process your request. Please try again later.",
      });

    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-900 text-white">
      <section className="px-6 py-16 sm:py-24">
        <div className="mx-auto max-w-3xl">

          <header className="border-b border-white/10 pb-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-red-400/20 bg-red-500/10 text-red-400">
              <UserX size={27} />
            </div>

            <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-red-400">
              Account Management
            </p>

            <h1 className="mt-3 text-4xl font-black sm:text-5xl">
              Delete Your Tribe Account
            </h1>

            <p className="mt-5 leading-8 text-gray-400">
              Tribe users can request deletion of their accounts
              and associated personal information.
            </p>
          </header>

          <section className="mt-10">
            <h2 className="text-2xl font-bold">
              What account deletion means
            </h2>

            <p className="mt-4 leading-8 text-gray-400">
              Account deletion is intended to remove or anonymise
              personal account information associated with your
              Tribe identity. Certain records may need to be
              retained where required by applicable law, security
              requirements, financial obligations, or legitimate
              dispute-resolution needs.
            </p>
          </section>

          <section className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 text-cyan-400" />

              <h2 className="text-xl font-bold">
                Account security
              </h2>
            </div>

            <p className="mt-4 leading-8 text-gray-400">
              Deletion requests must be verified to ensure that
              nobody can delete another person's account without
              authorisation.
            </p>
          </section>

          <section className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <div className="flex items-center gap-3">
              <Database className="h-6 w-6 text-cyan-400" />

              <h2 className="text-xl font-bold">
                Information retention
              </h2>
            </div>

            <p className="mt-4 leading-8 text-gray-400">
              Some transaction, financial, security, or legally
              required records may be retained for the period
              required by applicable obligations.
            </p>
          </section>

          {/* DELETION REQUEST FORM */}

          <section className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">

            <h2 className="text-2xl font-bold">
              Submit a deletion request
            </h2>

            <p className="mt-3 leading-7 text-gray-400">
              Enter the details associated with your Tribe account.
              You must provide your account email and either your
              username or full name.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-7 space-y-5"
            >
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Tribe Username
                </label>

                <input
                  type="text"
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  placeholder="Enter your Tribe username"
                  maxLength={150}
                  className="w-full rounded-xl border border-white/10 bg-gray-800 px-4 py-3 text-white outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Full Name
                </label>

                <input
                  type="text"
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  maxLength={255}
                  className="w-full rounded-xl border border-white/10 bg-gray-800 px-4 py-3 text-white outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Tribe Account Email *
                </label>

                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Email registered with Tribe"
                  maxLength={254}
                  required
                  className="w-full rounded-xl border border-white/10 bg-gray-800 px-4 py-3 text-white outline-none focus:border-cyan-400"
                />
              </div>

              {result && (
                <div
                  className={`flex items-start gap-3 rounded-xl border p-4 ${
                    result.success
                      ? "border-green-500/20 bg-green-500/10 text-green-400"
                      : "border-red-500/20 bg-red-500/10 text-red-400"
                  }`}
                >
                  {result.success ? (
                    <CheckCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  )}

                  <p className="text-sm leading-6">
                    {result.message}
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-4 font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Submitting Request...
                  </>
                ) : (
                  "Submit Deletion Request"
                )}
              </button>

            </form>

            <p className="mt-5 text-xs leading-6 text-gray-500">
              Submitting this form does not immediately delete your
              account. Account ownership must be verified before
              deletion can proceed.
            </p>

          </section>

          <section className="mt-10 border-t border-white/10 pt-8">
            <h2 className="text-xl font-bold">
              Questions?
            </h2>

            <a
              href="mailto:ejeziepaschal@gmail.com"
              className="mt-5 inline-flex items-center gap-2 text-cyan-400 hover:underline"
            >
              <Mail size={18} />
              Contact Support
            </a>

            <p className="mt-6">
              <Link
                to="/privacy"
                className="text-sm text-gray-400 hover:text-cyan-400"
              >
                Read our Privacy Policy →
              </Link>
            </p>
          </section>

        </div>
      </section>
    </main>
  );
}
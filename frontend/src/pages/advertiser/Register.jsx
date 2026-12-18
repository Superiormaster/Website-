import { useState } from "react";
import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import advertiserApi from "../../services/advertiserApi";


export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] =
    useState({
      email: "",
      password: "",
      confirmPassword: "",
    });

  const [showPassword, setShowPassword] =
    useState(false);

  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] = useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");


  const handleChange = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]:
        event.target.value,
    }));
  };


  const handleSubmit = async (
    event
  ) => {
    event.preventDefault();

    setError("");

    const email =
      form.email.trim().toLowerCase();

    if (
      !email ||
      !form.password ||
      !form.confirmPassword
    ) {
      setError(
        "Please complete all fields."
      );

      return;
    }

    if (form.password.length < 8) {
      setError(
        "Your password must contain at least 8 characters."
      );

      return;
    }

    if (
      form.password !==
      form.confirmPassword
    ) {
      setError(
        "Passwords do not match."
      );

      return;
    }

    try {
      setLoading(true);

      await advertiserApi.post(
        "/api/advertising/auth/register",
        {
          email,
          password:
            form.password,
        }
      );

      /*
       * Registration does not create an
       * authenticated session.
       *
       * The user must verify their email
       * before logging in.
       */
      navigate(
        "/advertiser/verify-email",
        {
          replace: true,
        }
      );

    } catch (error) {
      console.error(
        "Advertiser registration failed:",
        error
      );

      const message =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Unable to create your account. Please try again.";

      setError(message);

    } finally {
      setLoading(false);
    }
  };


  return (
    <main className="min-h-screen bg-gray-900 px-6 py-12 text-white">
      <div className="mx-auto flex min-h-[85vh] max-w-md items-center justify-center">
        <div className="w-full">

          <div className="mb-8 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-bold text-gray-300 transition hover:text-white"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                <ShieldCheck className="h-5 w-5" />
              </span>

              Superior Ads
            </Link>

            <h1 className="mt-8 text-3xl font-black tracking-tight sm:text-4xl">
              Create your account
            </h1>

            <p className="mt-3 text-sm leading-6 text-gray-500">
              Create an advertiser account to start building campaigns.
            </p>
          </div>


          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 shadow-2xl shadow-black/20 sm:p-8">

            {error && (
              <div className="mb-5 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm leading-6 text-red-300">
                {error}
              </div>
            )}


            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-bold text-gray-300"
                >
                  Email address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@company.com"
                  className="w-full rounded-xl border border-white/10 bg-gray-950/70 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-gray-700 focus:border-indigo-400/50 focus:ring-2 focus:ring-indigo-500/10"
                />
              </div>


              <PasswordField
                id="password"
                label="Password"
                value={form.password}
                onChange={handleChange}
                show={showPassword}
                onToggle={() =>
                  setShowPassword(
                    (value) => !value
                  )
                }
                placeholder="Create a password"
              />


              <PasswordField
                id="confirmPassword"
                label="Confirm password"
                value={
                  form.confirmPassword
                }
                onChange={handleChange}
                show={
                  showConfirmPassword
                }
                onToggle={() =>
                  setShowConfirmPassword(
                    (value) => !value
                  )
                }
                placeholder="Confirm your password"
              />


              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
                  <Check className="h-4 w-4 text-indigo-400" />

                  Password must contain at least 8 characters
                </div>
              </div>


              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  <>
                    Create account
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>


          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link
              to="/advertiser/login"
              className="font-bold text-indigo-400 transition hover:text-indigo-300"
            >
              Sign in
            </Link>
          </p>


          <p className="mt-8 text-center text-xs leading-5 text-gray-700">
            By creating an account, you can manage your advertising campaigns across supported Superior platforms.
          </p>
        </div>
      </div>
    </main>
  );
}


function PasswordField({
  id,
  label,
  value,
  onChange,
  show,
  onToggle,
  placeholder,
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-bold text-gray-300"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          name={id}
          type={
            show
              ? "text"
              : "password"
          }
          autoComplete="new-password"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full rounded-xl border border-white/10 bg-gray-950/70 px-4 py-3.5 pr-12 text-sm text-white outline-none transition placeholder:text-gray-700 focus:border-indigo-400/50 focus:ring-2 focus:ring-indigo-500/10"
        />

        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-gray-600 transition hover:text-gray-300"
          aria-label={
            show
              ? "Hide password"
              : "Show password"
          }
        >
          {show ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}
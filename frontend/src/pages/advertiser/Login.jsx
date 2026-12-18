import { useRef, useState } from "react";
import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import {
  loadGoogleIdentity,
} from "../../utils/googleIdentity";

import advertiserApi from "../../services/advertiserApi";

import {
  setAdvertiserTokens,
} from "../../utils/advertiserAuth";

import {
  useAdvertiser,
} from "../../context/AdvertiserContext";


export default function Login() {
  const navigate = useNavigate();

  const {
    refreshAdvertiser,
  } = useAdvertiser();

  const [form, setForm] =
    useState({
      email: "",
      password: "",
    });

  const [showPassword, setShowPassword] =
    useState(false);

  const [loginLoading, setLoginLoading] =
    useState(false);

  const [googleLoading, setGoogleLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const googleInitialized =
    useRef(false);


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

    if (
      !form.email ||
      !form.password
    ) {
      setError(
        "Please enter your email and password."
      );

      return;
    }

    try {
      setLoginLoading(true);

      const response =
        await advertiserApi.post(
          "/api/advertising/auth/login",
          {
            email:
              form.email.trim(),
            password:
              form.password,
          }
        );

      console.log(
        "LOGIN RESPONSE:",
        response.data
      );

      const accessToken =
        response.data?.access_token;

      const refreshToken =
        response.data?.refresh_token;

      if (
        !accessToken ||
        !refreshToken
      ) {
        throw new Error(
          "Login succeeded but authentication tokens were not returned."
        );
      }

      setAdvertiserTokens(
        accessToken,
        refreshToken
      );

      const advertiser =
        await refreshAdvertiser();

      if (!advertiser) {
        throw new Error(
          "Login succeeded, but the advertiser session could not be loaded."
        );
      }

      navigate(
        "/advertiser/dashboard",
        {
          replace: true,
        }
      );

    } catch (error) {
      console.error(
        "Advertiser login failed:",
        error
      );

      const message =
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.message ||
        "Unable to sign in. Please check your details and try again.";

      setError(message);

    } finally {
      setLoginLoading(false);
    }
  };


  const handleGoogleLogin =
    async () => {
      try {
        setError("");
        setGoogleLoading(true);

        const clientId =
          import.meta.env
            .VITE_GOOGLE_CLIENT_ID;

        if (!clientId) {
          throw new Error(
            "Google sign-in is not configured."
          );
        }

        console.log("Google Client ID:", clientId);

        console.log(
          "Current application origin:",
          window.location.origin
        );

        const google =
          await loadGoogleIdentity();

        if (
          !google?.accounts?.id
        ) {
          throw new Error(
            "Google sign-in could not be loaded."
          );
        }

        google.accounts.id.initialize({
          client_id: clientId,

          callback:
            async (
              googleResponse
            ) => {
              if (
                !googleResponse?.credential
              ) {
                setGoogleLoading(false);

                setError(
                  "Google sign-in was not completed."
                );

                return;
              }

              try {
                const result =
                  await advertiserApi.post(
                    "/api/advertising/auth/google",
                    {
                      credential:
                        googleResponse.credential,
                    }
                  );

                console.log(
                  "GOOGLE LOGIN RESPONSE:",
                  result.data
                );

                const accessToken =
                  result.data?.access_token;

                const refreshToken =
                  result.data?.refresh_token;

                if (
                  !accessToken ||
                  !refreshToken
                ) {
                  throw new Error(
                    "Google login succeeded but authentication tokens were not returned."
                  );
                }

                setAdvertiserTokens(
                  accessToken,
                  refreshToken
                );

                const advertiser =
                  await refreshAdvertiser();

                if (!advertiser) {
                  throw new Error(
                    "Google login succeeded, but the advertiser session could not be loaded."
                  );
                }

                navigate(
                  "/advertiser/dashboard",
                  {
                    replace: true,
                  }
                );

              } catch (error) {
                console.error(
                  "Google advertiser login failed:",
                  error
                );

                setError(
                  error.response?.data?.error ||
                  error.response?.data?.message ||
                  error.message ||
                  "Unable to sign in with Google."
                );

                setGoogleLoading(false);
              }
            },

          cancel_on_tap_outside: true,
        });


        /*
         * Prevent duplicate initialization
         * in the same component lifecycle.
         */
        googleInitialized.current =
          true;


       /* google.accounts.id.prompt((notification) => {

          if (notification.isNotDisplayed()) {
        
            console.error(
              "Google One Tap not displayed:",
              notification.getNotDisplayedReason()
            );
        
            setGoogleLoading(false);
        
            setError(
              `Google sign-in unavailable: ${
                notification.getNotDisplayedReason()
              }`
            );
        
          } else if (notification.isSkippedMoment()) {
        
            console.warn(
              "Google One Tap skipped:",
              notification.getSkippedReason()
            );
        
            setGoogleLoading(false);
        
          } else if (notification.isDismissedMoment()) {
        
            console.log(
              "Google One Tap dismissed:",
              notification.getDismissedReason()
            );
        
            setGoogleLoading(false);
        
          }
        
        });*/
        
        google.accounts.id.renderButton(
            document.getElementById("google-signin-button"),
            {
                theme: "outline",
                size: "large",
                shape: "rectangular",
                text: "continue_with",
                width: 350,
            }
        );

      } catch (error) {
        console.error(
          "Google sign-in failed:",
          error
        );

        setGoogleLoading(false);

        setError(
          error.message ||
          "Unable to start Google sign-in."
        );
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
              Welcome back
            </h1>

            <p className="mt-3 text-sm leading-6 text-gray-500">
              Sign in to manage your advertising campaigns.
            </p>
          </div>


          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 shadow-2xl shadow-black/20 sm:p-8">

            {error && (
              <div className="mb-5 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm leading-6 text-red-300">
                {error}
              </div>
            )}


            <div
              id="google-signin-button"
              className="flex justify-center"
            />
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={
                googleLoading ||
                loginLoading
              }
              className="relative flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-gray-950/70 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-gray-950 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 48 48"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.7 1.22 9.19 3.22l6.85-6.85C35.9 2.34 30.47 0 24 0 14.6 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.09 17.74 9.5 24 9.5z"
                />

                <path
                  fill="#4285F4"
                  d="M46.1 24.55c0-1.64-.15-3.21-.43-4.73H24v9.01h12.45c-.54 2.91-2.18 5.38-4.64 7.04l7.1 5.5C43.8 36.83 46.1 31.21 46.1 24.55z"
                />

                <path
                  fill="#FBBC05"
                  d="M10.54 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.98-6.19z"
                />

                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.91-5.81l-7.1-5.5c-1.97 1.32-4.49 2.1-8.81 2.1-6.26 0-11.57-3.59-13.46-8.91l-7.98 6.19C6.51 42.62 14.6 48 24 48z"
                />
              </svg>

              <span>
                Continue with Google
              </span>

              {googleLoading && (
                <Loader2 className="absolute right-4 h-4 w-4 animate-spin text-gray-400" />
              )}
            </button>


            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-white/10" />

              <span className="text-xs font-bold uppercase tracking-widest text-gray-600">
                or
              </span>

              <div className="h-px flex-1 bg-white/10" />
            </div>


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


              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-sm font-bold text-gray-300"
                  >
                    Password
                  </label>

                  <Link
                    to="/advertiser/forgot-password"
                    className="text-xs font-bold text-indigo-400 transition hover:text-indigo-300"
                  >
                    Forgot password?
                  </Link>
                </div>

                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    autoComplete="current-password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-white/10 bg-gray-950/70 px-4 py-3.5 pr-12 text-sm text-white outline-none transition placeholder:text-gray-700 focus:border-indigo-400/50 focus:ring-2 focus:ring-indigo-500/10"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (value) =>
                          !value
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-gray-600 transition hover:text-gray-300"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>


              <button
                type="submit"
                disabled={
                  loginLoading ||
                  googleLoading
                }
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loginLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>


          <p className="mt-6 text-center text-sm text-gray-500">
            Don't have an account?{" "}
            <Link
              to="/advertiser/register"
              className="font-bold text-indigo-400 transition hover:text-indigo-300"
            >
              Create an account
            </Link>
          </p>

          <p className="mt-8 text-center text-xs leading-5 text-gray-700">
            Superior Ads · Advertising by Superior Master Int'l
          </p>
        </div>
      </div>
    </main>
  );
}
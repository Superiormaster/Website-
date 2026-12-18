import {
  useEffect,
  useState,
} from "react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  MailCheck,
  RefreshCw,
  Clock3,
} from "lucide-react";

import advertiserApi from "../../services/advertiserApi";


const VERIFICATION_DURATION =
  15 * 60;

const RESEND_COOLDOWN =
  60;


function formatTime(seconds) {
  const minutes =
    Math.floor(seconds / 60);

  const remainingSeconds =
    seconds % 60;

  return `${String(minutes).padStart(
    2,
    "0"
  )}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
}


export default function VerifyEmail() {
  const { token } =
    useParams();

  const navigate =
    useNavigate();


  const [status, setStatus] =
    useState(
      token
        ? "verifying"
        : "waiting"
    );

  const [message, setMessage] =
    useState("");


  const [
    verificationSeconds,
    setVerificationSeconds,
  ] = useState(
    token
      ? VERIFICATION_DURATION
      : 0
  );


  const [
    resendSeconds,
    setResendSeconds,
  ] = useState(0);


  const [resending, setResending] =
    useState(false);


  /*
   * Verify email when a token exists.
   */
  useEffect(() => {
    if (!token) return;

    let mounted = true;

    const verify = async () => {
      try {
        const response =
          await advertiserApi.get(
            `/api/advertising/auth/verify-email/${encodeURIComponent(
              token
            )}`
          );

        if (!mounted) return;

        setStatus("success");

        setMessage(
          response.data?.message ||
            "Your email address has been verified successfully."
        );

      } catch (error) {
        if (!mounted) return;

        setStatus("error");

        setMessage(
          error.response?.data?.error ||
            error.response?.data?.message ||
            "This verification link is invalid or has expired."
        );
      }
    };

    verify();

    return () => {
      mounted = false;
    };
  }, [token]);


  /*
   * 15-minute verification countdown.
   */
  useEffect(() => {
    if (
      status !== "waiting" &&
      status !== "sent"
    ) {
      return;
    }

    if (
      verificationSeconds <= 0
    ) {
      return;
    }

    const timer =
      window.setInterval(() => {
        setVerificationSeconds(
          (current) =>
            Math.max(
              0,
              current - 1
            )
        );
      }, 1000);

    return () =>
      window.clearInterval(
        timer
      );
  }, [
    status,
    verificationSeconds,
  ]);


  /*
   * 60-second resend countdown.
   */
  useEffect(() => {
    if (resendSeconds <= 0) {
      return;
    }

    const timer =
      window.setInterval(() => {
        setResendSeconds(
          (current) =>
            Math.max(
              0,
              current - 1
            )
        );
      }, 1000);

    return () =>
      window.clearInterval(
        timer
      );
  }, [resendSeconds]);


  const handleResend = async () => {
    if (resendSeconds > 0) {
      return;
    }

    const email =
      window.prompt(
        "Enter the email address you used to create your account:"
      );

    if (!email?.trim()) {
      return;
    }

    try {
      setResending(true);

      const response =
        await advertiserApi.post(
          "/api/advertising/auth/resend-verification",
          {
            email:
              email.trim().toLowerCase(),
          }
        );


      /*
       * Backend may return retry_after.
       */
      const retryAfter =
        Number(
          response.data?.retry_after
        ) || RESEND_COOLDOWN;


      setResendSeconds(
        retryAfter
      );


      /*
       * New verification email means
       * another 15-minute window.
       */
      setVerificationSeconds(
        VERIFICATION_DURATION
      );


      setMessage(
        response.data?.message ||
          "If the account requires verification, a new verification email has been sent."
      );


      setStatus("sent");

    } catch (error) {
      const retryAfter =
        Number(
          error.response?.data
            ?.retry_after
        );


      /*
       * If backend says:
       *
       * 429
       * retry_after: 42
       *
       * use exactly that value.
       */
      if (
        error.response?.status ===
          429 &&
        retryAfter > 0
      ) {
        setResendSeconds(
          retryAfter
        );
      }


      setStatus("error");

      setMessage(
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to resend the verification email."
      );

    } finally {
      setResending(false);
    }
  };


  /*
   * Verification link is being checked.
   */
  if (
    status === "verifying"
  ) {
    return (
      <main className="min-h-screen bg-gray-900 px-6 py-12 text-white">
        <div className="mx-auto flex min-h-[85vh] max-w-md items-center justify-center">
          <div className="w-full rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center shadow-2xl shadow-black/20">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400">
              <Loader2 className="h-7 w-7 animate-spin" />
            </div>

            <h1 className="mt-6 text-2xl font-black">
              Verifying your email
            </h1>

            <p className="mt-3 text-sm leading-7 text-gray-500">
              Please wait while we verify your Superior Ads account.
            </p>

          </div>
        </div>
      </main>
    );
  }


  /*
   * Verification successful.
   */
  if (
    status === "success"
  ) {
    return (
      <main className="min-h-screen bg-gray-900 px-6 py-12 text-white">
        <div className="mx-auto flex min-h-[85vh] max-w-md items-center justify-center">
          <div className="w-full rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center shadow-2xl shadow-black/20">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-400">
              <CheckCircle2 className="h-7 w-7" />
            </div>

            <h1 className="mt-6 text-2xl font-black">
              Email verified
            </h1>

            <p className="mt-3 text-sm leading-7 text-gray-500">
              {message}
            </p>

            <button
              type="button"
              onClick={() =>
                navigate(
                  "/advertiser/login"
                )
              }
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-indigo-500"
            >
              Continue to sign in

              <ArrowRight className="h-4 w-4" />
            </button>

          </div>
        </div>
      </main>
    );
  }


  /*
   * Waiting / sent / error screen.
   */
  return (
    <main className="min-h-screen bg-gray-900 px-6 py-12 text-white">
      <div className="mx-auto flex min-h-[85vh] max-w-md items-center justify-center">
        <div className="w-full">

          <div className="mb-8 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400">
              <MailCheck className="h-7 w-7" />
            </div>

            <h1 className="mt-7 text-3xl font-black tracking-tight">
              Check your email
            </h1>

            <p className="mt-3 text-sm leading-7 text-gray-500">
              We sent a verification link to your email address. Open the email and click the link to verify your Superior Ads account.
            </p>

          </div>


          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-center shadow-2xl shadow-black/20 sm:p-8">

            {message && (
              <div className="mb-5 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm leading-6 text-gray-400">
                {message}
              </div>
            )}


            {/* Verification countdown */}
            <div className="rounded-2xl border border-indigo-400/10 bg-indigo-500/5 p-5">

              <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500">
                <Clock3 className="h-4 w-4 text-indigo-400" />

                Verification link expires in
              </div>

              <div className="mt-2 text-3xl font-black tabular-nums text-white">
                {formatTime(
                  verificationSeconds
                )}
              </div>

              {verificationSeconds <=
                0 && (
                <p className="mt-2 text-xs text-red-400">
                  This verification window has expired. Request a new link.
                </p>
              )}

            </div>


            <button
              type="button"
              onClick={handleResend}
              disabled={
                resending ||
                resendSeconds > 0
              }
              className="mt-6 inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-gray-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
            >

              {resending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}

              {resending
                ? "Sending..."
                : resendSeconds > 0
                ? `Resend available in ${formatTime(
                    resendSeconds
                  )}`
                : "Resend verification email"}

            </button>

          </div>


          <p className="mt-6 text-center text-sm text-gray-500">
            Already verified?{" "}

            <Link
              to="/advertiser/login"
              className="font-bold text-indigo-400 transition hover:text-indigo-300"
            >
              Sign in
            </Link>
          </p>

        </div>
      </div>
    </main>
  );
}
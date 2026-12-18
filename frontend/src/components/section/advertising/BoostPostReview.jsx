import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Eye,
  Globe2,
  Megaphone,
  Pencil,
  Target,
  Users,
  Wallet,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { countries } from "countries-list";

import TribePostCard from "./TribePostCard";

export default function BoostPostReview() {
  const navigate = useNavigate();
  const location = useLocation();

  const incomingBoost = location.state?.boost || null;

  const boost = incomingBoost
    ? {
        ...incomingBoost,
        post:
          incomingBoost.post ||
          location.state?.post ||
          location.state?.selectedPost ||
          null,
      }
    : null;
  const boostToken =
    location.state?.boostToken ||
    location.state?.boost?.boostToken ||
    "";
  const trbcBalance = Number(boost?.trbc_balance ?? 0);
  const budget = Number(boost?.budget || 0);
  const tribes = Array.isArray(location.state?.tribes)
    ? location.state.tribes
    : [];

  const remainingBalance =
    Number.isFinite(trbcBalance) &&
    Number.isFinite(budget)
      ? Math.max(0, trbcBalance - budget)
      : 0;

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const post =
    boost?.post ||
    location.state?.post ||
    location.state?.selectedPost ||
    null;

  const postId =
    boost?.tribe_post_id ||
    post?.id ||
    post?.post_id ||
    post?.uuid ||
    post?.pk ||
    "";

  const formattedBudget = useMemo(() => {
    if (!Number.isFinite(budget) || budget <= 0) {
      return "Not set";
    }
  
    return `${new Intl.NumberFormat("en-NG", {
      maximumFractionDigits: 2,
    }).format(budget)} TRBC`;
  }, [budget]);

  const audience = boost?.audience || {
    type: "all",
    countries: [],
    tribes: [],
    ageMin: 18,
    ageMax: 65,
    gender: "all",
  };

  const audienceLabel =
    audience.type === "custom"
      ? "Custom audience"
      : "All eligible Tribe users";

  const handleBack = () => {
    navigate("/advertising/boost/create", {
      state: {
        boost,
        post,
        tribes,
        trbcBalance:
          boost?.trbc_balance ??
          boost?.trbcBalance ??
          "0",
      },
    });
  };

  const handleContinue = async () => {
    setError("");

    if (!boostToken) { 
      setError( 
        "Your Boost session has expired. Please reopen Boost from Tribe." 
      ); 
      return;
    }

    if (!boost?.id) { 
      setError( 
        "The saved Boost campaign ID is missing. Please return and create the campaign again." 
      ); 
      return;
    }

    if (!postId) {
      setError(
        "The selected Tribe post is missing its ID. Please return and select the post again."
      );
      return;
    }

    if (!Number.isFinite(budget) || budget <= 0) {
      setError("The campaign budget is invalid.");
      return;
    }

    if (!boost?.start_date || !boost?.end_date) {
      setError("The campaign dates are incomplete.");
      return;
    }

    setSubmitting(true);

    try {
      navigate("/advertising/boost/payment", {
        state: {
          boost,
          boostToken,
          post,
          source: "review",
          tribes,
        },
      });
    } catch {
      setError(
        "We could not continue with the boost campaign. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!boost || !post) {
    return (
      <main className="min-h-screen bg-gray-900 text-white">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => navigate("/advertising/boost")}
            className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-gray-500 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Post Boost Manager
          </button>

          <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.03] p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-400">
              <Megaphone className="h-6 w-6" />
            </div>

            <h1 className="mt-5 text-xl font-black">
              Boost details not found
            </h1>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              Your boost setup is no longer available. Return to
              the Post Boost Manager and select a Tribe post again.
            </p>

            <button
              type="button"
              onClick={() => navigate("/advertising/boost")}
              className="mt-6 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-500"
            >
              Select a Tribe Post
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-900 text-white">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={handleBack}
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-gray-500 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Setup
        </button>

        <header className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
                Tribe Advertising
              </p>

              <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
                Review Boost
              </h1>
            </div>
          </div>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-gray-400">
            Review your boost campaign before continuing to
            payment.
          </p>
        </header>

        {error && (
          <div className="mb-6 rounded-2xl border border-red-400/20 bg-red-400/[0.04] px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
          <div className="space-y-6">
            <ReviewSection
              icon={<Eye className="h-4 w-4" />}
              title="Post being boosted"
            >
              <TribePostCard
                post={post}
                selectable={false}
                compact
              />
            </ReviewSection>

            <ReviewSection
              icon={<Target className="h-4 w-4" />}
              title="Campaign objective"
            >
              <DetailRow
                label="Objective"
                value={capitalize(boost.objective)}
              />

              <DetailRow
                label="Campaign type"
                value="Tribe Post Boost"
              />

              <DetailRow
                label="Post ID"
                value={String(postId)}
                mono
              />
            </ReviewSection>

            <ReviewSection
              icon={<Users className="h-4 w-4" />}
              title="Audience"
            >
              <DetailRow
                label="Audience"
                value={audienceLabel}
              />

              {audience.type === "custom" && (
                <>
                  <DetailRow
                    label="Age"
                    value={`${audience.ageMin || 18}–${
                      audience.ageMax || 65
                    }`}
                  />

                  <DetailRow
                    label="Gender"
                    value={capitalize(
                      audience.gender || "all"
                    )}
                  />

                  <DetailRow
                    label="Countries"
                    value={getCountryNames(audience.countries)}
                  />
  
                  <DetailRow
                    label="Tribes"
                    value={getTribeNames(audience.tribes, tribes)}
                  />
                </>
              )}
            </ReviewSection>

            <ReviewSection
              icon={<CalendarDays className="h-4 w-4" />}
              title="Schedule"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <DateCard
                  label="Starts"
                  value={formatDate(boost.start_date)}
                />

                <DateCard
                  label="Ends"
                  value={formatDate(boost.end_date)}
                />
              </div>
            </ReviewSection>
          </div>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                  <Wallet className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
                    Campaign cost
                  </p>

                  <h2 className="text-base font-black">
                    Boost summary
                  </h2>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.06] p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Total budget
                </p>

                <p className="mt-2 text-3xl font-black text-white">
                  {formattedBudget}
                </p>

                <p className="mt-2 text-xs leading-5 text-gray-600">
                  This is the maximum campaign budget selected
                  during setup.
                </p>
  
                <p className="mt-2 text-xs leading-5 text-gray-600">
                  This amount will be deducted from your Tribe Coin balance
                  when the Boost payment is confirmed.
                </p>
                
                <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-4">
                  <span className="text-xs text-gray-600">
                    Balance after Boost
                  </span>
                
                  <span className="text-xs font-bold text-gray-300">
                    {new Intl.NumberFormat("en-NG", {
                      maximumFractionDigits: 2,
                    }).format(remainingBalance)}{" "}
                    TRBC
                  </span>
                </div>
              </div>

              <div className="mt-5 divide-y divide-white/5">
                <SummaryRow
                  label="Objective"
                  value={capitalize(boost.objective)}
                />

                <SummaryRow
                  label="Audience"
                  value={audienceLabel}
                />

                <SummaryRow
                  label="Start"
                  value={formatDate(boost.start_date)}
                />

                <SummaryRow
                  label="End"
                  value={formatDate(boost.end_date)}
                />

                <SummaryRow
                  label="Payment"
                  value="Tribe Coin (TRBC)"
                />
              </div>

              <div className="mt-6 rounded-xl border border-white/10 bg-gray-950/50 p-4">
                <div className="flex gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />

                  <div>
                    <p className="text-xs font-bold text-gray-300">
                      Ready for the next step
                    </p>

                    <p className="mt-1 text-[11px] leading-5 text-gray-600">
                      The campaign will remain inactive until the
                      required review and payment process is
                      completed.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleContinue}
                disabled={submitting}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-black text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting
                  ? "Preparing..."
                  : "Continue to Payment"}
              </button>

              <button
                type="button"
                onClick={handleBack}
                disabled={submitting}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-gray-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
              >
                <Pencil className="h-4 w-4" />
                Edit Campaign
              </button>

              <p className="mt-4 text-center text-[11px] leading-5 text-gray-700">
                Payment verification and campaign activation
                will be handled by the backend.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

function ReviewSection({
  icon,
  title,
  children,
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
          {icon}
        </div>

        <h2 className="text-base font-black text-white">
          {title}
        </h2>
      </div>

      {children}
    </section>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-white/5 py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
      <span className="text-xs text-gray-600">
        {label}
      </span>

      <span
        className={`text-sm font-bold text-gray-300 sm:text-right ${
          mono ? "break-all font-mono text-xs" : ""
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function SummaryRow({
  label,
  value,
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span className="text-xs text-gray-600">
        {label}
      </span>

      <span className="max-w-[60%] text-right text-xs font-bold text-gray-300">
        {value}
      </span>
    </div>
  );
}

function DateCard({
  label,
  value,
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-gray-950/50 p-4">
      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-600">
        {label}
      </p>

      <div className="mt-2 flex items-center gap-2">
        <CalendarDays className="h-4 w-4 text-indigo-400" />

        <span className="text-sm font-bold text-gray-300">
          {value || "Not set"}
        </span>
      </div>
    </div>
  );
}

function formatDate(value) {
  if (!value) {
    return "Not set";
  }

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatList(value, fallback) {
  if (!Array.isArray(value) || value.length === 0) {
    return fallback;
  }

  return value.join(", ");
}

function capitalize(value) {
  if (!value) {
    return "Not set";
  }

  return String(value).charAt(0).toUpperCase() +
    String(value).slice(1);
}

function getCountryNames(selectedCountries) {
  if (
    !Array.isArray(selectedCountries) ||
    selectedCountries.length === 0
  ) {
    return "All countries";
  }

  return selectedCountries
    .map((code) => countries[code]?.name || code)
    .join(", ");
}

function getTribeNames(selectedTribes, tribes) {
  if (
    !Array.isArray(selectedTribes) ||
    selectedTribes.length === 0
  ) {
    return "All tribes";
  }

  return selectedTribes
    .map((id) => {
      const tribe = tribes.find(
        (item) => String(item.id) === String(id)
      );

      return tribe?.name || "Unknown tribe";
    })
    .join(", ");
}
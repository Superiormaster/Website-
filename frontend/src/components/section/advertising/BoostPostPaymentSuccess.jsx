import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  Megaphone,
  ShieldCheck,
  Target,
  Users,
  Wallet,
} from "lucide-react";

import { useLocation, useNavigate } from "react-router-dom";
import { countries } from "countries-list";

import TribePostCard from "./TribePostCard";

export default function BoostPostPaymentSuccess() {
  const navigate = useNavigate();
  const location = useLocation();

  const boost = location.state?.boost || null;
  
  const post =
    location.state?.boost?.post ??
    location.state?.post ??
    null;
  
  const payment = location.state?.payment || null;
  
  const paymentConfirmed =
    location.state?.paymentConfirmed === true;
  
  const startDate =
    boost?.start_date ??
    boost?.schedule?.start_date ??
    null;
  
  const endDate =
    boost?.end_date ??
    boost?.schedule?.end_date ??
    null;
  
  const status = String(
    boost?.status ||
    boost?.delivery_status ||
    "pending"
  ).toLowerCase();
  
  const isActive = status === "active";
  
  const isDeliveryPending = [
    "pending",
    "pending_review",
    "pending_payment",
    "scheduled",
    "processing",
  ].includes(status);
  
  const tribes = Array.isArray(location.state?.tribes)
    ? location.state.tribes
    : [];

  const budget = Number(
    location.state?.budget ??
    boost?.budget?.amount ??
    boost?.budget_trbc ??
    boost?.budget ??
    0
  );

  const postId =
    location.state?.postId ??
    boost?.tribe_post_id ??
    boost?.post_id ??
    post?.id ??
    post?.post_id ??
    post?.uuid ??
    post?.pk ??
    "";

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

  const statusTitle = !paymentConfirmed
    ? "Payment not yet confirmed"
    : isActive
      ? "Your Boost is active"
      : isDeliveryPending
        ? "Payment successful — Boost processing"
        : "Payment successful";
  
  const statusDescription = !paymentConfirmed
    ? "We could not verify payment confirmation. Check your campaign status before trying to pay again."
    : isActive
      ? "Your TRBC payment has been confirmed and your Boost campaign is active."
      : isDeliveryPending
        ? "Your TRBC payment has been confirmed. The campaign is awaiting the next backend processing or delivery step."
        : "Your TRBC payment has been confirmed by the backend.";
  
  const formattedBudget =
    Number.isFinite(budget) && budget > 0
      ? `${new Intl.NumberFormat("en-NG", {
          maximumFractionDigits: 2,
        }).format(budget)} TRBC`
      : "Not available";

  const hasCampaignDetails = Boolean(boost && post);

  const handleManager = () => {
    navigate("/advertising/boost", {
      replace: true,
    });
  };

  const handleBack = () => {
    navigate("/advertising/boost/payment", {
      state: {
        boost,
        tribes,
      },
    });
  };

  if (!hasCampaignDetails) {
    return (
      <main className="min-h-screen bg-gray-900 text-white">
        <div className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-4 py-10">
          <div className="w-full rounded-3xl border border-white/10 bg-white/[0.03] p-7 text-center sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-400">
              <Megaphone className="h-7 w-7" />
            </div>

            <h1 className="mt-6 text-2xl font-black">
              Boost details unavailable
            </h1>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-gray-400">
              We could not retrieve your campaign details.
              Return to the Post Boost Manager to check your
              campaigns or start a new boost.
            </p>

            <button
              type="button"
              onClick={handleManager}
              className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-indigo-500"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Post Boost Manager
            </button>
          </div>
        </div>
      </main>
    );
  }
  
  if (!paymentConfirmed) {
    return (
      <main className="min-h-screen bg-gray-900 text-white">
        <div className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-4 py-10">
          <div className="w-full rounded-3xl border border-amber-400/20 bg-white/[0.03] p-7 text-center sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-400">
              <Clock3 className="h-7 w-7" />
            </div>
  
            <h1 className="mt-6 text-2xl font-black">
              Payment not confirmed
            </h1>
  
            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-gray-400">
              We cannot confirm that your TRBC payment succeeded.
              Check your saved campaign status before retrying.
            </p>
  
            <button
              type="button"
              onClick={() =>
                navigate("/advertising/boost", {
                  replace: true,
                })
              }
              className="mt-7 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-indigo-500"
            >
              Go to Post Boost Manager
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-900 text-white">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {/* Brand header */}
        <header className="mb-8 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
              Tribe Advertising
            </p>

            <p className="mt-1 text-sm font-bold text-gray-300">
              Post Boost Manager
            </p>
          </div>

          <button
            type="button"
            onClick={handleManager}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs font-bold text-gray-400 transition hover:bg-white/5 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            My Boosts
          </button>
        </header>

        {/* Success status */}
        <section className="relative overflow-hidden rounded-3xl border border-emerald-400/20 bg-emerald-400/[0.04] p-6 text-center sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-emerald-400/[0.05] blur-3xl" />

          <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-emerald-400/20 bg-emerald-400/10">
            <CheckCircle2 className="h-10 w-10 text-emerald-400" />
          </div>

          <p className="relative mt-6 text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
            Boost setup complete
          </p>

          <h1 className="relative mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            {statusTitle}
          </h1>

          <p className="relative mx-auto mt-4 max-w-2xl text-sm leading-7 text-gray-400 sm:text-base">
            {statusDescription}
          </p>

          <div
            className={`relative mx-auto mt-6 flex max-w-xl items-start gap-3 rounded-2xl border p-4 text-left ${
              paymentConfirmed
                ? "border-emerald-400/15 bg-emerald-400/[0.04]"
                : "border-amber-400/15 bg-amber-400/[0.04]"
            }`}
          >
            {paymentConfirmed ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            ) : (
              <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            )}
          
            <div>
              <p
                className={`text-sm font-bold ${
                  paymentConfirmed
                    ? "text-emerald-300"
                    : "text-amber-300"
                }`}
              >
                {paymentConfirmed
                  ? "TRBC payment confirmed"
                  : "Payment confirmation required"}
              </p>
          
              <p className="mt-1 text-xs leading-6 text-gray-400">
                {paymentConfirmed
                  ? "The backend has confirmed the payment. Campaign delivery may continue separately."
                  : "Do not submit another payment until you have checked the saved campaign status."}
              </p>
            </div>
          </div>
        </section>

        {/* Budget summary */}
        <section className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                <Wallet className="h-5 w-5" />
              </div>

              <div>
                <p className="text-xs font-bold text-gray-500">
                  Campaign budget
                </p>

                <p className="mt-1 text-2xl font-black text-white">
                  {formattedBudget}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-6 text-gray-500">
              The maximum budget selected for this post boost.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/10 text-amber-400">
                <ShieldCheck className="h-5 w-5" />
              </div>

              <div>
                <p className="text-xs font-bold text-gray-500">
                  Campaign status
                </p>

                <p className="mt-1 text-lg font-black text-amber-300">
                  {capitalize(
                    boost?.status ||
                    boost?.delivery_status ||
                    "pending"
                  )}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-6 text-gray-500">
              Payment has been confirmed. The campaign status shown
              above reflects the status returned by the backend at
              the time of confirmation.
            </p>
          </div>
        </section>

        {/* Campaign information */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
          <div className="space-y-6">
            {/* Post */}
            <ReviewSection
              icon={<Eye className="h-4 w-4" />}
              title="Boosted post"
            >
              <TribePostCard
                post={post}
                selectable={false}
                compact
              />
            </ReviewSection>

            {/* Campaign details */}
            <ReviewSection
              icon={<Target className="h-4 w-4" />}
              title="Campaign details"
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
                value={String(postId || "Not available")}
                mono
              />

              <DetailRow
                label="Audience"
                value={audienceLabel}
              />

              <DetailRow
                label="Payment currency"
                value="Tribe Coin (TRBC)"
              />
            </ReviewSection>

            {/* Schedule */}
            <ReviewSection
              icon={<CalendarDays className="h-4 w-4" />}
              title="Campaign schedule"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <DateCard
                  label="Starts"
                  value={formatDate(startDate)}
                />

                <DateCard
                  label="Ends"
                  value={formatDate(endDate)}
                />
              </div>
            </ReviewSection>

            {/* Audience details */}
            {audience.type === "custom" && (
              <ReviewSection
                icon={<Users className="h-4 w-4" />}
                title="Target audience"
              >
                <DetailRow
                  label="Age range"
                  value={`${audience.ageMin ?? 18}–${
                    audience.ageMax ?? 65
                  }`}
                />

                <DetailRow
                  label="Gender"
                  value={capitalize(audience.gender || "all")}
                />

                <DetailRow
                  label="Countries"
                  value={getCountryNames(audience.countries)}
                />

                <DetailRow
                  label="Tribes"
                  value={getTribeNames(audience.tribes, tribes)}
                />
              </ReviewSection>
            )}
          </div>

          {/* Next steps */}
          <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
              <h2 className="text-base font-black">
                What happens next?
              </h2>

              <div className="mt-6 space-y-5">
                <TimelineItem
                  number="1"
                  title="Verify payment"
                  description="The Tribe backend must verify your available balance and authorize the TRBC transaction."
                  status="pending"
                />

                <TimelineItem
                  number="2"
                  title="Create the campaign"
                  description="The backend creates the Boost campaign and records its payment and delivery details."
                  status="pending"
                />

                <TimelineItem
                  number="3"
                  title="Process your Boost"
                  description="The campaign is processed for review and delivery before it can become active."
                  status="pending"
                />
              </div>

              <div className="mt-6 rounded-xl border border-indigo-500/15 bg-indigo-500/[0.04] p-4">
                <div className="flex gap-3">
                  <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />

                  <div>
                    <p className="text-xs font-bold text-gray-300">
                      Your campaign details
                    </p>

                    <p className="mt-1 text-xs leading-5 text-gray-500">
                      Keep your selected budget, audience and
                      schedule available while the backend
                      integration is completed.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleManager}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-black text-white transition hover:bg-indigo-500"
              >
                Go to Post Boost Manager
              </button>

              <button
                type="button"
                onClick={handleBack}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-gray-400 transition hover:bg-white/5 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Payment
              </button>
            </div>
          </aside>
        </div>

        <footer className="mt-10 border-t border-white/5 pt-6 text-center">
          <p className="text-xs leading-6 text-gray-600">
            Tribe Advertising · Campaign payment and activation
            must be confirmed by the backend.
          </p>
        </footer>
      </div>
    </main>
  );
}

function ReviewSection({ icon, title, children }) {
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

function DetailRow({ label, value, mono = false }) {
  return (
    <div className="flex flex-col gap-1 border-b border-white/5 py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
      <span className="text-xs text-gray-500">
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

function DateCard({ label, value }) {
  return (
    <div className="rounded-xl border border-white/10 bg-gray-950/50 p-4">
      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
        {label}
      </p>

      <div className="mt-2 flex items-center gap-2">
        <CalendarDays className="h-4 w-4 shrink-0 text-indigo-400" />

        <span className="text-sm font-bold text-gray-300">
          {value || "Not set"}
        </span>
      </div>
    </div>
  );
}

function TimelineItem({ number, title, description }) {
  return (
    <div className="flex gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-400/20 bg-amber-400/[0.06] text-xs font-black text-amber-300">
        {number}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-gray-200">
            {title}
          </h3>

          <Clock3 className="h-3.5 w-3.5 shrink-0 text-gray-600" />
        </div>

        <p className="mt-1 text-xs leading-6 text-gray-500">
          {description}
        </p>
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

function capitalize(value) {
  if (!value) {
    return "Not set";
  }

  const text = String(value);

  return text.charAt(0).toUpperCase() + text.slice(1);
}

function getCountryNames(selectedCountries) {
  if (
    !Array.isArray(selectedCountries) ||
    selectedCountries.length === 0
  ) {
    return "All countries";
  }

  return selectedCountries
    .map((code) => countries[code]?.name || "Unknown country")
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
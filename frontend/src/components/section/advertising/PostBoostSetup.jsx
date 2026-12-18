import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Megaphone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import TribePostCard from "./TribePostCard";
import BoostAudience from "./BoostAudience";
import BoostBudget from "./BoostBudget";

const INITIAL_FORM = {
  objective: "engagement",
  currency: "NGN",
  startDate: "",
  endDate: "",
  budget: "",
  audience: {
    type: "all",
    countries: [],
    tribes: [],
    ageMin: 18,
    ageMax: 65,
    gender: "all",
  },
};

export default function PostBoostSetup() {
  const navigate = useNavigate();
  const location = useLocation();

  const post = location.state?.post || null;

  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const selectedPostId = useMemo(
    () =>
      post?.id ||
      post?.post_id ||
      post?.uuid ||
      post?.pk ||
      null,
    [post]
  );

  if (!post) {
    return <MissingPostState onBack={() => navigate(-1)} />;
  }

  const updateForm = (updates) => {
    setForm((current) => ({
      ...current,
      ...updates,
    }));
  };

  const updateAudience = (audience) => {
    setForm((current) => ({
      ...current,
      audience,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    if (!selectedPostId) {
      setError("This Tribe post does not have a valid post ID.");
      return;
    }

    if (!form.budget || Number(form.budget) <= 0) {
      setError("Enter a valid boost budget.");
      return;
    }

    if (!form.startDate) {
      setError("Select a start date.");
      return;
    }

    if (!form.endDate) {
      setError("Select an end date.");
      return;
    }

    if (new Date(form.endDate) < new Date(form.startDate)) {
      setError("The end date cannot be earlier than the start date.");
      return;
    }

    setSubmitting(true);

    try {
      const boostDraft = {
        tribe_post_id: selectedPostId,
        objective: form.objective,
        currency: form.currency,
        budget: Number(form.budget),
        start_date: form.startDate,
        end_date: form.endDate,
        audience: form.audience,
      };

      console.log("Boost campaign draft:", boostDraft);

      navigate("/advertising/boost/review", {
        state: {
          post,
          source: "tribe",
          boost: boostDraft,
        },
      });
    } catch {
      setError("Unable to continue with the boost setup.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-900 text-white">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-bold text-gray-400 transition hover:bg-white/[0.06] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Posts
        </button>

        <header className="mb-8">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <Megaphone className="h-5 w-5" />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
                Tribe Advertising
              </p>

              <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
                Boost Post
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-7 text-gray-500">
                Configure how this Tribe post should be promoted.
                The original Tribe post remains the source of the campaign.
              </p>
            </div>
          </div>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="space-y-6">
              <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
                <SectionHeader
                  icon={<Sparkles className="h-5 w-5" />}
                  title="Selected Post"
                  description="This is the Tribe post that will be boosted."
                />

                <div className="mt-5 max-w-xl">
                  <TribePostCard
                    post={post}
                    selectable={false}
                    compact
                  />
                </div>
              </section>

              <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
                <SectionHeader
                  icon={<Megaphone className="h-5 w-5" />}
                  title="Campaign Objective"
                  description="Choose the main result you want this boost to support."
                />

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <ObjectiveCard
                    value="engagement"
                    title="Engagement"
                    description="Encourage interactions with the post."
                    selected={form.objective === "engagement"}
                    onSelect={(value) =>
                      updateForm({ objective: value })
                    }
                  />

                  <ObjectiveCard
                    value="reach"
                    title="Reach"
                    description="Show the post to more relevant users."
                    selected={form.objective === "reach"}
                    onSelect={(value) =>
                      updateForm({ objective: value })
                    }
                  />

                  <ObjectiveCard
                    value="traffic"
                    title="Traffic"
                    description="Drive users toward the promoted destination."
                    selected={form.objective === "traffic"}
                    onSelect={(value) =>
                      updateForm({ objective: value })
                    }
                  />
                </div>
              </section>

              <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
                <SectionHeader
                  icon={<ShieldCheck className="h-5 w-5" />}
                  title="Audience"
                  description="Choose who should be eligible to see the boosted post."
                />

                <div className="mt-5">
                  <BoostAudience
                    value={form.audience}
                    onChange={updateAudience}
                  />
                </div>
              </section>

              <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
                <SectionHeader
                  icon={<CalendarDays className="h-5 w-5" />}
                  title="Schedule"
                  description="Set when the boost should begin and end."
                />

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <DateField
                    label="Start date"
                    value={form.startDate}
                    min={getToday()}
                    onChange={(value) =>
                      updateForm({ startDate: value })
                    }
                  />

                  <DateField
                    label="End date"
                    value={form.endDate}
                    min={form.startDate || getToday()}
                    onChange={(value) =>
                      updateForm({ endDate: value })
                    }
                  />
                </div>
              </section>

              <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
                <SectionHeader
                  icon={<Sparkles className="h-5 w-5" />}
                  title="Budget"
                  description="Set the amount available for this boost campaign."
                />

                <div className="mt-5">
                  <BoostBudget
                    currency={form.currency}
                    amount={form.budget}
                    onCurrencyChange={(currency) =>
                      updateForm({ currency })
                    }
                    onAmountChange={(budget) =>
                      updateForm({ budget })
                    }
                  />
                </div>
              </section>
            </div>

            <aside className="h-fit space-y-5 xl:sticky xl:top-6">
              <CampaignSummary
                postId={selectedPostId}
                objective={form.objective}
                currency={form.currency}
                budget={form.budget}
                startDate={form.startDate}
                endDate={form.endDate}
                audience={form.audience}
              />

              {error && (
                <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-4">
                  <p className="text-sm font-bold text-red-300">
                    Unable to continue
                  </p>

                  <p className="mt-1 text-sm leading-6 text-gray-500">
                    {error}
                  </p>
                </div>
              )}

              <div className="rounded-2xl border border-indigo-400/20 bg-indigo-500/[0.05] p-5">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />

                  <div>
                    <p className="text-sm font-bold text-white">
                      Campaign review
                    </p>

                    <p className="mt-1 text-xs leading-6 text-gray-500">
                      The boost will go through moderation and payment
                      verification before it can become active.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-black text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Preparing...
                  </>
                ) : (
                  <>
                    Continue to Review
                    <ChevronRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </aside>
          </div>
        </form>
      </div>
    </main>
  );
}

function SectionHeader({ icon, title, description }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
        {icon}
      </div>

      <div>
        <h2 className="text-base font-black text-white">
          {title}
        </h2>

        <p className="mt-1 text-sm leading-6 text-gray-600">
          {description}
        </p>
      </div>
    </div>
  );
}

function ObjectiveCard({
  value,
  title,
  description,
  selected,
  onSelect,
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className={`rounded-xl border p-4 text-left transition ${
        selected
          ? "border-indigo-500/60 bg-indigo-500/10"
          : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className={`text-sm font-black ${
            selected ? "text-white" : "text-gray-300"
          }`}
        >
          {title}
        </span>

        {selected && (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-400" />
        )}
      </div>

      <p className="mt-2 text-xs leading-5 text-gray-600">
        {description}
      </p>
    </button>
  );
}

function DateField({ label, value, min, onChange }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-500">
        {label}
      </span>

      <div className="relative">
        <CalendarDays className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-600" />

        <input
          type="date"
          value={value}
          min={min}
          onChange={(event) => onChange(event.target.value)}
          className="h-12 w-full rounded-xl border border-white/10 bg-gray-950 pl-11 pr-4 text-sm text-white outline-none transition focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10"
        />
      </div>
    </label>
  );
}

function CampaignSummary({
  postId,
  objective,
  currency,
  budget,
  startDate,
  endDate,
  audience,
}) {
  const audienceLabel =
    audience?.type === "all"
      ? "All eligible Tribe users"
      : "Custom audience";

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center gap-2">
        <Megaphone className="h-4 w-4 text-indigo-400" />

        <h2 className="text-sm font-black">
          Boost Summary
        </h2>
      </div>

      <div className="mt-5 space-y-4">
        <SummaryRow
          label="Post"
          value={postId ? `#${postId}` : "Selected Tribe post"}
        />

        <SummaryRow
          label="Objective"
          value={formatObjective(objective)}
        />

        <SummaryRow
          label="Audience"
          value={audienceLabel}
        />

        <SummaryRow
          label="Budget"
          value={
            budget
              ? `${currency} ${formatAmount(budget)}`
              : "Not set"
          }
        />

        <SummaryRow
          label="Start"
          value={startDate ? formatDate(startDate) : "Not set"}
        />

        <SummaryRow
          label="End"
          value={endDate ? formatDate(endDate) : "Not set"}
        />
      </div>
    </section>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/5 pb-3 last:border-0 last:pb-0">
      <span className="text-xs text-gray-600">
        {label}
      </span>

      <span className="max-w-[60%] text-right text-xs font-bold text-gray-300">
        {value}
      </span>
    </div>
  );
}

function MissingPostState({ onBack }) {
  return (
    <main className="min-h-screen bg-gray-900 px-4 py-10 text-white">
      <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-400">
          <Megaphone className="h-6 w-6" />
        </div>

        <h1 className="mt-5 text-xl font-black">
          No Tribe post selected
        </h1>

        <p className="mt-2 text-sm leading-6 text-gray-600">
          Select a Tribe post from the Post Boost Manager before
          opening the boost setup.
        </p>

        <button
          type="button"
          onClick={onBack}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Post Boost Manager
        </button>
      </div>
    </main>
  );
}

function formatObjective(value) {
  const labels = {
    engagement: "Engagement",
    reach: "Reach",
    traffic: "Traffic",
  };

  return labels[value] || "Engagement";
}

function formatAmount(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0";
  }

  return new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 2,
  }).format(number);
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function getToday() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
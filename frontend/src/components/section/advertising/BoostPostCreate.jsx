import { useEffect, useMemo, useState } from "react";

import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Megaphone,
} from "lucide-react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  getBoostCampaign,
  createBoostCampaign,
  updateBoostCampaign,
} from "./boostApi";

import TribePostCard from "./TribePostCard";
import BoostAudience from "./BoostAudience";
import BoostBudget from "./BoostBudget";

export default function PostBoostCreate() {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);

  const incomingBoost = location.state?.boost || null;
  const {
    mode,
    campaignId,
    post: handoffPost,
  } = location.state || {};
  const [boost, setBoost] = useState(incomingBoost);
  
  const isEditing = mode === "edit";

  const selectedPost =
    incomingBoost?.post ||
    location.state?.post ||
    location.state?.selectedPost ||
    null;

  const boostToken =
    location.state?.boostToken ||
    incomingBoost?.boostToken ||
    null;

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const trbcBalance =
    incomingBoost?.trbc_balance ??
    incomingBoost?.trbcBalance ??
    location.state?.trbcBalance ??
    "0";

  const tribes = Array.isArray(location.state?.tribes)
    ? location.state.tribes
    : [];

  const TRIBE_BASE_URL =
    import.meta.env.VITE_TRIBE_APP_URL || "";
  
  const reconnectToTribe = () => {
    if (!TRIBE_BASE_URL) {
      setError("Tribe website URL is not configured.");
      return;
    }
  
    const postId =
      selectedPostId ||
      handoffPost?.id ||
      handoffPost?.post_id ||
      handoffPost?.uuid ||
      handoffPost?.pk;
  
    if (!postId) {
      setError(
        "The original post information is missing. Return to the Post Boost Manager and select the post again."
      );
      return;
    }
  
    const tribeUrl = new URL(
      "/main/monetization/boost",
      TRIBE_BASE_URL
    );
  
    tribeUrl.searchParams.set("reconnect", "1");
    tribeUrl.searchParams.set("post_id", String(postId));
  
    if (isEditing && campaignId) {
      tribeUrl.searchParams.set(
        "campaign_id",
        String(campaignId)
      );
  
      tribeUrl.searchParams.set("mode", "edit");
    }
  
    window.location.assign(tribeUrl.toString());
  };
  
  const initialAudience = useMemo(() => {
    const audience = incomingBoost?.audience;

    if (!audience || typeof audience !== "object") {
      return {
        type: "all",
        countries: [],
        tribes: [],
        ageMin: 18,
        ageMax: 65,
        gender: "all",
      };
    }

    return {
      type: audience.type || "all",

      countries: Array.isArray(audience.countries)
        ? audience.countries
        : [],

      tribes: Array.isArray(audience.tribes)
        ? audience.tribes
        : Array.isArray(audience.communities)
          ? audience.communities
          : [],

      ageMin:
        audience.ageMin ??
        audience.age_min ??
        18,

      ageMax:
        audience.ageMax ??
        audience.age_max ??
        65,

      gender: audience.gender || "all",
    };
  }, [incomingBoost]);

  const [form, setForm] = useState(() => ({
    objective: incomingBoost?.objective || "engagement",

    startDate:
      incomingBoost?.start_date ||
      incomingBoost?.startDate ||
      "",

    endDate:
      incomingBoost?.end_date ||
      incomingBoost?.endDate ||
      "",

    budget:
      incomingBoost?.budget?.amount ??
      incomingBoost?.budget ??
      "",

    audience: initialAudience,
  }));

  const selectedPostId = useMemo(
    () =>
      incomingBoost?.tribe_post_id ||
      incomingBoost?.post_id ||
      selectedPost?.id ||
      selectedPost?.post_id ||
      selectedPost?.uuid ||
      selectedPost?.pk ||
      "",
    [incomingBoost, selectedPost]
  );

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setError("");
  };
  
  useEffect(() => {
    if (!isEditing) {
      setLoading(false);
      return;
    }
  
    if (!boostToken || !campaignId) {
      setError(
        "Your editing session is missing. Please reopen this campaign from Tribe."
      );
      setLoading(false);
      return;
    }
  
    const controller = new AbortController();
  
    async function loadExistingCampaign() {
      try {
        setLoading(true);
        setError("");
  
        const result = await getBoostCampaign({
          boostToken,
          boostId: campaignId,
          signal: controller.signal,
        });
  
        if (controller.signal.aborted) return;
  
        const campaign =
          result?.boost ||
          result?.campaign ||
          result;
  
        if (!campaign || typeof campaign !== "object") {
          throw new Error(
            "The existing campaign configuration was not returned."
          );
        }
  
        const campaignPost =
          campaign.post ||
          handoffPost ||
          selectedPost ||
          null;
  
        const savedAudience = campaign.audience || {};
  
        const normalizedAudience = {
          type: savedAudience.type || "all",
  
          countries: Array.isArray(savedAudience.countries)
            ? savedAudience.countries
            : [],
  
          tribes: Array.isArray(savedAudience.tribes)
            ? savedAudience.tribes
            : Array.isArray(savedAudience.communities)
              ? savedAudience.communities
              : [],
  
          ageMin:
            savedAudience.ageMin ??
            savedAudience.age_min ??
            18,
  
          ageMax:
            savedAudience.ageMax ??
            savedAudience.age_max ??
            65,
  
          gender: savedAudience.gender || "all",
        };
  
        setForm((current) => ({
          ...current,
  
          objective:
            campaign.objective ||
            current.objective ||
            "engagement",
  
          startDate:
            campaign.start_date ||
            campaign.startDate ||
            campaign.schedule?.start_date ||
            current.startDate ||
            "",
  
          endDate:
            campaign.end_date ||
            campaign.endDate ||
            campaign.schedule?.end_date ||
            current.endDate ||
            "",
  
          budget: String(
            campaign.budget?.amount ??
            campaign.budget_trbc ??
            campaign.budget ??
            current.budget ??
            ""
          ),
  
          audience: normalizedAudience,
        }));
  
        // Preserve the original campaign and selected post.
        setBoost({
          ...campaign,
          post: campaignPost,
          boostToken,
        });
  
      } catch (err) {
        if (
          err?.name === "AbortError" ||
          controller.signal.aborted
        ) {
          return;
        }
  
        console.error(
          "[Boost Edit] Failed to load campaign configuration:",
          err
        );
  
        setError(
          err?.message ||
          "Unable to load this campaign's configuration."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }
  
    void loadExistingCampaign();
  
    return () => controller.abort();
  }, [
    isEditing,
    boostToken,
    campaignId,
    handoffPost,
  ]);

  const updateAudience = (audience) => {
    setForm((current) => ({
      ...current,
      audience,
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event?.preventDefault();

    if (submitting) {
      return;
    }

    setError("");

    if (!boostToken) {
      setError(
        "Your Boost session has expired. Please reopen Boost from Tribe."
      );
      return;
    }

    if (!selectedPost) {
      setError(
        "No Tribe post was selected. Please return to the Post Boost Manager."
      );
      return;
    }

    if (!selectedPostId) {
      setError("Please select a valid Tribe post.");
      return;
    }

    const numericBudget = Number(form.budget);

    if (
      !Number.isFinite(numericBudget) ||
      numericBudget < 100
    ) {
      setError("The minimum Boost budget is 100 TRBC.");
      return;
    }

    if (!form.startDate || !form.endDate) {
      setError("Please select both campaign dates.");
      return;
    }

    if (form.endDate < form.startDate) {
      setError("The end date cannot be before the start date.");
      return;
    }

    setSubmitting(true);

    try {
      const result = isEditing
        ? await updateBoostCampaign({
            boostId: campaignId,
            tribePostId: selectedPostId,
            objective,
            budget,
            audience,
            startDate,
            endDate,
            boostToken,
          })
        : await createBoostCampaign({
            tribePostId: selectedPostId,
            objective: form.objective,
            budget: numericBudget,
            audience: form.audience,
            startDate: form.startDate,
            endDate: form.endDate,
            boostToken,
          });

      if (!result.success || !result.boost) {
        setError(
          result.message ||
            "Unable to create your Boost campaign."
        );
        return;
      }

      const saved = result.boost;

      const campaignForReview = {
        id: saved.id,
        campaign_id: saved.id,
      
        tribe_post_id:
          saved.post_id ??
          saved.tribe_post_id ??
          selectedPostId,
      
        objective:
          saved.objective ||
          form.objective,
      
        budget:
          saved.budget?.amount ??
          saved.budget ??
          String(numericBudget),
      
        budget_currency: "TRBC",
        currency: "TRBC",
      
        trbc_balance:
          saved.trbc_balance ??
          trbcBalance,
      
        start_date:
          saved.schedule?.start_date ??
          saved.start_date ??
          form.startDate,
      
        end_date:
          saved.schedule?.end_date ??
          saved.end_date ??
          form.endDate,
      
        audience: {
          type:
            saved.audience?.type ??
            form.audience.type ??
            "all",
      
          countries:
            saved.audience?.countries ??
            form.audience.countries ??
            [],
      
          tribes:
            saved.audience?.tribes ??
            form.audience.tribes ??
            [],
      
          communities:
            saved.audience?.communities ??
            form.audience.communities ??
            form.audience.tribes ??
            [],
      
          ageMin:
            saved.audience?.age_min ??
            form.audience.ageMin ??
            18,
      
          ageMax:
            saved.audience?.age_max ??
            form.audience.ageMax ??
            65,
      
          gender:
            saved.audience?.gender ??
            form.audience.gender ??
            "all",
        },
      
        // Preserve the selected post from the content-selection page.
        post: selectedPost,
      
        status:
          saved.status ||
          "pending_payment",
      
        payment:
          saved.payment || {
            required: true,
            paid: false,
            transaction_id: null,
          },
      
        boostToken,
      };

      navigate("/advertising/boost/review", {
        state: {
          boost: campaignForReview,
          boostToken,
          trbcBalance,
          tribes,
        },
      });
    } catch (err) {
      if (err?.name === "AbortError") {
        return;
      }

      setError(
        err?.message ||
          "Something went wrong while creating your Boost campaign."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    navigate("/advertising/boost");
  };

  if (!selectedPost) {
    return (
      <main className="min-h-screen bg-gray-900 text-white">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={handleBack}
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
              No Tribe post selected
            </h1>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              Select a post from the Post Boost Manager before
              creating a boost campaign.
            </p>

            <button
              type="button"
              onClick={handleBack}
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
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={handleBack}
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-gray-500 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Post Boost Manager
        </button>

        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <Megaphone className="h-5 w-5" />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
                Tribe Advertising
              </p>

              <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
                {isEditing
                  ? "Edit Post Boost"
                  : "Create Post Boost"}
              </h1>
            </div>
          </div>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-gray-400">
            Configure how you want this Tribe post to be promoted.
            You will review the campaign before it is submitted.
          </p>
        </div>

        {isEditing && (
          <div className="mb-6 rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] px-4 py-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-400" />

              <p className="text-xs leading-5 text-gray-400">
                You are editing your existing Boost setup.
                Your previous campaign details have been restored.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-2xl border border-red-400/20 bg-red-400/[0.04] px-4 py-4">
            <p
              role="alert"
              className="text-sm leading-6 text-red-300"
            >
              {error}
            </p>
        
            {(
              !boostToken ||
              /session|reopen boost|reconnect/i.test(error)
            ) && (
              <button
                type="button"
                onClick={reconnectToTribe}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-500"
              >
                Reconnect to Tribe
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.75fr)]">
            <div className="space-y-6">
              <Section
                number="01"
                title="Selected post"
                description="This is the Tribe post that will be promoted."
              >
                <TribePostCard
                  post={selectedPost}
                  selectable={false}
                  compact
                />
              </Section>

              <Section
                number="02"
                title="Campaign objective"
                description="Choose what you want the boost to focus on."
              >
                <div className="grid gap-3 sm:grid-cols-3">
                  <ObjectiveCard
                    value="engagement"
                    selected={
                      form.objective === "engagement"
                    }
                    title="Engagement"
                    description="Encourage more interactions with the post."
                    onClick={() =>
                      updateField(
                        "objective",
                        "engagement"
                      )
                    }
                  />

                  <ObjectiveCard
                    value="reach"
                    selected={
                      form.objective === "reach"
                    }
                    title="Reach"
                    description="Show the post to more relevant people."
                    onClick={() =>
                      updateField(
                        "objective",
                        "reach"
                      )
                    }
                  />

                  <ObjectiveCard
                    value="traffic"
                    selected={
                      form.objective === "traffic"
                    }
                    title="Traffic"
                    description="Get more views on this post"
                    onClick={() =>
                      updateField(
                        "objective",
                        "traffic"
                      )
                    }
                  />
                </div>
              </Section>

              <Section
                number="03"
                title="Audience"
                description="Choose who should see the boosted post."
              >
                <BoostAudience
                  value={form.audience}
                  onChange={updateAudience}
                  tribes={tribes}
                />
              </Section>

              <Section
                number="04"
                title="Campaign schedule"
                description="Set when the boost should run."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <DateField
                    label="Start date"
                    value={form.startDate}
                    onChange={(value) =>
                      updateField(
                        "startDate",
                        value
                      )
                    }
                  />

                  <DateField
                    label="End date"
                    value={form.endDate}
                    min={
                      form.startDate ||
                      undefined
                    }
                    onChange={(value) =>
                      updateField(
                        "endDate",
                        value
                      )
                    }
                  />
                </div>
              </Section>

              <Section
                number="05"
                title="Budget"
                description="Set the total TRBC amount you want to spend on this boost."
              >
                <BoostBudget
                  amount={form.budget}
                  trbcBalance={trbcBalance}
                  onAmountChange={(value) =>
                    updateField(
                      "budget",
                      value
                    )
                  }
                />
              </Section>
            </div>

            <aside className="lg:sticky lg:top-6 lg:self-start">
              <CampaignSummary
                form={form}
                post={selectedPost}
                onSubmit={handleSubmit}
                submitting={submitting}
              />
            </aside>
          </div>
        </form>
      </div>
    </main>
  );
}

function Section({
  number,
  title,
  description,
  children,
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
      <div className="mb-5 flex gap-3">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-[10px] font-black text-indigo-400">
          {number}
        </div>

        <div>
          <h2 className="text-base font-black text-white">
            {title}
          </h2>

          <p className="mt-1 text-xs leading-5 text-gray-600">
            {description}
          </p>
        </div>
      </div>

      {children}
    </section>
  );
}

function ObjectiveCard({
  selected,
  title,
  description,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative rounded-xl border p-4 text-left transition ${
        selected
          ? "border-indigo-500/60 bg-indigo-500/10"
          : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
      }`}
    >
      {selected && (
        <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-indigo-400" />
      )}

      <p
        className={`text-sm font-black ${
          selected
            ? "text-indigo-300"
            : "text-white"
        }`}
      >
        {title}
      </p>

      <p className="mt-2 pr-5 text-xs leading-5 text-gray-600">
        {description}
      </p>
    </button>
  );
}

function DateField({
  label,
  value,
  min,
  onChange,
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-500">
        {label}
      </span>

      <div className="relative">
        <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-600" />

        <input
          type="date"
          value={value}
          min={min}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className="h-12 w-full rounded-xl border border-white/10 bg-gray-950 pl-11 pr-3 text-sm text-white outline-none transition focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10"
        />
      </div>
    </label>
  );
}

function CampaignSummary({
  form,
  post,
  onSubmit,
  submitting,
}) {
  const postText =
    post?.text ||
    post?.content ||
    post?.caption ||
    "Selected Tribe post";

  const budget = Number(form.budget);

  const formattedBudget =
    Number.isFinite(budget) &&
    budget > 0
      ? `${new Intl.NumberFormat(
          "en-NG",
          {
            maximumFractionDigits: 2,
          }
        ).format(budget)} TRBC`
      : "Not set";

  const audienceLabel =
    form.audience?.type === "custom"
      ? "Custom audience"
      : "All eligible Tribe users";

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
          <CheckCircle2 className="h-4 w-4" />
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
            Campaign
          </p>

          <h2 className="text-base font-black text-white">
            Boost summary
          </h2>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-white/10 bg-gray-950/60 p-4">
        <p className="line-clamp-3 text-sm leading-6 text-gray-400">
          {postText}
        </p>
      </div>

      <div className="mt-5 divide-y divide-white/5">
        <SummaryRow
          label="Objective"
          value={capitalize(
            form.objective
          )}
        />

        <SummaryRow
          label="Audience"
          value={audienceLabel}
        />

        <SummaryRow
          label="Start"
          value={
            form.startDate ||
            "Not set"
          }
        />

        <SummaryRow
          label="End"
          value={
            form.endDate ||
            "Not set"
          }
        />

        <SummaryRow
          label="Budget"
          value={formattedBudget}
          strong
        />
      </div>

      <button
        type="submit"
        onClick={onSubmit}
        disabled={submitting}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-black text-white transition hover:bg-indigo-500 active:scale-[0.99]"
      >
         {submitting ? "Saving campaign..." : "Continue to Review"}
      </button>

      <p className="mt-3 text-center text-[11px] leading-5 text-gray-700">
        Your campaign will not become active from this page.
        It will go through the review and payment flow first.
      </p>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  strong = false,
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span className="text-xs text-gray-600">
        {label}
      </span>

      <span
        className={`max-w-[60%] text-right text-xs ${
          strong
            ? "font-black text-indigo-300"
            : "font-bold text-gray-300"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function capitalize(value) {
  if (!value) {
    return "";
  }

  const text = String(value);

  return (
    text.charAt(0).toUpperCase() +
    text.slice(1)
  );
}
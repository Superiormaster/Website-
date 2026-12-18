import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Eye,
  LockKeyhole,
  Megaphone,
  Pencil,
  ShieldCheck,
  Target,
  Users,
  Wallet,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { countries } from "countries-list";
import {
  getBoostCampaign,
  confirmBoostCampaignPayment,
} from "./boostApi";

import TribePostCard from "./TribePostCard";

export default function BoostPostPayment() {
  const navigate = useNavigate();
  const location = useLocation();
  
  const mode = location.state?.mode || "create";

  const campaignId =
    location.state?.campaignId ||
    location.state?.boost?.id ||
    null;
  
  const isEditing = mode === "edit";

  const [boost, setBoost] = useState(() => {
    const incomingBoost = location.state?.boost || null;

    if (!incomingBoost) {
      return null;
    }
  
    return {
      ...incomingBoost,
      post:
        incomingBoost.post ||
        location.state?.post ||
        location.state?.selectedPost ||
        null,
    };
  });
  
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const tribes = Array.isArray(location.state?.tribes)
    ? location.state.tribes
    : [];
  
  const boostToken =
    location.state?.boostToken ||
    location.state?.boost?.boostToken ||
    "";

  const post =
    boost?.post ||
    location.state?.post ||
    location.state?.selectedPost ||
    null;

  const postId =
    boost?.tribe_post_id ??
    boost?.post_id ??
    post?.id ??
    post?.post_id ??
    post?.uuid ??
    post?.pk ??
    "";

  const budget = Number(
    boost?.budget?.amount ??
    boost?.budget_trbc ??
    boost?.budget ??
    0
  );

  const trbcBalance = Number(
    boost?.trbc_balance ??
      boost?.trbcBalance ??
      0
  );

  const remainingBalance =
    Number.isFinite(trbcBalance) &&
    Number.isFinite(budget)
      ? Math.max(0, trbcBalance - budget)
      : 0;

  const hasEnoughBalance =
    Number.isFinite(trbcBalance) &&
    Number.isFinite(budget) &&
    trbcBalance >= budget;

  const TRIBE_BASE_URL =
    import.meta.env.VITE_TRIBE_APP_URL || "";
  
  const reconnectToTribe = () => {
    if (!TRIBE_BASE_URL) {
      setError("Tribe website URL is not configured.");
      return;
    }
  
    if (!postId) {
      setError(
        "The original Tribe post ID is missing. Return to the Post Boost Manager to select the post again."
      );
      return;
    }
  
    const tribeUrl = new URL(
      "/main/monetization/boost",
      TRIBE_BASE_URL
    );
  
    tribeUrl.searchParams.set("reconnect", "1");
    tribeUrl.searchParams.set("post_id", String(postId));
  
    if (campaignId) {
      tribeUrl.searchParams.set(
        "campaign_id",
        String(campaignId)
      );
  
      tribeUrl.searchParams.set("mode", "edit");
    }
  
    window.location.assign(tribeUrl.toString());
  };
  
  const formattedBudget = useMemo(() => {
    if (!Number.isFinite(budget) || budget <= 0) {
      return "Not set";
    }

    return `${new Intl.NumberFormat("en-NG", {
      maximumFractionDigits: 2,
    }).format(budget)} TRBC`;
  }, [budget]);

  const formattedBalance = useMemo(() => {
    if (!Number.isFinite(trbcBalance)) {
      return "0";
    }

    return new Intl.NumberFormat("en-NG", {
      maximumFractionDigits: 2,
    }).format(trbcBalance);
  }, [trbcBalance]);

  const formattedRemainingBalance = useMemo(() => {
    return new Intl.NumberFormat("en-NG", {
      maximumFractionDigits: 2,
    }).format(remainingBalance);
  }, [remainingBalance]);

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

  useEffect(() => {
    let cancelled = false;
  
    async function loadCampaign() {
      if (!boostToken || !boost?.id) {
        return;
      }
  
      setLoading(true);
      setError("");
  
      try {
        const result = await getBoostCampaign({
          boostToken,
          boostId: boost.id,
        });
  
        const savedBoost = result.boost || result;
        
        console.log("Saved post", savedBoost)
  
        if (!savedBoost?.id) {
          throw new Error(
            "The backend did not return a valid Boost campaign."
          );
        }
  
        if (!cancelled) {
          setBoost((current) => {
            const currentPost =
              current?.post ||
              location.state?.post ||
              location.state?.selectedPost ||
              null;
  
            return {
              ...current,
              ...savedBoost,
              post:
                savedBoost.post ||
                currentPost,
              boostToken,
            };
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.message ||
              "Unable to retrieve your saved Boost campaign."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
  
    loadCampaign();
  
    return () => {
      cancelled = true;
    };
  }, [boostToken, boost?.id]);
  
  const handleBack = () => {
    navigate("/advertising/boost/review", {
      state: {
        mode,
        campaignId,
        boost,
        post,
        boostToken,
        tribes,
        trbcBalance,
      },
    });
  };

  const handleEdit = () => {
    navigate("/advertising/boost/create", {
      state: {
        mode,
        campaignId,
        boost,
        post,
        tribes,
        boostToken,
        trbcBalance:
          boost?.trbc_balance ??
          boost?.trbcBalance ??
          "0",
      },
    });
  };

  const handlePayment = async () => {
    if (submitting) {
      return;
    }
  
    setError("");
  
    if (!boostToken || !boost?.id) {
      setError(
        "Your Boost session or campaign ID is missing. Please reopen Boost from Tribe."
      );
      return;
    }
  
    if (!post || !postId) {
      setError(
        "The selected post details are missing. Please reload the campaign before paying."
      );
      return;
    }
  
    if (!Number.isFinite(budget) || budget < 100) {
      setError(
        "The campaign budget is invalid. The minimum Boost budget is 100 TRBC."
      );
      return;
    }
  
    if (!boost.start_date || !boost.end_date) {
      setError(
        "The campaign schedule is incomplete. Please review your campaign."
      );
      return;
    }
  
    setSubmitting(true);
  
    try {
      // Refresh the saved campaign before attempting payment.
      const campaignResult = await getBoostCampaign({
        boostToken,
        boostId: boost.id,
      });
  
      const savedCampaign =
        campaignResult.boost || campaignResult;
      
      const savedBoost = {
        ...savedCampaign,
      
        start_date:
          savedCampaign.start_date ??
          savedCampaign.schedule?.start_date ??
          boost.start_date ??
          boost.schedule?.start_date ??
          null,
      
        end_date:
          savedCampaign.end_date ??
          savedCampaign.schedule?.end_date ??
          boost.end_date ??
          boost.schedule?.end_date ??
          null,
      
        post:
          savedCampaign.post ??
          boost.post ??
          post,
      };
  
      if (!savedBoost?.id) {
        throw new Error(
          "Unable to verify your saved Boost campaign."
        );
      }
  
      // Keep the latest backend campaign details.
      setBoost((current) => ({
        ...current,
        ...savedBoost,
        post: savedBoost.post || current?.post || post,
        boostToken,
      }));
  
      // If already paid, do not attempt another payment.
      const alreadyPaid =
        savedBoost.paid === true ||
        savedBoost.payment?.paid === true ||
        Boolean(savedBoost.paid_at);
  
      if (alreadyPaid) {
        navigate("/advertising/boost/payment/success", {
          state: {
            boost: savedBoost,
            post: savedBoost.post || post,
            boostToken,
            tribes,
            payment: savedBoost.payment || null,
            paymentConfirmed: true,
          },
        });
  
        return;
      }
  
      // Ask the backend to authorize and record the payment.
      const result = await confirmBoostCampaignPayment({
        boostToken,
        boostId: savedBoost.id,
      });
  
      const paymentData = result.boost || result;
  
      const paymentConfirmed =
        paymentData.paid === true ||
        paymentData.payment?.paid === true ||
        Boolean(paymentData.paid_at);
  
      if (!paymentConfirmed) {
        throw new Error(
          result.message ||
            paymentData.message ||
            "The backend has not confirmed your TRBC payment."
        );
      }
  
      navigate("/advertising/boost/payment/success", {
        state: {
          boost: {
            ...savedBoost,
            ...paymentData,
      
            // Keep schedule available in both response formats.
            start_date:
              paymentData.start_date ??
              paymentData.schedule?.start_date ??
              savedBoost.start_date,
      
            end_date:
              paymentData.end_date ??
              paymentData.schedule?.end_date ??
              savedBoost.end_date,
      
            schedule:
              paymentData.schedule ??
              savedBoost.schedule,
      
            // Prefer the post returned by confirmation.
            post:
              paymentData.post ??
              paymentData.boost?.post ??
              savedBoost.post ??
              post,
          },
      
          post:
            paymentData.post ??
            paymentData.boost?.post ??
            savedBoost.post ??
            post,
      
          boostToken,
          tribes,
          payment: result,
          paymentConfirmed: true,
        },
      });
    } catch (err) {
      setError(
        err?.message ||
          "We could not verify your Boost payment. Check the campaign status before trying again."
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
            onClick={() =>
              navigate("/advertising/boost")
            }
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
              Payment details not found
            </h1>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              Your Boost setup is no longer available.
              Return to the Post Boost Manager and start
              the Boost setup again.
            </p>

            <button
              type="button"
              onClick={() =>
                navigate("/advertising/boost")
              }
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
          disabled={submitting}
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-gray-500 transition hover:text-white disabled:opacity-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Review
        </button>

        <header className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <CreditCard className="h-5 w-5" />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
                Tribe Advertising
              </p>

              <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
                Confirm & Pay
              </h1>
            </div>
          </div>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-gray-400">
            Confirm your Boost details and authorize the
            TRBC payment. Your campaign will not become
            active until the backend confirms the payment.
          </p>
        </header>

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

        {!hasEnoughBalance && (
          <div className="mb-6 rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] px-4 py-4">
            <div className="flex gap-3">
              <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

              <div>
                <p className="text-sm font-bold text-amber-300">
                  Insufficient TRBC balance
                </p>

                <p className="mt-1 text-xs leading-5 text-amber-200/60">
                  You currently have{" "}
                  <strong>
                    {formattedBalance} TRBC
                  </strong>
                  , but this Boost requires{" "}
                  <strong>
                    {formattedBudget}
                  </strong>
                  .
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
          <div className="space-y-6">
            <ReviewSection
              icon={
                <Eye className="h-4 w-4" />
              }
              title="Post being boosted"
            >
              <TribePostCard
                post={post}
                selectable={false}
                compact
              />
            </ReviewSection>

            <ReviewSection
              icon={
                <Target className="h-4 w-4" />
              }
              title="Campaign details"
            >
              <DetailRow
                label="Objective"
                value={capitalize(
                  boost.objective
                )}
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

              <DetailRow
                label="Audience"
                value={audienceLabel}
              />
            </ReviewSection>

            <ReviewSection
              icon={
                <CalendarDays className="h-4 w-4" />
              }
              title="Campaign schedule"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <DateCard
                  label="Starts"
                  value={formatDate(
                    boost.start_date
                  )}
                />

                <DateCard
                  label="Ends"
                  value={formatDate(
                    boost.end_date
                  )}
                />
              </div>
            </ReviewSection>

            {audience.type === "custom" && (
              <ReviewSection
                icon={
                  <Users className="h-4 w-4" />
                }
                title="Custom audience"
              >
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
              </ReviewSection>
            )}
          </div>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                  <Wallet className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
                    Payment
                  </p>

                  <h2 className="text-base font-black">
                    Boost payment
                  </h2>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.06] p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Amount to pay
                </p>

                <p className="mt-2 text-3xl font-black text-white">
                  {formattedBudget}
                </p>

                <p className="mt-2 text-xs leading-5 text-gray-600">
                  This is the maximum TRBC budget assigned
                  to this Boost campaign.
                </p>
              </div>

              <div className="mt-5 divide-y divide-white/5">
                <BalanceRow
                  label="Current balance"
                  value={`${formattedBalance} TRBC`}
                />

                <BalanceRow
                  label="Boost payment"
                  value={`− ${formattedBudget}`}
                  negative
                />

                <BalanceRow
                  label="Balance after payment"
                  value={`${formattedRemainingBalance} TRBC`}
                  strong
                />
              </div>

              <div className="mt-5 rounded-xl border border-emerald-400/10 bg-emerald-400/[0.03] p-4">
                <div className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />

                  <div>
                    <p className="text-xs font-bold text-gray-300">
                      Secure payment
                    </p>

                    <p className="mt-1 text-[11px] leading-5 text-gray-600">
                      Your TRBC balance will be changed only
                      after the Tribe backend verifies and
                      confirms this payment.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-white/10 bg-gray-950/50 p-4">
                <div className="flex gap-3">
                  <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />

                  <div>
                    <p className="text-xs font-bold text-gray-300">
                      Campaign stays inactive
                    </p>

                    <p className="mt-1 text-[11px] leading-5 text-gray-600">
                      Confirming payment does not mean the
                      campaign is immediately active. Campaign
                      processing and delivery are handled by
                      the backend.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handlePayment}
                disabled={
                  submitting ||
                  loading ||
                  !hasEnoughBalance
                }
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-black text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Verifying Campaign...
                  </>
                ) : submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Processing Payment...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Confirm & Pay {formattedBudget}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleEdit}
                disabled={
                  submitting ||
                  loading ||
                  !hasEnoughBalance
                }
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-gray-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
              >
                <Pencil className="h-4 w-4" />
                Edit Campaign
              </button>

              <p className="mt-4 text-center text-[11px] leading-5 text-gray-700">
                By confirming, you authorize the backend to
                process the TRBC payment for this Boost campaign.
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
          mono
            ? "break-all font-mono text-xs"
            : ""
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function BalanceRow({
  label,
  value,
  negative = false,
  strong = false,
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span className="text-xs text-gray-600">
        {label}
      </span>

      <span
        className={`text-xs ${
          strong
            ? "font-black text-white"
            : negative
              ? "font-bold text-red-300"
              : "font-bold text-gray-300"
        }`}
      >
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

  const date = new Date(
    `${value}T00:00:00`
  );

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(
    undefined,
    {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  ).format(date);
}

function formatList(value, fallback) {
  if (
    !Array.isArray(value) ||
    value.length === 0
  ) {
    return fallback;
  }

  return value.join(", ");
}

function capitalize(value) {
  if (!value) {
    return "Not set";
  }

  const text = String(value);

  return (
    text.charAt(0).toUpperCase() +
    text.slice(1)
  );
}

function getCountryNames(selectedCountries) {
  if (
    !Array.isArray(selectedCountries) ||
    selectedCountries.length === 0
  ) {
    return "All countries";
  }

  return selectedCountries
    .map((code) => {
      return countries[code]?.name || "Unknown country";
    })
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
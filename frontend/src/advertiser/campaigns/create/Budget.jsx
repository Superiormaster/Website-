import { useEffect, useState } from "react";
import {
  ArrowRight,
  AlertTriangle,
  Info,
} from "lucide-react";

export default function Budget({
  campaign,
  onNext,
}) {
  const [budget, setBudget] = useState(
    campaign?.budget_display ?? campaign?.budget ?? ""
  );

  const [error, setError] = useState("");
  const [pricing, setPricing] = useState(
    campaign?.pricing || null
  );
  
  const [minimumBudget, setMinimumBudget] = useState(
    campaign?.minimum_budget || null
  );

  const [impressionLimit, setImpressionLimit] =
    useState(
      campaign?.impression_limit ?? ""
    );

  const [clickLimit, setClickLimit] =
    useState(
      campaign?.click_limit ?? ""
    );

  const [startDate, setStartDate] = useState(
    campaign?.start_date
      ? campaign.start_date.slice(0, 10)
      : ""
  );

  const [endDate, setEndDate] = useState(
    campaign?.end_date
      ? campaign.end_date.slice(0, 10)
      : ""
  );

  const displayCurrency =
    campaign?.display_currency ||
    campaign?.account_currency ||
    "NGN";

  useEffect(() => {
    if (!campaign) return;
  
    setBudget(
      campaign.budget_display ??
      campaign.budget ??
      ""
    );
  
    setImpressionLimit(
      campaign.impression_limit ?? ""
    );
  
    setClickLimit(
      campaign.click_limit ?? ""
    );
  
    setStartDate(
      campaign.start_date
        ? campaign.start_date.slice(0, 10)
        : ""
    );
  
    setEndDate(
      campaign.end_date
        ? campaign.end_date.slice(0, 10)
        : ""
    );
  
    // Refresh pricing after campaign updates
    setPricing(campaign.pricing || null);
  
    // Refresh minimum budget after campaign updates
    setMinimumBudget(
      campaign.minimum_budget || null
    );
  
  }, [
    campaign,
    campaign?.pricing,
    campaign?.minimum_budget,
  ]);
  
  const placementCost =
    pricing?.total != null
      ? Number(pricing.total)
      : null;

  const pricingCurrency =
    pricing?.currency || "NGN";

  const conversionFallback =
    pricing?.conversion_fallback === true;

  const minimumAmount =
    minimumBudget?.amount != null
      ? Number(minimumBudget.amount)
      : null;
  
  const minimumCurrency =
    minimumBudget?.currency ||
    displayCurrency;
  
  const minimumConversionFallback =
    minimumBudget?.conversion_fallback === true;
  
  const budgetConversionFallback =
    campaign?.budget_conversion_fallback === true;

  const handleSubmit = async () => {
    setError("");

    if (!budget || Number(budget) <= 0) {
      setError(
        "Enter a campaign budget greater than zero."
      );
      return;
    }

    if (
      minimumAmount !== null &&
      Number(budget) < minimumAmount
    ) {
      setError(
        `Minimum campaign budget is ${minimumCurrency} ${minimumAmount.toLocaleString(
          undefined,
          {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }
        )}.`
      );
      return;
    }

    if (!startDate || !endDate) {
      setError(
        "Select both a start date and an end date."
      );
      return;
    }

    if (
      new Date(endDate) <
      new Date(startDate)
    ) {
      setError(
        "End date cannot be earlier than start date."
      );
      return;
    }

    if (
      impressionLimit !== "" &&
      Number(impressionLimit) <= 0
    ) {
      setError(
        "Impression limit must be greater than zero."
      );
      return;
    }

    if (
      clickLimit !== "" &&
      Number(clickLimit) <= 0
    ) {
      setError(
        "Click limit must be greater than zero."
      );
      return;
    }

    /*
     * IMPORTANT:
     *
     * The entered amount is in the user's
     * account currency.
     *
     * The backend will convert it to NGN
     * before storing it.
     *
     * We do NOT send a campaign currency
     * selector anymore.
     */
    onNext({
      budget: Number(budget),

      impression_limit:
        impressionLimit === ""
          ? null
          : Number(impressionLimit),

      click_limit:
        clickLimit === ""
          ? null
          : Number(clickLimit),

      start_date: startDate,

      end_date: endDate,
    });
  };

  return (
    <>
      {error && (
        <div className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div>
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">

          {/* MAIN FORM */}
          <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">

            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
              Step 4
            </p>

            <h2 className="mt-2 text-2xl font-black">
              Set your campaign budget
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              Define how much you want to allocate and
              when the campaign should run.
            </p>

            <div className="mt-8">

              {/* BUDGET */}
              <div>
                <label className="text-sm font-bold text-gray-300">
                  Campaign Budget ({displayCurrency})
                </label>

                <input
                  type="number"
                  min={
                    minimumAmount !== null
                      ? minimumAmount
                      : "0"
                  }
                  step="0.01"
                  value={budget}
                  onChange={(event) =>
                    setBudget(event.target.value)
                  }
                  placeholder={
                    minimumAmount !== null
                      ? String(minimumAmount)
                      : "50000"
                  }
                  className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500"
                />
                {minimumConversionFallback && (
                  <p className="mt-2 text-xs text-amber-400">
                    Currency conversion is temporarily unavailable.
                    The minimum budget is shown in {minimumCurrency}.
                  </p>
                )}

                {minimumAmount !== null && (
                  <p className="mt-2 text-xs text-gray-500">
                    Minimum budget:{" "}
                    <span className="font-bold text-gray-300">
                      {minimumCurrency}{" "}
                      {minimumAmount.toLocaleString(
                        undefined,
                        {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        }
                      )}
                    </span>
                  </p>
                )}

                <p className="mt-2 text-xs text-gray-600">
                  Your account currency is{" "}
                  <span className="font-bold text-gray-400">
                    {displayCurrency}
                  </span>
                  . Your campaign budget is
                  stored in account currency.
                </p>
              </div>

            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">

              <div>
                <label className="text-sm font-bold text-gray-300">
                  Impression Limit
                </label>

                <input
                  type="number"
                  min="0"
                  value={impressionLimit}
                  onChange={(event) =>
                    setImpressionLimit(
                      event.target.value
                    )
                  }
                  placeholder="Optional"
                  className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-gray-300">
                  Click Limit
                </label>

                <input
                  type="number"
                  min="0"
                  value={clickLimit}
                  onChange={(event) =>
                    setClickLimit(
                      event.target.value
                    )
                  }
                  placeholder="Optional"
                  className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500"
                />
              </div>

            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">

              <div>
                <label className="text-sm font-bold text-gray-300">
                  Start Date
                </label>

                <input
                  type="date"
                  value={startDate}
                  onChange={(event) =>
                    setStartDate(
                      event.target.value
                    )
                  }
                  className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-gray-300">
                  End Date
                </label>

                <input
                  type="date"
                  value={endDate}
                  onChange={(event) =>
                    setEndDate(
                      event.target.value
                    )
                  }
                  className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500"
                />
              </div>

            </div>

            <div className="mt-8 flex justify-end">

              <button
                type="submit"
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-bold hover:bg-indigo-500"
              >
                Continue

                <ArrowRight className="h-4 w-4" />
              </button>

            </div>

          </section>

          {/* SIDEBAR */}
          <aside className="h-fit rounded-3xl border border-white/10 bg-white/[0.03] p-6">

            {/* MINIMUM BUDGET */}

            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-indigo-400">
                Minimum Budget
              </p>

              <p className="mt-2 text-3xl font-black">
                {minimumAmount !== null
                  ? `${minimumCurrency} ${minimumAmount.toLocaleString(
                      undefined,
                      {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }
                    )}`
                  : "Loading..."}
              </p>

              <p className="mt-2 text-xs leading-5 text-gray-500">
                This is the minimum amount required
                to start an advertising campaign.
              </p>

              {minimumBudget?.base_currency ===
                "NGN" && (
                <p className="mt-2 text-xs text-gray-600">
                  Base minimum: {" "}
                  {minimumAmount !== null
                  ? `${minimumCurrency} ${minimumAmount.toLocaleString(
                      undefined,
                      {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }
                    )}`
                  : "Loading..."}
                </p>
              )}
            </div>

            {/* PLACEMENT REFERENCE */}

            <div className="mt-8 border-t border-white/10 pt-6">

              <div className="flex items-center gap-2">

                <p className="text-xs font-bold uppercase tracking-widest text-gray-500">
                  Placement Reference
                </p>

                <div
                  title="This is the reference value of the placements you selected. It is not the amount you are required to pay."
                  className="cursor-help text-gray-500"
                >
                  <Info className="h-3.5 w-3.5" />
                </div>

              </div>

              <p className="mt-2 text-2xl font-black">
                {placementCost !== null
                  ? `${pricingCurrency} ${placementCost.toLocaleString()}`
                  : "Calculating..."}
              </p>

              <p className="mt-2 text-xs leading-5 text-gray-500">
                This reference rate helps determine
                advertising inventory and delivery.
                Your campaign budget is separate.
              </p>

            </div>

            {/* CURRENCY FALLBACK NOTICE */}

            {conversionFallback && (
              <div className="mt-5 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4">

                <div className="flex items-start gap-3">

                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

                  <div>
                    <p className="text-sm font-bold text-amber-300">
                      Showing NGN pricing
                    </p>

                    <p className="mt-1 text-xs leading-5 text-amber-200/70">
                      Currency conversion is temporarily
                      unavailable. The placement reference
                      is currently shown using the base
                      NGN price.
                    </p>
                  </div>

                </div>

              </div>
            )}

            {/* CAMPAIGN BUDGET */}

            <div className="mt-8 border-t border-white/10 pt-6">

              <p className="text-xs font-bold uppercase tracking-widest text-indigo-400">
                Your Budget
              </p>

              <p className="mt-3 text-3xl font-black">
                {budget
                  ? `${displayCurrency} ${Number(
                      budget
                    ).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}`
                  : "Not set"}
              </p>

              <p className="mt-3 text-sm leading-6 text-gray-500">
                This is the amount you choose to spend
                on the campaign.
              </p>

            </div>

          </aside>

        </div>
      </div>
    </>
  );
}
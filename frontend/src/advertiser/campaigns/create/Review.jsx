import {
  AlertCircle,
  ArrowRight,
  Check,
  CreditCard,
  Edit3,
  Loader2,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { countries } from "countries-list";

import { useEffect, useRef, useState } from "react";
import advertiserApi from "../../../services/advertiserApi";

export default function Review({
  campaign,
  request,
  completedSteps,
  onEditStep,
  onSubmit,
  saving,
  targets = [],
  media = [],
  targeting = {},
  currency = "NGN",
}) {
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentConfirmed, setPaymentConfirmed] = useState(
    request?.status === "paid"
  );

  const canSubmit =
    completedSteps.includes(1) &&
    completedSteps.includes(2) &&
    completedSteps.includes(3) &&
    completedSteps.includes(4) &&
    completedSteps.includes(5);
  
  const COUNTRIES = Object.entries(countries)
    .map(([code, country]) => ({
      code,
      name: country.name,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const handleSubmitClick = () => {
    if (!canSubmit || saving) {
      return;
    }

    setPaymentOpen(true);
  };

  const handlePaymentSuccess = () => {
    setPaymentConfirmed(true);
    setPaymentOpen(false);
  };
  
  const [cardVerificationLoading, setCardVerificationLoading] =
    useState(false);
  
  const [cardVerificationMessage, setCardVerificationMessage] =
    useState("");
  
  const cardVerificationStarted = useRef(false);
  
  useEffect(() => {
    if (request?.status === "paid" || request?.status === "active") {
      setPaymentConfirmed(true);
    }
  }, [request?.status]);
  
  useEffect(() => {
    const params = new URLSearchParams(
      window.location.search
    );
  
    const txRef = params.get("tx_ref");
    const paymentStatus = params.get("status");
  
    if (!txRef || cardVerificationStarted.current) {
      return;
    }
  
    cardVerificationStarted.current = true;
  
    const verifyReturnedCardPayment = async () => {
      setCardVerificationLoading(true);
      setCardVerificationMessage("");
  
      try {
        if (
          paymentStatus &&
          paymentStatus.toLowerCase() === "cancelled"
        ) {
          setCardVerificationMessage(
            "Payment was cancelled. You can try again."
          );
  
          return;
        }
  
        const response = await advertiserApi.post(
          `/api/advertising/requests/${request.id}/payment/verify`,
          {
            tx_ref: txRef,
          }
        );
  
        const data = response?.data || response;
  
        if (
          data?.success === true &&
          data?.confirmed === true
        ) {
          setPaymentConfirmed(true);
  
          setCardVerificationMessage(
            "Your card payment has been successfully verified."
          );
  
          // Remove payment parameters from the address bar.
          params.delete("status");
          params.delete("tx_ref");
          params.delete("transaction_id");
  
          const remainingQuery = params.toString();
  
          const cleanUrl =
            window.location.pathname +
            (remainingQuery ? `?${remainingQuery}` : "") +
            window.location.hash;
  
          window.history.replaceState(
            {},
            document.title,
            cleanUrl
          );
  
        } else {
          setCardVerificationMessage(
            data?.message ||
            "Payment has not been confirmed yet. Please wait and try again."
          );
        }
  
      } catch (err) {
        setCardVerificationMessage(
          err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Unable to verify your card payment right now. Please try again."
        );
      } finally {
        setCardVerificationLoading(false);
      }
    };
  
    if (request?.id) {
      verifyReturnedCardPayment();
    }
  
  }, [request?.id]);

  return (
    <>
      <div className="space-y-6">

        {/* Header */}

        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
                Final Review
              </p>

              <h2 className="mt-2 text-2xl font-black">
                Review your campaign
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                Check everything before paying and submitting
                the campaign for advertising activation.
              </p>
            </div>

            <span className="rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-400">
              Draft
            </span>

          </div>

        </section>


        {/* Campaign */}

        <ReviewSection
          title="Campaign"
          step={1}
          onEdit={() => onEditStep(1)}
        >
          <p className="font-black">
            {campaign?.name || "Untitled Campaign"}
          </p>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            {campaign?.description || "No description."}
          </p>
        </ReviewSection>


        {/* Placements */}

        <ReviewSection
          title="Placements"
          step={2}
          onEdit={() => onEditStep(2)}
        >

          {targets.length ? (

            <div className="space-y-3">

              {targets.map((target) => (
                <div
                  key={
                    target.id ||
                    `${target.platform}-${target.placement}`
                  }
                  className="rounded-2xl border border-white/10 bg-gray-900/60 p-4"
                >

                  <div className="flex items-center justify-between gap-4">

                    <div>
                      <p className="text-sm font-black">
                        {target.platform || "Platform"}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {target.placement || "Placement"}
                      </p>
                    </div>

                    {target.status && (
                      <span className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-bold text-indigo-300">
                        {target.status}
                      </span>
                    )}

                  </div>

                  {target.url && (
                    <p className="mt-3 truncate text-xs text-gray-600">
                      {target.url}
                    </p>
                  )}

                </div>
              ))}

            </div>

          ) : (

            <div className="flex items-center gap-3 rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">

              <AlertCircle className="h-5 w-5 shrink-0" />

              <span>
                No advertising placements selected.
              </span>

            </div>

          )}

        </ReviewSection>


        {/* Targeting */}

        <ReviewSection
          title="Targeting"
          step={3}
          onEdit={() => onEditStep(3)}
        >
        
          {(() => {
            const audience = campaign?.audience || {};
            
            const formatList = (value, formatter) => {
              if (value == null || value === "") {
                return "Not specified";
              }
            
              const values = Array.isArray(value)
                ? value
                : [value];
            
              if (!values.length) {
                return "Not specified";
              }
            
              return values
                .map((item) =>
                  formatter ? formatter(item) : String(item)
                )
                .join(", ");
            };
            
            const countryNames = Object.fromEntries(
              COUNTRIES.map((country) => [
                country.code,
                country.name,
              ])
            );
            
            const isCustom =
              audience.audience_type === "custom";
            
            return (
              <>
                <div className="mb-5 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Audience type
                  </p>
            
                  <p className="mt-1 font-bold capitalize">
                    {isCustom
                      ? "Custom audience"
                      : "Broad audience"}
                  </p>
            
                  <p className="mt-1 text-sm text-gray-500">
                    {isCustom
                      ? "The campaign uses the audience filters configured below."
                      : "The platform can discover eligible users automatically."}
                  </p>
                </div>
            
                <div className="grid gap-4 sm:grid-cols-2">
                  <Info
                    label="Countries"
                    value={
                      isCustom
                        ? formatList(
                            audience.locations,
                            (code) => countryNames[code] || code
                          )
                        : "Platform optimized"
                    }
                  />
            
                  <Info
                    label="Audience interests"
                    value={
                      isCustom
                        ? formatList(audience.interests)
                        : "Platform optimized"
                    }
                  />
            
                  <Info
                    label="Age range"
                    value={
                      isCustom
                        ? audience.min_age != null ||
                          audience.max_age != null
                          ? `${audience.min_age ?? "Any"} – ${
                              audience.max_age ?? "Any"
                            }`
                          : "Any age"
                        : "Platform optimized"
                    }
                  />
            
                  <Info
                    label="Gender"
                    value={
                      isCustom
                        ? formatList(audience.gender || "all", (value) =>
                            value === "all"
                              ? "All"
                              : value.charAt(0).toUpperCase() +
                                value.slice(1)
                          )
                        : "Platform optimized"
                    }
                  />
            
                  <Info
                    label="Languages"
                    value={
                      isCustom
                        ? formatList(audience.languages, (language) =>
                            language === "en"
                              ? "English"
                              : language
                          )
                        : "Platform optimized"
                    }
                  />
            
                  <Info
                    label="Delivery optimization"
                    value={
                      audience.optimization === "platform_optimized"
                        ? "Platform optimized"
                        : audience.optimization || "Not specified"
                    }
                  />
                </div>
            
                <p className="mt-4 text-xs leading-5 text-gray-500">
                  Review these settings before submitting. Targeting
                  affects delivery only when the platform's ad-serving
                  system actually supports and applies the selected filters.
                </p>
              </>
            );
          
          })()}
        </ReviewSection>


        {/* Budget */}

        <ReviewSection
          title="Budget & Delivery"
          step={4}
          onEdit={() => onEditStep(4)}
        >

          <div className="grid gap-4 sm:grid-cols-2">

            <Info
              label="Budget"
              value={
                campaign?.budget_display != null
                  ? `${campaign.budget_display_currency || currency} ${Number(
                      campaign.budget_display
                    ).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}`
                  : campaign?.budget != null
                  ? `${campaign.currency || "NGN"} ${Number(
                      campaign.budget
                    ).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}`
                  : "Not set"
              }
            />

            <Info
              label="Dates"
              value={`${formatDate(
                campaign?.start_date
              )} → ${formatDate(
                campaign?.end_date
              )}`}
            />

            <Info
              label="Impression limit"
              value={
                campaign?.impression_limit ??
                "Unlimited"
              }
            />

            <Info
              label="Click limit"
              value={
                campaign?.click_limit ??
                "Unlimited"
              }
            />

          </div>

        </ReviewSection>


        {/* Creative */}

        <ReviewSection
          title="Creative"
          step={5}
          onEdit={() => onEditStep(5)}
        >

          <p className="text-sm text-gray-500">
            {media.length} creative
            {media.length === 1 ? "" : "s"} attached to this campaign.
          </p>

          {media.length ? (

            <div className="mt-4 space-y-3">

              {media.map((item) => (

                <div
                  key={item.id || item.media_id}
                  className="flex items-center gap-4 rounded-2xl border border-white/10 bg-gray-900/50 p-3"
                >

                  {item.thumbnail_url ? (

                    <img
                      src={item.thumbnail_url}
                      alt=""
                      className="h-14 w-20 shrink-0 rounded-xl object-cover"
                    />

                  ) : (

                    <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-xl bg-white/5 text-xs text-gray-600">
                      {item.media_type || "Media"}
                    </div>

                  )}

                  <div className="min-w-0 flex-1">

                    <p className="truncate text-sm font-bold">
                      {item.name ||
                        item.filename ||
                        item.media_id ||
                        "Advertising creative"}
                    </p>

                    <p className="mt-1 text-xs text-gray-600">
                      {item.media_type || "Media"}

                      {item.size
                        ? ` • ${formatBytes(item.size)}`
                        : ""}
                    </p>

                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                      item.moderation_status === "approved"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : item.moderation_status === "rejected"
                        ? "bg-red-500/10 text-red-400"
                        : "bg-amber-500/10 text-amber-400"
                    }`}
                  >
                    {item.moderation_status ||
                      item.status ||
                      "Pending"}
                  </span>

                </div>

              ))}

            </div>

          ) : (

            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">

              <AlertCircle className="h-5 w-5 shrink-0" />

              <span>
                No creatives are attached to this campaign.
              </span>

            </div>

          )}

        </ReviewSection>


        {/* Incomplete warning */}

        {!canSubmit && (
          <div className="flex gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-300">

            <AlertCircle className="h-5 w-5 shrink-0" />

            <p>
              Complete all required campaign steps before
              paying and submitting.
            </p>

          </div>
        )}


        {/* Payment and Submission */}

        <section className="rounded-3xl border border-indigo-400/20 bg-indigo-500/[0.04] p-6 sm:p-8">
        
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        
            <div>
        
              <h3 className="font-black">
                {paymentConfirmed
                  ? "Payment confirmed"
                  : "Ready to pay?"}
              </h3>
        
              <p className="mt-2 text-sm leading-6 text-gray-500">
                {paymentConfirmed
                  ? "Your payment is verified. Submit your campaign to approve and activate it."
                  : "Pay the campaign budget first. Once payment is verified, you can submit your campaign for activation."}
              </p>
        
              {paymentConfirmed && (
                <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-400">
                  <ShieldCheck className="h-4 w-4" />
                  Payment verified
                </div>
              )}
        
            </div>
        
            {!paymentConfirmed ? (
        
              <button
                type="button"
                onClick={handleSubmitClick}
                disabled={!canSubmit || saving}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-bold disabled:cursor-not-allowed disabled:opacity-40"
              >
        
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
        
                Pay Campaign
        
                <ArrowRight className="h-4 w-4" />
        
              </button>
        
            ) : (
        
              <button
                type="button"
                onClick={onSubmit}
                disabled={!canSubmit || saving}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 font-bold disabled:cursor-not-allowed disabled:opacity-40"
              >
        
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
        
                {saving ? "Activating..." : "Submit & Activate Campaign"}
        
                <ArrowRight className="h-4 w-4" />
        
              </button>
        
            )}
        
          </div>

          {/* Card payment verification feedback */}

          {cardVerificationLoading && (
            <p className="mt-4 text-sm text-indigo-300">
              Verifying your card payment...
            </p>
          )}

          {cardVerificationMessage && (
            <p className="mt-3 text-sm text-indigo-300">
              {cardVerificationMessage}
            </p>
          )}

        </section>

      </div>


      {/* PAYMENT MODAL */}

      {paymentOpen && (
        <PaymentModal
          campaign={campaign}
          request={request}
          currency={currency}
          onClose={() => setPaymentOpen(false)}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </>
  );
}

function PaymentModal({
  campaign,
  request,
  onClose,
  onSuccess,
  currency = "NGN",
}) {
  const [method, setMethod] = useState("card");

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [transfer, setTransfer] = useState(null);

  const [payment, setPayment] = useState(null);

  const paymentCurrency = (
    campaign?.currency ||
    currency ||
    request?.currency ||
    "NGN"
  ).toUpperCase();
  
  const budget = Number(campaign?.budget ?? 0);
  
  const isNGN = paymentCurrency === "NGN";

  const initializePayment = async () => {
    setError("");
    setLoading(true);

    try {
      const endpoint =
        method === "card"
          ? `/api/advertising/requests/${request.id}/payment/card`
          : `/api/advertising/requests/${request.id}/payment/transfer`;

      const response = await advertiserApi.post(endpoint);

      const data = response?.data || response;

      if (!data?.success) {
        throw new Error(
          data?.error ||
          "Unable to initialize payment."
        );
      }

      setPayment(data.payment || null);

      if (method === "card") {
        const checkoutUrl = data.checkout_url;
      
        if (!checkoutUrl) {
          throw new Error(
            "Flutterwave did not return a checkout URL."
          );
        }
      
        let parsedUrl;
      
        try {
          parsedUrl = new URL(checkoutUrl);
        } catch {
          throw new Error(
            "Flutterwave returned an invalid checkout URL."
          );
        }
      
        if (
          parsedUrl.protocol !== "https:" ||
          !(
            parsedUrl.hostname === "flutterwave.com" ||
            parsedUrl.hostname.endsWith(".flutterwave.com")
          )
        ) {
          throw new Error(
            "The payment checkout URL is not trusted."
          );
        }
      
        // Leave the application and open Flutterwave checkout
        // in the current tab.
        window.location.assign(parsedUrl.href);
      
        return;
      }

      if (method === "transfer") {
        if (!data.transfer?.account_number) {
          throw new Error(
            "Transfer account details were not returned."
          );
        }

        setTransfer(data.transfer);
      }

    } catch (err) {
      setError(
        err?.response?.data?.error ||
        err?.message ||
        "Unable to initialize payment."
      );
    } finally {
      setLoading(false);
    }
  };

  const confirmTransfer = async () => {
    if (!payment?.reference) {
      setError("Payment reference is missing.");
      return;
    }
  
    setError("");
    setLoading(true);
  
    try {
      const response = await advertiserApi.post(
        `/api/advertising/requests/${request.id}/payment/verify`,
        {
          tx_ref: payment.reference,
        }
      );
  
      const data = response?.data || response;
  
      // Payment is not confirmed yet.
      // Do not submit the campaign.
      if (
        response?.status === 202 ||
        data?.confirmed === false
      ) {
        setError(
          data?.message ||
          "Your payment has not been confirmed yet. Please wait a little and try again."
        );
  
        return;
      }
  
      // Both conditions must be true.
      if (
        data?.success !== true ||
        data?.confirmed !== true
      ) {
        throw new Error(
          data?.error ||
          data?.message ||
          "Payment could not be confirmed."
        );
      }
  
      // Close payment modal and reveal Submit for Review.
      await onSuccess();
  
    } catch (err) {
      setError(
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        "Payment verification is temporarily unavailable."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6">

      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-[#101114] shadow-2xl sm:max-w-lg sm:rounded-3xl">

        {/* Header */}

        <div className="flex items-center justify-between border-b border-white/10 p-5 sm:p-6">

          <div>

            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
              Secure Payment
            </p>

            <h2 className="mt-1 text-xl font-black">
              Pay campaign budget
            </h2>

          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-xl p-2 text-gray-500 hover:bg-white/5 hover:text-white disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>

        </div>


        <div className="space-y-5 p-5 sm:p-6">

          {/* Amount */}

          <div className="rounded-2xl border border-indigo-400/20 bg-indigo-500/[0.06] p-5">

            <p className="text-xs uppercase tracking-widest text-gray-500">
              Campaign budget
            </p>

            <p className="mt-2 text-3xl font-black">

              {paymentCurrency}{" "}

              {budget.toLocaleString(
                undefined,
                {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }
              )}

            </p>

            <p className="mt-2 text-xs text-gray-500">
              {campaign?.name || "Advertising campaign"}
            </p>

          </div>


          {/* Security */}

          <div className="flex gap-3 rounded-2xl border border-emerald-400/10 bg-emerald-500/[0.04] p-4">

            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />

            <p className="text-xs leading-5 text-gray-500">
              Your payment is processed securely through
              Flutterwave. After payment confirmation, you
              can submit your campaign for advertising review.
            </p>

          </div>


          {/* Payment method */}

          {!transfer && (

            <div>

              <p className="mb-3 text-sm font-black">
                Payment method
              </p>

              <div className="grid gap-3 sm:grid-cols-2">

                {/* Card */}

                <button
                  type="button"
                  onClick={() => {
                    setMethod("card");
                    setError("");
                  }}
                  className={`rounded-2xl border p-4 text-left transition ${
                    method === "card"
                      ? "border-indigo-500 bg-indigo-500/10"
                      : "border-white/10 bg-white/[0.02]"
                  }`}
                >

                  <div className="flex items-center gap-3">

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10">

                      <CreditCard className="h-5 w-5 text-indigo-400" />

                    </div>

                    <div>

                      <p className="text-sm font-black">
                        Card / Online
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        Pay securely online
                      </p>

                    </div>

                  </div>

                </button>


                {/* Transfer */}

                <button
                  type="button"
                  disabled={!isNGN}
                  onClick={() => {
                    setMethod("transfer");
                    setError("");
                  }}
                  className={`rounded-2xl border p-4 text-left transition ${
                    method === "transfer"
                      ? "border-indigo-500 bg-indigo-500/10"
                      : "border-white/10 bg-white/[0.02]"
                  } ${
                    !isNGN
                      ? "cursor-not-allowed opacity-40"
                      : ""
                  }`}
                >

                  <div className="flex items-center gap-3">

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">

                      <ArrowRight className="h-5 w-5 text-emerald-400" />

                    </div>

                    <div>

                      <p className="text-sm font-black">
                        Bank Transfer
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        NGN advertisers only
                      </p>

                    </div>

                  </div>

                </button>

              </div>

            </div>

          )}


          {/* Transfer details */}

          {transfer && (

            <div className="space-y-4">

              <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.04] p-5">

                <div className="flex items-center gap-2">

                  <Check className="h-5 w-5 text-emerald-400" />

                  <p className="font-black text-emerald-300">
                    Transfer account created
                  </p>

                </div>

                <p className="mt-2 text-xs leading-5 text-gray-500">
                  Transfer the exact amount shown below
                  to the account. Your campaign will only
                  be submitted after Flutterwave confirms
                  the payment.
                </p>

              </div>


              <TransferInfo
                label="Bank"
                value={
                  transfer.bank_name ||
                  "Flutterwave"
                }
              />

              {transfer.account_name && (
                <TransferInfo
                  label="Account name"
                  value={transfer.account_name}
                />
              )}
  
              {transfer.note && (
                <TransferInfo
                  label="Payment narration"
                  value={transfer.note}
                />
              )}

              <TransferInfo
                label="Account number"
                value={
                  transfer.account_number ||
                  "—"
                }
                copy
              />

              <TransferInfo
                label="Amount"
                value={`${paymentCurrency} ${budget.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
              />

            </div>

          )}


          {/* Error */}

          {error && (

            <div className="flex gap-3 rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">

              <AlertCircle className="h-5 w-5 shrink-0" />

              <p>
                {error}
              </p>

            </div>

          )}


          {/* Action */}

          {!transfer ? (

            <button
              type="button"
              onClick={initializePayment}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 font-black disabled:cursor-not-allowed disabled:opacity-50"
            >

              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <CreditCard className="h-5 w-5" />
              )}

              {loading
                ? "Preparing payment..."
                : method === "card"
                ? "Continue to Flutterwave"
                : "Create transfer account"}

            </button>

          ) : (

            <button
              type="button"
              onClick={confirmTransfer}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 font-black disabled:cursor-not-allowed disabled:opacity-50"
            >

              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Check className="h-5 w-5" />
              )}

              {loading
                ? "Checking payment..."
                : "I've made the transfer"}

            </button>

          )}


          <p className="text-center text-[11px] leading-5 text-gray-600">
            By continuing, you authorize payment of the
            campaign budget shown above.
          </p>

        </div>

      </div>

    </div>
  );
}

function TransferInfo({
  label,
  value,
  copy = false,
}) {
  const handleCopy = async () => {
    if (!value || value === "—") {
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard may not be available.
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-gray-900/60 p-4">

      <div className="flex items-start justify-between gap-4">

        <div className="min-w-0 flex-1">

          <p className="text-[11px] uppercase tracking-widest text-gray-600">
            {label}
          </p>

          <p className="mt-2 whitespace-normal break-all text-sm font-black leading-6 text-white">
            {value}
          </p>

        </div>

        {copy && (
          <button
            type="button"
            onClick={handleCopy}
            className="shrink-0 rounded-lg bg-white/5 px-3 py-2 text-xs font-bold text-indigo-400"
          >
            Copy
          </button>
        )}

      </div>

    </div>
  );
}

function ReviewSection({
  title,
  step,
  onEdit,
  children,
}) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">

      <div className="flex items-center justify-between gap-4">

        <div className="flex items-center gap-3">

          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/10 text-xs font-black text-indigo-400">
            {step}
          </div>

          <h3 className="text-lg font-black">
            {title}
          </h3>

        </div>

        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-2 text-sm font-bold text-indigo-400"
        >
          <Edit3 className="h-4 w-4" />
          Edit
        </button>

      </div>

      <div className="mt-5">
        {children}
      </div>

    </section>
  );
}


function Info({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-gray-900/50 p-4">

      <p className="text-xs uppercase tracking-widest text-gray-600">
        {label}
      </p>

      <p className="mt-2 text-sm font-bold">
        {value}
      </p>

    </div>
  );
}


function formatBytes(bytes) {
  if (!bytes) {
    return "0 B";
  }

  const units = [
    "B",
    "KB",
    "MB",
    "GB",
  ];

  const index = Math.min(
    Math.floor(
      Math.log(bytes) / Math.log(1024)
    ),
    units.length - 1
  );

  return `${(
    bytes /
    Math.pow(1024, index)
  ).toFixed(
    index === 0 ? 0 : 1
  )} ${units[index]}`;
}


function formatDate(value) {
  if (!value) {
    return "Not set";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString();
}

function formatTargetValue(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "Not specified";
  }

  if (Array.isArray(value)) {
    return value.length
      ? value
          .map((item) =>
            typeof item === "object"
              ? item.name || item.label || item.value || ""
              : String(item)
          )
          .filter(Boolean)
          .join(", ")
      : "Not specified";
  }

  if (typeof value === "object") {
    return (
      value.name ||
      value.label ||
      value.value ||
      "Not specified"
    );
  }

  return String(value);
}
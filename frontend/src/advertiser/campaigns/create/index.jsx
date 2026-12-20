import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Save,
} from "lucide-react";

import Basics from "./Basics";
import Placement from "./Placement";
import Targeting from "./Targeting";
import Budget from "./Budget";
import Creative from "./Creative";
import Review from "./Review";

const STEPS = [
  {
    id: 1,
    title: "Basics",
    description: "Campaign information",
  },
  {
    id: 2,
    title: "Placement",
    description: "Where your ad appears",
  },
  {
    id: 3,
    title: "Targeting",
    description: "Who should see it",
  },
  {
    id: 4,
    title: "Budget",
    description: "Budget and delivery",
  },
  {
    id: 5,
    title: "Creative",
    description: "Upload your ad",
  },
  {
    id: 6,
    title: "Review",
    description: "Check and submit",
  },
];
const ADMIN_STEPS = STEPS.filter(
  (item) => item.id !== 4 && item.id !== 6
);

export default function CampaignCreate({
  mode = "advertiser",
  apiClient,
}) {
  const isAdmin = mode === "admin";
  
  if (!apiClient) {
    throw new Error(
      "CampaignCreate requires an apiClient."
    );
  }
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initializedRef = useRef(false);

  const existingRequestId = searchParams.get("request");
  const selectedPlatform = searchParams.get("platform");
  const selectedPlacement = searchParams.get("placement");
  const selectedFormat = searchParams.get("format");

  const [requestId, setRequestId] = useState(
    existingRequestId ? Number(existingRequestId) : null
  );

  const [campaign, setCampaign] = useState(null);
  const [request, setRequest] = useState(null);
  const [targets, setTargets] = useState([]);
  const [media, setMedia] = useState([]);

  const [step, setStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  
  const isNetworkCampaign =
    campaign?.ad_network &&
    campaign.ad_network !== "custom_html";
  const visibleSteps = isAdmin
    ? ADMIN_STEPS.filter(
        (item) => !(isNetworkCampaign && item.id === 5)
      )
    : STEPS.filter(
        (item) => !(isNetworkCampaign && item.id === 5)
      );

  useEffect(() => {
    if (initializedRef.current) {
      return;
    }
  
    initializedRef.current = true;
  
    initializeCampaign();
  }, []);
  
  const fetchCampaign = async (
    id = requestId,
    options = {}
  ) => {
    if (!id) {
      throw new Error("Campaign request ID is missing.");
    }
  
    const {
      preserveStep = false,
      targetStep = null,
    } = options;
  
    const endpoint = isAdmin
      ? `/api/advertising/admin/requests/${id}/campaign`
      : `/api/advertising/requests/${id}/campaign`;
  
    const response = await apiClient.get(endpoint);
    const data = response.data;
  
    if (!data.success) {
      throw new Error(
        data.message ||
          data.error ||
          "Unable to load campaign."
      );
    }
  
    setRequestId(data.request.id);
    setRequest(data.request);
    setCampaign(data.campaign);
    setTargets(
      Array.isArray(data.targets)
        ? data.targets
        : Array.isArray(data.campaign?.targets)
        ? data.campaign.targets
        : []
    );
    setMedia(data.media || []);
  
    if (preserveStep && targetStep) {
      setStep(targetStep);
    } else {
      const savedStep =
        data.resume?.step ||
        data.campaign.creation_step ||
        1;
  
      const networkCampaign =
        data.campaign?.ad_network &&
        data.campaign.ad_network !== "custom_html";
      
      let restoredStep = savedStep;
      
      if (isAdmin && restoredStep === 4) {
        restoredStep = 5;
      }
      
      if (networkCampaign && restoredStep === 5) {
        restoredStep = isAdmin ? 3 : 6;
      }
      
      setStep(restoredStep);
    }
  
    setCompletedSteps(
      data.resume?.completed_steps ||
        data.campaign.completed_steps ||
        []
    );
  
    return data;
  };
  
  const initializeCampaign = async () => {
    try {
      setLoading(true);
      setError("");
  
      if (existingRequestId) {
        await fetchCampaign(Number(existingRequestId));
        return;
      }
  
      const draftPayload = {
        platform: selectedPlatform || undefined,
        placement: selectedPlacement || undefined,
        ad_format: selectedFormat || undefined,
      };
  
      console.log(
        "[CampaignCreate] Creating draft:",
        draftPayload
      );

      const endpoint = isAdmin
        ? "/api/advertising/admin/requests/draft"
        : "/api/advertising/requests/draft";
  
      const response = await apiClient.post(
        endpoint,
        draftPayload
      );
  
      const data = response.data;

      console.log(
        "[CampaignCreate] Draft response:",
        data
      );
  
      if (!data.success) {
        throw new Error(
          data.message || "Unable to create campaign draft."
        );
      }
  
      setRequestId(data.request.id);
      setRequest(data.request);
      setCampaign(data.campaign);
      setTargets(
        Array.isArray(data.targets)
          ? data.targets
          : Array.isArray(data.campaign?.targets)
          ? data.campaign.targets
          : []
      );
      setMedia(data.media || []);
  
      setStep(data.resume?.step || 1);
  
      setCompletedSteps(
        data.resume?.completed_steps || []
      );
  
      navigate(
        isAdmin
          ? `/admin/advertising/create?request=${data.request.id}`
          : `/advertiser/campaigns/create?request=${data.request.id}`,
        {
          replace: true,
        }
      );
    } catch (err) {
      console.error(err);
  
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load campaign."
      );
    } finally {
      setLoading(false);
    }
  };

  const saveStep = async (stepNumber, values = {}) => {
    if (!requestId) {
      throw new Error("Campaign request ID is missing.");
    }
    
    setSaving(true);
    setError("");
    
    try {
      const endpoint = isAdmin
      ? `/api/advertising/admin/requests/${requestId}/campaign`
      : `/api/advertising/requests/${requestId}/campaign`;
      
      const response = await apiClient.patch(
        endpoint,
        {
          step: stepNumber,
          ...values,
        }
      );
      
      const data = response.data;
      
      if (!data.success) {
        throw new Error(
          data.message || "Unable to save campaign."
        );
      }
      
      // Preserve locally returned data while refreshing.
      if (data.campaign) {
        setCampaign(data.campaign);
      }
      
      if (Array.isArray(data.targets)) {
        setTargets(data.targets);
      } else if (Array.isArray(values.targets)) {
        setTargets(values.targets);
      }
      
      if (data.resume) {
        setCompletedSteps(
          data.resume.completed_steps || []
        );
      }
      
      const refreshedData = await fetchCampaign(
        requestId,
        {
          preserveStep: true,
          targetStep: stepNumber,
        }
      );
      
      return refreshedData;
    
    } catch (err) {
      console.error(err);
      
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Unable to save campaign.";
      
      setError(message);
      
      throw err;
    
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async (values = {}) => {
    const currentStep = step;
  
    const networkCampaign =
      currentStep === 1
        ? values.ad_network &&
          values.ad_network !== "custom_html"
        : isNetworkCampaign;
  
    try {
      setError("");
  
      if (currentStep === 1) {
        if (!values.name?.trim()) {
          setError("Campaign name is required.");
          return;
        }
  
        if (!values.description?.trim()) {
          setError("Campaign description is required.");
          return;
        }
  
        if (networkCampaign) {
          if (!values.html_code?.trim()) {
            setError("Advertising network code is required.");
            return;
          }
        } else if (!values.destination_url?.trim()) {
          setError("Destination URL is required.");
          return;
        }
      }
  
      await saveStep(currentStep, values);
  
      if (isAdmin) {
        if (currentStep === 5) {
          await handleSubmit();
          return;
        }
  
        if (currentStep === 3 && networkCampaign) {
          await handleSubmit();
          return;
        }
  
        const nextAdminStep =
          currentStep === 3 ? 5 : currentStep + 1;
  
        setStep(nextAdminStep);
        return;
      }
  
      if (currentStep === 4 && networkCampaign) {
        setStep(6);
        return;
      }
  
      if (currentStep < 6) {
        setStep(currentStep + 1);
      }
  
    } catch (err) {
      console.error(
        "Unable to continue campaign:",
        err?.response?.data || err
      );
  
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          err?.message ||
          "Unable to save your campaign information."
      );
    }
  };
 
  const handleBack = async () => {
    let targetStep;
  
    if (isAdmin) {
      if (step === 5) {
        targetStep = 3;
      } else if (step === 3) {
        targetStep = 2;
      } else if (step === 2) {
        targetStep = 1;
      } else {
        navigate("/admin/campaigns");
        return;
      }
    } else {
      if (step <= 1) {
        navigate("/advertiser/campaigns");
        return;
      }
    
      if (isNetworkCampaign && step === 6) {
        targetStep = 4;
      } else {
        targetStep = step - 1;
      }
    }
  
    try {
      setError("");
      setSaving(true);
  
      await fetchCampaign(requestId, {
        preserveStep: true,
        targetStep,
      });
    } catch (err) {
      console.error("Unable to reload campaign:", err);
  
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Unable to reload campaign."
      );
    } finally {
      setSaving(false);
    }
  };
  
  const handleRemovePlacement = async (target) => {
    const currentTargets = targets || [];
  
    const nextTargets = currentTargets.filter(
      (item) =>
        !(
          item.platform === target.platform &&
          item.placement === target.placement
        )
    );
  
    if (!nextTargets.length) {
      setError(
        "At least one advertising placement is required."
      );
      return;
    }
  
    try {
      setError("");
      setSaving(true);
  
      const endpoint = isAdmin
        ? `/api/advertising/admin/requests/${requestId}/campaign`
        : `/api/advertising/requests/${requestId}/campaign`;
  
      const response = await apiClient.patch(
        endpoint,
        {
          step: 2,
          targets: nextTargets.map((item) => ({
            platform: item.platform,
            placement: item.placement,
          })),
        }
      );
  
      const data = response.data;
  
      if (!data.success) {
        throw new Error(
          data.message ||
            data.error ||
            "Unable to remove placement."
        );
      }
  
      setCampaign(data.campaign);
  
      // Use backend targets if returned.
      // Otherwise keep the locally calculated list.
      setTargets(
        Array.isArray(data.targets)
          ? data.targets
          : nextTargets
      );
  
      // IMPORTANT:
      // We are still visually on Step 5.
      setStep(5);
  
      if (data.resume?.completed_steps) {
        setCompletedSteps(
          data.resume.completed_steps
        );
      }
  
    } catch (error) {
      console.error(
        "Unable to remove placement:",
        error
      );
  
      setError(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          error?.message ||
          "Unable to remove placement."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStepClick = async (targetStep) => {
    if (targetStep === step) {
      return;
    }
  
    if (targetStep > step) {
      return;
    }
  
    try {
      setError("");
      setSaving(true);
  
      await fetchCampaign(requestId, {
        preserveStep: true,
        targetStep,
      });
    } catch (err) {
      console.error(err);
  
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load campaign step."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    if (!requestId) {
      setError("Campaign request ID is missing.");
      return;
    }
  
    setSaving(true);
    setError("");
  
    try {
      const endpoint = isAdmin
        ? `/api/advertising/admin/requests/${requestId}/campaign/submit`
        : `/api/advertising/requests/${requestId}/campaign/submit`;
  
      const response = await apiClient.post(endpoint);
      const data = response.data;
  
      if (!data.success) {
        throw new Error(
          data.message ||
            data.error ||
            "Unable to submit campaign."
        );
      }
  
      if (isAdmin) {
        navigate("/admin/campaigns", {
          replace: true,
          state: {
            submitted: true,
            requestId,
          },
        });
      } else {
        navigate(
          `/advertiser/campaigns/${requestId}/edit`,
          {
            replace: true,
            state: {
              submitted: true,
            },
          }
        );
      }
    } catch (err) {
      console.error("Unable to submit campaign:", err);
  
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Unable to submit campaign."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main
        className={`flex min-h-screen items-center justify-center text-white ${
          isAdmin ? "bg-[#080b12]" : "bg-gray-900"
        }`}
      >
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-indigo-400" />

          <p className="mt-4 text-sm text-gray-500">
            Loading campaign...
          </p>
        </div>
      </main>
    );
  }

  if (!campaign || !request) {
    return (
      <main
        className={`flex min-h-screen items-center justify-center text-white px-6 py-12 ${
          isAdmin ? "bg-[#080b12]" : "bg-gray-900"
        }`}
      >
        <div className="mx-auto max-w-xl">
          <div className="rounded-3xl border border-red-400/20 bg-red-400/5 p-6">
            <h1 className="text-xl font-black">
              Campaign unavailable
            </h1>

            <p className="mt-3 text-sm leading-6 text-red-300">
              {error || "Unable to load this campaign."}
            </p>

            <button
              type="button"
              onClick={() =>
                navigate("/advert")
              }
              className="mt-6 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold"
            >
              Back to Campaigns
            </button>
          </div>
        </div>
      </main>
    );
  }

  const currentStep = STEPS.find(
    (item) => item.id === step
  );

  return (
    <main
      className={`min-h-screen items-center justify-center text-white sm:px-6 px-4 py-8 sm:py-12 ${
        isAdmin ? "bg-[#080b12]" : "bg-gray-900"
      }`}
    >
      <div className="mx-auto max-w-7xl">

        {/* Header */}

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <button
              type="button"
              onClick={() =>
                navigate(
                  isAdmin ? "/admin/campaigns" : "/advertiser/campaigns"
                )
              }
              className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Campaigns
            </button>

            <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
              Campaign Builder
            </p>

            <h1 className="mt-2 text-3xl font-black sm:text-4xl">
              {currentStep?.title}
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              {currentStep?.description}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 text-sm">
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 text-emerald-400" />
                Saved
              </>
            )}
          </div>
        </div>

        {/* Progress */}

        <div className="mt-8 overflow-x-auto pb-2">
          <div className="flex min-w-[700px] items-center">
            {visibleSteps.map((item, index) => {
              const active = item.id === step;
            
              const completed =
                completedSteps.includes(item.id) ||
                item.id < step;
            
              const clickable =
                !active &&
                item.id < step &&
                completed;
            
              return (
                <div
                  key={item.id}
                  className="flex flex-1 items-center"
                >
                  <button
                    type="button"
                    disabled={!clickable && !active}
                    onClick={() => handleStepClick(item.id)}
                    className="flex items-center gap-3 disabled:cursor-default"
                  >
                    <span
                      className={[
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-black transition",
                        active
                          ? "border-indigo-500 bg-indigo-600 text-white"
                          : completed
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                          : "border-white/10 bg-white/[0.03] text-gray-600",
                      ].join(" ")}
                    >
                      {active ? (
                        item.id
                      ) : completed ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        item.id
                      )}
                    </span>
            
                    <span className="hidden text-left lg:block">
                      <span
                        className={[
                          "block text-xs font-bold",
                          active
                            ? "text-white"
                            : completed
                            ? "text-emerald-400"
                            : "text-gray-500",
                        ].join(" ")}
                      >
                        {item.title}
                      </span>
            
                      <span className="mt-0.5 block text-[11px] text-gray-600">
                        {item.description}
                      </span>
                    </span>
                  </button>
            
                  {index < visibleSteps.length - 1 && (
                    <div
                      className={[
                        "mx-3 h-px flex-1 transition",
                        completed
                          ? "bg-emerald-500/40"
                          : "bg-white/10",
                      ].join(" ")}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Error */}

        {error && (
          <div className="mt-6 rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {/* Step */}

        <div className="mt-8">
          {step === 1 && (
            <Basics
              mode={mode}
              campaign={campaign}
              request={request}
              onNext={handleNext}
            />
          )}

          {step === 2 && (
            <Placement
              campaign={campaign}
              format={campaign?.format || ""}
              onNext={handleNext}
            />
          )}

          {step === 3 && (
            <Targeting
              campaign={campaign}
              onNext={handleNext}
            />
          )}

          {!isAdmin && step === 4 && (
            <Budget
              campaign={campaign}
              onNext={handleNext}
            />
          )}

          {step === 5 && !isNetworkCampaign && (
            <Creative
              mode={mode}
              apiClient={apiClient}
              campaign={campaign}
              request={request}
              onNext={handleNext}
              targets={targets}
              onRemovePlacement={handleRemovePlacement}
            />
          )}

          {!isAdmin && step === 6 && (
            <Review
              campaign={campaign}
              request={request}
              completedSteps={completedSteps}
              onEditStep={setStep}
              onSubmit={handleSubmit}
              saving={saving}
              targets={targets}
              media={media}
              targeting={
                campaign?.targeting ||
                campaign?.targeting_settings ||
                campaign?.audience ||
                {}
              }
              currency={campaign?.currency || "NGN"}
            />
          )}
        </div>

        {/* Navigation */}

        {step > 1 && (
          <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-6">
            <button
              type="button"
              onClick={handleBack}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-gray-400 hover:bg-white/5 hover:text-white disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
        
            <div className="text-xs text-gray-600">
              Step {visibleSteps.findIndex((item) => item.id === step) + 1} of {visibleSteps.length}
            </div>
          </div>
        )}

      </div>
    </main>
  );
}
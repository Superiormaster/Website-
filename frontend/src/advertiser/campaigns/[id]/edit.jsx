import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Loader2,
} from "lucide-react";
import {
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import advertiserApi from "../../../services/advertiserApi";

export default function CampaignEditPage({
  mode = "advertiser",
  apiClient = advertiserApi,
}) {
  const { id } = useParams();
  const isAdmin = mode === "admin";
  const navigate = useNavigate();
  const location = useLocation();

  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const submitted =
    location.state?.submitted === true;

  useEffect(() => {
    loadCampaign();
  }, [id]);

  const loadCampaign = async () => {
    try {
      setLoading(true);

      const response = await apiClient.get(
        isAdmin
          ? `/api/advertising/admin/requests/${id}/campaign`
          : `/api/advertising/requests/${id}/campaign`
      );

      const data = response.data;

      if (!data.success) {
        throw new Error(
          data.message ||
            "Unable to load campaign."
        );
      }

      setCampaign(data.campaign);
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
  
  useEffect(() => {
    if (campaign?.status === "draft") {
      navigate(
        isAdmin
          ? `/admin/advertising/create?request=${campaign.request_id}`
          : `/advertiser/campaigns/create?request=${campaign.request_id}`,
        { replace: true }
      );
    }
  }, [campaign, isAdmin, navigate]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-900 text-white">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </main>
    );
  }

  if (!campaign) {
    return (
      <main className="min-h-screen bg-gray-900 px-6 py-12 text-white">
        <div className="mx-auto max-w-xl">
          <p className="text-red-300">{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-900 px-6 py-10 text-white">
      <div className="mx-auto max-w-5xl">

        <button
          type="button"
          onClick={() =>
            navigate("/advertiser/campaigns")
          }
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Campaigns
        </button>

        {submitted && (
          <div className="mt-8 rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-5 text-emerald-300">
            Campaign submitted successfully for
            advertising review.
          </div>
        )}

        <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.03] p-8">

          <p className="text-xs font-bold uppercase tracking-widest text-indigo-400">
            Campaign
          </p>

          <h1 className="mt-2 text-3xl font-black">
            {campaign.name}
          </h1>

          <p className="mt-3 text-sm text-gray-500">
            Status:{" "}
            <span className="font-bold text-white">
              {campaign.status}
            </span>
          </p>

        </div>

      </div>
    </main>
  );
}
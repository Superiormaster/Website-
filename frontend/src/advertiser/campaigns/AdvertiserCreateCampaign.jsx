import advertiserApi from "../../services/advertiserApi";
import CampaignCreate from "../../advertiser/campaigns/create";

export default function AdvertiserCreateCampaign() {
  return (
    <CampaignCreate
      mode="advertiser"
      apiClient={advertiserApi}
    />
  );
}
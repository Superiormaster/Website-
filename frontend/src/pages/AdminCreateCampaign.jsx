import api from "./../services/api";
import CampaignCreate from "../advertiser/campaigns/create";

export default function AdminCreateCampaign() {
  return (
    <CampaignCreate
      mode="admin"
      apiClient={api}
    />
  );
}
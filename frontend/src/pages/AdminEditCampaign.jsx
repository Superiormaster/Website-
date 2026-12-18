import api from "./../services/api";
import CampaignEditPage from "../advertiser/campaigns/[id]/edit";

export default function AdminEditCampaign() {
  return (
    <CampaignEditPage
      mode="admin"
      apiClient={api}
    />
  );
}
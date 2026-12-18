import { Navigate } from "react-router-dom";
import { useAdvertiser } from "../../context/AdvertiserContext";
import AdvertiserDashboard from "../../components/section/advertising/AdvertiserDashboard";
import LoadingScreen from "../../components/LoadingScreen";

export default function AdvertiserDashboardGate() {
  const { user, loading } = useAdvertiser();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-900 text-gray-400">
        <div className="text-sm font-medium">
          Loading dashboard...
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const profileComplete =
    Boolean(user.company_name?.trim()) &&
    Boolean(user.contact_name?.trim());

  if (!profileComplete) {
    return (
      <Navigate
        to="/advertiser/company"
        replace
      />
    );
  }

  return <AdvertiserDashboard />;
}
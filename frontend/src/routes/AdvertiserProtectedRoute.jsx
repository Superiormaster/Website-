import {
  Navigate,
  useLocation,
} from "react-router-dom";

import {
  useAdvertiser,
} from "../context/AdvertiserContext";

export default function AdvertiserProtectedRoute({
  children,
}) {
  const location =
    useLocation();

  const {
    advertiser,
    loading,
  } = useAdvertiser();


  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-900 text-gray-400">
        <div className="text-sm font-medium">
          Loading...
        </div>
      </div>
    );
  }


  if (!advertiser) {
    return (
      <Navigate
        to="/advertiser/login"
        replace
        state={{
          from: location,
        }}
      />
    );
  }


  return children;
}
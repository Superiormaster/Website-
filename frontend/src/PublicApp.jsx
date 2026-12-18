import { Routes, Route, useLocation } from "react-router-dom";
import { useState } from "react";

import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import ScrollToTop from "./components/ScrollToTop";

import Guidelines from "./components/section/Guidelines";
import TribeSafety from "./components/section/TribeSafety";
import DeleteAccount from "./components/section/DeleteAccount";
import SEO from "./components/SEO";

import { AdvertiserProvider } from "./context/AdvertiserContext";
import AdvertiserProtectedRoute from "./routes/AdvertiserProtectedRoute";
import AdvertiserCreateCampaign from "./advertiser/campaigns/AdvertiserCreateCampaign";
import CampaignEditPage from "./advertiser/campaigns/[id]/edit";
import CampaignIdPage from "./advertiser/campaigns/[id]";

import CompanySetup from "./components/section/advertising/CompanySetup";
import AdvertiserDashboardGate from "./pages/advertiser/Dashboard";
import AdvertiserLogin from "./pages/advertiser/Login";
import AdvertiserRegister from "./pages/advertiser/Register";
import AdvertiserForgotPassword from "./pages/advertiser/ForgotPassword";
import AdvertiserResetPassword from "./pages/advertiser/ResetPassword";
import AdvertiserVerifyEmail from "./pages/advertiser/VerifyEmail";
import Campaigns from "./components/section/advertising/Campaigns";
import Payments from "./components/section/advertising/Payments";
import Media from "./components/section/advertising/Media";
import Analytics from "./components/section/advertising/Analytics";

import Home from "./components/Hero";
import About from "./components/section/About";
import Platforms from "./components/section/Platforms";
import Tribe from "./components/section/Tribe";
import Advert from "./components/section/Advert";
import Terms from "./components/section/Terms";
import Privacy from "./components/section/Privacy";
import Contact from "./components/section/Contact";

import SuperiorNewsAds from "./components/section/advertising/SuperiorNewsAds";
import CrossPlatformAds from "./components/section/advertising/CrossPlatformAds";
import TribeAds from "./components/section/advertising/TribeAds";
import AdvertisingPackages from "./components/section/advertising/AdvertisingPackages";

import PostBoostSetup from "./components/section/advertising/PostBoostSetup";
import PostBoostManager from "./components/section/advertising/PostBoostManager";
import PostBoostCreate from "./components/section/advertising/BoostPostCreate";
import BoostPostReview from "./components/section/advertising/BoostPostReview";
import BoostPostPayment from "./components/section/advertising/BoostPostPayment";
import BoostPostPaymentSuccess from "./components/section/advertising/BoostPostPaymentSuccess";

function PublicApp() {
  const [open, setOpen] = useState(false);

  const location = useLocation();

  // Tribe has its own header and footer.
  const isTribePage = location.pathname === "/tribe";

  // Advertiser authentication pages don't need the normal company navbar/footer.
  const isAdvertiserPage =
    location.pathname.startsWith("/advertiser");

  return (
    <AdvertiserProvider>
      <SEO />
      <ScrollToTop />

      <div className="min-h-screen w-full overflow-hidden bg-gray-900 text-gray-100">

        {/* Global Navbar */}
        {!isTribePage && !isAdvertiserPage && (
          <Navbar
            open={open}
            setOpen={setOpen}
          />
        )}

        <main>
          <Routes>

            {/* =========================
                PUBLIC WEBSITE
            ========================== */}

            <Route
              path="/"
              element={<Home />}
            />

            <Route
              path="/about"
              element={<About />}
            />

            <Route
              path="/platforms"
              element={<Platforms />}
            />

            <Route
              path="/tribe"
              element={<Tribe />}
            />

            <Route
              path="/advert"
              element={
                <AdvertiserProtectedRoute>
                  <Advert />
                </AdvertiserProtectedRoute>
              }
            />

            <Route
              path="/privacy"
              element={<Privacy />}
            />

            <Route
              path="/terms"
              element={<Terms />}
            />
  
            <Route
              path="/guidelines"
              element={<Guidelines />}
            />

            <Route
              path="/tribe-safety"
              element={<TribeSafety />}
            />

            <Route
              path="/delete-account"
              element={<DeleteAccount />}
            />

            {/* =========================
                ADVERTISING INFORMATION
            ========================== */}

            <Route
              path="/advertise/superior-news"
              element={
                <AdvertiserProtectedRoute>
                  <SuperiorNewsAds />
                </AdvertiserProtectedRoute>
              }
            />

            <Route
              path="/advertise/tribe"
              element={
                <AdvertiserProtectedRoute>
                  <TribeAds />
                </AdvertiserProtectedRoute>
              }
            />

            <Route
              path="/advertise/cross-platform"
              element={
                <AdvertiserProtectedRoute>
                  <CrossPlatformAds />
                </AdvertiserProtectedRoute>
              }
            />

            <Route
              path="/advertise/packages"
              element={
                <AdvertiserProtectedRoute>
                  <AdvertisingPackages />
                </AdvertiserProtectedRoute>
              }
            />

            <Route
              path="/advertise/request"
              element={
                <AdvertiserProtectedRoute>
                  <AdvertiserCreateCampaign />
                </AdvertiserProtectedRoute>
              }
            />
  
            <Route
              path="/advertiser/campaigns/:id"
              element={
                <AdvertiserProtectedRoute>
                  <CampaignIdPage />
                </AdvertiserProtectedRoute>
              }
            />
  
            <Route
              path="/advertiser/campaigns/create"
              element={
                <AdvertiserProtectedRoute>
                  <AdvertiserCreateCampaign />
                </AdvertiserProtectedRoute>
              }
            />
  
            <Route
              path="/advertiser/campaigns/:id/edit"
              element={
                <AdvertiserProtectedRoute>
                  <CampaignEditPage />
                </AdvertiserProtectedRoute>
              }
            />
  
            <Route
              path="/advertiser/dashboard"
              element={
                <AdvertiserProtectedRoute>
                  <AdvertiserDashboardGate />
                </AdvertiserProtectedRoute>
              }
            />
  
            <Route
              path="/advertiser/company"
              element={
                <AdvertiserProtectedRoute>
                  <CompanySetup />
                </AdvertiserProtectedRoute>
              }
            />
  
            <Route
              path="/advertiser/campaigns"
              element={
                <AdvertiserProtectedRoute>
                  <Campaigns />
                </AdvertiserProtectedRoute>
              }
            />
            
            <Route
              path="/advertiser/payments"
              element={
                <AdvertiserProtectedRoute>
                  <Payments />
                </AdvertiserProtectedRoute>
              }
            />
            
            <Route
              path="/advertiser/media"
              element={
                <AdvertiserProtectedRoute>
                  <Media />
                </AdvertiserProtectedRoute>
              }
            />
            
            <Route
              path="/advertiser/analytics"
              element={
                <AdvertiserProtectedRoute>
                  <Analytics />
                </AdvertiserProtectedRoute>
              }
            />

            {/* =========================
                TRIBE BOOST
            ========================== */}

            <Route
              path="/advertising/boost"
              element={<PostBoostManager />}
            />

            <Route
              path="/advertising/boost/review"
              element={<BoostPostReview />}
            />

            <Route
              path="/advertising/boost-setup"
              element={<PostBoostSetup />}
            />

            <Route
              path="/advertising/boost/create"
              element={<PostBoostCreate />}
            />

            <Route
              path="/advertising/boost/payment"
              element={<BoostPostPayment />}
            />
  
            <Route
              path="/advertising/boost/payment/success"
              element={<BoostPostPaymentSuccess />}
            />

            {/* =========================
                CONTACT
            ========================== */}

            <Route
              path="/contact"
              element={<Contact />}
            />

            {/* =========================
                ADVERTISER AUTH
            ========================== */}

            <Route
              path="/advertiser/login"
              element={<AdvertiserLogin />}
            />

            <Route
              path="/advertiser/register"
              element={<AdvertiserRegister />}
            />

            <Route
              path="/advertiser/forgot-password"
              element={<AdvertiserForgotPassword />}
            />

            <Route
              path="/advertiser/reset-password/:token"
              element={<AdvertiserResetPassword />}
            />

            <Route
              path="/advertiser/verify-email"
              element={<AdvertiserVerifyEmail />}
            />

            <Route
              path="/advertiser/verify-email/:token"
              element={<AdvertiserVerifyEmail />}
            />

          </Routes>
        </main>

        {/* Global Footer */}
        {!isTribePage && !isAdvertiserPage && (
          <Footer />
        )}

      </div>
    </AdvertiserProvider>
  );
}

export default PublicApp;
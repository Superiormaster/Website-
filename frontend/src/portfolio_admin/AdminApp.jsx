import { Routes, Route, Navigate } from "react-router-dom";

import Login from "../pages/Login";
import Dashboard from "../pages/Dashboard";
import Messages from "../pages/Messages";
import Settings from "../pages/Settings";

import ProtectedRoute from "./ProtectedRoute";
import { UserProvider } from "./UserContext";

import AdminCreateCampaign from "../pages/AdminCreateCampaign";
import AdminEditCampaign from "../pages/AdminEditCampaign";
import SuperiorNewsAdmin from "../pages/SuperiorNewsAdmin";
import TribeAdmin from "../pages/TribeAdmin";

import AdvertisingAdmin from "../pages/AdvertisingAdmin";
import CampaignsAdmin from "../pages/CampaignsAdmin";

import UsersAdmin from "../pages/UsersAdmin";

import DeletedItems from "../pages/DeletedItems";

export default function AdminApp() {
  return (
    <UserProvider>
      <div className="min-h-screen w-full overflow-hidden bg-[#080b11] text-gray-100">

        <Routes>

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/advertising/create"
            element={
              <ProtectedRoute>
                <AdminCreateCampaign />
              </ProtectedRoute>
            }
          />
  
          <Route
            path="/advertising/edit/:id"
            element={
              <ProtectedRoute>
                <AdminEditCampaign />
              </ProtectedRoute>
            }
          />

          <Route
            path="/superior-news"
            element={
              <ProtectedRoute>
                <SuperiorNewsAdmin />
              </ProtectedRoute>
            }
          />

          <Route
            path="/tribe"
            element={
              <ProtectedRoute>
                <TribeAdmin />
              </ProtectedRoute>
            }
          />

          <Route
            path="/advertising"
            element={
              <ProtectedRoute>
                <AdvertisingAdmin />
              </ProtectedRoute>
            }
          />

          <Route
            path="/campaigns"
            element={
              <ProtectedRoute>
                <CampaignsAdmin />
              </ProtectedRoute>
            }
          />


          <Route
            path="/messages"
            element={
              <ProtectedRoute>
                <Messages />
              </ProtectedRoute>
            }
          />

          <Route
            path="/users"
            element={
              <ProtectedRoute>
                <UsersAdmin />
              </ProtectedRoute>
            }
          />

          <Route
            path="/settings"
            element={
              <ProtectedRoute roles={["admin"]}>
                <Settings />
              </ProtectedRoute>
            }
          />

          <Route
            path="/trash"
            element={
              <ProtectedRoute>
                <DeletedItems />
              </ProtectedRoute>
            }
          />

          <Route
            path="*"
            element={
              <Navigate
                to="/admin"
                replace
              />
            }
          />

        </Routes>

      </div>
    </UserProvider>
  );
}
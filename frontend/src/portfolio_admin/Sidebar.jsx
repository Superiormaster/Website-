import { useContext, useState } from "react";
import { NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Newspaper,
  Users,
  Megaphone,
  MessageSquare,
  BarChart3,
  Settings,
  ShieldCheck,
  ChevronDown,
  LogOut,
  X,
  ExternalLink,
  Building2,
  Globe,
} from "lucide-react";

import { logout } from "../utils/auth";
import { canAccess } from "@/utils/canAccess";
import { UserContext } from "@/portfolio_admin/UserContext";

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useContext(UserContext);

  const [openSections, setOpenSections] = useState({
    content: true,
    advertising: true,
    management: false,
  });

  const toggleSection = (section) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const mainLinks = [
    {
      name: "Dashboard",
      path: "/admin",
      icon: LayoutDashboard,
      end: true,
    },
  ];

  const contentLinks = [
    {
      name: "Superior News",
      path: "/admin/superior-news",
      icon: Newspaper,
    },
    {
      name: "Tribe",
      path: "/admin/tribe",
      icon: Globe,
    },
  ];

  const advertisingLinks = [
    {
      name: "Advertising Requests",
      path: "/admin/advertising",
      icon: Megaphone,
    },
    {
      name: "Campaigns",
      path: "/admin/campaigns",
      icon: BarChart3,
    },
  ];

  const managementLinks = [
    {
      name: "Messages",
      path: "/admin/messages",
      icon: MessageSquare,
    },
    {
      name: "Users",
      path: "/admin/users",
      icon: Users,
    },
  ];

  const linkClass = ({ isActive }) =>
    `
      group flex items-center gap-3 w-full px-3.5 py-3 rounded-xl
      text-sm font-medium transition-all duration-200
      ${
        isActive
          ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20"
          : "text-gray-400 hover:text-white hover:bg-white/[0.06]"
      }
    `;

  const sectionButtonClass = `
    flex items-center justify-between w-full px-3 py-2
    text-[11px] font-semibold uppercase tracking-wider
    text-gray-500 hover:text-gray-300 transition
  `;

  const renderLinks = (links) => (
    <div className="mt-1 space-y-1">
      {links.map(({ name, path, icon: Icon, end }) => (
        <NavLink
          key={path}
          to={path}
          end={end}
          onClick={onClose}
          className={linkClass}
        >
          <Icon size={18} strokeWidth={1.8} />

          <span className="truncate">{name}</span>
        </NavLink>
      ))}
    </div>
  );

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{
          x: isOpen ? 0 : undefined,
        }}
        className={`
          fixed lg:sticky
          top-0 left-0
          z-50 lg:z-30
          flex flex-col
          w-[280px]
          h-screen
          bg-[#0b0d12]
          border-r border-white/[0.07]
          text-white
          transition-transform duration-300
          ${
            isOpen
              ? "translate-x-0"
              : "-translate-x-full lg:translate-x-0"
          }
        `}
      >
        {/* =========================================================
            BRAND
        ========================================================= */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/[0.07]">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/20">
              <Building2 size={21} />
            </div>

            <div className="min-w-0">
              <h1 className="text-sm font-bold tracking-wide truncate">
                Superior Master
              </h1>

              <p className="text-[11px] text-gray-500 mt-0.5">
                Admin Console
              </p>
            </div>
          </div>

          {/* Mobile close */}
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/[0.06]"
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        {/* =========================================================
            ADMIN PROFILE
        ========================================================= */}
        <div className="px-4 pt-5">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.035] border border-white/[0.06]">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-500/20">
              <ShieldCheck
                size={19}
                className="text-indigo-400"
              />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {user?.username || user?.email || "Administrator"}
              </p>

              <p className="text-[11px] text-gray-500 mt-0.5">
                {user?.is_superuser ? "Super Administrator" : "Administrator"}
              </p>
            </div>
          </div>
        </div>

        {/* =========================================================
            NAVIGATION
        ========================================================= */}
        <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-5 scrollbar-thin scrollbar-thumb-white/10">
          {/* Main */}
          <div>
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-600">
              Overview
            </p>

            {renderLinks(mainLinks)}
          </div>

          {/* Content */}
          <div>
            <button
              type="button"
              onClick={() => toggleSection("content")}
              className={sectionButtonClass}
            >
              <span>Platforms</span>

              <ChevronDown
                size={15}
                className={`transition-transform ${
                  openSections.content ? "rotate-180" : ""
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {openSections.content && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  {renderLinks(contentLinks)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Advertising */}
          <div>
            <button
              type="button"
              onClick={() => toggleSection("advertising")}
              className={sectionButtonClass}
            >
              <span>Advertising</span>

              <ChevronDown
                size={15}
                className={`transition-transform ${
                  openSections.advertising ? "rotate-180" : ""
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {openSections.advertising && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  {renderLinks(advertisingLinks)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Management */}
          <div>
            <button
              type="button"
              onClick={() => toggleSection("management")}
              className={sectionButtonClass}
            >
              <span>Management</span>

              <ChevronDown
                size={15}
                className={`transition-transform ${
                  openSections.management ? "rotate-180" : ""
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {openSections.management && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  {renderLinks(managementLinks)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Settings */}
          {canAccess(user, ["admin"]) && (
            <div>
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-600">
                System
              </p>

              <NavLink
                to="/admin/settings"
                onClick={onClose}
                className={linkClass}
              >
                <Settings size={18} strokeWidth={1.8} />
                <span>Settings</span>
              </NavLink>
            </div>
          )}
        </nav>

        {/* =========================================================
            FOOTER
        ========================================================= */}
        <div className="p-4 border-t border-white/[0.07] space-y-2">
          {/* Website shortcut */}
          <NavLink
            to="/"
            className="flex items-center gap-3 w-full px-3.5 py-3 rounded-xl text-sm text-gray-400 hover:text-white hover:bg-white/[0.06] transition"
          >
            <ExternalLink size={17} />
            <span>View Website</span>
          </NavLink>

          {/* Logout */}
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-3 w-full px-3.5 py-3 rounded-xl text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/[0.08] transition"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </motion.aside>
    </>
  );
}
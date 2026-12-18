// src/components/Navbar.jsx

import { useState, useEffect, useRef, useContext } from "react";
import { motion } from "framer-motion";
import { head } from "../assets";
import { Link, useLocation } from "react-router-dom";

import { AdvertiserContext } from "../context/AdvertiserContext";

export default function Navbar({ open, setOpen }) {
  const [showNav, setShowNav] = useState(false);
  const navbarRef = useRef(null);
  const location = useLocation();

  const { advertiser, loading } = useContext(AdvertiserContext);

  const isLoggedIn = !loading && !!advertiser;

  // Close menu
  const closeMenu = () => {
    setOpen(false);
  };

  // Prevent background scrolling when mobile menu is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Change navbar when scrolling
  useEffect(() => {
    const handleScroll = () => {
      setShowNav(window.scrollY > 50);
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Close when clicking outside the navbar/menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!open) return;

      if (
        navbarRef.current &&
        !navbarRef.current.contains(event.target)
      ) {
        closeMenu();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, [open]);

  // Close when route changes
  useEffect(() => {
    closeMenu();
  }, [location.pathname]);

  const navigation = [
    {
      name: "Home",
      path: "/",
    },
    {
      name: "About Us",
      path: "/about",
    },
    {
      name: "Platforms",
      path: "/platforms",
    },
    {
      name: "Contact",
      path: "/contact",
    },

    // Only visible to logged-in advertisers
    ...(isLoggedIn
      ? [
          {
            name: "Dashboard",
            path: "/advertiser/dashboard",
          },
          {
            name: "Settings",
            path: "/advertiser/company",
          },
        ]
      : []),
  ];
 {/* {
      name: "Advertise with us",
      path: "/advert",
    },*/}

  return (
    <>
      {/* Background overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden"
          onMouseDown={closeMenu}
          aria-hidden="true"
        />
      )}

      {/* Navbar */}
      <nav
        ref={navbarRef}
        className={`
          ${
            showNav
              ? "fixed top-0 left-0 right-0 shadow-xl border-b border-white/10"
              : "relative"
          }
          w-full z-50
          bg-gray-900/95 backdrop-blur-md
          text-white
          transition-all duration-300
        `}
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">

          {/* Brand */}
          <Link
            to="/"
            onClick={closeMenu}
            className="flex items-center gap-3"
          >
            <img
              src={head}
              alt="Superior Master Int'l"
              className="w-[65px] sm:w-[75px] object-contain"
            />

            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="leading-tight"
            >
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                Superior Master
              </h1>

              <span className="text-xs sm:text-sm text-cyan-400 font-medium">
                Int'l
              </span>
            </motion.div>
          </Link>

          {/* Desktop Navigation */}
          <ul className="hidden md:flex items-center gap-8 list-none">
            {navigation.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`
                    relative font-medium transition-colors duration-300
                    ${
                      location.pathname === item.path
                        ? "text-cyan-400"
                        : "text-gray-300 hover:text-white"
                    }
                  `}
                >
                  {item.name}

                  {location.pathname === item.path && (
                    <motion.span
                      layoutId="navbar-active"
                      className="absolute -bottom-2 left-0 right-0 h-0.5 bg-cyan-400 rounded-full"
                    />
                  )}
                </Link>
              </li>
            ))}
          </ul>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => {
              setOpen(!open);
            }}
            className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 transition"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            <span className="text-2xl leading-none">
              {open ? "×" : "☰"}
            </span>
          </button>
        </div>

        {/* Mobile Navigation */}
        {open && (
          <div className="md:hidden absolute top-full left-0 right-0 bg-gray-900 border-t border-white/10 shadow-2xl">

            <ul className="px-6 py-5 space-y-2 list-none">
              {navigation.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={closeMenu}
                    className={`
                      flex items-center px-4 py-3 rounded-xl
                      font-semibold text-lg
                      transition-all duration-200
                      ${
                        location.pathname === item.path
                          ? "bg-blue-500/10 text-cyan-400"
                          : "text-gray-300 hover:bg-white/5 hover:text-white"
                      }
                    `}
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>

            {/* Mobile Company Label */}
            <div className="px-10 pb-6 pt-2">
              <p className="text-xs text-gray-500 tracking-wider uppercase">
                Superior Master Int'l
              </p>
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
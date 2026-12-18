// src/components/Footer.jsx

import {
  FaFacebook,
  FaTwitter,
  FaInstagram,
  FaYoutube,
  FaLinkedin,
  FaEnvelope,
} from "react-icons/fa";

import { Link } from "react-router-dom";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-gray-300">

      <div className="max-w-7xl mx-auto px-6 py-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-10">

        {/* Brand */}
        <div>
          <h2 className="text-2xl font-bold text-white">
            Superior Master <span className="text-cyan-400">Int'l</span>
          </h2>

          <p className="text-sm leading-relaxed mt-4 text-gray-400">
            Superior Master International is a digital company building
            and operating platforms that inform, connect, and empower people.
          </p>

          <p className="text-sm mt-4 text-gray-500">
            Building digital products with purpose.
          </p>
        </div>

        {/* Our Platforms */}
        <div>
          <h3 className="text-white font-semibold mb-4">
            Our Platforms
          </h3>

          <ul className="space-y-3 text-sm">

            <li>
              <a
                href="https://superiornews.app"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-cyan-400 transition"
              >
                Superior News
              </a>
            </li>

            <li>
              <a
                href="/tribe"
                className="hover:text-cyan-400 transition"
              >
                Tribe
              </a>
            </li>

            <li>
              <Link
                to="/platforms"
                className="hover:text-cyan-400 transition"
              >
                Explore All Platforms
              </Link>
            </li>

          </ul>
        </div>

        {/* Company Navigation */}
        <div>
          <h3 className="text-white font-semibold mb-4">
            Company
          </h3>

          <ul className="space-y-3 text-sm">

            <li>
              <Link to="/" className="hover:text-cyan-400 transition">
                Home
              </Link>
            </li>

            <li>
              <Link to="/about" className="hover:text-cyan-400 transition">
                About Us
              </Link>
            </li>

            <li>
              <Link to="/platforms" className="hover:text-cyan-400 transition">
                Our Platforms
              </Link>
            </li>

            <li>
              <Link to="/contact" className="hover:text-cyan-400 transition">
                Contact Us
              </Link>
            </li>

          </ul>
        </div>

        {/* Legal and Community */}
        <div>
          <h3 className="text-white font-semibold mb-4">
            Legal & Community
          </h3>

          <ul className="space-y-3 text-sm">

            <li>
              <Link to="/privacy" className="hover:text-cyan-400 transition">
                Privacy Policy
              </Link>
            </li>

            <li>
              <Link to="/terms" className="hover:text-cyan-400 transition">
                Terms and Conditions
              </Link>
            </li>

            <li>
              <Link to="/guidelines" className="hover:text-cyan-400 transition">
                Community Guidelines
              </Link>
            </li>

            <li>
              <Link to="/tribe-safety" className="hover:text-cyan-400 transition">
                Safety & Security
              </Link>
            </li>

            <li>
              <Link to="/delete-account" className="hover:text-cyan-400 transition">
                Delete Tribe Account
              </Link>
            </li>

          </ul>
        </div>

      </div>

      {/* Contact and Social Links */}
      <div className="border-t border-gray-800">

        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row justify-between items-center gap-6">

          <div>
            <h3 className="text-white font-semibold mb-2">
              Get In Touch
            </h3>

            <p className="text-sm text-gray-400">
              Interested in partnerships, collaborations, or learning
              more about our platforms?
            </p>

            <Link
              to="/contact"
              className="inline-block mt-4 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition"
            >
              Contact Us
            </Link>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4">
              Connect With Us
            </h3>

            <div className="flex gap-5 text-xl">

              <a
                href="https://www.linkedin.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="hover:text-cyan-400 transition"
              >
                <FaLinkedin />
              </a>

              <a
                href="https://x.com/SMprogra"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X"
                className="hover:text-cyan-400 transition"
              >
                <FaTwitter />
              </a>

              <a
                href="mailto:ejeziepaschal@gmail.com"
                aria-label="Email"
                className="hover:text-cyan-400 transition"
              >
                <FaEnvelope />
              </a>

            </div>
          </div>

        </div>

      </div>

      {/* Bottom Bar */}
      <div className="border-t border-gray-800">

        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col md:flex-row justify-between items-center gap-3 text-sm text-gray-500">

          <p>
            © {currentYear} Superior Master International. All rights reserved.
          </p>

          <p>
            Building the future of digital platforms.
          </p>

        </div>

      </div>

    </footer>
  );
}
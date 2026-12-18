// src/components/section/Platforms.jsx

import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import RevealOnScroll from "../RevealOnScroll";

export default function Platforms() {
  const platforms = [
    {
      name: "Superior News",
      icon: "📰",
      category: "Digital Media",
      description:
        "A digital news platform focused on delivering news, stories, and information to a growing audience.",
      action: "Visit Superior News",
      url: "https://superiornews.app",
      external: true,
    },
    {
      name: "Tribe",
      icon: "🌐",
      category: "Social & Community",
      description:
        "A social and community platform built to help people connect, communicate, share content, and build communities.",
      action: "Explore Tribe",
      url: "/tribe",
      external: false,
    },
  ];

  return (
    <section
      id="platforms"
      className="relative min-h-screen overflow-hidden bg-gray-900 text-white py-24"
    >
      {/* Background Effects */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 -right-40 w-96 h-96 bg-cyan-400/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl" />
      </div>

      <RevealOnScroll>
        <div className="relative max-w-7xl mx-auto px-6">

          {/* Header */}
          <div className="max-w-3xl mx-auto text-center mb-16">

            <motion.span
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="inline-block px-4 py-2 rounded-full border border-blue-400/20 bg-blue-500/10 text-cyan-400 text-sm font-semibold tracking-wider"
            >
              OUR PLATFORMS
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="mt-6 text-4xl sm:text-5xl md:text-6xl font-extrabold leading-tight"
            >
              Digital Products
              <span className="block mt-2 bg-gradient-to-r from-blue-500 to-cyan-400 bg-clip-text text-transparent">
                Built For People
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="mt-6 text-lg text-gray-400 leading-relaxed"
            >
              Superior Master Int'l develops and operates digital platforms
              designed to inform, connect, and create meaningful experiences.
            </motion.p>
          </div>

          {/* Platform Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">

            {platforms.map((platform, index) => (
              <motion.article
                key={platform.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.7,
                  delay: index * 0.15,
                }}
                className="group relative rounded-3xl border border-white/10 bg-white/[0.03] p-8 md:p-10 hover:border-cyan-400/30 hover:bg-white/[0.05] transition-all duration-300"
              >

                {/* Icon */}
                <div className="flex items-center justify-between">

                  <div className="w-16 h-16 flex items-center justify-center rounded-2xl bg-blue-500/10 border border-blue-400/10 text-3xl">
                    {platform.icon}
                  </div>

                  <span className="text-xs uppercase tracking-wider text-cyan-400 font-semibold">
                    {platform.category}
                  </span>
                </div>

                {/* Content */}
                <h2 className="mt-8 text-3xl font-bold text-white">
                  {platform.name}
                </h2>

                <p className="mt-4 text-gray-400 leading-relaxed text-base md:text-lg">
                  {platform.description}
                </p>

                {/* Action */}
                <div className="mt-8">

                  {platform.external ? (
                    <a
                      href={platform.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 hover:-translate-y-0.5 transition-all duration-300"
                    >
                      {platform.action}
                      <span>↗</span>
                    </a>
                  ) : (
                    <Link
                      to={platform.url}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 hover:-translate-y-0.5 transition-all duration-300"
                    >
                      {platform.action}
                      <span>→</span>
                    </Link>
                  )}

                </div>

              </motion.article>
            ))}

          </div>

          {/* Bottom Message */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="max-w-3xl mx-auto text-center mt-16"
          >
            <p className="text-gray-500 leading-relaxed">
              Our platforms are built with a focus on usefulness, accessibility,
              and long-term growth.
            </p>
          </motion.div>

        </div>
      </RevealOnScroll>
    </section>
  );
}
// src/components/section/Home.jsx

import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import RevealOnScroll from "./RevealOnScroll";

export default function Home() {
  return (
    <section className="relative min-h-screen flex justify-center items-center text-white overflow-hidden">

      {/* Background Effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 -right-32 w-96 h-96 bg-cyan-400/10 rounded-full blur-3xl" />
      </div>

      <RevealOnScroll>
        <div className="relative max-w-7xl mx-auto text-center z-10 px-6 py-24">

          {/* Company Label */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-6"
          >
            <span className="inline-block px-4 py-2 rounded-full border border-blue-400/20 bg-blue-500/10 text-cyan-400 text-sm font-semibold tracking-wider">
              SUPERIOR MASTER INT'L
            </span>
          </motion.div>

          {/* Main Heading */}
          <motion.h1
            initial={{ y: 25, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="text-4xl sm:text-5xl md:text-7xl font-extrabold leading-tight tracking-tight"
          >
            Building Digital Platforms
            <span className="block mt-2 bg-gradient-to-r from-blue-500 to-cyan-400 bg-clip-text text-transparent">
              That Connect & Create Impact
            </span>
          </motion.h1>

          {/* Main Description */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="max-w-3xl mx-auto mt-7 text-lg md:text-xl leading-relaxed text-gray-300"
          >
            Superior Master Int'l is a digital company building and operating
            platforms that inform, connect, and empower people.
          </motion.p>

          {/* Platform Introduction */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45, duration: 0.8 }}
            className="max-w-2xl mx-auto mt-5 text-base md:text-lg leading-relaxed text-gray-400"
          >
            From digital media to social communities, we create products
            designed to solve real-world problems and serve growing audiences.
          </motion.p>

          {/* Platform Tags */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.8 }}
            className="flex flex-wrap justify-center gap-3 mt-8"
          >
            <span className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-gray-300 text-sm">
              📰 Superior News
            </span>

            <span className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-gray-300 text-sm">
              🌐 Tribe
            </span>
          </motion.div>

          {/* Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 15 }}
            transition={{ delay: 0.7, duration: 0.8 }}
            className="flex flex-wrap justify-center gap-4 mt-10"
          >
            <Link
              to="/platforms"
              className="px-7 py-3.5 rounded-xl bg-blue-600 text-white font-semibold shadow-lg hover:bg-blue-700 hover:-translate-y-0.5 transition-all duration-300"
            >
              Explore Our Platforms
            </Link>

            <Link
              to="/contact"
              className="px-7 py-3.5 rounded-xl border border-blue-400/40 text-cyan-300 font-semibold hover:bg-blue-500/10 hover:-translate-y-0.5 transition-all duration-300"
            >
              Contact Us
            </Link>
          </motion.div>

          {/* Company Values */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9, duration: 1 }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-4xl mx-auto mt-16"
          >

            <div className="p-6 rounded-2xl border border-white/10 bg-white/[0.03]">
              <div className="text-3xl mb-3">💡</div>

              <h3 className="font-bold text-lg text-white">
                Innovation
              </h3>

              <p className="text-sm text-gray-400 mt-2 leading-relaxed">
                Exploring ideas and technologies that can create meaningful
                digital experiences.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-white/10 bg-white/[0.03]">
              <div className="text-3xl mb-3">🌍</div>

              <h3 className="font-bold text-lg text-white">
                Impact
              </h3>

              <p className="text-sm text-gray-400 mt-2 leading-relaxed">
                Building platforms that provide value to people and communities.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-white/10 bg-white/[0.03]">
              <div className="text-3xl mb-3">🚀</div>

              <h3 className="font-bold text-lg text-white">
                Growth
              </h3>

              <p className="text-sm text-gray-400 mt-2 leading-relaxed">
                Creating products with the potential to grow locally and
                globally.
              </p>
            </div>

          </motion.div>

        </div>
      </RevealOnScroll>
    </section>
  );
}
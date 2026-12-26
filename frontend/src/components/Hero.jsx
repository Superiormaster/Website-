import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import RevealOnScroll from "./RevealOnScroll";

const values = [
  {
    icon: "🌍",
    title: "Connecting People",
    description:
      "Creating digital experiences that bring people together, encourage meaningful relationships and connect opportunities across geographical boundaries.",
  },
  {
    icon: "💡",
    title: "Creating Opportunities",
    description:
      "Building platforms that support creativity, digital entrepreneurship, economic participation and new possibilities for individuals and businesses.",
  },
  {
    icon: "🚀",
    title: "Driving Innovation",
    description:
      "Developing technology-driven solutions that address real needs, simplify everyday experiences and contribute to a more connected digital future.",
  },
];

export default function Home() {
  return (
    <section className="relative min-h-screen flex justify-center items-center text-white overflow-hidden">

      {/* Background Effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />

        <div className="absolute top-1/2 -right-32 w-96 h-96 bg-cyan-400/10 rounded-full blur-3xl" />

        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl" />
      </div>

      <RevealOnScroll>
        <div className="relative max-w-7xl mx-auto text-center z-10 px-6 py-24">

          {/* Company Label */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-7"
          >
            <span className="inline-block px-5 py-2.5 rounded-full border border-blue-400/20 bg-blue-500/10 text-cyan-400 text-xs sm:text-sm font-semibold tracking-[0.2em]">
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
            Building Technology.
            <span className="block mt-2 bg-gradient-to-r from-blue-500 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
              Connecting People.
            </span>
            <span className="block mt-2">
              Creating Opportunities.
            </span>
          </motion.h1>

          {/* Main Description */}
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="max-w-3xl mx-auto mt-8 text-lg md:text-xl leading-relaxed text-gray-300"
          >
            We believe technology should do more than make life digital.
            It should empower people, unlock opportunities, encourage
            creativity and bring the world closer together.
          </motion.p>

          {/* Vision Description */}
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.8 }}
            className="max-w-3xl mx-auto mt-5 text-base md:text-lg leading-relaxed text-gray-400"
          >
            At Superior Master Int'l, we are building an ecosystem
            of innovative digital products designed to inform, connect,
            inspire and create meaningful value for individuals,
            businesses and communities.
          </motion.p>

          {/* Platform Introduction */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.8 }}
            className="mt-10"
          >
            <p className="text-sm uppercase tracking-widest text-gray-500 font-semibold mb-5">
              Discover Our Digital Ecosystem
            </p>

            <div className="flex flex-wrap justify-center gap-3">

              <span className="px-5 py-3 rounded-full bg-white/5 border border-white/10 text-gray-200 text-sm font-medium hover:border-blue-400/40 transition-colors">
                📰 Superior News
              </span>

              <span className="px-5 py-3 rounded-full bg-white/5 border border-white/10 text-gray-200 text-sm font-medium hover:border-blue-400/40 transition-colors">
                🌐 Tribe
              </span>

            </div>
          </motion.div>

          {/* Call To Action */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.8 }}
            className="flex flex-wrap justify-center gap-4 mt-10"
          >
            <Link
              to="/platforms"
              className="px-8 py-4 rounded-xl bg-blue-600 text-white font-semibold shadow-lg shadow-blue-600/20 hover:bg-blue-700 hover:-translate-y-1 transition-all duration-300"
            >
              Explore Our Platforms →
            </Link>

            <Link
              to="/about"
              className="px-8 py-4 rounded-xl border border-blue-400/40 text-cyan-300 font-semibold hover:bg-blue-500/10 hover:-translate-y-1 transition-all duration-300"
            >
              Discover Our Story
            </Link>
          </motion.div>

          {/* Company Values */}
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 1 }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-5xl mx-auto mt-20"
          >
            {values.map((value, index) => (
              <div
                key={index}
                className="group p-7 rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-sm hover:bg-white/[0.06] hover:border-blue-400/30 transition-all duration-300"
              >
                <div className="text-4xl mb-4 group-hover:scale-110 transition-transform duration-300">
                  {value.icon}
                </div>

                <h3 className="font-bold text-lg text-white">
                  {value.title}
                </h3>

                <p className="text-sm text-gray-400 mt-3 leading-relaxed">
                  {value.description}
                </p>
              </div>
            ))}
          </motion.div>

          {/* Closing Statement */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2, duration: 1 }}
            className="mt-16"
          >
            <p className="text-sm md:text-base text-gray-500 italic leading-relaxed">
              A bigger vision. Meaningful innovation. A future built
              around people.
            </p>
          </motion.div>

        </div>
      </RevealOnScroll>
    </section>
  );
}
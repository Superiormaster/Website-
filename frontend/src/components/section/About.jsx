// src/components/section/About.jsx

import RevealOnScroll from "../RevealOnScroll";
import { Link } from "react-router-dom";

export default function About() {
  const focusAreas = [
    {
      title: "Digital Media",
      description:
        "We build digital media platforms that make information easier to discover, access, and share.",
      icon: "📰",
    },
    {
      title: "Social & Communities",
      description:
        "We create platforms that bring people together and encourage meaningful interactions.",
      icon: "🌐",
    },
    {
      title: "Technology",
      description:
        "We use modern technology to develop scalable digital products designed for real-world needs.",
      icon: "⚙️",
    },
    {
      title: "Innovation",
      description:
        "We explore new ideas, products, and opportunities that can create meaningful digital impact.",
      icon: "💡",
    },
  ];

  return (
    <section className="relative flex justify-center text-white py-12 px-4 overflow-hidden">

      {/* Background Effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-72 h-72 bg-cyan-400/10 rounded-full blur-3xl" />
      </div>

        <div className="relative max-w-6xl mx-auto text-center z-10">

          {/* Header */}
          <div className="max-w-3xl mx-auto">

            <span className="text-sm font-semibold tracking-widest uppercase text-cyan-400">
              Who We Are
            </span>

            <h2 className="mt-3 font-bold text-4xl md:text-5xl bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-cyan-400">
              About Superior Master Int'l
            </h2>

            <p className="mt-6 text-gray-300 text-lg leading-relaxed">
              Superior Master Int'l is a digital company focused on building
              and operating technology-driven platforms that inform, connect,
              and empower people.
            </p>

          </div>

          {/* Company Story */}
          <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-sm p-8 md:p-12 text-left">

            <div className="grid md:grid-cols-2 gap-10 items-center">

              <div>

                <h3 className="text-2xl font-bold text-white mb-5">
                  Building Digital Platforms With Purpose
                </h3>

                <p className="text-gray-300 leading-relaxed mb-5">
                  At Superior Master Int'l, we believe technology should do
                  more than exist — it should solve problems, create
                  opportunities, and make a meaningful difference.
                </p>

                <p className="text-gray-300 leading-relaxed mb-5">
                  We develop and operate digital platforms across media,
                  communities, and technology, with a focus on creating useful
                  experiences for people and building products capable of
                  reaching growing audiences.
                </p>

                <p className="text-gray-300 leading-relaxed">
                  Our current digital ecosystem includes
                  <strong className="text-white"> Superior News </strong>
                  and
                  <strong className="text-white"> Tribe</strong>, with more
                  products and opportunities ahead.
                </p>

              </div>

              {/* Mission & Vision */}
              <div className="grid gap-5">

                <div className="p-6 rounded-xl bg-blue-500/10 border border-blue-400/10">

                  <h4 className="text-xl font-bold text-white mb-3">
                    Our Mission
                  </h4>

                  <p className="text-gray-300 leading-relaxed">
                    To build accessible, innovative, and impactful digital
                    platforms that improve how people access information,
                    connect with others, and engage with the digital world.
                  </p>

                </div>

                <div className="p-6 rounded-xl bg-cyan-500/10 border border-cyan-400/10">

                  <h4 className="text-xl font-bold text-white mb-3">
                    Our Vision
                  </h4>

                  <p className="text-gray-300 leading-relaxed">
                    To grow into a globally recognized digital company with an
                    ecosystem of products that positively impacts millions of
                    people.
                  </p>

                </div>

              </div>

            </div>
          </div>

          {/* What We Do */}
          <div className="mt-20">

            <h3 className="text-3xl font-bold text-white">
              What We Do
            </h3>

            <p className="mt-3 text-gray-400 max-w-2xl mx-auto">
              Our work spans multiple areas of the digital ecosystem.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">

              {focusAreas.map((area, index) => (
                <div
                  key={index}
                  className="p-6 rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:-translate-y-1 transition-all duration-300"
                >

                  <div className="text-3xl mb-4">
                    {area.icon}
                  </div>

                  <h4 className="text-lg font-bold text-white mb-3">
                    {area.title}
                  </h4>

                  <p className="text-sm text-gray-400 leading-relaxed">
                    {area.description}
                  </p>

                </div>
              ))}

            </div>

          </div>

          {/* Platforms Preview */}
          <div className="mt-20">

            <h3 className="text-3xl font-bold text-white">
              Our Digital Ecosystem
            </h3>

            <p className="mt-3 text-gray-400 max-w-2xl mx-auto">
              Discover the platforms currently being built and operated by
              Superior Master Int'l.
            </p>

            <div className="grid md:grid-cols-2 gap-6 mt-8 text-left">

              {/* Superior News */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-7 hover:-translate-y-1 transition-all duration-300">

                <span className="text-3xl">
                  📰
                </span>

                <h4 className="text-2xl font-bold text-white mt-4">
                  Superior News
                </h4>

                <p className="text-gray-400 mt-3 leading-relaxed">
                  A digital news platform focused on delivering timely,
                  informative, and engaging stories to its audience.
                </p>

                <a
                  href="https://superiornews.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-5 text-cyan-400 font-medium hover:text-cyan-300 transition"
                >
                  Visit Superior News →
                </a>

              </div>

              {/* Tribe */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-7 hover:-translate-y-1 transition-all duration-300">

                <span className="text-3xl">
                  🌐
                </span>

                <h4 className="text-2xl font-bold text-white mt-4">
                  Tribe
                </h4>

                <p className="text-gray-400 mt-3 leading-relaxed">
                  A community-focused social platform designed to help people
                  connect, share content, discover communities, and interact.
                </p>

                <Link
                  to="/tribe"
                  className="inline-block mt-5 text-cyan-400 font-medium hover:text-cyan-300 transition"
                >
                  Explore Tribe →
                </Link>

              </div>

            </div>

            <Link
              to="/platforms"
              className="inline-block mt-8 px-6 py-3 rounded-xl border border-blue-400/30 text-cyan-300 font-medium hover:bg-blue-500/10 transition"
            >
              View All Platforms →
            </Link>

          </div>

        </div>
    </section>
  );
}
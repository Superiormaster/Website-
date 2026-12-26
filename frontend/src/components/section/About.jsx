// src/components/section/About.jsx

import { motion } from "framer-motion";
import RevealOnScroll from "../RevealOnScroll";
import { Link } from "react-router-dom";

const principles = [
  {
    icon: "🌱",
    title: "Economic Empowerment",
    description:
      "We believe technology can expand economic participation. Through digital entrepreneurship, creator opportunities, business visibility and innovative reward systems, we want to create more ways for people to participate in the digital economy.",
  },
  {
    icon: "🌍",
    title: "Human Connection",
    description:
      "Technology should bring people closer, not further apart. We build experiences that encourage meaningful relationships, communication, collaboration and connections beyond geographical boundaries.",
  },
  {
    icon: "💻",
    title: "Digital Inclusion",
    description:
      "Useful digital experiences and opportunities should become more accessible. We aim to develop products that make participation in the digital world easier and more meaningful.",
  },
  {
    icon: "📰",
    title: "Knowledge and Information",
    description:
      "Access to reliable information helps people understand their world, make informed decisions and discover new possibilities. We believe information is an important foundation for progress.",
  },
  {
    icon: "🎨",
    title: "Creativity and Self-Expression",
    description:
      "Everyone has ideas, experiences and talents worth sharing. We want to create digital environments where individuals can express themselves, develop their creativity and find audiences for their work.",
  },
  {
    icon: "🚀",
    title: "Innovation and Entrepreneurship",
    description:
      "We believe great ideas should have opportunities to become practical solutions. We explore technology, develop products and support an environment where creativity and entrepreneurship can grow.",
  },
];

const focusAreas = [
  {
    icon: "🤝",
    title: "Connecting People",
    description:
      "Developing digital experiences that encourage relationships, communication, collaboration and meaningful human interaction.",
  },
  {
    icon: "💡",
    title: "Creating Opportunities",
    description:
      "Exploring ways technology can support creators, entrepreneurs, individuals and businesses through participation and innovation.",
  },
  {
    icon: "📚",
    title: "Informing and Empowering",
    description:
      "Making information, knowledge and useful digital resources more accessible to people seeking to understand and improve their world.",
  },
  {
    icon: "⚙️",
    title: "Building Solutions",
    description:
      "Using modern technology to develop practical, scalable products that address real needs and improve everyday digital experiences.",
  },
];

const futureGoals = [
  "A world where young people have more opportunities to participate in the digital economy.",
  "A world where creators can develop audiences and earn from their creativity.",
  "A world where people can access useful information and knowledge more easily.",
  "A world where technology connects people across cultures and geographical boundaries.",
  "A world where innovative ideas have opportunities to become practical solutions.",
  "A world where businesses can reach audiences and discover new opportunities.",
];

export default function About() {
  return (
    <section className="relative text-white py-16 px-4 sm:px-6 overflow-hidden">

      {/* Background Effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute top-[40%] right-0 w-80 h-80 bg-cyan-400/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-1/3 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-7xl mx-auto z-10">

        {/* ============================== */}
        {/* INTRODUCTION */}
        {/* ============================== */}

        <RevealOnScroll>
          <div className="max-w-4xl mx-auto text-center">

            <span className="text-sm font-semibold tracking-[0.2em] uppercase text-cyan-400">
              Who We Are
            </span>

            <h1 className="mt-5 font-extrabold text-4xl sm:text-5xl md:text-6xl leading-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-500 via-cyan-400 to-blue-400">
              About Superior Master Int'l
            </h1>

            <p className="mt-7 text-xl md:text-2xl text-white font-medium leading-relaxed">
              Building Technology. Connecting People. Creating Opportunities.
            </p>

            <p className="mt-6 text-gray-300 text-base md:text-lg leading-relaxed">
              We are a technology-driven company built around a simple
              belief: technology should do more than make life digital.
              It should empower people, encourage creativity, expand
              opportunities and create meaningful value in everyday life.
            </p>

          </div>
        </RevealOnScroll>


        {/* ============================== */}
        {/* OUR STORY */}
        {/* ============================== */}

        <RevealOnScroll>
          <div className="mt-20 rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-sm p-7 sm:p-10 md:p-14">

            <div className="max-w-4xl mx-auto">

              <span className="text-sm uppercase tracking-widest text-cyan-400 font-semibold">
                Our Story
              </span>

              <h2 className="mt-4 text-3xl md:text-4xl font-bold text-white leading-tight">
                An Idea That Became a Bigger Vision
              </h2>

              <p className="mt-7 text-gray-300 leading-relaxed text-base md:text-lg">
                The world is becoming increasingly digital. People
                communicate, learn, work, create businesses, share
                experiences and discover opportunities through technology.
                Yet we believe there is still much more that technology
                can do to improve people's lives.
              </p>

              <p className="mt-6 text-gray-300 leading-relaxed text-base md:text-lg">
                We began with questions that continue to shape our
                direction. How can technology bring people closer
                together? How can digital platforms create more
                opportunities for individuals and businesses? How can
                people become more than passive consumers of digital
                content and become creators, contributors and active
                participants?
              </p>

              <p className="mt-6 text-gray-300 leading-relaxed text-base md:text-lg">
                These questions inspired the thinking behind Superior
                Master Int'l. We wanted to build more than individual
                applications. We wanted to develop an ecosystem of
                digital products addressing different aspects of
                people's everyday needs.
              </p>

              <p className="mt-6 text-gray-300 leading-relaxed text-base md:text-lg">
                Our journey is driven by the belief that meaningful
                innovation begins with understanding people. Every
                product we develop represents an opportunity to explore
                a problem, introduce a solution and create value that
                can grow beyond its original purpose.
              </p>

              <p className="mt-6 text-white font-semibold text-lg leading-relaxed">
                That is the foundation of Superior Master Int'l:
                technology built with people, opportunities and the
                future in mind.
              </p>

            </div>
          </div>
        </RevealOnScroll>


        {/* ============================== */}
        {/* OUR PHILOSOPHY */}
        {/* ============================== */}

        <RevealOnScroll>
          <div className="mt-24 text-center">

            <span className="text-sm uppercase tracking-widest text-cyan-400 font-semibold">
              What We Believe
            </span>

            <h2 className="mt-4 text-3xl md:text-4xl font-bold">
              Technology Should Create Meaningful Value
            </h2>

            <p className="mt-5 text-gray-400 max-w-3xl mx-auto leading-relaxed">
              Our philosophy goes beyond building software and launching
              digital platforms. We believe technology has the potential
              to create opportunities, support human development and
              make everyday experiences more valuable.
            </p>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-12 text-left">

              {principles.map((item, index) => (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                  className="p-7 rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-blue-400/30 transition-all duration-300"
                >

                  <div className="text-4xl mb-5">
                    {item.icon}
                  </div>

                  <h3 className="text-xl font-bold text-white">
                    {item.title}
                  </h3>

                  <p className="mt-4 text-sm text-gray-400 leading-relaxed">
                    {item.description}
                  </p>

                </motion.div>
              ))}

            </div>
          </div>
        </RevealOnScroll>


        {/* ============================== */}
        {/* MISSION AND VISION */}
        {/* ============================== */}

        <RevealOnScroll>
          <div className="mt-24 grid md:grid-cols-2 gap-6">

            <div className="p-8 md:p-10 rounded-3xl bg-blue-500/10 border border-blue-400/20">

              <span className="text-3xl">🎯</span>

              <h2 className="text-2xl md:text-3xl font-bold mt-5">
                Our Mission
              </h2>

              <p className="mt-5 text-gray-300 leading-relaxed">
                To develop innovative and accessible digital products
                that empower people, connect individuals, expand access
                to information, encourage creativity and create
                meaningful opportunities for individuals and businesses.
              </p>

            </div>

            <div className="p-8 md:p-10 rounded-3xl bg-cyan-500/10 border border-cyan-400/20">

              <span className="text-3xl">🌍</span>

              <h2 className="text-2xl md:text-3xl font-bold mt-5">
                Our Vision
              </h2>

              <p className="mt-5 text-gray-300 leading-relaxed">
                To build a globally recognized technology company
                with an expanding ecosystem of digital products that
                positively influence how people connect, communicate,
                access opportunities, create and participate in the
                digital world.
              </p>

            </div>

          </div>
        </RevealOnScroll>


        {/* ============================== */}
        {/* WHAT WE DO */}
        {/* ============================== */}

        <RevealOnScroll>
          <div className="mt-24 text-center">

            <span className="text-sm uppercase tracking-widest text-cyan-400 font-semibold">
              Our Approach
            </span>

            <h2 className="mt-4 text-3xl md:text-4xl font-bold">
              Turning Ideas Into Digital Experiences
            </h2>

            <p className="mt-5 text-gray-400 max-w-3xl mx-auto leading-relaxed">
              We explore opportunities across different areas of
              technology, focusing on products that solve problems,
              serve people and contribute to a more connected and
              opportunity-driven digital environment.
            </p>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-10 text-left">

              {focusAreas.map((area, index) => (
                <div
                  key={area.title}
                  className="p-7 rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:-translate-y-1 transition-all duration-300"
                >

                  <div className="text-4xl mb-5">
                    {area.icon}
                  </div>

                  <h3 className="text-lg font-bold text-white">
                    {area.title}
                  </h3>

                  <p className="mt-4 text-sm text-gray-400 leading-relaxed">
                    {area.description}
                  </p>

                </div>
              ))}

            </div>
          </div>
        </RevealOnScroll>


        {/* ============================== */}
        {/* OUR DIGITAL ECOSYSTEM */}
        {/* ============================== */}

        <RevealOnScroll>
          <div className="mt-24">

            <div className="text-center">

              <span className="text-sm uppercase tracking-widest text-cyan-400 font-semibold">
                Our Products
              </span>

              <h2 className="mt-4 text-3xl md:text-4xl font-bold">
                One Vision. Different Digital Experiences.
              </h2>

              <p className="mt-5 text-gray-400 max-w-3xl mx-auto leading-relaxed">
                Each product within our ecosystem serves a distinct
                purpose while contributing to our broader vision
                of connecting people, creating opportunities and
                delivering meaningful digital value.
              </p>

            </div>

            <div className="grid md:grid-cols-2 gap-7 mt-12">

              {/* SUPERIOR NEWS */}

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 md:p-10 hover:border-blue-400/30 transition-all duration-300">

                <div className="text-4xl">
                  📰
                </div>

                <h3 className="text-2xl font-bold mt-5">
                  Superior News
                </h3>

                <p className="text-cyan-400 text-sm font-semibold mt-2">
                  Information. Awareness. Expression.
                </p>

                <p className="text-gray-400 mt-5 leading-relaxed">
                  We believe an informed society is better equipped
                  to understand its environment, make decisions and
                  discover possibilities.
                </p>

                <p className="text-gray-400 mt-4 leading-relaxed">
                  Superior News is our digital news and content
                  platform, focused on bringing Nigerian and
                  international developments to readers while
                  supporting information discovery and digital
                  expression.
                </p>

                <p className="text-gray-400 mt-4 leading-relaxed">
                  Through content discovery and creative tools such
                  as caption generation, we also explore ways to
                  make communicating ideas and expressing creativity
                  easier.
                </p>

                <a
                  href="https://superiornews.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex mt-7 text-cyan-400 font-semibold hover:text-cyan-300 transition"
                >
                  Explore Superior News →
                </a>

              </div>


              {/* TRIBE */}

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 md:p-10 hover:border-cyan-400/30 transition-all duration-300">

                <div className="text-4xl">
                  🌐
                </div>

                <h3 className="text-2xl font-bold mt-5">
                  Tribe
                </h3>

                <p className="text-cyan-400 text-sm font-semibold mt-2">
                  Connection. Participation. Opportunity.
                </p>

                <p className="text-gray-400 mt-5 leading-relaxed">
                  Tribe is our social platform built around the
                  philosophy of "Find Your Tribe". It is designed
                  to bring people together through communication,
                  content, creativity, entertainment and shared
                  experiences.
                </p>

                <p className="text-gray-400 mt-4 leading-relaxed">
                  Users can create posts, explore reels, communicate
                  through messaging and calls, discover creators,
                  participate in sports and game challenges, and
                  follow live football match information and scores.
                </p>

                <p className="text-gray-400 mt-4 leading-relaxed">
                  Tribe also introduces TRBC, its digital reward
                  currency, which supports eligible participation
                  and reward opportunities within the ecosystem.
                  These include activities such as eligible referrals,
                  premium content sales and qualifying challenges.
                </p>

                <p className="text-gray-400 mt-4 leading-relaxed">
                  Our ambition is to create an experience where
                  people can connect, create, participate and
                  discover different ways to benefit from their
                  involvement.
                </p>

                <Link
                  to="/tribe"
                  className="inline-flex mt-7 text-cyan-400 font-semibold hover:text-cyan-300 transition"
                >
                  Discover Tribe →
                </Link>

              </div>

            </div>

            <div className="text-center mt-10">

              <Link
                to="/platforms"
                className="inline-block px-7 py-3.5 rounded-xl border border-blue-400/30 text-cyan-300 font-semibold hover:bg-blue-500/10 transition"
              >
                Explore Our Digital Ecosystem →
              </Link>

            </div>

          </div>
        </RevealOnScroll>


        {/* ============================== */}
        {/* THE WORLD WE WANT TO HELP BUILD */}
        {/* ============================== */}

        <RevealOnScroll>
          <div className="mt-24 rounded-3xl border border-blue-400/20 bg-gradient-to-br from-blue-500/10 via-white/[0.02] to-cyan-500/10 p-8 md:p-14">

            <div className="max-w-4xl mx-auto">

              <div className="text-center">

                <span className="text-sm uppercase tracking-widest text-cyan-400 font-semibold">
                  Beyond Technology
                </span>

                <h2 className="mt-5 text-3xl md:text-4xl font-bold leading-tight">
                  The World We Want to Help Build
                </h2>

                <p className="mt-6 text-gray-300 leading-relaxed">
                  Our ambition is not defined only by the products
                  we create. It is also defined by the possibilities
                  we hope those products can help unlock.
                </p>

              </div>

              <div className="mt-10 space-y-5">

                {futureGoals.map((goal, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-4"
                  >

                    <span className="flex-shrink-0 w-7 h-7 rounded-full bg-cyan-400/10 border border-cyan-400/30 flex items-center justify-center text-cyan-400 text-sm">
                      ✓
                    </span>

                    <p className="text-gray-300 leading-relaxed">
                      {goal}
                    </p>

                  </div>
                ))}

              </div>

              <p className="mt-12 text-center text-lg md:text-xl font-semibold text-white leading-relaxed">
                We understand that technology alone cannot solve
                every challenge. But we believe that technology
                built with people in mind can contribute to a
                better, more connected and opportunity-driven world.
              </p>

            </div>

          </div>
        </RevealOnScroll>


        {/* ============================== */}
        {/* OUR FUTURE */}
        {/* ============================== */}

        <RevealOnScroll>
          <div className="mt-24 text-center max-w-4xl mx-auto">

            <span className="text-sm uppercase tracking-widest text-cyan-400 font-semibold">
              Looking Ahead
            </span>

            <h2 className="mt-5 text-3xl md:text-4xl font-bold">
              Building Beyond Today
            </h2>

            <p className="mt-6 text-gray-300 leading-relaxed">
              Superior Master Int'l is a growing vision. We recognize
              that the digital world will continue to evolve, bringing
              new challenges, ideas and opportunities.
            </p>

            <p className="mt-5 text-gray-400 leading-relaxed">
              Our journey does not end with the platforms we have
              today. We intend to keep exploring new technologies,
              developing new products and expanding our ecosystem
              into areas where innovation can make a meaningful
              difference.
            </p>

            <p className="mt-5 text-gray-400 leading-relaxed">
              Whether through information, social experiences,
              artificial intelligence, digital entrepreneurship
              or future innovations, our guiding philosophy will
              remain the same: build technology that serves people
              and creates value.
            </p>

          </div>
        </RevealOnScroll>


        {/* ============================== */}
        {/* CLOSING / CALL TO ACTION */}
        {/* ============================== */}

        <RevealOnScroll>
          <div className="mt-24 text-center rounded-3xl border border-white/10 bg-white/[0.03] p-10 md:p-14">

            <h2 className="text-3xl md:text-4xl font-extrabold leading-tight">
              Be Part of a Bigger Vision.
            </h2>

            <p className="mt-6 text-gray-400 max-w-2xl mx-auto leading-relaxed">
              We are building more than digital products. We are
              exploring new ways to connect people, encourage
              creativity, expand opportunities and make technology
              more meaningful.
            </p>

            <p className="mt-5 text-cyan-400 font-semibold text-lg">
              Building Technology. Connecting People. Creating Opportunities.
            </p>

            <div className="flex flex-wrap justify-center gap-4 mt-9">

              <Link
                to="/platforms"
                className="px-8 py-4 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 hover:-translate-y-1 transition-all duration-300"
              >
                Explore Our Platforms →
              </Link>

              <Link
                to="/contact"
                className="px-8 py-4 rounded-xl border border-blue-400/40 text-cyan-300 font-semibold hover:bg-blue-500/10 hover:-translate-y-1 transition-all duration-300"
              >
                Connect With Us
              </Link>

            </div>

          </div>
        </RevealOnScroll>

      </div>
    </section>
  );
}
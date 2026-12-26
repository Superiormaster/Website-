// src/components/section/Tribe.jsx

import { motion } from "framer-motion";
import {
  ArrowRight,
  Globe,
  Smartphone,
  Users,
  MessageCircle,
  Play,
  Trophy,
  Download,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { Link } from "react-router-dom";

import { tribe2 } from "../../assets";

export default function Tribe() {
  const platforms = [
    {
      icon: Globe,
      title: "Use Tribe on Web",
      description:
        "Open Tribe instantly in your browser and enjoy the full community experience as a Progressive Web App.",
      label: "Launch Tribe",
      href: "https://tribe-app.app",
      external: true,
      primary: true,
    },
  ];
  /*{
      icon: Smartphone,
      title: "iPhone & iPad",
      description:
        "Connect with your communities from your Apple device through the Tribe app.",
      label: "Download on App Store",
      href: "https://apps.apple.com/",
      external: true,
      primary: false,
    },
    
    {
      icon: Smartphone,
      title: "Android App",
      description:
        "Take Tribe with you wherever you go. Download the Android app for a fast, native mobile experience.",
      label: "Download for Android",
      href: "https://play.google.com/",
      external: true,
      primary: false,
    },
    */

  const features = [
    {
      icon: Users,
      title: "Communities",
      text: "Discover and join communities built around your interests, passions and ideas.",
    },
    {
      icon: MessageCircle,
      title: "Conversations",
      text: "Connect with people, chat privately and take part in meaningful discussions.",
    },
    {
      icon: Play,
      title: "Reels & Content",
      text: "Discover entertaining short-form content and share your own moments with the community.",
    },
    {
      icon: Trophy,
      title: "Sports",
      text: "Follow matches, fixtures, competitions and the sports you care about.",
    },
  ];

  return (
    <main className="min-h-screen overflow-hidden bg-gray-900 text-white">

      {/* =========================================================
          HERO
      ========================================================= */}
      <section className="relative isolate">

        {/* Background */}
        <div className="absolute inset-0 -z-20 bg-gray-900" />

        <div className="absolute left-[-10rem] top-[-10rem] -z-10 h-[30rem] w-[30rem] rounded-full bg-indigo-600/20 blur-[120px]" />

        <div className="absolute bottom-[-12rem] right-[-8rem] -z-10 h-[32rem] w-[32rem] rounded-full bg-purple-600/10 blur-[130px]" />

        {/* Navigation */}
        <nav className="border-b border-white/10">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

            <Link
              to="/platforms"
              className="flex items-center gap-3"
            >
              <div className="h-11 w-11 overflow-hidden rounded-xl border border-white/10 bg-white/5">
                <img
                  src={tribe2}
                  alt="Tribe"
                  className="h-full w-full object-cover"
                />
              </div>

              <div>
                <p className="text-lg font-black tracking-tight">
                  Tribe
                </p>

                <p className="text-xs text-gray-500">
                  by Superior Master Int'l
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-3">

              <Link
                to="/platforms"
                className="hidden rounded-lg px-4 py-2 text-sm font-semibold text-gray-300 transition hover:text-white sm:block"
              >
                Our Platforms
              </Link>

              <a
                href="#download"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-500"
              >
                Get Tribe
              </a>

            </div>
          </div>
        </nav>

        {/* Hero content */}
        <div className="mx-auto max-w-7xl px-6 py-20 sm:py-28 lg:py-32">

          <div className="grid items-center gap-16 lg:grid-cols-2">

            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
            >

              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                A social platform by Superior Master
              </div>

              <h1 className="max-w-3xl text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
                Find your people.
                <span className="block text-indigo-400">
                  Find your Tribe.
                </span>
              </h1>

              <p className="mt-7 max-w-xl text-base leading-8 text-gray-400 sm:text-lg">
                Tribe is a community-driven social platform designed
                to help people connect, discover communities, share
                content and build meaningful conversations around the
                things they love.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">

                <a
                  href="#download"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-indigo-900/30 transition hover:-translate-y-0.5 hover:bg-indigo-500"
                >
                  Get Tribe
                  <ArrowRight className="h-4 w-4" />
                </a>

                <a
                  href="#about"
                  className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-6 py-3.5 text-sm font-bold text-gray-200 backdrop-blur transition hover:bg-white/10"
                >
                  About Tribe
                </a>

              </div>

              <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-gray-500">

                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-400" />
                  Tribes
                </span>

                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-400" />
                  Communities
                </span>

                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-400" />
                  Messaging
                </span>

                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-400" />
                  Sports
                </span>

                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-400" />
                  Reels
                </span>

              </div>

            </motion.div>

            {/* Hero visual */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.15 }}
              className="relative mx-auto w-full max-w-lg"
            >

              <div className="absolute inset-10 rounded-full bg-indigo-600/20 blur-3xl" />

              <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.04] p-4 shadow-2xl backdrop-blur-xl">

                <div className="rounded-[1.5rem] border border-white/10 bg-gray-900 p-6">

                  <div className="flex items-center gap-4 border-b border-white/10 pb-5">

                    <div className="h-14 w-14 overflow-hidden rounded-2xl">
                      <img
                        src={tribe2}
                        alt="Tribe logo"
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div>
                      <p className="font-bold">
                        Tribe
                      </p>

                      <p className="text-sm text-gray-500">
                        Connect. Share. Belong.
                      </p>
                    </div>

                  </div>

                  <div className="mt-6 space-y-3">

                    <PreviewCard
                      icon={<Users className="h-5 w-5" />}
                      title="Communities"
                      text="Find people who share your interests."
                    />

                    <PreviewCard
                      icon={<MessageCircle className="h-5 w-5" />}
                      title="Conversations"
                      text="Connect and chat with your community."
                    />

                    <PreviewCard
                      icon={<Play className="h-5 w-5" />}
                      title="Discover"
                      text="Explore posts, reels and creators."
                    />

                    <PreviewCard
                      icon={<Trophy className="h-5 w-5" />}
                      title="Sports"
                      text="Follow the games you love."
                    />

                  </div>

                </div>
              </div>

            </motion.div>

          </div>
        </div>
      </section>


      {/* =========================================================
          ABOUT TRIBE
      ========================================================= */}
      <section
        id="about"
        className="scroll-mt-20 border-y border-white/10 bg-white/[0.02] px-6 py-24"
      >
        <div className="mx-auto max-w-5xl">
      
          <div className="mx-auto max-w-3xl text-center">
      
            <p className="text-sm font-bold uppercase tracking-widest text-indigo-400">
              About Tribe
            </p>
      
            <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
              More than social networking.
              <span className="block text-indigo-400">
                A place to find your Tribe.
              </span>
            </h2>
      
            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-gray-400 sm:text-lg">
              Tribe is a social platform developed by Superior Master
              Int'l to bring people, interests, conversations and
              experiences together in one place.
            </p>
      
          </div>
      
          <div className="mt-16 grid gap-8 md:grid-cols-2">
      
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-7">
      
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                <Users className="h-6 w-6" />
              </div>
      
              <h3 className="mt-6 text-xl font-bold text-white">
                Built around shared interests
              </h3>
      
              <p className="mt-4 text-sm leading-7 text-gray-400">
                Discover communities, meet people with similar
                interests, participate in discussions and become
                part of conversations that matter to you.
              </p>
      
            </div>
      
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-7">
      
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                <MessageCircle className="h-6 w-6" />
              </div>
      
              <h3 className="mt-6 text-xl font-bold text-white">
                Connection without boundaries
              </h3>
      
              <p className="mt-4 text-sm leading-7 text-gray-400">
                Connect through private messaging, share experiences,
                discover creators and engage with people across
                different interests and locations.
              </p>
      
            </div>
      
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-7">
      
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                <Play className="h-6 w-6" />
              </div>
      
              <h3 className="mt-6 text-xl font-bold text-white">
                Discover and express yourself
              </h3>
      
              <p className="mt-4 text-sm leading-7 text-gray-400">
                Share posts, explore short-form videos, discover
                interesting content and express yourself through
                the experiences you create and share.
              </p>
      
            </div>
      
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-7">
      
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                <Trophy className="h-6 w-6" />
              </div>
      
              <h3 className="mt-6 text-xl font-bold text-white">
                A world of shared experiences
              </h3>
      
              <p className="mt-4 text-sm leading-7 text-gray-400">
                From sports and competitions to entertainment
                and everyday conversations, Tribe creates more
                opportunities to participate in things you enjoy.
              </p>
      
            </div>
      
          </div>
      
          <div className="mt-14 text-center">
      
            <p className="text-lg font-semibold text-gray-300">
              Your interests. Your conversations. Your people.
            </p>
      
            <p className="mt-3 text-sm text-gray-500">
              Everything comes together on Tribe.
            </p>
      
            <a
              href="#download"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-indigo-500"
            >
              Get Started with Tribe
              <ArrowRight className="h-4 w-4" />
            </a>
      
          </div>
      
        </div>
      </section>


      {/* =========================================================
          FEATURES
      ========================================================= */}
      <section className="px-6 py-24">

        <div className="mx-auto max-w-7xl">

          <div className="max-w-2xl">

            <p className="text-sm font-bold uppercase tracking-widest text-indigo-400">
              The Tribe experience
            </p>

            <h2 className="mt-3 text-3xl font-black sm:text-4xl">
              More ways to connect.
            </h2>

          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            {features.map((feature, index) => {
              const Icon = feature.icon;

              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{
                    duration: 0.5,
                    delay: index * 0.08,
                  }}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:-translate-y-1 hover:border-indigo-500/30 hover:bg-white/[0.05]"
                >

                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                    <Icon className="h-5 w-5" />
                  </div>

                  <h3 className="mt-6 font-bold">
                    {feature.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-gray-500">
                    {feature.text}
                  </p>

                </motion.div>
              );
            })}

          </div>
        </div>
      </section>


      {/* =========================================================
          DOWNLOAD
      ========================================================= */}
      <section
        id="download"
        className="relative overflow-hidden border-y border-white/10 bg-indigo-600 px-6 py-24"
      >

        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-white/10 blur-3xl" />

        <div className="absolute -bottom-40 -right-32 h-96 w-96 rounded-full bg-black/10 blur-3xl" />

        <div className="relative mx-auto max-w-6xl">

          <div className="mx-auto max-w-3xl text-center text-white">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <Download className="h-6 w-6" />
            </div>

            <h2 className="mt-6 text-3xl font-black sm:text-4xl">
              Join Tribe wherever you are.
            </h2>

            <p className="mx-auto mt-4 max-w-2xl leading-7 text-indigo-100">
              Use Tribe from your browser or download the mobile
              app and stay connected with your communities wherever
              you go.
            </p>

          </div>


          <div className="mt-12 grid gap-5 lg:grid-cols-3">

            {platforms.map((platform) => {
              const Icon = platform.icon;

              const content = (
                <>
                  <div className="flex items-center justify-between">

                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                      <Icon className="h-5 w-5" />
                    </div>

                    {platform.primary && (
                      <span className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-bold text-indigo-400">
                        Recommended
                      </span>
                    )}

                  </div>

                  <h3 className="mt-6 text-lg font-black">
                    {platform.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-gray-500">
                    {platform.description}
                  </p>

                  <span className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-indigo-400">
                    {platform.label}
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </>
              );

              if (platform.external) {
                return (
                  <a
                    key={platform.title}
                    href={platform.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`rounded-2xl border p-6 transition hover:-translate-y-1 ${
                      platform.primary
                        ? "border-indigo-400/30 bg-gray-900 shadow-xl shadow-indigo-950/40 backdrop-blur-xl"
                        : "border-white/10 bg-gray-900/80"
                    }`}
                  >
                    {content}
                  </a>
                );
              }

              return (
                <Link
                  key={platform.title}
                  to={platform.href}
                  className="rounded-2xl border border-white/10 bg-gray-950/80 p-6"
                >
                  {content}
                </Link>
              );
            })}

          </div>

        </div>
      </section>


      {/* =========================================================
          COMPANY CONNECTION
      ========================================================= */}
      <section className="px-6 py-24">

        <div className="mx-auto max-w-5xl rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center sm:p-12">

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400">
            <Globe className="h-6 w-6" />
          </div>

          <p className="mt-6 text-sm font-bold uppercase tracking-widest text-indigo-400">
            Superior Master Int'l
          </p>

          <h2 className="mt-3 text-3xl font-black">
            Building platforms for a connected world.
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-gray-500 sm:text-base">
            Tribe is part of the digital ecosystem developed by
            Superior Master Int'l, alongside our other platforms
            built to inform, connect and create impact.
          </p>

          <Link
            to="/platforms"
            className="mt-8 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-6 py-3 font-bold text-white transition hover:bg-white/10"
          >
            Explore Our Platforms
            <ArrowRight className="h-4 w-4" />
          </Link>

        </div>

      </section>


      <footer className="border-t border-white/10 px-6 py-10">

        <div className="mx-auto flex max-w-7xl flex-col gap-5 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-3">

            <div className="h-9 w-9 overflow-hidden rounded-lg">
              <img
                src={tribe2}
                alt="Tribe"
                className="h-full w-full object-cover"
              />
            </div>

            <span>
              Tribe by Superior Master Int'l
            </span>

          </div>

          <div className="flex flex-wrap gap-5">

            <Link
              to="/"
              className="transition hover:text-white"
            >
              Superior Master
            </Link>

            <Link
              to="/platforms"
              className="transition hover:text-white"
            >
              Platforms
            </Link>

            <Link
              to="/contact"
              className="transition hover:text-white"
            >
              Contact
            </Link>

          </div>

          <p>
            © {new Date().getFullYear()} Superior Master Int'l
          </p>

        </div>

      </footer>

    </main>
  );
}

function PreviewCard({ icon, title, text }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-white/5 bg-white/[0.03] p-4">

      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
        {icon}
      </div>

      <div>
        <p className="text-sm font-bold">
          {title}
        </p>

        <p className="mt-1 text-xs leading-5 text-gray-500">
          {text}
        </p>
      </div>

    </div>
  );
}
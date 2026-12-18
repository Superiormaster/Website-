// src/components/section/Advertise.jsx

import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Globe,
  Megaphone,
  Newspaper,
  Smartphone,
  Target,
  Users,
  Zap,
} from "lucide-react";
import { Link } from "react-router-dom";

export default function Advertise() {
  return (
    <main className="min-h-screen overflow-hidden bg-gray-900 text-white">

      {/* HERO */}
      <section className="relative isolate">
        <div className="absolute inset-0 -z-10 bg-gray-900" />

        <div className="absolute -left-40 -top-40 -z-10 h-[32rem] w-[32rem] rounded-full bg-indigo-600/20 blur-[130px]" />

        <div className="absolute -bottom-40 -right-40 -z-10 h-[30rem] w-[30rem] rounded-full bg-cyan-500/10 blur-[130px]" />

        <div className="mx-auto max-w-7xl px-6 py-24 sm:py-32">

          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="mx-auto max-w-4xl text-center"
          >
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-indigo-300">
              <Megaphone className="h-4 w-4" />
              Advertising With Superior Master Int'l
            </div>

            <h1 className="mt-7 text-5xl font-black tracking-tight sm:text-6xl lg:text-7xl">
              Put your brand
              <span className="block text-indigo-400">
                where people are.
              </span>
            </h1>

            <p className="mx-auto mt-7 max-w-2xl text-base leading-8 text-gray-400 sm:text-lg">
              Connect your brand with audiences across Superior News
              and Tribe through flexible digital advertising and
              promotional opportunities.
            </p>

            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/advertise/request"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-7 py-3.5 font-bold text-white shadow-lg shadow-indigo-900/30 transition hover:bg-indigo-500"
              >
                Start an Advertising Inquiry
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/advertise/packages"
                className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-7 py-3.5 font-bold text-gray-200 transition hover:bg-white/10"
              >
                Explore Campaign Options
              </Link>
            </div>
          </motion.div>

        </div>
      </section>


      {/* PLATFORMS */}
      <section className="border-y border-white/10 bg-white/[0.02] px-6 py-24">

        <div className="mx-auto max-w-7xl">

          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-indigo-400">
              Our Advertising Platforms
            </p>

            <h2 className="mt-3 text-3xl font-black sm:text-4xl">
              Choose where your campaign lives.
            </h2>

            <p className="mt-5 leading-7 text-gray-500">
              Advertise on one platform or combine both to create
              a broader digital campaign.
            </p>
          </div>


          <div className="mt-14 grid gap-6 lg:grid-cols-2">

            <PlatformCard
              icon={<Newspaper className="h-6 w-6" />}
              title="Superior News"
              label="Digital Media"
              description="Reach readers through our digital news platform with advertising and sponsored content opportunities."
              features={[
                "Website advertising",
                "Sponsored content",
                "Campaign placements",
                "Brand promotions",
              ]}
              href="/advertise/superior-news"
            />

            <PlatformCard
              icon={<Smartphone className="h-6 w-6" />}
              title="Tribe"
              label="Social & Community"
              description="Connect your brand with people through a growing social and community platform."
              features={[
                "In-feed advertising",
                "Sponsored campaigns",
                "Community promotions",
                "Brand awareness campaigns",
              ]}
              href="/advertise/tribe"
            />

          </div>

        </div>
      </section>


      {/* BENEFITS */}
      <section className="px-6 py-24">

        <div className="mx-auto max-w-7xl">

          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-widest text-indigo-400">
              Why Advertise With Us
            </p>

            <h2 className="mt-3 text-3xl font-black sm:text-4xl">
              Built for modern digital campaigns.
            </h2>
          </div>


          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            <Benefit
              icon={<Users />}
              title="Growing Audiences"
              text="Connect with audiences across our digital platforms."
            />

            <Benefit
              icon={<Target />}
              title="Multiple Formats"
              text="Choose advertising formats that fit your campaign goals."
            />

            <Benefit
              icon={<Globe />}
              title="Digital Reach"
              text="Put your brand in front of people wherever they engage online."
            />

            <Benefit
              icon={<BarChart3 />}
              title="Campaign Focus"
              text="Build campaigns around awareness, promotion, traffic or engagement."
            />

          </div>

        </div>
      </section>


      {/* CROSS PLATFORM */}
      <section className="px-6 pb-24">

        <div className="mx-auto max-w-7xl">

          <div className="relative overflow-hidden rounded-3xl border border-indigo-500/20 bg-indigo-600 px-8 py-14 sm:px-12">

            <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-white/10 blur-3xl" />

            <div className="relative max-w-3xl">

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                <Zap className="h-6 w-6" />
              </div>

              <h2 className="mt-6 text-3xl font-black sm:text-4xl">
                Want to reach both audiences?
              </h2>

              <p className="mt-4 max-w-2xl leading-7 text-indigo-100">
                Combine Superior News and Tribe in one campaign
                and create a broader presence across our digital
                ecosystem.
              </p>

              <Link
                to="/advertise/packages"
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-bold text-indigo-700 transition hover:bg-indigo-50"
              >
                Explore Campaign Packages
                <ArrowRight className="h-4 w-4" />
              </Link>

            </div>

          </div>

        </div>
      </section>


      {/* CTA */}
      <section className="border-t border-white/10 px-6 py-24 text-center">

        <div className="mx-auto max-w-3xl">

          <h2 className="text-3xl font-black sm:text-4xl">
            Have a campaign in mind?
          </h2>

          <p className="mx-auto mt-4 max-w-xl leading-7 text-gray-500">
            Tell us about your brand and campaign goals.
            Our team can help you identify the right advertising
            opportunities.
          </p>

          <Link
            to="/advertise/request"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-7 py-3.5 font-bold transition hover:bg-indigo-500"
          >
            Contact Advertising Team
            <ArrowRight className="h-4 w-4" />
          </Link>

        </div>

      </section>

    </main>
  );
}


function PlatformCard({
  icon,
  title,
  label,
  description,
  features,
  href,
}) {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      className="rounded-3xl border border-white/10 bg-white/[0.03] p-7"
    >
      <div className="flex items-start justify-between gap-4">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
          {icon}
        </div>

        <span className="rounded-full border border-white/10 px-3 py-1 text-xs font-bold text-gray-500">
          {label}
        </span>

      </div>

      <h3 className="mt-7 text-2xl font-black">
        {title}
      </h3>

      <p className="mt-3 leading-7 text-gray-500">
        {description}
      </p>

      <div className="mt-7 space-y-3">
        {features.map((feature) => (
          <div
            key={feature}
            className="flex items-center gap-3 text-sm text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
            {feature}
          </div>
        ))}
      </div>

      <Link
        to={href}
        className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-indigo-400 transition hover:text-indigo-300"
      >
        View Advertising Options
        <ArrowRight className="h-4 w-4" />
      </Link>

    </motion.div>
  );
}


function Benefit({ icon, title, text }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">

      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
        {icon}
      </div>

      <h3 className="mt-6 font-bold">
        {title}
      </h3>

      <p className="mt-3 text-sm leading-7 text-gray-500">
        {text}
      </p>

    </div>
  );
}
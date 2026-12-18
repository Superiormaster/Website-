import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Lock,
  UserCheck,
  Eye,
  Flag,
  Headphones,
} from "lucide-react";

export default function TribeSafety() {
  const sections = [
    {
      icon: UserCheck,
      title: "Account Protection",
      text: "Users should protect their login credentials and account access.",
      points: [
        "Use a strong, unique password.",
        "Never share your password or authentication codes.",
        "Sign out of devices you no longer use.",
        "Report suspicious account activity.",
      ],
    },
    {
      icon: Lock,
      title: "Privacy and Personal Data",
      text: "Be thoughtful about the personal information you share.",
      points: [
        "Avoid publishing sensitive personal information.",
        "Do not share another person's private information without permission.",
        "Review the information displayed on your profile.",
        "Use available blocking and privacy controls where appropriate.",
      ],
    },
    {
      icon: Eye,
      title: "Safe Interactions",
      text: "Not every person you encounter online is trustworthy.",
      points: [
        "Be careful when communicating with people you do not know.",
        "Do not send money to people you have not independently verified.",
        "Be cautious of suspicious links and unexpected offers.",
        "Do not share passwords or financial credentials in messages.",
      ],
    },
    {
      icon: Flag,
      title: "Reporting and Blocking",
      text: "Users should report harmful activity rather than engage in retaliation.",
      points: [
        "Report harassment, threats, scams, and abusive content.",
        "Use blocking features to restrict unwanted interactions where available.",
        "Preserve relevant evidence when reporting serious incidents.",
        "Contact appropriate authorities if you face an immediate threat.",
      ],
    },
    {
      icon: ShieldCheck,
      title: "Content and Community Safety",
      text: "Tribe expects users to follow its community standards.",
      points: [
        "Do not publish illegal or exploitative content.",
        "Do not promote violence or targeted harassment.",
        "Do not impersonate other users.",
        "Do not use communities to facilitate fraud or abuse.",
      ],
    },
  ];

  return (
    <main className="min-h-screen bg-gray-900 text-white">
      <section className="px-6 py-16 sm:py-24">
        <div className="mx-auto max-w-4xl">

          <header className="border-b border-white/10 pb-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-blue-400">
              <ShieldCheck size={27} />
            </div>

            <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-blue-400">
              Your Safety Matters
            </p>

            <h1 className="mt-3 text-4xl font-black sm:text-5xl">
              Tribe Safety & Security
            </h1>

            <p className="mt-5 leading-8 text-gray-400">
              Our goal is to provide an environment where people can discover
              communities, communicate, share content, and build meaningful
              connections responsibly.
            </p>

            <p className="mt-4 text-sm text-gray-500">
              Last updated: December 17, 2026
            </p>
          </header>

          <section className="mt-10 rounded-2xl border border-blue-400/20 bg-blue-500/5 p-6">
            <Headphones className="h-7 w-7 text-blue-400" />

            <h2 className="mt-4 text-xl font-bold">
              Your Safety Is a Shared Responsibility
            </h2>

            <p className="mt-3 leading-8 text-gray-400">
              We work to maintain a safer platform, but users should also
              exercise care when interacting with others online. Never assume
              that someone is trustworthy solely because they have a Tribe
              account.
            </p>
          </section>

          <div className="mt-12 space-y-12">
            {sections.map((section) => {
              const Icon = section.icon;

              return (
                <section key={section.title}>
                  <div className="flex items-center gap-3">
                    <Icon className="h-6 w-6 text-blue-400" />

                    <h2 className="text-xl font-bold sm:text-2xl">
                      {section.title}
                    </h2>
                  </div>

                  <p className="mt-4 leading-8 text-gray-400">
                    {section.text}
                  </p>

                  <ul className="mt-5 space-y-3 text-gray-400">
                    {section.points.map((point) => (
                      <li key={point} className="flex gap-3">
                        <span className="text-blue-400">•</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>

          <section className="mt-14 border-t border-white/10 pt-10">
            <h2 className="text-2xl font-bold">
              Need Help?
            </h2>

            <p className="mt-4 leading-8 text-gray-400">
              If you experience a safety or security issue, report it through
              the available reporting tools or contact our support team.
            </p>

            <a
              href="mailto:ejeziepaschal@gmail.com"
              className="mt-6 inline-flex rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-500"
            >
              Contact Support
            </a>
          </section>

          <section className="mt-10">
            <Link
              to="/guidelines"
              className="text-sm font-bold text-blue-400 hover:underline"
            >
              Read Tribe Community Guidelines →
            </Link>
          </section>

        </div>
      </section>
    </main>
  );
}
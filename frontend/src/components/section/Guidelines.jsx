import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Users,
  MessageCircle,
  AlertTriangle,
  Heart,
  Flag,
  Lock,
} from "lucide-react";

export default function Guidelines() {
  const sections = [
    {
      icon: Heart,
      title: "1. Treat Everyone with Respect",
      text: "Tribe is designed to help people connect and discover others with shared interests. Treat other members with dignity, regardless of their background, opinions, identity, or interests.",
      points: [
        "Do not harass, threaten, intimidate, or bully other users.",
        "Do not engage in targeted humiliation or persistent unwanted contact.",
        "Respect other people's boundaries and decisions.",
        "Disagreements are allowed, but personal attacks are not.",
      ],
    },
    {
      icon: ShieldCheck,
      title: "2. No Hate or Discrimination",
      text: "Content or behaviour that promotes hatred, discrimination, or violence against individuals or groups is not permitted.",
      points: [
        "Do not promote violence against protected groups.",
        "Do not use slurs or dehumanising language to attack people.",
        "Do not encourage discrimination or persecution.",
      ],
    },
    {
      icon: Users,
      title: "3. Communities and Participation",
      text: "Communities should provide spaces where people can discuss interests, share knowledge, and participate constructively.",
      points: [
        "Respect community rules and moderators.",
        "Do not disrupt communities through spam or deliberate interference.",
        "Do not impersonate community administrators.",
        "Do not use communities to coordinate illegal activities.",
      ],
    },
    {
      icon: MessageCircle,
      title: "4. Messaging and Communication",
      text: "Private messaging, voice messages, and calls should be used responsibly.",
      points: [
        "Do not send threats, harassment, or abusive messages.",
        "Do not repeatedly contact someone who has asked you to stop.",
        "Do not distribute another person's private conversations without permission, except where lawful reporting or safety needs apply.",
        "Do not use messaging features for scams or unsolicited spam.",
      ],
    },
    {
      icon: AlertTriangle,
      title: "5. Prohibited Content",
      text: "Users must not publish, upload, or distribute content that violates applicable laws or puts other users at risk.",
      points: [
        "Sexual exploitation or abuse of minors.",
        "Non-consensual intimate imagery.",
        "Credible threats or encouragement of violence.",
        "Fraudulent schemes, phishing, and impersonation.",
        "Malware, malicious links, or harmful software.",
        "Content that facilitates human trafficking or exploitation.",
        "Content that infringes intellectual property rights.",
      ],
    },
    {
      icon: Lock,
      title: "6. Privacy and Personal Information",
      text: "Respect the privacy of other members and protect your own information.",
      points: [
        "Do not publish another person's private information without permission.",
        "Do not expose addresses, phone numbers, passwords, or financial information.",
        "Do not attempt to access another user's account.",
        "Do not use Tribe to stalk, threaten, or monitor people.",
      ],
    },
    {
      icon: Flag,
      title: "7. Spam, Fraud and Manipulation",
      text: "Tribe should be used for genuine social interaction and participation.",
      points: [
        "Do not create accounts to deceive or manipulate users.",
        "Do not distribute fraudulent investment or financial schemes.",
        "Do not artificially manipulate engagement or platform activity.",
        "Do not use automated systems to abuse platform features.",
      ],
    },
  ];

  return (
    <main className="min-h-screen bg-gray-900 text-white">
      <section className="relative px-6 py-16 sm:py-24">
        <div className="mx-auto max-w-4xl">

          <div className="border-b border-white/10 pb-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-500/10 text-cyan-400">
              <ShieldCheck size={27} />
            </div>

            <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-cyan-400">
              Tribe Community Standards
            </p>

            <h1 className="mt-3 text-4xl font-black sm:text-5xl">
              Community Guidelines
            </h1>

            <p className="mt-5 leading-8 text-gray-400">
              Tribe brings people together through shared interests,
              communities, conversations, and discovery. These guidelines
              explain the behaviour expected from everyone using the platform.
            </p>

            <p className="mt-4 text-sm text-gray-500">
              Last updated: December 17, 2026
            </p>
          </div>

          <div className="mt-10 rounded-2xl border border-cyan-400/20 bg-cyan-500/5 p-6">
            <h2 className="text-xl font-bold">Our Community Principle</h2>
            <p className="mt-3 leading-8 text-gray-400">
              Everyone should be able to participate in Tribe without
              experiencing harassment, exploitation, threats, discrimination,
              or deliberate abuse. Using Tribe means agreeing to respect these
              standards.
            </p>
          </div>

          <div className="mt-12 space-y-12">
            {sections.map((section) => {
              const Icon = section.icon;

              return (
                <section key={section.title}>
                  <div className="flex items-center gap-3">
                    <Icon className="h-6 w-6 text-cyan-400" />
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
                        <span className="text-cyan-400">•</span>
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
              Reporting Violations
            </h2>

            <p className="mt-4 leading-8 text-gray-400">
              If you encounter content or behaviour that violates these
              guidelines, use the available reporting features in Tribe or
              contact our support team. Provide relevant information so that
              the issue can be reviewed.
            </p>

            <p className="mt-4 leading-8 text-gray-400">
              Reports may be reviewed and appropriate action may be taken,
              including content removal, feature restrictions, account
              suspension, or permanent account termination, depending on
              the circumstances.
            </p>
          </section>

          <section className="mt-10 rounded-3xl border border-white/10 bg-white/[0.03] p-7">
            <h2 className="text-xl font-bold">
              Related Policies
            </h2>

            <div className="mt-5 flex flex-wrap gap-4 text-sm">
              <Link to="/privacy" className="text-cyan-400 hover:underline">
                Privacy Policy →
              </Link>

              <Link to="/terms" className="text-cyan-400 hover:underline">
                Terms and Conditions →
              </Link>

              <Link to="/tribe-safety" className="text-cyan-400 hover:underline">
                Safety and Security →
              </Link>
            </div>
          </section>

        </div>
      </section>
    </main>
  );
}
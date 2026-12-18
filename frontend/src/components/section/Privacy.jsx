import { Link } from "react-router-dom"
import {
  Database,
  Mail,
  ShieldCheck,
  UserCheck,
} from "lucide-react"

export default function PrivacyPolicy() {
  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-gray-900 text-white">

      <div className="pointer-events-none absolute left-[-12rem] top-20 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />
      <div className="pointer-events-none absolute right-[-12rem] top-[40%] h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]" />

      <section className="relative px-6 py-12 sm:py-28">
        <div className="mx-auto max-w-4xl">

          <header className="border-b border-white/10 pb-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-blue-400">
              <ShieldCheck className="h-6 w-6" />
            </div>

            <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-blue-400">
              Legal
            </p>

            <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
              Privacy Policy
            </h1>

            <p className="mt-5 text-sm leading-7 text-gray-500">
              Last updated: December 17, 2026
            </p>
          </header>

          <div className="space-y-12 pt-12">

            <section>
              <h2 className="text-2xl font-black">
                1. Introduction
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Superior Master International ("Superior Master",
                "we", "our", or "us") is a digital company that develops,
                owns, and operates digital products, platforms, and
                services.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Our digital ecosystem includes the Superior Master
                International corporate website, Superior News, and
                Tribe. These platforms provide different services and
                features, but are operated under Superior Master
                International.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                This Privacy Policy explains how information may be
                collected, used, stored, shared, and protected when
                you visit our website or use any of our platforms.
                It also explains the privacy choices available to you.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Different features and services may process different
                categories of information. The information we process
                depends on which platform you use and how you interact
                with it.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3">
                <Database className="h-5 w-5 text-blue-400" />
                <h2 className="text-2xl font-black">
                  2. Information We Collect
                </h2>
              </div>

              <p className="mt-4 leading-8 text-gray-400">
                We may collect information that you provide directly,
                information generated through your use of our services,
                and technical information supplied by your device or
                browser.
              </p>

              <h3 className="mt-6 text-lg font-bold text-white">
                A. Corporate Website
              </h3>

              <p className="mt-3 leading-8 text-gray-400">
                When you visit the Superior Master International
                website or contact us, we may collect:
              </p>

              <ul className="mt-4 space-y-3 text-gray-400">
                <li>• Your name and email address.</li>
                <li>• Phone number or other contact details you voluntarily provide.</li>
                <li>• Messages submitted through contact or inquiry forms.</li>
                <li>• Advertising, partnership, and business inquiry information.</li>
                <li>• Technical information such as IP address, browser type, and device information.</li>
              </ul>

              <h3 className="mt-6 text-lg font-bold text-white">
                B. Superior News
              </h3>

              <p className="mt-3 leading-8 text-gray-400">
                When you use Superior News, we may process:
              </p>

              <ul className="mt-4 space-y-3 text-gray-400">
                <li>• Name, username, email address, and account information.</li>
                <li>• Profile information you choose to provide.</li>
                <li>• Articles, comments, images, and other content you submit.</li>
                <li>• Newsletter subscriptions and email preferences.</li>
                <li>• Contact messages, feedback, and support requests.</li>
                <li>• Technical information about your browser, device, and use of the website.</li>
              </ul>

              <h3 className="mt-6 text-lg font-bold text-white">
                C. Tribe
              </h3>

              <p className="mt-3 leading-8 text-gray-400">
                When you create an account or use Tribe, we may process:
              </p>

              <ul className="mt-4 space-y-3 text-gray-400">
                <li>• Username, display name, email address, and account details.</li>
                <li>• Profile photos, biographies, and other profile information.</li>
                <li>• Posts, comments, reactions, reposts, and shared content.</li>
                <li>• Messages, voice messages, and communication-related information.</li>
                <li>• Images, videos, and other media you upload.</li>
                <li>• Communities you create, join, or interact with.</li>
                <li>• Device information, IP address, and security-related information.</li>
                <li>• Wallet balances, transaction records, monetization activity, and payout information where applicable.</li>
                <li>• Information necessary to provide advertising, creator, and other platform features.</li>
              </ul>

              <p className="mt-5 leading-8 text-gray-400">
                Some information is necessary to provide particular
                features. If you choose not to provide it, certain
                services or functions may not be available.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                3. How We Use Information
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                We may use information for legitimate operational,
                security, service delivery, and business purposes,
                including:
              </p>

              <ul className="mt-5 space-y-3 text-gray-400">
                <li>• Creating, maintaining, and managing user accounts.</li>
                <li>• Providing news, social networking, communication, and community features.</li>
                <li>• Displaying and managing content submitted by users.</li>
                <li>• Processing advertising, monetization, wallet, and payment-related activities.</li>
                <li>• Responding to questions, complaints, and support requests.</li>
                <li>• Improving platform performance, reliability, and user experience.</li>
                <li>• Detecting fraud, spam, unauthorized access, and other abuse.</li>
                <li>• Protecting users, our platforms, and our business operations.</li>
                <li>• Complying with legal and regulatory requirements.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                4. Public Content and Private Communications
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Content you publish publicly on Superior News or Tribe
                may be visible to other users and, depending on the
                platform and its settings, may be accessible to people
                outside your account or community.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Public content may be copied, shared, or redistributed
                by other people. We cannot control how third parties
                use information that you intentionally make public.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Private messages and other restricted communications
                are intended for their designated participants.
                However, users may report communications, and we may
                process relevant information when necessary to
                investigate abuse, enforce our rules, protect users,
                or comply with legal obligations.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                5. Cookies and Similar Technologies
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Our websites and services may use cookies, local
                storage, session technologies, pixels, or similar
                technologies to:
              </p>

              <ul className="mt-5 space-y-3 text-gray-400">
                <li>• Maintain sessions and authentication.</li>
                <li>• Remember preferences and settings.</li>
                <li>• Improve functionality and performance.</li>
                <li>• Understand website and platform usage.</li>
                <li>• Support security and fraud prevention.</li>
                <li>• Support advertising or measurement where applicable.</li>
              </ul>

              <p className="mt-4 leading-8 text-gray-400">
                You may manage cookies through your browser settings.
                Disabling certain technologies may affect the
                availability or functionality of some services.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                6. Payments, Wallets and Monetization
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Certain Tribe features may involve wallets, virtual
                balances, monetization, rewards, advertising payments,
                or payout requests.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Where these features are used, we may process
                transaction records, payment references, payout
                requests, account verification information, and
                necessary payment details.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Payment processing may involve third-party payment
                providers, financial institutions, or other service
                providers. Their processing of information is also
                governed by their applicable privacy policies and
                terms.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                We may retain transaction and financial records for
                accounting, fraud prevention, dispute resolution,
                security, and legal compliance, even where an account
                is deactivated or deleted.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                7. Sharing of Information
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                We do not intend to sell your personal information.
                We may share information where reasonably necessary
                for the operation and protection of our services.
              </p>

              <ul className="mt-5 space-y-3 text-gray-400">
                <li>
                  • <strong className="text-white">Service providers:</strong>{" "}
                  Hosting, infrastructure, media storage, email,
                  security, analytics, and technical service providers.
                </li>

                <li>
                  • <strong className="text-white">Payment providers:</strong>{" "}
                  Providers and financial institutions involved in
                  processing payments or payouts.
                </li>

                <li>
                  • <strong className="text-white">Other users:</strong>{" "}
                  Information you choose to publish or share through
                  public platform features.
                </li>

                <li>
                  • <strong className="text-white">Legal authorities:</strong>{" "}
                  Where disclosure is required by law or necessary
                  to protect rights, safety, or security.
                </li>

                <li>
                  • <strong className="text-white">Business transfers:</strong>{" "}
                  Where information is involved in a merger,
                  restructuring, acquisition, or transfer of business
                  assets, subject to applicable law.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                8. Third-Party Services and Links
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Our services may connect to or rely on third-party
                websites, applications, authentication services,
                hosting providers, media services, analytics tools,
                payment providers, and other external services.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                These providers may process information according
                to their own privacy policies and terms. Superior
                Master International does not control every aspect
                of third-party data processing.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                We encourage you to review the privacy policies of
                external services you choose to use.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                9. Advertising and Analytics
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Superior Master International may provide or operate
                advertising opportunities across its platforms,
                including Superior News and Tribe.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Advertising, analytics, and measurement services
                may use technical information or other permitted
                information to deliver, measure, or improve
                advertising.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Where third-party advertising technologies are
                integrated, their providers may process information
                under their own policies and applicable laws.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-blue-400" />
                <h2 className="text-2xl font-black">
                  10. Data Security
                </h2>
              </div>

              <p className="mt-4 leading-8 text-gray-400">
                We take reasonable administrative, organizational,
                and technical measures to protect information
                against unauthorized access, alteration, loss,
                misuse, or disclosure.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                However, no internet transmission, electronic
                storage system, or online service can be guaranteed
                to be completely secure.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                11. Data Retention
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                We retain information for as long as reasonably
                necessary to provide our services and fulfil the
                purposes described in this policy.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Retention periods may depend on the type of
                information, the service involved, account status,
                security requirements, unresolved disputes, and
                applicable legal obligations.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Certain financial, transaction, security, and
                accounting records may need to be retained even
                after an account deletion request has been
                completed.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3">
                <UserCheck className="h-5 w-5 text-blue-400" />
                <h2 className="text-2xl font-black">
                  12. Your Privacy Rights and Choices
                </h2>
              </div>

              <p className="mt-4 leading-8 text-gray-400">
                Depending on your location and applicable law, you
                may have rights to:
              </p>

              <ul className="mt-5 space-y-3 text-gray-400">
                <li>• Request access to personal information we hold about you.</li>
                <li>• Request correction of inaccurate information.</li>
                <li>• Request deletion of personal information, subject to lawful retention requirements.</li>
                <li>• Object to or request restrictions on certain processing activities where applicable.</li>
                <li>• Withdraw consent where processing is based on consent.</li>
                <li>• Unsubscribe from promotional communications where applicable.</li>
              </ul>

              <p className="mt-4 leading-8 text-gray-400">
                You can also manage certain account and profile
                information through the relevant platform settings.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                For Tribe account deletion, visit our dedicated
                account deletion page:
              </p>

              <Link
                to="/delete-account"
                className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-blue-400 hover:text-blue-300"
              >
                Tribe Account Deletion
                <span>→</span>
              </Link>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                13. Children's Privacy
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Our services are subject to applicable minimum-age
                requirements. We do not knowingly collect personal
                information from children where doing so would
                violate applicable law.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                If you believe that a child has provided personal
                information in violation of applicable requirements,
                please contact us so that we can review the matter
                and take appropriate action.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                14. International Data Processing
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Our service providers or technical infrastructure
                may process or store information in countries
                different from the country in which you live.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Where required, we will take appropriate steps
                to handle such information in accordance with
                applicable data protection requirements.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                15. Changes to This Privacy Policy
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                We may update this Privacy Policy as our products,
                services, technologies, or legal obligations change.
                Any revised version will be published on this page
                with an updated date.
              </p>
            </section>

            <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-7 sm:p-9">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-blue-400" />
                <h2 className="text-2xl font-black">
                  16. Contact Us
                </h2>
              </div>

              <p className="mt-4 leading-8 text-gray-400">
                If you have questions about this Privacy Policy,
                want to exercise your privacy rights, or have
                concerns about how your information is handled,
                contact Superior Master International.
              </p>

              <a
                href="mailto:ejeziepaschal@gmail.com"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-500"
              >
                <Mail className="h-4 w-4" />
                ejeziepaschal@gmail.com
              </a>

              <div className="mt-6 flex flex-wrap gap-4 text-sm">
                <Link to="/terms" className="text-blue-400 hover:text-blue-300">
                  Terms & Conditions
                </Link>

                <Link to="/guidelines" className="text-blue-400 hover:text-blue-300">
                  Community Guidelines
                </Link>

                <Link to="/contact" className="text-blue-400 hover:text-blue-300">
                  Contact Page
                </Link>
              </div>
            </section>

          </div>
        </div>
      </section>
    </main>
  )
}
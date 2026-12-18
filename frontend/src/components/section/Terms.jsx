import { Link } from "react-router-dom"
import {
  FileText,
  Mail,
  ShieldCheck,
  Wallet,
} from "lucide-react"

export default function TermsAndConditions() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-gray-900 text-white">

      <div className="pointer-events-none absolute left-[-12rem] top-20 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />
      <div className="pointer-events-none absolute right-[-12rem] top-[45%] h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]" />

      <section className="relative px-6 py-12 sm:py-28">
        <div className="mx-auto max-w-4xl">

          <header className="border-b border-white/10 pb-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-blue-400">
              <FileText className="h-6 w-6" />
            </div>

            <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-blue-400">
              Legal
            </p>

            <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
              Terms & Conditions
            </h1>

            <p className="mt-5 text-sm leading-7 text-gray-500">
              Last updated: December 17, 2026
            </p>
          </header>

          <div className="space-y-12 pt-12">

            <section>
              <h2 className="text-2xl font-black">
                1. Acceptance of These Terms
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Welcome to Superior Master International
                ("Superior Master", "we", "our", or "us").
                These Terms & Conditions govern your access to
                and use of our corporate website, digital
                platforms, products, and services.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                By accessing or using any service operated by
                Superior Master International, you agree to
                the terms that apply to that service.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                If you do not agree with these Terms, you should
                discontinue using the relevant service.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                2. About Superior Master International
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Superior Master International is a digital
                company that develops, owns, and operates
                digital products, platforms, and services.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Our digital ecosystem includes:
              </p>

              <ul className="mt-5 space-y-4 text-gray-400">
                <li>
                  <strong className="text-white">Superior Master International:</strong>{" "}
                  Our corporate website and central company
                  presence.
                </li>

                <li>
                  <strong className="text-white">Superior News:</strong>{" "}
                  Our news and publishing platform, providing
                  news, articles, and related content.
                </li>

                <li>
                  <strong className="text-white">Tribe:</strong>{" "}
                  Our social discovery platform, providing
                  social interaction, profiles, communities,
                  messaging, content sharing, and other features.
                </li>
              </ul>

              <p className="mt-4 leading-8 text-gray-400">
                Each platform may provide additional features
                and platform-specific rules. These Terms should
                be read together with any applicable platform
                policies and guidelines.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                3. Eligibility and Accounts
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                You must meet the minimum age and legal
                eligibility requirements applicable to the
                service you use.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Where account registration is required, you
                agree to provide accurate information and
                maintain the security of your login credentials.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                You are responsible for activity carried out
                through your account. You should notify us
                promptly if you believe your account has been
                accessed without authorization.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                4. Acceptable Use
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                You agree to use our websites and platforms
                lawfully and responsibly.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                You must not:
              </p>

              <ul className="mt-5 space-y-3 text-gray-400">
                <li>• Violate applicable laws or regulations.</li>
                <li>• Harass, threaten, abuse, or exploit other users.</li>
                <li>• Publish unlawful, fraudulent, or harmful content.</li>
                <li>• Impersonate another person or organization.</li>
                <li>• Distribute spam, scams, or malicious software.</li>
                <li>• Attempt unauthorized access to accounts, systems, or servers.</li>
                <li>• Interfere with the security, availability, or operation of our services.</li>
                <li>• Misuse advertising, payment, contact, or other platform features.</li>
                <li>• Violate the intellectual property or privacy rights of others.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                5. User Content and Responsibility
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Certain platforms, including Superior News
                and Tribe, allow users to submit, upload,
                publish, or share content.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                You retain ownership of content that you
                legally own. However, by submitting content,
                you grant the relevant platform a non-exclusive,
                worldwide, royalty-free license to host,
                store, display, reproduce, distribute, and
                make that content available as reasonably
                necessary to operate, maintain, and provide
                the platform's features.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                This license is limited to the purposes of
                providing and operating the service and does
                not transfer ownership of your content to
                Superior Master International.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                You are responsible for ensuring that you
                have the rights and permissions necessary
                to publish the content you submit.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                6. Platform-Specific Rules
              </h2>

              <h3 className="mt-5 text-lg font-bold text-white">
                A. Superior News
              </h3>

              <p className="mt-3 leading-8 text-gray-400">
                Users of Superior News must not submit
                unlawful, defamatory, misleading, abusive,
                plagiarized, or rights-infringing content.
                Users must respect the rights of writers,
                publishers, and other content owners.
              </p>

              <h3 className="mt-6 text-lg font-bold text-white">
                B. Tribe
              </h3>

              <p className="mt-3 leading-8 text-gray-400">
                Tribe provides social features that may
                include profiles, posts, communities,
                messaging, media sharing, creator features,
                and other interactive services.
              </p>

              <p className="mt-3 leading-8 text-gray-400">
                Users must respect other members, follow
                community rules, and avoid harassment,
                impersonation, scams, threats, and abusive
                behavior.
              </p>

              <p className="mt-3 leading-8 text-gray-400">
                We may remove content, restrict features,
                or take action against accounts that violate
                our Terms or Community Guidelines.
              </p>

              <div className="mt-5 flex flex-wrap gap-4 text-sm">
                <Link to="/guidelines" className="font-bold text-blue-400 hover:text-blue-300">
                  Community Guidelines →
                </Link>

                <Link to="/tribe-safety" className="font-bold text-blue-400 hover:text-blue-300">
                  Tribe Safety →
                </Link>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                7. Intellectual Property
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                The Superior Master International name,
                branding, logos, designs, software, website
                materials, and other original intellectual
                property are owned by or licensed to
                Superior Master International unless
                otherwise stated.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                You may not copy, modify, distribute,
                reproduce, sell, or commercially exploit
                protected materials without appropriate
                authorization.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3">
                <Wallet className="h-5 w-5 text-blue-400" />
                <h2 className="text-2xl font-black">
                  8. Tribe Wallets, Monetization and Payments
                </h2>
              </div>

              <p className="mt-4 leading-8 text-gray-400">
                Tribe may provide wallet, reward, creator
                monetization, advertising, and payout features.
                Availability of these features may depend on
                eligibility, verification, platform rules,
                and applicable requirements.
              </p>

              <h3 className="mt-6 text-lg font-bold text-white">
                A. Wallet and Transaction Records
              </h3>

              <p className="mt-3 leading-8 text-gray-400">
                Wallet balances and transaction records
                must be used in accordance with the
                applicable platform rules. Users must not
                manipulate transactions, exploit system
                vulnerabilities, or engage in fraudulent
                activity.
              </p>

              <h3 className="mt-6 text-lg font-bold text-white">
                B. Monetization Eligibility
              </h3>

              <p className="mt-3 leading-8 text-gray-400">
                Access to monetization and payout features
                may require eligibility checks, account
                verification, compliance with platform
                policies, and approval by the relevant
                platform processes.
              </p>

              <p className="mt-3 leading-8 text-gray-400">
                Submitting a monetization or payout request
                does not guarantee approval or payment.
              </p>

              <h3 className="mt-6 text-lg font-bold text-white">
                C. Monetization Payout Processing Period
              </h3>

              <p className="mt-3 leading-8 text-gray-400">
                Once a monetization payout request is
                submitted, processing and successful payment
                may take up to seven (7) days, depending
                on when the request is made and the time
                required for review and processing.
              </p>

              <p className="mt-3 leading-8 text-gray-400">
                If a request is reviewed and approved before
                the seven-day processing period expires,
                payment may be completed earlier. Users
                do not necessarily have to wait for the
                full seven days where approval and payment
                processing are completed sooner.
              </p>

              <p className="mt-3 leading-8 text-gray-400">
                If a monetization payout request is not
                approved, the amount covered by that
                request will be returned to the user's
                available Tribe balance, subject to
                transaction verification and reconciliation.
              </p>

              <p className="mt-3 leading-8 text-gray-400">
                The seven-day period is a processing
                timeframe and should not be interpreted
                as a guarantee that every request will
                be approved or paid.
              </p>

              <h3 className="mt-6 text-lg font-bold text-white">
                D. Accurate Payment Information
              </h3>

              <p className="mt-3 leading-8 text-gray-400">
                Users are responsible for providing
                accurate and valid payout information.
                Incorrect, incomplete, or unverified
                payment details may delay processing
                or prevent successful payment.
              </p>

              <h3 className="mt-6 text-lg font-bold text-white">
                E. Fraud and Reversals
              </h3>

              <p className="mt-3 leading-8 text-gray-400">
                We may investigate suspicious transactions,
                delay processing, restrict payout access,
                or reverse transactions where necessary
                to address fraud, errors, unauthorized
                activity, or legal requirements.
              </p>

              <p className="mt-3 leading-8 text-gray-400">
                Financial records may be retained where
                necessary for accounting, security,
                dispute resolution, and legal compliance.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                9. Advertising and Commercial Services
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Superior Master International may provide
                advertising, sponsorship, promotional,
                partnership, and other commercial
                opportunities across its platforms.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Advertising requests, campaign submissions,
                or business inquiries do not automatically
                create a contract or guarantee publication,
                placement, reach, or results.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Specific advertising arrangements may be
                governed by separate campaign terms,
                payment conditions, and written agreements.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                10. Third-Party Services
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Our services may integrate or link to
                third-party websites, applications,
                payment providers, hosting providers,
                app stores, and other external services.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Those services are governed by their own
                terms, conditions, and policies. We are
                not responsible for services or content
                that we do not control.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                11. Account Suspension and Termination
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                We may investigate suspected violations
                and take appropriate action where necessary
                to protect our platforms, users, and
                business operations.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Actions may include removing content,
                restricting features, suspending accounts,
                or permanently terminating access where
                justified by the circumstances and
                applicable law.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Users may also choose to stop using our
                services and request account deletion
                through the applicable account deletion
                process.
              </p>

              <Link
                to="/delete-account"
                className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-blue-400 hover:text-blue-300"
              >
                Account Deletion Information →
              </Link>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                12. Service Availability and Changes
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                We aim to provide reliable services but
                do not guarantee uninterrupted availability.
                Features may occasionally be unavailable
                because of maintenance, technical issues,
                security concerns, or circumstances beyond
                our reasonable control.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                We may modify, improve, suspend, or
                discontinue features where reasonably
                necessary for development, security,
                business operations, or legal compliance.
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-blue-400" />
                <h2 className="text-2xl font-black">
                  13. Disclaimer
                </h2>
              </div>

              <p className="mt-4 leading-8 text-gray-400">
                Our websites and platforms are provided
                on an "as is" and "as available" basis
                to the extent permitted by applicable law.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                We do not guarantee that every service
                will always be available, uninterrupted,
                error-free, or completely secure.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Content submitted by users represents
                the views and responsibility of the
                relevant users and does not necessarily
                represent the views of Superior Master
                International.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                14. Limitation of Liability
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                To the fullest extent permitted by
                applicable law, Superior Master
                International will not be responsible
                for indirect, incidental, special, or
                consequential losses arising from
                your use of our services.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Nothing in these Terms excludes or
                limits liability where such exclusion
                or limitation is prohibited by law.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                15. Indemnification
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                To the extent permitted by applicable
                law, you agree to be responsible for
                claims, losses, damages, and reasonable
                expenses arising from your unlawful use
                of our services, violation of these
                Terms, or infringement of another
                person's rights.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                16. Privacy
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                Our collection and processing of
                personal information is explained in
                our Privacy Policy.
              </p>

              <Link
                to="/privacy"
                className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-blue-400 hover:text-blue-300"
              >
                Read our Privacy Policy →
              </Link>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                17. Governing Law
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                These Terms shall be interpreted in
                accordance with applicable laws of
                Nigeria, subject to any mandatory
                legal protections or rights that
                apply to users in other jurisdictions.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Disputes shall be handled by courts
                with appropriate jurisdiction,
                subject to applicable law.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                18. Severability
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                If any part of these Terms is found
                to be invalid or unenforceable, the
                remaining provisions will continue
                to apply to the extent permitted
                by law.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black">
                19. Changes to These Terms
              </h2>

              <p className="mt-4 leading-8 text-gray-400">
                We may update these Terms as our
                products, services, business
                operations, or legal obligations
                change.
              </p>

              <p className="mt-4 leading-8 text-gray-400">
                Updated versions will be published
                on this page with a revised date.
                Continued use of a service after
                revised terms become effective
                constitutes acceptance where
                permitted by applicable law.
              </p>
            </section>

            <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-7 sm:p-9">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-blue-400" />
                <h2 className="text-2xl font-black">
                  20. Contact Us
                </h2>
              </div>

              <p className="mt-4 leading-8 text-gray-400">
                For questions about these Terms,
                Superior News, Tribe, advertising,
                partnerships, or other business
                matters, contact Superior Master
                International.
              </p>

              <a
                href="mailto:ejeziepaschal@gmail.com"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-500"
              >
                <Mail className="h-4 w-4" />
                ejeziepaschal@gmail.com
              </a>
            </section>

          </div>
        </div>
      </section>
    </main>
  )
}
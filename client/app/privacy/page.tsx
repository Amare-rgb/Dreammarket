"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

interface Section {
  titleKey: string;
  titleFallback: string;
  bodyKey: string;
  bodyFallback: string;
}

const SECTIONS: Section[] = [
  {
    titleKey: "privacy.s1_title",
    titleFallback: "1. Information We Collect",
    bodyKey: "privacy.s1_body",
    bodyFallback:
      "We collect information you provide directly: name, email, phone number, delivery address, order details, and payment proof (screenshots/receipts). We also collect technical data such as IP address, browser type, and pages visited to keep the platform secure and improve your experience.",
  },
  {
    titleKey: "privacy.s2_title",
    titleFallback: "2. How We Use Your Information",
    bodyKey: "privacy.s2_body",
    bodyFallback:
      "We use your information to process and deliver orders, verify payments, send order and delivery updates via SMS/email, provide customer support, prevent fraud, and comply with legal obligations. We do not sell your personal data.",
  },
  {
    titleKey: "privacy.s3_title",
    titleFallback: "3. Location & GPS Data",
    bodyKey: "privacy.s3_body",
    bodyFallback:
      "With your permission, we access your device location at checkout to detect your delivery region and calculate accurate delivery fees. Location is used only for delivery purposes and is stored with your order. You may instead select a delivery region manually.",
  },
  {
    titleKey: "privacy.s4_title",
    titleFallback: "4. Cookies & Tracking",
    bodyKey: "privacy.s4_body",
    bodyFallback:
      "We use cookies and local storage to keep you signed in, remember your cart, and remember site settings such as language and theme. You can clear cookies via your browser settings, though some features may stop working.",
  },
  {
    titleKey: "privacy.s5_title",
    titleFallback: "5. Sharing & Disclosure",
    bodyKey: "privacy.s5_body",
    bodyFallback:
      "We share data only as needed: with delivery personnel to fulfill your order, with payment/verification providers to confirm transactions, and with authorities when legally required. Service providers are bound to protect your data.",
  },
  {
    titleKey: "privacy.s6_title",
    titleFallback: "6. Data Security",
    bodyKey: "privacy.s6_body",
    bodyFallback:
      "We use reasonable technical and organizational measures — including encrypted connections (HTTPS), hashed passwords, and access controls — to protect your data. No method of transmission or storage is 100% secure, but we work to safeguard your information.",
  },
  {
    titleKey: "privacy.s7_title",
    titleFallback: "7. Data Retention",
    bodyKey: "privacy.s7_body",
    bodyFallback:
      "We keep your account and order data for as long as your account is active and as needed for legal, accounting, and dispute-resolution purposes. You may request deletion of your account and associated data by contacting us.",
  },
  {
    titleKey: "privacy.s8_title",
    titleFallback: "8. Your Rights",
    bodyKey: "privacy.s8_body",
    bodyFallback:
      "You may access, correct, or delete your personal data, and opt out of marketing messages at any time. To exercise these rights, email support@dreammoredigitals.com. We will respond within a reasonable time.",
  },
  {
    titleKey: "privacy.s9_title",
    titleFallback: "9. Children's Privacy",
    bodyKey: "privacy.s9_body",
    bodyFallback:
      "Dream More is not directed at children under 13, and we do not knowingly collect personal data from them. If you believe a child has provided us data, contact us and we will delete it.",
  },
  {
    titleKey: "privacy.s10_title",
    titleFallback: "10. Changes & Contact",
    bodyKey: "privacy.s10_body",
    bodyFallback:
      "We may update this policy from time to time; the latest version will always be on this page. Questions or concerns? Contact us at support@dreammoredigitals.com or +251 993 132 122.",
  },
];

export default function PrivacyPage() {
  const { t } = useLanguage();

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <section className="relative overflow-hidden bg-[#20283a] px-5 py-20 text-center text-white sm:py-24">
        <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-[#F47822]/20 blur-3xl" />
        <div className="relative mx-auto max-w-3xl">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-[#ffad72]">
            {t("privacy.hero_eyebrow", "Legal")}
          </p>
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
            {t("privacy.hero_title", "Privacy Policy")}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-6 text-white/70 sm:text-base">
            {t(
              "privacy.hero_description",
              "This policy explains what information Dream More Affiliate Market collects, how we use it, and the choices you have."
            )}
          </p>
          <p className="mt-4 text-xs text-white/50">
            {t("privacy.last_updated", "Last updated: December 2, 2026")}
          </p>
        </div>
      </section>

      <section className="px-5 py-14 sm:py-16">
        <div className="mx-auto max-w-3xl space-y-8">
          {SECTIONS.map((s) => (
            <article
              key={s.titleKey}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
            >
              <h2 className="text-lg font-bold text-[#20283a]">
                {t(s.titleKey, s.titleFallback)}
              </h2>
              <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
                {t(s.bodyKey, s.bodyFallback)}
              </p>
            </article>
          ))}

          <div className="rounded-2xl border border-[#f0e8d8] bg-[#faf6ee] p-6 text-center sm:p-8">
            <p className="text-sm text-slate-600">
              {t("privacy.related_prefix", "Also see our")}{" "}
              <Link href="/terms" className="font-semibold text-[#d75e18] hover:underline">
                {t("privacy.terms_link", "Terms & Conditions")}
              </Link>
              {t("privacy.related_suffix", "for the rules of using our platform.")}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

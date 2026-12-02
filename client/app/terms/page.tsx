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
    titleKey: "terms.s1_title",
    titleFallback: "1. Acceptance of Terms",
    bodyKey: "terms.s1_body",
    bodyFallback:
      "By accessing or using Dream More Affiliate Market (\"Dream More\", \"we\", \"us\"), you agree to be bound by these Terms & Conditions and our Privacy Policy. If you do not agree, please do not use the platform. We may update these terms at any time; continued use after changes constitutes acceptance.",
  },
  {
    titleKey: "terms.s2_title",
    titleFallback: "2. Account Registration & Security",
    bodyKey: "terms.s2_body",
    bodyFallback:
      "You must provide accurate registration information and keep your password confidential. You are responsible for all activity under your account. Notify us immediately at support@dreammoredigitals.com if you suspect unauthorized access. We may suspend accounts that violate these terms.",
  },
  {
    titleKey: "terms.s3_title",
    titleFallback: "3. Products, Orders & Pricing",
    bodyKey: "terms.s3_body",
    bodyFallback:
      "We strive to display products, prices, and availability accurately, but errors may occur. Product images are for illustration; actual items may vary slightly. We reserve the right to correct pricing or stock errors and to cancel orders affected by such errors before shipment.",
  },
  {
    titleKey: "terms.s4_title",
    titleFallback: "4. Payment & Verification",
    bodyKey: "terms.s4_body",
    bodyFallback:
      "Orders are placed with cash-on-delivery or manual payment proof (e.g., Telebirr/CBE transfer screenshot). Payment is verified by our team or automated checks before dispatch. Providing false payment proof is fraud and will result in order cancellation and account suspension.",
  },
  {
    titleKey: "terms.s5_title",
    titleFallback: "5. Delivery & Shipping",
    bodyKey: "terms.s5_body",
    bodyFallback:
      "Delivery fees and estimated times depend on your detected or selected delivery region. Delivery estimates are not guarantees. Risk passes to you once the order is handed to the courier or delivered to your address.",
  },
  {
    titleKey: "terms.s6_title",
    titleFallback: "6. Returns, Refunds & Cancellations",
    bodyKey: "terms.s6_body",
    bodyFallback:
      "You may cancel an order before it is dispatched by contacting us. Returns are accepted for damaged, defective, or incorrect items within 7 days of delivery, subject to inspection. Refunds are issued to the original payment method or as store credit where applicable.",
  },
  {
    titleKey: "terms.s7_title",
    titleFallback: "7. User Conduct",
    bodyKey: "terms.s7_body",
    bodyFallback:
      "You agree not to misuse the platform: no fraudulent orders, fake reviews, scraping, attempting to breach security, or using the service for unlawful purposes. We may remove content and suspend accounts that violate this section.",
  },
  {
    titleKey: "terms.s8_title",
    titleFallback: "8. Intellectual Property",
    bodyKey: "terms.s8_body",
    bodyFallback:
      "All content on Dream More — including text, graphics, logos, product images, and software — is owned by us or our licensors and protected by intellectual property laws. You may not copy, modify, or redistribute it without written permission.",
  },
  {
    titleKey: "terms.s9_title",
    titleFallback: "9. Disclaimers & Liability",
    bodyKey: "terms.s9_body",
    bodyFallback:
      "The platform is provided \"as is\" without warranties of any kind. To the maximum extent permitted by law, Dream More is not liable for indirect, incidental, or consequential damages, or for losses arising from delays, interruptions, or third-party services.",
  },
  {
    titleKey: "terms.s10_title",
    titleFallback: "10. Governing Law & Contact",
    bodyKey: "terms.s10_body",
    bodyFallback:
      "These terms are governed by the laws of the Federal Democratic Republic of Ethiopia. Disputes will be resolved in the courts of Addis Ababa. Questions? Contact us at support@dreammoredigitals.com or +251 993 132 122.",
  },
];

export default function TermsPage() {
  const { t } = useLanguage();

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <section className="relative overflow-hidden bg-[#20283a] px-5 py-20 text-center text-white sm:py-24">
        <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-[#F47822]/20 blur-3xl" />
        <div className="relative mx-auto max-w-3xl">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-[#ffad72]">
            {t("terms.hero_eyebrow", "Legal")}
          </p>
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
            {t("terms.hero_title", "Terms & Conditions")}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-6 text-white/70 sm:text-base">
            {t(
              "terms.hero_description",
              "Please read these terms carefully before using Dream More Affiliate Market. They explain your rights and responsibilities when shopping with us."
            )}
          </p>
          <p className="mt-4 text-xs text-white/50">
            {t("terms.last_updated", "Last updated: December 2, 2026")}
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
              {t("terms.related_prefix", "Also see our")}{" "}
              <Link href="/privacy" className="font-semibold text-[#d75e18] hover:underline">
                {t("terms.privacy_link", "Privacy Policy")}
              </Link>
              {t("terms.related_suffix", "for how we handle your data.")}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

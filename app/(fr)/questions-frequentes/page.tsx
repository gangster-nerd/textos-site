import type { Metadata } from "next";
import Link from "next/link";

import { FaqAchat } from "@/components/site/FaqAchat";
import { LocaleSwitcher } from "@/components/site/LocaleSwitcher";
import { siteConfig } from "@/lib/config/site";
import { alternateLanguagesFor } from "@/lib/i18n/alternates";
import { FAQ_ACHAT } from "@/lib/i18n/faq-achat";

export const dynamic = "force-static";

const COPY = FAQ_ACHAT.fr;

export const metadata: Metadata = {
  title: COPY.titrePage,
  description: COPY.description,
  robots: { index: siteConfig.allowIndexing, follow: true },
  ...(siteConfig.allowIndexing
    ? {
        alternates: {
          canonical: "/questions-frequentes",
          languages: alternateLanguagesFor("/questions-frequentes"),
        },
      }
    : {}),
};

export default function QuestionsFrequentes() {
  return (
    <main>
      <LocaleSwitcher locale="fr" currentUrl="/questions-frequentes" />
      <h1>{COPY.titrePage}</h1>
      <FaqAchat locale="fr" />
      <p className="faq-elsewhere">
        <Link href="/faq/does-textos-automatically-verify-claims" hrefLang="en">
          TextOS vérifie-t-il automatiquement les affirmations ? (en anglais)
        </Link>
      </p>
    </main>
  );
}

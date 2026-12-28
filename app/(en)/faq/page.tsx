import Link from "next/link";
import type { Metadata } from "next";
import { FaqAchat } from "@/components/site/FaqAchat";
import { LocaleSwitcher } from "@/components/site/LocaleSwitcher";
import { alternateLanguagesFor } from "@/lib/i18n/alternates";
import { FAQ_ACHAT } from "@/lib/i18n/faq-achat";
import { siteConfig } from "@/lib/config/site";
import { loadCollection } from "@/lib/content/content-loader";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: FAQ_ACHAT.en.titrePage,
  description: FAQ_ACHAT.en.description,
  // Origine provisoire : pas de canonical (valeur inconnue = absente, jamais fausse).
  ...(siteConfig.allowIndexing ? { alternates: { canonical: "/faq", languages: alternateLanguagesFor("/faq") } } : {}),
};

export default function FaqIndex() {
  const docs = loadCollection("faq").filter(
    (d) => d.frontmatter.editorialStatus === "published"
  );

  return (
    <main>
      <LocaleSwitcher locale="en" currentUrl="/faq" />
      <h1>{FAQ_ACHAT.en.titrePage}</h1>
      <FaqAchat locale="en" />
      <h2>How TextOS measures</h2>
      <ul>
        {docs.map((doc) => (
          <li key={doc.slug}>
            <Link href={`/faq/${doc.slug}`}>{doc.frontmatter.title}</Link>
            <p>{doc.frontmatter.description}</p>
          </li>
        ))}
      </ul>

      <p className="faq-elsewhere">
        <Link href="/en#engine-measured-today">
          Which answer engine is measured today &mdash; stated on the home page
        </Link>
      </p>
    </main>
  );
}

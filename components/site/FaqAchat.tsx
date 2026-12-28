import Link from "next/link";

import { FAQ_ACHAT } from "@/lib/i18n/faq-achat";
import type { ContentLocale } from "@/lib/i18n/locales";
import { TARIFS_PAR_LOCALE } from "@/lib/i18n/tarifs-copy";

/** Les questions d'un acheteur, dans sa langue. Du texte : rien à ouvrir pour lire une réponse. */
export function FaqAchat({ locale }: { readonly locale: ContentLocale }) {
  const copy = FAQ_ACHAT[locale];
  return (
    <section aria-labelledby="avant-de-choisir" data-faq-achat>
      <h2 id="avant-de-choisir">{copy.titre}</h2>
      {copy.questions.map((q) => (
        <div key={q.id} data-question={q.id}>
          <h3>{q.question}</h3>
          <p>{q.reponse}</p>
        </div>
      ))}
      <p>
        <Link href={TARIFS_PAR_LOCALE[locale].href}>{copy.voirTarifs}</Link>
      </p>
    </section>
  );
}

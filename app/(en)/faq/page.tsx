import Link from "next/link";
import type { Metadata } from "next";
import { siteConfig } from "@/lib/config/site";
import { loadCollection } from "@/lib/content/content-loader";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Questions about how TextOS measures",
  description:
    "What TextOS automates, what it does not, and where measurement ends and judgement begins.",
  // Origine provisoire : pas de canonical (valeur inconnue = absente, jamais fausse).
  ...(siteConfig.allowIndexing ? { alternates: { canonical: "/faq" } } : {}),
};

export default function FaqIndex() {
  const docs = loadCollection("faq").filter(
    (d) => d.frontmatter.editorialStatus === "published"
  );

  return (
    <main>
      <h1>Questions about how TextOS measures</h1>
      <ul>
        {docs.map((doc) => (
          <li key={doc.slug}>
            <Link href={`/faq/${doc.slug}`}>{doc.frontmatter.title}</Link>
            <p>{doc.frontmatter.description}</p>
          </li>
        ))}
      </ul>

      {/* LE RENVOI, décidé par Marc le 26/12/2026 : « le renvoi explicite et localisé vers la
          section existante de l'accueil qui identifie le moteur couvert. Aucune nouvelle promesse
          commerciale. »

          POURQUOI IL EXISTE. Le critère `ACQ10-10` demande que le lecteur retrouve le moteur
          couvert, les limites, le coût et les conditions de l'essai. Mesuré le 26/12 sur la
          production : les LIMITES sont sur cette page même ; le COÛT et l'ESSAI sont à un clic,
          sous un libellé qui les annonce (`Pricing`). Seul le MOTEUR n'était ni là ni signalé.

          CE QU'IL NE DIT PAS. Il ne nomme pas le moteur. Répéter « Perplexity » ici créerait une
          seconde place où la réponse vit, et deux places divergent — c'est la faute que
          `LOCALISED_DOCUMENTS` a corrigée pour `hreflang`. Le renvoi dit OÙ c'est écrit, pas CE
          qui est écrit : une seule vérité, à un endroit, atteignable depuis ici.

          EXPLICITE, au sens de la décision : le libellé nomme ce qu'on va trouver ET où. Pas
          d'« en savoir plus », qui ne s'entend pas hors contexte — c'est la même règle que celle
          qui gouverne les libellés du pied de page.

          LOCALISÉ : il n'y a qu'UNE FAQ, et elle est anglaise (`app/(en)/faq`). Le renvoi pointe
          donc vers l'accueil anglais. Le jour où une FAQ française existe, elle pointera vers
          l'accueil français et l'ancre s'y posera de la même façon. */}
      <p className="faq-elsewhere">
        <Link href="/en#engine-measured-today">
          Which answer engine is measured today &mdash; stated on the home page
        </Link>
      </p>
    </main>
  );
}

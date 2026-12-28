import type { Metadata } from "next";
import Link from "next/link";

import { marqueurDeLangue, documentsServis } from "@/lib/legal/documents-legaux";

// Index des documents légaux. Il ne liste QUE les documents réellement servis par ce site : une
// page qui annoncerait un document absent serait un mensonge par omission, le même défaut que la
// page de confidentialité évite déjà en admettant son propre défaut de configuration.
//
// La LISTE n'est plus écrite ici : elle est dérivée de `lib/legal/documents-legaux`, pour que
// l'index et l'arborescence des routes ne puissent plus diverger en silence. Ce qui reste écrit
// ici, ce sont les PRÉCISIONS propres à chaque document — y compris les numéros de version, qui
// restent délibérément hors de la déclaration partagée : mesuré le 21/12/2026, `legal/cgv.md`
// compte quatre contenus distincts sur `main` déclarant tous « Version 2.0 ». Recopier ce numéro
// dans un second fichier ne le rendrait pas plus vrai, seulement plus long à corriger le jour où
// la structuration de l'en-tête, portée à Marc, sera tranchée.
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Documents légaux",
  description: "Documents légaux applicables au service TextOS.",
  robots: { index: false, follow: false },
};

/**
 * LA LANGUE DE CET INDEX, déclarée ici parce que c'est la page qui la connaît.
 *
 * Elle n'est pas déduite du groupe de routes : un composant qui devine sa locale est exactement
 * ce que ce dépôt corrige ailleurs — `SiteFooter`, `SiteHeader` et `ProductEntryCta` la reçoivent
 * toutes de l'appelant. Ici l'appelant est la page elle-même.
 */
const LANGUE_DE_CET_INDEX = "fr" as const;

/** Précisions propres à un document, affichées après son intitulé. Prose locale, pas une donnée. */
const PRECISIONS: Readonly<Record<string, React.ReactNode>> = {
  "/legal/cgv": <>— version 2.0, en vigueur le 21 novembre 2026</>,
  "/legal/offres-et-tarifs": (
    <>
      — version 1.0, en vigueur le 21 novembre 2026. Document visé à l&apos;article 2.1 (iv) des conditions générales : il
      décrit le contenu exact de chaque offre, et seul ce qui y figure est dû.
    </>
  ),
  // LE MARQUEUR DE LANGUE N'EST PLUS ICI, ET IL N'AURAIT JAMAIS DÛ Y ÊTRE.
  //
  // Cette carte portait `"/privacy": <>— en anglais</>` sous un commentaire qui affirmait : « La
  // langue est désormais portée par la déclaration, et le marqueur en découle. » Il n'en
  // découlait pas — c'était un littéral indexé par chemin, et le registre portait `langue` pour
  // les six entrées sans que la page la lise. Changer la déclaration n'aurait rien changé à
  // l'écran, en silence.
  //
  // Il est maintenant DÉRIVÉ, par `marqueurDeLangue`, et un banc éprouve la dérivation dans les
  // deux sens. Cette carte ne garde que ce qui est vraiment de la prose locale : versions et
  // renvois d'article, qui ne se déduisent d'aucun champ.
};

export default function LegalIndexPage() {
  const servis = documentsServis();

  return (
    <main>
      <article>
        <h1>Documents légaux</h1>

        {/* `ACQ10-11` — le pied des pages anglaises mène ici, sur un index français. Le lecteur
            anglophone y apprend, dans SA langue, celle des documents et laquelle fait foi.
            Rien n'est promis : c'est l'article 19.4 des CGV, cité et lié. L'absence de version
            anglaise est dite, parce que l'article mentionne une traduction que ce site ne sert pas. */}
        <p data-legal-language-note="fr">
          Ces documents sont en français, sauf la politique de confidentialité, en anglais. En cas de traduction, la
          version française prévaut (article 19.4 des conditions générales).
        </p>
        <p lang="en" data-legal-language-note="">
          These legal documents are in French, except the privacy policy. No English version of the contract is published
          on this site. If a translation differs, the French version prevails (article 19.4 of the terms,{" "}
          <Link href="/legal/cgv" lang="fr" hrefLang="fr">
            Conditions générales de vente et d&apos;utilisation
          </Link>
          ).
        </p>

        <ul>
          {servis.map((doc) => (
            <li key={doc.chemin}>
              <Link href={doc.chemin as string} lang={doc.langue === "fr" ? undefined : doc.langue}>
                {doc.intitule}
              </Link>{" "}
              {/* La langue D'ABORD, la prose locale ensuite : c'est l'information qui décide si
                  le lecteur peut lire la destination, et elle ne doit pas se perdre en fin de
                  ligne derrière un renvoi d'article. */}
              {marqueurDeLangue(doc, LANGUE_DE_CET_INDEX) !== null ? (
                <>— {marqueurDeLangue(doc, LANGUE_DE_CET_INDEX)} </>
              ) : null}
              {PRECISIONS[doc.chemin as string]}
            </li>
          ))}
        </ul>

        {/* Cette phrase reste de la PROSE et non une dérivation. Un premier jet construisait la
            liste par `join(" et ")` sur les intitulés : il rendait « Contrat de sous-traitance
            (DPA) et Liste des sous-traitants sont remis… », sans articles et avec des capitales
            en milieu de phrase. Un intitulé d'entrée de liste et un syntagme dans une phrase ne
            se déclinent pas pareil ; dériver les deux du même champ abîme l'un des deux. Le banc
            vérifie que chaque document remis sur demande est bien mentionné ici. */}
        <p>
          Le contrat de sous-traitance (DPA) et la liste des sous-traitants sont remis sur demande à l&apos;adresse de contact
          indiquée dans les conditions générales. Ils ne sont pas publiés sur ce site.
        </p>
      </article>
    </main>
  );
}

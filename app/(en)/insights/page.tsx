// CTC-CSE-CONVERGENCE-1 — /insights index.
//
// Lists everything the corpus catalog surfaces for the current environment. Production
// (allowIndexing=true) sees only published documents ; Preview sees drafts too, with a
// visible badge.
//
// CE COMMENTAIRE DISAIT « and the whole page carries robots noindex ». C'était vrai TANT QUE LE
// VERROU ÉTAIT FERMÉ, et il l'énonçait sans condition — or la ligne qu'il décrivait rendait
// `undefined` dès que le verrou s'ouvrait, c'est-à-dire AUCUNE directive, c'est-à-dire indexable
// par défaut. Mesuré le 11/12/2026 sur un build verrou ouvert : `/insights` n'émettait aucune
// balise `meta robots`, là où `/faq` émettait bien `index, follow`.
//
// LA DIRECTIVE SUIT DÉSORMAIS CE QUE LA PAGE A À MONTRER, pas l'état du verrou. C'est la
// condition dont il s'agit : une page de section n'est une page à indexer que lorsqu'elle liste
// quelque chose. Le verrou, lui, décide si le SITE est indexable — jamais si CETTE page mérite de
// l'être. Les deux conditions se composent, et aucune ne remplace l'autre.
//
// `follow` reste vrai dans tous les cas : il ne porte pas sur cette page mais sur le droit des
// AUTRES pages à recevoir du signal à travers elle, et ce droit ne dépend pas de ce que celle-ci
// liste aujourd'hui.

import type { Metadata } from "next";
import Link from "next/link";

import { listInsightEntries } from "@/lib/content-surface-engine/site-integration";
import { siteConfig } from "@/lib/config/site";
import { previewVisibility } from "@/lib/config/preview-visibility";

export const dynamic = "force-static";

/**
 * Ce que cette page LISTE réellement. Un seul prédicat, lu par les métadonnées ET par le corps :
 * une page qui se déclarerait indexable tout en affichant « Nothing to show yet » serait en
 * désaccord avec elle-même, et deux copies du même filtre finissent toujours par divergier.
 *
 * PR21 §3 : c'est la visibilité des brouillons, PAS l'indexation, qui décide de ce qui apparaît
 * ici. Un build Production dont l'indexation est fermée cache quand même les brouillons.
 */
function entreesVisibles() {
  const all = listInsightEntries();
  return previewVisibility.showDraftContent
    ? all
    : all.filter((e) => e.document.truth.publicationStatus === "published");
}

/**
 * Métadonnées calculées, et non constantes : la directive `robots` dépend de ce que la page liste,
 * donc d'une lecture du corpus. `generateMetadata` est le seul endroit d'où cette lecture est
 * possible.
 *
 * LA DIRECTIVE EST TOUJOURS EXPLICITE — jamais `undefined`. Omettre la clé laisse le défaut du
 * moteur s'appliquer, et ce défaut est « index ». Sur une page sans contenu, c'est la mauvaise
 * réponse, et elle ne se lit nulle part dans le code : il n'y a rien à lire.
 */
export function generateMetadata(): Metadata {
  const listeQuelqueChose = entreesVisibles().length > 0;
  return {
    title: "Insights — TextOS",
    description:
      "Product principles, architecture decisions, engineering notes and directions we are exploring.",
    ...(siteConfig.allowIndexing
      ? { alternates: { canonical: "/insights" } }
      : {}),
    robots: {
      // Les deux conditions se composent : le site doit être ouvert à l'indexation, ET cette page
      // doit avoir quelque chose à montrer. Le jour où un premier article est publié, elle devient
      // indexable d'elle-même, sans qu'on y revienne.
      index: siteConfig.allowIndexing && listeQuelqueChose,
      follow: true,
    },
  };
}

export default function InsightsIndex() {
  const visible = entreesVisibles();

  return (
    <main>
      <header>
        <p className="kicker">Insights</p>
        <h1>How we think about authority observation</h1>
        <p className="lede">
          Product principles, architecture decisions, engineering notes and directions we
          are exploring. {visible.length > 0 && "Every article names the product SHA and source paths it was written against."}
        </p>
      </header>

      {visible.length === 0 ? (
        <section aria-labelledby="empty-state" data-empty-state="insights">
          <h2 id="empty-state">Nothing to show yet</h2>
          <p>
            No articles are currently published in this section.
          </p>
        </section>
      ) : (
        <ul>
          {visible.map((entry) => {
            const isDraft = entry.document.truth.publicationStatus !== "published";
            return (
              <li key={entry.slug}>
                <Link href={`/insights/${entry.slug}`}>{entry.document.identity.title}</Link>
                <p className="data-label">{entry.document.identity.description}</p>
                {isDraft && (
                  <span data-role="draft-badge">draft · not public</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

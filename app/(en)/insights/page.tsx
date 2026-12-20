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
    title: "Insights",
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
        {/* LA PHRASE CONDITIONNELLE A ÉTÉ RETIRÉE LE 20/12/2026, et elle était fausse DEUX FOIS.
            Elle affirmait : « Every article names the product SHA and source paths it was
            written against. » Les deux moitiés sont fausses, mais PAS POUR LA MÊME RAISON :

              productSha      ABSENT DES DOUZE ARTICLES, et la mesure tient à TROIS NIVEAUX,
                              parce qu'un seul aurait menti :

                                frontmatter .md   `lib/content/content-schema.ts`, qui le
                                                  valide, ne connaît PAS `sourceSha` — zéro
                                                  occurrence. Il connaît `sourcePaths`,
                                                  `sourceSemantics`, `sourceDigests`.
                                corpus géré      aucun des douze documents ne le porte.
                                rapport A3R      `content/managed-corpus/A3R-REPORT.json`
                                                  porte DOUZE emplacements `sourceSha`, un
                                                  par article (`rows[0]`…`rows[11]`), et les
                                                  douze valent `null`. Et
                                                  `contracts/content-document@1.schema.json`
                                                  les motive : `"pattern": "^[0-9a-f]{40}$"`,
                                                  soit un SHA git exactement.

                              DONC LA PLACE EST PRÉVUE, NOMMÉE PAR ARTICLE, ET JAMAIS REMPLIE.
                              La phrase ne promettait pas un champ inexistant : elle promettait
                              un champ qui attend d'être alimenté. Ce n'est pas faute de
                              matière, c'est faute de raccordement — et ça change ce qu'il
                              faudrait pour la rendre vraie un jour.

                              (J'ai écrit successivement « aucun champ de ce nom dans le
                              contrat », puis « ABSENT PARTOUT », puis « aucun rapport avec
                              les articles ». Les trois étaient des relevés réels rapportés
                              sans leur périmètre. « Absent des douze articles » est le seul
                              des quatre énoncés qui se vérifie sans deviner où j'ai regardé.)

              sourcePaths     PRÉSENT, ET JAMAIS RENDU. Les douze `content/insights/*.md` le
                              portent (`sourcePaths: - AGENTS.md`, avec ses `sourceDigests`), et
                              `lib/content/content-schema.ts:129` le définit. Mais AUCUN
                              composant ne l'affiche : hors ce commentaire, sa seule autre
                              occurrence dans `app/`, `components/` et `lib/` est sa définition
                              au schéma.

            ET « NAMES » EST LE VERBE DE LA PHRASE. Un article qui PORTE ses chemins de source
            dans son frontmatter ne les NOMME à personne. La promesse est faite au lecteur, donc
            elle se mesure sur ce qui atteint le lecteur — pas sur ce qui dort dans un en-tête.

            POURQUOI C'ÉTAIT UN PIÈGE ET NON UN MENSONGE. `visible.length > 0` : les douze
            documents sont `draft`, donc invisibles en production, donc la phrase ne s'affichait
            pas. Vérifié sur `textos-site.vercel.app/insights` le 20/12 : HTTP 200, zéro
            occurrence. Elle attendait le premier article publié pour devenir fausse devant un
            visiteur — une affirmation armée, qui ne coûte rien tant que sa condition est fausse.

            Une condition d'affichage n'atténue pas une affirmation : elle en diffère la date.
            La phrase part ; la porter vraiment demanderait un champ de plus au schéma, douze
            fichiers et la question de savoir quel SHA un article de septembre devrait nommer.
            C'est une décision de produit, pas une correction. */}
        <p className="lede">
          Product principles, architecture decisions, engineering notes and directions we
          are exploring.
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

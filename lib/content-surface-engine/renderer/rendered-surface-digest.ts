// Condensé de la surface rendue — ce que la page calcule elle-même sur ce qu'elle rend.
//
// Le défaut qu'il répare
// ----------------------
// Rien de ce que la page émettait ne distinguait deux révisions d'un même article.
// Mesuré, pas supposé :
//   - `revisionNumber` vaut 0 pour les douze articles du corpus, et n'atteint le HTML
//     que par la chaîne de requête d'un lien d'attribution, conditionnée à la présence
//     d'un CTA : 0 occurrence sur les 12 pages construites ;
//   - `compositionSignature` se compose à partir de `block.id`. Quand un document arrive
//     déjà compilé en portant ses propres identifiants — c'est le cas des paquets CTC,
//     dont les identifiants sont sémantiques (`answer`, `source`) et non dérivés du texte —
//     deux corps différents rendent la MÊME signature. `resolveContentSurface` lit
//     `block.id`, il ne le recalcule pas. (tests/block-id-suit-le-contenu.test.ts, §D.)
//
// La règle, et pourquoi c'est elle
// -------------------------------
// La page émet un condensé qu'elle calcule sur ce qu'elle vient de rendre, jamais un
// numéro qu'on lui tend ni une étiquette que l'entrée déclare. Un numéro tendu est
// constant : il ne peut pas discriminer, et une épreuve bâtie dessus rendrait
// « identique » pour deux révisions différentes — c'est-à-dire qu'elle rendrait un succès.
//
// Ce qui entre dans le condensé est exactement ce que la surface rend : la langue, le
// titre, la description, puis les blocs VISIBLES dans leur ordre de rendu, avec leur
// contenu. Les identifiants de blocs n'y entrent PAS : ce sont des étiquettes déclarées,
// et s'y appuyer rejouerait l'aveuglement que ce module répare. L'INDICE d'ordre y entre,
// parce qu'un identifiant de bloc ne dépend pas de sa position (mesuré, §C) : sans
// l'indice, une simple permutation serait invisible.
//
// Ce que le condensé n'est pas
// ----------------------------
// Il porte sur CETTE surface : le même document rendu sous une autre politique, qui
// n'affiche pas les mêmes blocs, rend un autre condensé. C'est voulu — « ce que cette
// page a rendu » est la question à laquelle il répond — mais quiconque rapproche deux
// condensés doit comparer la même surface, sinon il lira un écart là où il n'y a qu'une
// différence de politique. Ce n'est pas non plus une forme canonique partagée avec le
// produit : la matière est côté site. Pour rapprocher site et REST il faudra une forme
// définie des deux côtés ; ce module ne la remplace pas, il rend l'essai des deux
// révisions possible sans l'attendre.
//
// Pourquoi l'encodage n'est pas hexadécimal
// -----------------------------------------
// `tests/ctc-no-internal-reference.test.ts` (branche de revue CTC) exige qu'AUCUNE suite
// de 7 caractères hexadécimaux ou plus ne soit rendue sur la page de revue, qui passe par
// cette même surface. Un condensé en hexadécimal ferait rougir cette garde sur chaque
// page. Affaiblir la garde pour y faire entrer une émission nouvelle serait le geste
// inverse du bon : l'encodage change, la garde reste. Base32 majuscule (RFC 4648), par
// groupes de 6 — aucune suite de caractères hexadécimaux minuscules ne peut donc
// atteindre 7. Entropie entière conservée : rien n'est tronqué.

import { createHash } from "node:crypto";

import type { ResolvedContentSurface } from "../contract/resolved-content-surface";

export const RENDERED_DIGEST_VERSION = "rendered@1" as const;

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const GROUPE = 6;

/**
 * JSON canonique : clés triées à toute profondeur. Sans cela, deux objets logiquement
 * identiques dont les clés ont été insérées dans un ordre différent rendraient deux
 * condensés différents, et la stabilité du condensé dépendrait de la façon dont l'entrée
 * a été construite plutôt que de son contenu.
 */
/**
 * JSON à clés ORDONNÉES — primitive partagée, exportée depuis le 11/12/2026.
 *
 * Elle sert ici à rendre la matière du condensé déterministe, et dans
 * `site-integration/insights-catalog.ts` à décider si deux livraisons du même `documentId` sont
 * bien la même révision. Les deux questions demandent exactement la même chose : une
 * représentation d'un objet qui ne dépende pas de l'ordre d'insertion de ses clés.
 *
 * ELLE EST EXPORTÉE PLUTÔT QUE RECOPIÉE. Deux implémentations d'un JSON canonique finissent par
 * divergier, et le jour où elles divergent, deux objets égaux se condensent différemment d'un
 * côté et se comparent égaux de l'autre — un désaccord muet entre deux gardes.
 */
export function jsonCanonique(valeur: unknown): string {
  if (valeur === null || typeof valeur !== "object") return JSON.stringify(valeur) ?? "null";
  if (Array.isArray(valeur)) return `[${valeur.map(jsonCanonique).join(",")}]`;
  const entrees = Object.keys(valeur as Record<string, unknown>)
    .sort()
    .map((cle) => `${JSON.stringify(cle)}:${jsonCanonique((valeur as Record<string, unknown>)[cle])}`);
  return `{${entrees.join(",")}}`;
}

/** Base32 majuscule (RFC 4648) sans remplissage, par groupes de 6 séparés par un tiret. */
function base32Groupe(octets: Uint8Array): string {
  let bits = 0;
  let valeur = 0;
  let sortie = "";
  for (const octet of octets) {
    valeur = (valeur << 8) | octet;
    bits += 8;
    while (bits >= 5) {
      sortie += BASE32[(valeur >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) sortie += BASE32[(valeur << (5 - bits)) & 31];
  const groupes: string[] = [];
  for (let i = 0; i < sortie.length; i += GROUPE) groupes.push(sortie.slice(i, i + GROUPE));
  return groupes.join("-");
}

/**
 * Ce sur quoi le condensé porte, rendu explicite et testable séparément du hachage.
 * Exposé pour que l'épreuve puisse vérifier la MATIÈRE du condensé, et pas seulement
 * que deux appels diffèrent.
 */
export function matiereDuCondense(resolved: ResolvedContentSurface): string {
  const parties: string[] = [
    RENDERED_DIGEST_VERSION,
    jsonCanonique(resolved.language),
    jsonCanonique(resolved.title),
    jsonCanonique(resolved.description),
  ];
  for (const bloc of resolved.blocks) {
    if (!bloc.visible) continue;
    parties.push(
      // L'ordre est l'indice dans le corps, pas le rang parmi les blocs visibles :
      // masquer un bloc doit changer le condensé des autres aussi peu que possible,
      // mais permuter deux blocs doit le changer.
      `${bloc.order}:${bloc.block.kind}:${jsonCanonique(bloc.block.data)}`,
    );
  }
  return parties.join("\n");
}

/**
 * Condensé de la surface rendue. Déterministe, calculé après résolution — la dernière
 * étape avant le rendu — et sur la matière rendue elle-même.
 */
export function renderedSurfaceDigest(resolved: ResolvedContentSurface): string {
  const empreinte = createHash("sha256").update(matiereDuCondense(resolved), "utf8").digest();
  return `${RENDERED_DIGEST_VERSION}:${base32Groupe(new Uint8Array(empreinte))}`;
}

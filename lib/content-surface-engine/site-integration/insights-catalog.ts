// CTC-CSE-CONVERGENCE-1 — bridge for the 12 managed-corpus insight documents.
//
// The 12 articles migrated by A3 live at content/managed-corpus/*.json as validated
// ContentDocuments. This catalog surfaces them to the textos-site route layer WITHOUT
// re-introducing a competing composition engine — it is a thin lookup that hands each
// document to `resolveContentSurface()` at render time, just like preview-catalog does for
// SURFACE_PASS fixtures.
//
// SurfacePolicy owns visibility. This catalog only decides which documents *exist* in the
// insight surface; the policy layer then hides/shows in Production vs Preview.
//
// SÉLECTION DE RÉVISION — le défaut que ce fichier portait
// -------------------------------------------------------
// `findInsightEntry` était `entries.find((e) => e.slug === slug)` : le PREMIER document
// dont le slug correspond, dans l'ordre alphabétique des fichiers du corpus (voir
// `loadManagedCorpus`, qui trie par nom de fichier). Tant qu'aucun slug n'était porté par
// deux documents, les deux comportements — « montrer la bonne » et « montrer la première
// trouvée » — donnaient le même écran, et rien ne distinguait l'un de l'autre.
//
// Mesure : le corpus d'aujourd'hui porte 12 documents et AUCUN slug en double. Le défaut
// était donc possible et non réalisé — c'est une raison de le fermer avant qu'il ne le
// soit, pas une raison de le laisser.
//
// La règle, et pourquoi celle-là
// ------------------------------
// Pour un slug donné, le document retenu est le SEUL qui ne se déclare pas remplacé.
// `lifecycle.supersededBy` existe dans le contrat produit depuis l'origine et n'était lu
// par AUCUN fichier : la capacité était promise, pas implémentée.
//
// L'ordre est donc DÉCLARÉ PAR LE CONTENU, et non déduit de l'ordre de livraison, du nom
// de fichier ou d'une date. C'est ce qui permet de livrer deux révisions dans l'ordre
// inverse de leur production sans que le site s'y trompe : il ne regarde pas l'ordre.
//
// Et en cas d'ambiguïté — aucun survivant, ou plusieurs — le site REFUSE à la
// construction au lieu de choisir. Choisir silencieusement est exactement le défaut :
// servir une révision périmée en ayant l'air de fonctionner. Une construction qui échoue
// se voit ; une page qui sert l'ancien texte ne se voit pas.

import type { ContentDocument } from "../contract/content-document";
import { loadManagedCorpus } from "../conformance/corpus-loader";

export interface InsightEntry {
  slug: string;
  document: ContentDocument;
  kicker: string;
}

let cache: readonly InsightEntry[] | null = null;

/** Un document se déclare-t-il remplacé par un autre ? */
export function seDeclareRemplace(document: ContentDocument): boolean {
  const remplace = document.lifecycle.supersededBy;
  return typeof remplace === "string" && remplace.trim() !== "";
}

export class RevisionAmbigueError extends Error {
  constructor(
    readonly slug: string,
    readonly retenus: readonly string[],
    readonly total: number,
  ) {
    super(
      retenus.length === 0
        ? `Slug « ${slug} » : les ${total} document(s) du corpus se déclarent tous remplacés ` +
            `(lifecycle.supersededBy). Le site refuse de servir une révision périmée. ` +
            `Pour décider, exactement un document de ce slug doit ne PAS déclarer supersededBy.`
        : `Slug « ${slug} » : ${retenus.length} documents sur ${total} ne se déclarent pas ` +
            `remplacés (${retenus.join(", ")}). Le site refuse de choisir entre deux ` +
            `révisions concurrentes. Pour décider, la révision périmée doit déclarer ` +
            `lifecycle.supersededBy.`,
    );
    this.name = "RevisionAmbigueError";
  }
}

/**
 * Retient une révision par slug. Fonction pure : exposée pour que l'épreuve puisse la
 * mesurer sur des documents fabriqués, sans passer par le disque ni par une construction.
 *
 * L'ordre d'ENTRÉE n'est jamais consulté — c'est la propriété que l'essai des deux
 * révisions met à l'épreuve en livrant les deux dans l'ordre inverse de leur production.
 */
export function choisirRevisions(
  documents: readonly ContentDocument[],
): readonly ContentDocument[] {
  const parSlug = new Map<string, ContentDocument[]>();
  for (const document of documents) {
    const groupe = parSlug.get(document.identity.slug);
    if (groupe) groupe.push(document);
    else parSlug.set(document.identity.slug, [document]);
  }

  const retenus: ContentDocument[] = [];
  for (const [slug, groupe] of parSlug) {
    if (groupe.length === 1) {
      // Un document seul qui se déclare remplacé reste un refus : son propre auteur dit
      // que son texte est périmé, et le successeur n'est pas dans le corpus.
      if (seDeclareRemplace(groupe[0]!)) throw new RevisionAmbigueError(slug, [], 1);
      retenus.push(groupe[0]!);
      continue;
    }
    const survivants = groupe.filter((d) => !seDeclareRemplace(d));
    if (survivants.length !== 1) {
      throw new RevisionAmbigueError(
        slug,
        survivants.map((d) => d.identity.documentId),
        groupe.length,
      );
    }
    retenus.push(survivants[0]!);
  }
  return retenus;
}

function build(): readonly InsightEntry[] {
  if (cache) return cache;
  const docs = choisirRevisions(loadManagedCorpus());
  cache = docs.map((document) => ({
    slug: document.identity.slug,
    document,
    kicker: kickerFor(document),
  }));
  return cache;
}

/**
 * Les documents que la sélection a écartés parce qu'ils se déclarent remplacés. Exposé
 * pour que l'épreuve puisse vérifier qu'une révision périmée est ABSENTE du site, et non
 * seulement qu'elle n'est pas celle qui s'affiche.
 */
export function listRevisionsEcartees(): readonly ContentDocument[] {
  return loadManagedCorpus().filter(seDeclareRemplace);
}

// Kicker string surfaced above the title. Drawn from the truth vocabulary the producer
// stamped on the document (editorial class or governance stamp). Never invented — if the
// producer did not stamp one, the kicker falls back to the neutral contentType.
function kickerFor(doc: ContentDocument): string {
  const source = doc.truth.sourceStatus.split(":")[0]?.replace(/_/g, " ").toLowerCase() ?? "";
  if (source) return source;
  return doc.identity.contentType;
}

export function listInsightSlugs(): readonly string[] {
  return build().map((e) => e.slug);
}

export function findInsightEntry(slug: string): InsightEntry | undefined {
  return build().find((e) => e.slug === slug);
}

export function listInsightEntries(): readonly InsightEntry[] {
  return build();
}

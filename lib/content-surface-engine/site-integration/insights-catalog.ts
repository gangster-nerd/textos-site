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
import { jsonCanonique } from "../renderer/rendered-surface-digest";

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
 * Deux livraisons portant le MÊME `documentId` mais des contenus DIFFÉRENTS.
 *
 * Ce n'est pas une ambiguïté de révision — c'est une collision d'identité, et elle est plus grave :
 * l'identifiant d'une révision cesse de désigner un texte. `RevisionAmbigueError` conseille de
 * marquer la périmée ; ce conseil n'a aucun sens ici, puisque les deux prétendent être la même.
 */
export class RevisionIncoherenteError extends Error {
  constructor(
    readonly slug: string,
    readonly documentId: string,
    readonly nombre: number,
  ) {
    super(
      `Slug « ${slug} » : ${nombre} livraisons portent le documentId « ${documentId} » avec des ` +
        `contenus différents. Un identifiant de révision doit désigner un texte et un seul. ` +
        `Le site refuse de choisir laquelle est la vraie — ce n'est pas une révision périmée à ` +
        `marquer, c'est un même identifiant réutilisé pour deux textes.`,
    );
    this.name = "RevisionIncoherenteError";
  }
}

/**
 * REJOUAGE : replie les livraisons répétées d'une MÊME révision en une seule.
 *
 * MESURÉ LE 12/12/2026, avant ce correctif : livrer deux fois la révision courante — même
 * `documentId`, clones identiques — faisait lever `RevisionAmbigueError` avec « 2 documents sur 2
 * ne se déclarent pas remplacés », et conseillait de marquer « la révision périmée ». Ce conseil
 * était IMPOSSIBLE À SUIVRE : il n'y a pas de périmée, il y a une révision livrée deux fois.
 *
 * LA RÈGLE COMPTAIT DES DOCUMENTS LÀ OÙ ELLE DEVAIT COMPTER DES RÉVISIONS. Deux copies d'une
 * révision sont une révision ; la question « combien se déclarent non remplacés » n'a de sens
 * qu'une fois les copies repliées.
 *
 * L'ÉGALITÉ EST EXACTE, par JSON canonique : deux livraisons du même identifiant ne sont la même
 * révision que si leurs documents sont égaux à la clé près. Si elles diffèrent, c'est une
 * collision d'identité et elle est refusée — replier en silence masquerait qu'un identifiant
 * désigne deux textes.
 */
function replierRejouages(
  slug: string,
  groupe: readonly ContentDocument[],
): readonly ContentDocument[] {
  const parIdentifiant = new Map<string, ContentDocument[]>();
  for (const document of groupe) {
    const id = document.identity.documentId;
    const copies = parIdentifiant.get(id);
    if (copies) copies.push(document);
    else parIdentifiant.set(id, [document]);
  }

  const replies: ContentDocument[] = [];
  for (const [id, copies] of parIdentifiant) {
    const premier = copies[0]!;
    if (copies.length > 1) {
      const reference = jsonCanonique(premier);
      const divergent = copies.some((c) => jsonCanonique(c) !== reference);
      if (divergent) throw new RevisionIncoherenteError(slug, id, copies.length);
    }
    replies.push(premier);
  }
  return replies;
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
  for (const [slug, livraisons] of parSlug) {
    // Les rejouages se replient AVANT tout comptage : la question « combien de révisions se
    // déclarent non remplacées » n'a de sens qu'une fois les copies d'une même révision réduites
    // à une. Compter des livraisons au lieu de révisions refusait un rejouage idempotent.
    const groupe = [...replierRejouages(slug, livraisons)];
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

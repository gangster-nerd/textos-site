// Fabrique deux révisions du même article dans le corpus géré, pour l'essai des deux
// révisions, et imprime le condensé attendu de la révision courante.
//
// Les noms de fichiers sont choisis pour être ADVERSES : `loadManagedCorpus` trie par nom
// de fichier, donc `00-...` (l'ANCIENNE) est chargée avant `99-...` (la courante). C'est
// l'ordre inverse de la production, et c'est exactement l'ordre qu'un premier-trouvé
// suivrait.

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { loadManagedCorpus } from "@/lib/content-surface-engine/conformance/corpus-loader";
import { resolveContentSurface } from "@/lib/content-surface-engine/composition/resolve-content-surface";
import { renderedSurfaceDigest } from "@/lib/content-surface-engine/renderer/rendered-surface-digest";
import { textosArticleReferencePolicy } from "@/lib/content-surface-engine/surface-policy";
import type { ContentDocument } from "@/lib/content-surface-engine/contract/content-document";

export const SLUG = "essai-deux-revisions";
export const ID_R1 = `textos-insight:${SLUG}@r1`;
export const ID_R2 = `textos-insight:${SLUG}@r2`;
export const TEXTE_R1 = "ANCIEN TEXTE DE L EPREUVE : revision remplacee.";
export const TEXTE_R2 = "NOUVEAU TEXTE DE L EPREUVE : revision courante.";
export const FICHIER_R1 = "00-essai-deux-revisions-r1.json";
export const FICHIER_R2 = "99-essai-deux-revisions-r2.json";

const CORPUS = path.resolve(process.cwd(), "content/managed-corpus");

/**
 * Document de base, NOMMÉ et non pris au premier rang.
 *
 * Première version de ce script : `loadManagedCorpus()[0]`. Or les fichiers fabriqués
 * s'appellent `00-…` et `99-…`, et le corpus est trié par nom de fichier : au deuxième
 * acte, le fabricateur se clonait LUI-MÊME et héritait du `supersededBy` écrit au premier
 * acte. L'acte 2 refusait donc pour la mauvaise raison, et l'épreuve passait quand même.
 * Un contrôle dont l'objet mesuré peut déplacer la référence ne mesure rien.
 */
const SLUG_DE_BASE = "graduated-publication";

function fabriquer(documentId: string, texte: string, remplacePar?: string): ContentDocument {
  const base = loadManagedCorpus().find((d) => d.identity.slug === SLUG_DE_BASE);
  if (!base) {
    throw new Error(
      `document de base « ${SLUG_DE_BASE} » absent du corpus : l'épreuve ne peut pas fabriquer son sujet`,
    );
  }
  if (base.lifecycle.supersededBy !== undefined) {
    throw new Error(
      `le document de base « ${SLUG_DE_BASE} » déclare supersededBy : il ne peut pas servir de base neutre`,
    );
  }
  const r = structuredClone(base) as ContentDocument;
  (r.identity as { slug: string }).slug = SLUG;
  (r.identity as { documentId: string }).documentId = documentId;
  (r.identity as { title: string }).title = `Essai des deux révisions (${documentId})`;
  (r.seo as { canonicalPath?: string }).canonicalPath = `/insights/${SLUG}`;
  const i = r.body.findIndex((b) => b.kind === "paragraph");
  if (i < 0) throw new Error("le document de base ne porte aucun paragraphe");
  (r.body[i] as unknown as { data: { mdast: { children: unknown[] } } }).data.mdast.children = [
    { type: "text", value: texte },
  ];
  // Explicite dans les deux sens : on ÉCRIT la déclaration, ou on s'assure qu'elle est
  // absente. Ne rien faire laisserait passer une déclaration héritée de la base.
  if (remplacePar !== undefined) {
    (r.lifecycle as { supersededBy?: string }).supersededBy = remplacePar;
  } else {
    delete (r.lifecycle as { supersededBy?: string }).supersededBy;
  }
  return r;
}

function main(): void {
  const ambigu = process.argv.includes("--ambigu");
  // `--noms-inverses` échange les NOMS DE FICHIERS des deux révisions. Sur `main`, ce
  // seul geste change l'article que le visiteur lit : mesuré, le site y sert `r2` quand
  // la courante porte le nom qui trie en premier. Avec une sélection déclarative, le
  // renommage ne doit plus rien changer — c'est le témoin POSITIF de la correction, et
  // il manquait : les deux autres actes ne montrent qu'une invariance, et une invariance
  // se confond avec un gel ou une erreur silencieuse.
  const nomsInverses = process.argv.includes("--noms-inverses");
  mkdirSync(CORPUS, { recursive: true });

  // L'ancienne. Sans `--ambigu` elle se déclare remplacée ; avec, elle ne déclare rien,
  // et le site doit alors REFUSER au lieu de choisir.
  const r1 = fabriquer(ID_R1, TEXTE_R1, ambigu ? undefined : ID_R2);
  const r2 = fabriquer(ID_R2, TEXTE_R2);

  const fichierAncienne = nomsInverses ? FICHIER_R2 : FICHIER_R1;
  const fichierCourante = nomsInverses ? FICHIER_R1 : FICHIER_R2;
  writeFileSync(path.join(CORPUS, fichierAncienne), `${JSON.stringify(r1, null, 2)}\n`);
  writeFileSync(path.join(CORPUS, fichierCourante), `${JSON.stringify(r2, null, 2)}\n`);

  const attendu = renderedSurfaceDigest(
    resolveContentSurface(r2, textosArticleReferencePolicy),
  );
  console.log(`FICHIER_R1=${FICHIER_R1}`);
  console.log(`FICHIER_R2=${FICHIER_R2}`);
  console.log(`CONDENSE_ATTENDU=${attendu}`);
  console.log(`AMBIGU=${ambigu ? "oui" : "non"}`);
  console.log(`ANCIENNE_DANS=${fichierAncienne}`);
  console.log(`COURANTE_DANS=${fichierCourante}`);
}

main();

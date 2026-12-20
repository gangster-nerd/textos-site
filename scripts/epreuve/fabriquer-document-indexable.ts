// Fabrique UN document d'épreuve pour l'autorité d'indexabilité, dans le corpus géré.
//
// Deux modes, qui sont les deux modes de défaillance de l'autorité :
//   --non-certifie  publié + index, provenance LAISSÉE TELLE QUELLE (UNCERTIFIED).
//                   Les deux champs l'acceptent, les quatre portes le refusent.
//                   C'est le document qui révélait le défaut : la page d'article
//                   l'annonçait indexable pendant que le sitemap l'omettait.
//   --certifie      publié + index + provenance CERTIFIED_MAIN avec un sha de
//                   `content/certified-lineage.json`. Les quatre portes l'acceptent.
//                   C'est le document qui attrape le défaut INVERSE : une autorité qui
//                   refuserait tout serait verte sans lui.
//   --intention-noindex  avec `--certifie` : tout est en règle — portes, provenance, source
//                   Markdown — SAUF que l'auteur a voulu `indexingIntent: "noindex"`.
//                   C'est le quatrième cas exigé par Marc : un `noindex` VOLONTAIRE sur un
//                   document par ailleurs éligible. Il isole l'entrée « intention
//                   éditoriale » de l'autorité : aucun des trois autres actes ne la mesure,
//                   puisqu'ils la laissent à `index`.
//   --sans-markdown  avec `--certifie` : tout est en règle SAUF la source Markdown.
//   --brouillon     avec `--certifie` : tout est en règle SAUF l'acte éditorial — le document
//                   est un BROUILLON. Sert le cas discriminant de l'acte 0 : l'autorité refuse
//                   son canonical, là où `legal.html` n'en pose simplement jamais.
//                   La porte de fidélité la cherche à `content/insights/<slug>.md`
//                   (insight-indexable.ts:121) et rend `fidelity-not-measured` sans elle.
//                   C'est le cas de L'ARTICLE NÉ DE L'API : publié, certifié, et jamais
//                   indexable. Il doit être LISTÉ et NON INDEXABLE, simultanément.
//
// LA SOURCE MARKDOWN EST LA CONTRAINTE, et il faut l'énoncer ici parce que ce banc l'a
// d'abord subie sans la voir : à sa première exécution, l'acte « refuser trop » a échoué
// faute de Markdown, j'ai fourni la source, et j'ai continué sans comprendre que la source
// ÉTAIT la contrainte mesurée. Un banc dont le cas positif dépend d'une condition qu'il ne
// nomme pas ne mesure pas cette condition.
//
// Témoin de répertoire propre : le banc refuse de démarrer si un fichier d'épreuve
// étranger traîne dans le corpus. Un banc qui SUPPOSE son répertoire propre ne le sait pas
// — leçon payée par mon fabricateur de révisions, qui se clonait lui-même.

import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import type { ContentDocument } from "@/lib/content-surface-engine/contract/content-document";

const CORPUS = path.resolve(process.cwd(), "content/managed-corpus");
const BASE = "graduated-publication.json";
export const SLUG = "epreuve-autorite";
export const FICHIER = `zz-epreuve-autorite.json`;
export const MARKDOWN = path.resolve(process.cwd(), `content/insights/${"epreuve-autorite"}.md`);
export const TITRE = "Epreuve de l autorite d indexabilite";

/** Les douze documents historiques, qui doivent rester inchangés. */
const HISTORIQUES = new Set(readdirSync(CORPUS).filter((f) => f.endsWith(".json")));

function temoinRepertoirePropre(): void {
  const etrangers = readdirSync(CORPUS).filter(
    (f) => f.endsWith(".json") && !HISTORIQUES.has(f) && f !== FICHIER,
  );
  if (etrangers.length > 0) {
    throw new Error(
      `le corpus porte des fichiers d'épreuve étrangers : ${etrangers.join(", ")} — ` +
        `un autre banc tourne, et les deux se verraient. Arrêt.`,
    );
  }
}

function fabriquer(certifie: boolean): ContentDocument {
  const d = JSON.parse(readFileSync(path.join(CORPUS, BASE), "utf8")) as ContentDocument;
  (d.identity as { slug: string }).slug = SLUG;
  (d.identity as { documentId: string }).documentId = `textos-insight:${SLUG}`;
  // Le TITRE reste celui de la base : la porte de fidélité compare le document à son
  // Markdown, et un titre réécrit d'un côté seul la ferait échouer. L'épreuve se reconnaît
  // à son slug, pas à son titre.
  (d.seo as { canonicalPath?: string }).canonicalPath = `/insights/${SLUG}`;
  (d.truth as { publicationStatus: string }).publicationStatus = "published";
  (d.seo as { indexingIntent: string }).indexingIntent = "index";
  (d.lifecycle as { firstPublishedAt?: string }).firstPublishedAt = "2026-01-01";

  if (certifie) {
    const lignage = readFileSync(path.resolve(process.cwd(), "content/certified-lineage.json"), "utf8");
    const sha = lignage.match(/[0-9a-f]{40}/)?.[0];
    if (sha === undefined) throw new Error("aucun sha dans certified-lineage.json");
    (d.provenance as { sourceSha?: string }).sourceSha = sha;
    (d.provenance as { sourceAuthority: string }).sourceAuthority = "CERTIFIED_MAIN";
  }
  // Sinon : provenance laissée telle quelle. On ne la dégrade pas, on n'y touche pas.
  return d;
}

function main(): void {
  const certifie = process.argv.includes("--certifie");
  const sansMarkdown = process.argv.includes("--sans-markdown");
  const intentionNoindex = process.argv.includes("--intention-noindex");
  // AJOUTÉ LE 20/12/2026, pour remplacer un cas que la décision de Marc retire.
  // L'acte 0 nommait `reference-preview/quality-ledger-observation` comme SON cas
  // discriminant : un BROUILLON dont l'autorité refuse le canonical, par opposition à une page
  // qui n'en pose jamais. Les fixtures de conformité ne sont plus exportées, et c'était la
  // SEULE page de brouillon que l'export public portait — précisément l'anomalie corrigée.
  // Sans remplacement, l'assertion de l'acte 0 passerait au vert sur un fichier absent : verte
  // pour la mauvaise raison, c'est-à-dire sans rien mesurer. Le brouillon est donc fabriqué,
  // comme le reste du banc, au lieu d'être emprunté à une page qui n'aurait pas dû être là.
  const brouillon = process.argv.includes("--brouillon");
  if (!certifie && !process.argv.includes("--non-certifie")) {
    throw new Error("mode requis : --certifie ou --non-certifie");
  }
  if (sansMarkdown && !certifie) {
    throw new Error("--sans-markdown n'a de sens qu'avec --certifie : sinon deux portes ferment à la fois");
  }
  if (intentionNoindex && !certifie) {
    throw new Error("--intention-noindex n'a de sens qu'avec --certifie : sinon le refus serait ambigu");
  }
  if (intentionNoindex && sansMarkdown) {
    throw new Error("--intention-noindex et --sans-markdown ensemble : deux causes de refus, aucune isolée");
  }
  if (brouillon && (intentionNoindex || sansMarkdown)) {
    throw new Error("--brouillon s'emploie seul : le combiner ajouterait une seconde cause de refus");
  }
  temoinRepertoirePropre();
  mkdirSync(CORPUS, { recursive: true });
  const d = fabriquer(certifie);
  if (intentionNoindex) {
    // UNE seule chose change par rapport au document pleinement éligible de l'acte 2.
    (d.seo as { indexingIntent: string }).indexingIntent = "noindex";
  }
  if (brouillon) {
    // L'ACTE ÉDITORIAL CHANGE, ET L'INTENTION AVEC — PARCE QUE LE CONTRAT L'EXIGE, pas par
    // commodité. `content-document.ts:571` refuse `indexingIntent=index` à tout document non
    // publié : « indexingIntent=index requires publicationStatus=published ». MESURÉ : fabriquer
    // un brouillon en gardant `index` fait ÉCHOUER LA CONSTRUCTION, pas l'autorité. Les douze
    // brouillons du corpus réel déclarent tous `noindex`, et c'est la seule combinaison
    // qu'un brouillon puisse porter.
    //
    // CE QUE L'ACTE 0 MESURE MALGRÉ CELA. Le canonical ne suit PAS l'intention, il suit la
    // publication — mesuré le 19/12 sur les trois fixtures, verrou ouvert : les deux
    // PUBLIÉES en `noindex` gardaient leur canonical, la seule en BROUILLON n'en avait aucun.
    // Le refus du canonical reste donc attribuable à la publication, et l'intention ne le
    // confond pas.
    (d.truth as { publicationStatus: string }).publicationStatus = "draft";
    (d.seo as { indexingIntent: string }).indexingIntent = "noindex";
  }
  writeFileSync(path.join(CORPUS, FICHIER), `${JSON.stringify(d, null, 2)}\n`);

  // La porte de FIDÉLITÉ cherche la source Markdown autoritaire à
  // `content/insights/<slug>.md`. Sans elle, le document échoue en `fidelity-not-measured`
  // et l'acte « REFUSER TROP » rendrait un faux échec — mesuré : c'est exactement ce qui
  // s'est produit à la première exécution de cette épreuve, et j'ai failli l'écrire comme un
  // défaut de l'autorité. On fournit donc la source au lieu de contourner la porte.
  if (sansMarkdown) {
    // On n'écrit PAS la source : c'est tout l'objet de ce mode.
    rmSync(MARKDOWN, { force: true });
  } else {
    const sourceBase = path.resolve(process.cwd(), "content/insights", BASE.replace(/\.json$/, ".md"));
    writeFileSync(MARKDOWN, readFileSync(sourceBase, "utf8"));
  }
  console.log(`FICHIER=${FICHIER}`);
  console.log(`SLUG=${SLUG}`);
  console.log(
    `MODE=${certifie ? "certifie" : "non-certifie"}${sansMarkdown ? " sans-markdown" : ""}` +
      `${intentionNoindex ? " intention-noindex" : ""}`,
  );
  console.log(`MARKDOWN=${path.relative(process.cwd(), MARKDOWN)}`);
  console.log(`DOCUMENTS_HISTORIQUES=${HISTORIQUES.size}`);
}

main();

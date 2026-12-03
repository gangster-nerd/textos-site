import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

import { documentSansReferencesInternes } from "@/lib/content-surface-engine/site-integration/ctc-review";

/**
 * Garde : aucune référence interne du paquet CTC ne doit atteindre l'export.
 *
 * Pourquoi cette garde ne cite AUCUN motif en dur. La première version de cette vérification
 * cherchait trois chaînes que je connaissais (`docs/inbox`, `DOGFOOD-RUNBOOK`, `7fb96fe`). Le
 * paquet en portait CINQ : trois empreintes de commit sont passées sous l'instrument, non parce
 * qu'il mesurait mal, mais parce que personne ne lui avait dit de les chercher. Une liste de
 * soupçons ne protège que des soupçons. Les jetons sont donc DÉRIVÉS du paquet reçu : ce que la
 * garde cherche grandit avec ce qui arrive.
 */

const RACINE = path.join(process.cwd(), "textos/runs/ctc-reading-cited-sources");
const EXPORT = path.join(process.cwd(), "out");

function exigeExport(): void {
  if (!existsSync(EXPORT)) {
    throw new Error(
      "Cette garantie porte sur l'EXPORT STATIQUE et out/ est absent : elle n'a RIEN mesuré. " +
        "Lancez `pnpm verify:a3r`, qui construit avant de mesurer. Un test ignoré n'est pas une preuve.",
    );
  }
}

/** Les titres de sources TELS QUE REÇUS, lus dans l'artefact brut et non dans la réception. */
function titresRecus(): string[] {
  const brut = JSON.parse(readFileSync(path.join(RACINE, "content-document.json"), "utf8")) as {
    body: { kind: string; data?: Record<string, unknown> }[];
  };
  return brut.body
    .filter((b) => b.kind === "source")
    .map((b) => (typeof b.data?.title === "string" ? b.data.title : ""))
    .filter((t) => t !== "");
}

/**
 * Les jetons « internes » d'un titre : empreintes de commit courtes et segments de chemin.
 * Les mots ordinaires (`TextOS`, `product`, `commit`, une date) ne sont pas des identifiants et
 * les retenir rendrait la garde bruyante au point d'être désactivée.
 */
function jetonsInternes(titre: string): string[] {
  const jetons = new Set<string>();
  for (const m of titre.matchAll(/\b[0-9a-f]{7,40}\b/g)) jetons.add(m[0]);
  for (const m of titre.matchAll(/\b[\w.-]+\/[\w./-]+\b/g)) jetons.add(m[0]);
  for (const m of titre.matchAll(/\b[A-Z][A-Z0-9-]{5,}\b/g)) jetons.add(m[0]);
  return [...jetons];
}

function pagesExportees(): { chemin: string; contenu: string }[] {
  const sorties: { chemin: string; contenu: string }[] = [];
  const parcours = (dossier: string): void => {
    for (const e of readdirSync(dossier, { withFileTypes: true })) {
      const p = path.join(dossier, e.name);
      if (e.isDirectory()) parcours(p);
      else if (e.name.endsWith(".html") || e.name.endsWith(".txt") || e.name.endsWith(".json")) {
        sorties.push({ chemin: path.relative(EXPORT, p), contenu: readFileSync(p, "utf8") });
      }
    }
  };
  parcours(EXPORT);
  return sorties;
}

describe("paquet CTC : les références internes ne sortent pas", () => {
  test("l'instrument trouve bien les jetons LÀ OÙ ILS SONT — sinon il ne prouve rien ailleurs", () => {
    const titres = titresRecus();
    expect(titres.length).toBeGreaterThan(0);

    const brut = readFileSync(path.join(RACINE, "content-document.json"), "utf8");
    const tous = titres.flatMap(jetonsInternes);
    expect(tous.length).toBeGreaterThan(0);

    // Témoin POSITIF : chaque jeton extrait est réellement présent dans l'artefact reçu. Si cette
    // assertion tombe, la recherche est en cause et l'absence constatée plus bas ne vaut rien.
    for (const jeton of tous) expect(brut, `jeton ${jeton} introuvable dans le paquet`).toContain(jeton);

    // Et chaque titre porte au moins un identifiant : si un jour ce n'est plus vrai, la garde
    // suivante s'exécuterait sur un ensemble vide en se croyant verte.
    for (const titre of titres) {
      expect(jetonsInternes(titre), `aucun identifiant extrait de ${titre}`).not.toHaveLength(0);
    }
  });

  test("aucun jeton interne du paquet n'apparaît dans l'export", () => {
    exigeExport();
    const jetons = [...new Set(titresRecus().flatMap(jetonsInternes))];
    const fuites: string[] = [];
    for (const { chemin, contenu } of pagesExportees()) {
      for (const jeton of jetons) {
        if (contenu.includes(jeton)) fuites.push(`${chemin} porte ${jeton}`);
      }
    }
    expect(fuites, `références internes publiées :\n${fuites.join("\n")}`).toEqual([]);
  });

  test("le titre retenu reste DIT, la citation n'est pas effacée", () => {
    exigeExport();
    const page = pagesExportees().find((p) => p.chemin.endsWith("how-an-ai-content-tool-should-read-your-sources.html"));
    expect(page, "la page de revue est absente de l'export").toBeDefined();
    const n = titresRecus().length;
    // Autant d'étiquettes de retrait que de sources reçues : la page ne prétend pas avoir moins
    // de sources qu'elle n'en a.
    expect((page?.contenu.match(/Source title withheld from this page/g) ?? []).length).toBeGreaterThanOrEqual(n);
  });
});

describe("la réception refuse de construire si elle n'a rien retiré", () => {
  test("un paquet sans bloc de source fait ÉCHOUER la construction, il ne passe pas en silence", () => {
    // Le genre d'un bloc est une union fermée : un bloc `source` renommé est une erreur de
    // compilation, pas une fuite silencieuse. Le cas qui reste possible est celui-ci — un paquet
    // qui n'apporte aucune source. La réception doit alors refuser, car une page rendue sans
    // qu'aucun titre ait été examiné n'a pas été mesurée.
    const brut = JSON.parse(
      readFileSync(path.join(RACINE, "content-document.json"), "utf8"),
    ) as { body: { kind: string }[] };
    const sansSource = { ...brut, body: brut.body.filter((b) => b.kind !== "source") };

    expect(() =>
      documentSansReferencesInternes(sansSource as Parameters<typeof documentSansReferencesInternes>[0]),
    ).toThrow(/aucun titre de source retiré/);

    // Témoin positif : la MÊME fonction accepte le paquet réel. Sans cela, un `toThrow` vert
    // pourrait venir d'une fonction qui refuse tout.
    expect(() =>
      documentSansReferencesInternes(brut as Parameters<typeof documentSansReferencesInternes>[0]),
    ).not.toThrow();
  });
});

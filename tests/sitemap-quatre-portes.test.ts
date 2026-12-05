import { describe, expect, test } from "vitest";

import { listInsightEntries } from "@/lib/content-surface-engine/site-integration";
import {
  evaluateInsightGates,
  insightIsIndexable,
} from "@/lib/content-surface-engine/site-integration/insight-indexable";
import type { ContentDocument } from "@/lib/content-surface-engine/contract/content-document";

/**
 * Le sitemap consulte les QUATRE PORTES, pas deux champs du document.
 *
 * Avant le 04/12/2026, `app/sitemap.ts` promettait en en-tête la conjonction
 * CONTENT && FIDELITY && SURFACE && PUBLICATION, et filtrait sur
 * `truth.publicationStatus === "published" && seo.indexingIntent === "index"`. `decideIndexable`
 * existait, exporté, appelé par aucun fichier de `app/` ni `lib/`.
 *
 * Le corpus du jour ne le montrait pas : douze brouillons, donc le premier champ suffisait à
 * n'émettre aucune URL. La sûreté était ACCIDENTELLE. L'épreuve ci-dessous retire précisément
 * cette protection accidentelle — elle marque un brouillon « publié + index demandé » — et exige
 * qu'il reste hors du sitemap.
 */

/** L'ancien prédicat, gardé ICI pour montrer ce qu'il aurait laissé passer. */
function ancienPredicat(document: ContentDocument): boolean {
  return (
    document.truth.publicationStatus === "published" && document.seo.indexingIntent === "index"
  );
}

function unBrouillon(): ContentDocument {
  const entry = listInsightEntries().find(
    (e) => e.document.truth.publicationStatus !== "published",
  );
  if (entry === undefined) throw new Error("aucun brouillon dans le corpus : l'épreuve n'a rien à retirer");
  return entry.document;
}

describe("sitemap — les quatre portes, pas deux champs", () => {
  test("témoin : aujourd'hui aucun article du corpus n'est indexable, et on sait POURQUOI", () => {
    const entries = listInsightEntries();
    expect(entries.length, "corpus vide : rien n'est mesuré").toBeGreaterThan(0);

    const raisons = new Set<string>();
    for (const e of entries) {
      const g = evaluateInsightGates(e.document);
      expect(g.decision.indexable, `${e.document.identity.slug} est indexable`).toBe(false);
      for (const r of g.decision.reasons) raisons.add(r.code);
    }
    // Un zéro sans cause lue est un zéro qu'on ne peut pas défendre.
    expect([...raisons].sort()).toContain("publication-pass-failed");
  });

  test("ÉPREUVE — un brouillon marqué « publié + index » reste hors du sitemap", () => {
    const doc = unBrouillon();
    const force = {
      ...doc,
      truth: { ...doc.truth, publicationStatus: "published" },
      seo: { ...doc.seo, indexingIntent: "index" },
    } as ContentDocument;

    // L'ANCIEN prédicat l'aurait laissé passer — c'est le contraste qui rend l'épreuve probante.
    expect(ancienPredicat(force), "l'ancien prédicat aurait refusé : l'épreuve ne prouve rien").toBe(true);

    // Le nouveau refuse, et sa raison est lisible.
    const g = evaluateInsightGates(force);
    expect(g.decision.indexable, "un document sans verdict de porte est entré au sitemap").toBe(false);
    expect(g.decision.reasons.length, "refusé sans aucune raison : la décision n'est pas lisible").toBeGreaterThan(0);
  });

  test("la fidélité est RÉELLEMENT mesurée quand la source est là", () => {
    // Correction d'une supposition que j'avais écrite avant de la mesurer : je croyais la fidélité
    // des insights NON MESURÉE. Elle l'est — le Markdown qui fait foi est sur le disque et
    // l'oracle conclut. Ce qui ferme la porte aujourd'hui est donc PUBLICATION, pas la fidélité.
    const g = evaluateInsightGates(unBrouillon());
    expect(g.fidelityPass.passed).toBe(true);
    expect(g.fidelityPass.sourceFingerprint, "une fidélité réussie sans empreinte n'a rien comparé").not.toBe("");
  });

  test("une source ABSENTE rend NON MESURÉ, et non mesuré ne rend pas indexable", () => {
    // La règle que ce dépôt a payée ailleurs : une absence de mesure n'est pas un succès.
    // On déplace le slug vers un nom sans Markdown sur le disque — la mesure devient impossible,
    // et la porte doit se fermer plutôt que s'ouvrir par défaut.
    const doc = unBrouillon();
    const sansSource = {
      ...doc,
      identity: { ...doc.identity, slug: "ce-slug-n-a-aucun-markdown-sur-le-disque" },
      truth: { ...doc.truth, publicationStatus: "published" },
      seo: { ...doc.seo, indexingIntent: "index" },
    } as ContentDocument;

    const g = evaluateInsightGates(sansSource);
    expect(g.fidelityPass.passed, "une mesure impossible est passée pour un succès").toBe(false);
    expect(g.fidelityPass.sourceFingerprint, "une empreinte non vide pour une mesure qui n'a pas eu lieu").toBe("");
    expect(g.decision.indexable).toBe(false);
    expect(g.decision.reasons.map((r) => r.code)).toContain("fidelity-pass-failed");
  });

  test("`insightIsIndexable` et la décision complète ne peuvent pas diverger", () => {
    for (const e of listInsightEntries().slice(0, 5)) {
      expect(insightIsIndexable(e.document)).toBe(evaluateInsightGates(e.document).decision.indexable);
    }
  });
});

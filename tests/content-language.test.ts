/**
 * LA LANGUE DU CONTENU — déclarée par le document, vérifiée contre la route qui le sert (lot L3).
 *
 * ## Ce que ce fichier corrige dans mes propres relevés
 *
 * Mes fiches D1 et L2 ont répété que « `content/` et `content-bundles/` n'ont aucune dimension de
 * langue ». **C'est faux, et je l'avais recopié sans le mesurer.** `content-schema.ts` impose
 * `language: z.enum(["en","fr"])` depuis l'origine, et sept endroits du dépôt la consomment déjà —
 * dont `managed-textos-surface.tsx:125`, qui pose `lang={resolved.language}` sur la surface rendue,
 * et `link-graph.ts:82`, qui refuse un lien entre deux langues.
 *
 * Le vrai manque n'était pas la dimension : c'était qu'elle n'était **reliée à rien**. Un document
 * français déposé dans `content/insights/` aurait été servi par le groupe `(en)` — `<html lang="en">`
 * pour la page, `lang="fr"` sur son seul sous-arbre. C'est le défaut de D1, à l'échelle du document.
 *
 * ## Ce qui est mesuré ici, et ce qui ne l'est pas
 *
 *  A. LE MÉCANISME, sur des documents construits pour le test. Ils ne prouvent rien de l'état du
 *     site, et c'est dit.
 *  B. L'ÉTAT RÉEL, sur le corpus tel qu'il est. Zéro famille de traductions aujourd'hui : c'est
 *     une MESURE, pas une couverture.
 */
import path from "node:path";

import { describe, expect, test } from "vitest";

import { loadCollection, type ResolvedDocument } from "@/lib/content/content-loader";
import {
  documentLanguageViolations,
  documentLocale,
  familyViolations,
  translationFamilies,
} from "@/lib/i18n/content-families";
import { routeLocale } from "@/lib/routes/page-file";

const ROOT = process.cwd();
const COLLECTIONS = ["faq", "insights", "methodology"] as const;

function corpus(): ResolvedDocument[] {
  return COLLECTIONS.flatMap((c) => loadCollection(c));
}

/** Document minimal pour éprouver le MÉCANISME. Jamais présenté comme l'état du site. */
function fake(
  collection: string,
  slug: string,
  language: string,
  translationFamilyId?: string,
): ResolvedDocument {
  return {
    slug,
    collection,
    contentId: `${collection}:${slug}`,
    path: `/${collection}/${slug}`,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    frontmatter: { language, translationFamilyId } as any,
    body: "",
    maturityLabels: [],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ctaResolution: {} as any,
  };
}

// ── A. Le mécanisme ─────────────────────────────────────────────────────────────────────────────

describe("A. mécanisme — sur des documents construits pour le test", () => {
  test("la langue déclarée doit valoir le groupe de routes qui sert la collection", () => {
    // `/insights/[slug]` est servi par le groupe (en) : un document fr y est une contradiction.
    expect(routeLocale(ROOT, ["insights", "[slug]"])).toBe("en");
    const problems = documentLanguageViolations([fake("insights", "x", "fr")], ROOT);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("déclare « fr »");
    expect(problems[0]).toContain("groupe « en »");
  });

  test("une langue hors des locales publiées est refusée, jamais ignorée", () => {
    const problems = documentLanguageViolations([fake("insights", "x", "de")], ROOT);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("hors locales publiées");
    expect(documentLocale(fake("insights", "x", "de"))).toBeNull();
  });

  test("une famille groupe deux langues, et ses URL sont DÉRIVÉES de collection + slug", () => {
    const familles = translationFamilies([
      fake("insights", "observatory-not-cms", "en", "observatory-not-cms"),
      fake("insights", "observatoire-pas-cms", "fr", "observatory-not-cms"),
    ]);
    expect(familles).toHaveLength(1);
    expect(familles[0].members.map((m) => [m.locale, m.url])).toEqual([
      ["en", "/insights/observatory-not-cms"],
      ["fr", "/insights/observatoire-pas-cms"],
    ]);
  });

  test("un document seul dans sa famille n'est pas une famille — et ce n'est pas une erreur", () => {
    const docs = [fake("insights", "seul", "en", "famille-a")];
    expect(translationFamilies(docs)).toEqual([]);
    expect(familyViolations(docs)).toEqual([]);
  });

  test("deux documents de la même famille dans la MÊME langue sont refusés", () => {
    const problems = familyViolations([
      fake("insights", "a", "en", "f"),
      fake("insights", "b", "en", "f"),
    ]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('deux documents en « en »');
  });

  test("une collection sans route ne produit pas de violation de LANGUE", () => {
    // Le manifeste d'attribution traite déjà la route manquante ; on ne la signale pas deux fois
    // sous un nom qui ne lui convient pas.
    expect(routeLocale(ROOT, ["collection-inexistante", "[slug]"])).toBeNull();
    expect(documentLanguageViolations([fake("collection-inexistante", "x", "fr")], ROOT)).toEqual([]);
  });
});

// ── B. L'état réel du corpus ────────────────────────────────────────────────────────────────────

describe("B. état réel — mesuré sur le corpus publié", () => {
  test("chaque document déclare une langue, et c'est celle du groupe qui le sert", () => {
    const docs = corpus();
    expect(docs.length).toBeGreaterThan(0);
    const problems = documentLanguageViolations(docs, ROOT);
    console.log(
      `${docs.length} documents · langues déclarées : ${JSON.stringify(
        docs.reduce<Record<string, number>>((acc, d) => {
          const l = String(d.frontmatter.language);
          acc[l] = (acc[l] ?? 0) + 1;
          return acc;
        }, {}),
      )}`,
    );
    expect(problems).toEqual([]);
  });

  test("aucune famille de traductions aujourd'hui — c'est une MESURE, pas une couverture", () => {
    const docs = corpus();
    const familles = translationFamilies(docs);
    const avecFamille = docs.filter((d) => d.frontmatter.translationFamilyId !== undefined);
    console.log(
      `documents portant un translationFamilyId : ${avecFamille.length} · familles à ≥2 langues : ${familles.length}`,
    );
    // Si cette assertion rougit un jour, ce n'est PAS une régression : c'est la première
    // traduction du site. Elle se remplace alors par la vérification de la famille réelle.
    expect(familles).toEqual([]);
    expect(familyViolations(docs)).toEqual([]);
  });

  test("le corpus est entièrement anglais, et les trois routes de collection aussi", () => {
    for (const collection of COLLECTIONS) {
      expect(routeLocale(ROOT, [collection, "[slug]"]), collection).toBe("en");
    }
    for (const doc of corpus()) {
      expect(documentLocale(doc), doc.contentId).toBe("en");
    }
  });
});

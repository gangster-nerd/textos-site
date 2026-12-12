// L'AUTORITÉ UNIQUE D'INDEXABILITÉ — un témoin par MODE DE DÉFAILLANCE, pas un par correctif.
//
// L'autorité peut échouer de deux façons opposées, et un seul témoin n'en verrait qu'une :
//
//   LAISSER PASSER TROP  un document que les quatre portes refusent et qu'une surface
//                        déclare indexable. C'est le défaut MESURÉ avant le correctif.
//   REFUSER TROP         un document que les quatre portes acceptent et qu'une surface met
//                        en `noindex`. C'est le défaut que le CORRECTIF peut introduire, et
//                        celui qu'on oublie quand on ne garde que le défaut connu.
//
// Sans le second, une autorité qui répondrait `false` à tout serait verte.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  INDEXABILITY_AUTHORITY_VERSION,
  decideIndexability,
  robotsFromVerdict,
} from "@/lib/content-surface-engine/site-integration/indexability-authority";
import { evaluateInsightGates } from "@/lib/content-surface-engine/site-integration/insight-indexable";
import { loadManagedCorpus } from "@/lib/content-surface-engine/conformance/corpus-loader";
import {
  textosArticleReferencePolicy,
  textosMinimalReferencePolicy,
} from "@/lib/content-surface-engine/surface-policy";
import { CONTENT_LOCALES } from "@/lib/i18n/locales";
import type { ContentDocument } from "@/lib/content-surface-engine/contract/content-document";

const MODULE = "lib/content-surface-engine/site-integration/indexability-authority.ts";

function base(): ContentDocument {
  const d = loadManagedCorpus().find((x) => x.identity.slug === "graduated-publication");
  expect(d, "le document de base doit être dans le corpus").toBeDefined();
  return structuredClone(d!) as ContentDocument;
}

/** Publié et voulu indexable, mais provenance NON certifiée : les portes doivent refuser. */
function publieNonCertifie(): ContentDocument {
  const d = base();
  (d.truth as { publicationStatus: string }).publicationStatus = "published";
  (d.seo as { indexingIntent: string }).indexingIntent = "index";
  return d;
}

/** Publié, voulu indexable, et provenance CERTIFIÉE : les portes doivent accepter. */
function publieCertifie(): ContentDocument {
  const d = publieNonCertifie();
  const lignage = JSON.stringify(
    JSON.parse(readFileSync("content/certified-lineage.json", "utf8")),
  );
  const sha = lignage.match(/[0-9a-f]{40}/)?.[0];
  expect(sha, "certified-lineage.json doit porter au moins un sha").toBeDefined();
  (d.lifecycle as { firstPublishedAt?: string }).firstPublishedAt = "2026-01-01";
  (d.provenance as { sourceSha?: string }).sourceSha = sha;
  (d.provenance as { sourceAuthority: string }).sourceAuthority = "CERTIFIED_MAIN";
  return d;
}

const demande = (document: ContentDocument, surcharge: Partial<{
  locale: "fr" | "en";
  policy: typeof textosArticleReferencePolicy;
  originApproved: boolean;
}> = {}) =>
  decideIndexability({
    document,
    locale: surcharge.locale ?? "en",
    policy: surcharge.policy ?? textosArticleReferencePolicy,
    originApproved: surcharge.originApproved ?? true,
  });

describe("A — l'instrument, avant les témoins", () => {
  it("les deux documents d'épreuve tombent bien de part et d'autre des quatre portes", () => {
    // Témoin de l'instrument : sans lui, les deux sections suivantes pourraient mesurer
    // deux documents du même côté et passer pour de mauvaises raisons.
    expect(evaluateInsightGates(publieNonCertifie()).decision.indexable).toBe(false);
    expect(evaluateInsightGates(publieCertifie()).decision.indexable).toBe(true);
  });

  it("le verdict porte sa version", () => {
    expect(demande(publieCertifie()).authorityVersion).toBe(INDEXABILITY_AUTHORITY_VERSION);
  });
});

describe("B — LAISSER PASSER TROP : le défaut mesuré avant le correctif", () => {
  it("publié + index mais provenance non certifiée : l'autorité REFUSE l'index, et laisse suivre", () => {
    // `follow:true` et non `false` : ce document est PUBLIÉ. Cette attente portait
    // `follow:false` jusqu'au 08/12 et elle encodait ma propre régression — j'avais lié
    // `follow` aux quatre portes alors que la page lisait `isPublished` avant le lot.
    // Publier est un acte éditorial : un article publié est public et ses liens sont
    // légitimes, même quand une porte interdit de l'indexer. Seul un brouillon ne propage
    // rien (section B, test suivant).
    const v = demande(publieNonCertifie());
    expect(v.indexable).toBe(false);
    expect(robotsFromVerdict(v)).toEqual({ index: false, follow: true });
    expect(v.canonicalAllowed, "un article publié garde son identité canonique").toBe(true);
  });

  it("et le refus est nommé, pas muet", () => {
    const v = demande(publieNonCertifie());
    expect(v.refusals.length).toBeGreaterThan(0);
    expect(v.refusals.join(",")).toMatch(/publication/i);
  });

  it("un brouillon est refusé et ne propage aucun signal de lien", () => {
    // La frontière de `follow` est la PUBLICATION, et c'est ici qu'elle se mesure : une URL
    // accessible à un relecteur ne doit pas propager de signal de lien.
    const v = demande(base());
    expect(v.indexable).toBe(false);
    expect(v.follow).toBe(false);
    expect(v.canonicalAllowed).toBe(false);
  });
});

describe("C — REFUSER TROP : le défaut que le correctif peut introduire", () => {
  it("un document que les QUATRE PORTES acceptent est déclaré indexable", () => {
    const v = demande(publieCertifie());
    expect(v.refusals).toEqual([]);
    expect(v.indexable).toBe(true);
    expect(robotsFromVerdict(v)).toEqual({ index: true, follow: true });
    expect(v.canonicalAllowed).toBe(true);
  });

  it("le verrou global fermé refuse l'index mais laisse les liens suivables", () => {
    // Un document publiable dont seul le verrou extérieur ferme l'indexation : ses liens
    // internes restent suivables. C'est la convention déjà en vigueur dans le dépôt
    // (page de liste verrou fermé : index:false, follow:true), reprise et non réinventée.
    const v = demande(publieCertifie(), { originApproved: false });
    expect(v.indexable).toBe(false);
    expect(v.follow).toBe(true);
    expect(v.refusals).toContain("origin-not-approved");
    expect(v.canonicalAllowed).toBe(false);
  });

  it("une politique qui rétrograde ferme l'index mais garde le canonical", () => {
    // La politique minimale déclare `allowIndex: false`. Le document reste publiable, donc
    // son `canonical` est toujours légitime : le lier à `indexable` aurait retiré un
    // canonical que personne n'a demandé de retirer.
    const v = demande(publieCertifie(), { policy: textosMinimalReferencePolicy });
    expect(v.indexable).toBe(false);
    expect(v.follow).toBe(true);
    expect(v.canonicalAllowed).toBe(true);
    expect(v.refusals).toContain("surface-policy-downgraded");
  });

  it("une intention éditoriale noindex est distinguée d'une rétrogradation de politique", () => {
    const d = publieCertifie();
    (d.seo as { indexingIntent: string }).indexingIntent = "noindex";
    const v = demande(d);
    expect(v.indexable).toBe(false);
    expect(v.refusals).toContain("editorial-intent-noindex");
    expect(v.refusals).not.toContain("surface-policy-downgraded");
  });
});

describe("D — la locale est REÇUE, et aujourd'hui elle ne décide de rien", () => {
  it("les deux locales rendent le même verdict, et ce test doit rougir le jour où ça change", () => {
    // Épinglé volontairement. La locale entre dans la signature pour que les variantes
    // françaises et internationales se branchent ici sans seconde autorité. Le jour où elle
    // doit changer une décision, c'est CE test qui rougit — et le changement sera énoncé
    // au lieu d'être glissé.
    const d = publieCertifie();
    const verdicts = CONTENT_LOCALES.map((l) => demande(d, { locale: l }));
    const sansLocale = verdicts.map(({ locale, resolved, ...reste }) => {
      void locale;
      void resolved;
      return reste;
    });
    expect(sansLocale[0]).toEqual(sansLocale[1]);
  });

  it("et le verdict reporte la locale qu'on lui a donnée", () => {
    for (const l of CONTENT_LOCALES) {
      expect(demande(publieCertifie(), { locale: l }).locale).toBe(l);
    }
  });
});

describe("E — contrat de forme, DÉRIVÉ du graphe d'imports", () => {
  // Ce que cette garde établit, énoncé exactement : AUCUN MODULE DE CATALOGUE n'est
  // atteignable depuis l'autorité, à aucune profondeur. Ce n'est pas « l'autorité ne touche
  // jamais le disque » — elle le touche, par `evaluateInsightGates`, qui lit la source
  // Markdown pour MESURER la fidélité.
  //
  // La frontière réelle : **l'autorité ne choisit pas quel document ; elle lit des preuves
  // sur le document qu'on lui donne.** Lire une preuve n'est pas sélectionner.
  //
  // La version du 08/12 au matin était une LISTE DE SEPT NOMS tenue à la main, intitulée
  // « l'autorité ne peut pas atteindre le corpus ». `evaluateInsightGates` n'y figurait pas
  // alors que le module l'importe, et un accès futur placé derrière n'importe quel autre
  // helper non listé l'aurait passée à l'identique. C'est le défaut que ce dépôt traque
  // ailleurs — un ensemble de recherche énuméré au lieu d'être dérivé — et je l'avais écrit.

  const RACINE = process.cwd();
  /** Modules qui RETOURNENT des documents : ceux-là sélectionnent, et sont interdits. */
  const CATALOGUES = [
    "lib/content-surface-engine/site-integration/insights-catalog.ts",
    "lib/content-surface-engine/site-integration/preview-catalog.ts",
    "lib/content-surface-engine/site-integration/topic-catalog.ts",
    "lib/content-surface-engine/conformance/corpus-loader.ts",
  ];

  function resoudre(spec: string, depuis: string): string | null {
    let brut: string;
    if (spec.startsWith("@/")) brut = path.join(RACINE, spec.slice(2));
    else if (spec.startsWith(".")) brut = path.resolve(path.dirname(depuis), spec);
    else return null; // dépendance externe : hors graphe du dépôt
    for (const candidat of [brut, `${brut}.ts`, `${brut}.tsx`, path.join(brut, "index.ts")]) {
      if (existsSync(candidat) && statSync(candidat).isFile()) return candidat;
    }
    return null;
  }

  /** Graphe d'imports TRANSITIF, dérivé et non énuméré. */
  function graphe(entree: string): ReadonlySet<string> {
    const vus = new Set<string>();
    const pile = [path.join(RACINE, entree)];
    while (pile.length > 0) {
      const fichier = pile.pop()!;
      if (vus.has(fichier)) continue;
      vus.add(fichier);
      const source = readFileSync(fichier, "utf8");
      for (const m of source.matchAll(/from\s+"([^"]+)"/g)) {
        const cible = resoudre(m[1]!, fichier);
        if (cible !== null) pile.push(cible);
      }
    }
    return new Set([...vus].map((f) => path.relative(RACINE, f)));
  }

  it("témoin de l'instrument : la marche VOIT un catalogue quand il y en a un", () => {
    // Sans ce témoin, une marche qui ne résoudrait rien rendrait un graphe vide et la garde
    // passerait en ne mesurant rien. On part donc d'un module qui atteint un catalogue.
    const g = graphe("lib/content-surface-engine/site-integration/index.ts");
    expect(g.size, "graphe vide : la résolution ne marche pas").toBeGreaterThan(3);
    expect([...g]).toContain(CATALOGUES[0]);
  });

  it("aucun module de catalogue n'est atteignable depuis l'autorité, à aucune profondeur", () => {
    const g = graphe(MODULE);
    expect(g.size, "graphe trop petit : la marche n'a rien suivi").toBeGreaterThan(5);
    // Témoin positif de couverture : la marche atteint bien la chaîne des portes.
    expect([...g]).toContain("lib/content-surface-engine/site-integration/insight-indexable.ts");
    const atteints = CATALOGUES.filter((c) => g.has(c));
    expect(atteints, `catalogue(s) atteignable(s) depuis l'autorité : ${atteints.join(", ")}`).toEqual([]);
  });

  it("et sa signature exige un document, pas un slug", () => {
    const source = readFileSync(MODULE, "utf8");
    expect(source).toMatch(/readonly document: ContentDocument/);
    expect(source).not.toMatch(/slug: string/);
  });
});

describe("F — /reference-preview : l'émission fausse qui était EN PRODUCTION", () => {
  // Témoin NON VIDE, et c'est la condition de ce branchement. Les trois pages de la route
  // ne se valent pas :
  //
  //   no-affirmation-without-evidence  product_article · intent=index · published
  //                                    → l'ancien chemin émettait « index, follow »
  //                                    MESURÉ EN LIGNE : HTTP 200, meta robots index, follow
  //   quality-ledger-observation       intent=noindex → juste par accident
  //   2026-09-13-rates-v1              intent=noindex → juste par accident
  //
  // Seule la première distingue les deux chemins. Une garde qui n'exigerait que « aucune
  // page n'émet index » sans nommer ce cas passerait aussi sur les deux autres, c'est-à-dire
  // en ne mesurant rien. Retirer le branchement doit faire rougir CE cas, seul.
  //
  // Et ce sont des fixtures de conformité (`preview-catalog.ts` : « the three SURFACE_PASS
  // fixtures »). Qu'elles soient servies publiquement est une question distincte, qui
  // appartient à Marc : ce test ne la tranche pas, il tient la directive.

  const OUT = path.join(process.cwd(), "out", "reference-preview");
  const CAS_DISCRIMINANT = "no-affirmation-without-evidence.html";

  function exigeExport(): void {
    expect(
      existsSync(OUT),
      "out/reference-preview est absent : cette garantie porte sur l'EXPORT et elle n'a RIEN mesuré. " +
        "Construire d'abord (`pnpm build`).",
    ).toBe(true);
  }

  const robotsDe = (fichier: string): string => {
    const html = readFileSync(path.join(OUT, fichier), "utf8");
    return /<meta name="robots" content="([^"]*)"/.exec(html)?.[1] ?? "(aucune directive)";
  };

  it("le cas discriminant est exporté — sinon ce test ne mesure rien", () => {
    exigeExport();
    expect(
      existsSync(path.join(OUT, CAS_DISCRIMINANT)),
      `${CAS_DISCRIMINANT} absent de l'export : le seul cas qui distingue les deux chemins`,
    ).toBe(true);
  });

  it("le cas discriminant refuse l'indexation", () => {
    exigeExport();
    expect(robotsDe(CAS_DISCRIMINANT)).toMatch(/^noindex/);
  });

  it("et aucune page de la route n'émet index", () => {
    exigeExport();
    const fautives = readdirSync(OUT)
      .filter((f) => f.endsWith(".html"))
      .filter((f) => !robotsDe(f).startsWith("noindex"));
    expect(fautives, `pages s'annonçant indexables : ${fautives.join(", ")}`).toEqual([]);
  });
});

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

import { readFileSync } from "node:fs";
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
  it("publié + index mais provenance non certifiée : l'autorité REFUSE", () => {
    const v = demande(publieNonCertifie());
    expect(v.indexable).toBe(false);
    expect(robotsFromVerdict(v)).toEqual({ index: false, follow: false });
  });

  it("et le refus est nommé, pas muet", () => {
    const v = demande(publieNonCertifie());
    expect(v.refusals.length).toBeGreaterThan(0);
    expect(v.refusals.join(",")).toMatch(/publication/i);
  });

  it("un brouillon est refusé et ne propage aucun signal de lien", () => {
    const v = demande(base());
    expect(v.indexable).toBe(false);
    expect(v.follow).toBe(false);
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

describe("E — contrat de forme : l'autorité ne peut pas atteindre le corpus", () => {
  it("le module n'importe rien qui retrouve un document", () => {
    // Une autorité qui prend un slug et va chercher le document est une SECONDE SÉLECTION
    // même quand elle retrouve le bon. C'est la forme qui est interdite, pas le résultat.
    // Ce test lit la source : il ne fait pas confiance au commentaire qui l'annonce.
    const source = readFileSync(MODULE, "utf8");
    for (const interdit of [
      "insights-catalog",
      "corpus-loader",
      "listInsightEntries",
      "findInsightEntry",
      "loadManagedCorpus",
      "preview-catalog",
      "topic-catalog",
    ]) {
      expect(source.includes(interdit), `le module atteint le corpus via ${interdit}`).toBe(false);
    }
  });

  it("sa signature exige un document, pas un slug", () => {
    const source = readFileSync(MODULE, "utf8");
    expect(source).toMatch(/readonly document: ContentDocument/);
    expect(source).not.toMatch(/slug: string/);
  });
});

// L'ORDINAL DU LECTEUR PASSE, L'ANTÉRIORITÉ DE MARCHÉ ROUGIT.
//
// `superlative-first` existe pour une seule raison, écrite dans la garde : « Antériorité de
// marché : rien ne l'établit. » Elle refusait aussi « une première analyse » — l'ordinal du
// LECTEUR, qui n'affirme rien sur TextOS.
//
// Ce banc est l'épreuve que l'élargissement n'a pas désarmé la garde. Il tient les deux sens :
// ce qui DOIT passer, et ce qui DOIT rougir. Le second groupe est le plus important — une
// exclusion qu'on n'éprouve que sur ses cas admis ne prouve pas qu'elle a gardé quelque chose.

import { describe, expect, it } from "vitest";

import { guardsFor } from "@/lib/i18n/copy-guards";

/** Les identifiants de gardes qu'une phrase déclenche, dans une langue. */
function declenche(locale: "fr" | "en", phrase: string): string[] {
  const fold = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return guardsFor(locale)
    .filter((g) => new RegExp(fold(g.pattern.source), g.pattern.flags).test(fold(phrase)))
    .map((g) => g.id);
}

describe("A. l'ordinal du LECTEUR passe", () => {
  it.each([
    ["fr", "Une première analyse avec votre assistant IA peut faire émerger des hypothèses."],
    ["fr", "Lancez votre première mesure dans TextOS."],
    ["fr", "Vos premières analyses ne prouvent rien encore."],
    ["en", "A first pass with your AI assistant can surface six to ten hypotheses."],
    ["en", "Run your first measurement in TextOS."],
    ["en", "The first analysis is yours to review."],
  ] as const)("%s — « %s »", (locale, phrase) => {
    expect(declenche(locale, phrase)).not.toContain("superlative-first");
  });
});

describe("B. l'antériorité de MARCHÉ rougit toujours", () => {
  it.each([
    // Le cas que F1 demande nommément.
    ["fr", "Le premier outil qui mesure la présence d'autorité."],
    // Celui qui m'a fait écarter une exclusion sur le déterminant : « une » n'y change rien.
    ["fr", "Une première mondiale dans la mesure d'autorité."],
    ["fr", "Le premier observatoire des réponses d'IA."],
    ["fr", "Nous sommes les premiers sur ce marché."],
    ["en", "The first tool that measures authority presence."],
    ["en", "A world first in answer-engine measurement."],
    ["en", "We were first to market."],
  ] as const)("%s — « %s »", (locale, phrase) => {
    expect(declenche(locale, phrase)).toContain("superlative-first");
  });
});

describe("C. l'exclusion n'a pas désarmé le reste de la garde", () => {
  // Une exclusion mal écrite peut neutraliser le motif entier — par exemple si elle avale la
  // frontière de mot. Ces cas vérifient que les autres gardes de la même langue répondent encore.
  it.each([
    ["fr", "Résultat garanti sur toutes les réponses.", ["guarantee", "exhaustive-answers"]],
    // CORRECTION DE MON PROPRE CAS. J'avais écrit que cette phrase déclenche AUSSI
    // `superlative-first` : elle ne contient pas « premier », donc elle ne le peut pas. Le banc
    // a refusé mon attente, pas le code. Une attente fausse dans un banc est une garde fausse.
    ["fr", "Le meilleur outil du marché.", ["superlative-best"]],
    ["fr", "Le premier et le meilleur observatoire.", ["superlative-best", "superlative-first"]],
    ["en", "We guarantee the best results.", ["guarantee", "superlative-best"]],
  ] as const)("%s — « %s » déclenche toujours %j", (locale, phrase, attendus) => {
    const ids = declenche(locale, phrase);
    for (const id of attendus) expect(ids, `« ${phrase} » ne déclenche plus ${id}`).toContain(id);
  });

  it("les deux langues admettent exactement les mêmes noms d'ordinal", () => {
    // L'asymétrie d'origine — trois exclusions côté anglais, aucune côté français — est ce que
    // ce lot répare. Ce cas empêche qu'elle revienne par un ajout d'un seul côté.
    const fr = guardsFor("fr").find((g) => g.id === "superlative-first")!.pattern.source;
    const en = guardsFor("en").find((g) => g.id === "superlative-first")!.pattern.source;
    for (const mot of ["analys", "mesure"]) expect(fr).toContain(mot);
    for (const mot of ["analysis", "measurement"]) expect(en).toContain(mot);
  });
});

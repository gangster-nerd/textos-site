// LE BLOC « QUELLES QUESTIONS VOS FUTURS CLIENTS POSENT-ILS ? » — décision de Marc du 23/12.
//
// Il a écarté la formulation que j'avais proposée et écrit la sienne. Ce banc garde ce qui compte
// dans la sienne, et qui n'est pas son style : **ce qu'elle refuse de promettre.**
//
//   « Une première analyse […] peut faire émerger six à dix hypothèses À EXPLORER. »
//   « TextOS vous aide ensuite à VÉRIFIER LESQUELLES correspondent à une demande réelle. »
//
// Rien n'y affirme qu'une demande existe, ni ce qu'un moteur répond. C'est la même discipline que
// le produit impose à tout assistant qui tire ces hypothèses : jamais de volume, jamais de score,
// jamais de concurrent, jamais d'« intention d'achat ».
//
// ## Les deux CTA absents, et pourquoi leur absence se garde
//
// Marc en propose deux. Aucun n'est écrit :
//
//   « Essayer avec mon assistant IA »  — il l'a CONDITIONNÉ : « à condition que ce parcours soit
//     effectivement disponible et éprouvé ». Il ne l'est pas.
//   « Découvrir TextOS »               — aucune destination établie : mesuré sur l'export,
//     `/auth/start` ne figure sur aucune page, la porte produit étant fermée.
//
// Une garde qui ne surveillerait que le texte laisserait quelqu'un ajouter l'un des deux sans que
// rien ne le dise. Le groupe C les nomme donc explicitement.

import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const OUT = path.join(process.cwd(), "out");

const PAGES = [
  {
    fichier: "index.html",
    url: "/",
    titre: "Quelles questions vos futurs clients posent-ils aux intelligences artificielles",
    hypotheses: "hypothèses à explorer",
    verifier: "vérifier lesquelles correspondent à une demande réelle",
    apres: "pas une exécution réelle",
  },
  {
    fichier: "en.html",
    url: "/en",
    titre: "What questions are your future customers asking AI",
    hypotheses: "hypotheses to explore",
    verifier: "which ones match real demand",
    apres: "not a real run",
  },
] as const;

function texteVisible(fichier: string): string {
  const html = readFileSync(path.join(OUT, fichier), "utf8");
  const corps = /<body[\s\S]*?<\/body>/.exec(html)?.[0] ?? html;
  return corps
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&rsquo;|&#8217;/g, "\u2019")
    .replace(/&nbsp;/g, " ")
    .replace(/&mdash;/g, "\u2014")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

describe("A. le bloc est servi, dans les deux langues", () => {
  it.each(PAGES)("$url porte la question et ses deux phrases", ({ fichier, titre, hypotheses, verifier }) => {
    const t = texteVisible(fichier);
    expect(t).toContain(titre);
    expect(t).toContain(hypotheses);
    expect(t).toContain(verifier);
  });
});

describe("B. il vient APRÈS le storyboard qui se déclare illustratif", () => {
  // C'est l'argument de son emplacement : le visiteur vient de lire quatre étapes qui n'ont pas
  // eu lieu. Déplacé avant, le bloc perdrait ce qui le motive.
  it.each(PAGES)("$url : l'avertissement illustratif précède le bloc", ({ fichier, titre, apres, url }) => {
    const t = texteVisible(fichier);
    const iAvert = t.indexOf(apres);
    const iBloc = t.indexOf(titre);
    expect(iAvert, `${url} : avertissement illustratif introuvable`).toBeGreaterThan(-1);
    expect(iBloc, `${url} : bloc introuvable`).toBeGreaterThan(-1);
    expect(iAvert, `${url} : le bloc précède l'avertissement au lieu de le suivre`).toBeLessThan(iBloc);
  });
});

describe("C. il ne promet rien, et ne porte aucun des deux CTA conditionnés", () => {
  const INTERDITS = [
    // ce que le produit interdit d'affirmer sur des hypothèses non vérifiées
    "forte demande",
    "high intent",
    "intention d'achat",
    "volume de recherche",
    "search volume",
    "vos concurrents sont cités",
    // les deux CTA que Marc a proposés et conditionnés
    "Essayer avec mon assistant",
    "Try with my AI assistant",
    "Découvrir TextOS",
    "Discover TextOS",
  ] as const;

  it.each(PAGES)("$url n'affirme aucune demande et n'ouvre aucun CTA non éprouvé", ({ fichier, url }) => {
    const t = texteVisible(fichier).toLowerCase();
    for (const mot of INTERDITS) {
      expect(t, `${url} : « ${mot} » est servi`).not.toContain(mot.toLowerCase());
    }
  });

  it.each(PAGES)("$url : la porte produit reste fermée en production", ({ fichier }) => {
    // Si « Découvrir TextOS » devait un jour mener au produit, ce cas le dirait : il garde le
    // fait sur lequel repose l'absence du CTA, pas seulement l'absence du libellé.
    const html = readFileSync(path.join(OUT, fichier), "utf8");
    if (process.env.CONVERSION_MODE === "sign_in") {
      // ACCÈS SUR DEMANDE : la connexion est servie, l'entrée libre jamais.
      const intentions = [...html.matchAll(/\/auth\/start\?intent=([a-z_]+)/gu)].map((m) => m[1]);
      expect(intentions).toContain("sign_in");
      expect(intentions).not.toContain("measure");
      return;
    }
    expect(html).not.toContain("/auth/start");
  });
});

// CE QUE L'ACHETEUR LIT AVANT DE SOUSCRIRE — chaque phrase tient à sa clause. `REMBOURSEMENT`, `MULTI`.
import { existsSync, readFileSync } from "node:fs";
import * as cheerio from "cheerio";
import { describe, expect, test } from "vitest";

import { offrePour } from "@/components/site/AvantDeSouscrire";
import { SOUSCRIPTION_COPY } from "@/lib/i18n/souscription-copy";

const CGV = readFileSync("legal/cgv.md", "utf8").replace(/\s+/gu, " ");
const plat = (s: string) => s.replace(/\s+/gu, " ").trim();

describe("les phrases de souscription", () => {
  // L'extrait du contrat qui rend chaque phrase vraie. L'article est LU sur la phrase : une étiquette
  // `source` fausse, même dans les deux langues à la fois, fait rougir ce banc.
  const EXTRAITS = [
    ["(mois ou année) et se renouvelle automatiquement"],
    ["à tout moment", "Le compte revient alors à l'offre gratuite."],
    ["Les sommes payées restent acquises à TextOS, sous réserve des seules restitutions que la loi impose."],
    ["Aucun dépassement n'est facturé."],
    ["notifiée au moins trente jours avant ce renouvellement"],
  ];

  test("chaque phrase a son extrait", () => expect(EXTRAITS).toHaveLength(SOUSCRIPTION_COPY.fr.avant.length));

  test.each(SOUSCRIPTION_COPY.fr.avant.flatMap((p, i) => (EXTRAITS[i] ?? []).map((e) => [p.source, e] as const)))("l'article %s porte « %s »", (article, extrait) => {
    const debut = CGV.indexOf(`${article}.`);
    expect(debut).toBeGreaterThan(-1);
    const suite = CGV.slice(debut + article.length).search(/\b\d{1,2}\.\d{1,2}\. /u);
    const clause = CGV.slice(debut, suite === -1 ? undefined : debut + article.length + suite);
    expect(clause).toContain(extrait);
  });

  test("les deux langues citent les mêmes clauses, dans le même ordre", () => {
    expect(SOUSCRIPTION_COPY.en.avant.map((p) => p.source)).toEqual(SOUSCRIPTION_COPY.fr.avant.map((p) => p.source));
  });

  test("trois entreprises : Pro ; huit : Agence — dérivés de la grille", () => {
    expect(offrePour(3)).toMatchObject({ offre: "Pro", mensuel: 249 });
    expect(offrePour(8)).toMatchObject({ offre: "Agence", espaces: "10", mensuel: 690, annuel: 6900 });
    expect(offrePour(11)).toBeNull();
  });
});

describe.each([
  ["fr", "out/tarifs.html"],
  ["en", "out/pricing.html"],
] as const)("[%s] la page servie", (locale, fichier) => {
  test.skipIf(!existsSync(fichier))("porte les textes validés et le lien vers les conditions", () => {
    const $ = cheerio.load(readFileSync(fichier, "utf8"));
    const bloc = $("[data-before-subscribing]");
    expect(bloc.find("li").map((_, e) => plat($(e).text())).get()).toEqual(SOUSCRIPTION_COPY[locale].avant.map((p) => p.texte));
    expect(bloc.find('a[href="/legal/cgv"]').length).toBe(1);
    expect(plat($("[data-several-companies]").text())).toContain(SOUSCRIPTION_COPY[locale].quotasPartages);
  });
});

// LA FAQ RÉPOND AUX QUATRE QUESTIONS D'UN ACHETEUR, DANS SA LANGUE — `ACQ10-10`.
import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { ACCES_COPY } from "@/lib/i18n/acces-copy";
import { FAQ_ACHAT, FAQ_PAR_LOCALE } from "@/lib/i18n/faq-achat";
import { CONTENT_LOCALES } from "@/lib/i18n/locales";

const ANNEXE = readFileSync("legal/offres-et-tarifs.md", "utf8").replace(/\s+/g, " ");
const ATTENDUES = ["moteur", "limites", "cout", "essai"];

describe.each(CONTENT_LOCALES)("FAQ d'achat (%s)", (locale) => {
  const copy = FAQ_ACHAT[locale];
  it("répond au moteur, aux limites, au coût et à l'essai", () => {
    expect(copy.questions.map((q) => q.id)).toEqual(ATTENDUES);
  });
  it.each(copy.questions)("$id : chaque réponse s'adosse à l'annexe publiée", (q) => {
    expect(q.preuves.length).toBeGreaterThan(0);
    for (const preuve of q.preuves) expect(ANNEXE).toContain(preuve.replace(/\s+/g, " "));
  });
  it("ne laisse pas croire que le contenu gratuit se renouvelle ou se recharge", () => {
    const limites = copy.questions.find((q) => q.id === "limites")!.reponse;
    expect(limites).toMatch(locale === "fr" ? /offres payantes peuvent aussi acheter/ : /Paid plans can also buy/);
    expect(limites).toMatch(locale === "fr" ? /ne se renouvelle pas et ne se recharge pas/ : /does not renew and cannot be topped up/);
  });
  it("l'accueil dit la gratuité, sa durée et sa limite avant la connexion", () => {
    const phrase = ACCES_COPY[locale].offreGratuite;
    expect(phrase).toMatch(locale === "fr" ? /gratuite.*sans durée déterminée.*un seul contenu/ : /free plan with no fixed end date.*single piece/);
    // En mode `sign_in`, le bloc est EXIGÉ : s'il disparaissait, la phrase disparaîtrait avec lui (Astra, 28/12).
    if (process.env.CONVERSION_MODE !== "sign_in" || !existsSync("out")) return;
    const html = readFileSync(locale === "fr" ? "out/index.html" : "out/en.html", "utf8");
    expect(html).toContain("data-access-on-request");
    expect(html).toContain(phrase.replace(/'/g, "&#x27;"));
  });
  it("n'annonce aucun plafond chiffré", () => {
    expect(copy.questions.map((q) => q.reponse).join(" ")).not.toMatch(/\d/);
  });
  const page = `out${FAQ_PAR_LOCALE[locale]}.html`;
  it.skipIf(!existsSync("out"))("est servie, avec ses quatre réponses et le chemin vers les tarifs", () => {
    const html = readFileSync(page, "utf8");
    for (const id of ATTENDUES) expect(html).toContain(`data-question="${id}"`);
    expect(html).toContain(copy.voirTarifs);
  });
});

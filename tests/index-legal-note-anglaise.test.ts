/**
 * UN LECTEUR ANGLOPHONE SAIT QUELLE LANGUE FAIT FOI — `ACQ10-11`.
 *
 * Le critère : « accéder aux documents applicables et comprendre leur langue ». Mesuré le 26/12/2026
 * sur la production : le pied de `/en` mène à `/legal`, index français, et la règle de l'article 19.4
 * n'était lisible qu'au bas des CGV, en français.
 *
 * Le banc confronte la note à la CLAUSE : si l'article change de numéro ou de sens, la note rougit.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const PAGE = join(process.cwd(), "out", "legal.html");
const ACCUEIL_EN = join(process.cwd(), "out", "en.html");
const CGV = readFileSync(join(process.cwd(), "legal", "cgv.md"), "utf-8");

const note = (): string => /<p[^>]*data-legal-language-note[^>]*>[\s\S]*?<\/p>/.exec(readFileSync(PAGE, "utf-8"))?.[0] ?? "";

describe.skipIf(!existsSync(PAGE))("note de langue de l'index légal", () => {
  it("est servie, en anglais et déclarée comme telle", () => {
    expect(note()).toContain('lang="en"');
    expect(note()).toContain("the French version prevails");
  });

  it("cite l'article qui porte réellement la règle, et y mène", () => {
    const article = /article (\d+\.\d+) of the terms/.exec(note())?.[1];
    expect(article).toBeDefined();
    const clause = CGV.split("\n").find((l) => l.startsWith(`${article}.`)) ?? "";
    expect(clause).toContain("la version française prévaut");
    expect(note()).toContain('href="/legal/cgv"');
  });

  it("ne laisse pas croire qu'une version anglaise du contrat est servie", () => {
    expect(note()).toContain("No English version of the contract is published");
    expect(existsSync(join(process.cwd(), "out", "en", "legal.html"))).toBe(false);
  });

  it("est atteinte depuis l'accueil anglais", () => {
    expect(readFileSync(ACCUEIL_EN, "utf-8")).toMatch(/<a[^>]*href="\/legal"/);
  });
});

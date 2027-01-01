import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const PAGE = readFileSync(new URL("../components/site/TarifsSurface.tsx", import.meta.url), "utf8");

it("« Choisir une offre » arrive sur les conditions, puis sur les offres", () => {
  const ancre = PAGE.indexOf('<div id="choisir-une-offre">');
  const conditions = PAGE.indexOf("<AvantDeSouscrire", ancre);
  const offres = PAGE.indexOf("<OffresCompteExistant", ancre);
  expect(PAGE).toContain('href="#choisir-une-offre"');
  expect(PAGE.split('id="choisir-une-offre"')).toHaveLength(2);
  expect(ancre).toBeGreaterThan(0);
  expect(conditions).toBeGreaterThan(ancre);
  expect(offres).toBeGreaterThan(conditions);
  expect(PAGE.slice(ancre, conditions)).not.toContain("</div>");
});

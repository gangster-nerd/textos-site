import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import * as cheerio from "cheerio";
import { describe, expect, it } from "vitest";

const OUT = path.join(new URL("..", import.meta.url).pathname, "out");
const page = (nom: string) => cheerio.load(readFileSync(path.join(OUT, nom), "utf8"));

describe.skipIf(!existsSync(path.join(OUT, "index.html")))("CTA — chaque lien de navigation se lit dans la langue de la page", () => {
  it.each([
    ["index.html", /^(Methodology|FAQ|Privacy|Insights)$/u, "(en anglais)"],
    ["tarifs.html", /^(Methodology|FAQ|Privacy|Insights)$/u, "(en anglais)"],
    ["en.html", /^(Offres et tarifs|Documents légaux)$/u, "(in French)"],
    ["pricing.html", /^(Offres et tarifs|Documents légaux)$/u, "(in French)"],
  ])("%s", (nom, etranger, annonce) => {
    const $ = page(nom);
    const liens = $("header a, footer a").toArray();
    const textes = liens.map((a) => $(a).text().trim());
    expect(textes.length).toBeGreaterThan(6);
    expect(textes.filter((t) => etranger.test(t))).toEqual([]);
    const autreLangue = liens.filter((a) => $(a).attr("hreflang") !== undefined);
    expect(autreLangue.length).toBeGreaterThan(1);
    for (const a of autreLangue) expect($(a).text()).toContain(annonce);
  });

  it("aucun tableau d'un document légal n'élargit la page", () => {
    const $ = page("legal/offres-et-tarifs.html");
    expect($("table").length).toBeGreaterThan(1);
    expect($("table").filter((_, t) => $(t).closest(".table-scroll").length === 0).length).toBe(0);
  });
});

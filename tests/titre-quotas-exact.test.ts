// LE TITRE DU TABLEAU DES QUOTAS DIT CE QUE LE TABLEAU EST.
//
// ## Les deux défauts qu'il portait
//
// 1. « Ce que chaque offre comprend » au-dessus d'un tableau dont les colonnes sont Découverte,
//    Essai Pro et Pro. Essentiel (89 €) et Agence (690 €) n'y figurent pas : le titre annonçait
//    les quatre offres vendues et en couvrait UNE.
//
// 2. L'Essai Pro y tient une colonne, entre une offre gratuite et une offre payante, au même
//    rang qu'elles — alors qu'il dure quatorze jours et retombe. Décision de Marc du 23/12 :
//    « L'Essai Pro constitue une modalité d'essai et ne devrait pas être présenté comme une
//    offre commerciale permanente équivalente aux autres. »
//
// ## Pourquoi ce banc compare le TITRE aux COLONNES, et non à une liste écrite
//
// Une garde qui exigerait le titre exact « Découverte, essai et Pro » casserait à la première
// reformulation et n'empêcherait pas de rajouter une colonne sans toucher au titre. La règle
// tenue ici est un ACCORD : le titre ne promet pas plus de colonnes que le tableau n'en porte,
// et chaque colonne du tableau est nommée dans le titre.

import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { MODALITES_COPY } from "@/lib/i18n/modalites-copy";
import { OFFRES } from "@/lib/config/tarifs";

const OUT = path.join(process.cwd(), "out");
const PAGES = [
  { fichier: "tarifs.html", locale: "fr" as const, url: "/tarifs" },
  { fichier: "pricing.html", locale: "en" as const, url: "/pricing" },
];

/** L'en-tête du tableau des quotas, tel qu'il est servi. */
function colonnesServies(fichier: string): string[] {
  const html = readFileSync(path.join(OUT, fichier), "utf8");
  const table = (html.match(/<table[\s\S]*?<\/table>/g) ?? []).find((t) =>
    /Invocations|API and MCP/.test(t),
  );
  if (!table) return [];
  const premiere = (table.match(/<tr[^>]*>[\s\S]*?<\/tr>/) ?? [""])[0];
  return [...premiere.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)]
    .map((m) => m[1].replace(/<[^>]+>/g, "").trim())
    .slice(1); // la première cellule est l'en-tête de ligne (« Compteur »)
}

describe("A. le titre n'annonce pas plus que le tableau ne porte", () => {
  it.each(PAGES)("$url : le titre ne dit plus « chaque offre »", ({ locale }) => {
    const titre = MODALITES_COPY[locale].titre;
    // La formule interdite, dans les deux langues : elle promet le catalogue entier.
    expect(titre.toLowerCase()).not.toMatch(/chaque offre|each plan|each offer|toutes les offres/);
  });

  it.each(PAGES)("$url : chaque colonne servie est nommée dans le titre", ({ fichier, locale, url }) => {
    const colonnes = colonnesServies(fichier);
    expect(colonnes.length, `${url} : tableau des quotas introuvable`).toBeGreaterThan(0);
    const titre = MODALITES_COPY[locale].titre.toLowerCase();
    for (const col of colonnes) {
      // « Essai Pro » / « Pro trial » est nommé par le mot « essai » / « trial ».
      const mot = /essai|trial/i.test(col) ? (locale === "fr" ? "essai" : "trial") : col.toLowerCase();
      expect(titre, `${url} : la colonne « ${col} » n'est pas annoncée par le titre`).toContain(mot);
    }
  });
});

describe("B. l'essai est nommé comme un essai, pas comme une offre", () => {
  it.each(PAGES)("$url : le titre porte le mot qui le distingue", ({ locale }) => {
    const titre = MODALITES_COPY[locale].titre.toLowerCase();
    expect(titre).toContain(locale === "fr" ? "essai" : "trial");
  });

  it("l'essai n'est PAS une offre vendue du catalogue", () => {
    // Le témoin : si « Essai Pro » entrait un jour dans `OFFRES`, cette garde devrait être
    // repensée plutôt que contournée — et elle le dira.
    expect(OFFRES.map((o) => o.nom)).not.toContain("Essai Pro");
  });
});

describe("C. le lecteur sait où trouver la comparaison complète", () => {
  it.each(PAGES)("$url : le chapeau renvoie à l'annexe", ({ locale }) => {
    // Resserrer le titre crée une question — « et les deux autres offres ? ». La fermer dans le
    // même geste est ce qui distingue une correction d'un retrait.
    expect(MODALITES_COPY[locale].chapeau).toContain("Offres et tarifs");
  });

  it.each(PAGES)("$url : l'annexe est bien liée depuis la page", ({ fichier }) => {
    const html = readFileSync(path.join(OUT, fichier), "utf8");
    expect(html).toContain("/legal/offres-et-tarifs");
  });
});

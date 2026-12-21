// BANC DE LA DÉCLARATION DES DOCUMENTS LÉGAUX.
//
// Deux défauts symétriques menacent un index juridique, et tous deux sont invisibles à la
// relecture parce qu'ils vivent dans deux endroits qu'on ne lit jamais ensemble :
//
//   - l'index ANNONCE un document que le site ne sert pas → lien mort sur une page juridique ;
//   - le site SERT un document que l'index n'annonce pas → publié, mais introuvable.
//
// Ce banc lit l'ARTEFACT EXPORTÉ, pas les sources : c'est ce que le lecteur reçoit qui engage,
// et un index juste dans le JSX mais faux dans `out/` reste faux.
//
// Il ne vérifie AUCUN contenu contractuel, et ne lit aucun numéro de version : quatre contenus
// distincts de `legal/cgv.md` déclarent sur `main` la même « Version 2.0 » (mesuré le
// 21/12/2026), donc un banc qui s'adosserait à ce champ s'adosserait à rien.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  DOCUMENTS_LEGAUX,
  documentsRemisSurDemande,
  documentsServis,
} from "@/lib/legal/documents-legaux";

const SITE_ROOT = new URL("..", import.meta.url).pathname;
const OUT = path.join(SITE_ROOT, "out");
const INDEX = path.join(OUT, "legal.html");

// L'export n'existe pas tant que `pnpm build` n'a pas tourné. On ne veut PAS d'un banc qui passe
// au vert en l'absence d'artefact : il dormirait exactement là où il doit parler. On exige donc
// l'export pour les épreuves qui le lisent, et on échoue clairement s'il manque.
const EXPORT_PRESENT = existsSync(INDEX);

/** Le contenu de `<article>`, c'est-à-dire l'index SANS l'en-tête ni le pied, qui lient aussi. */
function articleDeLIndex(): string {
  const html = readFileSync(INDEX, "utf8");
  const m = /<article>([\s\S]*?)<\/article>/.exec(html);
  if (!m) throw new Error("`<article>` introuvable dans out/legal.html");
  return m[1];
}

function liensDeLArticle(): string[] {
  return [...articleDeLIndex().matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((m) => m[1]);
}

describe("déclaration des documents légaux", () => {
  it("l'export existe — sinon ce banc ne mesure rien", () => {
    expect(EXPORT_PRESENT, "lancer `pnpm build` avant la suite : ce banc lit out/").toBe(true);
  });

  it("chaque document servi a une page réellement exportée", () => {
    const manquants = documentsServis()
      .filter((d) => d.chemin !== null)
      .filter((d) => !existsSync(path.join(OUT, `${d.chemin!.replace(/^\//, "")}.html`)))
      .map((d) => `${d.chemin} (déclaré servi, aucune page exportée)`);

    expect(manquants).toEqual([]);
  });

  it("chaque document servi qui cite une source markdown la possède", () => {
    const absentes = documentsServis()
      .filter((d) => d.source !== null)
      .filter((d) => !existsSync(path.join(SITE_ROOT, d.source!)))
      .map((d) => `${d.chemin} → ${d.source}`);

    expect(absentes).toEqual([]);
  });

  it("l'index annonce EXACTEMENT les documents servis, ni plus ni moins", () => {
    const annonces = new Set(liensDeLArticle());
    const attendus = new Set(documentsServis().map((d) => d.chemin as string));

    const enTrop = [...annonces].filter((h) => !attendus.has(h));
    const oublies = [...attendus].filter((h) => !annonces.has(h));

    expect({ enTrop, oublies }).toEqual({ enTrop: [], oublies: [] });
  });

  it("un document remis sur demande n'a pas de route, et n'en a pas une qui traîne", () => {
    for (const doc of documentsRemisSurDemande()) {
      expect(doc.chemin, `${doc.intitule} : remis sur demande mais porte une route`).toBeNull();
    }
  });

  it("l'index mentionne chaque document remis sur demande", () => {
    // La phrase est de la prose, pas une dérivation : ce banc vérifie qu'elle n'oublie personne,
    // sans imposer sa tournure. Un document retiré de la publication sans être mentionné ici
    // disparaîtrait du site sans laisser d'adresse.
    const article = articleDeLIndex().toLowerCase();
    const oublies = documentsRemisSurDemande()
      .filter((d) => {
        const noyau = d.intitule.toLowerCase().replace(/\s*\(.*?\)\s*/g, " ").trim();
        return !article.includes(noyau);
      })
      .map((d) => d.intitule);

    expect(oublies).toEqual([]);
  });

  it("un document dont la langue diffère de l'index est marqué comme tel", () => {
    // L'index est français. Un lien vers un document étranger qui ne déclare pas sa langue fait
    // cliquer un intitulé dans une langue pour atterrir dans une autre, sans avertissement.
    const article = articleDeLIndex();
    const nonMarques = documentsServis()
      .filter((d) => d.langue !== "fr" && d.chemin !== null)
      .filter((d) => {
        const balise = new RegExp(`<a\\b[^>]*href="${d.chemin!.replace(/\//g, "\\/")}"[^>]*>`).exec(article)?.[0] ?? "";
        return !balise.includes(`lang="${d.langue}"`);
      })
      .map((d) => `${d.chemin} (${d.langue}) non marqué`);

    expect(nonMarques).toEqual([]);
  });

  it("la langue déclarée est celle que la page sert vraiment", () => {
    // SANS CETTE ÉPREUVE, la précédente est contournable par un seul mot. Elle ne regarde que les
    // documents DÉCLARÉS étrangers : passer `langue` à "fr" sur un document anglais vide son
    // filtre, le marqueur disparaît de l'index, et le banc reste au vert — c'est-à-dire que le
    // défaut même que tout ceci existe pour empêcher revient en silence. Découvert par l'épreuve
    // de retrait, qui n'a pas rougi là où elle devait.
    //
    // La déclaration n'est donc pas crue sur parole : la langue est confrontée au `<html lang>`
    // que la page EXPORTE, qui est ce que le lecteur et son lecteur d'écran reçoivent.
    const desaccords = documentsServis()
      .filter((d) => d.chemin !== null)
      .map((d) => {
        const fichier = path.join(OUT, `${d.chemin!.replace(/^\//, "")}.html`);
        const html = readFileSync(fichier, "utf8");
        const servie = /<html\b[^>]*\blang="([^"]+)"/.exec(html)?.[1] ?? "(aucune)";
        return servie === d.langue ? null : `${d.chemin} : déclarée ${d.langue}, servie ${servie}`;
      })
      .filter((x): x is string => x !== null);

    expect(desaccords).toEqual([]);
  });

  it("aucun chemin déclaré deux fois", () => {
    const chemins = DOCUMENTS_LEGAUX.map((d) => d.chemin).filter((c): c is string => c !== null);
    expect(chemins.length).toBe(new Set(chemins).size);
  });
});

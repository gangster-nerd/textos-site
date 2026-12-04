import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

/**
 * Garde : aucun fichier SUIVI sous `textos/runs/**` ne porte d'empreinte ni le nom du dépôt privé.
 *
 * ## Ce qui l'a rendue nécessaire
 *
 * Le 03/12/2026, le commit `d9adf6a` — celui dont le message annonçait que je retirais les
 * références internes **du rendu** — a ajouté par `git add -A` les six fichiers bruts du paquet CTC
 * à ce dépôt, qui est **public**. Mesuré ensuite : 33 sha256, 3 sha1, 17 jetons hexadécimaux courts
 * et une occurrence du nom du dépôt privé ; et `content-document.json` portait en clair les cinq
 * titres de sources que la page, elle, masquait.
 *
 * **Une protection du rendu ne protège pas les fichiers d'un dépôt public.** La règle existante ne
 * parlait que du DOM et du JSON-LD : son périmètre s'arrêtait avant le danger. Celle-ci porte sur
 * les fichiers.
 *
 * ## Deux choix de forme, tous deux payés d'une erreur
 *
 * 1. **Le motif est large.** Ma première mesure cherchait `\b[0-9a-f]{40}\b` et comptait 2 là où il
 *    y en avait 32 : une empreinte sha256 fait 64 caractères, que ce motif ne peut pas voir. Le
 *    motif retenu est donc « toute suite hexadécimale d'au moins 7 », sans borne haute.
 * 2. **L'exception est VÉRIFIÉE, pas déclarée.** Le chemin de la figure porte une empreinte dans
 *    son nom, et il doit rester : c'est un fichier servi sous `public/`, que tout visiteur voit.
 *    L'exception n'est donc pas une liste de chemins autorisés mais une question posée au disque —
 *    ce fichier existe-t-il sous `public/` ? Une liste protégerait les cas d'aujourd'hui ; la
 *    question vaut pour ceux de demain.
 */

const RACINE = process.cwd();
const PREFIXE = "textos/runs/";

/** Les fichiers SUIVIS sous textos/runs/ — demandés à git, jamais énumérés à la main. */
function fichiersSuivis(): string[] {
  const sortie = execFileSync("git", ["ls-files", "--", PREFIXE], { cwd: RACINE, encoding: "utf8" });
  return sortie.split("\n").filter((l) => l.trim() !== "");
}

/** Les chemins de fichiers réellement servis sous `public/`, cités dans ce contenu. */
function cheminsPublicsCites(contenu: string): string[] {
  const trouves: string[] = [];
  for (const m of contenu.matchAll(/"(\/[\w./-]+)"/g)) {
    const rel = m[1].replace(/^\//, "");
    if (existsSync(path.join(RACINE, "public", rel))) trouves.push(m[1]);
  }
  return trouves;
}

/** Le contenu privé d'un fichier : son texte, moins les chemins d'actifs publics vérifiés. */
function contenuPrive(contenu: string): string {
  let reste = contenu;
  for (const chemin of cheminsPublicsCites(contenu)) reste = reste.split(chemin).join("");
  return reste;
}

describe("textos/runs : aucun fichier suivi ne porte de référence interne", () => {
  test("l'instrument voit une empreinte de CHAQUE largeur — sinon il ne prouve rien", () => {
    // Témoin positif. Sans lui, un motif trop étroit rendrait zéro et on le lirait comme propre.
    // C'est exactement ce qui m'est arrivé : `\b[0-9a-f]{40}\b` ne voit pas un sha256 de 64.
    const sha1 = "a".repeat(40);
    const sha256 = "b".repeat(64);
    const court = "7fb96fe";
    for (const jeton of [sha1, sha256, court]) {
      expect(`{"x":"${jeton}"}`.match(/[0-9a-f]{7,}/g), `largeur ${jeton.length} invisible`).not.toBeNull();
    }
  });

  test("l'exception publique est posée au DISQUE, et elle ne blanchit pas tout", () => {
    const servi = '{"src":"/diagrams/ctc/cited-page-path-2b9db75cf60a.svg"}';
    const invente = '{"src":"/diagrams/ctc/ce-fichier-nexiste-pas-deadbeef1234.svg"}';
    expect(contenuPrive(servi).match(/[0-9a-f]{7,}/g), "un actif servi doit être exempté").toBeNull();
    expect(contenuPrive(invente).match(/[0-9a-f]{7,}/g), "un chemin inventé ne doit PAS l'être").not.toBeNull();
  });

  test("aucun fichier suivi sous textos/runs ne porte d'empreinte ni le nom du dépôt privé", () => {
    const fichiers = fichiersSuivis();
    // Un parcours vide passerait tout le reste en se croyant vert.
    expect(fichiers.length, "aucun fichier suivi sous textos/runs/").toBeGreaterThan(0);

    const fuites: string[] = [];
    for (const rel of fichiers) {
      const contenu = readFileSync(path.join(RACINE, rel), "utf8");
      const prive = contenuPrive(contenu);
      const hex = prive.match(/[0-9a-f]{7,}/g) ?? [];
      if (hex.length > 0) fuites.push(`${rel} : ${hex.length} empreinte(s)`);
      if (prive.includes("textos-v0")) fuites.push(`${rel} : nomme le dépôt privé`);
    }
    expect(fuites, `références internes dans des fichiers suivis :\n${fuites.join("\n")}`).toEqual([]);
  });

  test("les six fichiers bruts du paquet ne sont plus suivis", () => {
    const suivis = new Set(fichiersSuivis().map((f) => path.basename(f)));
    for (const brut of [
      "receipt.json",
      "content-document.json",
      "lineage.json",
      "resolved-surface.json",
      "article-review.json",
      "editorial-quality.json",
    ]) {
      expect(suivis.has(brut), `${brut} est de nouveau suivi`).toBe(false);
    }
    // Et la projection, elle, DOIT être suivie : sans elle la page ne se construit pas.
    expect(suivis.has("projection.json")).toBe(true);
  });
});

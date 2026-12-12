import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { globSync } from "node:fs";

// UNE PAGE SERVIE DIT QUELQUE CHOSE, SANS JAVASCRIPT.
//
// Garde posée le 12/12/2026 sur une classe mesurée en production, pas supposée :
//
//   /insights/topic/how-we-build     HTTP 200 · AUCUN texte visible · titre « Page not found »
//   /insights/__empty_insights__     HTTP 200 · AUCUN texte visible
//   /insights/topic/sujet-inexistant HTTP 404 · le message complet et visible
//
// Un slug JAMAIS généré se comportait correctement. Ce sont les neuf URL GÉNÉRÉES qui étaient
// cassées : `notFound()` appelé pendant le rendu d'une page exportée statiquement produit un
// fichier dont le corps n'est résolu qu'à l'hydratation. Sans JavaScript, rien — et avec un
// statut 200, donc une page qui affirme exister et ne montre rien. Un soft 404.
//
// La garde porte sur l'ARTEFACT SERVI et sur toutes les pages, parce que la faute n'était
// lisible dans aucun fichier source : elle naissait de la combinaison d'un `notFound()` et de
// l'export statique. Aucune lecture de code ne l'aurait donnée.

const pages = globSync("out/**/*.html").sort();

/** Le texte qu'un visiteur SANS JavaScript voit dans `<main>`. */
function texteVisible(html: string, balise = "main"): string {
  const m = new RegExp(`<${balise}[^>]*>([\\s\\S]*)</${balise}>`).exec(html);
  if (!m) return "";
  return m[1]
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function titre(html: string): string {
  return (/<title>([^<]*)<\/title>/.exec(html) ?? ["", ""])[1];
}

describe("A. l'instrument voit l'export", () => {
  it("trouve les pages exportées", () => {
    expect(pages.length).toBeGreaterThan(20);
  });

  it("sait reconnaître un corps vide quand on lui en donne un", () => {
    const vide = '<html><body><main></main><script>x</script></body></html>';
    expect(texteVisible(vide)).toBe("");
    expect(texteVisible("<html><body><main><h1>Titre</h1></main></body></html>")).toBe("Titre");
  });

  it("ne compte pas le contenu des scripts comme visible", () => {
    const h = '<main><script>Page not found and lots of text here</script></main>';
    expect(texteVisible(h)).toBe("");
  });
});

describe("B. aucune page servie n'a un corps vide sans JavaScript", () => {
  for (const page of pages) {
    it(`${page} montre quelque chose`, () => {
      const t = texteVisible(readFileSync(page, "utf-8"));
      expect(
        t.length,
        `\`<main>\` ne contient aucun texte visible sans JavaScript. Une page servie en HTTP 200 ` +
          `qui ne montre rien affirme exister et ne le prouve pas : c'est un soft 404.`,
      ).toBeGreaterThan(40);
    });
  }
});

describe("C. aucune page servie n'est sans titre de niveau 1", () => {
  for (const page of pages) {
    it(`${page} porte un \`h1\` non vide`, () => {
      const html = readFileSync(page, "utf-8");
      const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html);
      const texte = h1 ? h1[1].replace(/<[^>]+>/g, "").trim() : "";
      expect(texte.length, "aucun `<h1>` avec du texte dans le HTML servi").toBeGreaterThan(0);
    });
  }
});

describe("D. seule la page 404 se dit introuvable", () => {
  // Le titre fait partie de la contradiction : une réponse 200 intitulée « Page not found »
  // dit le contraire de son propre statut. Seul `404.html`, qui EST la page introuvable, a le
  // droit de le dire.
  const autorisees = new Set(["out/404.html"]);
  for (const page of pages) {
    if (autorisees.has(page)) continue;
    it(`${page} ne s'intitule pas « not found »`, () => {
      expect(
        /not found/i.test(titre(readFileSync(page, "utf-8"))),
        `cette page est servie en 200 : un titre « not found » contredit son propre statut.`,
      ).toBe(false);
    });
  }

  it("la vraie page 404 se dit bien introuvable (le témoin n'est pas vide)", () => {
    const h = readFileSync("out/404.html", "utf-8");
    expect(/not found/i.test(titre(h))).toBe(true);
    expect(texteVisible(h).length).toBeGreaterThan(40);
  });
});

/**
 * LA FAQ DIT COMBIEN DE QUESTIONS ELLE PORTE — `ACQ10-10`.
 *
 * LE GRIEF : « FAQ réduite à une question ». Mesuré le 21/12/2026, et il est exact — mais la cause
 * n'est ni le rendu ni un filtre de locale :
 *
 *   content/faq/                      1 document
 *   out/faq.html                      sert cette seule question
 *   out/faq/<slug>.html               la page existe et rend
 *
 * **La FAQ est réduite par les DONNÉES.** Aucun filtre ne cache rien : il n'y a qu'une entrée.
 *
 * OÙ ATTENDENT LES AUTRES — ET CE QUI A CHANGÉ DANS LA NUIT DU 21 AU 22/12.
 *
 * Cet en-tête décrivait une SÉQUENCE à trois temps : les deux entrées rédigées vivaient sur
 * `authoritative-a0efa14`, que `content:verify` signalait à ré-synchroniser ; le bundle frais
 * n'avait qu'un squelette ; publier supposait donc de régler le bundle AVANT de décider.
 *
 * LES DEUX PREMIERS TEMPS SONT FAITS :
 *
 *   content-bundles/authoritative-87510ce/editorial/faq.md
 *       porte désormais les DEUX entrées, reprises VERBATIM de `a0efa14`, avec leur mesure
 *       contre le manifeste de décembre écrite dans le fichier. C'est la source de publication.
 *
 *   `content:verify` rend GATES VERTS : plus aucun bundle à ré-synchroniser.
 *
 * IL NE RESTE DONC QU'UN TEMPS, et ce n'est pas un geste technique : `humanReviewRequired: true`
 * et `proposedPublishability: REQUIRES_HUMAN_REVIEW`. Promouvoir ces deux entrées dans
 * `content/faq/` est une décision éditoriale humaine. Ce banc ne la prend pas et ne rédige rien.
 *
 * POURQUOI CET EN-TÊTE A ÉTÉ RÉÉCRIT PLUTÔT QUE LAISSÉ. Il affirmait « un bundle à
 * ré-synchroniser » alors que ce n'est plus vrai, et son épreuve correspondante surveillait le
 * bundle de NOVEMBRE — donc restait verte même si la source de publication réelle, celle du
 * bundle frais, disparaissait. Une garde verte qui rassure sur un état révolu ne garde rien.
 *
 * CE QU'IL FAIT : il rend le compte EXPLICITE. Aujourd'hui, rien n'affirme que la FAQ porte une
 * question. Une deuxième entrée ajoutée passerait inaperçue ; la seule entrée retirée laisserait un
 * hub vide sans que personne ne l'apprenne. Un compte qui n'est écrit nulle part n'est pas un état
 * connu, c'est un état subi.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

const CORPUS = path.join(process.cwd(), "content/faq");
const HUB = path.join(process.cwd(), "out/faq.html");
const PAGES = path.join(process.cwd(), "out/faq");

function texteVisible(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const documents = readdirSync(CORPUS).filter((f) => f.endsWith(".md")).sort();

describe("A. le corpus, et son compte DIT", () => {
  test("la FAQ porte UNE question, et c'est celle-ci", () => {
    // Si ce cas rougit, le compte a changé : mettre cette liste à jour ET dire dans le message de
    // commit si c'est une décision éditoriale ou un accident. `ACQ10-10` se ferme ici le jour où
    // cette liste s'allonge — pas avant, et pas en silence.
    expect(documents, "le corpus FAQ a changé").toEqual([
      "does-textos-automatically-verify-claims.md",
    ]);
  });

  test("et les deux entrées attendent, sur le bundle FRAIS, une revue humaine", () => {
    // Non-vacuité de la constatation ci-dessus : le grief n'est pas « rien n'existe », il est
    // « rien n'est servi ».
    //
    // CE CAS SURVEILLE LE BUNDLE DE DÉCEMBRE, pas celui de novembre. C'est de LUI que la
    // promotion partira : il porte la même prose, au ref courant, avec sa mesure. Surveiller
    // l'origine laisserait cette épreuve verte alors même que la source de publication aurait
    // disparu — c'était le cas jusqu'au 22/12.
    const source = path.join(process.cwd(), "content-bundles/authoritative-87510ce/editorial/faq.md");
    expect(existsSync(source), "la source de publication de la FAQ a disparu du bundle frais").toBe(true);
    const texte = readFileSync(source, "utf8");
    expect(texte).toContain("Proposed entry 1");
    expect(texte).toContain("Proposed entry 2");
    expect(texte, "la revue humaine n'est plus exigée sur ces entrées").toContain("humanReviewRequired: true");
  });

  test("et l'origine de novembre reste lisible, prose identique", () => {
    // Le portage a changé le `sourceProductRef` et RIEN d'autre. Si les deux textes divergeaient,
    // ce ne serait plus un portage mais une réécriture — et la revue humaine porterait sur une
    // prose que personne n'a décidé de changer.
    const corps = (f: string) =>
      readFileSync(path.join(process.cwd(), f), "utf8")
        .replace(/^---\n[\s\S]*?\n---\n/, "")
        .replace(/^\s*<!--[\s\S]*?-->\s*/, "")
        .trim();
    expect(corps("content-bundles/authoritative-87510ce/editorial/faq.md")).toBe(
      corps("content-bundles/authoritative-a0efa14/editorial/faq.md"),
    );
  });
});

describe("B. ce que l'export sert, et la cause du grief", () => {
  test.skipIf(!existsSync(HUB))("le hub sert autant d'entrées que le corpus en porte", () => {
    const html = readFileSync(HUB, "utf8");
    const liens = new Set(
      [...html.matchAll(/href="(\/faq\/[^"]+)"/g)].map((m) => m[1]!),
    );
    expect(liens.size, "le hub ne liste pas exactement les entrées du corpus").toBe(documents.length);
  });

  test.skipIf(!existsSync(PAGES))("chaque entrée du corpus a sa page exportée", () => {
    const pages = readdirSync(PAGES).filter((f) => f.endsWith(".html")).sort();
    expect(pages.map((f) => f.replace(/\.html$/, ".md"))).toEqual(documents);
  });

  test.skipIf(!existsSync(HUB))("le hub n'est PAS vide — et le dirait s'il l'était", () => {
    // La cause du grief est la donnée, pas le rendu : ce cas l'établit. Un hub qui rendrait vide
    // sur un corpus non vide serait un défaut de rendu ; ici le rendu suit la donnée.
    const t = texteVisible(readFileSync(HUB, "utf8"));
    expect(t.length, "le hub FAQ ne sert aucun texte").toBeGreaterThan(200);
    expect(t, "le hub ne porte pas la question du corpus").toContain("Does TextOS automatically verify claims?");
  });
});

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
 * OÙ ATTENDENT LES AUTRES, et pourquoi ce n'est pas une décision mais une séquence :
 *
 *   content-bundles/authoritative-a0efa14/editorial/faq.md
 *       DEUX entrées rédigées, liées à des claims ratifiés, avec leurs formulations interdites
 *       et leur base de décision. `proposedPublishability: REQUIRES_HUMAN_REVIEW`.
 *       MAIS ce bundle est l'un des deux que `content:verify` signale à RÉ-SYNCHRONISER :
 *       « pinnedManifestSha=d1b8b5055 ≠ IMPORT.md=87510cea8 ».
 *
 *   content-bundles/authoritative-87510ce/candidates/faq.md
 *       le bundle FRAIS — mais sa FAQ est un SQUELETTE (« Provenance », « Bornes éditoriales
 *       actuelles », « Rédaction »), pas du contenu écrit. Et il attend lui aussi une décision
 *       éditoriale pour la surface `faq` (« NO_CHANGE accepté »).
 *
 * Donc publier la FAQ n'est pas UNE décision : c'est ré-synchroniser un bundle périmé OU ré-écrire
 * sur le bundle frais, PUIS décider. Ce banc ne décide rien et ne rédige rien.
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

  test("et des entrées rédigées attendent ailleurs, sur un bundle à ré-synchroniser", () => {
    // Non-vacuité de la constatation ci-dessus : le grief n'est pas « rien n'existe », il est
    // « rien n'est servi ». Si ce fichier disparaissait, la phrase du dossier cesserait d'être
    // vraie sans qu'on le sache.
    const rediges = path.join(process.cwd(), "content-bundles/authoritative-a0efa14/editorial/faq.md");
    expect(existsSync(rediges), "les deux entrées rédigées ont disparu du dépôt").toBe(true);
    const texte = readFileSync(rediges, "utf8");
    expect(texte).toContain("Proposed entry 1");
    expect(texte).toContain("Proposed entry 2");
    expect(texte, "la revue humaine n'est plus exigée sur ces entrées").toContain("humanReviewRequired: true");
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

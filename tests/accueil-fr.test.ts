// Page d'accueil française (décision de Marc du 25/11/2026). Garde-fous de vérité publique.
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

import { CAPABILITY_REGISTRY, isMarketableOn, type CapabilityId } from "@/lib/capability-registry";
import { copyGuardReport } from "@/lib/i18n/copy-guards";
import { FR_CAPABILITY_LABELS } from "@/lib/i18n/fr-homepage";
import { resolvePageFile } from "@/lib/routes/page-file";

const ROOT = process.cwd();

/** Chemin ABSOLU du fichier d'une route, résolu dans son groupe de locale ; lève s'il a disparu. */
function requirePageFile(segments: readonly string[]): string {
  const file = resolvePageFile(ROOT, segments);
  if (file === null) throw new Error(`route introuvable dans tout groupe de locale : /${segments.join("/")}`);
  return file;
}

const accueil = readFileSync(requirePageFile([]), "utf8");

describe("page d'accueil française", () => {
  test("chaque capacité affichée sur la page d'accueil a un libellé français", () => {
    const shown = (Object.keys(CAPABILITY_REGISTRY) as CapabilityId[]).filter((id) =>
      isMarketableOn(CAPABILITY_REGISTRY[id], "homepage"),
    );
    expect(shown.length).toBeGreaterThan(0);
    for (const id of shown) expect(FR_CAPABILITY_LABELS[id], id).toBeTruthy();
  });

  test("WordPress et la rédaction (bêta dans le manifeste produit) portent le label Bêta, sans date", () => {
    expect(accueil).toMatch(/WordPress[\s\S]{0,200}Bêta/);
    expect(accueil).toMatch(/Vous approuvez[\s\S]{0,200}Bêta/);
    expect(accueil).not.toMatch(/disponible (le|dès|en) /i);
  });

  // LA LISTE N'EST PLUS RECOPIÉE ICI. Elle l'était — six motifs écrits à la main — pendant que
  // `lib/i18n/copy-guards.ts` déclarait les mêmes règles sans que rien ne les applique. Deux
  // déclarations concurrentes de la même règle, et elles avaient DIVERGÉ : la copie manuelle portait
  // `/n°\s?1/i` là où la déclaration porte `/n°\s?1|nº\s?1|no\.\s?1|#\s?1/i`. « nº 1 » — avec
  // l'ordinal masculin U+00BA, celui des claviers espagnols et de bien des copier-coller — passait
  // ici sans être vu. La copie manuelle ne repliait pas non plus les accents, donc
  // `/toutes les réponses/i` était contournable par un texte collé en forme décomposée.
  //
  // Ce test garde son sujet — le TEXTE SOURCE de la page — et prend sa liste à la déclaration.
  test("aucune garantie, aucune comparaison, aucun superlatif, selon la déclaration unique", () => {
    const { hits, missingNuances } = copyGuardReport(accueil.replace(/^\s*\/\/.*$/gm, ""), "fr");
    expect(
      hits.map((h) => `${h.guardId} : « ${h.matched} »`),
      "la source de l'accueil enfreint une garde de copie déclarée",
    ).toEqual([]);
    expect(
      missingNuances.map((n) => n.phrase),
      "une nuance obligatoire a disparu de la source de l'accueil",
    ).toEqual([]);
  });

  // ── LA DÉCLARATION DE LANGUE N'EST PLUS VÉRIFIÉE ICI ──────────────────────────────────────
  //
  // Ce test affirmait :
  //
  //     expect(accueil).toContain('lang="fr"');   // `accueil` = le TEXTE de app/page.tsx
  //
  // L'assertion passait, et ne protégeait rien. La chaîne existait bien dans le fichier — sur
  // `<main className="wide" lang="fr">` — pendant que `app/layout.tsx` rendait `<html lang="en">`
  // pour la page entière. Elle mesurait une chaîne dans un fichier source, sur un AUTRE élément
  // que celui qu'elle semblait protéger : tout ce qui est hors du `<main>` héritait de l'anglais,
  // lien d'évitement compris, et `<html lang>` est justement ce que lisent EN PREMIER les
  // lecteurs d'écran, `:lang()`, la césure et les moteurs.
  //
  // La déclaration de langue est désormais vérifiée sur le DOCUMENT RENDU et sur l'EXPORT réel,
  // dans `tests/html-lang.test.tsx`. Ce qui reste ici est ce que ce fichier peut réellement
  // attester : le lien réciproque entre les deux accueils.
  // Le lien réciproque n'est plus une chaîne de source : les deux accueils montent
  // `LocaleSwitcher`, qui rend ses liens depuis `lib/i18n/alternates`. Chercher `href="/en"` dans
  // le texte de ce fichier ne prouverait donc plus rien — et aurait d'ailleurs cessé de prouver
  // quoi que ce soit au moment où le lien est devenu un composant.
  //
  // La réciprocité est vérifiée là où elle est vraie : sur la table (les deux sens concordent) et
  // sur l'export (chaque lien du sélecteur mène à une page qui existe) —
  // `tests/locale-tree.test.tsx`, sections A et B. Ce qui reste ici est ce que ce fichier peut
  // réellement attester : que l'accueil français monte bien un sélecteur.
  test("la page d'accueil monte le sélecteur de langue", () => {
    expect(accueil).toContain("LocaleSwitcher");
  });
});

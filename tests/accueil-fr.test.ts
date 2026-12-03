// Page d'accueil française (décision de Marc du 25/11/2026). Garde-fous de vérité publique.
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

import { CAPABILITY_REGISTRY, isMarketableOn, type CapabilityId } from "@/lib/capability-registry";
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

  test("aucune garantie, aucune comparaison, aucun superlatif", () => {
    // « ne garantit pas une citation » est la nuance obligatoire ; toute autre garantie est interdite.
    const text = accueil.replace(/^\s*\/\/.*$/gm, "").replace(/ne garantit pas/g, "");
    for (const forbidden of [/garanti/i, /meilleur/i, /premier/i, /n°\s?1/i, /peec|profound|getmint/i, /toutes les réponses/i]) {
      expect(text).not.toMatch(forbidden);
    }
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

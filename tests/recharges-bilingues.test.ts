// LES RECHARGES, DANS LES DEUX LANGUES — et la couture entre deux représentations d'un fait.
//
// LE DÉFAUT, mesuré le 22/12/2026 sur l'export de la vitrine PUBLIÉE : le tableau des recharges
// de `/pricing` servait des chaînes FRANÇAISES à un acheteur anglophone — « 1 000 unités de
// suivi », « 5 contenus livrés », « 12 mois » — sous des en-têtes tous anglais.
//
// CE QUI EST CORRIGÉ, ET CE QUI NE L'EST PAS :
//
//   corrigé        la description du contenu et la durée de validité, en anglais
//   PAS corrigé    le NOM de la recharge — « Suivi », « Contenus », « Pack Conquête » sont les
//                  noms que le CATALOGUE PRODUIT leur donne. Les traduire ferait voir un nom sur
//                  la vitrine et un autre dans l'application : une divergence avec l'autorité.
//
// RIEN N'EST INVENTÉ. Les étiquettes anglaises viennent de `MODALITES_COPY.en.compteurs`, qui
// portait déjà « Tracking units » et « Delivered contents ».
//
// CE QUE CE BANC GARDE VRAIMENT. Pour servir l'anglais il a fallu DÉCOMPOSER la donnée —
// `quantite` + `compteur` à côté de la chaîne française. Deux représentations d'un même fait
// peuvent dériver, et c'est la classe de défaut que ce dépôt ferme partout ailleurs. Ce banc
// vérifie qu'elles s'accordent, et il lit L'ARTEFACT SERVI pour la partie rendue.
//
// POURQUOI LE FRANÇAIS NE SE COMPOSE PAS. `contenu` et `validite` sont les mots de l'ANNEXE
// CONTRACTUELLE, verbatim (§ 5 : « 1 000 unités de suivi », « 12 mois »). Les dériver ferait
// dépendre d'un format un texte qui doit rester ce que le contrat dit.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { RECHARGES } from "@/lib/config/tarifs";
import { MODALITES_COPY } from "@/lib/i18n/modalites-copy";

const SITE_ROOT = new URL("..", import.meta.url).pathname;

function lignesServies(slug: string): string[][] | null {
  const f = path.join(SITE_ROOT, "out", `${slug}.html`);
  if (!existsSync(f)) return null;
  const html = readFileSync(f, "utf8");
  for (const t of html.match(/<table[\s\S]*?<\/table>/g) ?? []) {
    const rows = t.match(/<tr[\s\S]*?<\/tr>/g) ?? [];
    const cells = (r: string) =>
      (r.match(/<t[hd][\s\S]*?<\/t[hd]>/g) ?? []).map((c) =>
        c.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").trim(),
      );
    const head = rows[0] ? cells(rows[0]) : [];
    if (head.includes("Validité") || head.includes("Validity")) return rows.slice(1).map(cells);
  }
  return [];
}

describe("A. la décomposition s'accorde avec la chaîne française", () => {
  for (const r of RECHARGES) {
    it(`${r.nom} — « ${r.contenu} » porte bien ${r.quantite}`, () => {
      // La quantité décomposée doit se retrouver dans le texte de l'annexe, écrite à la française
      // (espace insécable fine ou normale selon la source). On compare sans les espaces.
      const sansEspaces = r.contenu.replace(/[\s\u202f\u00a0]/g, "");
      expect(sansEspaces).toContain(String(r.quantite));
    });

    it(`${r.nom} — la durée décomposée (${r.validiteMois}) est celle de « ${r.validite} »`, () => {
      expect(r.validite.replace(/[\s\u202f\u00a0]/g, "")).toContain(String(r.validiteMois));
    });

    it(`${r.nom} — son compteur a une étiquette anglaise DÉCLARÉE`, () => {
      // Si quelqu'un ajoute une recharge sur un compteur sans libellé anglais, la page anglaise
      // servirait `undefined`. Ce cas l'attrape avant.
      expect(MODALITES_COPY.en.compteurs[r.compteur]).toBeTruthy();
    });
  }
});

describe("B. ce que les deux pages SERVENT", () => {
  it("la page française sert les mots de l'annexe, inchangés", () => {
    const l = lignesServies("tarifs");
    expect(l, "lancer `pnpm build` avant la suite").not.toBeNull();
    for (const r of RECHARGES) {
      const sienne = (l ?? []).find((c) => c[0] === r.nom);
      expect(sienne, `${r.nom} absente de /tarifs`).toBeDefined();
      expect(sienne![1]).toBe(r.contenu);
      expect(sienne![3]).toBe(r.validite);
    }
  });

  it("la page anglaise ne sert PLUS de français dans ces deux colonnes", () => {
    const l = lignesServies("pricing");
    expect(l, "lancer `pnpm build` avant la suite").not.toBeNull();
    const restes = (l ?? [])
      .flatMap((c) => [c[1], c[3]])
      .filter((v) => /unités|contenus livrés|mois\b/i.test(v ?? ""));
    expect(restes, `français résiduel sur /pricing : ${restes.join(" · ")}`).toEqual([]);
  });

  it("et elle sert l'étiquette anglaise DÉCLARÉE, pas une traduction locale", () => {
    const l = lignesServies("pricing");
    for (const r of RECHARGES) {
      const sienne = (l ?? []).find((c) => c[0] === r.nom);
      expect(sienne![1].toLowerCase()).toContain(
        MODALITES_COPY.en.compteurs[r.compteur].toLowerCase(),
      );
    }
  });

  it("le NOM de la recharge reste identique dans les deux langues", () => {
    // Il vient du catalogue produit. Le traduire ferait diverger la vitrine de l'application.
    const fr = lignesServies("tarifs") ?? [];
    const en = lignesServies("pricing") ?? [];
    expect(en.map((c) => c[0])).toEqual(fr.map((c) => c[0]));
  });
});

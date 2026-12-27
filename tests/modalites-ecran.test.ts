/**
 * L'ÉCRAN DES MODALITÉS — `MODALITES` §3 et §10.
 *
 * « Rendre les quotas commerciaux intelligibles AVANT engagement » · « information directement
 * accessible avant consommation » · **exclusivement les conditions effectivement établies, aucune
 * obligation commerciale nouvelle.**
 *
 * CE QUE CE BANC PROTÈGE, et chaque point vient d'une faute nommée par la lane Facturation ou par
 * ce dépôt :
 *
 *  1. TROIS COLONNES, ET LA TROISIÈME EST « PRO ». La projection donne `paid` avec
 *     `planId: "pro"`. L'écrire « abonnement payant » ferait croire que ces nombres valent pour
 *     Essentiel et Agence, ce que l'annexe dément (5 contenus/mois pour Essentiel, 20 pour Pro,
 *     50 pour Agence). Une colonne mal nommée est un overclaim silencieux.
 *  2. LA PÉRIODICITÉ EST RENDUE À CÔTÉ DE CHAQUE NOMBRE. C'est là que la confusion se loge :
 *     « 1 contenu et 150 unités » dans la même colonne, l'un UNE SEULE FOIS et l'autre PAR MOIS.
 *  3. « PRO GRATUIT PENDANT 14 JOURS » EST FAUX et créerait l'obligation que le mandat interdit.
 *  4. `exit: null` SE LIT « NON ÉTABLI », jamais « aucune » et jamais « résiliable à tout
 *     moment » : l'article 11.2 des CGV renvoie à un destinataire qui n'existe pas encore.
 *  5. LA SURFACE NE CHOISIT AUCUN NOMBRE. Tous viennent de la projection épinglée.
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

import {
  chargerModalites,
  offreDeGenre,
  quota,
} from "@/lib/config/modalites-produit";
import { MODALITES_COPY, ORDRE_COMPTEURS } from "@/lib/i18n/modalites-copy";
import { CONTENT_LOCALES } from "@/lib/i18n/locales";

const offres = chargerModalites();
const PAGES = { fr: "out/tarifs.html", en: "out/pricing.html" } as const;

function section(fichier: string): string {
  const p = path.join(process.cwd(), fichier);
  if (!existsSync(p)) return "";
  return /<section class="modalites"[\s\S]*?<\/section>/.exec(readFileSync(p, "utf8"))?.[0] ?? "";
}

function texte(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, "&").replace(/&[a-z]+;|&#\d+;/g, " ").replace(/\s+/g, " ").trim();
}

describe("A. la copie est complète, et elle ne porte aucun nombre", () => {
  test("chaque langue déclarée a ses libellés, et chaque compteur du produit a le sien", () => {
    for (const locale of CONTENT_LOCALES) {
      const c = MODALITES_COPY[locale];
      expect(c, `langue ${locale} sans libellés`).toBeDefined();
      for (const q of offres.flatMap((o) => o.quotas)) {
        expect(c.compteurs[q.featureId], `${locale} : compteur « ${q.featureId} » sans libellé`).toBeDefined();
      }
      for (const r of ["monthly", "allowance", "once", "once_for_trial"] as const) {
        expect(c.regimes[r], `${locale} : régime « ${r} » sans libellé`).toBeDefined();
      }
    }
  });

  test("aucun libellé ne contient de chiffre — la surface ne choisit aucun nombre", () => {
    for (const locale of CONTENT_LOCALES) {
      const c = MODALITES_COPY[locale];
      const tout = [
        c.titre, c.chapeau, c.enTeteLigne, c.ligneDuree, c.ligneCarte, c.ligneSortie,
        ...Object.values(c.colonnes), ...Object.values(c.compteurs), ...Object.values(c.regimes),
      ];
      for (const s of tout) {
        expect(s, `un libellé porte un chiffre : « ${s} »`).not.toMatch(/\d/);
      }
    }
  });

  test("l'ordre de lecture couvre tous les compteurs servis", () => {
    const servis = new Set(offres.flatMap((o) => o.quotas.map((q) => q.featureId)));
    for (const id of servis) {
      expect(ORDRE_COMPTEURS, `compteur « ${id} » hors de l'ordre déclaré`).toContain(id);
    }
  });
});

describe("B. la troisième colonne est PRO, pas « payant »", () => {
  test("la projection le dit, et les libellés le suivent", () => {
    expect(offreDeGenre(offres, "paid")!.planId).toBe("pro");
    for (const locale of CONTENT_LOCALES) {
      const libelle = MODALITES_COPY[locale].colonnes.paid.toLowerCase();
      for (const mot of ["payant", "paid plan", "abonnement", "subscription", "tous les"]) {
        expect(libelle, `« ${mot} » généralise une colonne qui ne vaut que pour Pro`).not.toContain(mot);
      }
    }
  });
});

describe("C. ce que les deux pages SERVENT", () => {
  for (const locale of CONTENT_LOCALES) {
    const fichier = PAGES[locale];

    test.skipIf(!existsSync(path.join(process.cwd(), fichier)))(
      `${fichier} : les trois colonnes sont servies, dans l'ordre`,
      () => {
        const s = section(fichier);
        expect(s, "la section des modalités n'est pas servie").not.toBe("");
        const colonnes = [...s.matchAll(/data-colonne="(discovery|trial|paid)"/g)].map((m) => m[1]!);
        expect(new Set(colonnes).size, "les trois genres ne sont pas tous servis").toBe(3);
        const entetes = [...s.matchAll(/<th scope="col" data-colonne="([a-z]+)">/g)].map((m) => m[1]!);
        expect(entetes).toEqual(["discovery", "trial", "paid"]);
      },
    );

    test.skipIf(!existsSync(path.join(process.cwd(), fichier)))(
      `${fichier} : chaque quantité est servie AVEC sa périodicité`,
      () => {
        // Le cœur de l'intelligibilité : dans la colonne Découverte, « 1 » est une seule fois et
        // « 150 » est par mois. Une périodicité en note de bas de tableau laisserait le lecteur
        // appliquer la mauvaise aux deux.
        const c = MODALITES_COPY[locale];
        const s = section(fichier);
        for (const genre of ["discovery", "trial", "paid"] as const) {
          const offre = offreDeGenre(offres, genre)!;
          for (const id of ORDRE_COMPTEURS) {
            const q = quota(offre, id);
            if (q === undefined) continue;
            const cellule =
              new RegExp(`<td[^>]*data-compteur="${id}"[^>]*data-colonne="${genre}"[^>]*>([\\s\\S]*?)</td>`).exec(s)?.[1] ?? "";
            expect(cellule, `${genre}/${id} : cellule absente`).not.toBe("");
            expect(texte(cellule), `${genre}/${id} : la périodicité n'est pas servie avec le nombre`).toContain(
              c.regimes[q.regime],
            );
          }
        }
      },
    );

    test.skipIf(!existsSync(path.join(process.cwd(), fichier)))(
      `${fichier} : la sortie de l'offre payante dit la conséquence du contrat (CGV 11.2), sans identifiant technique`,
      () => {
        const c = MODALITES_COPY[locale];
        const s = section(fichier);
        const cellule = new RegExp(`<td[^>]*data-ligne="sortie"[^>]*data-colonne="paid"[^>]*>([\\s\\S]*?)</td>`).exec(s)?.[1] ?? "";
        expect(texte(cellule)).toBe(c.retombeSur("Découverte"));
        // La phrase n'est vraie que tant que le contrat la porte.
        expect(readFileSync(path.join(process.cwd(), "legal/cgv.md"), "utf8")).toMatch(/11\.2\..*Le compte revient alors à l'offre gratuite\./u);
        expect(texte(s)).not.toMatch(/\bfree\b(?! plan)/u);
      },
    );

    test.skipIf(!existsSync(path.join(process.cwd(), fichier)))(
      `${fichier} : rien ne dit que l'essai est l'offre payante en gratuit`,
      () => {
        const t = texte(section(fichier)).toLowerCase();
        for (const interdit of [
          "pro gratuit", "pro free", "free pro", "gratuit pendant", "free for 14",
          "résiliable à tout moment", "cancel anytime", "sans engagement", "no commitment",
        ]) {
          expect(t, `la section sert « ${interdit} »`).not.toContain(interdit);
        }
      },
    );
  }
});

describe("D. la projection et l'ANNEXE CONTRACTUELLE disent la même chose", () => {
  /**
   * LE CONTRÔLE QUI COMPTE LE PLUS. Deux documents décrivent les mêmes quotas : la projection
   * épinglée du produit, et `legal/offres-et-tarifs.md`, qui ENGAGE. Jusqu'ici rien ne les
   * comparait — et deux déclarations d'accord que rien ne compare sont l'état dangereux, pas
   * rassurant, jusqu'au jour où l'une bouge.
   *
   * L'annexe a quatre colonnes d'OFFRES (Découverte, Essentiel, Pro, Agence) ; la projection en a
   * trois d'ÉTATS (Découverte, Essai, Pro). Les deux ne se recouvrent que sur Découverte et Pro :
   * ce sont donc les deux seules colonnes comparables, et l'essai n'a de contrepartie NULLE PART
   * dans le contrat — ce qui est en soi le fait le plus intéressant du dossier.
   */
  const annexe = readFileSync(path.join(process.cwd(), "legal/offres-et-tarifs.md"), "utf8");

  /** La cellule d'une ligne du tableau de l'annexe, par en-tête de ligne et index de colonne. */
  function celluleAnnexe(entete: string, colonne: number): string {
    const ligne = annexe
      .split("\n")
      .find((l) => l.trim().startsWith(`| ${entete} |`));
    if (ligne === undefined) throw new Error(`ligne « ${entete} » absente de l'annexe`);
    return ligne.split("|").map((c) => c.trim())[colonne] ?? "";
  }

  // Colonnes de l'annexe : 1 = intitulé, 2 = Découverte, 3 = Essentiel, 4 = Pro, 5 = Agence.
  const COMPARABLES: readonly { ligne: string; featureId: string; colonne: number; genre: "discovery" | "paid" }[] = [
    { ligne: "Suivi, par mois", featureId: "tracking_units", colonne: 2, genre: "discovery" },
    { ligne: "Suivi, par mois", featureId: "tracking_units", colonne: 4, genre: "paid" },
    { ligne: "Contenus livrés", featureId: "delivered_contents", colonne: 2, genre: "discovery" },
    { ligne: "Contenus livrés", featureId: "delivered_contents", colonne: 4, genre: "paid" },
    { ligne: "Espaces de mesure", featureId: "workspaces", colonne: 2, genre: "discovery" },
    { ligne: "Espaces de mesure", featureId: "workspaces", colonne: 4, genre: "paid" },
    { ligne: "Clés API actives", featureId: "api_keys", colonne: 2, genre: "discovery" },
    { ligne: "Clés API actives", featureId: "api_keys", colonne: 4, genre: "paid" },
  ];

  test("l'instrument : les huit cellules de l'annexe sont lisibles et portent un nombre", () => {
    // Sans ce cas, une ligne renommée dans l'annexe ferait lever `celluleAnnexe` — ou pire, un
    // tableau reformaté rendrait des cellules vides et la comparaison passerait sur du vide.
    for (const c of COMPARABLES) {
      const brut = celluleAnnexe(c.ligne, c.colonne);
      expect(brut, `${c.ligne} / colonne ${c.colonne} : cellule vide`).not.toBe("");
      expect(brut, `${c.ligne} / colonne ${c.colonne} : aucun nombre`).toMatch(/\d/);
    }
  });

  test("les huit quantités comparables CONCORDENT", () => {
    const ecarts: string[] = [];
    for (const c of COMPARABLES) {
      const brut = celluleAnnexe(c.ligne, c.colonne);
      const nombreAnnexe = Number((/[\d\u202f\u00a0 ]*\d/.exec(brut)?.[0] ?? "").replace(/[^\d]/gu, ""));
      const q = quota(offreDeGenre(offres, c.genre)!, c.featureId);
      if (q === undefined || q.included !== nombreAnnexe) {
        ecarts.push(`${c.genre}/${c.featureId} : annexe ${nombreAnnexe} · projection ${q?.included ?? "absent"}`);
      }
    }
    expect(
      ecarts,
      "l'annexe contractuelle et la projection produit ont divergé — dire LAQUELLE a bougé dans le message de commit",
    ).toEqual([]);
  });

  test("et l'ESSAI n'a aucune contrepartie dans l'annexe", () => {
    // Le fait qui justifie l'écran. L'annexe décrit quatre OFFRES ; l'essai n'en est pas une, et
    // aucune de ses lignes ne le mentionne. Les quotas d'essai ne sont donc établis QUE par la
    // projection — raison de plus pour ne jamais les présenter comme « Pro pendant 14 jours ».
    expect(annexe.toLowerCase()).not.toContain("essai pro");
    expect(annexe.toLowerCase()).not.toContain("période d'essai");
  });
});

describe("E. les modalités viennent AVANT l'entrée produit", () => {
  for (const locale of CONTENT_LOCALES) {
    const fichier = PAGES[locale];
    test.skipIf(!existsSync(path.join(process.cwd(), fichier)))(
      `${fichier} : la section précède toute entrée produit servie`,
      () => {
        // « Intelligibles AVANT engagement » : si l'entrée produit venait d'abord, les quotas
        // seraient après la décision qu'ils éclairent. Le cas ne s'applique que si une entrée est
        // servie — elle ne l'est pas tant que `PRODUCT_ENTRY_URL` n'est pas configurée.
        const html = readFileSync(path.join(process.cwd(), fichier), "utf8");
        const iEntree = html.indexOf("data-product-entry");
        if (iEntree === -1) return;
        const iModalites = html.indexOf('class="modalites"');
        expect(iModalites, "la section des modalités est absente").toBeGreaterThan(-1);
        expect(iModalites, "l'entrée produit est servie AVANT les modalités").toBeLessThan(iEntree);
      },
    );
  }
});

// Tests de `ContentCta` — le composant ne décide rien, il rend une décision.
//
// Appel direct de la fonction (pas de DOM) : on vérifie ce qu'elle RETOURNE. Suffisant ici, parce
// que le seul comportement à prouver est « null ou la copy du registre », sans branche conditionnelle
// dépendant du navigateur.

import { describe, expect, test } from "vitest";

import { ContentCta } from "@/components/content/ContentCta";
import { CTA_VARIANTS, getCtaVariant } from "@/lib/conversion/cta-registry";
import { CONTENT_LOCALES } from "@/lib/i18n/locales";

describe("ContentCta — rendu d'une décision déjà prise", () => {
  test("variant = null → rend null", () => {
    expect(ContentCta({ variant: null, contentId: "faq:x", position: "end", locale: "en" })).toBeNull();
  });

  test("ne peut pas rendre une variante NON approuvée, même passée directement", () => {
    // `claim_lookup` est disabled. Si quelqu'un le passait au composant au lieu de
    // `resolvedVariant`, rien ne doit sortir : le composant n'a aucun moyen de « rattraper » une
    // décision non prise. C'est la défense en profondeur, le gate restant l'autorité.
    expect(getCtaVariant("claim_lookup")!.status).toBe("disabled");
    expect(
      ContentCta({ variant: "claim_lookup", contentId: "faq:x", position: "end", locale: "en" })
    ).toBeNull();
  });

  test("aucune variante non approuvée ne produit de rendu", () => {
    for (const id of ["claim_lookup", "trial", "none"] as const) {
      expect(
        ContentCta({ variant: id, contentId: "faq:x", position: "end", locale: "en" }),
        `${id} ne doit rien rendre`
      ).toBeNull();
    }
  });

  test("la variante approuvée, elle, rend sa copy de registre", () => {
    // C'est l'objet du mode démo : le parcours de conversion est visible, identique à la production.
    expect(getCtaVariant("measurement_request")!.status).toBe("approved");
    expect(
      ContentCta({ variant: "measurement_request", contentId: "faq:x", position: "end", locale: "en" })
    ).not.toBeNull();
  });

  test("les deux positions sont acceptées et n'influencent pas la décision", () => {
    for (const position of ["inline", "end"] as const) {
      expect(ContentCta({ variant: null, contentId: "faq:x", position, locale: "en" })).toBeNull();
    }
  });
});


/**
 * LA GARDE DE LANGUE — ce que ce lot ferme.
 *
 * Avant lui, `title`, `body`, `primaryLabel` et `disclaimer` étaient des chaînes uniques. Une page
 * française servait donc la copy anglaise, et RIEN NE LE SIGNALAIT : ni le typecheck, ni le build,
 * ni aucun banc. Le défaut n'était visible qu'en ouvrant le mode de conversion — c'est-à-dire le
 * jour de la mise en vente, devant un visiteur.
 *
 * Les trois groupes ci-dessous tiennent chacun un étage distinct, et aucun ne remplace les autres :
 * la DONNÉE porte les deux langues, le RENDU prend celle qu'on lui demande, et les deux langues
 * DIFFÈRENT réellement — faute de quoi un copier-coller de l'anglais passerait les deux premiers.
 */
describe("A. la donnée porte toutes les langues du site", () => {
  test.each(Object.values(CTA_VARIANTS).map((v) => [v.id, v] as const))(
    "%s déclare chaque champ dans chaque locale",
    (_id, variant) => {
      for (const champ of ["title", "body", "primaryLabel"] as const) {
        for (const locale of CONTENT_LOCALES) {
          expect(typeof variant[champ][locale]).toBe("string");
        }
      }
      if (variant.disclaimer) {
        for (const locale of CONTENT_LOCALES) {
          expect(typeof variant.disclaimer[locale]).toBe("string");
        }
      }
    },
  );

  test("une variante APPROUVÉE n'est vide dans aucune langue", () => {
    for (const variant of Object.values(CTA_VARIANTS)) {
      if (variant.status !== "approved") continue;
      for (const champ of ["title", "body", "primaryLabel"] as const) {
        for (const locale of CONTENT_LOCALES) {
          expect(
            variant[champ][locale].trim(),
            `${variant.id}.${champ}.${locale} est vide sur une variante approuvée`,
          ).not.toBe("");
        }
      }
    }
  });
});

/** Ramasse les feuilles texte d'un arbre React, sans DOM. */
function textes(noeud: unknown, acc: string[] = []): string[] {
  if (typeof noeud === "string") {
    if (noeud.trim()) acc.push(noeud);
    return acc;
  }
  if (Array.isArray(noeud)) {
    for (const n of noeud) textes(n, acc);
    return acc;
  }
  if (noeud && typeof noeud === "object" && "props" in noeud) {
    textes((noeud as { props?: { children?: unknown } }).props?.children, acc);
  }
  return acc;
}

describe("B. le rendu sert la langue demandée, et elle seule", () => {
  const variante = getCtaVariant("measurement_request")!;

  test.each(CONTENT_LOCALES)("locale %s → la copy de cette locale, aucune autre", (locale) => {
    const rendu = textes(
      ContentCta({ variant: "measurement_request", contentId: "faq:x", position: "end", locale }),
    ).join(" ");

    expect(rendu).toContain(variante.title[locale]);
    expect(rendu).toContain(variante.primaryLabel[locale]);

    // ET AUCUNE AUTRE LANGUE. Sans cette moitié, un composant qui rendrait les deux blocs l'un
    // sous l'autre passerait le test — et servirait au visiteur une page bilingue.
    for (const autre of CONTENT_LOCALES) {
      if (autre === locale) continue;
      if (variante.title[autre] !== variante.title[locale]) {
        expect(rendu).not.toContain(variante.title[autre]);
      }
    }
  });
});

describe("C. les deux langues sont réellement distinctes", () => {
  // Sans ce groupe, recopier l'anglais dans la clé `fr` satisferait A et B. Le compte serait vert
  // et le visiteur français lirait toujours de l'anglais : exactement l'état d'avant ce lot, avec
  // un banc de plus pour l'attester.
  test("la variante approuvée ne recopie pas une langue dans l'autre", () => {
    const v = getCtaVariant("measurement_request")!;
    for (const champ of ["title", "body", "primaryLabel"] as const) {
      expect(v[champ].fr, `${champ} : le français recopie l'anglais`).not.toBe(v[champ].en);
    }
    expect(v.disclaimer!.fr).not.toBe(v.disclaimer!.en);
  });
});

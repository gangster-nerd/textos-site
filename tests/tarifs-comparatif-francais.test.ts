// LE COMPARATIF DES QUATRE OFFRES EST SERVI EN FRANÇAIS, ET SA PROSE NE FUIT PAS EN ANGLAIS.
//
// CE QUE CE BANC TIENT, et pourquoi chacun de ses trois étages existe.
//
// 1. Les trois lignes de prose de l'annexe — suivi, contenus, réobservation — sont servies sur
//    `/tarifs`, chacune avec les valeurs des QUATRE offres, sur sa propre ligne de tableau. Avant
//    le 23/12/2026 elles n'étaient servies nulle part : un acheteur français voyait Agence à
//    690 € sans savoir combien d'unités de suivi elle comprend.
//
// 2. Aucune de ces trois valeurs n'apparaît sur `/pricing`. C'est l'étage qui compte le plus :
//    la raison pour laquelle elles sont françaises est qu'aucune source anglaise n'existe, et un
//    composant partagé par les deux langues peut les y faire fuir au premier refactor.
//
// 3. Les clés API, elles, sont servies dans LES DEUX langues — nombre nu, étiquette déjà
//    bilingue. Si ce banc ne tenait que le français, retirer la colonne anglaise passerait.
//
// CE BANC LIT L'ARTEFACT SERVI. Comparer deux configurations prouverait que deux configurations
// diffèrent ; seul l'export dit ce que le lecteur reçoit.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { OFFRES } from "@/lib/config/tarifs";
import { MODALITES_COPY } from "@/lib/i18n/modalites-copy";
import { TARIFS_EN, TARIFS_FR } from "@/lib/i18n/tarifs-copy";

/**
 * Les offres que la table des modalités couvre : SES PROPRES EN-TÊTES DE COLONNE, pas une liste
 * recopiée ici. Si elle gagnait une colonne, ce banc le verrait au lieu de continuer à mesurer
 * un périmètre périmé.
 */
const MODALITES_SURFACE_COUVRE: readonly string[] = Object.values(MODALITES_COPY.fr.colonnes);

const SITE_ROOT = new URL("..", import.meta.url).pathname;

function html(slug: string): string | null {
  const f = path.join(SITE_ROOT, "out", `${slug}.html`);
  return existsSync(f) ? readFileSync(f, "utf8") : null;
}

function normalise(brut: string): string {
  return brut
    .replace(/&nbsp;|&#x202f;|&#8239;/gi, " ")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, " ");
}

/** Les lignes de tableau d'une page entière. */
function lignesDe(slug: string): string[] {
  return normalise(html(slug) ?? "").match(/<tr[\s\S]*?<\/tr>/g) ?? [];
}

/**
 * LES LIGNES DE LA SEULE TABLE DU COMPARATIF — et pourquoi ce découpage est obligatoire.
 *
 * `/tarifs` sert DEUX tables qui partagent des étiquettes : celle-ci, qui compare les quatre
 * offres VENDUES, et celle des modalités plus bas, qui couvre le parcours Découverte · Essai Pro
 * · Pro. « Unités de suivi » et « Contenus livrés » figurent dans les deux, avec des colonnes
 * différentes et, pour l'essai, des nombres différents.
 *
 * Un banc qui chercherait l'étiquette dans toute la page trouverait la mauvaise table et
 * passerait au vert sur la mauvaise donnée. Il découpe donc à partir du titre du comparatif.
 *
 * Les deux titres doivent rester distincts pour qu'un LECTEUR fasse le même découpage ; le
 * groupe E le tient.
 */
function lignesDuComparatif(): string[] {
  const page = normalise(html("tarifs") ?? "");
  const titre = TARIFS_FR.titreComparatif as string;
  const debut = page.indexOf(titre);
  if (debut === -1) return [];
  const table = page.slice(debut).match(/<table[\s\S]*?<\/table>/);
  return table ? (table[0].match(/<tr[\s\S]*?<\/tr>/g) ?? []) : [];
}

/** Le texte visible d'une page, balises retirées. */
function texte(slug: string): string {
  return (html(slug) ?? "")
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#x202f;|&#8239;/gi, " ")
    .replace(/\s+/g, " ");
}

/** Les trois lignes de prose, par leur étiquette servie et la valeur attendue de chaque offre. */
const LIGNES_PROSE = [
  { etiquette: "Unités de suivi", lire: (o: (typeof OFFRES)[number]) => o.suiviParMois },
  { etiquette: "Contenus livrés", lire: (o: (typeof OFFRES)[number]) => o.contenusLivres },
  { etiquette: "Réobservation planifiée", lire: (o: (typeof OFFRES)[number]) => o.reobservation },
] as const;

describe("A. l'export existe — sinon ce banc ne mesure rien", () => {
  it("les deux pages sont construites", () => {
    expect(html("tarifs"), "lancer `pnpm build` avant la suite").not.toBeNull();
    expect(html("pricing"), "lancer `pnpm build` avant la suite").not.toBeNull();
  });
});

describe("B. /tarifs sert les trois lignes que seul le français peut porter", () => {
  it("le titre du comparatif est servi", () => {
    expect(TARIFS_FR.titreComparatif).not.toBeNull();
    expect(texte("tarifs")).toContain(TARIFS_FR.titreComparatif as string);
  });

  for (const { etiquette, lire } of LIGNES_PROSE) {
    it(`« ${etiquette} » porte les quatre valeurs sur sa propre ligne`, () => {
      const sienne = lignesDuComparatif().filter((l) => l.includes(etiquette));
      expect(sienne.length, `aucune ligne de tableau ne porte « ${etiquette} » sur /tarifs`).toBe(1);

      const absentes = OFFRES.filter((o) => !sienne[0].includes(`>${lire(o)}<`)).map(
        (o) => `${o.nom} (attendu : ${lire(o)})`,
      );
      expect(
        absentes,
        `Valeur(s) absente(s) de la ligne « ${etiquette} » : ${absentes.join(", ")}. ` +
          "Les valeurs viennent de `lib/config/tarifs.ts`, ancré cellule par cellule à l'annexe " +
          "par `tests/tarifs-une-seule-source.test.ts`. Ne jamais en déduire une pour verdir.",
      ).toEqual([]);
    });
  }
});

describe("C. cette prose française ne fuit pas sur /pricing", () => {
  it("la copie anglaise déclare qu'elle ne porte pas ce tableau", () => {
    expect(TARIFS_EN.titreComparatif).toBeNull();
    expect(TARIFS_EN.enTeteCompteur).toBeNull();
  });

  it("aucune des trois étiquettes n'est servie en anglais", () => {
    const servies = LIGNES_PROSE.map((l) => l.etiquette).filter((e) => texte("pricing").includes(e));
    expect(
      servies,
      `Étiquette(s) française(s) servie(s) sur /pricing : ${servies.join(", ")}. ` +
        "Aucune n'a de source contractuelle anglaise : l'annexe qui engage est française.",
    ).toEqual([]);
  });

  it("aucune des valeurs de prose n'est servie en anglais", () => {
    const t = texte("pricing");
    const fuites = OFFRES.flatMap((o) =>
      [o.suiviParMois, o.contenusLivres, o.reobservation]
        .filter((v) => t.includes(v))
        .map((v) => `${o.nom} : « ${v} »`),
    );
    expect(fuites, `Prose française servie sur /pricing : ${fuites.join(", ")}`).toEqual([]);
  });
});

describe("D. la table du comparatif nomme les quatre offres vendues", () => {
  it("son en-tête porte les quatre, et elles seules", () => {
    const entete = lignesDuComparatif()[0] ?? "";
    const absentes = OFFRES.filter((o) => !entete.includes(`>${o.nom}<`)).map((o) => o.nom);
    expect(absentes, `offres absentes de l'en-tête du comparatif : ${absentes.join(", ")}`).toEqual(
      [],
    );
    expect(entete, "l'en-tête du comparatif ne doit pas nommer l'essai").not.toContain("Essai");
  });
});

describe("E. les deux tables de /tarifs ne portent pas le même titre", () => {
  it("le titre du comparatif et celui des modalités sont distincts", () => {
    const titreComparatif = TARIFS_FR.titreComparatif as string;
    const titreModalites = MODALITES_COPY.fr.titre;
    expect(titreComparatif).not.toBe(titreModalites);
    expect(texte("tarifs")).toContain(titreModalites);
  });

  it("le titre des modalités ne prétend pas couvrir les offres qu'il omet", () => {
    // Les modalités couvrent Découverte · Essai Pro · Pro. Essentiel et Agence n'y sont pas. Un
    // titre qui dirait « chaque offre » au-dessus d'un comparatif des QUATRE, servi sur la même
    // page, désignerait au lecteur la mauvaise table.
    const titreModalites = MODALITES_COPY.fr.titre;
    const absentes = OFFRES.filter((o) => !MODALITES_SURFACE_COUVRE.includes(o.nom)).map(
      (o) => o.nom,
    );
    expect(absentes.length, "les modalités couvriraient désormais les quatre offres").toBeGreaterThan(0);
    expect(
      /chaque offre|toutes les offres/i.test(titreModalites),
      `Le titre des modalités — « ${titreModalites} » — annonce toutes les offres alors qu'il ` +
        `omet ${absentes.join(" et ")}, et une table des quatre est servie juste au-dessus.`,
    ).toBe(false);
  });
});

describe("F. les clés API sont servies dans LES DEUX langues", () => {
  for (const slug of ["tarifs", "pricing"] as const) {
    it(`/${slug} donne à chaque offre son nombre de clés, sur la ligne de l'offre`, () => {
      const lignes = lignesDe(slug);
      const muettes = OFFRES.filter((o) => {
        const sienne = lignes.filter((l) => l.includes(`>${o.nom}<`));
        return !sienne.some((l) => l.includes(`>${o.clesApiActives}<`));
      }).map((o) => `${o.nom} (clés attendues : ${o.clesApiActives})`);

      expect(
        muettes,
        `Offre(s) sans leur nombre de clés sur /${slug} : ${muettes.join(", ")}. ` +
          "C'est un nombre nu : rien ne s'oppose à ce qu'il soit servi dans les deux langues.",
      ).toEqual([]);
    });
  }
});

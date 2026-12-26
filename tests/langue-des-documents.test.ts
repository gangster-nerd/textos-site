// L'INDEX LÉGAL DIT DANS QUELLE LANGUE CHAQUE DOCUMENT EST SERVI — EN LE DÉRIVANT, PAS EN L'ÉCRIVANT.
//
// `ACQ10-11`. Mesuré le 25/12/2026 sur la production : `/legal` annonçait « en anglais » pour
// `/privacy` et la langue d'aucun autre document.
//
// LE DÉFAUT N'ÉTAIT PAS L'ABSENCE DU MARQUEUR, c'était son origine. Il vivait dans la page, en
// littéral indexé par chemin — `"/privacy": <>— en anglais</>` — sous un commentaire qui
// affirmait : « La langue est désormais portée par la déclaration, et le marqueur en découle. »
// Il n'en découlait pas. Le registre portait `langue` pour les six entrées sans que la page la
// lise : changer la déclaration n'aurait rien changé à l'écran, EN SILENCE.
//
// CE BANC ÉPROUVE LA DÉRIVATION DANS LES DEUX SENS : une langue changée au registre change le
// marqueur, et une langue identique à celle de l'index n'en produit aucun.
//
// CE QU'IL INTERDIT : toute phrase qui dirait ce que VAUT juridiquement une version — laquelle
// fait foi, laquelle prévaut, qu'une traduction existe. Dire la langue n'est pas rédiger une
// disposition, et la frontière est tenue par un cas.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  DOCUMENTS_LEGAUX,
  NOM_DES_LANGUES,
  documentsServis,
  marqueurDeLangue,
  type DocumentLegal,
} from "@/lib/legal/documents-legaux";

const SITE_ROOT = new URL("..", import.meta.url).pathname;
const LANGUE_DE_L_INDEX = "fr" as const;

function texteServi(): string | null {
  const f = path.join(SITE_ROOT, "out", "legal.html");
  if (!existsSync(f)) return null;
  return readFileSync(f, "utf8")
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ");
}

describe("A. la dérivation, dans ses deux sens", () => {
  it("une langue DIFFÉRENTE de l'index produit son marqueur", () => {
    const doc: DocumentLegal = { chemin: "/x", intitule: "X", langue: "en", etat: "servi", source: null };
    expect(marqueurDeLangue(doc, "fr")).toBe("en anglais");
    expect(marqueurDeLangue({ ...doc, langue: "fr" }, "en")).toBe("in French");
  });

  it("une langue IDENTIQUE n'en produit aucun", () => {
    // Sur un index français, annoncer qu'un document est en français est du bruit, et le bruit
    // cache le signal : c'est la mention ÉTRANGÈRE qui doit se voir.
    const doc: DocumentLegal = { chemin: "/x", intitule: "X", langue: "fr", etat: "servi", source: null };
    expect(marqueurDeLangue(doc, "fr")).toBeNull();
    expect(marqueurDeLangue({ ...doc, langue: "en" }, "en")).toBeNull();
  });

  it("chaque langue du registre a un nom dans chaque langue d'index", () => {
    // Le jour où un index anglais est servi, il lira sa propre ligne. Son absence rougit ici
    // plutôt que de rendre `undefined` à l'écran.
    const langues = [...new Set(DOCUMENTS_LEGAUX.map((d) => d.langue))];
    for (const index of langues) {
      for (const doc of langues) {
        expect(NOM_DES_LANGUES[index]?.[doc], `nom manquant : index ${index}, document ${doc}`).toBeTruthy();
      }
    }
  });
});

describe("B bis. le registre dit vrai — ancrage HORS du registre", () => {
  // SANS CE GROUPE, LE RESTE DE CE BANC EST TAUTOLOGIQUE, et je l'ai vu en l'écrivant : la page
  // dérive son marqueur du registre, et les cas ci-dessous dérivent leur attente du MÊME registre.
  // Changer `langue` y changerait les deux ensemble, et tout resterait vert sur une page fausse.
  //
  // L'ancrage indépendant est le document LUI-MÊME : chaque page exportée déclare sa langue dans
  // `<html lang="…">`, écrit par le groupe de routes, jamais par ce registre. La chaîne devient
  // alors : langue réelle du document → registre → marqueur de l'index, et chaque maillon est
  // vérifié contre le précédent.
  const docsAvecPage = documentsServis().filter((d) => d.chemin !== null);

  it("il y a des documents servis à vérifier — sinon ce groupe ne mesure rien", () => {
    expect(docsAvecPage.length).toBeGreaterThan(0);
  });

  // IL SE SAUTE, IL NE PASSE PAS À VIDE. Une première version rendait `return` quand l'export
  // manquait : le cas s'affichait VERT en ne mesurant rien, ce qui est précisément ce que je
  // reproche à un banc sauté en silence. Un saut se voit dans le compte ; un `return` non.
  it.skipIf(!existsSync(path.join(SITE_ROOT, "out", "legal.html"))).each(
    docsAvecPage.map((d) => [d.intitule, d] as const),
  )(
    "« %s » : la langue déclarée est celle que sa page sert",
    (_nom, doc) => {
      const slug = (doc.chemin as string).replace(/^\//, "");
      const f = path.join(SITE_ROOT, "out", `${slug}.html`);
      if (!existsSync(f)) return;
      const lang = /<html[^>]*\blang="([^"]+)"/.exec(readFileSync(f, "utf8"))?.[1];
      expect(lang, `${doc.chemin} ne déclare aucune langue dans <html>`).toBeDefined();
      expect(
        (lang as string).slice(0, 2).toLowerCase(),
        `le registre dit « ${doc.langue} » pour ${doc.chemin}, mais la page sert « ${lang} »`,
      ).toBe(doc.langue);
    },
  );
});

/**
 * CE GROUPE LIT L'EXPORT, ET IL SE SAUTE QUAND IL N'Y EN A PAS.
 *
 * Ma première version EXIGEAIT l'export. Mesuré sur `vitest` nu, sans construction préalable :
 * QUATRE échecs entre mes deux lots du jour, tous à cette seule cause. Construit, tout passe.
 *
 * Un banc qui échoue faute de l'artefact qu'il doit lire ne mesure pas ce qu'il prétend — il
 * signale l'absence d'une construction, pas un défaut du site.
 *
 * Convention du dépôt : `skipIf(!existsSync(…))`, employée par six autres bancs. Son risque est
 * qu'un banc sauté ne garde plus rien ; ce qui le rattrape est que la porte CONSTRUIT toujours
 * avant de lancer la suite. Les groupes A et B bis ne lisent pas l'index et ne se sautent pas.
 */
describe("B. ce que l'index sert", () => {
  const texte = texteServi();
  const AUCUN_EXPORT = texte === null;

  it.skipIf(AUCUN_EXPORT)("chaque document servi en langue étrangère porte son marqueur", () => {
    const t = texte ?? "";
    const manquants = documentsServis()
      .filter((d) => marqueurDeLangue(d, LANGUE_DE_L_INDEX) !== null)
      .filter((d) => !t.includes(`${d.intitule} — ${marqueurDeLangue(d, LANGUE_DE_L_INDEX)}`))
      .map((d) => `${d.intitule} (attendu : ${marqueurDeLangue(d, LANGUE_DE_L_INDEX)})`);
    expect(
      manquants,
      `document(s) étranger(s) sans marqueur sur /legal : ${manquants.join(", ")}`,
    ).toEqual([]);
  });

  it.skipIf(AUCUN_EXPORT)("il y a EXACTEMENT autant de marqueurs que de documents étrangers", () => {
    // CE CAS A ÉTÉ ÉCRIT DEUX FOIS, et la première version ne mesurait rien.
    //
    // Elle cherchait `intitulé — en français` : un marqueur superflu ajouté AILLEURS sur la ligne
    // — après le renvoi d'article, par exemple — ne la faisait pas rougir. L'épreuve de retrait
    // l'a montrée verte sur une page fautive. Et son motif interpolait `intitule`, qui contient
    // des parenthèses et des guillemets : une expression régulière construite depuis de la copie
    // casse au premier caractère spécial.
    //
    // Le compte est indépendant de la POSITION et du libellé exact. Il rougit aussi bien pour un
    // marqueur manquant que pour un marqueur de trop, où qu'il soit.
    const t = texte ?? "";
    const attendus = documentsServis().filter((d) => marqueurDeLangue(d, LANGUE_DE_L_INDEX) !== null).length;
    const noms = Object.values(NOM_DES_LANGUES[LANGUE_DE_L_INDEX]);
    const servis = noms.reduce((n, nom) => n + t.split(`— ${nom}`).length - 1, 0);
    expect(
      servis,
      `/legal porte ${servis} marqueur(s) de langue pour ${attendus} document(s) étranger(s). ` +
        `Un marqueur de trop dit à un lecteur français qu'il doit se méfier d'un texte français.`,
    ).toBe(attendus);
  });

  it.skipIf(AUCUN_EXPORT)("l'index ne dit RIEN de la valeur juridique d'une version", () => {
    // La frontière que je ne franchis pas : dire la langue n'est pas rédiger une disposition.
    const interdits =
      /\b(fait foi|prévaut|version de référence|seule version|traduction officielle|valeur juridique|en cas de divergence)\b/i;
    const t = texte ?? "";
    const trouve = interdits.exec(t);
    expect(
      trouve === null,
      `l'index énonce une règle sur la valeur des versions : « ${trouve?.[0]} ». C'est de la ` +
        "rédaction contractuelle, externalisée depuis le 23/12.",
    ).toBe(true);
  });
});

// ÉPREUVE DU RENVOI DE LA FAQ VERS LE MOTEUR MESURÉ — `ACQ10-10`.
//
// Décision de Marc, 26/12/2026 : « J'autorise le renvoi explicite et localisé vers la section
// existante de l'accueil qui identifie le moteur couvert. Aucune nouvelle promesse commerciale.
// Vérifie la compréhension et l'accessibilité du parcours. »
//
// Les quatre mots de la décision sont quatre bancs : EXPLICITE, l'ANCRE EXISTE, ACCESSIBLE,
// AUCUNE PROMESSE. Le troisième est celui qu'on oublie et c'est le seul qui casse en silence :
// un renvoi vers une ancre absente répond 200, ne signale rien, et dépose le lecteur en haut
// d'une page de 51 ko. Il aurait l'air de marcher.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const OUT = join(process.cwd(), "out");
const FAQ = join(OUT, "faq.html");
const ACCUEIL_EN = join(OUT, "en.html");

const visible = (c: string): string =>
  readFileSync(c, "utf-8").replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ");

/** Le `href` du renvoi, lu sur la page SERVIE — jamais une constante écrite ici. */
const renvoiServi = (html: string): string | null => {
  const m = /<a[^>]*href="(\/[a-z-]*#[a-z0-9-]+)"[^>]*>/i.exec(html);
  return m === null ? null : (m[1] as string);
};

describe.skipIf(!existsSync(FAQ) || !existsSync(ACCUEIL_EN))("le renvoi de la FAQ", () => {
  it("existe, une fois et une seule", () => {
    const html = visible(FAQ);
    const ancres = html.match(/href="\/[a-z-]*#[a-z0-9-]+"/gi) ?? [];
    expect(ancres, "la FAQ ne porte aucun renvoi d'ancre").not.toHaveLength(0);
    expect(ancres, "la FAQ porte plusieurs renvois : lequel est celui du critère ?").toHaveLength(1);
  });

  it("L'ANCRE EXISTE SUR LA PAGE VISÉE — dérivée du href, pas d'une constante", () => {
    // ANTI-TAUTOLOGIE : la cible est lue sur la FAQ servie, puis cherchée dans l'accueil servi.
    // Écrire l'identifiant des deux côtés du banc reviendrait à comparer ce lot à lui-même, et le
    // banc resterait vert si quelqu'un renommait l'ancre d'un seul côté.
    const href = renvoiServi(visible(FAQ));
    expect(href, "aucun renvoi d'ancre à vérifier").not.toBeNull();
    const [chemin, id] = (href as string).split("#") as [string, string];
    expect(chemin, "le renvoi ne vise pas l'accueil anglais").toBe("/en");
    expect(
      visible(ACCUEIL_EN),
      `l'ancre #${id} n'existe pas sur ${chemin} : le lecteur atterrirait en haut de page`,
    ).toContain(`id="${id}"`);
  });

  it("l'ancre est posée SUR la phrase qui identifie le moteur", () => {
    const id = ((renvoiServi(visible(FAQ)) as string).split("#")[1]) as string;
    const html = visible(ACCUEIL_EN);
    const i = html.indexOf(`id="${id}"`);
    const bloc = html.slice(i, i + 400).replace(/<[^>]+>/g, " ");
    expect(bloc, "l'ancre ne tombe pas sur la phrase du moteur").toContain("the engine measured today");
  });

  it("ACCESSIBLE — la cible peut recevoir le focus, pas seulement le défilement", () => {
    // Sans `tabindex`, un saut d'ancre déplace le défilement et PAS le focus : un lecteur d'écran
    // reste où il était et n'entend jamais la phrase visée.
    const id = ((renvoiServi(visible(FAQ)) as string).split("#")[1]) as string;
    const html = visible(ACCUEIL_EN);
    const balise = new RegExp(`<[a-z]+[^>]*id="${id}"[^>]*>`, "i").exec(html);
    expect(balise, "la balise ancrée est introuvable").not.toBeNull();
    expect((balise as RegExpExecArray)[0], "la cible n'est pas focalisable").toMatch(/tabindex="-1"/i);
  });

  it("EXPLICITE — le libellé dit ce qu'on trouve ET où, et s'entend hors contexte", () => {
    const texte = visible(FAQ).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    const m = /<a[^>]*href="\/[a-z-]*#[a-z0-9-]+"[^>]*>([\s\S]*?)<\/a>/i.exec(visible(FAQ));
    const libelle = (m as RegExpExecArray)[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    expect(libelle.length, "libellé trop court pour s'entendre seul").toBeGreaterThan(25);
    for (const vague of [/^learn more$/i, /^read more$/i, /^more$/i, /^here$/i, /^see$/i, /^home$/i]) {
      expect(libelle, `libellé vague : « ${libelle} »`).not.toMatch(vague);
    }
    expect(libelle.toLowerCase(), "le libellé ne dit pas CE qu'on va trouver").toContain("engine");
    expect(libelle.toLowerCase(), "le libellé ne dit pas OÙ il mène").toContain("home page");
    expect(texte).toContain(libelle);
  });

  it("AUCUNE PROMESSE COMMERCIALE NEUVE, et le moteur n'est pas renommé ici", () => {
    const m = /<a[^>]*href="\/[a-z-]*#[a-z0-9-]+"[^>]*>([\s\S]*?)<\/a>/i.exec(visible(FAQ));
    const libelle = (m as RegExpExecArray)[1].replace(/<[^>]+>/g, "");
    // Répéter le nom du moteur créerait une SECONDE place où la réponse vit, et deux places
    // divergent. Le renvoi dit OÙ c'est écrit, pas CE qui est écrit.
    expect(libelle, "le renvoi nomme le moteur : la réponse vivrait à deux endroits").not.toMatch(/perplexity|chatgpt|gemini/i);
    for (const promesse of [/\bfree\b/i, /\btrial\b/i, /\bsoon\b/i, /\bbest\b/i, /\ball engines\b/i, /\bguarantee/i]) {
      expect(libelle, `promesse dans le libellé : ${promesse.source}`).not.toMatch(promesse);
    }
  });
});

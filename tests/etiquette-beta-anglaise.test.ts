// ÉPREUVE DE LA PARITÉ BÊTA ENTRE LES DEUX VITRINES — `ACQ10-13`.
//
// ─── CE QUE LA MESURE A MONTRÉ, 26/12/2026 ───────────────────────────────────────────────────
//
// La consigne reçue était « portez le marquage à l'accueil anglais, AUX MÊMES ENDROITS et avec le
// même poids qu'en français ». Elle n'est pas exécutable au pied de la lettre, et c'est la mesure
// qui le dit :
//
//   accueil FR   liste de trois : Mesurer · Agir · Publier
//                « Bêta » étiquette Agir et Publier, DANS l'élément de liste
//   accueil EN   liste de trois : Union · Not zero · Panel  ← concepts de méthode, pas d'actions
//
// **Les « mêmes endroits » n'existent pas.** Les créer supposerait d'écrire en anglais une section
// Mesurer/Agir/Publier : de la copie commerciale neuve, que le mandat du 25/12 gèle, et bien au-delà
// d'une parité de traduction.
//
// CE QUI EXISTE, en revanche : la page anglaise promet la fonction dans son chapô —
// « turns a worthwhile gap into an evidence-backed draft that you review and publish » — et portait
// la réserve bêta cent trente lignes plus bas, dans « Where the product stands ».
//
// L'ÉCART N'ÉTAIT DONC PAS LE MOT, MAIS LA DISTANCE. En français la réserve est AU POINT où la
// promesse est faite ; en anglais elle arrivait après, pour qui lisait jusqu'au bout. Ce lot pose
// l'étiquette au chapô. Il n'ajoute aucune phrase : l'étiquette est le mot déjà servi en français,
// et la phrase qui la définit était déjà sur la page.
//
// ─── CE QUE CES BANCS ÉPROUVENT ──────────────────────────────────────────────────────────────
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const OUT = join(process.cwd(), "out");
const FR = join(OUT, "index.html");
const EN = join(OUT, "en.html");

/** Le document tel qu'un lecteur le voit : la charge React embarque le 404 et fausserait les comptes. */
const visible = (chemin: string): string =>
  readFileSync(chemin, "utf-8").replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ");

/** Le texte seul, balises retirées, espaces normalisés — pour mesurer des DISTANCES en caractères. */
const texte = (html: string): string => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

/**
 * Le corps éditorial : le pied de page retiré.
 *
 * MESURÉ, et c'est une correction de PORTÉE, pas de motif. La réserve est en bas du corps ; une
 * fenêtre de ±400 caractères autour d'elle atteint le pied, et « TextOS © 2026 » déclenchait la
 * garde des dates. Élargir le motif pour tolérer « 2026 » l'aurait rendue aveugle à « available
 * in 2026 », qui est exactement ce qu'elle doit attraper. Le pied est du cadre, pas une promesse.
 */
const corps = (html: string): string => html.replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, " ");

describe.skipIf(!existsSync(FR) || !existsSync(EN))("le marquage bêta, sur les DEUX vitrines", () => {
  it("les deux accueils servent une étiquette, pas seulement le français", () => {
    expect(visible(FR), "l'accueil français a perdu son étiquette").toMatch(/class="data-label">Bêta</);
    expect(visible(EN), "l'accueil anglais ne porte aucune étiquette bêta").toMatch(/class="data-label">Beta</);
  });

  it("en anglais, l'étiquette est AU POINT où la fonction est promise", () => {
    // LA FENÊTRE EST COMPTÉE EN CARACTÈRES, jamais bornée par une phrase : une réserve peut sortir
    // d'une phrase d'un seul caractère. C'est la faute que la mutation M2 de `reserve-beta-anglaise`
    // avait laissée passer le 25/12, et elle ne se reproduit pas ici.
    const t = texte(visible(EN));
    const promesse = t.indexOf("draft that you review and publish");
    expect(promesse, "la promesse a disparu de la page : le banc ne mesure plus rien").toBeGreaterThan(-1);
    const etiquette = t.indexOf("Beta", promesse);
    expect(etiquette, "aucune étiquette après la promesse").toBeGreaterThan(-1);
    expect(
      etiquette - promesse,
      "l'étiquette est trop loin de la promesse : un lecteur du chapô ne la voit pas",
    ).toBeLessThan(120);
  });

  it("l'étiquette est DÉFINIE sur la page, et nomme les fonctions concernées", () => {
    const t = texte(visible(EN));
    expect(t, "la réserve qui définit l'étiquette a disparu").toContain("Drafting and publishing are beta features");
    // CORRIGÉ LE 28/12/2026. La réserve disait « no plan in the pricing grid covers them », rédaction
    // comprise. C'était FAUX : la grille vend des « Contenus livrés » (annexe §1). Ce qui est vrai, et
    // que l'annexe écrit, c'est qu'« aucun quota de cette grille n'inclut une publication ».
    expect(t, "la grille vend la rédaction : l'accueil ne peut pas dire qu'aucune offre ne la couvre").not.toContain("covers them");
    for (const du of ["provided as is", "may change or be withdrawn", "No plan in the pricing grid includes publishing"]) {
      expect(t, `la réserve ne dit plus « ${du} »`).toContain(du);
    }
  });

  it("en français aussi, l'étiquette est définie, et ne nie pas ce que la grille vend", () => {
    const t = texte(visible(FR)).replace(/&rsquo;|’|&#x27;/g, "'");
    expect(t).toContain("La rédaction et la publication sont des fonctions en bêta");
    expect(t).toContain("Aucun quota de la grille tarifaire n'inclut une publication");
    const annexe = readFileSync(join(process.cwd(), "legal", "offres-et-tarifs.md"), "utf-8").replace(/\s+/g, " ");
    expect(annexe, "la source de cette phrase a disparu de l'annexe").toContain("Aucun quota de cette grille n'inclut une publication");
  });

  it("aucune date ni disponibilité n'est promise autour de l'étiquette", () => {
    // La règle que l'accueil français s'impose, mot pour mot : « jamais de date de disponibilité ».
    const t = texte(corps(visible(EN)));
    const i = t.indexOf("Drafting and publishing are beta features");
    const fenetre = t.slice(Math.max(0, i - 400), i + 400);
    const promesses = [
      /\bcoming soon\b/i, /\bgeneral availability\b/i, /\bavailable (in|from|by)\b/i,
      /\b(Q[1-4]|20\d\d)\b/, /\bsoon\b/i, /\bshortly\b/i, /\broadmap\b/i, /\bwill be\b/i,
    ];
    const trouvees = promesses.filter((p) => p.test(fenetre)).map((p) => p.source);
    expect(trouvees, `une disponibilité est annoncée : ${trouvees.join(", ")}`).toEqual([]);
  });
});

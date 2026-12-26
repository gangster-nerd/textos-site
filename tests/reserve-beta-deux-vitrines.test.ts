// LA RÉSERVE « BÊTA » EST PORTÉE PAR LES DEUX VITRINES, OU CE BANC ROUGIT.
//
// `ACQ10-13` : « le décideur identifie ce qui est dû et ce qui reste expérimental SUR LES DEUX
// VITRINES et dans le contrat ». Mesuré sur la production le 25/12/2026, dans les DEUX graphies :
//
//     accueil FR   « bêta » 3   « beta » 0
//     accueil EN   « bêta » 0   « beta » 0
//
// Le zéro anglais n'était donc pas un artefact de motif. Et l'écart n'était pas qu'un mot absent :
// l'accueil français étiquette « Bêta » ses étapes « Agir » et « Publier » ; l'anglais n'a pas ces
// étapes, mais son chapeau affirme la même capacité — « turns a worthwhile gap into an
// evidence-backed draft that you review and publish » — HORS du bloc déclaré « Illustrative
// workflow ». Le lecteur anglophone recevait la capacité sans la réserve.
//
// CE QUE CE BANC N'EXIGE PAS : le même mot, ni la même phrase. Les deux langues n'ont pas la même
// page — l'une a des étiquettes à signaler, l'autre non. Il exige que CHAQUE vitrine porte la
// réserve, et que ce qu'elle en dit reste dans le régime du contrat.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const SITE_ROOT = new URL("..", import.meta.url).pathname;
const CGV = readFileSync(path.join(SITE_ROOT, "legal/cgv.md"), "utf8").replace(/\s+/g, " ");

const PAGES = [
  { slug: "index", langue: "français", motif: /\bb[êe]ta\b/i },
  { slug: "en", langue: "anglais", motif: /\bbeta\b/i },
];

function texte(slug: string): string | null {
  const f = path.join(SITE_ROOT, "out", `${slug}.html`);
  if (!existsSync(f)) return null;
  return readFileSync(f, "utf8")
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/\s+/g, " ");
}

const AUCUN_EXPORT = !existsSync(path.join(SITE_ROOT, "out", "index.html"));

describe("A. le contrat porte le régime que les pages invoquent", () => {
  it("l'article 3.3 définit la bêta, et il le fait en ces termes", () => {
    expect(CGV, "le 3.3 ne porte plus le régime : les deux pages n'ont plus de fondement").toContain(
      "sans engagement de disponibilité ni de maintien",
    );
    expect(CGV).toContain("modifier ou la retirer à tout moment");
  });

  it("témoin : l'instrument lit bien le contrat", () => {
    // Sans ce cas, le précédent pourrait passer sur un fichier vide ou mal lu.
    expect(CGV.length).toBeGreaterThan(10_000);
    expect(CGV).not.toContain("TextOS garantit le maintien des fonctions bêta");
  });
});

describe.each(PAGES)("B. l'accueil $langue porte la réserve", ({ slug, langue, motif }) => {
  it.skipIf(AUCUN_EXPORT)("il la porte, dans sa propre langue", () => {
    const t = texte(slug) ?? "";
    expect(
      motif.test(t),
      `l'accueil ${langue} ne mentionne aucune fonction bêta. Le critère d'ACQ10-13 dit « sur les ` +
        "DEUX vitrines » : une seule ne suffit pas, et un lecteur reçoit alors la capacité sans sa réserve.",
    ).toBe(true);
  });

  it.skipIf(AUCUN_EXPORT)("elle ne promet aucune date ni aucun maintien", () => {
    // Le 3.3 dit « sans engagement de disponibilité ni de maintien ». Une page qui annoncerait
    // une sortie de bêta écrirait l'engagement que le contrat refuse.
    // LA FENÊTRE NE S'ARRÊTE PAS À LA PHRASE, et ma première version si.
    //
    // Elle découpait `[^.]{0,160}beta[^.]{0,200}\.` — donc la phrase PORTANT le mot. L'épreuve de
    // retrait l'a montrée verte sur « …may change or be withdrawn. General availability is
    // expected soon. » : la promesse s'était simplement déplacée à la phrase suivante, et elle
    // dément la réserve aussi sûrement qu'à l'intérieur.
    //
    // C'est la troisième fois que je borne une fenêtre à la ponctuation et qu'un énoncé s'échappe
    // d'un caractère. La fenêtre compte maintenant des CARACTÈRES de part et d'autre, pas des
    // phrases.
    const t = texte(slug) ?? "";
    const promesses =
      /\b(bient[oô]t|prochainement|soon|general availability|GA in|out of beta|sortie de b[êe]ta|d[ée]but 20\d\d|Q[1-4] 20\d\d)\b/i;
    const global = new RegExp(motif.source, "gi");
    for (const m of t.matchAll(global)) {
      const fenetre = t.slice(Math.max(0, m.index - 300), m.index + 400);
      expect(
        promesses.test(fenetre),
        `promesse de disponibilité à moins de 300 signes de « ${m[0]} » : « ${fenetre.trim()} »`,
      ).toBe(false);
    }
  });
});

describe("C. l'anglais ne promet pas un étiquetage qu'il n'a pas", () => {
  it.skipIf(AUCUN_EXPORT)("il nomme la fonction au lieu d'annoncer des étiquettes", () => {
    // La phrase française dit « les fonctions en bêta sont signalées comme telles » — vrai en
    // français, où deux étapes portent une étiquette « Bêta ». La traduire telle quelle serait
    // FAUSSE en anglais : cette page ne porte aucune étiquette à signaler.
    const t = texte("en") ?? "";
    expect(
      /\bbeta features are (flagged|marked|labell?ed) as such\b/i.test(t),
      "l'anglais annonce un étiquetage que sa page ne porte pas",
    ).toBe(false);
    expect(t, "l'anglais ne nomme pas la fonction concernée").toMatch(
      /\b(drafting and publishing|draft and publish)\b/i,
    );
  });
});

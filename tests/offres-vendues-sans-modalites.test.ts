// UNE OFFRE VENDUE DOIT MONTRER SES QUOTAS SUR LA PAGE QUI LA VEND.
//
// LE DÉFAUT, mesuré le 21/12/2026 sur l'export. `/tarifs` servait DEUX tables qui ne parlaient pas
// des mêmes offres : les prix couvraient Découverte · Essentiel · Pro · Agence, les modalités
// seulement Découverte · Essai Pro · Pro. Deux des trois offres PAYANTES n'avaient aucune ligne de
// quota sur la page qui les vend. Un acheteur de huit entreprises regardait Agence à 690 €, voyait
// une option « client supplémentaire » à 49 € réservée à Agence, et ne pouvait savoir nulle part
// combien d'espaces Agence comprend — donc pas savoir qu'il n'avait rien de plus à payer.
//
// CE BANC LIT L'ARTEFACT SERVI, et c'est la seule lecture qui vaut ici. Une première version
// comparait deux CONFIGURATIONS — les offres vendues contre les colonnes de la table des modalités.
// Elle aurait rougi même après correction, parce que le correctif ne passe pas par cette table :
// il passe par la page. Un banc qui compare deux sources prouve que deux sources diffèrent ; il ne
// dit pas ce que le lecteur reçoit.
//
// CE QU'IL N'EXIGE PAS. Il ne demande ni table particulière, ni colonne nommée, ni les trois quotas.
// Il demande qu'une offre vendue ait, SUR LA MÊME PAGE, de quoi dire ce qu'elle comprend. Comment
// est éditorial.
//
// CE QU'IL N'AUTORISE PAS À FAIRE POUR LE SATISFAIRE : déduire un quota. Les valeurs viennent de
// `lib/config/tarifs.ts`, que `tests/tarifs-une-seule-source.test.ts` vérifie contre l'annexe
// contractuelle servie. Une valeur inventée pour verdir ce banc serait une promesse non établie.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { OFFRES } from "@/lib/config/tarifs";

const SITE_ROOT = new URL("..", import.meta.url).pathname;
const PAGES = ["tarifs", "pricing"] as const;

/** Le texte visible d'une page exportée, balises et scripts retirés. */
function texteServi(slug: string): string | null {
  const f = path.join(SITE_ROOT, "out", `${slug}.html`);
  if (!existsSync(f)) return null;
  return readFileSync(f, "utf8")
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#x27;|&amp;/g, " ")
    .replace(/\s+/g, " ");
}

describe.each(PAGES)("une offre vendue montre ses quotas — /%s", (slug) => {
  const texte = texteServi(slug);

  it("l'export existe — sinon ce banc ne mesure rien", () => {
    expect(texte, `lancer \`pnpm build\` avant la suite : ce banc lit out/${slug}.html`).not.toBeNull();
  });

  it("chaque offre vendue est nommée sur la page", () => {
    const absentes = OFFRES.map((o) => o.nom).filter((n) => !(texte ?? "").includes(n));
    expect(absentes, `offres vendues absentes du texte servi : ${absentes.join(", ")}`).toEqual([]);
  });

  it("chaque offre vendue montre son nombre d'espaces de mesure", () => {
    // On vérifie que la VALEUR de l'offre apparaît dans la même ligne de tableau que son nom —
    // pas seulement quelque part sur la page, où un autre nombre pourrait coïncider.
    const html = existsSync(path.join(SITE_ROOT, "out", `${slug}.html`))
      ? readFileSync(path.join(SITE_ROOT, "out", `${slug}.html`), "utf8")
      : "";
    const lignes = html.match(/<tr[\s\S]*?<\/tr>/g) ?? [];

    const muettes = OFFRES.filter((offre) => {
      const sienne = lignes.filter((l) => l.includes(`>${offre.nom}<`));
      return !sienne.some((l) => l.includes(`>${offre.espacesDeMesure}<`));
    }).map((o) => `${o.nom} (espaces attendus : ${o.espacesDeMesure})`);

    expect(
      muettes,
      [
        `Offre(s) vendue(s) sur /${slug} sans leur nombre d'espaces sur la même ligne : ${muettes.join(", ")}.`,
        "",
        "La donnée EXISTE dans ce dépôt : `lib/config/tarifs.ts` porte les quotas des quatre offres",
        "(Agence : 10 espaces), vérifiés contre l'annexe servie par `tests/tarifs-une-seule-source.test.ts`.",
        "",
        "NE LA DÉDUISEZ PAS pour verdir ce banc : une valeur inventée serait une promesse non établie.",
        "La table des modalités, elle, ne peut pas combler ce trou — sa source",
        "`product-catalog/textos-v0.offer-comparison.json` ne porte que discovery/free, trial/pro,",
        "paid/pro, et l'étendre est une décision PRODUIT, hors de ce dépôt.",
      ].join("\n"),
    ).toEqual([]);
  });
});

// BANC DU PORTAGE DE LA FAQ.
//
// `content-bundles/authoritative-87510ce/editorial/faq.md` affirme une chose et une seule :
// que les deux entrées rédigées contre `a0efa146a…` résolvent aussi contre `87510cea8…`.
//
// Un `sourceProductRef` est une ligne de texte. Rien, dans le fichier, n'empêche de l'avancer
// d'un manifeste au suivant sans que la base tienne — et c'est précisément la mutation qu'il
// faut rendre coûteuse. Ce banc ne REDIT donc pas la mesure (« les quatre capacités sont
// commercialisables »), il la RE-DÉRIVE : il lit les capacités et les claims que le fichier
// déclare porter, et va vérifier, dans le manifeste épinglé et dans le registre, qu'ils
// autorisent bien la surface `faq` au commit affirmé.
//
// Conséquence voulue : le jour où le manifeste est ré-épinglé sur un commit où l'une de ces
// quatre capacités cesse d'être `public_marketable`, ou perd la surface `faq`, ce banc rougit
// AVANT que le fichier soit publié. L'affirmation reste relisible avec ce qui la porte.

import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { CLAIMS } from "@/lib/claims-registry";
import { loadPinnedManifest } from "@/lib/product-manifest/manifest-schema";

const SITE_ROOT = new URL("..", import.meta.url).pathname;

const PORTE = path.join(SITE_ROOT, "content-bundles/authoritative-87510ce/editorial/faq.md");
const ORIGINE = path.join(SITE_ROOT, "content-bundles/authoritative-a0efa14/editorial/faq.md");

/** Sépare l'en-tête YAML du reste, sans dépendance : le format est figé par le générateur. */
function decouper(fichier: string): { entete: string; reste: string } {
  const brut = readFileSync(fichier, "utf8");
  const m = /^---\n([\s\S]*?)\n---\n/.exec(brut);
  if (!m) throw new Error(`En-tête YAML introuvable dans ${fichier}`);
  return { entete: m[1], reste: brut.slice(m[0].length) };
}

/** Le CORPS : ce qui reste une fois l'en-tête et un éventuel commentaire de tête retirés. */
function corps(fichier: string): string {
  const { reste } = decouper(fichier);
  return reste.replace(/^\s*<!--[\s\S]*?-->\s*/, "").trim();
}

function champ(entete: string, nom: string): string {
  const m = new RegExp(`^${nom}:\\s*(\\S+)\\s*$`, "m").exec(entete);
  if (!m) throw new Error(`Champ \`${nom}\` absent de l'en-tête`);
  return m[1];
}

function liste(entete: string, nom: string): string[] {
  const m = new RegExp(`^${nom}:\\n((?:\\s+-\\s.*\\n)+)`, "m").exec(entete);
  if (!m) throw new Error(`Liste \`${nom}\` absente de l'en-tête`);
  return m[1]
    .split("\n")
    .map((l) => l.replace(/^\s*-\s*/, "").trim())
    .filter((l) => l.length > 0);
}

describe("portage de la FAQ sur le manifeste de décembre", () => {
  const { entete } = decouper(PORTE);
  const manifeste = loadPinnedManifest(SITE_ROOT);

  it("affirme le commit que le manifeste épinglé porte réellement", () => {
    // Pas de SHA en dur : c'est le manifeste qui dit contre quoi le site résout. Ré-épingler
    // sans re-porter ce fichier rougit ici, et pas trois écrans plus loin.
    expect(champ(entete, "sourceProductRef")).toBe(manifeste.snapshotCommit);
  });

  it("ne porte que des capacités que ce manifeste rend publiables en FAQ", () => {
    const capacites = liste(entete, "basisCapabilities");
    expect(capacites.length).toBeGreaterThan(0);

    const verdicts = capacites.map((id) => {
      const e = manifeste.entities.find((x) => x.id === id && x.kind === "capability");
      if (!e) return `${id} : ABSENTE DU MANIFESTE`;
      const manques: string[] = [];
      if (e.implementationStatus !== "implemented") manques.push(`implémentation=${e.implementationStatus}`);
      if (e.publicationStatus !== "public_marketable") manques.push(`publication=${e.publicationStatus}`);
      if (!e.allowedSurfaces.includes("faq")) manques.push(`surfaces=${e.allowedSurfaces.join("|")}`);
      return manques.length === 0 ? `${id} : OK` : `${id} : ${manques.join(", ")}`;
    });

    expect(verdicts.filter((v) => !v.endsWith(": OK"))).toEqual([]);
  });

  it("ne porte que des claims que le registre autorise en FAQ", () => {
    const claims = liste(entete, "basisClaimIds");
    expect(claims.length).toBeGreaterThan(0);

    const verdicts = claims.map((id) => {
      const c = CLAIMS.find((x) => x.id === id);
      if (!c) return `${id} : ABSENT DU REGISTRE`;
      if (!c.allowedSurfaces.includes("faq")) return `${id} : surfaces=${c.allowedSurfaces.join("|")}`;
      return `${id} : OK`;
    });

    expect(verdicts.filter((v) => !v.endsWith(": OK"))).toEqual([]);
  });

  it("chaque claim porté s'adosse à une capacité portée", () => {
    // Un claim dont la capacité n'est pas dans la base déclarée serait porté par rien de visible
    // dans le fichier — l'affirmation cesserait d'être relisible avec ce qui la porte.
    const capacites = new Set(liste(entete, "basisCapabilities"));
    const orphelins = liste(entete, "basisClaimIds")
      .map((id) => CLAIMS.find((x) => x.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .filter((c) => c.capabilityId === null || !capacites.has(c.capabilityId))
      .map((c) => `${c.id} → ${c.capabilityId ?? "aucune"}`);

    expect(orphelins).toEqual([]);
  });

  it("reprend le corps de l'origine à l'octet près", () => {
    // Le portage change le REF, pas le texte. Si les deux divergent, ce n'est plus un portage :
    // c'est une rédaction, et la rédaction contractuelle ne passe pas par ici.
    expect(corps(PORTE)).toBe(corps(ORIGINE));
  });

  it("explique dans le fichier pourquoi le ref a bougé", () => {
    // Un ref changé sans raison lisible dans le fichier est indistinguable d'un ref changé par
    // mégarde. La trace tient au fichier, pas au message de commit, qui ne voyage pas avec lui.
    const { reste } = decouper(PORTE);
    expect(reste.trimStart().startsWith("<!--")).toBe(true);
    expect(reste).toContain(champ(entete, "sourceProductRef"));
  });
});

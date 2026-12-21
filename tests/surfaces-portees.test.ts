// BANC DES SURFACES PORTÉES SUR LE MANIFESTE DE DÉCEMBRE.
//
// `methodology` et `product_proof` ont été reprises VERBATIM de `authoritative-a0efa14`, avec
// pour seul changement leur `sourceProductRef`. Ce changement AFFIRME que leurs preuves
// résolvent contre le manifeste de décembre. Ce banc ne redit pas cette affirmation : il la
// RE-DÉRIVE, fichier par fichier, depuis ce que chaque fichier déclare porter.
//
// LE PIÈGE QUE CE BANC EXISTE AUSSI POUR TENIR. Le bundle et le manifeste produit emploient
// DEUX vocabulaires de surfaces distincts. « methodology » et « product_proof » ne sont pas des
// `PublicSurface` ; ce sont des surfaces canoniques de bundle, reliées aux surfaces publiques
// par `EDITORIAL_TO_PUBLIC_SURFACE`. Mesurer une capacité contre « methodology » rend une
// absence de TOUTES les listes — un verdict uniforme qui ressemble trait pour trait à un refus
// du manifeste, alors qu'il n'est que l'artefact d'une question mal posée. C'est arrivé.
//
// Le banc importe donc la vraie table, il n'en recopie pas une : si la correspondance change,
// c'est ici que ça se voit, et pas dans un verdict faux.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { CLAIMS } from "@/lib/claims-registry";
import { EDITORIAL_TO_PUBLIC_SURFACE } from "@/lib/commit-to-content/editorial-verifier";
import { loadPinnedManifest } from "@/lib/product-manifest/manifest-schema";

const SITE_ROOT = new URL("..", import.meta.url).pathname;
const PORTEES = ["methodology", "product_proof"] as const;

function decouper(fichier: string): { entete: string; reste: string } {
  const brut = readFileSync(fichier, "utf8");
  const m = /^---\n([\s\S]*?)\n---\n/.exec(brut);
  if (!m) throw new Error(`En-tête YAML introuvable dans ${fichier}`);
  return { entete: m[1], reste: brut.slice(m[0].length) };
}

/** Le CORPS : l'en-tête et un éventuel commentaire de tête retirés. */
function corps(fichier: string): string {
  return decouper(fichier).reste.replace(/^\s*<!--[\s\S]*?-->\s*/, "").trim();
}

function champ(entete: string, nom: string): string {
  const m = new RegExp(`^${nom}:\\s*(\\S+)\\s*$`, "m").exec(entete);
  if (!m) throw new Error(`Champ \`${nom}\` absent`);
  return m[1];
}

function liste(entete: string, nom: string): string[] {
  const m = new RegExp(`^${nom}:\\n((?:\\s+-\\s.*\\n)+)`, "m").exec(entete);
  if (!m) throw new Error(`Liste \`${nom}\` absente`);
  return m[1].split("\n").map((l) => l.replace(/^\s*-\s*/, "").trim()).filter(Boolean);
}

describe.each(PORTEES)("surface portée : %s", (surface) => {
  const PORTE = path.join(SITE_ROOT, `content-bundles/authoritative-87510ce/editorial/${surface}.md`);
  const ORIGINE = path.join(SITE_ROOT, `content-bundles/authoritative-a0efa14/editorial/${surface}.md`);
  const manifeste = loadPinnedManifest(SITE_ROOT);

  it("le fichier porté existe", () => {
    expect(existsSync(PORTE), `${surface} : portage absent`).toBe(true);
  });

  it("la surface de bundle est reliée à une surface publique connue", () => {
    // Sans cette correspondance, toute mesure en aval interroge le mauvais vocabulaire.
    const pub = EDITORIAL_TO_PUBLIC_SURFACE[surface];
    expect(pub, `${surface} : aucune surface publique correspondante`).toBeDefined();
  });

  it("affirme le commit que le manifeste épinglé porte réellement", () => {
    const { entete } = decouper(PORTE);
    expect(champ(entete, "sourceProductRef")).toBe(manifeste.snapshotCommit);
  });

  it("ne porte que des capacités que ce manifeste rend publiables sur la surface correspondante", () => {
    const { entete } = decouper(PORTE);
    const pub = EDITORIAL_TO_PUBLIC_SURFACE[surface];
    const capacites = liste(entete, "basisCapabilities");
    expect(capacites.length).toBeGreaterThan(0);

    const verdicts = capacites.map((id) => {
      const e = manifeste.entities.find((x) => x.id === id && x.kind === "capability");
      if (!e) return `${id} : ABSENTE DU MANIFESTE`;
      const manques: string[] = [];
      if (e.implementationStatus !== "implemented") manques.push(`impl=${e.implementationStatus}`);
      if (e.publicationStatus !== "public_marketable") manques.push(`pub=${e.publicationStatus}`);
      if (!e.allowedSurfaces.includes(pub)) manques.push(`« ${pub} » absente de [${e.allowedSurfaces}]`);
      return manques.length === 0 ? `${id} : OK` : `${id} : ${manques.join(", ")}`;
    });

    expect(verdicts.filter((v) => !v.endsWith(": OK"))).toEqual([]);
  });

  it("ne porte que des claims que le registre autorise sur cette surface", () => {
    const { entete } = decouper(PORTE);
    const pub = EDITORIAL_TO_PUBLIC_SURFACE[surface];
    const claims = liste(entete, "basisClaimIds");
    expect(claims.length).toBeGreaterThan(0);

    const verdicts = claims.map((id) => {
      const c = CLAIMS.find((x) => x.id === id);
      if (!c) return `${id} : ABSENT DU REGISTRE`;
      if (!c.allowedSurfaces.includes(pub)) return `${id} : « ${pub} » absente de [${c.allowedSurfaces}]`;
      return `${id} : OK`;
    });

    expect(verdicts.filter((v) => !v.endsWith(": OK"))).toEqual([]);
  });

  it("chaque claim porté s'adosse à une capacité portée", () => {
    const { entete } = decouper(PORTE);
    const capacites = new Set(liste(entete, "basisCapabilities"));
    const orphelins = liste(entete, "basisClaimIds")
      .map((id) => CLAIMS.find((x) => x.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .filter((c) => c.capabilityId !== null && !capacites.has(c.capabilityId))
      .map((c) => `${c.id} → ${c.capabilityId}`);

    expect(orphelins).toEqual([]);
  });

  it("reprend le corps de l'origine à l'octet près", () => {
    // Le portage change le REF, pas le texte. Si les deux divergent, ce n'est plus un portage.
    expect(corps(PORTE)).toBe(corps(ORIGINE));
  });

  it("explique dans le fichier pourquoi le ref a bougé", () => {
    const { reste, entete } = decouper(PORTE);
    expect(reste.trimStart().startsWith("<!--")).toBe(true);
    expect(reste).toContain(champ(entete, "sourceProductRef"));
    // La correspondance de surfaces doit être NOMMÉE dans le fichier : c'est elle qui rend la
    // mesure relisible, et c'est elle qui avait produit un faux verdict quand on l'ignorait.
    expect(reste).toContain(EDITORIAL_TO_PUBLIC_SURFACE[surface]);
  });
});

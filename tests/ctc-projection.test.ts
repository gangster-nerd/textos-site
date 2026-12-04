import { describe, expect, test } from "vitest";

import { projeter, type PaquetRecu } from "@/scripts/project-ctc-package";

/**
 * La projection ne change QUE ce qu'elle déclare changer.
 *
 * La règle vient d'un constat d'une autre lane : un déplacement de chaînes avait introduit des
 * apostrophes typographiques là où le littéral remplacé en avait de droites — invisible à la
 * lecture, réel à l'octet, jamais déclaré. Ce qui l'a pris est une assertion de chaîne exacte, et
 * le réflexe dangereux était de mettre l'assertion à jour pour qu'elle passe.
 *
 * Transposé ici : la projection annonce retirer les TITRES des blocs `source` et l'empreinte
 * `provenance.sourceEvidenceDigest`. Si elle touche autre chose — une espace, une virgule, un
 * ordre de clés — elle fait plus que ce qu'elle dit, et la dérive entre sans se voir.
 *
 * Le contrôle est une DIFFÉRENCE champ par champ contre l'entrée, jamais une comparaison à une
 * sortie écrite à la main : une attente écrite à la main est exactement l'endroit où une dérive
 * s'installe, parce qu'on la corrige pour qu'elle passe.
 */

function ecarts(a: unknown, b: unknown, chemin = ""): string[] {
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") {
    return a === b ? [] : [`${chemin}: MODIFIÉ`];
  }
  if (Array.isArray(a) !== Array.isArray(b)) return [`${chemin}: forme changée`];
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return [`${chemin}: longueur ${a.length} → ${b.length}`];
    return a.flatMap((x, i) => ecarts(x, b[i], `${chemin}[${i}]`));
  }
  const ga = a as Record<string, unknown>;
  const gb = b as Record<string, unknown>;
  const sortie: string[] = [];
  for (const k of new Set([...Object.keys(ga), ...Object.keys(gb)])) {
    if (!(k in ga)) sortie.push(`${chemin}.${k}: AJOUTÉ`);
    else if (!(k in gb)) sortie.push(`${chemin}.${k}: RETIRÉ`);
    else sortie.push(...ecarts(ga[k], gb[k], `${chemin}.${k}`));
  }
  return sortie;
}

/** Un paquet d'essai, écrit ici et non tiré de la projection : il doit la contredire si elle dérive. */
function paquetDEssai(): PaquetRecu {
  return {
    document: {
      identity: { slug: "s", language: "en-US" },
      // Prose avec apostrophe DROITE, virgule et espaces : si la projection les touche, on le voit.
      editorial: { lead: "It doesn't move, not one space.  Two spaces kept." },
      provenance: { sourceAuthority: "UNCERTIFIED", sourceEvidenceDigest: "f".repeat(64) },
      body: [
        { kind: "paragraph", data: { text: "L'apostrophe droite reste droite." } },
        { kind: "source", data: { ref: "ev-1", title: "Un titre interne" } },
        { kind: "source", data: { ref: "ev-2", title: "Un autre titre interne" } },
        { kind: "figure", data: { src: "/x.svg", alt: "a" } },
      ],
    },
    revue: { editorialQuality: { gateVersion: "g@1", verdict: "pass", findings: [] }, sources: [{ ref: "ev-1" }] },
    recu: { truthCheckVerdict: "pass", cmoV2: { passed: true }, publicationChannel: "c", canonicalProductSha: "abc" },
    seconde: { gateVersion: "h@1", verdict: "fail", roleBasis: "default_decision_guide", findings: [] },
  };
}

describe("la projection ne change que ce qu'elle déclare", () => {
  test("le document projeté ne diffère que sur les titres de sources et l'empreinte de preuves", () => {
    const paquet = paquetDEssai();
    // COPIE PRISE AVANT L'APPEL, et c'est le point décisif. La première version comparait
    // `paquet.document` au résultat : une projection qui modifie son entrée EN PLACE changeait
    // alors les deux côtés, et la différence ne voyait rien. Mutation faite — un nettoyage
    // d'espaces non déclaré dans la prose — et elle SURVIVAIT. Le témoin doit être pris avant que
    // l'objet mesuré puisse y toucher.
    const avant = structuredClone(paquet.document);
    const projete = projeter(paquet, "run-x").document as Record<string, unknown>;

    const attendus = new Set([
      ".body[1].data.title",
      ".body[2].data.title",
      ".provenance.sourceEvidenceDigest",
    ]);
    const vus = ecarts(avant, projete);
    const inattendus = vus.filter((e) => !attendus.has(e.split(":")[0]));

    expect(inattendus, `la projection touche autre chose :\n${inattendus.join("\n")}`).toEqual([]);
    // Et elle touche bien TOUT ce qu'elle annonce : un retrait oublié passerait sinon pour un succès.
    expect(new Set(vus.map((e) => e.split(":")[0]))).toEqual(attendus);

    // Et la projection ne doit pas modifier son ENTRÉE du tout : un appelant qui réutiliserait le
    // paquet après coup travaillerait sur un objet changé sous lui.
    expect(paquet.document, "la projection a modifié son entrée en place").toEqual(avant);
  });

  test("le nom du run est celui qu'on DONNE, pas celui d'un dossier", () => {
    // Mesuré : dérivé du chemin, il faisait différer deux reproductions du même paquet.
    expect(projeter(paquetDEssai(), "run-a").run).toBe("run-a");
    expect(projeter(paquetDEssai(), "run-b").run).toBe("run-b");
  });

  test("aucune empreinte ni nom de dépôt privé ne survit à la projection", () => {
    const sortie = JSON.stringify(projeter(paquetDEssai(), "run-x"));
    // L'actif public `/x.svg` ne porte pas d'hexadécimal : ici tout hex restant est une fuite.
    expect(sortie.match(/[0-9a-f]{7,}/g), "une empreinte a survécu").toBeNull();
    expect(sortie.includes("textos-v0")).toBe(false);
    // Témoin : la valeur épinglée devient un booléen, le fait est gardé, la valeur non.
    expect(projeter(paquetDEssai(), "run-x").canonicalProductShaPresent).toBe(true);
  });
});

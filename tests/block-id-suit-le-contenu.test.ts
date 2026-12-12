// Garde sur une propriété dont rien d'autre ne répond aujourd'hui : les identifiants
// de bloc produits par le compilateur Markdown dérivent du CONTENU du bloc.
//
// Pourquoi cette garde existe
// ---------------------------
// `deriveBlockId` (mdast-to-content-document.ts) calcule `sha1(mdast sans position)[0:12]`
// et portait le commentaire « Used for readability only ». Aucun test ne l'affirmait.
// Or `compositionSignature` (resolve-content-surface.ts) compose sa chaîne à partir de
// `b.block.id` — donc tout ce que le site émet au sujet de la composition d'une page
// repose sur cette propriété, sans qu'elle soit nulle part exigée. Un changement qui
// rendrait les identifiants positionnels (`b-0`, `b-1`) laisserait TOUS les tests verts
// et rendrait deux corps différents indiscernables dans ce que la page émet.
//
// Où le contrat ne peut PAS être écrit
// ------------------------------------
// `mdast-to-content-document.ts` est un fichier APPARTENANT AU PRODUIT
// (`lib/content-surface-engine/OWNERSHIP.json`, épinglé par sha256). J'ai essayé d'y
// corriger le commentaire « readability only » : `cse-ownership.test.ts` a rougi, et
// il a eu raison. Corriger ce commentaire est une demande à adresser au produit, pas
// un geste du site. La garde vit donc ici, côté site, et énonce le contrat depuis
// l'extérieur : elle ne peut pas empêcher le changement, elle le rend bruyant.
//
// Ce que la garde mesure, et ce qu'elle ne mesure pas
// --------------------------------------------------
// Elle mesure le compilateur Markdown : un corps qui repasse par lui porte des
// identifiants qui suivent son texte. Elle NE dit PAS qu'une révision livrée en
// document structuré déjà compilé porte des identifiants recalculés : dans ce cas
// `resolveContentSurface` lit `b.block.id` sans le recalculer, et deux corps
// différents peuvent porter la même signature. C'est une mesure, pas une déduction :
// la section D ci-dessous l'établit, et c'est la raison pour laquelle un condensé de
// révision ne peut pas s'appuyer sur ce que l'entrée déclare.

import { describe, expect, it } from "vitest";

import { mdastToContentBody } from "@/lib/content-surface-engine/producers/markdown/mdast-to-content-document";
import { parseMarkdown } from "@/lib/content-surface-engine/producers/markdown/parse-markdown";
import { resolveContentSurface } from "@/lib/content-surface-engine/composition/resolve-content-surface";
import { textosArticleReferencePolicy } from "@/lib/content-surface-engine/surface-policy";
import { listInsightEntries } from "@/lib/content-surface-engine/site-integration";
import type { ContentDocument } from "@/lib/content-surface-engine/contract/content-document";

/** Identifiants de bloc d'un corps Markdown, dans l'ordre de compilation. */
function idsDe(markdown: string): readonly string[] {
  const compiled = mdastToContentBody(parseMarkdown(markdown));
  expect(compiled.failures, `le corps doit compiler sans échec : ${markdown}`).toEqual([]);
  return compiled.blocks.map((b) => b.id);
}

const UN_MOT_PRES_A = ["## Titre", "", "Texte de la revision un.", ""].join("\n");
const UN_MOT_PRES_B = ["## Titre", "", "Texte de la revision deux.", ""].join("\n");

describe("A — l'instrument voit ce qu'il doit voir (témoin positif)", () => {
  it("les deux corps d'épreuve compilent vers le même NOMBRE de blocs", () => {
    // Sans ce témoin, une discrimination en section B pourrait venir d'un corps
    // qui ne compile pas, et non du contenu.
    expect(idsDe(UN_MOT_PRES_A)).toHaveLength(2);
    expect(idsDe(UN_MOT_PRES_B)).toHaveLength(2);
  });

  it("les identifiants ont la forme attendue : préfixe de genre + 12 hexadécimaux", () => {
    for (const id of idsDe(UN_MOT_PRES_A)) {
      expect(id).toMatch(/^[a-z]+-[0-9a-f]{12}$/);
    }
  });
});

describe("B — discrimination : un seul mot change, l'identifiant change", () => {
  it("deux corps qui ne diffèrent que par un mot portent des identifiants différents", () => {
    const a = idsDe(UN_MOT_PRES_A);
    const b = idsDe(UN_MOT_PRES_B);
    expect(a).not.toEqual(b);
  });

  it("la différence tombe sur le bloc modifié, et sur lui seul", () => {
    const a = idsDe(UN_MOT_PRES_A);
    const b = idsDe(UN_MOT_PRES_B);
    // Le titre est inchangé : son identifiant doit l'être aussi. Si TOUS les
    // identifiants changeaient, la propriété mesurée ne serait pas « dérive du
    // contenu du bloc » mais « dérive du document », ce qui ne permettrait pas de
    // localiser une révision.
    expect(a[0]).toBe(b[0]);
    expect(a[1]).not.toBe(b[1]);
  });

  it("une mise en forme interne change l'identifiant (le texte nu ne suffit pas)", () => {
    // `**revision**` et `revision` rendent le même texte brut mais pas le même mdast.
    const nu = idsDe(["## Titre", "", "Texte de la revision un.", ""].join("\n"));
    const gras = idsDe(["## Titre", "", "Texte de la **revision** un.", ""].join("\n"));
    expect(nu[1]).not.toBe(gras[1]);
  });
});

describe("C — stabilité : le même corps rend le même identifiant", () => {
  it("deux compilations du même corps rendent des identifiants identiques", () => {
    expect(idsDe(UN_MOT_PRES_A)).toEqual(idsDe(UN_MOT_PRES_A));
  });

  it("l'identifiant ne dépend pas de la POSITION du bloc dans le document", () => {
    // Mesure, pas préférence : `deriveBlockId` hache le nœud seul. Un même paragraphe
    // déplacé garde donc son identifiant. Conséquence à connaître pour quiconque
    // bâtit un condensé : la liste d'identifiants seule ne voit pas une permutation ;
    // c'est le préfixe `ordre:` de `compositionSignature` qui la porte.
    const avant = idsDe(["## Titre", "", "Paragraphe unique.", ""].join("\n"));
    const apres = idsDe(["Paragraphe unique.", "", "## Titre", ""].join("\n"));
    const paragrapheAvant = avant.find((id) => id.startsWith("p-"));
    const paragrapheApres = apres.find((id) => id.startsWith("p-"));
    expect(paragrapheAvant).toBeDefined();
    expect(paragrapheApres).toBe(paragrapheAvant);
  });
});

describe("D — la limite de la garde, mesurée et non supposée", () => {
  it("un corps modifié SANS repasser par le compilateur laisse la signature intacte", () => {
    // Ceci n'est pas un défaut à corriger ici : c'est la frontière de ce que la
    // signature de composition peut prouver. `resolveContentSurface` lit
    // `b.block.id` ; il ne le recalcule pas. Une révision livrée en document
    // structuré portant ses propres identifiants est donc INVISIBLE dans ce que la
    // page émet aujourd'hui. Tout condensé de révision doit se calculer sur le corps
    // rendu, jamais sur ce que l'entrée déclare.
    const entry = listInsightEntries()[0];
    expect(entry, "le corpus géré doit porter au moins un document").toBeDefined();
    const document = entry!.document;

    const signatureAvant = resolveContentSurface(
      document,
      textosArticleReferencePolicy,
    ).compositionSignature;

    const index = document.body.findIndex((b) => b.kind === "paragraph");
    expect(index, "le document d'épreuve doit porter un paragraphe").toBeGreaterThanOrEqual(0);

    const mute = structuredClone(document) as ContentDocument;
    const mdast = (mute.body[index] as unknown as {
      data: { mdast: { children: unknown[] } };
    }).data.mdast;
    const avantMutation = JSON.stringify(mdast);
    mdast.children = [{ type: "text", value: "Texte reecrit en revision 2." }];
    // Témoin que la mutation a bien eu lieu : sans lui, une mutation silencieuse
    // ferait passer cette épreuve pour la mauvaise raison — la signature serait
    // inchangée parce que RIEN n'a changé, et non parce que la signature est aveugle.
    expect(JSON.stringify(mdast)).not.toBe(avantMutation);

    const signatureApres = resolveContentSurface(
      mute,
      textosArticleReferencePolicy,
    ).compositionSignature;

    expect(signatureApres).toBe(signatureAvant);
  });
});

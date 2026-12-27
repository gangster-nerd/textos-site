/**
 * LA PORTE SANS COMPTE MÈNE QUELQUE PART — `ACQ10-05`, première moitié.
 *
 * LE GRIEF a deux moitiés, et ce lot n'en traite qu'une :
 *
 *   « le seul chemin qui ne demande pas de compte ne mène nulle part »   ← CELLE-CI
 *   « il n'y a personne au bout » (ni téléphone, ni adresse, ni société) ← décision de Marc
 *
 * CE QUI LE CAUSAIT, mesuré sur l'export du 21/12/2026 : en mode `off`, le corps de
 * `/request-measurement` servait un titre, une intro et « This form is not accepting submissions
 * yet. No request can be recorded at this time. » — **et s'arrêtait là**. Ses seuls liens venaient
 * de l'en-tête et du pied. La page ne répondait rien à « et maintenant ? ».
 *
 * CE QUE LE LOT FAIT, et sa borne : le corps propose les pages qu'un visiteur peut ouvrir
 * aujourd'hui sans compte. **Les destinations ne sont pas inventées** : elles sont prises à
 * `destinationsPubliques`, la table que l'en-tête consomme déjà. UNE phrase est ajoutée à la copy
 * gouvernée, purement navigationnelle, validée par Zod au chargement comme le reste et soumise à
 * `FORBIDDEN_CONVERSION_PHRASES`.
 *
 * CE QU'IL NE FAIT PAS : il ne raccorde pas le formulaire au produit — ce n'est pas ce que le grief
 * demande — et il ne publie aucun canal de contact.
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

import {
  FORBIDDEN_CONVERSION_PHRASES,
  measurementRequestCopyFor,
} from "@/lib/conversion/measurement-request-copy";
import { insightsMontrable } from "@/lib/content/insights-visibles";
import { destinationsPubliques } from "@/lib/i18n/destinations-publiques";

const PAGE = path.join(process.cwd(), "out/request-measurement.html");
// La page comparée vit dans `app/(en)/` : c'est sa langue qui décide, pas un défaut.
const { form } = measurementRequestCopyFor("en");

function bloc(html: string): string {
  return /<nav[^>]*data-form-state="unavailable-next"[\s\S]*?<\/nav>/.exec(html)?.[0] ?? "";
}

describe("A. la phrase ajoutée ne promet rien", () => {
  test("aucune des formulations interdites ne s'y trouve", () => {
    const texte = form.unavailableNextTitle.toLowerCase();
    for (const interdite of FORBIDDEN_CONVERSION_PHRASES) {
      expect(texte, `« ${interdite} » dans la phrase de navigation`).not.toContain(interdite);
    }
  });

  test("et elle ne parle ni de demande, ni de réponse, ni de délai", () => {
    // La liste ci-dessus interdit des PROMESSES. Celle-ci interdit le registre : une phrase de
    // navigation qui se mettrait à parler de la demande ferait croire à un suivi. C'est la leçon
    // de « Request received. » — un constat faux n'est pas une promesse interdite.
    const texte = form.unavailableNextTitle.toLowerCase();
    for (const mot of ["request", "reply", "respond", "contact", "soon", "later", "wait"]) {
      expect(texte, `« ${mot} » déplace la phrase hors du registre de la navigation`).not.toContain(mot);
    }
  });
});

describe("B. les destinations sont celles de l'en-tête, pas d'autres", () => {
  test("la table est la SEULE déclaration, et Insights n'y figure qu'avec un article publié", () => {
    const d = destinationsPubliques("en");
    expect(d.map((x) => x.href)).toEqual([
      "/pricing",
      ...(insightsMontrable() ? ["/insights"] : []),
      "/methodology/authority-presence",
      "/faq",
    ]);
  });

  test("et aucune n'est l'entrée produit — elle est gouvernée, pas inconditionnelle", () => {
    // Mettre l'entrée produit dans cette table la rendrait TOUJOURS, en court-circuitant les trois
    // conditions de `decideProductEntry`. Ce cas l'interdit.
    for (const d of destinationsPubliques("en")) {
      expect(d.href, "une entrée produit s'est glissée dans les destinations publiques").not.toContain("auth/start");
    }
  });
});

describe("C. ce que la page SERT, en mode indisponible", () => {
  const html = existsSync(PAGE) ? readFileSync(PAGE, "utf8") : "";
  const indisponible = html.includes('data-form-state="unavailable"');

  test.skipIf(!existsSync(PAGE))("l'instrument : l'état de la page est déterminable", () => {
    expect(html.length, "la page n'est plus exportée").toBeGreaterThan(0);
    expect(
      indisponible || html.includes(form.submitLabel),
      "la page ne porte ni le marqueur d'indisponibilité ni le bouton d'envoi",
    ).toBe(true);
  });

  test.skipIf(!existsSync(PAGE))("formulaire fermé → le CORPS propose toutes les destinations", () => {
    if (!indisponible) return;
    const b = bloc(html);
    expect(b, "le bloc de destinations n'est pas servi alors que le formulaire est fermé").not.toBe("");
    for (const d of destinationsPubliques("en")) {
      expect(b, `destination manquante : ${d.href}`).toContain(`href="${d.href}"`);
    }
  });

  test.skipIf(!existsSync(PAGE))("formulaire ouvert → aucun bloc de repli", () => {
    // La symétrie qui manquait à la page de confirmation : un repli servi alors que le formulaire
    // fonctionne proposerait de lire au lieu d'agir.
    if (indisponible) return;
    expect(bloc(html), "un bloc de repli est servi alors que le formulaire est ouvert").toBe("");
  });
});

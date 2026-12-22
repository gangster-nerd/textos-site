/**
 * LE PARCOURS DE DEMANDE DE MESURE NE SERT PAS DEUX ÉTATS CONTRADICTOIRES.
 *
 * LE DÉFAUT, mesuré le 20/12/2026 sur l'export de production (`pnpm build`, mode de conversion par
 * défaut) :
 *
 *   /request-measurement            « This form is not accepting submissions yet.
 *                                     No request can be recorded at this time. »
 *   /request-measurement/received   <title>Request received.</title>   <h1>Request received.</h1>
 *
 * Le même export sert les deux. La page de formulaire branchait sur `conversionConfig.isOff` ; la
 * page de confirmation ne branchait sur rien, et affirmait donc une réception que la configuration
 * du build rend IMPOSSIBLE — en mode `off` il n'y a pas d'endpoint, et le formulaire n'est pas même
 * rendu. L'URL est atteignable : `/privacy` lie le parcours, et `noindex` n'empêche personne
 * d'ouvrir un lien.
 *
 * POURQUOI LE BANC EXISTANT NE L'ATTRAPAIT PAS, et c'est la partie intéressante.
 * `FORBIDDEN_CONVERSION_PHRASES` interdit douze formulations — « automatically », « within 24 »,
 * « you will receive », « we will deliver ». Toutes PROMETTENT. « Request received. » ne promet
 * rien : elle CONSTATE, au passé. Une liste de promesses interdites ne voit pas un constat faux, et
 * il n'y avait aucune garde pour celui-là.
 *
 * CE QUE CE BANC VÉRIFIE, et pourquoi il ne dépend d'aucun mode. Il lit l'EXPORT, détermine dans
 * quel état la page de formulaire est servie, et exige que la page de confirmation soit dans le
 * MÊME état. Il vaut donc en `off`, en `demo` et en `live` sans être réécrit, et il rougit dans
 * celui des trois où les deux pages se contredisent.
 *
 * ÉPREUVE DE RETRAIT, mesurée : le branchement retiré de
 * `app/(en)/request-measurement/received/page.tsx`, export reconstruit → ce banc nomme la
 * contradiction. Voir le message de commit pour le relevé.
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "vitest";

import { measurementRequestCopyFor } from "@/lib/conversion/measurement-request-copy";

const RACINE = path.join(process.cwd(), "out");
const FORMULAIRE = path.join(RACINE, "request-measurement.html");
const CONFIRMATION = path.join(RACINE, "request-measurement", "received.html");

// Ce banc compare la copy au HTML RÉELLEMENT SERVI, et les deux routes comparées vivent dans
// `app/(en)/`. Il lit donc la projection ANGLAISE — pas par défaut, mais parce que c'est la
// langue des pages qu'il ouvre. Le jour où une route française existe, ce banc la comparera à
// `measurementRequestCopyFor("fr")`, et l'écrire ainsi rend ce jour-là lisible.
const { form, confirmation } = measurementRequestCopyFor("en");

function lire(fichier: string): string {
  return readFileSync(fichier, "utf8");
}

describe("A. l'instrument, avant ce qu'il mesure", () => {
  test("les deux pages du parcours sont exportées — sinon ce banc ne mesure rien", () => {
    expect(existsSync(FORMULAIRE), "out/request-measurement.html").toBe(true);
    expect(existsSync(CONFIRMATION), "out/request-measurement/received.html").toBe(true);
  });

  test("l'état servi de la page de formulaire est DÉTERMINABLE — pas « ni l'un ni l'autre »", () => {
    // Sans ce cas, une page qui ne porterait aucun des deux marqueurs rendrait le banc muet : il
    // n'aurait rien à comparer et passerait au vert. C'est la forme de faute qui a coûté le plus
    // cher ce mois-ci — une garde qui ne garde rien parce que son sujet a changé de forme.
    const html = lire(FORMULAIRE);
    const indisponible = html.includes('data-form-state="unavailable"');
    const actif = html.includes(form.submitLabel);
    expect(
      [indisponible, actif].filter(Boolean).length,
      "la page de formulaire ne porte ni le marqueur d'indisponibilité ni le bouton d'envoi",
    ).toBe(1);
  });
});

describe("B. les deux pages du parcours sont dans le même état", () => {
  test("une confirmation n'affirme une réception que si une demande a PU être reçue", () => {
    const formulaire = lire(FORMULAIRE);
    const recue = lire(CONFIRMATION);
    const soumissionsFermees = formulaire.includes('data-form-state="unavailable"');

    if (soumissionsFermees) {
      // Le formulaire est servi fermé : rien n'a pu être reçu, donc rien ne peut l'affirmer.
      expect(
        recue.includes(confirmation.title),
        "le formulaire est servi fermé, et la confirmation affirme pourtant une réception",
      ).toBe(false);
      expect(
        recue.includes(confirmation.body),
        "le formulaire est servi fermé, et la confirmation décrit pourtant une demande enregistrée",
      ).toBe(false);
      expect(
        recue.includes(form.unavailableMessage),
        "la confirmation devrait servir la même indisponibilité que le formulaire",
      ).toBe(true);
    } else {
      // Le formulaire est servi actif : la confirmation est celle d'un parcours réel.
      expect(
        recue.includes(confirmation.title),
        "le formulaire est servi actif, et la confirmation ne confirme plus rien",
      ).toBe(true);
    }
  });

  test("le titre du document suit le même état que le corps", () => {
    // Le `<title>` est ce que lisent un onglet, un signet et un partage. Il a porté « Request
    // received. » pendant que le corps de la page voisine disait qu'aucune demande ne pouvait
    // l'être : une contradiction visible avant même d'ouvrir la page.
    const titre = /<title>([^<]*)<\/title>/.exec(lire(CONFIRMATION))?.[1] ?? "";
    const soumissionsFermees = lire(FORMULAIRE).includes('data-form-state="unavailable"');
    if (soumissionsFermees) {
      expect(titre, "le titre de la confirmation affirme une réception impossible").not.toContain(
        confirmation.title,
      );
    } else {
      expect(titre, "le titre de la confirmation ne confirme plus rien").toContain(confirmation.title);
    }
  });
});

import { describe, expect, it } from "vitest";

import { PRODUCT_SIGN_IN_LABEL } from "@/lib/conversion/product-entry";
import { ACCES_COPY } from "@/lib/i18n/acces-copy";

// Un visiteur sans compte lisait « Se connecter » et « accès pas encore ouvert » comme une contradiction
// (10-P, 28/12/2026). La phrase nomme le bouton, dit à qui il s'adresse, et ce que peuvent faire les autres.
describe("l'accès : se connecter n'est pas s'inscrire", () => {
  it.each(["fr", "en"] as const)("%s : la phrase nomme le bouton et renvoie à la demande d'accès", (l) => {
    const phrase = ACCES_COPY[l].accesSurDemande;
    expect(phrase).toContain(PRODUCT_SIGN_IN_LABEL[l]);
    expect(phrase).toMatch(l === "fr" ? /déjà un compte/ : /Already have an account/);
    expect(phrase).toMatch(l === "fr" ? /vous pouvez demander un accès/ : /you can request access/);
  });
});

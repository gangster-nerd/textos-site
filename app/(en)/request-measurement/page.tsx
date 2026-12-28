import type { Metadata } from "next";
import Link from "next/link";

import { destinationsPubliques } from "@/lib/i18n/destinations-publiques";

import { AccesSurDemande } from "@/components/conversion/AccesSurDemande";
import { DemoDisclosure } from "@/components/conversion/DemoDisclosure";
import { MeasurementRequestForm } from "@/components/conversion/MeasurementRequestForm";
import { accessOnRequest } from "@/lib/conversion/product-entry-context";
import { conversionConfig } from "@/lib/conversion/conversion-config";
import {
  MEASUREMENT_REQUEST_COPY_VERSION,
  measurementRequestCopyFor,
} from "@/lib/conversion/measurement-request-copy";

// Destination du CTA `measurement_request`. Page STATIQUE gouvernée : la copy vient du registre
// fermé, jamais du Markdown ni du sous-traitant. Le prestataire ne fournit que l'endpoint de
// réception — il ne possède pas le parcours éditorial.
//
// La page est IDENTIQUE en démo et en production, au bandeau de démonstration près.
export const dynamic = "force-static";

// La langue de CETTE route. Elle vit dans `app/(en)/`, donc elle est anglaise — et elle est
// écrite ICI, une seule fois, plutôt que lue à chaque champ. Le jour où une route française de
// demande de mesure existe, elle passera "fr" à la même fonction et rien d'autre ne bougera.
const LOCALE = "en" as const;
const { form } = measurementRequestCopyFor(LOCALE);

export const metadata: Metadata = {
  title: form.title,
  description: form.intro,
  robots: { index: false, follow: false },
};

export default function RequestMeasurementPage() {
  const surDemande = conversionConfig.isOff && accessOnRequest();
  return (
    <main>
      <article>
        <h1>{form.title}</h1>
        {/* Sans formulaire, l'intro qui demande de « fournir le contexte » n'a rien à introduire. */}
        {surDemande ? null : <p>{form.intro}</p>}

        <DemoDisclosure locale={LOCALE} />

        {conversionConfig.isOff ? (
          // Mode `off` : aucun formulaire actif. Pas de bouton grisé, pas de promesse différée.
          //
          // ET LA PORTE MÈNE QUELQUE PART — `ACQ10-05`. Jusqu'au 21/12 le corps s'arrêtait sur la
          // phrase d'indisponibilité : un visiteur sans compte lisait « rien ne peut être
          // enregistré » et la page ne lui répondait rien d'autre. Les destinations proposées ne
          // sont pas inventées : ce sont celles que l'en-tête porte déjà, prises à la même table.
          //
          // LA SECONDE MOITIÉ, « il n'y a personne au bout » : l'adresse du contrat est publiée depuis le
          // 23/12, dans le pied de page et les CGV. La page la donne là où le visiteur en a besoin.
          <>
            {surDemande ? (
              <div data-form-state="unavailable">
                <AccesSurDemande locale={LOCALE} />
              </div>
            ) : (
              <p role="status" data-form-state="unavailable">
                {form.unavailableMessage}
              </p>
            )}
            <nav aria-label={form.unavailableNextTitle} data-form-state="unavailable-next">
              <p>{form.unavailableNextTitle}</p>
              <ul>
                {destinationsPubliques("en").map((d) => (
                  <li key={d.href}>
                    <Link href={d.href} hrefLang={d.hrefLang}>
                      {d.libelle}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </>
        ) : (
          <MeasurementRequestForm
            mode={conversionConfig.mode}
            endpoint={conversionConfig.formEndpoint}
            copy={form}
            copyVersion={MEASUREMENT_REQUEST_COPY_VERSION}
          />
        )}
      </article>
    </main>
  );
}

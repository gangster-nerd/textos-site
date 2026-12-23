import type { Metadata } from "next";

import { DemoSubmissionNotice } from "@/components/conversion/DemoSubmissionNotice";
import { conversionConfig } from "@/lib/conversion/conversion-config";
import { measurementRequestCopyFor } from "@/lib/conversion/measurement-request-copy";

// Confirmation GOUVERNÉE, dans ce repo — pas un écran de succès configurable chez le fournisseur.
// C'est le point où une copy non gouvernée promettrait ce que le produit refuse : acceptation,
// délai, réponse systématique, mesure automatique, livraison.
//
// En production, seule la mention « Demo submission simulated » disparaît. Le corps est identique.
// Le mode vient du BUILD, jamais de `?mode=` — un paramètre d'URL ne décide d'aucune copy.
export const dynamic = "force-static";

const LOCALE = "en" as const;
const { confirmation, form } = measurementRequestCopyFor(LOCALE);

// ─── LA CONFIRMATION ÉTAIT AVEUGLE AU MODE, et l'export servait une contradiction ───────────────
//
// Mesuré le 20/12/2026 sur l'export de production, mode `off` :
//
//   /request-measurement            « This form is not accepting submissions yet.
//                                     No request can be recorded at this time. »
//   /request-measurement/received   <title>Request received.</title>  <h1>Request received.</h1>
//
// Les deux pages sont servies par le MÊME export. La page de formulaire branche sur `isOff` ; la
// confirmation ne branchait sur rien. Un visiteur qui ouvre l'URL — elle est atteignable, `/privacy`
// lie le parcours, et `noindex` n'empêche personne d'ouvrir un lien — lit l'affirmation qu'une
// demande a été reçue, alors qu'aucune n'a PU l'être : en mode `off` il n'y a pas d'endpoint, et le
// formulaire n'est pas même rendu.
//
// Ce n'est pas un faux titre sur une page vide : c'est une affirmation de fait, au passé, sur un
// événement que la configuration du build rend impossible. Le banc de conversion interdisait déjà
// douze formulations qui promettraient trop — « automatically », « within 24 », « you will
// receive » — et aucune ne couvrait celle-là, parce qu'elle ne promet rien : elle CONSTATE.
//
// CE QUI CHANGE, et volontairement sans écrire la moindre copy nouvelle : en mode `off`, la page
// rend le titre du formulaire et son message d'indisponibilité, deux chaînes DÉJÀ gouvernées et
// déjà servies sur la page voisine. Aucune phrase inédite n'entre dans la copy publique par ce
// correctif — un correctif ne doit pas être une occasion d'écrire.
//
// CE QUI NE CHANGE PAS : en `demo` et en `live`, la confirmation est exactement celle d'avant. Un
// parcours réel aboutit toujours à « Request received. », parce que là une demande a réellement été
// reçue.
const titre = conversionConfig.isOff ? form.title : confirmation.title;

export const metadata: Metadata = {
  title: titre,
  robots: { index: false, follow: false },
};

export default function RequestReceivedPage() {
  if (conversionConfig.isOff) {
    return (
      <main>
        <article>
          <h1>{form.title}</h1>
          <p role="status" data-form-state="unavailable">
            {form.unavailableMessage}
          </p>
        </article>
      </main>
    );
  }
  return (
    <main>
      <article>
        <h1>{confirmation.title}</h1>
        <DemoSubmissionNotice locale={LOCALE} />
        <p data-confirmation-body>{confirmation.body}</p>
      </article>
    </main>
  );
}

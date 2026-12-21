import type { Metadata } from "next";
import Link from "next/link";

// Index des documents légaux. Il ne liste QUE les documents réellement servis par ce site : une
// page qui annoncerait un document absent serait un mensonge par omission, le même défaut que la
// page de confidentialité évite déjà en admettant son propre défaut de configuration.
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Documents légaux",
  description: "Documents légaux applicables au service TextOS.",
  robots: { index: false, follow: false },
};

export default function LegalIndexPage() {
  return (
    <main>
      <article>
        <h1>Documents légaux</h1>

        <ul>
          <li>
            <Link href="/legal/cgv">Conditions générales de vente et d&apos;utilisation</Link> — version 2.0, en vigueur le 21
            novembre 2026
          </li>
          <li>
            <Link href="/legal/offres-et-tarifs">Annexe « Offres et tarifs »</Link> — version 1.0, en vigueur le 21 novembre
            2026. Document visé à l&apos;article 2.1 (iv) des conditions générales : il décrit le contenu exact de chaque
            offre, et seul ce qui y figure est dû.
          </li>
          <li>
            {/* CE DOCUMENT EST ANGLAIS, ET L'INDEX FRANÇAIS LE DISAIT EN FRANÇAIS SANS LE DIRE.
                Mesuré le 21/12/2026 sur l'export : `/privacy` sert `<html lang="en">` et un titre
                « Privacy ». Cet index, lui, est `lang="fr"` et annonçait « Politique de
                confidentialité » SANS marqueur de langue — le seul lien du site vers une
                destination étrangère qui ne la déclarait pas. L'en-tête marque `/insights` et
                `/faq` en `lang="en"` ; le pied anglais marque `/legal` et l'annexe en `lang="fr"` ;
                le pied de CETTE page marque déjà `/privacy` en `lang="en"`. L'index était la seule
                exception, et c'est la pire : un lecteur francophone y cliquait un intitulé français
                pour atterrir sur un document anglais, sans avertissement.

                La correction suit la pratique établie du dépôt, elle n'en invente aucune : on porte
                le titre PROPRE du document et on déclare sa langue. Aucune copie nouvelle — c'est
                exactement ce que le pied de page fait déjà deux lignes plus bas.

                CE QU'ELLE NE FAIT PAS : traduire la politique. Il n'existe aucune version
                française, et en écrire une serait de la rédaction contractuelle. */}
            <Link href="/privacy" lang="en">
              Privacy
            </Link>{" "}
            — en anglais
          </li>
        </ul>

        <p>
          Le contrat de sous-traitance (DPA) et la liste des sous-traitants sont remis sur demande à l&apos;adresse de contact
          indiquée dans les conditions générales. Ils ne sont pas publiés sur ce site.
        </p>
      </article>
    </main>
  );
}

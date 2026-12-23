import { LocaleSwitcher } from "@/components/site/LocaleSwitcher";
import { ProductEntryCta } from "@/components/conversion/ProductEntryCta";
import { ModalitesSurface } from "@/components/site/ModalitesSurface";
import { MODALITES_COPY } from "@/lib/i18n/modalites-copy";
import type { ProductEntryDecision } from "@/lib/conversion/product-entry";
import {
  OFFRES,
  OFFRES_PAYANTES,
  OPTION_CLIENT_SUPPLEMENTAIRE,
  RECHARGES,
  prixAnnuel,
} from "@/lib/config/tarifs";
import type { ContentLocale } from "@/lib/i18n/locales";
import type { TarifsCopy } from "@/lib/i18n/tarifs-copy";

// LA SURFACE DES TARIFS, une seule fois pour les deux langues.
//
// Pourquoi cette page existe : MESURÉ le 13/12/2026 sur la production servie, les prix
// n'existaient que sur UNE page — l'annexe contractuelle `/legal/offres-et-tarifs` — et c'était
// l'unique chemin depuis les deux accueils. Les prix étaient donc trouvables, mais seulement À
// TRAVERS un contrat. Un acheteur anglophone, dont l'accueil fait le double du français en
// contenu, n'avait pour route vers un prix qu'un document français.
//
// CE QUE CETTE PAGE N'AVAIT PAS, ET POURQUOI ÇA CHANGE LE 20/12/2026.
//
// Elle ne portait aucun bouton, aucun formulaire, aucun lien de souscription, et c'était mesuré :
// `/request-measurement` déclare lui-même « This form is not accepting submissions yet. No request
// can be recorded at this time. », porte zéro `<form>` et zéro champ, et n'est lié que depuis
// `/privacy`. REMESURÉ LE 20/12 : c'est toujours vrai, au caractère près. Il n'y a donc toujours
// aucune souscription à ouvrir, et un bouton vers un parcours qui ne peut pas aboutir reste pire
// que pas de bouton — c'est aussi ce qu'interdit `ACQ10-05` : « supprimer toute simulation
// présentée comme une demande opérationnelle ».
//
// CE QUI EST AJOUTÉ N'EST DONC PAS UN BOUTON D'ACHAT : c'est l'ENTRÉE PRODUIT, la même porte que
// les deux accueils, reçue déjà décidée. Décision de Marc du 20/12 — `ACQ10-07` : « chemin
// effectif vers l'essai », dont mon volet est la porte depuis les tarifs. Six profils sur six
// avaient relevé que cette page porte les prix et AUCUNE action.
//
// ELLE NE REND RIEN AUJOURD'HUI, ET C'EST LE COMPORTEMENT JUSTE. `decideProductEntry` exige trois
// conditions ; `selfServeCtaGate` refuse par `self_serve_not_published` sur le manifeste épinglé
// par `main`. La page sert donc toujours zéro `<button>`. Ce lot ne fabrique pas une porte : il
// fait en sorte qu'il y en ait une LE JOUR OÙ le produit s'ouvre, au lieu que cette page soit
// encore la seule sans entrée ce jour-là.
//
// CE QU'IL NE FAIT PAS, ET QUI EST `ACQ10-02` : porter l'offre, le montant, la périodicité et la
// devise jusqu'à un checkout. Le contrat de passage actuel (`entry-handoff@1`) ne transporte
// qu'une intention fermée et son attribution ; l'étendre est une décision de contrat entre deux
// dépôts, pas une modification de cette page. Un bouton « Choisir cette offre » qui perdrait
// l'offre en chemin serait exactement la simulation qu'`ACQ10-05` interdit.
//
// Les montants viennent de `lib/config/tarifs.ts`, seule donnée de prix du dépôt, et
// `tests/tarifs-une-seule-source.test.ts` rougit si elle diverge de l'annexe. L'autorité de
// référence reste le catalogue codé du produit (`AGENTS.md` F4) : une divergence avec lui est un
// défaut à signaler, pas à réconcilier ici.

function euros(montant: number): string {
  // Espace insécable avant le symbole, comme l'annexe : « 89 € », jamais coupé en fin de ligne.
  return `${montant.toLocaleString("fr-FR")} €`;
}

export function TarifsSurface({
  copy,
  locale,
  currentUrl,
  productEntry,
  hrefAnnexe = "/legal/offres-et-tarifs",
}: {
  copy: TarifsCopy;
  locale: ContentLocale;
  /** L'URL servie de CETTE page, telle que `LOCALISED_DOCUMENTS` la déclare. */
  currentUrl: string;
  /** Décision déjà PRISE par `productEntryForHomepage` : la page ne la prend pas. */
  productEntry: ProductEntryDecision;
  hrefAnnexe?: string;
}) {
  return (
    <main>
      <article>
        {/*
          LE SÉLECTEUR, parce que la paire est déclarée depuis le 13/12/2026.
          Il ne rend RIEN si `currentUrl` n'a pas de contrepartie dans la table — donc il ne peut
          pas proposer un lien mort, et c'est la table qui décide, pas cette page.
        */}
        <LocaleSwitcher locale={locale} currentUrl={currentUrl} />
        <h1>{copy.titre}</h1>

        <p className="lede">{copy.etatDuProduit}</p>
        {/*
          `commentProceder` vaut `null` quand aucune phrase n'est déjà servie dans cette langue.
          Le paragraphe n'est alors pas rendu du tout — plutôt qu'un texte de remplacement, qui
          serait servi à un client. Voir `lib/i18n/tarifs-copy.ts`.
        */}
        {copy.commentProceder ? <p>{copy.commentProceder}</p> : null}

        <table>
          <thead>
            <tr>
              <th scope="col">{copy.enTeteOffre}</th>
              <th scope="col">{copy.enTeteMensuel}</th>
              <th scope="col">{copy.enTeteAnnuel}</th>
              {/*
                POURQUOI CETTE COLONNE, ET POURQUOI ELLE SEULE.

                Mesuré le 21/12/2026 : cette page vendait Essentiel et Agence sans qu'aucune ligne
                de quota ne les concerne. La table des modalités, juste en dessous, ne couvre que
                Découverte, Essai Pro et Pro — sa source produit épinglée ne porte que ces trois
                genres. Un acheteur de huit entreprises voyait donc Agence à 690 €, une option
                « client supplémentaire » à 49 € réservée à Agence, et ne pouvait savoir NULLE PART
                sur cette page combien d'espaces Agence comprend.

                La donnée existait déjà ici : `OFFRES` porte les quotas des QUATRE offres, et
                `tests/tarifs-une-seule-source.test.ts` les vérifie contre l'annexe servie. Elle
                n'était simplement pas rendue.

                LES DEUX AUTRES QUOTAS NE SONT PAS RENDUS, délibérément : `suiviParMois` et
                `contenusLivres` sont des chaînes FRANÇAISES (« 2 000 unités », « 5 par mois »).
                Les servir sur `/pricing` y mettrait du français non traduit, dans une page dont
                toute la copie est anglaise ; les traduire écrirait une expression commerciale
                anglaise sans source vérifiée, l'annexe qui fait foi étant française.
                `espacesDeMesure` échappe au problème : c'est un nombre nu.

                L'ÉTIQUETTE N'EST PAS REDÉCLARÉE — elle vient de `MODALITES_COPY`, qui la porte
                déjà dans les deux langues. Deux copies qu'aucun test ne compare sont exactement
                ce que ce dépôt corrige ailleurs.
              */}
              <th scope="col">{MODALITES_COPY[locale].compteurs.workspaces}</th>
            </tr>
          </thead>
          <tbody>
            {OFFRES.map((offre) => {
              const annuel = prixAnnuel(offre);
              return (
                <tr key={offre.nom}>
                  <th scope="row">{offre.nom}</th>
                  <td>{offre.prixMensuel === null ? copy.gratuit : euros(offre.prixMensuel)}</td>
                  <td>{annuel === null ? copy.sansObjet : euros(annuel)}</td>
                  <td>{offre.espacesDeMesure}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <h2>{copy.titreOptions}</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">{copy.enTeteOffre}</th>
              <th scope="col">{copy.enTetePrix}</th>
              <th scope="col">{copy.reserveA}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">{OPTION_CLIENT_SUPPLEMENTAIRE.nom}</th>
              <td>
                {euros(OPTION_CLIENT_SUPPLEMENTAIRE.prixMensuel)} {copy.parMois} ·{" "}
                {euros(OPTION_CLIENT_SUPPLEMENTAIRE.prixAnnuel)} {copy.parAn}
              </td>
              <td>{OPTION_CLIENT_SUPPLEMENTAIRE.reserveA}</td>
            </tr>
          </tbody>
        </table>

        <h2>{copy.titreRecharges}</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">{copy.enTeteOffre}</th>
              <th scope="col">{copy.enTeteContenu}</th>
              <th scope="col">{copy.enTetePrix}</th>
              <th scope="col">{copy.enTeteValidite}</th>
              {/*
                LA RESTRICTION ÉTAIT DITE POUR UNE OPTION ET TUE POUR LES TROIS RECHARGES.

                L'annexe §5 écrit : « Les recharges sont réservées aux offres payantes. Elles ne
                sont pas proposées à l'offre Découverte. » Ce tableau ne le disait nulle part, et
                un prospect sur Découverte y lisait un prix qu'il ne peut pas payer.

                `copy.reserveA` N'EST PAS NOUVEAU : c'est l'en-tête que le tableau des options
                porte déjà, douze lignes plus haut, pour dire que le client supplémentaire est
                réservé à Agence. La page avait donc le vocabulaire et ne s'en servait que pour
                une ligne sur quatre.
              */}
              <th scope="col">{copy.reserveA}</th>
            </tr>
          </thead>
          <tbody>
            {RECHARGES.map((r) => (
              <tr key={r.nom}>
                <th scope="row">{r.nom}</th>
                {/*
                  LA PAGE ANGLAISE SERVAIT DU FRANÇAIS ICI. Mesuré le 22/12/2026 sur l'export :
                  « 1 000 unités de suivi », « 5 contenus livrés », « 12 mois » étaient servis tels
                  quels à un acheteur anglophone, dans un tableau dont tous les en-têtes sont
                  anglais.

                  RIEN N'EST INVENTÉ. L'étiquette vient de `MODALITES_COPY[locale].compteurs`, qui
                  porte déjà « Tracking units » et « Delivered contents » — la même table dont la
                  colonne des espaces a été prise hier. La quantité et la durée viennent de la
                  décomposition de `RECHARGES`, dont un banc vérifie l'accord avec la chaîne
                  française.

                  LE FRANÇAIS NE BOUGE PAS, et c'est délibéré : `contenu` et `validite` sont les
                  mots de l'annexe CONTRACTUELLE, verbatim (§ 5). Les composer ferait dépendre le
                  texte français d'un format, alors qu'il doit rester ce que le contrat dit.

                  LE NOM DE LA RECHARGE RESTE FRANÇAIS dans les deux langues : « Suivi »,
                  « Contenus », « Pack Conquête » sont les noms que le CATALOGUE PRODUIT leur
                  donne. Les traduire ferait voir à l'acheteur un nom sur la vitrine et un autre
                  dans l'application — une divergence avec l'autorité, pas une correction.
                */}
                <td>
                  {locale === "fr"
                    ? r.contenu
                    : `${r.quantite.toLocaleString("en-US")} ${MODALITES_COPY.en.compteurs[r.compteur].toLowerCase()}`}
                </td>
                <td>{euros(r.prix)}</td>
                <td>{locale === "fr" ? r.validite : `${r.validiteMois} months`}</td>
                {/*
                  LES NOMS D'OFFRES, PAS « offres payantes ». La colonne voisine dit « Agence »
                  pour l'option ; dire ici « offres payantes » obligerait le lecteur à retourner
                  au premier tableau pour savoir lesquelles. Et ces noms restent français dans les
                  deux langues, comme partout : ce sont ceux de l'annexe, qui engage.

                  La liste est DÉRIVÉE du prix, pas écrite : le jour où une offre payante
                  s'ajoute, cette colonne la nomme sans qu'on y revienne.
                */}
                <td>{OFFRES_PAYANTES.join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="data-label">{copy.horsTaxes}</p>
        <p>
          <a href={hrefAnnexe} lang="fr">
            {copy.lienAnnexe}
          </a>
        </p>

        {/* LES MODALITÉS VIENNENT AVANT L'ENTRÉE PRODUIT, et c'est tout le sens de
            `MODALITES` : « intelligibles AVANT engagement », « accessible avant
            consommation ». Les mettre après le bouton d'entrée les mettrait après la
            décision qu'elles éclairent. */}
        <ModalitesSurface locale={locale} />

        {/* L'entrée produit vient APRÈS les prix, l'annexe et les modalités : on ne propose
            pas d'entrer avant d'avoir dit ce que ça coûte, où est le contrat et ce qui est
            compris. `none` ne rend rien. */}
        <ProductEntryCta decision={productEntry} locale={locale} />
      </article>
    </main>
  );
}

import type { ReactNode } from "react";

import { AccesSurDemande } from "@/components/conversion/AccesSurDemande";
import { AvantDeSouscrire } from "@/components/site/AvantDeSouscrire";
import { OffresCompteExistant } from "@/components/conversion/OffresCompteExistant";
import { LocaleSwitcher } from "@/components/site/LocaleSwitcher";
import { ProductEntryCta } from "@/components/conversion/ProductEntryCta";
import { ModalitesSurface } from "@/components/site/ModalitesSurface";
import { MODALITES_COPY } from "@/lib/i18n/modalites-copy";
import type { ProductEntryDecision } from "@/lib/conversion/product-entry";
import type { Offre } from "@/lib/config/tarifs";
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

/**
 * LES TROIS LIGNES QUE SEUL LE FRANÇAIS PEUT SERVIR — celles dont la valeur est de la prose.
 *
 * L'ordre est celui du tableau §1 de l'annexe, qui est aussi celui de `ORDRE_COMPTEURS` pour les
 * deux premières. Ajouter une ligne ici ne suffit pas : `tests/tarifs-une-seule-source.test.ts`
 * exige que son champ soit ancré à SA cellule de l'annexe.
 */
const LIGNES_COMPARATIF = [
  { cle: "suivi", lire: (o: Offre) => o.suiviParMois },
  { cle: "contenus", lire: (o: Offre) => o.contenusLivres },
  { cle: "reobservation", lire: (o: Offre) => o.reobservation },
] as const;

/**
 * LES ÉTIQUETTES, ET D'OÙ ELLES VIENNENT.
 *
 * Les deux premières ne sont pas réécrites : `MODALITES_COPY` les porte déjà, et deux copies
 * qu'aucun test ne compare sont la faute que ce dépôt corrige ailleurs.
 *
 * « Réobservation planifiée » n'est pas un compteur du catalogue produit — `MODALITES_COPY` ne
 * peut donc pas la porter. Elle est reprise VERBATIM du libellé de ligne de l'annexe, que
 * `tests/tarifs-comparatif-francais.test.ts` vérifie mot pour mot : elle n'est pas de la copie
 * écrite ici, c'est le mot du document qui engage.
 */
const LIBELLES_COMPARATIF_FR: Record<(typeof LIGNES_COMPARATIF)[number]["cle"], string> = {
  suivi: MODALITES_COPY.fr.compteurs.tracking_units,
  contenus: MODALITES_COPY.fr.compteurs.delivered_contents,
  reobservation: "Réobservation planifiée",
};

/**
 * NOM ACCESSIBLE de la zone défilante, par langue.
 *
 * Ces deux chaînes vivent ICI et non dans `tarifs-copy` parce qu'elles nomment un MÉCANISME de la
 * page — une zone qui défile — et non une donnée commerciale : aucun prix, aucun droit, aucune
 * ligne d'offre n'est touché.
 */
const NOM_ZONE_DEFILANTE: Readonly<Record<ContentLocale, string>> = {
  fr: "Tableau défilant horizontalement",
  en: "Horizontally scrollable table",
};

/**
 * MESURÉ le 27/12/2026 sur la production servie (`textos-site.vercel.app`, `1f5583d3f188`) : à
 * 390 px, `/tarifs` rendait une page de 611 px de large et `/pricing` 471 px — c'est LA PAGE qui
 * défilait, parce qu'aucun des neuf tableaux n'avait de conteneur. Un acheteur au téléphone ne
 * pouvait pas comparer les offres sans faire glisser tout le document.
 *
 * `role="region"` + `tabIndex={0}` + `aria-label` : une zone défilante doit être atteignable au
 * clavier (WCAG 2.1.1) et porter un nom (4.1.2). Sans `tabIndex`, la zone défile à la souris et
 * reste inatteignable autrement — une correction qui en créerait une autre.
 */
function ZoneDefilante({ locale, children }: { locale: ContentLocale; children: ReactNode }) {
  return (
    <div className="table-scroll" role="region" tabIndex={0} aria-label={NOM_ZONE_DEFILANTE[locale]}>
      {children}
    </div>
  );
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

        <ZoneDefilante locale={locale}>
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
              {/*
                LA DEUXIÈME COLONNE NEUTRE, ajoutée le 23/12/2026, et la dernière possible.

                `clesApiActives` passe pour la même raison exacte qu'`espacesDeMesure` : c'est un
                NOMBRE NU. Les trois autres lignes du tableau §1 sont des chaînes françaises, et
                elles sont servies plus bas, en français seulement.

                Elle ferme ici un trou nommé le 21/12 et resté ouvert : un acheteur voyait Agence
                à 690 € sans savoir, sur cette page, combien de clés elle comprend. Les 25 clés de
                l'Agence portent une réserve dans le catalogue produit — « valeurs provisoires,
                absentes du registre » — mais c'est l'ANNEXE qui engage, et elle les publie.
                `tests/tarifs-une-seule-source.test.ts` compare la cellule, pas la prose.
              */}
              <th scope="col">{MODALITES_COPY[locale].compteurs.api_keys}</th>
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
                  <td>{offre.clesApiActives}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </ZoneDefilante>

        {/*
          ─── LE COMPARATIF DES QUATRE OFFRES, EN FRANÇAIS SEULEMENT ─────────────────────────────

          CE QU'IL AJOUTE. Le tableau §1 de l'annexe porte six lignes. Deux sont des nombres nus et
          se servent au-dessus, dans les deux langues (espaces, clés). Les trois autres sont de la
          PROSE FRANÇAISE — « 150 unités », « 1, une seule fois », « une photo tous les 15 jours » —
          et n'étaient servies NULLE PART. Elles le sont ici, verbatim.

          POURQUOI PAS EN ANGLAIS, et ce n'est pas un oubli de traduction. `suiviParMois` et
          `contenusLivres` étaient déjà écartés de la table des prix pour cette raison, écrite
          plus haut : les traduire écrirait une expression commerciale anglaise sans source
          vérifiée, l'annexe qui fait foi étant française. La réobservation est dans le même cas,
          et pire : « une photo tous les 15 jours » n'a AUCUN équivalent anglais dans ce dépôt —
          ni dans `lib/i18n`, ni dans `legal/`.

          CE QUI CHANGE PAR RAPPORT À LA DÉCISION PRÉCÉDENTE. Ce lot-là avait conclu « donc on ne
          les sert pas ». Mais la raison est ANGLAISE, et elle coûtait au lecteur FRANÇAIS un
          tableau incomplet. Servir en français ce qui a une source française cesse de payer ce
          prix-là. `/pricing` garde les colonnes neutres et son lien vers l'annexe, déjà annoncée
          comme française.

          CE QU'IL NE DIT PAS. Rien sur ce qui se passe au-delà d'un quota. L'annexe le dit
          elle-même (§6, « la fonction concernée s'arrête »), et §7 porte le conditionnel qui va
          avec : « LORSQUE le contrôle des quotas est pleinement appliqué ». Une surface qui
          redirait l'un sans l'autre promettrait une limite en vigueur.

          LES INVOCATIONS DE L'API N'Y SONT PAS, et c'est l'annexe qui l'a décidé : « Elle n'est
          pas un compteur commercial et NE FIGURE PAS À CETTE GRILLE. » Un comparatif qui la
          porterait contredirait le document dont il tire ses cinq autres lignes.
        */}
        {locale === "fr" && copy.titreComparatif !== null && copy.enTeteCompteur !== null ? (
          <section>
            <h2>{copy.titreComparatif}</h2>
            <ZoneDefilante locale={locale}>
            <table>
              <thead>
                <tr>
                  <th scope="col">{copy.enTeteCompteur}</th>
                  {OFFRES.map((offre) => (
                    <th scope="col" key={offre.nom}>
                      {offre.nom}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {LIGNES_COMPARATIF.map(({ cle, lire }) => (
                  <tr key={cle}>
                    <th scope="row">{LIBELLES_COMPARATIF_FR[cle]}</th>
                    {OFFRES.map((offre) => (
                      <td key={offre.nom}>{lire(offre)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            </ZoneDefilante>
          </section>
        ) : null}

        <h2>{copy.titreOptions}</h2>
        <ZoneDefilante locale={locale}>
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
        </ZoneDefilante>

        <h2>{copy.titreRecharges}</h2>
        <ZoneDefilante locale={locale}>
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
        </ZoneDefilante>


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
        <ZoneDefilante locale={locale}>
          <ModalitesSurface locale={locale} />
        </ZoneDefilante>

        <AvantDeSouscrire locale={locale} />

        {/* L'entrée produit vient APRÈS les prix, l'annexe et les modalités : on ne propose
            pas d'entrer avant d'avoir dit ce que ça coûte, où est le contrat et ce qui est
            compris. `none` ne rend rien. */}
        <ProductEntryCta decision={productEntry} locale={locale} />
        <AccesSurDemande locale={locale} />
        <OffresCompteExistant locale={locale} />
      </article>
    </main>
  );
}

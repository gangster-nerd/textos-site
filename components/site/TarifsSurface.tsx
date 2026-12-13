import { LocaleSwitcher } from "@/components/site/LocaleSwitcher";
import {
  OFFRES,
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
// CE QUE CETTE PAGE N'A PAS, ET C'EST VOULU : aucun bouton, aucun formulaire, aucun lien de
// souscription. MESURÉ : `/request-measurement` déclare lui-même « This form is not accepting
// submissions yet. No request can be recorded at this time. », porte zéro `<form>` et zéro champ,
// et n'est lié que depuis `/privacy`. Il n'y a donc aucun parcours à ouvrir, et un bouton vers une
// souscription qui ne peut pas aboutir serait pire que pas de bouton.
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
  hrefAnnexe = "/legal/offres-et-tarifs",
}: {
  copy: TarifsCopy;
  locale: ContentLocale;
  /** L'URL servie de CETTE page, telle que `LOCALISED_DOCUMENTS` la déclare. */
  currentUrl: string;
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
            </tr>
          </thead>
          <tbody>
            {RECHARGES.map((r) => (
              <tr key={r.nom}>
                <th scope="row">{r.nom}</th>
                <td>{r.contenu}</td>
                <td>{euros(r.prix)}</td>
                <td>{r.validite}</td>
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
      </article>
    </main>
  );
}

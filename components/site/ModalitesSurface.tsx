import { MODALITES_COPY, ORDRE_COMPTEURS } from "@/lib/i18n/modalites-copy";
import type { ContentLocale } from "@/lib/i18n/locales";
import { OFFRES } from "@/lib/config/tarifs";
import {
  chargerModalites,
  offreDeGenre,
  quota,
  type GenreOffre,
  type Offre,
} from "@/lib/config/modalites-produit";

// L'ÉCRAN DES MODALITÉS — `MODALITES`, §3 et §10 : « rendre les quotas commerciaux intelligibles
// AVANT engagement », « information directement accessible avant consommation ».
//
// IL EST POSÉ SUR LES PAGES DE TARIFS, et pas sur une page à part. « Avant engagement » désigne le
// moment où le visiteur regarde les prix ; une page séparée mettrait l'information un clic plus
// loin que la décision qu'elle éclaire.
//
// AUCUN NOMBRE N'EST ÉCRIT ICI. Tout vient de la projection épinglée du produit, dont la somme est
// vérifiée au chargement. Les libellés viennent de `modalites-copy`, et le vocabulaire français de
// ces libellés est celui de l'annexe contractuelle.
//
// TROIS COLONNES, PAS DEUX. L'essai n'est pas « Pro pendant quatorze jours » : deux de ses cinq
// compteurs sont plafonnés pour toute la durée là où Pro les renouvelle chaque mois. Écrire « Pro
// gratuit pendant 14 jours » créerait l'obligation que le mandat interdit — c'est pour cela que la
// périodicité est rendue À CÔTÉ DE CHAQUE NOMBRE et non en note de bas de tableau : c'est là que
// la confusion se loge.

const ORDRE: readonly GenreOffre[] = ["discovery", "trial", "paid"];

/**
 * Les compteurs à rendre, dans l'ordre de LECTURE déclaré — celui de l'annexe contractuelle.
 *
 * La projection les sérialise par ordre alphabétique d'identifiant anglais, ce qui n'est pas une
 * intention. Tout compteur hors de la liste déclarée est rendu à la fin : une surface qui tairait
 * un quota parce qu'il est nouveau serait pire qu'une surface mal ordonnée.
 */
function compteursDe(offres: readonly Offre[]): readonly string[] {
  const presents = offres.flatMap((o) => o.quotas.map((q) => q.featureId));
  const uniques = [...new Set(presents)];
  const connus = ORDRE_COMPTEURS.filter((id) => uniques.includes(id));
  const inconnus = uniques.filter((id) => !ORDRE_COMPTEURS.includes(id)).sort();
  return [...connus, ...inconnus];
}

function Quantite({ offre, featureId, locale }: { offre: Offre; featureId: string; locale: ContentLocale }) {
  const c = MODALITES_COPY[locale];
  const q = quota(offre, featureId);
  if (q === undefined) return <>{c.sansObjet}</>;
  return (
    <>
      {q.included.toLocaleString(locale === "fr" ? "fr-FR" : "en-GB")}{" "}
      <span className="modalites__regime">{c.regimes[q.regime]}</span>
    </>
  );
}

function Sortie({ offre, locale }: { offre: Offre; locale: ContentLocale }) {
  const c = MODALITES_COPY[locale];
  const gratuite = OFFRES.find((o) => o.prixMensuel === null)?.nom;
  // 27/12/2026 — la projection du produit ne porte pas la sortie de l'offre payante (`null`), mais le
  // CONTRAT si : CGV 11.2, « Le compte revient alors à l'offre gratuite ». On dit cette conséquence, et
  // rien d'autre ; la durée et le moyen restent dans les CGV.
  if (offre.exit === null) return <>{offre.kind === "paid" && gratuite ? c.retombeSur(gratuite) : c.nonEtabli}</>;
  if (offre.exit.kind === "reverts_to" && offre.exit.planId !== undefined) {
    // Le NOM de l'offre, jamais son identifiant technique (« free »).
    return <>{c.retombeSur(offre.exit.planId === "free" && gratuite ? gratuite : offre.exit.planId)}</>;
  }
  return <>{c.sansObjet}</>;
}

export function ModalitesSurface({ locale }: { locale: ContentLocale }) {
  const c = MODALITES_COPY[locale];
  const offres = chargerModalites();
  const colonnes = ORDRE.map((kind) => offreDeGenre(offres, kind)).filter(
    (o): o is Offre => o !== undefined,
  );

  return (
    <section className="modalites" aria-labelledby="modalites-titre" data-modalites>
      <h2 id="modalites-titre">{c.titre}</h2>
      <p className="lede">{c.chapeau}</p>
      <table className="modalites__table">
        <thead>
          <tr>
            <th scope="col">{c.enTeteLigne}</th>
            {colonnes.map((o) => (
              <th scope="col" key={o.kind} data-colonne={o.kind}>
                {c.colonnes[o.kind]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {compteursDe(offres).map((featureId) => (
            <tr key={featureId}>
              <th scope="row">{c.compteurs[featureId] ?? featureId}</th>
              {colonnes.map((o) => (
                <td key={o.kind} data-compteur={featureId} data-colonne={o.kind}>
                  <Quantite offre={o} featureId={featureId} locale={locale} />
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <th scope="row">{c.ligneDuree}</th>
            {colonnes.map((o) => (
              <td key={o.kind} data-ligne="duree" data-colonne={o.kind}>
                {o.durationDays === null ? c.sansObjet : `${o.durationDays} ${c.jours}`}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">{c.ligneCarte}</th>
            {colonnes.map((o) => (
              <td key={o.kind} data-ligne="carte" data-colonne={o.kind}>
                {o.cardRequired ? c.oui : c.non}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">{c.ligneSortie}</th>
            {colonnes.map((o) => (
              <td key={o.kind} data-ligne="sortie" data-colonne={o.kind}>
                <Sortie offre={o} locale={locale} />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </section>
  );
}

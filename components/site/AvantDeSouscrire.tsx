import { OFFRES, prixAnnuel } from "@/lib/config/tarifs";
import type { ContentLocale } from "@/lib/i18n/locales";
import { SOUSCRIPTION_COPY } from "@/lib/i18n/souscription-copy";

/** DÉRIVÉE du catalogue : la moins chère des offres à prix dont les espaces suffisent. Aucun prix écrit ici. */
export function offrePour(entreprises: number) {
  const offre = OFFRES.filter((o) => o.prixMensuel !== null && Number(o.espacesDeMesure) >= entreprises).sort(
    (a, b) => (a.prixMensuel ?? 0) - (b.prixMensuel ?? 0),
  )[0];
  const annuel = offre ? prixAnnuel(offre) : null;
  if (!offre || offre.prixMensuel === null || annuel === null) return null;
  return { offre: offre.nom, espaces: offre.espacesDeMesure, mensuel: offre.prixMensuel, annuel };
}

/** Durée, résiliation, remboursement, puis le coût pour plusieurs entreprises — avant toute entrée produit. */
export function AvantDeSouscrire({ locale }: { locale: ContentLocale }) {
  const c = SOUSCRIPTION_COPY[locale];
  const trois = offrePour(3);
  const huit = offrePour(8);
  return (
    <>
      <section data-before-subscribing>
        <h2>{c.titreAvant}</h2>
        <ul>
          {c.avant.map((p) => (
            <li key={p.texte}>{p.texte}</li>
          ))}
        </ul>
        <p>
          <a href="/legal/cgv" lang="fr" hrefLang="fr">
            <span lang={locale}>{c.lienCgv}</span>
          </a>
        </p>
      </section>
      {trois && huit ? (
        <section data-several-companies>
          <h2>{c.titrePlusieurs}</h2>
          <p>
            {c.trois(trois)} {c.huit(huit)}
          </p>
          <p>{c.quotasPartages}</p>
        </section>
      ) : null}
    </>
  );
}

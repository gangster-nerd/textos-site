import type { ReceptionCtc } from "@/lib/content-surface-engine/site-integration/ctc-review";

/**
 * PANNEAU DE REVUE — ce qu'un relecteur humain doit avoir sous les yeux pour juger ce contenu.
 *
 * ## Il est VISIBLE, et ce n'est pas un détail de présentation
 *
 * Les remarques de la chaîne ne sont pas des échecs : ce sont des jugements de revue, et c'est
 * exactement ce qu'un humain doit arbitrer. Une page qui les replierait derrière un détail
 * demanderait de juger un texte sans les points relevés dessus. Elles sont donc rendues en clair,
 * au-dessus du contenu, sans mécanisme d'ouverture.
 *
 * ## Les deux conditions sont dans la PAGE, pas dans une fiche
 *
 * Une condition qui ne vit que dans un document de chantier n'atteint pas le relecteur. Celles-ci
 * portent sur ce que ce paquet établit et sur ce qu'il n'établit pas ; elles sont donc lisibles là
 * où la décision se prend.
 *
 * ## Deux gardes, et la page n'arbitre pas
 *
 * Le paquet contient deux gardes de qualité éditoriale, à CONTRATS DIFFÉRENTS, qui rendent des
 * verdicts opposés sur le même texte. La page montre les deux et nomme leur différence. Choisir
 * laquelle s'applique est un jugement éditorial, pas un rendu — et masquer celle qui refuse serait
 * exactement le défaut que ce dépôt a corrigé toute la journée : déclarer un succès sans dire sa
 * condition.
 */
export function CtcReviewPanel({ reception }: { reception: ReceptionCtc }) {
  const { gardeDuRecu, gardeSeconde } = reception;
  return (
    <aside className="ctc-review" aria-label="Review context for this draft">
      <h2 className="ctc-review__title">Review context — this draft is not approved</h2>

      {/* CONDITION 1 et CONDITION 2 : lisibles ici, pas seulement dans une fiche de chantier. */}
      <ol className="ctc-review__conditions">
        <li>
          <strong>This is not an API reception.</strong> The chain consumed <em>files</em> at a
          pinned product version
          {reception.versionProduitEpinglee ? " (the pinned version is recorded in the received receipt, not shown here)" : ""}.
          It does <strong>not</strong> establish a REST read of the product as currently deployed.
        </li>
        <li>
          <strong>Human review is pending.</strong> <code>humanReview: {reception.revueHumaine}</code>,
          draft, not indexable. The automatic checks passing is <strong>not</strong> editorial
          approval.
        </li>
      </ol>

      <h3 className="ctc-review__subtitle">
        Review remarks — {gardeDuRecu.remarques.length}, from {gardeDuRecu.version}
        {gardeDuRecu.contrat ? ` (contract: ${gardeDuRecu.contrat})` : ""} — verdict{" "}
        <strong>{gardeDuRecu.verdict}</strong>
      </h3>
      <p className="ctc-review__note">
        These are review judgements, not failures. They are shown because a reviewer should not have
        to judge a text without the points the chain raised about it.
      </p>
      <ul className="ctc-review__remarks">
        {gardeDuRecu.remarques.map((r, i) => (
          <li key={`${r.code}-${i}`}>
            <code>{r.code}</code>
            {r.sujet ? <> · <em>{r.sujet}</em></> : null} — {r.message}
          </li>
        ))}
      </ul>

      {/* La seconde garde. Montrée, jamais arbitrée. */}
      <h3 className="ctc-review__subtitle">
        A second gate in the package disagrees — {gardeSeconde.version}, verdict{" "}
        <strong>{gardeSeconde.verdict}</strong>
      </h3>
      <p className="ctc-review__note">
        It judged this text as <code>{gardeSeconde.role ?? "—"}</code>, and its own artifact records
        that this role was <code>{gardeSeconde.baseDuRole ?? "—"}</code> — a role assigned{" "}
        <strong>by default</strong>, not declared by the article. Its {gardeSeconde.remarques.length}{" "}
        findings are therefore measured against a contract this draft does not claim. Both gates are
        shown because hiding the one that refuses would be the defect this repository spent the day
        removing: declaring a success without stating its condition.{" "}
        <strong>Which contract applies is an editorial judgement, not a rendering decision.</strong>
      </p>

      <h3 className="ctc-review__subtitle">Received artifacts — fingerprints recomputed from the bytes</h3>
      <ul className="ctc-review__hashes">
        {reception.empreintes.map((e) => (
          <li key={e.artefact}>
            <code>{e.artefact}</code> — <code>{e.sha256.slice(0, 16)}…</code>
          </li>
        ))}
        <li>
          figure — <code>{reception.figure.sha256.slice(0, 16)}…</code>
          {reception.figure.nomPorteLEmpreinte ? " · its filename is its own digest" : ""}
        </li>
      </ul>

      <h3 className="ctc-review__subtitle">Evidence references — {reception.sources.length}</h3>
      <p className="ctc-review__note">
        References only. The titles name <strong>internal product artifacts</strong> — commit
        identifiers and a private repository path — so {reception.titresDeSourcesRetenus} of them are
        withheld from this page: it is built in a public repository. The titles are readable in the
        received artifact by anyone with access to it. The package itself withholds nothing; this
        removal is a decision taken here, and it is stated rather than silent.
      </p>
      <ul className="ctc-review__sources">
        {reception.sources.map((s) => (
          <li key={s.reference}><code>{s.reference}</code></li>
        ))}
      </ul>

      <p className="ctc-review__note">
        TruthCheck <code>{reception.truthCheck}</code> · CMO V2{" "}
        <code>{reception.cmoV2 ? "pass" : "fail"}</code> · channel{" "}
        <code>{reception.canalDePublication}</code>
      </p>
    </aside>
  );
}

export default CtcReviewPanel;

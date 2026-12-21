---
surface: methodology
truthLevel: AUTHORITATIVE_MAIN
sourceProductRef: 87510cea86cc0a747c9c58669066003abe5d4654
classification: NO_CHANGE
basisCapabilities:
  - observe-authority-presence
  - direct-share-of-model
  - indirect-mention-share
  - total-authority-presence
  - quality-ledger
basisClaimIds:
  - m2-direct-share-of-model
  - m3-indirect-mention-share
  - m4-total-is-a-union
  - m5-not-observable-is-not-zero
  - m6-quality-ledger-contextualises
disclosureAuthority: IMPLICIT_MANIFEST_MARKETABLE
proposedPublishability: REQUIRES_HUMAN_REVIEW
language: en
humanReviewRequired: true
mentionsCommitToContent: false
---

<!--
PORTAGE DU 21/12/2026 — ce fichier reprend VERBATIM le texte rédigé dans
`content-bundles/authoritative-a0efa14/editorial/methodology.md`, et change UNE seule chose : son
`sourceProductRef`, qui passe de `a0efa146a8691938b624c156d99f4663f6f92218` à
`87510cea86cc0a747c9c58669066003abe5d4654`. Les deux commits sont écrits en entier : un SHA
abrégé dans une justification se relit mal le jour où il faut la contester.

CE CHANGEMENT N'EST PAS UNE FORMALITÉ. Il affirme que les preuves de ce texte résolvent contre
le manifeste de DÉCEMBRE. L'affirmation doit pouvoir être relue avec ce qui la porte, sinon
c'est un `sourceProductRef` changé sans raison lisible. Voici donc la mesure, refaite pour CE
fichier et non déduite de celle d'un autre.

LA SURFACE. Le bundle nomme cette surface « methodology ». Ce n'est PAS un mot du vocabulaire
`PUBLIC_SURFACES` du manifeste produit : ce sont deux espaces de noms distincts, reliés par
`EDITORIAL_TO_PUBLIC_SURFACE` dans `lib/commit-to-content/editorial-verifier.ts`, qui fait
correspondre « methodology » à la surface publique « product_article ». C'est contre « product_article » que la
mesure ci-dessous est faite.

  (Une première mesure, faite contre « methodology » pris pour une surface publique, concluait que
  AUCUNE capacité n'autorisait la surface — un verdict uniforme qui était l'artefact de la
  question, pas l'état du manifeste. Une surface qui n'appartient pas au vocabulaire interrogé
  est absente de toutes les listes, et ce vide ressemble trait pour trait à un refus.)

LA MESURE, contre `product-manifest/textos-v0.capability-manifest.json`, dont le
`snapshotCommit` est bien `87510cea86cc0a747c9c58669066003abe5d4654` :

Les CINQ capacités déclarées — `observe-authority-presence`, `direct-share-of-model`,
`indirect-mention-share`, `total-authority-presence`, `quality-ledger` — sont au manifeste de
décembre `implemented` ET `public_marketable`, et toutes CINQ autorisent la surface publique
`product_article`.

Les CINQ claims — `m2-direct-share-of-model`, `m3-indirect-mention-share`, `m4-total-is-a-union`,
`m5-not-observable-is-not-zero`, `m6-quality-ledger-contextualises` — sont au registre
`lib/claims-registry.ts`, chacun avec `allowedSurfaces = [product_article, faq]`.

CE QUE CE PORTAGE NE FAIT PAS. Le bundle de décembre porte déjà, sous `candidates/`, un
brouillon de cette surface qui DIFFÈRE de ce texte. Le promouvoir serait une décision
éditoriale nouvelle, qui appartient à Marc. Ce portage choisit l'autre voie : avancer le texte
de novembre, déjà promu, sans rien réécrire.
-->


# Methodology — editorial candidate (NO_CHANGE)

**Classification**: `NO_CHANGE`. Coverage is complete at product SHA `a0efa146`.

## Existing coverage

Four methodology articles exist:

- `authority-presence`
- `direct-indirect-total`
- `measurement-quality-ledger`
- `not-observable-is-not-zero`

## Why NO_CHANGE

1. The pinned product manifest (`d1b8b50`) is byte-identical to product main (`a0efa146`).
2. Each authoritative capability is already covered.
3. R2 read-models remain `internal_only` — cannot back a public methodology article.
4. Manufacturing a change without a manifest basis would violate CTC doctrine.

## What would trigger a change

- A new capability promoted to `public_marketable`.
- A doctrinal ADR that renders an existing article inaccurate.

Neither has occurred.

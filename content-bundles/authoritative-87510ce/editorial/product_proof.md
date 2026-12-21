---
surface: product_proof
truthLevel: AUTHORITATIVE_MAIN
sourceProductRef: 87510cea86cc0a747c9c58669066003abe5d4654
classification: NO_CHANGE
basisCapabilities:
  - observe-authority-presence
basisClaimIds:
  - sales-authority-presence-boundaries
disclosureAuthority: IMPLICIT_MANIFEST_MARKETABLE
proposedPublishability: REQUIRES_HUMAN_REVIEW
language: en
humanReviewRequired: true
mentionsCommitToContent: false
---

<!--
PORTAGE DU 21/12/2026 — ce fichier reprend VERBATIM le texte rédigé dans
`content-bundles/authoritative-a0efa14/editorial/product_proof.md`, et change UNE seule chose : son
`sourceProductRef`, qui passe de `a0efa146a8691938b624c156d99f4663f6f92218` à
`87510cea86cc0a747c9c58669066003abe5d4654`. Les deux commits sont écrits en entier : un SHA
abrégé dans une justification se relit mal le jour où il faut la contester.

CE CHANGEMENT N'EST PAS UNE FORMALITÉ. Il affirme que les preuves de ce texte résolvent contre
le manifeste de DÉCEMBRE. L'affirmation doit pouvoir être relue avec ce qui la porte, sinon
c'est un `sourceProductRef` changé sans raison lisible. Voici donc la mesure, refaite pour CE
fichier et non déduite de celle d'un autre.

LA SURFACE. Le bundle nomme cette surface « product_proof ». Ce n'est PAS un mot du vocabulaire
`PUBLIC_SURFACES` du manifeste produit : ce sont deux espaces de noms distincts, reliés par
`EDITORIAL_TO_PUBLIC_SURFACE` dans `lib/commit-to-content/editorial-verifier.ts`, qui fait
correspondre « product_proof » à la surface publique « sales_copy ». C'est contre « sales_copy » que la
mesure ci-dessous est faite.

  (Une première mesure, faite contre « product_proof » pris pour une surface publique, concluait que
  AUCUNE capacité n'autorisait la surface — un verdict uniforme qui était l'artefact de la
  question, pas l'état du manifeste. Une surface qui n'appartient pas au vocabulaire interrogé
  est absente de toutes les listes, et ce vide ressemble trait pour trait à un refus.)

LA MESURE, contre `product-manifest/textos-v0.capability-manifest.json`, dont le
`snapshotCommit` est bien `87510cea86cc0a747c9c58669066003abe5d4654` :

La capacité déclarée — `observe-authority-presence` — est au manifeste de décembre
`implemented` ET `public_marketable`, et autorise la surface publique `sales_copy`.

Le claim `sales-authority-presence-boundaries` est au registre `lib/claims-registry.ts`, avec
`allowedSurfaces = [sales_copy]`.

CE QUE CE PORTAGE NE FAIT PAS. Le bundle de décembre porte déjà, sous `candidates/`, un
brouillon de cette surface qui DIFFÈRE de ce texte. Le promouvoir serait une décision
éditoriale nouvelle, qui appartient à Marc. Ce portage choisit l'autre voie : avancer le texte
de novembre, déjà promu, sans rien réécrire.
-->


# ProductProof — editorial candidate (NO_CHANGE)

**Classification**: `NO_CHANGE`. Reassessed after CTC-6 CTO review.

## Assessment

The existing `components/product/ProductProof` deliberately explains observations, evidence
and provenance. The Direct / Indirect / Total interpretation belongs to the preceding
measurement panel and to the methodology cluster, not to ProductProof.

## Decision

No change to ProductProof at product SHA `a0efa146`. The current component:
- names only the `sales-authority-presence-boundaries` claim,
- keeps figures visually marked as illustrative,
- exposes provenance without simulated values.

No genuine evidence/provenance clarification improves the existing component at this SHA.

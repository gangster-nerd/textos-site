---
surface: homepage
classification: COPY_CLARIFICATION
sourceProductRef: 87510cea86cc0a747c9c58669066003abe5d4654
truthLevel: AUTHORITATIVE_MAIN
basisCapabilities:
  - observe-authority-presence
basisClaimIds:
  - sales-authority-presence-measurement
disclosureAuthority: IMPLICIT_MANIFEST_MARKETABLE
proposedPublishability: REQUIRES_HUMAN_REVIEW
language: fr
humanReviewRequired: true
mentionsCommitToContent: false
---

# Homepage — clarification de copie sur l'accroche française

**Classification : `COPY_CLARIFICATION`.** Décision rendue par le PO le 19/12/2026 : « Corriger le
titre ». Elle porte sur le `<h1>` de l'accueil français, et sur lui seul.

```
avant   Soyez cité par ChatGPT, Perplexity et Google. Sur preuves, pas sur promesses.
après   Soyez cité dans les réponses des IA. Sur preuves, pas sur promesses.
```

Kicker et lede inchangés. L'accueil anglais n'est pas touché. Code : branche `site/h1-accueil-fr`,
`app/(fr)/page.tsx`.

## La porte se ferme, la surface non

Ce document ferme l'exigence de complétude par surface pour `homepage`. **Il ne déclare pas la
surface décidée.** Le squelette `candidates/homepage.md` demande au PO d'approuver un arc narratif
en six temps — problème, mesure, preuve, insight, action, conversion. Le PO a approuvé **une
phrase**. Les cinq autres temps restent ouverts, et `humanReviewRequired: true` les porte.

Qui relit ceci dans six mois doit en sortir avec cette distinction intacte : une décision a été
rendue sur le titre, aucune ne l'a été sur l'arc.

## Pourquoi la correction était due

Quatre pièces, chacune vérifiable à son chemin.

1. **L'annexe contractuelle.** `legal/offres-et-tarifs` §3 : « Ce qui est dû aujourd'hui porte donc
   sur Perplexity. » ChatGPT y est déclaré « fournisseur présent, non raccordé au service en
   libre-service » ; les Aperçus IA de Google, « collecte à raccorder ».

2. **Les CGV.** `legal/cgv` art. 3.2 : « Seul ce qui y figure est dû. » Le titre engageait trois
   moteurs là où le contrat n'en porte qu'un.

3. **La parité.** `app/(en)/en/page.tsx` ne nomme aucun moteur et n'a pas été pris en défaut.

4. **La plus forte, et elle était sous nos yeux.** La seule décision éditoriale jamais rendue sur
   cette surface — `content-bundles/authoritative-a0efa14/editorial/homepage.md`, `NO_CHANGE`,
   `language: en` — s'adosse à une claim unique :

   > `sales-authority-presence-measurement` — « TextOS measures how AI answer engines cite your
   > brand. »

   Elle ne nomme aucun moteur, et son `evidenceRefs` est `homepage-approved-copy` : la copie
   approuvée EST la preuve de la claim. **Rien n'a donc jamais autorisé à nommer les trois moteurs
   sur cette surface.** L'accroche française n'était pas seulement en avance sur l'annexe — elle
   était en avance sur la seule claim qui autorisait la page. La correction ne retire pas une
   promesse : elle remet le français sous celle qui existait déjà.

## Liaison vérifiée contre le manifeste épinglé

```
manifeste 87510cea8, vocabulaire v4
  observe-authority-presence
    implementationStatus  implemented
    publicationStatus     public_marketable
    allowedSurfaces       homepage · faq · product_article · sales_copy

lib/claims-registry.ts
  sales-authority-presence-measurement  →  observe-authority-presence  ·  SALES_ONLY
```

La capacité et la claim portent l'une et l'autre la surface `sales_copy`, à laquelle `homepage`
est mappée.

## Ce que ce document NE mesure PAS, et le dit

- **La tenue du `NO_CHANGE` anglais sous le vocabulaire v4 n'a pas été reprise.** Le document de
  `a0efa14` s'appuie sur trois claims ; les trois existent toujours au registre, mais la relecture
  de la surface anglaise entière contre les 40 entités du manifeste épinglé n'a pas été faite. Ce
  document ne la présume pas.
- **Il ne ferme aucune des trois autres surfaces canoniques** — `product_proof`, `faq`,
  `methodology` restent sans décision.
- **Il n'autorise aucune publication.** Le verrou d'indexation reste fermé et la fusion reste la
  décision du PO.

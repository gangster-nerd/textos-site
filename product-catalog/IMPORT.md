# Provenance d'import du catalogue de facturation produit

Ce répertoire porte une **copie épinglée** de `src/server/billing/catalog-expected.json` du dépôt
`gangster-nerd/textos-v0`, son `.sha256`, et cette trace de revue. Même geste que
`product-manifest/` : la copie, sa somme, et le document qui dit d'où elle vient.

## Pourquoi ce catalogue, et pas le manifeste de capacités

Le canal a été arbitré le 20/12/2026. Le manifeste de capacités **ne peut pas** porter les prix :

```
.artifacts/capability-manifest.json   ABSENT du tronc produit
.gitignore:78                         .artifacts/
```

Il porte le SHA du commit dont il est la projection, donc il n'est pas commité. Une valeur qui doit
être **épinglée** ne peut pas venir d'un artefact non commité — et l'y ajouter aurait demandé de
faire passer son `schemaVersion` de 2 à 3, donc un réépinglage par tous ses consommateurs, pour
publier une valeur déjà publiée ailleurs.

`catalog-expected.json` est commité au tronc, dérivé du catalogue codé, et déjà gardé côté produit.

## Import courant

| | |
|---|---|
| Dépôt source | `gangster-nerd/textos-v0` |
| Référence | `3172c682417370efefaa6715fcd849f46026380e` |
| Date de cette référence | 2026-12-27 |
| Chemin source | `src/server/billing/catalog-expected.json` |
| SHA-256 | `8f670d035c095c57418edba270bf9838e19457e8d945e736a4a9158b37e0846e` |
| Octets | 9702 |
| Entrées | 12 |
| Importé le | 2026-12-28 |
| Épinglage précédent | `a3c2e016e` · 9740 octets · Pro limité à « une même marque » (limite retirée par Marc le 27/12/2026) ; avant lui `87510cea8` · 8998 octets |

### Pourquoi CE commit, et pas la tête de branche

Une autre session a nommé `865d66861` comme la tête à épingler. Les deux portent un catalogue
**octet pour octet identique** — même SHA-256, vérifié avant de choisir. Mais `865d66861` est un
commit de **documentation** (`docs(billing): enregistrement d'impact`, 19 lignes dans un fichier
d'impact) : l'épingler daterait la donnée d'un enregistrement qui ne la touche pas. `a3c2e016e` est
le commit qui a **changé le catalogue**.

Un épinglage sert à dater ce qu'il contient. C'est la même faute que `pnpm lim:fraicheur` existe
pour attraper, prise par l'autre bout : on la commet en choisissant mal le commit, pas seulement en
oubliant de le changer.

Lu en **lecture seule** dans un clone local du dépôt produit, à cette référence exactement. Aucune
écriture n'a été faite dans ce dépôt : `git status` y rend zéro modification après l'import.

## Ce que cette copie AUTORISE, et ce qu'elle n'autorise pas

Elle autorise **une garde de divergence** : les montants affichés par la vitrine sont comparés à
ceux du catalogue qui fait foi (`AGENTS.md` F4 : « le catalogue codé fait foi pour les prix et les
quotas »). Jusqu'au 20/12, `tests/tarifs-une-seule-source.test.ts` comparait `lib/config/tarifs.ts`
à l'**annexe contractuelle**, et rien ne la comparait au **catalogue**. Les deux concordaient — et
c'est l'état dangereux, pas rassurant : deux déclarations d'accord que rien ne compare, jusqu'au
jour où l'une bouge.

Elle n'autorise **pas** de changer ce que la vitrine affiche. Qui alimente l'affichage de `/tarifs`
est une décision produit ; cette copie sert à SIGNALER une divergence, pas à la réconcilier en
silence — c'est exactement ce que l'en-tête de `lib/config/tarifs.ts` demandait déjà, sans jamais
dire qui s'en chargerait.

## Les douze entrées, telles qu'elles sont à cette référence

| identifiant | prix | intervalle | prépayé |
|---|---|---|---|
| `essentiel` | 89 | month | — |
| `essentiel_annuel` | 890 | year | — |
| `pro` | 249 | month | — |
| `pro_annuel` | 2490 | year | — |
| `agence` | 690 | month | — |
| `agence_annuel` | 6900 | year | — |
| `client_supplementaire` | 49 | month | — |
| `client_supplementaire_annuel` | 490 | year | — |
| `free` | `null` | — | — |
| `pack_conquete` | `null` | — | **149** · 25 × `delivered_contents` · 1 an |
| `recharge_contenus` | `null` | — | **39** · 5 × `delivered_contents` · 1 an |
| `recharge_suivi` | `null` | — | **39** · 1000 × `tracking_units` · 1 an |

**Aucune devise nulle part** : `currency`, `devise`, `eur`, `EUR`, `€` → zéro occurrence dans les
8998 octets. Le produit est mono-devise par une déclaration qui vit ailleurs
(`src/server/billing/commercial-currency.ts`), et le contrat de passage ne doit donc PAS la
transporter — la transporter créerait une seconde déclaration du même fait.

**Les quatre `null` ne sont pas tous de même nature.** `free` est gratuit ; les trois autres sont
des `addOn`.

### La question que cette page posait est RÉPONDUE

La version précédente de ce document demandait, des trois `addOn` dont la vitrine annonçait les prix
sans qu'aucun champ ne les porte : *« Est-ce la vérité du produit ou l'absence d'une déclaration ? »*

**C'était l'absence d'une déclaration.** La lane Facturation a ajouté le champ `prepaid`, et il
porte le montant, la quantité **et** la péremption :

| | vitrine annonce | catalogue porte |
|---|---|---|
| Suivi | 39 € · « 1 000 unités de suivi » · 12 mois | 39 · 1000 × `tracking_units` · 1 an |
| Contenus | 39 € · « 5 contenus livrés » · 12 mois | 39 · 5 × `delivered_contents` · 1 an |
| Pack Conquête | 149 € · « 25 contenus livrés » · 12 mois | 149 · 25 × `delivered_contents` · 1 an |

Huit valeurs ont désormais une autorité, là où trois en avaient une.

`items[].included` reste à `0` pour les trois, et ce **n'est pas** une contradiction résiduelle : un
prépayé n'INCLUT rien dans un abonnement, il CRÉDITE des unités à l'achat. Le zéro était la bonne
valeur d'un champ qui ne répondait pas à la question qu'on lui posait — l'écart était dans la
lecture, pas dans la donnée.

**Ce qui reste sans autorité : la devise.** Zéro occurrence de `currency`, `devise`, `eur`, `EUR` ou
`€` dans les 9740 octets. La vitrine écrit « 39 € » ; le catalogue écrit `39`. L'arbitrage
« 49 € » contre « 49 € HT » ne peut donc **pas** se trancher par le catalogue, et le fait rapporté
par la lane Facturation — 89 € encaissés en USD, bac à sable, le 20/12 — n'a aucune contrepartie
ici. C'est une décision de Marc, et elle reste entière.

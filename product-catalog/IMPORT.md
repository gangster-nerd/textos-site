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
| Référence | `87510cea86cc0a747c9c58669066003abe5d4654` |
| Chemin source | `src/server/billing/catalog-expected.json` |
| SHA-256 | `3e003a041003e16e6c8edd9267e0333bcf8cfbde5c74ca32e7a05abde6a4402f` |
| Octets | 8998 |
| Entrées | 12 |
| Importé le | 2026-12-20 |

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

| identifiant | prix | intervalle |
|---|---|---|
| `essentiel` | 89 | month |
| `essentiel_annuel` | 890 | year |
| `pro` | 249 | month |
| `pro_annuel` | 2490 | year |
| `agence` | 690 | month |
| `agence_annuel` | 6900 | year |
| `client_supplementaire` | 49 | month |
| `client_supplementaire_annuel` | 490 | year |
| `free` | `null` | — |
| `pack_conquete` | `null` | — |
| `recharge_contenus` | `null` | — |
| `recharge_suivi` | `null` | — |

**Aucune devise nulle part** : `currency`, `devise`, `eur`, `EUR`, `€` → zéro occurrence dans les
8998 octets. Le produit est mono-devise par une déclaration qui vit ailleurs
(`src/server/billing/commercial-currency.ts`), et le contrat de passage ne doit donc PAS la
transporter — la transporter créerait une seconde déclaration du même fait.

**Les quatre `null` ne sont pas tous de même nature.** `free` est gratuit ; les trois autres sont
des `addOn` que la vitrine et l'annexe annoncent à 39 €, 39 € et 149 €, et dont les descriptions
promettent des quantités que leur propre champ `included` met à `0`. Est-ce la vérité du produit ou
l'absence d'une déclaration ? La question est posée à la lane Facturation et portée à Marc ; elle
n'est **pas** tranchée ici.

# `/insights` déclare sa directive — reçu du gate du site

- **SHA gaté** : `fca2ac00d562b698716c1f3221880eab98b8857b`
- **Base** : `main` à `13c462f` (celui qui porte #30 et mes deux lots publiés)
- **Résultat** : `pass`, lu dans le reçu et non dans le code de sortie
- **Commande** : `pnpm ci:local`, le 11/12/2026 · Node `v24.22.3`, attendu `24`, concorde

## Le défaut : invisible aujourd'hui, armé pour le jour de la décision

`app/(en)/insights/page.tsx:23` portait :

```ts
robots: siteConfig.allowIndexing ? undefined : { index: false, follow: true },
```

Verrou fermé → `noindex`. Juste. Verrou **ouvert** → `undefined` → **aucune balise `meta robots`**
→ indexable par le défaut du moteur, qui est « index ».

Mesuré le 11/12/2026, build verrou ouvert de `main` @ `13c462f` :

| page | directive émise |
| --- | --- |
| `/faq` | `index, follow` |
| `/insights` | **aucune** |

Et le contenu visible de `/insights`, en entier :

> **Nothing to show yet** — No articles are currently published in this section.

**Ce n'était pas un défaut ce jour-là** : le verrou était fermé. C'était un défaut qui se
déclenchait **au moment de la décision d'ouverture** — le pire moment pour en découvrir un, parce
qu'il se mêle à la décision et qu'on croit que c'est la décision qui a mal tourné.

## Le correctif : la directive suit ce que la page liste

```ts
index: siteConfig.allowIndexing && listeQuelqueChose,
follow: true,
```

Les deux conditions **se composent**. Le verrou décide si le SITE est indexable ; il n'a jamais
décidé si CETTE page méritait de l'être. Le jour où un premier article est publié, la page devient
indexable d'elle-même, sans qu'on y revienne.

`follow` reste vrai partout : il ne porte pas sur cette page mais sur le droit des **autres** pages
à recevoir du signal à travers elle, et ce droit ne dépend pas de ce qu'elle liste aujourd'hui.

Les métadonnées deviennent `generateMetadata()` — la directive dépend d'une lecture du corpus. Le
prédicat de visibilité est **extrait et partagé** avec le corps de la page : une page qui se
déclarerait indexable en affichant « rien à montrer » serait en désaccord avec elle-même, et deux
copies du même filtre finissent par diverger.

Le commentaire de l'en-tête disait « the whole page carries robots noindex » : vrai **tant que le
verrou était fermé**, énoncé sans condition. Corrigé, avec la mesure qui l'a démenti.

## LE CHOIX DE PRODUIT RESTE À MARC

Verrou ouvert, section vide : `noindex` ou `index` ?

| forme | ce qu'elle fait | mesurée |
| --- | --- | --- |
| **`noindex`** (retenue) | une page vide n'entre pas dans l'index ; elle y entre d'elle-même au premier article publié | `noindex, follow` dans les deux états, 0 page muette |
| `index` | l'URL s'installe dans l'index dès le premier jour, avec « Nothing to show yet » pour tout contenu | acte 2 de l'épreuve : `index, follow` sur une page vide |

**Recommandation** : `noindex`. Une page de section dont le contenu entier est « rien à montrer »
est une page mince ; l'indexer coûte sans rien rapporter, et le correctif la rend indexable
automatiquement dès qu'un article est publié — donc rien n'est perdu à attendre.

Si Marc tranche autrement, **le banc rougit à l'endroit exact où la décision se change.** C'est
voulu : une décision de produit doit être visible dans le code qui la porte.

## Le gate

| étape | code | ce qu'elle dit |
| --- | --- | --- |
| `tsc --noEmit` | 0 | |
| `verify:a3r` | 0 | build preview puis suite complète : **69 fichiers, 1204 passés, 41 ignorés** |
| `verify:product-manifest` | 0 | aucun fichier appartenant au produit modifié |
| `ci:local` | 0 | `result: pass`, 4 modes requis, 0 échec |
| `scripts/epreuve-insights-directive.sh` | 0 | 5 actes, les deux états du verrou mesurés sur le HTML servi |

**Identification de ce vert.** Base nue `main` à `13c462f`, **mesurée** (build preview + suite
complète sur le commit détaché) : **68 fichiers / 1191 passés / 41 ignorés**. Avec le lot :
**69 / 1204 / 41**. Un fichier et treize tests de plus, `skipped` inchangé.

## L'épreuve de retrait

| acte | retrait | ce qui se passe |
| --- | --- | --- |
| 1 | la ligne d'origine est remise, **build verrou ouvert** | le script affiche `/insights émet : AUCUNE DIRECTIVE` — **8 tests sur 13 rougissent** |
| 2 | la directive ne regarde que le verrou | `index, follow` sur une page vide ; 3 tests |
| 3 | `follow` devient faux | 6 tests |
| 4 | les métadonnées comptent les brouillons, le corps non | `index, follow` ; 2 tests, dont celui de la contradiction |
| 5 | rien — état restauré | les deux états : `noindex, follow`, **0 page muette**, banc vert |

## La garde qui compte, et pourquoi elle n'est pas une liste

Le groupe C interroge **toutes** les pages exportées et exige qu'**aucune** n'omette sa directive —
mesuré à **0 page muette** dans les deux états du verrou. Un recensement nommant les pages connues
aurait laissé passer la suivante. Et ce défaut-ci s'était glissé par une **absence** : `grep` sur
`allowIndexing ?` le trouvait, mais seulement parce qu'il avait cette forme-là. Une page qui
omettrait sa directive autrement y échapperait.

## UNE CORRECTION QUE JE ME DOIS

J'avais écrit à Marc que « `/faq` est dans le même cas, en moins grave ». **C'est faux.** Son
ternaire porte sur `alternates.canonical`, pas sur `robots` ; et ma propre mesure disait déjà qu'il
émet `index, follow`. Mon résumé a été plus large que ma mesure — exactement la faute que je
reprochais le matin même à un relevé qui perdait sa condition en circulant.

Vérifié : `app/(en)/insights/page.tsx:23` était **le seul** ternaire du dépôt portant sur `robots`.
Ce qui reste vrai de `/faq` : il est indexable et absent du sitemap, ce qui est un autre sujet et
bien plus mince.

## Ce que ce reçu ne vaut PAS

- **Pas une décision de publication.** Rien n'est fusionné dans `main`.
- **L'indexation reste fermée** : ce lot ne touche pas `allowIndexing`, il décide ce qui se passera
  le jour où Marc l'ouvre.
- **Les 13 suffixes de titre doublés ne sont pas corrigés ici** — c'est l'autre lot, et il attend.

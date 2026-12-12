# L'accroche ne promet plus trois moteurs — reçu du gate du site

> ## ⛔ CETTE BRANCHE NE DOIT PAS ÊTRE FUSIONNÉE EN L'ÉTAT
>
> **Une décision de Marc du 12/12/2026 ferme le défaut que ce lot corrige.** L'annexe doit porter
> la vision cible du produit : la fonctionnalité multi-moteur est à venir, et l'accroche a le droit
> d'être « en avance sur la vérité ». **L'accueil français reste donc tel quel** —
> « Soyez cité par ChatGPT, Perplexity et Google. »
>
> La décision est enregistrée au dépôt produit, sous
> `docs/decisions/vitrine-20261212/DECISIONS-PRISES.md`. **Je ne l'ai pas lue** : ce dépôt n'est pas
> attaché à ma session. Je la rapporte telle qu'elle m'a été transmise, et c'est elle qui fait foi,
> pas ce reçu.
>
> Le reste de ce document décrit un travail **mesuré et gaté**, dont l'objet est clos. Il est
> conservé plutôt que supprimé parce que deux de ses pièces survivent à la décision :
>
> - **`lib/i18n/engine-scope.ts`** — il LIT le tableau de l'annexe et ne recopie aucun nom de
>   moteur. C'est un instrument, utilisable par n'importe quelle garde future qui aurait besoin de
>   connaître le périmètre déclaré, sans l'inscrire en dur ;
> - **`scripts/epreuve-perimetre-moteurs.sh`** — dont l'acte 5 vérifie que le contrat n'a pas été
>   touché à l'octet, et dont les cas dégénérés tournent sur une annexe fabriquée en répertoire
>   temporaire.
>
> **La garde elle-même, en revanche, ne doit pas revivre telle quelle.** Elle rougirait sur une
> formulation que Marc vient de valider : une garde tient une règle, elle n'arbitre pas un choix de
> produit. La faire rougir sur une décision serait pire qu'inutile.
>
> ### Ce que cette décision ne ferme PAS
>
> Le lot corrigeait **deux** défauts dans la même phrase. La décision porte sur le premier, le
> périmètre. Le second subsiste, et il est servi en production :
>
> ```
> app/(fr)/page.tsx:119   « Soyez cité par ChatGPT, Perplexity et Google. »
> app/(fr)/page.tsx:175   « Publier ne garantit pas une citation. »
> ```
>
> Cinquante-six lignes d'écart, la même page. « Être en avance sur la vérité » peut s'appliquer à un
> moteur qu'on raccordera ; pas à une citation que le produit lui-même déclare impossible à
> assurer. Aucune version future de l'annexe ne rendra cette promesse tenable, puisque c'est la
> règle cardinale du produit qui la nie.
>
> Ce fait est porté à Marc séparément, sans rouvrir sa décision sur les moteurs. **Aucun code n'est
> écrit dessus**, ici ou ailleurs, tant qu'il n'a pas tranché.

- **SHA gaté** : `5487d75e6bb61cb6ee48b252c3326d927c83a666`
- **Base** : `main` à `0c3893d`
- **Résultat** : `pass`, lu dans le reçu et non dans le code de sortie
- **Commande** : `pnpm ci:local`, le 12/12/2026 · Node `v24.22.3`, concorde

## Le défaut : deux fautes dans une phrase

L'accueil français portait :

> « Soyez cité par ChatGPT, Perplexity et Google. **Sur preuves, pas sur promesses.** »

**1. Le périmètre.** `legal/offres-et-tarifs.md` §3 désigne les moteurs observés et se dit
**« volontairement restrictive »** :

| Moteur | Observé aujourd'hui | Pondération |
| --- | --- | --- |
| **Perplexity** | **oui** | 1 |
| ChatGPT | **non** — fournisseur présent, non raccordé en libre-service | 2 lorsqu'il le sera |
| Aperçus IA de Google | **non** — collecte à raccorder | 1 lorsqu'il le sera |

> « Ce qui est dû aujourd'hui porte donc sur Perplexity. »

L'accroche en promettait trois.

**2. La promesse d'un résultat.** « Soyez cité » promet une citation que la nuance affichée plus
bas sur **la même page** refuse d'assurer : « Publier ne garantit pas une citation. » La page se
contredisait elle-même — et « sur preuves, pas sur promesses » portait la contradiction, puisque
c'était la promesse qui n'était pas couverte.

## La correction

> « Sachez si les IA citent votre marque. Sur preuves, pas sur promesses. »
>
> Aujourd'hui, la mesure porte sur **Perplexity**. ChatGPT et les Aperçus IA de Google sont
> déclarés dans l'annexe Offres et tarifs avec leur pondération, pour qu'elle soit connue d'avance
> — l'entrée d'un moteur dans le service sera constatée par une nouvelle version de cette annexe.

Le titre annonce ce que TextOS fait **savoir** au lieu de promettre un résultat. Le périmètre dû
est dit **au même endroit** que la promesse. Les deux autres moteurs restent nommés : les effacer
rendrait la page moins informative que le contrat, qui les déclare pour que leur pondération soit
connue d'avance. Rien n'est ajouté que l'annexe ne dise — aucune date, aucun « bientôt », aucune
feuille de route, conformément à son renvoi à l'article 3.2.

## La page anglaise n'est pas touchée, et c'est une mesure

Son `<h1>` dit « Measure how AI answer engines cite your brand » : **elle ne nomme aucun moteur**
et promet une mesure, pas une citation. Elle ne porte donc pas ce défaut.

Mesuré : les trois noms de moteurs n'apparaissaient que dans `app/(fr)/page.tsx:119`, nulle part
ailleurs dans `app/`, `lib/` ou `components/`. La consigne reçue supposait une symétrie entre les
locales ; la symétrie n'existait pas, et inventer une correction pour la page anglaise aurait été
inventer un problème.

**Point laissé à la décision** : le pluriel générique « AI answer engines » décrit la catégorie de
produit, pas un périmètre livré. Il ne promet pas trois moteurs, mais un lecteur attentif peut y
lire plusieurs. Je ne l'ai pas changé — c'est un arbitrage de rédaction, pas un défaut mesurable.

## La garde, et ce qu'elle ferme

`lib/i18n/engine-scope.ts` **lit le tableau de l'annexe**. Aucun nom de moteur n'est recopié dans
le code ni dans les tests. Faire passer ChatGPT de « non » à « oui » dans le contrat change donc ce
que la garde exige, sans qu'on y revienne.

`tests/perimetre-moteurs.test.ts` ferme cette classe : **une page publique qui NOMME un moteur que
l'annexe déclare non encore observé doit, sur la même page, porter une déclaration de périmètre.**

L'arbre `/legal/` est exempt par une **propriété** et non par une liste : ces pages *sont* le
contrat, donc elles déclarent le périmètre au lieu de s'y conformer. L'exemption porte sur le
préfixe d'URL.

### Pourquoi pas la règle plus simple

Mon premier jet exigeait qu'une page nommant un moteur non observé nomme **aussi** un moteur
observé. Il aurait laissé passer l'accroche d'origine, qui nommait les trois d'un même souffle :
c'est l'absence de **distinction** qui était fautive, pas l'absence du nom. Une garde qui ne rougit
pas sur le défaut qui la motive ne vaut rien, et seul l'acte 1 de l'épreuve le démontre.

### Limite, écrite dans le module

Le marqueur atteste qu'une déclaration de périmètre **existe**, pas qu'elle est **juste**. Comparer
deux textes rédigés n'est pas à la portée d'un motif. Ce n'est pas une concession : c'est la
frontière de ce qu'un motif peut dire, et le reste tient à la relecture.

## Le gate

| étape | code | ce qu'elle dit |
| --- | --- | --- |
| `tsc --noEmit` | 0 | |
| `verify:a3r` | 0 | **72 fichiers, 1234 passés, 41 ignorés** |
| `verify:product-manifest` | 0 | aucun fichier appartenant au produit modifié |
| `ci:local` | 0 | `result: pass`, 4 modes requis, 0 échec |
| `scripts/epreuve-perimetre-moteurs.sh` | 0 | 5 actes, contrat intact à l'octet |

**Identification de ce vert.** Base `main` à `0c3893d` : **71 fichiers / 1225 passés / 41 ignorés**,
décompte mesuré à `291fea5` et transposé après avoir **vérifié** que `0c3893d` ne touche que
`docs/`. Avec le lot : **72 / 1234 / 41**. Un fichier et neuf tests de plus, `skipped` inchangé.

## L'épreuve, et le contrat qu'elle ne touche pas

| acte | retrait | ce qui rougit |
| --- | --- | --- |
| 1 | **l'accroche d'origine, mot pour mot** | **3 tests**, dont la règle elle-même |
| 2 | les moteurs restent nommés, le marqueur disparaît | 2 tests |
| 3 | la déclaration ne nomme plus le moteur observé | 1 test |
| 4 | la déclaration annonce une échéance | 1 test |
| 5 | rien — état restauré | banc vert, et `legal/offres-et-tarifs.md` **intact à l'octet** |

`legal/offres-et-tarifs.md` n'est muté par **aucun** acte. Les cas dégénérés de l'annexe — tous les
moteurs observés, ou aucun tableau du tout — sont couverts dans le banc, sur une annexe **fabriquée
en répertoire temporaire**. Le contrat ne se touche pas, même le temps d'un test.

## TROIS DE MES PROPRES INSTRUMENTS, CORRIGÉS EN ÉCRIVANT CE LOT

**1. J'ai asserté la nuance anglaise sur la page française.** Mon test exigeait
« does not guarantee a citation » sur `/`, qui porte sa propre traduction — « Publier ne garantit
pas une citation ». J'avais tendu vers la constante que je connaissais au lieu de celle de la
locale mesurée. En cherchant la bonne, j'ai découvert que l'invariant est **déjà asservi deux
fois** : `tests/value-story.test.ts` l'exige, `tests/accueil-fr.test.ts` interdit toute autre
garantie dans la source. J'ai **retiré** mon test au lieu d'en écrire une troisième copie — la
mienne était la plus faible des trois, et trois assertions du même fait ne le rendent pas plus vrai.

**2. Mon commentaire a fait rougir une garde existante, qui avait raison.**
`tests/accueil-fr.test.ts` interdit un motif de la famille de « garantie » dans la **source** de
cette page, et ne dépouille que les commentaires `//`, pas les blocs JSX. J'ai **reformulé** plutôt
qu'élargi son dépouillement : la desserrer pour y faire tenir une explication aurait échangé une
portée réelle contre une commodité de rédaction. Ma première reformulation a d'ailleurs rougi aussi
— elle disait qu'elle évitait le mot, en l'employant pour le dire.

**3. Le témoin de restauration de l'épreuve ne discriminait pas.** Il cherchait « Soyez cité par »
dans tout le fichier, où le commentaire qui explique son retrait la cite. Il a déclaré la
restauration incomplète alors qu'elle était parfaite — le banc passait 9/9 et le contrat était
intact. **Même forme que le témoin de `<noscript>` ce matin, troisième fois du jour.** On vise
l'élément, pas la phrase.

## Ce que ce reçu ne vaut PAS

- **Pas une décision de publication.** Rien n'est fusionné dans `main`, et une campagne de recette
  CPO tourne sur `0c3893d` : la fusion doit être précédée d'un `CPO_INVALIDATED`, ce qui n'est pas
  de mon ressort.
- **L'indexation reste fermée** : ce lot n'y touche pas.
- **L'annexe et les CGV ne sont pas touchées.**

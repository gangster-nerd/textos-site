# Storyboard sans JavaScript — reçu du gate du site

- **SHA gaté** : `0dc33b064ec7d7044bf7b827a9b092b82eda4c28`
- **Arbre** : `d0936e3636a955bbc8bb9fbf601e59c1fa4a37b2`
- **Base** : `main` à `945e74a1c`
- **Résultat** : `pass`, lu dans le reçu et non dans le code de sortie
- **Commande** : `pnpm ci:local` dans `textos-site`, le 11/12/2026
- **Node** : `v24.22.3`, attendu `24`, concorde

Le SHA gaté est celui du commit du lot ; ce reçu lui est ajouté par le commit suivant.

## Le défaut, et comment il a été mesuré

Signalé comme « trois étiquettes mortes sur une page publique ». **Mesuré avant d'être cru**, dans
Chromium, sur `out/en.html` servi en HTTP local, en trois conditions :

| condition | ce que voit le visiteur | défaut ? |
| --- | --- | --- |
| JS actif, mouvement normal | la scène s'anime (à « Draft & approve » à 5,4 s) | non |
| JS actif, `prefers-reduced-motion` | la grille des quatre états, quatre libellés | non |
| **JS coupé** | **figé à l'étape 1 ; trois étiquettes inertes** | **oui** |

Le diagnostic reçu était donc trop large : le défaut n'existe que **sans JavaScript**, pas pour
tout visiteur de la page. Les trois étiquettes `Opportunity detected`, `Draft & approve`,
`Presence observed` ne sont pas cliquables — seul `setInterval` les fait avancer, et il ne démarre
jamais sans JS. Elles nomment des états que ce visiteur-là n'atteindra pas.

### Une première mesure fausse, et pourquoi

En chargeant la page en `file://`, j'ai lu « figé » dans les **trois** conditions, y compris JS
actif — et le mode `reduced-motion` ne basculait pas non plus. L'export Next référence ses morceaux
en chemin absolu (`/_next/...`) : en `file://` ils résolvent à la racine du disque, le JS ne charge
jamais, et toutes les conditions se ressemblent. C'était ma méthode, pas le site. Refait en HTTP
local, avec les requêtes échouées et les erreurs de console sous surveillance.

Une seconde fois, ma sonde de visibilité a menti : elle acceptait `display !== "none"` sur
l'élément lui-même, et comptait donc visibles des étiquettes dont seul l'**ancêtre** était masqué.
Corrigée en mesurant la boîte rendue (`getBoundingClientRect().height > 0`). C'est l'instrument
qu'il faut vérifier avant la chose mesurée.

## Le correctif

**La règle n'a pas changé ; elle était branchée sur la mauvaise condition.** `app/globals.css`
l'écrit depuis l'origine, juste au-dessus de `.value-story__static` :

> les quatre états visibles à la fois, jamais un seul frame figé en plein milieu d'une transition
> qui ne jouera pas

Elle était conditionnée à la **préférence** du visiteur (`prefers-reduced-motion`) alors qu'elle
parle de la **transition**. Sans JS, la transition ne joue pas non plus. Le `<noscript>` sert donc
la même grille des quatre états et masque la scène animée avec sa liste d'étapes.

**Ce n'est pas le choix que le composant écarte.** Son commentaire refuse de faire de la grille le
rendu *par défaut*, parce que cela imposerait un saut de mise en page à chaque visite dès
l'hydratation. Ici rien ne change pour qui exécute le JS : `<noscript>` n'est rendu que lorsqu'il
n'y en a pas. Vérifié : aucune erreur de console, aucun écart d'hydratation, la grille n'est pas
servie hors `<noscript>`.

## Ce que le reçu couvre

Les quatre modes requis, sans aucun échec. Codes de sortie lus séparément, hors tube :

| étape | code | ce qu'elle dit |
| --- | --- | --- |
| `tsc --noEmit` | 0 | |
| `verify:a3r` | 0 | build `CONTENT_PREVIEW_MODE` puis suite complète : **62 fichiers, 1128 passés, 41 ignorés** |
| `verify:product-manifest` | 0 | aucun fichier appartenant au produit modifié |
| `ci:local` | 0 | `result: pass`, 4 modes, 0 échec |
| `scripts/epreuve-storyboard-sans-js.sh` | 0 | 6 actes, dont deux en navigateur |

**Identification de ce vert.** Base nue `main` à `945e74a1c`, **mesurée et non inférée** (build
preview + suite complète sur le commit détaché) : **61 fichiers / 1120 passés / 41 ignorés**. Avec
le lot : **62 / 1128 / 41**. Soit exactement un fichier et huit tests de plus, `skipped` inchangé.

J'avais d'abord voulu réutiliser la base mesurée pour un autre lot (`4820ca2`, l'annexe) : écarté,
parce que l'annexe ajoute deux fichiers `app/`, et qu'une page de plus peut ajouter des cas
paramétrés à des gardes qui itèrent sur l'export. Les deux décomptes se sont révélés identiques,
mais l'inférence n'était pas sûre avant de l'avoir vérifiée.

## L'épreuve de retrait

Six actes. **Deux en navigateur**, parce que la garantie porte sur ce qu'un visiteur voit :

| acte | retrait | ce qui rougit |
| --- | --- | --- |
| 1 | le `<noscript>` est retiré (le défaut d'origine) | 3 tests, **et Chromium compte 4 étiquettes inertes, 0 cadre** |
| 2 | la règle de masquage est retirée | 1 test |
| 3 | la grille est aussi servie hors `<noscript>` | 1 test |
| 4 | une étape devient cliquable | 1 test (le groupe D) |
| 5 | la grille ne rend plus qu'un état sur quatre | 1 test (la dérivation depuis la fixture) |
| 6 | rien — état restauré | banc vert, **Chromium : 0 étiquette inerte, 4 cadres** |

**Deux fautes de mes propres instruments**, corrigées et consignées dans le script :

1. le témoin de l'acte 1 cherchait `<noscript>` dans tout le fichier. Le mot figure aussi dans le
   commentaire qui explique le bloc, donc le témoin déclarait « mutation non posée » une mutation
   parfaitement posée — un faux négatif qui aurait pu se lire « mon banc ne discrimine pas » ;
2. l'acte 4 ne reconstruisait pas, il lisait donc l'export laissé par l'acte 3 et rougissait sur
   **deux** tests dont un hérité. Chaque acte reconstruit désormais : un résultat doit répondre de
   lui seul.

## Ce que ce reçu ne vaut PAS

- **Pas une décision de publication.** Rien n'est fusionné dans `main`.
- **L'indexation reste fermée.**
- **Périmètre** : `ValueStory` n'est monté que sur `app/(en)/en/page.tsx`. L'arbre français n'est
  pas concerné, et n'est pas touché.
- **Le second défaut signalé — « Insights vide » — n'est pas traité ici** : c'est du contenu, donc
  une décision de Marc.

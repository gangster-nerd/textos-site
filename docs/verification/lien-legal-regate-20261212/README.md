# Lien `/legal` — SECOND reçu, après que l'assise a bougé

- **SHA gaté** : `291fea57b370ca384950b1010b9af9cd2a33abb3`
- **Base** : `main` à `378e686` (35 commits de plus que l'assise du premier reçu)
- **Résultat** : `pass`, lu dans le reçu et non dans le code de sortie
- **Commande** : `pnpm ci:local`, le 12/12/2026 · Node `v24.22.3`, concorde

## Pourquoi un second reçu, et pas un remplacement du premier

Le premier reçu — `docs/verification/lien-legal-20261211/` — porte sur `594d6ea`, assis sur
`f1/annexe-offres-20261211` @ `4820ca2`, c'est-à-dire **l'annexe AVEC le tableau des plafonds du
§7**. Cette annexe n'existe plus sous cette forme : Marc a tranché, le tableau a été retiré, et
l'annexe est publiée (`564a688`).

**Un reçu porte sur l'arbre qu'il a mesuré.** Fusionner ce lot sur la foi du premier reçu aurait
livré un arbre jamais gaté — c'est la règle que F1 a appliquée hier à mon lot du storyboard, en
fusionnant `main` dedans et en relançant le gate avant publication. Le premier reçu reste donc en
place : il dit vrai de l'arbre qu'il a mesuré, et ce n'est plus celui qu'on livrerait.

La mise à jour s'est faite en **fusionnant `main` dans le lot**, pas en réécrivant l'historique :
aucun force-push, les commits d'origine sont conservés, et c'est le précédent déjà posé.

Fusion sans conflit. Le lot est intact — `<a href="/legal" lang={frLabel}>Documents légaux</a>`,
et `labelLang` aux deux appelants.

## Ce qui a changé sous le lot, et ce que ça ne change pas

| ce qui a bougé | effet sur ce lot |
| --- | --- |
| le §7 de l'annexe est tranché, tableau retiré, annexe publiée | le blocage du lot est levé |
| mes deux autres lots sont publiés dans `main` | l'un d'eux touche `/legal` (son `title`) |
| `/legal` rend désormais `Documents légaux \| TextOS` | **sans effet** : le banc dérive le libellé du `<h1>`, qui n'a pas changé |

Le `<h1>` de `app/(fr)/legal/page.tsx` dit toujours `Documents légaux`, et c'est de là que le
groupe D tire son attente — pas d'une chaîne recopiée. C'est précisément ce que cette dérivation
devait permettre : la page a changé de `title` sans que le banc ait à être retouché.

## Le gate

| étape | code | ce qu'elle dit |
| --- | --- | --- |
| `tsc --noEmit` | 0 | |
| `verify:a3r` | 0 | **71 fichiers, 1225 passés, 41 ignorés** |
| `verify:product-manifest` | 0 | aucun fichier appartenant au produit modifié |
| `ci:local` | 0 | `result: pass`, 4 modes requis, 0 échec |
| `scripts/epreuve-lien-legal.sh` | 0 | 6 actes, chaque garantie vue rougir |
| `scripts/epreuve-titre-suffixe.sh` | 0 | 5 actes — l'épreuve d'un lot désormais dans `main`, relancée ici parce que ce lot touche les mêmes pages |

**Identification de ce vert.** Base nue `main` à `378e686`, **mesurée** (build preview + suite
complète sur le commit détaché) : **70 fichiers / 1213 passés / 41 ignorés**. Avec le lot :
**71 / 1225 / 41**. Un fichier et douze tests de plus, `skipped` inchangé.

J'ai mesuré au lieu de transposer le décompte de `18e07ae`, qui donnait les mêmes chiffres : les
commits reçus depuis touchent **deux pages `app/`** (`legal/page.tsx` et
`legal/offres-et-tarifs/page.tsx`), et une page de plus peut ajouter des cas à des gardes qui
itèrent sur l'export. La condition de transposition n'était pas remplie. Le résultat s'est trouvé
identique — mais je ne le savais pas avant de l'avoir mesuré, et c'est la seule raison qui compte.

## Une garde de mon lot précédent a servi sans moi

`378e686` existe parce que la page de l'annexe écrivait `title: "Offres et tarifs — TextOS"`, et
que le **groupe E** de `tests/titre-suffixe-unique.test.ts` l'a signalée :

```
E. aucune page ne réécrit la marque dans son propre title
   → app/(fr)/legal/offres-et-tarifs/page.tsx:22   title: "Offres et tarifs — TextOS"
```

Corrigé en `title: "Offres et tarifs"`. La garde a donc attrapé une violation dans du code écrit
**après** elle, par quelqu'un d'autre, sans que j'intervienne. C'est la différence entre corriger
une instance et fermer une classe.

## Ce que ce reçu ne vaut PAS

- **Pas une décision de publication.** Rien n'est fusionné dans `main` ; c'est la décision de Marc.
- **L'indexation reste fermée** : ce lot n'y touche pas.
- Le lot n'est plus empilé sur une branche : il est assis directement sur `main` à `378e686`, donc
  publiable seul.

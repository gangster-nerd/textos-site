# Un seul suffixe de titre — reçu du gate du site

- **SHA gaté** : `d81f8ed42f017db1aa3163cdd0fced4f613ecc3c`
- **Base** : `site/insights-directive-explicite` @ `f0b6678` (donc au-dessus du lot précédent, pas sur `main`)
- **Résultat** : `pass`, lu dans le reçu et non dans le code de sortie
- **Commande** : `pnpm ci:local`, le 11/12/2026 · Node `v24.22.3`, concorde

## Le défaut

**13 pages sur 28** portaient la marque deux fois dans leur `<title>`, mesuré sur l'export de
`main` @ `13c462f` :

| titre exporté | pages |
| --- | --- |
| `Page not found \| TextOS \| TextOS` | 9 (le `__empty_insights__` et les 8 hubs de sujet) |
| `Insights — TextOS \| TextOS` | `/insights` |
| `Documents légaux — TextOS \| TextOS` | `/legal` |
| `Conditions générales … — TextOS \| TextOS` | `/legal/cgv` |
| `Marc Prempain — TextOS \| TextOS` | `/authors/marc-prempain` |

Visible dans l'onglet du navigateur, et dans les résultats de recherche le jour où l'indexation
s'ouvre.

## Deux causes, deux correctifs différents

**(a) Quatre pages écrivaient le suffixe elles-mêmes**, alors que
`lib/config/root-metadata.ts` ajoute déjà `template: "%s | TextOS"`. Elles cessent. Le suffixe
appartient au gabarit, et à lui seul. Elles rendent désormais `… | TextOS`, comme `/privacy`.

**(b) Le 404 global portait le suffixe en toutes lettres — pour une raison juste.** Son commentaire
l'expliquait : cette page vit hors de tout groupe de locale, aucun gabarit parent ne l'atteint, et
`out/404.html` était bien correct.

Mais **le même fichier** sert les métadonnées de `notFound()` appelé depuis des routes qui, elles,
ont un layout parent — `insights/[slug]` et `insights/topic/[slug]`. Là le gabarit s'applique, et
le suffixe en dur était ajouté une seconde fois.

Le suffixe en dur était donc **juste pour le cas mesuré et faux pour les neuf autres** : la
condition testée n'était pas celle qui comptait. C'est la même forme que les trois autres défauts
de la journée.

`title: { absolute }` ne **teste** pas cette condition, il en **supprime la dépendance** : la
valeur vaut telle quelle, avec parent comme sans. Le mécanisme était déjà employé dans le dépôt
pour la page d'accueil française.

Mesuré après correctif : **28 pages exportées, 0 au suffixe doublé**, et `out/404.html` garde bien
le sien.

## Le gate

| étape | code | ce qu'elle dit |
| --- | --- | --- |
| `tsc --noEmit` | 0 | |
| `verify:a3r` | 0 | **70 fichiers, 1213 passés, 41 ignorés** |
| `verify:product-manifest` | 0 | aucun fichier appartenant au produit modifié |
| `ci:local` | 0 | `result: pass`, 4 modes requis, 0 échec |
| `scripts/epreuve-titre-suffixe.sh` | 0 | 5 actes, les deux causes réarmées séparément |

**Identification de ce vert.** Base `f0b6678` : **69 fichiers / 1204 passés / 41 ignorés**, décompte
mesuré à `fca2ac0` et transposé après avoir **vérifié** que le commit du reçu `f0b6678` ne touche
que `docs/` — donc rien qui puisse ajouter un cas de test. Avec le lot : **70 / 1213 / 41**. Un
fichier et neuf tests de plus, `skipped` inchangé.

C'est la transposition que j'avais refusée le matin pour l'annexe, et pour la bonne raison :
l'annexe ajoutait deux fichiers `app/`, et une page de plus peut ajouter des cas paramétrés aux
gardes qui itèrent sur l'export. Ici la vérification est faite, pas supposée.

## L'épreuve de retrait

Les deux causes sont réarmées **séparément** : les retirer ensemble ne dirait pas laquelle des deux
gardes tient.

| acte | retrait | ce qui se passe |
| --- | --- | --- |
| 1 | `/legal` réécrit `— TextOS` | `Documents légaux — TextOS \| TextOS` ; 2 tests |
| 2 | la même faute avec `\| TextOS` | `Documents légaux \| TextOS \| TextOS` ; 2 tests |
| 3 | le 404 perd son suffixe entièrement | `Page not found` nu ; 2 tests |
| 4 | **le suffixe en dur revient, sans valeur absolue** | **`404.html` juste, les 9 imbriqués faux** ; 3 tests |
| 5 | rien — état restauré | 28 pages, 0 doublé, banc vert |

**L'acte 4 est celui qu'on n'aurait pas pensé à écrire.** Il remet exactement la forme d'origine, et
le script affiche le contraste :

```
404.html                                   Page not found | TextOS            juste
insights/topic/authority-observation.html  Page not found | TextOS | TextOS   faux
```

Un banc qui n'aurait vérifié que `out/404.html` serait resté vert sur ce retrait.

## DEUX FAUTES DE MES PROPRES INSTRUMENTS

**1. Le recensement qui comptait les mots.** Mon premier relevé donnait **15** pages : il comptait
les occurrences du mot `TextOS` dans le titre, et signalait donc `/faq`
(« Questions about how TextOS measures | TextOS ») et sa page fille, qui portent la marque **dans
leur phrase** et non en suffixe. 13, pas 15. Le prédicat corrigé retire le suffixe final puis
regarde si ce qui reste finit encore par la marque — et **le groupe C du banc est cette faute
devenue un test** : un prédicat qui signalerait à nouveau les deux FAQ est faux, et il le dira.

**2. Un témoin dépendant du mode de construction, rattrapé avant livraison.** Le groupe D exigeait
d'abord `sous.length > 1` — « il doit y avoir plus d'un 404 à examiner ». Il a rougi dans
`verify:a3r`, qui construit en `CONTENT_PREVIEW_MODE` : en mode preview, les douze articles sont
exportés, donc les huit hubs de sujet **ont du contenu et ne sont plus des 404**. Il n'en reste
qu'un.

Les neuf 404 imbriqués sont un fait du **build consommateur** — de ce que voit un visiteur — et non
de tout build. Mon exigence dépendait donc du mode, et **le mode de construction fait partie de la
mesure**. Le test assure désormais ce qui vaut dans les deux modes, vérifié dans les deux ; le
contraste est prouvé par l'acte 4 de l'épreuve, qui construit là où ces pages existent.

C'est la quatrième fois aujourd'hui que ce piège se referme sur moi, et la première où il se
referme sur une garde que j'écrivais plutôt que sur une mesure que je lisais.

## Ce que ce reçu ne vaut PAS

- **Pas une décision de publication.** Rien n'est fusionné dans `main`.
- **L'indexation reste fermée** : ce lot ne touche aucun fichier d'indexation.
- **Ce lot est empilé**, pas indépendant : il est assis sur `site/insights-directive-explicite`,
  parce que les deux touchent `app/(en)/insights/page.tsx` — l'un sa ligne `robots`, l'autre sa
  ligne `title`. Les empiler évite un conflit plutôt que de le préparer. Publier celui-ci suppose
  donc de publier l'autre d'abord.

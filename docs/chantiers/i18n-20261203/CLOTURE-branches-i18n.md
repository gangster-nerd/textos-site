# Clôture des branches i18n du 03/12/2026 — mesurée, pas décidée

**Date de la mesure** : 10/12/2026. **Base de comparaison** : `origin/main` à `945e74a`.

Deux branches sont closes parce que **leur contenu est déjà sur `main`**, pas parce qu'on
renonce à leur travail. La distinction compte : « abandonné » et « déjà arrivé » se
ressemblent dans un graphe de branches et n'ont rien à voir dans un dossier.

## Ce qui a été mesuré, et pourquoi pas autrement

Le chiffrage en lignes de diff **ment** sur des branches anciennes. `git diff main...branche`
compare à la base commune, qui peut avoir des semaines : il compte comme « ajouté par la
branche » tout ce que la branche porte depuis cette base, y compris ce qui a rejoint `main`
entre-temps par une fusion écrasée.

C'est ce qui s'est produit ici. Le relevé du matin annonçait **9 500 lignes de travail i18n
jamais fusionné**. La mesure de l'après-midi l'a renversé.

La seule mesure honnête est **le contenu du fichier sur la branche contre celui de `main`**,
fichier par fichier :

```
                                      identiques   différents   absents de main
chantier/i18n-sur-main                    61            1             0
chantier/i18n-d1-html-lang                44           12             0
chantier/i18n-projection-langue            0            3             1
site/langue-racine-et-registre-20261201    3           16            19
chantier/i18n-h3-l5-remplace               0            1             0
```

## `chantier/i18n-sur-main` — CLOSE : arrivée

**61 fichiers sur 62 sont identiques à `main`.** Le seul qui diffère est un document de
chantier. Son travail — arborescence de locales, sélecteur, chaînes de layout, suggestion de
langue — est sur `main`, arrivé par un autre chemin que ses commits.

## `chantier/i18n-d1-html-lang` — CLOSE : arrivée, et en retard

44 identiques, 12 différents, et les 12 portent un **état antérieur**, pas un désaccord.
Vérifié sur `components/site/LocaleSwitcher.tsx` et `lib/i18n/layout-strings.ts` : la version
de `i18n-sur-main` **est** celle de `main`, celle de `d1` ne l'est pas.

Et son jeu de fichiers est un **sous-ensemble strict** de celui de `i18n-sur-main` : zéro
fichier propre. Ce n'étaient pas deux chantiers concurrents mais un chantier et sa
continuation, développés sur deux lignes. Leurs seules divergences sont des **ajouts** (la
phrase de suggestion de langue `alsoAvailable`) et **un chiffre corrigé dans un commentaire**
(« 25 des 28 pages » → « 26 des 28 »). Aucun arbitrage à rendre.

## Ce qui n'est PAS clos

- **`chantier/i18n-projection-langue`** : vivant. 4 fichiers, dont `contentLocaleDuTag` —
  la règle nommée de la demande i18n d'origine, sur **aucun** fichier de `main`. Repris par
  fusion à trois sources, parce que la branche a 14 commits de retard et qu'un `checkout` de
  ses versions aurait réécrit ce que `main` a bougé depuis.
- **`chantier/i18n-h3-l5-remplace`** : versé. Il applique H3 — une consigne corrigée est
  marquée **remplacée** là où un agent la lira — à la case L5 de `D1-html-lang.md`.
- **`site/langue-racine-et-registre-20261201`** : vivant et **c'est le vrai dossier**.
  35 fichiers vivants dont **19 absents de `main`** : l'arbre français du site. Il attend,
  sur décision de Marc du 10/12, de passer **après** la PR #30 et d'être rebasé dessus —
  ses routes portent des copies de la logique d'indexabilité d'avant #30, et les faire
  atterrir d'abord dupliquerait en français les défauts que #30 ferme.

## Ce qui n'a PAS été fait

**Les branches ne sont pas supprimées du dépôt distant.** Supprimer une branche est
irréversible en pratique et n'était pas demandé. Ce document les déclare closes ; les
effacer reste une décision de Marc.

## La règle à retenir

Une branche dont le contenu est arrivé autrement n'est pas du travail perdu, et un diff
contre une base commune ancienne ne le dit pas. **Comparer le fichier à `main`, pas la
branche à sa base.**

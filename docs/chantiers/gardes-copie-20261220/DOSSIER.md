# Gardes de copie — ce qui est réparé, et les deux décisions qui restent

Mesuré et écrit le 20/12/2026. Branche `site/gardes-copie-une-declaration`, poussée, **non
fusionnée**. Rien n'est publié : une fusion serait une publication, et c'est une décision de Marc.

---

## 1. Ce qui était cassé, en trois chiffres

| | |
|---|---|
| déclarations concurrentes de la même règle | **2** |
| chaînes servies sur l'accueil FR que la garde ne lisait pas | **8** |
| consommateurs réels de la déclaration, avant ce lot | **0** — son propre banc, sur des chaînes écrites dans le banc |

`lib/i18n/copy-guards.ts` déclarait les motifs d'overclaim par langue, avec le repli des accents et
la table de complétude. Rien ne l'appliquait à la copie du site. En parallèle,
`tests/accueil-fr.test.ts` recopiait six motifs à la main et les appliquait au **texte source** d'un
seul fichier.

**Les deux listes avaient divergé :**

```
copie manuelle   /n°\s?1/i
déclaration      /n°\s?1|nº\s?1|no\.\s?1|#\s?1/i
```

« nº 1 » — l'ordinal masculin U+00BA, celui des claviers espagnols et de beaucoup de copier-coller —
passait. « no. 1 » et « #1 » aussi. La copie manuelle ne repliait pas non plus les accents, donc
`/toutes les réponses/i` était contournable par un texte collé en forme décomposée.

**Et son sujet était trop étroit.** Elle lisait `app/(fr)/page.tsx` et lui seul. Trois chaînes
servies viennent de `lib/i18n/layout-strings.ts`, cinq de `lib/i18n/fr-homepage.ts` — dont les
libellés de capacités, qui sont de la copie commerciale : « Mesure de la présence d'autorité »,
« Part de citation directe »…

### L'épreuve, mesurée, avec son propre export reconstruit

« nº 1 » injecté dans `lib/i18n/fr-homepage.ts` — un fichier que l'ancienne garde ne lisait pas, avec
un caractère que son motif ne portait pas — puis `pnpm build` :

```
banc de la copie servie   ROUGE : « absolute-rank : « nº 1 » »
banc de l'accueil         PASSE : le texte est hors de son sujet
```

Les deux trous se voient d'un coup.

---

## 2. Ce que le lot répare

- **Une seule déclaration.** `accueil-fr.test.ts` garde son sujet — le texte source — et prend sa
  liste à `copy-guards.ts`.
- **Un sujet pour la déclaration.** `tests/gardes-copie-export.test.ts` l'applique à la copie
  **servie** des deux accueils, `out/index.html` et `out/en.html`.
- **Les nuances obligatoires, et pas des exemptions.** « ne garantit pas une citation » déclenche la
  garde `guarantee` sur sa propre surface. Une exemption ordinaire se périmerait en silence le jour
  où la phrase disparaîtrait de la page : la garde resterait levée et ne protégerait plus rien. Ici
  la phrase est retirée du texte avant comparaison **et** son absence est un défaut nommé.
  L'exemption et son motif tombent ensemble.

Portes : `tsc` 0 · `verify:a3r` GREEN · suite complète 76/76 fichiers, 1451 tests.

---

## 3. DÉCISION 1 — quelles surfaces les gardes régissent-elles ?

**Je n'ai pas tranché, et je ne peux pas le trancher.** Voici la mesure sur laquelle trancher.

Gardes déclarées appliquées au texte visible des **42 pages exportées** :

| garde | pages | ce qu'elle attrape en fait |
|---|---|---|
| `superlative-first` | 12 | « the first step », « the first sentence » |
| `client-outcome` | 11 | « revenue » dans une explication |
| `guarantee` | 9 | « does not guarantee », et la **garantie légale** des CGV |
| `competitor-named` | 1 | voir décision 2 |
| **total** | **21 sur 42** | |

Presque tout cela est licite. Un article éditorial explique ; une annexe contractuelle **doit**
parler de garantie légale. **Une garde qui rougit sur la moitié des pages pour des emplois légitimes
se fait désarmer, et une garde désarmée est pire qu'une garde absente.**

Le lot couvre donc les deux seules surfaces dont la copie est commerciale par construction : les deux
accueils. Trois suites possibles, par ordre de coût croissant :

1. **en rester là** — les deux accueils sont gardés, le reste ne l'est pas, et c'est dit ;
2. **déclarer les surfaces commerciales** — `/tarifs`, `/pricing`, l'annexe d'offres — et étendre la
   garde à elles seules ; demande de décider si l'annexe contractuelle en est une ;
3. **régir tout l'export** — demande d'écrire, pour chaque garde, la liste des emplois licites. Les
   quatre gardes ci-dessus en demanderaient au moins une chacune. C'est un travail d'éditorial, pas
   de code.

---

## 4. DÉCISION 2 — un article indexé nomme quatre outils du marché

`out/insights/authority-intelligence-not-ai-seo.html`, servi et indexé, contient :

> « …competitive set — those are legitimate observations and tools like **Profound**, **Peec**,
> **Otterly** and Surfer's AI tracker produce them. »

La règle déclarée dit : *« Nommer un concurrent sur une surface publique engage une comparaison que
rien n'étaye. »* La phrase les nomme, et les qualifie de légitimes.

Trois lectures, et c'est à toi de choisir :

- la règle vise la **copie commerciale**, et un article éditorial qui situe le marché n'en est pas :
  alors la décision 1 doit l'écrire, parce qu'aujourd'hui la règle ne le dit pas ;
- la règle vaut partout : alors la phrase est à reformuler, et c'est une modification éditoriale ;
- la règle visait le **dénigrement ou la comparaison**, pas la mention : alors c'est la règle qui est
  à réécrire, et son libellé actuel est trop large.

Je n'ai rien modifié dans cet article.

---

## 5. Ce que ce dossier ne dit pas

Une liste de hits vide ne dit pas qu'un texte est publiable : elle dit qu'aucun **motif connu** n'y
figure. C'est une condition nécessaire, jamais suffisante. La doctrine du site préfère un faux
positif à un faux négatif (`copy-safety-rules.spec.md` §0), et l'acceptation reste humaine (A1.5).

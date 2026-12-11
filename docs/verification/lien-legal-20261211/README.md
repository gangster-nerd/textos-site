# Lien du pied de page vers `/legal` — reçu du gate du site

- **SHA gaté** : `594d6ea62de2e4b534dcf0f54a6f4c9d6b271104`
- **Arbre** : `7ab80c791fd00a3846cfd956ef6a6120ef5a30ce`
- **Base** : `f1/annexe-offres-20261211` à `4820ca2` (donc au-dessus de l'annexe, pas sur `main`)
- **Résultat** : `pass`, lu dans le reçu et non dans le code de sortie
- **Commande** : `pnpm ci:local` dans `textos-site`, le 11/12/2026
- **Node** : `v24.22.3`, attendu `24`, concorde

Le SHA gaté est celui du commit du lot. Ce reçu lui est ajouté par le commit suivant :
un reçu ne peut pas contenir son propre empreinte.

## Ce que le lot fait

`/legal` existait et n'était atteignable depuis **aucune** page du site —
`grep -rn 'href="/legal"'` ne rendait rien. Le pied de page, rendu par les deux racines
documentaires, le relie désormais.

Le libellé est **« Documents légaux »**, en français, marqué `lang="fr"` dans le document
anglais et non marqué dans le document français. Ce n'est pas un choix de style : c'est la
règle déjà écrite dans `lib/i18n/layout-strings.ts` — *le libellé suit la page* — appliquée
dans le sens qu'elle n'avait jamais eu à prendre. La page est française (`app/(fr)/legal`)
et s'intitule ainsi dans son `<title>` et son `<h1>`.

`foreignLabelLang(documentLocale)` ne pouvait pas l'écrire : son type de retour
`"en" | undefined` inscrivait dans le module l'hypothèse qu'une seule langue étrangère
existe. Elle devient `labelLang(labelLocale, documentLocale)`. Le raisonnement d'origine est
conservé intact dans le commentaire, avec la mesure qui l'a rendu insuffisant.

## Ce que le reçu couvre

Les quatre modes requis (`editorial:off`, `production:off`, `editorial:demo`,
`production:demo`), sans aucun échec.

Mesures lues séparément, chaque code de sortie hors tube :

| étape | code | ce qu'elle dit |
| --- | --- | --- |
| `tsc --noEmit` | 0 | |
| `verify:a3r` | 0 | construit en `CONTENT_PREVIEW_MODE` (45 pages, 12 articles) **puis** lance la suite complète : **62 fichiers, 1132 passés, 41 ignorés** |
| `verify:product-manifest` | 0 | aucun fichier appartenant au produit n'est modifié |
| `verify:delivery --conversion off` | 0 | `Delivery PASS` |
| `scripts/epreuve-lien-legal.sh` | 0 | 6 actes, chaque garantie vue rougir à son retrait |

**Identification de ce vert** : la base nue (`4820ca2`, sans mes fichiers) rend
**61 fichiers / 1120 passés / 41 ignorés**. Avec le lot : **62 / 1132 / 41**. Soit exactement
un fichier et douze tests de plus, à `skipped` inchangé — l'empreinte du banc ajouté. Sans
cette soustraction, « 1132 passés » ne dirait pas que c'est bien MON banc qui a tourné.

## L'épreuve de retrait

`scripts/epreuve-lien-legal.sh` — six actes, tous vus rougir :

1. libellé traduit en « Legal documents » → 3 tests rougissent ;
2. lien retiré (l'état d'avant le lot) → 3 tests ;
3. **marquage de langue retiré** → **1 seul test** le voit. C'est le retrait le plus discret,
   et c'est celui qu'un banc écrit avec `toContain("Documents légaux")` laisserait passer ;
4. instrument neutralisé (`labelLang` rend toujours `undefined`) → 4 tests, dans les quatre
   groupes à la fois ;
5. export appauvri **après reconstruction** → le groupe C rougit, ce que les actes 1 à 4 ne
   prouvaient pas : eux rougissent sur le document rendu, `out/` restant celui d'avant ;
6. dépôt restauré, reconstruit, vert.

Chaque mutation est posée par une ancre dont l'unicité est **assertée**, et le trait muté est
affiché avant la mesure. Une mutation jamais posée rend `vitest` vert, et ce vert se lit à tort
comme « mon témoin ne discrimine pas ». Les codes de sortie sont capturés séparément, jamais
chaînés par `&&` : `grep` rend 1 quand il ne trouve rien, et la chaîne casse alors avant que
l'acte ne tourne — on lit un journal d'une étape précédente en croyant lire le sien.

## Une mesure qui a failli me faire déclarer un défaut

En lançant `vitest run` **seul**, j'ai obtenu 32 échecs dans `a2r-*` et
`insights-html-invariants`. Aucun n'était un désaccord : tous étaient des `ENOENT` sur
`out/insights/*.html`. Ces suites exigent le build `CONTENT_PREVIEW_MODE`, qui seul exporte
les douze articles ; je les avais lancées derrière un build consommateur.
`scripts/verify-a3r.ts` l'écrit en tête, lignes 6 à 11, et construit avant de tester — j'ai
lancé vitest dans l'ordre exact contre lequel ce fichier prévient. Le mode de construction de
`out/` fait partie de la mesure. Vérifié sur la base nue : elle est entièrement verte.

Le banc de ce lot n'ajoute pas cette dépendance — son groupe C lit les deux pages d'accueil,
exportées par les deux modes. C'est noté dans l'en-tête du fichier de test.

## Ce que ce reçu ne vaut PAS

- **Pas une décision de publication.** La branche n'est pas fusionnée dans `main`, et fusionner
  dans `main` est une publication : c'est la décision de Marc.
- **L'indexation reste fermée.** `allowIndexing` n'est pas touché.
- **L'annexe n'est pas touchée.** Son §7 annonce deux plafonds chiffrés par organisation ; cette
  question reste ouverte et n'appartient pas à ce lot. Les cinq fichiers du lot sont
  `lib/i18n/layout-strings.ts`, `components/site/SiteHeader.tsx`,
  `components/site/SiteFooter.tsx`, `tests/lien-legal-pied-de-page.test.tsx` et
  `scripts/epreuve-lien-legal.sh`.
- **Rien n'est déployé.**

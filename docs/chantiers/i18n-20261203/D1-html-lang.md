# D1 — `<html lang>` devient la locale de la page

Branche : `chantier/i18n-d1-html-lang` · commit `8ab982b` · base `6c3add64` (`main`)
Dépôt : `gangster-nerd/textos-site` · aucune PR ouverte (en attente de la demande de F1)

---

## 0. Fiche de chantier — sources lues

> **CORRECTION, et c'est moi qui me suis trompé.** Ma première version de cette fiche déclarait les
> trois sources imposées « absentes du dépôt ». Elles ne le sont pas : je les ai cherchées sur
> `origin/main` de `textos-v0`, et `AGENTS.md` dit explicitement que **`main` n'est pas une
> référence** (section « Numérotation », N2 : « Le tronc est la branche d'intégration en vigueur […]
> `main` n'est pas une référence, quel que soit le réglage de branche par défaut sur GitHub. Une
> session ouverte sur `main` part du tronc »). J'ai mesuré un ref que la doctrine désigne comme non
> autoritatif. Tout est présent sur le tronc.

**Tronc de `textos-v0` : `cert/textos-v1-e2e-20261023` @ `b450886481724b4cd67253891edde53a214981f8`.**

| Source | SHA de blob lu au tronc | Taille |
|---|---|---|
| `AGENTS.md` | `58a01cf9b05f45d08ad8f645577909d1d8340094` | 34 856 o |
| `CLAUDE.md` | `e5d4d50b36c4e4addfad3dcef67d9bf4d2e8a851` | 651 o |
| `docs/engineering/validation-and-certification.md` | `cde4630aa90e5475e04762034ba2216888eaf176` | 10 124 o |
| `docs/missions/INTEGRATION-OPERATING-MODEL.md` | `d1888606382114576a80944a22ec8182c01147a9` | 22 252 o |
| `docs/engineering/capability-first-development.md` | `eb7db0c896caa7da7fb01f2e839b93a2452f67ba` | 7 006 o |
| `docs/design/i18n-20261120/README.md` | `c3683a00fa9599876fe018a3a523b671dbbbe050` | 9 191 o |
| `docs/design/i18n-20261120/DECISIONS-RO.md` | `ee9c8e9f3a70eab5b1393472c52baa64a24d309b` | 20 041 o |
| `src/lib/i18n/locales.ts` | `6409ed6d0763369e500747088a624d210ff766d7` | 2 582 o |
| `src/lib/i18n/catalog.ts` | `f0943f5fe518444074d2ad483d196285372d1e9f` | 2 311 o |
| `src/lib/i18n/translator.ts` | `bcc614d8eb07a2f0731732f11edd0bb9d4ce9187` | 3 637 o |
| `src/lib/i18n/request-locale.ts` | `5027c3df3a744d90900f46ac80d649cf0cefc345` | 4 119 o |

**Écart entre les refs, mesuré** — à remonter, parce qu'il fera trébucher la prochaine session :

```
$ git ls-tree -r --name-only origin/main | grep -c "src/lib/i18n"          → 0
$ git ls-tree -r --name-only <tronc>    | grep -c "src/lib/i18n"          → 9
$ git ls-tree -r --name-only <tronc>    | grep -c "docs/design/i18n-20261120" → 13
AGENTS.md : 8 834 o sur main   /   34 856 o sur le tronc
docs/engineering/, docs/missions/, CLAUDE.md : absents de main, présents au tronc
```

`origin/main` ne porte ni la doctrine d'autonomie (A1–A4), ni « Réutiliser avant de construire »
(O1–O6), ni la numérotation (N1–N6). Un agent qui clone `textos-v0` par défaut atterrit sur `main`
et lit une doctrine de 136 lignes au lieu de celle en vigueur. **Ce n'est pas à moi de corriger**
(`AGENTS.md` est canonique, règle 2), mais tant que le réglage de branche par défaut de GitHub
pointe `main`, chaque nouvelle session repartira du mauvais pied.

**Côté site** : `textos-site` n'a ni `AGENTS.md` ni `CLAUDE.md` (mesuré, absents). Sa doctrine de
validation vit dans le code : `pnpm ci:local` → `pnpm verify:delivery`, et
`.github/workflows/ci.yml` (matrice `off`/`demo` + job indépendant `product-truth`). **Lus.**

**Tension levée.** Ma première version signalait un conflit entre la séquence de sprint
d'`AGENTS.md` (aucun commit sans GO) et la consigne de pousser sans attendre. Le vrai `AGENTS.md`
le tranche lui-même : « La section "Autonomie par défaut" est cette délégation pour tout chantier
issu d'une spécification validée. Le plan, le diff et les sorties brutes de vérification sont
publiés dans la PR […] L'agent n'attend pas sa lecture pour avancer, sauf sur un point de la liste
A1. » Commit + push sur branche isolée, sans fusion, sont donc couverts. **Il n'y avait pas de
tension : il y avait une doctrine que je n'avais pas lue.**

## 1. L'état mesuré du site — ce qui diffère du relevé transmis

Mesuré sur l'**export statique réel** (`out/**.html` après `pnpm build`) au SHA `6c3add64`, pas
sur les fichiers source : les commentaires de ce dépôt sont en français et faussent toute
heuristique lexicale appliquée au code.

**Confirmé :** pile Next.js `^15.1.6` / React `^19` ; **aucune bibliothèque i18n** (mesuré sur
`package.json`, `grep -nE "i18n|intl|next-intl|lingui|react-i18next|negotiator|formatjs|paraglide"`
→ exit 1) ; aucune configuration i18n dans `next.config.mjs` ; `lib/i18n/` ne contenait qu'un
fichier (`fr-homepage.ts`) ; `app/layout.tsx:45` rendait `<html lang="en">` en dur ;
`app/page.tsx` contient zéro élément `<html>` ; `app/page.tsx:88` portait `<main … lang="fr">` ;
`tests/accueil-fr.test.ts:37` mesurait une chaîne de source sur un autre élément.

**À corriger — le rapport de force est inversé.** Le relevé transmis dit « le site est français
avec une page anglaise ». L'export dit le contraire :

| Langue du contenu rendu | Pages | `<html lang>` au SHA `6c3add64` |
|---|---|---|
| **Français** | `/`, `/legal`, `/legal/cgv` | `en` — **FAUX sur les 3** |
| **Anglais** | `/en`, `/faq`, `/faq/[slug]`, `/insights`, `/methodology/*` (4), `/privacy`, `/request-measurement`, `/request-measurement/received`, `/authors/marc-prempain`, `/reference-preview/*` (3), `/404` | `en` — juste sur les 19 |
| **Document d'erreur Next** | `/insights/__empty_insights__`, `/insights/topic/*` (8) | **attribut absent** |

Le site est donc **anglais avec trois pages françaises**, dont les **CGV** (580 occurrences de
mots fonctionnels français dans son `<main>`) — le document le plus contraignant du site était
déclaré anglais. Le défaut est plus étroit en nombre de pages que décrit, et plus grave en nature.

**Second défaut, non signalé dans le relevé :** 9 pages exportées n'ont **aucun** `lang` — elles
sont le document d'erreur de Next (`<html id="__next_error__">`), produit par les `notFound()`
intentionnels des hubs de sujet vides (`app/insights/topic/[slug]/page.tsx:77,85,95`). Elles sont
`noindex`. **Hors périmètre de D1, non corrigé, nommé ici.** À noter : `next build` les annonce
« prerendered as static HTML » — un rapport de build vert qui n'atteste pas ce qu'il semble
attester, exactement la classe de défaut de ce lot.

---

## 2. Ce que fait le lot

1. **Une racine documentaire par locale**, via groupes de routes : `app/(fr)/layout.tsx`,
   `app/(en)/layout.tsx`. Un groupe `(x)` **n'apparaît dans aucune URL** — les 28 pages gardent
   l'adresse qu'elles avaient. **Aucune décision SEO n'est prise ici.** Deux racines imposent de
   retirer `app/layout.tsx` : Next.js interdit un layout racine au-dessus d'une autre racine.
2. **La locale devient une valeur** — `lib/i18n/locales.ts` (`LOCALES`, `Locale`,
   `DEFAULT_LOCALE`, `localeRouteGroup`), rendue par `components/site/SiteDocument.tsx`
   (`<html lang={locale}>`).
3. **Le texte du layout suit la locale** — `lib/i18n/layout-strings.ts` : lien d'évitement
   (« Aller au contenu » / « Skip to content ») et `aria-label` de navigation.
   **Les libellés de destination restent anglais**, et sont marqués `lang="en"` hors document
   anglais : les pages derrière eux *sont* anglaises, un libellé traduit mentirait sur sa
   destination. Le jour où ces pages existent en français, le libellé suit la page.
4. **`app/not-found.tsx` rend son propre document.** Régression **mesurée** : placé dans un groupe
   de locale, il cesse d'être le 404 global et `out/404.html` retombe sur le 404 interne de Next
   — « 404 This page could not be found. », **sans `lang`**, donc pire que l'état d'origine.
5. **Résolution route → fichier centralisée** — `lib/routes/page-file.ts`. Six endroits
   reconstruisaient `app/<segments>/page.tsx` à la main ; un `routeExists()` répondant `false`
   aurait éteint les CTA **en silence**.
6. **Ce que je n'ai pas touché, et pourquoi** : le titre et la description publics restent
   identiques octet pour octet (`lib/config/root-metadata.ts`). Les localiser est une décision
   éditoriale, pas une correction d'accessibilité. Aucun prix, aucun plafond, aucune offre,
   aucune disponibilité n'est touché.

---

## 3. Le garde-fou — `tests/html-lang.test.tsx`, 19 tests

- **A. Le document RENDU** — `renderToStaticMarkup` des **vrais layouts racine** + `cheerio`, puis
  lecture de l'attribut `lang` de l'élément `<html>` obtenu. Exactement un `<html>`. Aucune
  assertion sur un fichier source.
- **B. L'ARTEFACT EXPORTÉ** — relecture de `out/**.html`, **28 pages**. La locale attendue est
  **dérivée** du groupe porteur (`routeLocale`), jamais d'une table écrite à la main qui pourrait
  rester juste pendant que le site dérive. Les documents d'erreur Next sont **identifiés
  positivement** et leur `noindex` est asserté — une exclusion non assise serait le trou qu'on
  remplace.
- **C. Un garde-fou de source, nommé comme tel et secondaire** : aucun littéral `lang="…"` sur un
  `<html>` dans `app/` ou `components/`. Il ne prouve rien seul ; il attrape la réintroduction.

**Un stub de test déclaré** : `geist/font/*` passe par `next/font/local`, irrésolvable hors
compilateur Next — sans alias, aucun layout racine n'est rendable en test et les garde-fous de
locale retomberaient sur des chaînes de source. Le stub ne fournit **qu'un nom de variable CSS** :
il ne peut pas faire passer un test de locale qui échouerait en production
(`tests/stubs/geist-font.ts`).

**Vérifié par mutation**, pas affirmé :

| Mutation | Résultat |
|---|---|
| `<html lang="en">` codé en dur dans `SiteDocument` | **4 tests rouges**, dont `AssertionError: expected 'en' to be 'fr'` sur le document rendu |
| `not-found.tsx` cesse de rendre son document | **5 tests rouges**, dont `404.html : <html> sans attribut lang` sur l'export réel |

---

## 4. Capability Impact Map

Format imposé par `docs/engineering/capability-first-development.md`
(blob `eb7db0c8`, « Format minimal de Capability Impact Map »).

**Résultat attendu pour l'utilisateur** : un visiteur dont le lecteur d'écran, le navigateur ou le
moteur de recherche lit une page du site reçoit la langue réelle de cette page, dès le premier
élément du document.
**Critère d'acceptation indépendant du code écrit** : dans le HTML livré, l'attribut `lang` de
`<html>` est égal à la langue du contenu rendu de la page, sur les 28 pages exportées.

| Capacité existante / source code | Contribution attendue | Obligation / omission autorisée | Consommateurs | Preuve de validation |
|---|---|---|---|---|
| `app/layout.tsx` (supprimé) — unique racine documentaire, `lang="en"` littéral | Remplacée par une racine par locale ; la langue devient une valeur | **Obligatoire.** Next.js interdit un layout racine au-dessus d'une autre racine : la suppression n'est pas un choix de style | toutes les pages | `tests/html-lang.test.tsx` A ; `pnpm build` vert ; garde C (aucun littéral `lang` sur `<html>`) |
| `textos-v0` `src/lib/i18n/locales.ts` (blob `6409ed6d`) — table fermée des langues d'**interface** | **Forme et doctrine réutilisées, table NON dérivée** : `CONTENT_LOCALES` nomme un troisième axe (langue du contenu publié) | **Omission justifiée** : dériver la table produit serait la dérivation que sa doctrine interdit (« Les deux tables sont indépendantes par construction ») | `layout-strings`, `page-file`, les deux racines | provenance en en-tête de `lib/i18n/locales.ts` (dépôt, tronc, blob) ; §5 |
| `textos-v0` `src/lib/i18n/request-locale.ts` (blob `5027c3df`) — `negotiateFromAcceptLanguage`, fonction pure | **Aucune dans D1** : D1 ne négocie rien | **Omission explicite.** Portable, mais son appelant ne l'est pas sous `output: "export"` | — (lot L5) | §5 ; mesure `output: "export"` dans `next.config.mjs` |
| `components/site/SiteHeader` / `SiteFooter` | Reçoivent la locale ; `aria-label` traduits, libellés de destination marqués `lang="en"` hors document anglais | **Obligatoire** pour le texte du layout. **Omission justifiée** pour les libellés de destination : les pages derrière eux sont anglaises | toutes les pages | `tests/html-lang.test.tsx` A (aria-label par locale) ; `tests/privacy-footer.test.tsx` (montage vérifié **sur le rendu**, plus sur une chaîne de layout) |
| `app/not-found.tsx` | Rend son propre document, avec cadre et locale | **Obligatoire.** Dans un groupe de locale il cesse d'être le 404 global : `out/404.html` perd son `lang` | 404 de tout le site | `tests/html-lang.test.tsx` B ; mutation 2b (5 rouges) |
| `lib/conversion/delivery-context.ts` → `routeExists` | Résolution déléguée à `lib/routes/page-file` | **Obligatoire.** Un chemin reconstruit à la main répondrait `false` partout et éteindrait les CTA **sans rien casser** | CTA de toutes les pages et documents | `verify:delivery` off **et** demo, `exit 0` ; `tests/measurement-request.test.ts` |
| `lib/content/attribution-manifest.ts` → `routedCollections` | idem | **Obligatoire**, même raison : une collection sans route sortirait du manifeste en silence | manifeste d'attribution | `tests/attribution-manifest.test.ts` ; `postbuild` → « 5 entrée(s) publiée(s) » |
| `app/sitemap.ts`, `app/robots.ts`, `app/llms.txt/route.ts` | **Inchangés**, laissés à la racine de `app/` | **Omission explicite** : ce ne sont pas des pages, ils n'ont pas de layout et doivent servir `/robots.txt`, `/sitemap.xml` | moteurs, agents | `pnpm build` les liste ; `out/robots.txt` lu |
| `product-manifest` / job CI `product-truth` | **Non touchés** : aucun prix, plafond, offre ni disponibilité | **Obligatoire** (frontière §6) | pages publiques | `pnpm verify:product-manifest` `exit 0`, 17 provenances résolues |
| URL publiques (28) | **Inchangées** — groupes de routes invisibles dans l'URL | **Obligatoire** : changer une URL serait une décision SEO, hors D1 | visiteurs, moteurs, liens entrants | `tests/html-lang.test.tsx` B énumère les 28 chemins exportés |

**Retrait de capacité : aucun.** **Capacité créée** : déclarer la langue d'un document, et
l'attester sur le rendu.

**Limite explicite** : D1 ne traduit aucune page. Il corrige la déclaration de langue. Les 9
documents d'erreur Next sans `lang` restent sans `lang` (identifiés et `noindex`, §1).

---

## 5. État de l'art (O6)

> **CORRECTION.** Ma première version a cherché l'open source d'abord et a conclu « aucune
> dépendance ». La conclusion tient, la méthode était fausse : **O1 impose de chercher TextOS
> lui-même en premier**, et il y a un chantier d'internationalisation complet dans `textos-v0` que
> j'avais déclaré inexistant faute d'avoir lu le bon ref. Section refaite dans l'ordre d'O1 et au
> format imposé par O6.

### Requêtes faites

**O1.1 — TextOS lui-même** (ce que j'avais manqué) :
```
git ls-remote --heads origin | grep -iE "i18n|lane-i18n"
git ls-tree -r --name-only <tronc> | grep "src/lib/i18n"
git ls-tree -r --name-only <tronc> | grep "docs/design/i18n-20261120"
git show <tronc>:docs/design/i18n-20261120/{README,DECISIONS-RO}.md
git show <tronc>:src/lib/i18n/{locales,catalog,translator,request-locale}.ts
git show <tronc>:AGENTS.md
```
**O1.2 / O1.3 — open source et état de l'art** (recherches web) :
```
« Next.js 15 App Router multiple root layouts route groups html lang per locale »
« next-intl vs next-i18n-router vs paraglide-js Next.js 15 App Router static export output export »
« vercel.json redirects has header accept-language static site locale routing »
```
Aucune requête ne contenait de nom de client, de secret, de donnée client ni de code propriétaire.

### Candidats

| Candidat (lien, version ou SHA) | Licence | Vitalité | Adéquation | Décision | Raison |
|---|---|---|---|---|---|
| **`textos-v0` `src/lib/i18n/locales.ts`** — tronc `b450886`, blob `6409ed6d` | interne | vivant, au tronc | **Forme** : oui. **Table** : non | **s'inspirer** | Table fermée, `as const`, une seule porte dans le type : repris. La table elle-même nomme la langue d'**interface** d'un opérateur ; la vitrine n'en a pas. Dériver l'une de l'autre est ce que sa propre doctrine interdit |
| **`textos-v0` `src/lib/i18n/request-locale.ts`** — blob `5027c3df` | interne | vivant, au tronc | **Oui, et c'est la trouvaille** | **adopter — au lot L5, pas ici** | `negotiateFromAcceptLanguage` et `resolveInterfaceLocale` sont des **fonctions pures** : aucun import hors `./locales`, aucune lecture de base, d'en-tête ou de cookie. Transposables tel quel. D1 ne négocie rien : l'adopter ici serait du code mort |
| **`textos-v0` `src/lib/i18n/translator.ts`** — blob `bcc614d8` | interne (dépend de `use-intl`) | vivant, au tronc | partielle | **s'inspirer** | Sa décision de conception vaut pour le site (traducteur **passé en paramètre**, pas de contexte React, parce que la copie est composée côté serveur). Mais il exige `use-intl`, que le site n'a pas, et D1 n'a aucune chaîne à pluraliser |
| **`textos-v0` `src/lib/i18n/catalog.ts`** — blob `f0943f5f` | interne | vivant, au tronc | non | **écarter pour D1** | `import` statique de `messages/{fr,en}.json` **du produit** (64 Ko / 58 Ko) : les chaînes du produit ne sont pas celles du site. Le **motif** est à reprendre au lot L3 : français comme type de référence, et garde refusant une clé présente dans une langue et absente dans l'autre |
| **`use-intl` 4.15.1** (épinglé côté produit) | MIT | publiée < 12 mois, mainteneur actif, large adoption | oui au lot L3 | **écarter pour D1** | ICU MessageFormat via `Intl.PluralRules`. D1 pose 3 chaînes de cadre sans pluriel ni interpolation : l'introduire ici serait une dépendance pour un besoin qui n'existe pas encore. **Candidat n°1 au lot L3**, et déjà payé en diligence par le produit |
| **`next-intl`** | MIT | active | non | **écarter** | Son routage passe par un **middleware**, que `output: "export"` ne peut pas exécuter, et il impose `app/[locale]/…` donc des **URL préfixées** : décision SEO, pas correction d'accessibilité |
| **`next-i18n-router`** | MIT | active | non | **écarter** | Repose sur un proxy / `middleware.js` : conflit direct avec `output: "export"` |
| **Paraglide (inlang)** | permissive | active | **non établie** | **écarter, sans l'affirmer** | Je n'ai pas trouvé de source attestant son comportement en export statique. Je ne l'écarte pas sur le fond : je l'écarte faute de preuve, et je le dis |
| **Groupes de routes Next.js 15** | plateforme | — | **oui** | **adopter** | Plusieurs racines documentaires, donc un `<html lang>` par page, **sans changer une seule URL** et sans code tiers |

### Décision, prise seule et consignée (O5)

**Aucune dépendance ajoutée.** `package.json` et `pnpm-lock.yaml` : aucune différence avec
`6c3add64`. C'est un choix O5 du périmètre de l'agent ; aucun point de la liste A1 n'est touché —
aucune licence non permissive, aucun service tiers, aucun coût récurrent.

**Ce que D1 a réutilisé**, et c'est la vraie contribution de cette section : la **doctrine** du
socle produit — trois axes de langue nommés et jamais dérivés l'un de l'autre, table fermée, échec
plutôt que repli silencieux — citée en en-tête de `lib/i18n/locales.ts` avec dépôt, tronc et blob
d'origine (O4 : « Du code copié ou embarqué garde sa licence, l'URL de la source et le SHA
d'origine en en-tête »).

### Vérifications O3

- **Licence** : sans objet, rien d'adopté. Les candidats écartés sont tous permissifs (MIT).
- **Sécurité** : `pnpm audit` → **51 vulnérabilités (3 basses, 25 modérées, 20 hautes, 3 critiques),
  exit 1 — sortie identique au SHA `6c3add64`.** Lockfile inchangé : **ce lot n'ajoute, ne retire
  et ne déplace aucune vulnérabilité.** Dette préexistante, signalée, non traitée ici.
- **Compatibilité** : **écart à signaler** — O3 exige « Node 24 » ; `textos-site` épingle
  `node-version: 22` dans `.github/workflows/ci.yml` et le conteneur exécute v22.23.5. Préexistant,
  hors périmètre de D1, à remonter. ESM / `.mts` conservé ; `output: "export"` préservé, aucun
  runtime serveur introduit.
- **Données** : aucune donnée ne sort vers un tiers. Aucun appel payant, aucune traduction
  automatique.

### Réponse à la question de F1 : ce que le socle produit donne au site, et ce qu'il ne donne pas

**Il donne** — mesuré par lecture des quatre modules :
1. **La fonction de négociation, portable telle quelle.** `negotiateFromAcceptLanguage` est pure et
   n'importe que `./locales` : tri stable par `q` décroissant, comparaison de la **sous-étiquette**
   de langue et non de la région (`en-GB` → `en`), `*` traité comme « pas une préférence ». C'est
   exactement ce que le lot L5 doit faire, déjà écrit et déjà testé
   (`request-locale.test.ts`, blob `215d1ab4`).
2. **La cascade, et son vocabulaire** : `user → organization → browser → default`, avec la **source**
   tracée (`LocaleSource`) pour que l'écran puisse dire d'où vient la langue. Sur la vitrine,
   `organization` n'a pas de sens et `user` devient le sélecteur visible — la forme transpose, deux
   échelons sur quatre restent.
3. **La doctrine des axes de langue**, reprise en en-tête de `lib/i18n/locales.ts`, et le critère
   d'ajout d'une langue (D2) dont la deuxième condition se transpose en une contrainte dure pour le
   site : **publier une page qui promet la mesure d'un marché que le produit ne sait pas mesurer
   ferait dépasser le site au-delà du produit**, ce que le job `product-truth` refuse déjà.
4. **Un motif de catalogue** pour L3 : français comme type de référence, garde de couverture
   refusant une clé présente dans une langue et absente d'une autre, échec plutôt que repli.
5. **Les scripts de mesure** (`docs/design/i18n-20261120/mesure-*.{ts,mjs}`) : ils lisent le code
   par son AST. Réutilisables pour chiffrer les chaînes du site au lot L3, sans rien réécrire.

**Il ne donne pas** :
1. **Rien sur `<html lang>`.** Le problème de D1 — une racine documentaire, N locales, sans changer
   d'URL — n'est traité nulle part dans le socle. Le produit a son propre layout et n'a pas eu ce
   défaut à corriger.
2. **Aucun point d'appel sous `output: "export"`.** `resolveInterfaceLocale` est appelée *par
   requête*. La vitrine n'a pas de requête : elle a des fichiers. La fonction est portable, son
   appelant ne l'est pas. **C'est la seule vraie différence d'architecture entre les deux dépôts**,
   et c'est elle qui fait de L5 une mesure avant d'être une implémentation.
   *(REMPLACÉ le 03/12/2026 : L5 a été livré sans cette mesure — voir `L5-suggestion-de-langue.md`.
   La différence d'architecture reste vraie ; la conséquence qu'on en tirait ne l'est plus.)*
3. **Aucune dimension de langue du CONTENU au sens du site.** Côté produit, la langue du client est
   une colonne de base sur une quinzaine de tables. Côté site, c'est du frontmatter Markdown dans
   `content/` et `content-bundles/`. Rien à raccorder : c'est à écrire (L3).
4. **Rien sur `hreflang`, `sitemap` par locale, ni référencement.** Le produit est
   `noindex, nofollow` par décision ; il n'a jamais eu à poser ces questions. **Et la conclusion de
   son arbitrage D1 ne se transporte donc pas** : il a écarté les URL préfixées « parce que le
   référencement ne compte pas ». Sur la vitrine il compte. La question devra être reposée, pas
   héritée.
5. **Aucun catalogue de chaînes utilisable.** 64 Ko de français produit, 58 Ko d'anglais produit :
   ce sont les mots d'une interface d'opérateur, pas ceux d'une page vitrine.

**Conséquence sur la frontière entre les deux dépôts — pour la décision que F1 remontera.** Il
n'existe aujourd'hui **aucun lien de paquet** : `textos-site/package.json`,
`pnpm-workspace.yaml` et `tsconfig.json` ne mentionnent pas `textos-v0` (mesuré, `grep` exit 1). La
pratique établie du site est la **copie avec provenance en en-tête** — `ProductProof.tsx`,
`ProductProofEvidence.tsx`, `ProductProofObservations.tsx` citent déjà « textos-v0 @ 2f86435 » —
et c'est exactement la forme qu'O4 prescrit. **Pour L5, la copie d'une fonction pure de 50 lignes
avec son test et sa provenance est la réponse proportionnée** ; publier le socle en paquet partagé
serait la réponse structurelle, et c'est une décision qui n'est pas la mienne. Je recommande la
copie avec provenance, et je signale que si un troisième consommateur apparaît, la décision de
paquet devra être prise plutôt que repoussée.

---

## 6. Sorties brutes

### Sources imposées absentes de `textos-v0` @ `91b6180b`

```
$ git -C /home/user/textos-v0 rev-parse HEAD
91b6180b9b7976152e0f40497b7f723c180c6629

$ find . -path ./.git -prune -o -type f \( -name 'validation-and-certification*' \
    -o -name 'INTEGRATION-OPERATING-MODEL*' -o -name 'capability-first-development*' \) -print
(aucune sortie)

$ ls -la docs/engineering docs/missions
ls: cannot access 'docs/engineering': No such file or directory
ls: cannot access 'docs/missions': No such file or directory

$ ls -la src/lib/i18n/
ls: cannot access 'src/lib/i18n/': No such file or directory

$ grep -rn "negotiateFromAcceptLanguage" . --exclude-dir=.git
(aucune sortie)

$ grep -rni "accept-language" . --exclude-dir=.git
(aucune sortie)

$ find . -path ./.git -prune -o \( -iname '*i18n*' -o -iname '*locale*' \) -print
./changes/content-impact/2026-08-25-statement-strength-i18n-1-method-lineage.json
```

### Export audité — avant / après, mêmes 28 pages

**Avant** (`6c3add64`) : `/` `html@lang=en` `main@lang=fr` → FR · `/legal` `en` → FR ·
`/legal/cgv` `en` → FR · 19 pages `en` → EN · 9 pages `lang` absent.

**Après** (`8ab982b`), trace du test B, page par page :

```
404.html: lang="en"
authors/marc-prempain.html: lang="en"
en.html: lang="en"
faq.html: lang="en"
faq/does-textos-automatically-verify-claims.html: lang="en"
index.html: lang="fr"
insights.html: lang="en"
insights/__empty_insights__.html: document d'erreur Next (noindex) — hors périmètre locale
insights/topic/authority-observation.html: document d'erreur Next (noindex) — hors périmètre locale
insights/topic/claim-evidence-and-truth-check.html: document d'erreur Next (noindex) — hors périmètre locale
insights/topic/generation-and-publication.html: document d'erreur Next (noindex) — hors périmètre locale
insights/topic/how-we-build.html: document d'erreur Next (noindex) — hors périmètre locale
insights/topic/measurement-mechanics.html: document d'erreur Next (noindex) — hors périmètre locale
insights/topic/opportunity-and-decision.html: document d'erreur Next (noindex) — hors périmètre locale
insights/topic/product-doctrine.html: document d'erreur Next (noindex) — hors périmètre locale
insights/topic/quality-ledger-and-provenance.html: document d'erreur Next (noindex) — hors périmètre locale
legal.html: lang="fr"
legal/cgv.html: lang="fr"
methodology/authority-presence.html: lang="en"
methodology/direct-indirect-total.html: lang="en"
methodology/measurement-quality-ledger.html: lang="en"
methodology/not-observable-is-not-zero.html: lang="en"
privacy.html: lang="en"
reference-preview/2026-09-13-rates-v1.html: lang="en"
reference-preview/no-affirmation-without-evidence.html: lang="en"
reference-preview/quality-ledger-observation.html: lang="en"
request-measurement.html: lang="en"
request-measurement/received.html: lang="en"
```

### Mutation 1 — `<html lang="en">` codé en dur dans `SiteDocument`

```
     × app/(fr)/layout.tsx rend <html lang="fr"> 28ms
     × app/(fr)/layout.tsx ne déclare AUCUNE autre locale sur <html> 5ms
     × SiteDocument rend la locale reçue (fr), sans valeur en dur 2ms
     × aucun fichier de app/ ou components/ ne code <html lang="…"> en dur 7ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 4 ⎯⎯⎯⎯⎯⎯⎯
AssertionError: expected 'en' to be 'fr' // Object.is equality
AssertionError: expected 'en' not to be 'en' // Object.is equality
AssertionError: expected 'en' to be 'fr' // Object.is equality
AssertionError: lang codé en dur sur <html> : components/site/SiteDocument.tsx
      Tests  4 failed | 15 passed (19)
```

### Mutation 2 — `app/not-found.tsx` cesse de rendre son document

```
--- out/404.html  html@lang=(absent)
Page not foundThe page you requested does not exist.…
     × app/not-found.tsx rend <html lang="en"> 6ms
     × app/not-found.tsx rend le lien d'évitement dans sa locale 3ms
     × app/not-found.tsx rend l'aria-label de navigation dans sa locale 1ms
     × chaque page exportée déclare la locale du groupe qui la porte 4ms
     × out/404.html porte le cadre du site et une locale 2ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 5 ⎯⎯⎯⎯⎯⎯⎯
AssertionError: 404.html : <html> sans attribut lang: expected undefined to be truthy
AssertionError: expected undefined to be 'en' // Object.is equality
      Tests  5 failed | 14 passed (19)
```

### Portes réelles du dépôt — les deux modes, comme la CI

```
$ pnpm verify:delivery --conversion off
Delivery PASS — .artifacts/local-ci/8ab982bdefb155d7c53d5fb3817ad9f1d89d86f8.json
EXIT=0

$ pnpm verify:delivery --conversion demo
Delivery PASS — .artifacts/local-ci/8ab982bdefb155d7c53d5fb3817ad9f1d89d86f8.json
EXIT=0

$ pnpm verify:product-manifest
✅ Aucune affirmation du site ne dépasse le manifeste produit ; 17 provenance(s) résolue(s).
ℹ️  6 écart(s) rapporté(s) attendent une décision, pas une correction automatique.
EXIT=0
```

Reçu `8ab982b…` : `"result": "pass"`, `"failures": []`, `required: [editorial:demo,
production:demo]`, `fresh: true` pour les deux worktrees, toutes les étapes `exit 0`.
`verify:a3r` exécute lui-même `pnpm typecheck`, `pnpm build`, **`pnpm vitest run`** et
`pnpm validate:jsonld` (`scripts/verify-a3r.ts:64,78,83,86`) — **la suite de tests est donc verte
dans l'environnement gouverné de la porte.**

### `pnpm vitest run` hors porte — condition à reporter

```
ÉCHECS BASELINE (6c3add64) : 34   ÉCHECS BRANCHE (8ab982b) : 34

=== NOUVEAUX ÉCHECS INTRODUITS (0) ===
(aucun)

=== ÉCHECS BASELINE DISPARUS (0) ===
(aucun)
```

**Condition :** un `pnpm vitest run` nu, sans l'environnement de livraison, montre
**34 échecs — au SHA `6c3add64` comme sur la branche, jeu identique** (famille
`a2r-*` / `insights-html-invariants`, qui attend 12 fichiers HTML d'insights publiés alors que le
corpus est entièrement en brouillon). **Zéro échec introduit, zéro réparé.** Ce n'est pas « la
suite est rouge » : c'est « la suite nue est rouge, de la même façon qu'avant, et la porte qui
compte est verte ».

### `pnpm audit` — dette inchangée

```
$ pnpm audit                      # branche 8ab982b
51 vulnerabilities found
Severity: 3 low | 25 moderate | 20 high | 3 critical
EXIT=1

$ pnpm audit                      # baseline 6c3add64
51 vulnerabilities found
Severity: 3 low | 25 moderate | 20 high | 3 critical

$ diff <(git show 6c3add64:package.json) package.json
AUCUNE différence dans package.json
AUCUNE différence dans pnpm-lock.yaml
```

### Interdits de Marc — contrôle sur l'export public

```
$ grep -rl "<SHA du dépôt>\|<identifiant de session>" out/
(aucune sortie — aucun identifiant interne dans l'export)

$ grep -ril "<nom de l'organisation interdite>" out/ lib/ app/ components/ tests/ content/ content-bundles/
(aucune sortie)
# Le MOTIF est rédigé ici comme le sont le SHA et l'identifiant de session deux lignes plus
# haut : ce dépôt est public, et transcrire le motif publierait le nom que l'interdiction
# protège. La valeur de preuve est le compte — zéro — jamais la chaîne cherchée.

$ grep -riEl "neon\.tech|postgres://|DATABASE_URL" out/
(aucune sortie)

$ grep -rhoE "(\+33|0[1-9])([ .-]?[0-9]{2}){4}" out/ | sort -u
0123456789      → "0123456789"!==Object.getOwnPropertyNames(e)…   (interne d'un bundle JS)
0282346638      → float32:[-34028234663852886e22,…]               (interne d'un bundle JS)
06-20250818     → t.version="19.2.0-canary-0bdb9206-20250818"      (version React)
0719925474      → 9007199254740991                                 (Number.MAX_SAFE_INTEGER)
→ aucun numéro de téléphone réel.

$ grep -rhoE "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}" out/ | sort -u
<courriel personnel de Marc>          ← PRÉEXISTANT, voir §7
```

---

## 7. Constat à remonter à Marc — PRÉEXISTANT, hors de mon write-set

En contrôlant l'interdit n°1 sur l'export, j'ai trouvé **les coordonnées personnelles de Marc dans
le HTML construit** :

- son **adresse de courriel personnelle** — 5 occurrences dans `legal/cgv.md`, rendues en
  `mailto:` dans `out/legal/cgv.html` et `out/legal/cgv.txt` ;
- une **adresse postale** et le numéro **SIREN** dans la même clause d'identification de l'Éditeur.

**Préexistant, pas introduit par ce lot** : `git show 6c3add64:legal/cgv.md | grep -c` → `5`.
Ma branche ne touche ni `legal/cgv.md` ni aucun contenu.

**CORRECTION DU 03/12/2026 — cette fiche concluait faux, et la faute est de la même famille que
celle qu'elle décrit.**

Le paragraphe d'origine disait : *l'export porte `User-Agent: * / Disallow: /` et
`<meta name="robots" content="noindex, nofollow">`, aucun déploiement de production n'existe, **ce
n'est donc pas une fuite en cours — c'est une fuite armée**.*

**C'était faux.** `Disallow` et `noindex` sont des **demandes adressées aux robots**. Elles ne
contrôlent aucun accès : elles n'empêchent personne d'ouvrir une URL, et elles ne disent rien de ce
qui est lisible ailleurs. Ce qu'elles établissent est « non indexé », **jamais « non exposé »**.

Et le fait qui tranche n'est pas dans l'export : **ce dépôt est public.** `legal/cgv.md` portait
l'adresse personnelle en clair, lisible par quiconque sur GitHub, indépendamment de toute directive
aux robots et indépendamment de l'existence d'un déploiement. **L'exposition était donc EN COURS**,
depuis que le fichier existait là — pas armée pour plus tard.

J'ai pris une protection DÉCLARÉE pour une protection EFFECTIVE. C'est exactement ce que cette même
fiche reproche ailleurs, et c'est la même erreur que transcrire un motif de recherche dans un
document public en croyant documenter un contrôle.

**Ce qui reste vrai du paragraphe d'origine** : la publication aggraverait l'exposition en la rendant
indexable et en l'offrant à un public qui ne lit pas les dépôts. Une aggravation n'est pas un début.

**Tension que je ne tranche pas** : l'interdit de Marc (« mon adresse mail […] et mon adresse ne
doivent jamais être visible sur le site ») et l'obligation légale d'identification de l'éditeur et
de moyen de contact dans des CGV de vente en ligne pointent en sens opposés. **C'est une décision
de Marc, pas une correction d'agent**, et elle porte sur du contenu légal hors de mon write-set.
Je ne l'ai pas modifié.

**Options, pour que la décision soit prête** (je ne recommande qu'au plan technique) :

| Option | Conséquence |
|---|---|
| **A.** Adresse de contact dédiée (`contact@`/`legal@` sur un domaine), adresse de domiciliation d'entreprise | **Recommandée au plan technique** : satisfait l'identification exigée *et* l'interdit, sans retirer de clause. **MESURÉ le 03/12 : les deux domaines nommés dans ce dépôt sont inutilisables** — l'un n'a aucun enregistrement MX, l'autre n'existe pas. « Exige un domaine » n'est donc pas une formalité : il faut un domaine dont on a ÉTABLI qu'il reçoit du courrier, et l'établir demande un envoi réel. |
| **B.** Statu quo | Les coordonnées personnelles deviennent publiques et indexables dès la publication. |
| **C.** Retirer les coordonnées des CGV | Risque de non-conformité des CGV. **Décision juridique, pas technique** — je ne peux pas l'évaluer. |

**Tant qu'aucune option n'est retenue, aucune publication ne devrait être approuvée.** Je le
signale une fois ; je continue le reste.

---

## 8. Plan des lots suivants — SOUMIS, aucun commencé

> **Mis à jour après lecture du chantier i18n produit.** Trois changements : L5 **réutilise** la
> fonction pure du produit au lieu de l'écrire (O1) ; la question des URL préfixées est **reposée**
> et non héritée, parce que l'arbitrage produit l'a écartée au motif que son application est
> `noindex` — ce qui ne vaut pas pour la vitrine ; et le critère d'ajout d'une langue (D2) devient
> une **contrainte dure** du site, pas une préférence : une page qui promet la mesure d'un marché
> que le produit ne sait pas mesurer ferait dépasser le site au-delà du produit, ce que le job CI
> `product-truth` refuse déjà. Le périmètre reste disjoint : le chantier produit a écrit noir sur
> blanc que « le site public `textos-site` est un autre dépôt et un autre chantier »
> (`README.md` du chantier i18n, « Limites de l'étude »).


Un préalable de mécanisme, mesuré, qui réordonne la suite : **`next.config.mjs` porte
`output: "export"` (INV-1 de `site-runtime-architecture.spec.md`).** Un export statique n'a
**aucun runtime serveur**, donc **aucun middleware** — et c'est le middleware que toutes les
bibliothèques de négociation utilisent. La négociation `Accept-Language` **n'est pas impossible**,
mais elle ne peut pas être faite *dans Next* dans cette configuration : elle se fait au-dessus, à
la couche de routage de la plateforme, ou pas du tout. **Cela ne retire aucune capacité ; cela en
change le point d'implémentation**, et cela déplace la négociation **après** le sélecteur, parce
qu'une négociation sans endroit où envoyer le visiteur et sans moyen de la contredire n'a pas de
sens.

| # | Lot | Pourquoi là | Dépend de |
|---|---|---|---|
| **L2** | **Arborescence de locales + sélecteur visible**, réunis. Le choix du visiteur est explicite, persistant (cookie/`localStorage`), et **prime toujours** sur toute déduction ultérieure. | Un sélecteur est la seule chose qui marche **sans runtime, sans permission et sans deviner**. Le séparer de l'arborescence livrerait une arborescence sans porte d'entrée, puis une porte sans destination. | D1 |
| **L3** | **Dimension de langue du contenu** : `content/` et `content-bundles/` portent une langue déclarée ; la locale d'une page vient du **document**, non plus de son groupe de routes. | Aujourd'hui la locale d'une page est son dossier. C'est juste et c'est fragile : rien n'empêche un document anglais d'être servi sous `(fr)`. **Préalable à toute traduction réelle.** | L2 |
| **L4** | **`hreflang` complet + `sitemap` par locale.** | Un `hreflang` ne peut pas annoncer une traduction qui n'existe pas : il doit se dériver de L3, sinon il déclare au moteur des pages qui ne sont pas des traductions l'une de l'autre. | L3 |
| **L5** | **REMPLACÉ — livré le 03/12/2026, autrement que prévu ici.** Ce qui s'applique est `docs/chantiers/i18n-20261203/L5-suggestion-de-langue.md` : une **suggestion visible côté client**, sans règle `vercel.json`, sans mesure sur Preview et sans redirection. La mesure annoncée ci-dessous n'a pas eu lieu et **n'est plus à faire** : l'état de l'art (Google Search Central, vérifié à la source le 03/12/2026) déconseille la redirection automatique sur langue perçue, ce qui retire son objet à la question « la règle route-t-elle ? ». Le repli que cette case nommait est devenu le dessin. *Texte d'origine conservé ci-après (H3 : l'historique se garde, ce qui s'applique se dit sans ambiguïté).* — **Négociation `Accept-Language`.** **D'abord une mesure sur Preview**, pas une implémentation : une règle `vercel.json` avec condition `has` sur l'en-tête `accept-language` route-t-elle réellement, sur un déploiement statique ? Vercel documente `has` sur les en-têtes de requête, et son propre exemple utilise `x-vercel-ip-country` ; pour `accept-language` je n'ai **pas** trouvé de source qui l'atteste, et des rapports Next.js signalent des rewrites qui ne l'acceptent pas. **Je mesure avant de concevoir.** Si la règle ne route pas : repli honnête = une **suggestion visible** (« Cette page existe en français »), jamais une redirection automatique — qui casserait l'indexation et écraserait le choix du visiteur. | L2, L4 |
| **L6** | **Axe PAYS, distinct de la langue** — `x-vercel-ip-country`, **sans permission et sans GPS**, pour devise / mentions légales applicables / marché. **À n'ouvrir que si Marc le veut** : il touche l'offre, donc §6. | L5, **GO de Marc** |

**Deux choses que je ne ferai pas sans décision de Marc** : toute règle de routage de plateforme
(elle vit dans la configuration de déploiement, pas dans le code du site) ; et tout abandon de
`output: "export"` — ce serait remplacer un invariant d'architecture par un autre, ce qui n'est
pas une conséquence raisonnable d'une contrainte technique.

**Et un principe pour tous ces lots** : la langue vient de ce que le navigateur **déclare**
(`Accept-Language`), jamais de la position. La géolocalisation du navigateur exigerait une
autorisation explicite **avant** d'afficher une page, sur la première visite d'un site vitrine —
et la position prédit mal la langue. Le relevé transmis est confirmé sur ce point ; je n'ai rien
à ajouter sauf qu'aucune ligne de ce plan ne demande de permission au visiteur.

# L5 — Le site dit au visiteur, dans sa langue, que cette page existe dedans

**Date** 03/12/2026 · **Branche** `chantier/i18n-sur-main` · **Base** `origin/main` @ `d7f8ef2`
**Write-set** `gangster-nerd/textos-site` seul, sur branche isolée. Rien n'est fusionné, aucune PR.

---

## 1. L'écart, mesuré avant d'écrire

L'objectif d'origine : **afficher le site dans la bonne langue pour son visiteur.** D1 à L4 ont posé
la langue sur le document, l'arbre des locales, le `hreflang` et la confrontation de la langue du
contenu à sa route. Mais :

```
next.config          output: "export"   → aucun runtime serveur
middleware.ts        0 fichier
Accept-Language      0 occurrence dans app/ lib/ components/ vercel.json
navigator.language   0 occurrence
```

**Aucune négociation n'existait.** Un visiteur anglophone arrivant sur `/` recevait du français, et
rien dans le site ne s'en apercevait.

## 2. État de l'art (O6) — il m'a fait changer de dessin

Le réflexe est la redirection automatique sur `Accept-Language`. Vérifié à la source le 03/12/2026
dans la documentation Google Search Central, elle est **déconseillée**, et pour une raison qui porte
plus loin qu'une préférence de style :

| Ce que dit l'éditeur du moteur | Conséquence ici |
|---|---|
| « avoid automatically redirecting users from one language version of a site to a different language version » | une redirection empêche visiteurs **et** moteurs d'atteindre toutes les versions |
| Googlebot n'envoie pas `Accept-Language` par défaut | un site qui redirige dessus peut ne **jamais** lui montrer l'autre version |
| configuration recommandée : URL distinctes + `hreflang` | **déjà livrée** par L2 et L4 |
| « hyperlinks to other language versions […] so users can click to choose » | le sélecteur de L2 — mais passif |

Donc le mécanisme recommandé est celui que ce chantier avait déjà posé, à une chose près : le
sélecteur attend d'être trouvé. **Ce lot rend ce point actif sans rien rediriger.**

**Ce n'est pas un repli technique.** Si la redirection est voulue malgré l'avertissement, elle se
branche au même endroit : la négociation est écrite et éprouvée. C'est un choix de produit, et il
reste ouvert.

## 3. Repris, non réinventé (O1)

`textos-v0:src/lib/i18n/request-locale.ts`, `negotiateFromAcceptLanguage`, tronc
`cert/textos-v1-e2e-20261023` @ `b4508864`. Même sémantique sur les trois points où l'on se trompe :

1. **la région n'est pas la langue** — `en-GB` est de l'anglais ; refuser parce que la région diffère
   servirait du français à un Britannique ;
2. **`*` n'est pas une préférence** — il rend `null` et laisse l'échelon suivant décider ;
3. **une langue non publiée est sautée**, jamais convertie en repli déguisé en verdict.

**Une divergence, nommée :** le produit lit l'en-tête brut et trie par `q=`. Ici il n'y a pas
d'en-tête — `output: "export"` — mais `navigator.languages`, que le navigateur livre **déjà
ordonné**. L'ordre est donc la préférence, et le tri par `q=` n'est pas réimplémenté : il n'aurait
aucune entrée à trier. Le jour où le site acquiert un runtime, la fonction du produit se branche
au-dessus de celle-ci.

**Aucune dépendance ajoutée** (O1–O5) : `playwright` était déjà au `package.json`, et s'est résolu
depuis les `node_modules` du dépôt — vérifié.

## 4. Elle ne mémorise rien, et ce n'est pas un oubli

`/privacy` affirme, **mot pour mot sur l'export** :

> « This site does not currently operate a newsletter, and no data is collected outside the
> measurement-request form. »

Mémoriser un rejet — `localStorage`, cookie, session — contredirait cette phrase, et la réécrire est
une décision éditoriale qui n'est pas la mienne. La suggestion est donc **sans état** : elle
reparaît à chaque chargement tant que la préférence du navigateur diffère de la page lue. C'est le
prix de l'affirmation publique, et il est assumé. Deux gardes du dépôt interdisaient déjà ces APIs
ailleurs (`measurement-request.test.ts:227`, `landing-attribution.test.ts:68`) ; une troisième les
interdit ici.

## 5. Absente de l'export, par construction

Elle se monte après le montage client, parce que `navigator.languages` n'existe pas à la
construction. Vérifié : `out/index.html` contient **0** occurrence de `language-suggestion`. Deux
conséquences, toutes deux justes :

- un robot voit exactement la page que voit un humain sans JavaScript ;
- aucune version du HTML ne prétend connaître un visiteur qu'elle n'a pas vu.

Et une conséquence de méthode : **cette capacité ne peut être attestée ni sur une chaîne de source,
ni sur `out/*.html`.** Seulement dans un navigateur. C'est la règle de D1 — mesurer le rendu —
appliquée à une capacité client.

## 6. Attestation (`pnpm verify:i18n-browser`)

Convention du dépôt : `scripts/pr21-real-mobile-cert.ts` — tsx + Playwright, lancé à la main,
sortie non nulle en cas d'échec. Une divergence assumée : ce script porte **son** serveur statique
au lieu d'en exiger un sur un port fixe, parce qu'une attestation qui dépend d'un préalable non
vérifié mesure le préalable autant que la chose.

```
✓ navigateur ANGLAIS sur / (page fr, contrepartie existe)
    navigator.languages=["en-GB"] · <html lang>=fr · url=/
    suggestion="This page is also available in English. English" · lien="/en"
✓ navigateur FRANÇAIS sur /en (page en, contrepartie existe)
    navigator.languages=["fr-FR"] · <html lang>=en · url=/en
    suggestion="Cette page existe aussi en français. Français" · lien="/"
✓ navigateur FRANÇAIS sur / (déjà la bonne langue)          → suggestion=null
✓ navigateur ANGLAIS sur /en (déjà la bonne langue)         → suggestion=null
✓ navigateur ALLEMAND sur / (aucune langue publiée)         → suggestion=null
✓ navigateur ANGLAIS sur /legal (AUCUNE contrepartie)       → suggestion=null

6/6 cas conformes
```

**L'exigence centrale est vérifiée sur CHAQUE cas, pas sur un seul : l'URL demandée est l'URL
finale.** Prouvé par mutation — le composant rendu redirecteur :

```
✗ navigateur ANGLAIS sur / (page fr, contrepartie existe)
    ⚠ REDIRIGÉ : / → /en
```

**Hors CI, délibérément** : la CI n'installe aucun navigateur, et l'y brancher est une décision de
chaîne avec son coût d'installation. Elle n'est pas prise ici.

## 7. Une mutation qui n'a PAS rougi, et ce qu'elle a révélé

Retirer du composant le test « la langue préférée est déjà celle de la page » n'a fait rougir
**aucun** des six cas. Ce n'était pas un trou de l'attestation : c'était une **redondance** —
`alternatesFor` ne renvoie jamais la locale courante, donc sur un montage juste le second test
suffit.

Mais le premier test protège du **montage fautif** : `<LanguageSuggestion locale="en"
currentUrl="/" />` proposerait `/en` à un anglophone en lui disant que « cette page » existe en
anglais, alors qu'il la lit. Aucun des six cas ne l'exerce, parce que tous les montages du site sont
justes.

**Une décision mesurée seulement par ses effets dans un navigateur n'est mesurée que pour les cas
qu'on a pensé à monter.** La décision est donc sortie en fonction pure, `suggestionFor`, éprouvée
cas par cas — montage fautif compris. La mutation rougit désormais :

```
× DÉCISIF : un montage FAUTIF ne propose pas la page qu'on lit déjà
AssertionError: expected { locale: 'en', url: '/en' } to be null
```

## 8. Ma faute, quatrième fois sur le même geste

`git checkout -- lib/i18n/negotiate.ts`, censé annuler une mutation, a **emporté `suggestionFor`**
avec elle : la fonction venait d'être écrite et n'était pas commitée, et `checkout` ne connaît que
le dernier commit.

La parade que j'avais formulée ce matin — « commiter avant de muter » — n'a pas suffi, parce qu'elle
suppose qu'on pense à recommiter après chaque ajout. **La bonne parade est plus simple :
`git checkout --` n'est pas une annulation de mutation.** On mute sur copie, on restaure par copie.
Écrit ici pour que ce ne soit pas à retrouver une cinquième fois.

## 9. Ce qui est livré, et ce qui ne l'est pas

**Livré** : sur toute page ayant une contrepartie, le visiteur apprend dans sa langue qu'elle
existe, sans être déplacé, sans être mémorisé, et sans qu'un moteur perde une version.

**Pas livré, et c'est la limite honnête** : `LOCALISED_DOCUMENTS` ne contient **qu'un** document,
l'accueil (`/` ↔ `/en`). 25 des 28 pages exportées n'ont aucune contrepartie — mesuré. Pour
celles-là il n'y a rien à suggérer, parce qu'il n'y a rien à offrir : **le site n'est pas bilingue
en contenu, il est bilingue sur sa page d'accueil.** Les familles de traduction du corpus existent
(`translationFamilyId`, `lib/i18n/content-families.ts`) et n'ont toujours pas de consommateur.

Traduire des pages est une décision éditoriale, pas une décision d'agent. Ce lot garantit que le
jour où une page a sa contrepartie, le visiteur le saura — sans qu'une ligne de ce code change.

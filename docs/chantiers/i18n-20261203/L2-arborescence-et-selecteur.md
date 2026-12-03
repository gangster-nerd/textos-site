# L2 — arborescence de locales déclarée et sélecteur visible

Branche : `chantier/i18n-d1-html-lang` · commit `ef9da2c` · suit D1 (`8ab982b`, `53f0d46`)

```
Objectif utilisateur : un visiteur choisit la langue dans laquelle il lit le site, explicitement,
                       sans qu'on lui demande aucune permission ni qu'on devine à sa place ; et une
                       page ne lui propose jamais une langue dans laquelle elle n'existe pas.
Responsable        : Webmaster / CTO site (session Claude), sous F1
Branche            : chantier/i18n-d1-html-lang     Base : 6c3add64 (textos-site)
Composants touchés : lib/i18n/{alternates,detect-content-language,layout-strings}.ts
                     components/site/LocaleSwitcher.tsx · app/globals.css
                     app/(fr)/page.tsx · app/(en)/en/page.tsx
                     tests/{locale-tree,accueil-fr}.test.*
Données / config   : AUCUNE. Aucune migration, aucun secret, aucune destination, aucune base.
                     Aucune dépendance ajoutée (package.json et pnpm-lock.yaml inchangés).
Dépendances        : D1 (racines documentaires par locale). Aucune décision A1 requise.
Validations        : RELEASE lancé — pnpm verify:delivery --conversion off ET demo sur ef9da2c,
                     reçu .artifacts/local-ci/<sha>.json ; pnpm verify:product-manifest.
                     Sorties brutes en §5.
Règles chargées    : textos-v0, tronc cert/textos-v1-e2e-20261023 @ b450886481724b4cd67253891edde53a214981f8
                     AGENTS.md                                        58a01cf9b05f45d08ad8f645577909d1d8340094
                     CLAUDE.md                                        e5d4d50b36c4e4addfad3dcef67d9bf4d2e8a851
                     docs/engineering/validation-and-certification.md cde4630aa90e5475e04762034ba2216888eaf176
                     docs/missions/INTEGRATION-OPERATING-MODEL.md     d1888606382114576a80944a22ec8182c01147a9
                     docs/engineering/capability-first-development.md eb7db0c896caa7da7fb01f2e839b93a2452f67ba
                     docs/design/i18n-20261120/README.md              c3683a00fa9599876fe018a3a523b671dbbbe050
                     docs/design/i18n-20261120/DECISIONS-RO.md        ee9c8e9f3a70eab5b1393472c52baa64a24d309b
                     docs/design/i18n-20261120/PLAN.md                174421305ccf6bf86eb7254d0fe309fa0fa29b23
                     docs/missions/CONSTAT-DETECTION-LANGUE-ESPAGNOL-20261202.md  (lu en entier)
                     src/lib/i18n/{locales,catalog,translator,request-locale}.ts  (lus en entier)
                     textos-site : .github/workflows/ci.yml, scripts/local-ci.sh (pas d'AGENTS.md
                     ni de CLAUDE.md dans ce dépôt — mesuré, absents)
Autorisation       : F1, 03/12/2026 — « Commence L2 (arborescence + sélecteur visible, réunis) »,
                     ordre retenu L2 → L3 → L4 → L5(mesure) → L6(GO).
                     Exclusions reçues et respectées : aucune PR, aucune fusion, aucune publication,
                     aucun déploiement, aucune écriture dans textos-v0, aucune écriture dans legal/,
                     aucun des six arbitrages rendu à la place de Marc.
Prochaine action   : F1 — lire et dire si L3 s'ouvre. Rien d'autre n'est engagé.
```

---

## 1. Ce que L2 livre

### 1.1 L'arborescence se DÉCLARE, elle ne se dérive pas

`lib/routes/page-file.ts` sait dans quel groupe de locale vit un fichier. Il ne sait pas — et ne
peut pas savoir — que `/` et `/en` sont deux versions du **même document** : rien dans
l'arborescence de fichiers ne l'exprime. Le lien entre deux traductions est une information de
contenu, pas de système de fichiers.

`lib/i18n/alternates.ts` la porte **une fois**. Avant, le couple `{ fr: "/", en: "/en" }` était
écrit **deux fois** — ligne 46 de `app/(fr)/page.tsx` et ligne 46 de `app/(en)/en/page.tsx` — sans
rien qui vérifie l'accord. Deux vérités sur la même chose : l'une pouvait changer seule, et
`hreflang` aurait annoncé aux moteurs une paire de traductions que l'autre page ne confirmait pas.

`localeTreeViolations()` refuse une table qui se contredit : identité dupliquée, URL déclarée deux
fois, URL non absolue, ou document à une seule langue — ce dernier parce qu'un document sans
contrepartie n'a rien à faire dans une table d'alternatives.

**Un seul document aujourd'hui**, et c'est l'état réel du site : la page d'accueil est la seule
dont deux versions linguistiques sont publiées. Les 25 autres pages exportées existent dans une
langue et une seule.

### 1.2 Le sélecteur ne rend RIEN quand il n'y a rien à offrir

`LocaleSwitcher` rend `null` sur une page sans contrepartie. Un sélecteur affichant une seule
langue, ou pointant vers une page inexistante, proposerait un choix qui n'existe pas. **L'absence
de choix est une information juste ; un faux choix n'en est pas une.**

- **Endonymes** : « Français », jamais « French ». Un visiteur cherche le nom de sa langue DANS sa
  langue — c'est le seul libellé qu'il reconnaît à coup sûr. C'est aussi pourquoi `hrefLang` et
  `lang` portent sur le lien la locale de la **destination**, pas celle du document courant.
- **Aucun composant de menu.** Deux langues tiennent sur une ligne ; un `<select>` ou une liste
  dépliante ajouterait de l'état, du JavaScript et un piège de focus pour cacher ce qui est déjà
  lisible — même raison que l'absence de menu mobile dans `SiteHeader`.
- **Monté par la page, pas par le layout.** Sous `output: "export"` un layout ne connaît pas son URL
  sans JavaScript client, et le sélecteur doit exister dans le **HTML statique** : un visiteur sans
  JavaScript et un moteur doivent le voir. Le risque de ce choix est l'oubli au prochain document
  traduit, d'où un test qui vérifie sa présence dans l'export de **chaque** page déclarée.
- **Aucune couleur arbitraire** (règles UI) : la langue courante reprend `--color-text-muted`,
  l'alternative est un lien `--color-editorial-link`.

### 1.3 Le trou que D1 ne pouvait pas voir, et qui est maintenant fermé

D1 vérifiait que `<html lang>` vaut la locale du **groupe de routes** qui porte la page. C'est vrai,
et c'est **presque tautologique** : le groupe choisit le layout, le layout écrit le `lang`. Une page
anglaise rangée par erreur sous `app/(fr)/` aurait déclaré `fr` — et les 19 tests de D1 seraient
restés verts.

`lib/i18n/detect-content-language.ts` compare la langue **déclarée** à celle du **texte exporté**.
C'est la différence entre « le dossier dit fr » et « le visiteur lit du français ».

**Provenance et condition** (O1 d'abord, O4 pour la trace) : les listes de mots-outils sont copiées
de `textos-v0`, tronc `cert/textos-v1-e2e-20261023` @ `b450886`,
`src/server/textos/content-language/stopwords.ts` — `STOPWORDS.fr` et `STOPWORDS.en` seulement.
Copiées plutôt que réécrites : inventer une liste de mots-outils serait la réimplémentation qu'O1
interdit.

> **CONDITION, à reporter avec tout usage.** Ces listes sont mesurées justes pour le couple `fr`/`en`
> sur de la prose réelle — français 12 sur 12, anglais 2 sur 2 (relevés de
> `docs/missions/CONSTAT-DETECTION-LANGUE-ESPAGNOL-20261202.md`). Elles ne valent **pas** pour
> l'espagnol : la liste `fr` contient `la un que son entre le les ne`, que l'espagnol emploie aussi,
> et une phrase espagnole correcte en sort donc `fr`. **Si une troisième locale entre dans
> `CONTENT_LOCALES`, ce module est à reprendre à la source nommée, pas à étendre ici** : le constat
> établit qu'aucun ajout de mots ne suffit et que c'est le mécanisme de départage qu'il faut changer.
> La liste `es` du produit n'est délibérément **pas** copiée — elle est construite pour l'exclusivité
> et non pour la fréquence, et la copier donnerait l'illusion d'un support espagnol.

Un verdict `null` est traité comme une **absence de verdict**, jamais comme un accord : le test
exige que le texte tranche. C'est la leçon directe du même constat, où un `unknown` exemptait en
silence un contrôle bloquant.

**Et les fixtures sont du texte réellement exporté**, jamais une phrase composée depuis les listes
testées — « un banc dont les fixtures sont tirées de l'objet testé prouve la cohérence de cet objet
avec lui-même, jamais sa justesse » (même source). C'est la raison pour laquelle ce lot a lu ce
constat avant d'écrire son banc.

---

## 2. Ce que L2 ne fait PAS, et pourquoi — deux retraits de périmètre assumés

F1 avait formulé L2 avec un choix « explicite, **persistant** (cookie / `localStorage`) ». Les deux
points ci-dessous sont des **retraits mesurés**, pas des oublis, et ils sont remontés comme tels.

| Retiré | Raison |
|---|---|
| **La mémorisation du choix** | Sous `output: "export"` une préférence stockée **ne peut pas changer ce que le serveur envoie**. Elle n'aurait donc qu'un seul consommateur possible — la suggestion automatique — qui est le lot L5. Stockée maintenant, elle serait un état mort, sans assertion possible. **Et il y a une contrainte plus dure** : mémoriser quoi que ce soit touche une affirmation publique de `/privacy`, mesurée dans l'export — « This site does not currently operate a newsletter, and no data is collected outside the measurement-request form ». Réécrire cette page est une décision éditoriale, pas la mienne. Le couple « mémorisation + réécriture de /privacy » se décide **avec** L5, d'un seul tenant. |
| **Les URL préfixées** (`/fr/…`, `/en/…`) | Il n'existe **qu'une seule paire de traductions** dans tout le site (mesuré). Préfixer maintenant créerait des branches de locale **sans contenu** : `/fr/faq` n'existerait pas, ou dupliquerait l'anglais. La question se repose après L3 (dimension de langue du contenu), quand on saura quelles pages ont une contrepartie. **Elle ne s'hérite pas du produit** : son arbitrage D1 a écarté les URL préfixées au motif explicite que « le référencement ne compte pas : l'application est `noindex, nofollow` ». Sur la vitrine, il compte. `PLAN.md` §2.4 le dit lui-même : « Le site public (`textos-site`, autre dépôt) est un chantier distinct, **où la question se pose vraiment**. » |

**Et une collision que je n'ai pas tranchée.** La langue courante du sélecteur **ne porte pas**
`aria-current="true"`. Ce n'est pas un oubli : `tests/product-proof.test.ts:141` interdit cette
chaîne dans **tout** l'export de l'accueil anglais. Son intention, écrite au-dessus de l'assertion,
est plus étroite que sa portée — elle visait le faux chrome applicatif du bloc Product Proof,
« une surface qui n'a rien à actionner ». Un sélecteur de langue, lui, actionne vraiment. **Mais ce
garde-fou appartient à une autre surface que la mienne, et je ne restreins pas le garde-fou d'un
autre pour faire passer mon code.** L'information reste portée par `<html lang>` et par le fait que
l'entrée courante n'est pas un lien — dans un `<nav aria-label="Langue">`, l'entrée non cliquable
est celle où l'on est. La raison est consignée dans le composant, pour qu'un futur relecteur ne
« corrige » pas en le remettant.

---

## 3. Capability Impact Map

Format de `docs/engineering/capability-first-development.md` (blob `eb7db0c8`).

**Résultat attendu** : sur une page qui existe en plusieurs langues, le visiteur voit et actionne
le choix ; sur une page qui n'existe qu'en une langue, aucun choix ne lui est proposé.
**Critère d'acceptation indépendant du code** : dans le HTML livré, chaque lien de langue mène à
une page exportée dont le `<html lang>` **et le texte** sont dans la langue annoncée.

| Capacité existante / source code | Contribution attendue | Obligation / omission autorisée | Consommateurs | Preuve de validation |
|---|---|---|---|---|
| `metadata.alternates.languages` des deux accueils (couple recopié ×2) | Remplacé par une déclaration unique dont les deux pages dérivent | **Obligatoire** : deux copies pouvaient diverger sans bruit, et `hreflang` aurait menti | moteurs (via `hreflang`), sélecteur | `tests/locale-tree.test.tsx` A et D ; mutation « URL inexistante » → 8 rouges |
| `<Link href="/en">English version</Link>` en dur dans chaque accueil | Remplacé par `LocaleSwitcher`, rendu depuis la table | **Obligatoire** : un lien en dur ne peut pas savoir si sa cible existe | visiteurs | `tests/locale-tree.test.tsx` B ; mutation « sélecteur retiré » → 1 rouge nommant `/en` |
| `lib/routes/page-file.ts` (D1) | **Non modifié** : il résout route → fichier, pas traduction → traduction | **Omission explicite** : la paire de traductions n'est pas dérivable du système de fichiers | — | inchangé, suite D1 verte |
| `textos-v0` `content-language/stopwords.ts` `fr`/`en` (tronc `b450886`) | **Copiées avec provenance** : comparer la langue déclarée au texte rendu | **Obligation** : la condition `fr`/`en` est reportée en en-tête. **Omission délibérée** : liste `es` non copiée, `detectLanguage` non copié (son mécanisme de départage est en révision à la source) | `tests/locale-tree.test.tsx` C | `tests/locale-tree.test.tsx` C sur du texte exporté ; mutation « page anglaise en groupe `fr` » → D1 reste 19/19 vert, L2 rougit |
| `tests/accueil-fr.test.ts` → assertion `href="/en"` dans la source | Recalée : le lien est devenu un composant, la chaîne de source ne prouvait plus rien | **Obligatoire** : c'est le défaut que D1 a remplacé, pas à reproduire | — | réciprocité vérifiée sur la table et sur l'export, §1.1 |
| `tests/product-proof.test.ts:141` (interdit `aria-current="true"`) | **Non modifié** | **Omission assumée** : garde-fou d'une autre surface. `aria-current` retiré du sélecteur plutôt que le garde-fou restreint | surface Product Proof | suite product-proof 13/13 verte |
| `/privacy` (« no data is collected outside the measurement-request form ») | **Non touché** : rien n'est mémorisé | **Obligatoire** tant que la copy n'est pas rediscutée | visiteurs | aucun `localStorage`/`cookie` ajouté — `grep` dans le diff |
| `siteConfig.allowIndexing` | **Non touché** : `hreflang` reste non émis | **Condition reportée** : zéro `<link rel="alternate">` dans l'export, mesuré. L'émission est L4 | moteurs | `tests/locale-tree.test.tsx` D, trace dans le reçu |
| URL publiques (28) | **Inchangées** | **Obligatoire** : préfixer est une décision SEO, et prématurée (§2) | visiteurs, moteurs | suite D1 énumère les 28 chemins |
| Prix, plafonds, offres, disponibilité | **Non touchés** | **Obligatoire** (frontière §6 du mandat, F4 du modèle d'intégration) | pages publiques | `pnpm verify:product-manifest` `exit 0` |

**Retrait de capacité : aucun.** **Capacités créées** : déclarer qu'une page a une traduction ;
offrir ce choix au visiteur ; attester que la langue déclarée est celle du texte.

**Limite explicite** : L2 ne traduit aucune page et n'en crée aucune. Il déclare ce qui existe.

---

## 4. État de l'art (O6)

### Requêtes faites

**O1.1 — TextOS lui-même, en premier cette fois :**
```
git show <tronc>:src/lib/i18n/{locales,catalog,translator,request-locale}.ts
git show <tronc>:docs/design/i18n-20261120/{README,DECISIONS-RO,PLAN}.md
git show <tronc>:docs/missions/CONSTAT-DETECTION-LANGUE-ESPAGNOL-20261202.md
git show <tronc>:src/server/textos/content-language/stopwords.ts
git show <tronc>:src/server/textos/query-intelligence/demand/market.ts   (LOCALE_TO_MARKET)
grep -n "alternates" app/(fr)/page.tsx app/(en)/en/page.tsx              (état du site)
```
**O1.4 — outillage interne** : `tests/a2-reference-surface.test.tsx` pour la technique de rendu
(`renderToStaticMarkup` + `cheerio`), déjà la convention du dépôt.

Aucune requête ne contenait de nom de client, de secret, de donnée client ni de code propriétaire.
Aucune recherche externe n'a été lancée pour ce lot : O1 est satisfait avant d'y arriver, et O2
borne la recherche — un sélecteur de langue à deux entrées rendu par deux liens n'appelle pas de
brique tierce.

### Candidats

| Candidat (lien, version ou SHA) | Licence | Vitalité | Adéquation | Décision | Raison |
|---|---|---|---|---|---|
| `textos-v0` `content-language/stopwords.ts` `fr`+`en`, tronc `b450886` | interne | vivant au tronc, en révision active (constat du 02/12) | **oui pour `fr`/`en`** | **adopter — copie avec provenance** | Mesurées justes sur prose réelle fr/en. Réécrire une liste de mots-outils serait la réimplémentation qu'O1 interdit |
| même fichier, liste `es` | interne | — | **non** | **écarter** | Construite pour l'exclusivité, non pour la fréquence : 17 des mots espagnols les plus fréquents y sont absents. La copier donnerait l'illusion d'un support espagnol |
| même fichier, `detectLanguage` | interne | — | partielle | **s'inspirer** | Sa **règle** (≥ 2 marqueurs, le double du suivant) est saine et reprise telle quelle ; son **mécanisme de départage** est en révision à la source (termes 1 à 4 du constat). Je reprends la règle, pas la fonction |
| `textos-v0` `src/lib/i18n/request-locale.ts`, blob `5027c3df` | interne | vivant au tronc | oui — **au lot L5** | **adopter plus tard** | Fonction pure, transposable telle quelle. L2 ne négocie rien : l'adopter ici serait du code mort |
| `use-intl` 4.15.1 | MIT | < 12 mois, mainteneurs actifs, adoption large | **non pour L2** | **écarter pour L2** | Deux endonymes et un `aria-label` par locale : aucun pluriel, aucune interpolation. Candidat n°1 du lot L3 |
| `Intl.DisplayNames` (plateforme) | plateforme | — | **non** | **écarter** | Il rendrait « français »/« English » depuis un code ISO, donc une capacité **déduite** là où la table est une **décision** — exactement ce que la doctrine de `locales.ts` refuse. Et il produit des endonymes en minuscule et des libellés variables selon le moteur, sur une surface publique |

### Décision O5, prise seule et consignée

**Aucune dépendance ajoutée.** `package.json` et `pnpm-lock.yaml` : aucune différence avec
`6c3add64`. Aucun point A1 touché — aucune licence non permissive, aucun service tiers, aucun coût
récurrent.

**Un code copié, avec provenance en en-tête** (O4) : les deux listes de mots-outils, avec leur
dépôt, leur tronc, leur SHA et leur condition de validité.

### Vérifications O3

- **Licence** : la copie est interne, aucun tiers introduit.
- **Sécurité** : `pnpm audit` — **51 vulnérabilités (3 / 25 / 20 / 3), exit 1, identique à
  `6c3add64`.** Lockfile inchangé : ce lot n'ajoute, ne retire et ne déplace aucune vulnérabilité.
- **Compatibilité** : Node v22.23.5 mesuré ; **écart reporté** — O3 exige « Node 24 », le site
  épingle `node-version: 22`. Préexistant, hors périmètre. ESM conservé, `output: "export"`
  préservé, aucun runtime serveur introduit.
- **Données** : rien ne sort vers un tiers, rien n'est stocké chez le visiteur.

---

## 5. Sorties brutes

### Le sélecteur dans l'export réel

```
/      sélecteur=1  aria-label="Langue"    courant="Français" liens=[["English","/en","en"]]
/en    sélecteur=1  aria-label="Language"  courant="English"  liens=[["Français","/","fr"]]
/faq   sélecteur=0  aria-label="-"         courant=""         liens=[]
       hreflang émis : []   ← verrou d'indexation, voir §3
```

### La langue déclarée confrontée au texte exporté

```
CGU/CGV            → fr {"fr":929,"en":0}
methodology pilier → en {"fr":0,"en":222}

/   déclare fr → détecté fr {"fr":129,"en":22}
/en déclare en → détecté en {"fr":0,"en":194}

index.html:                                        attendu fr, détecté fr {"fr":129,"en":22}
legal.html:                                        attendu fr, détecté fr {"fr":14,"en":0}
legal/cgv.html:                                    attendu fr, détecté fr {"fr":929,"en":0}
en.html:                                           attendu en, détecté en {"fr":0,"en":194}
faq.html:                                          attendu en, détecté en {"fr":0,"en":5}
methodology/direct-indirect-total.html:            attendu en, détecté en {"fr":1,"en":211}
faq/does-textos-automatically-verify-claims.html:  attendu en, détecté en {"fr":1,"en":237}
```

`/` compte 22 marqueurs anglais : ce sont les cartes anglaises de la page d'accueil française
(`app/(fr)/page.tsx`, les `<li … lang="en">`). La marge exigée tient — 129 ≥ 22 × 2 — et c'est
justement le cas qu'un simple « quelle langue domine » aurait pu rendre fragile.

### Vérification par mutation — trois fois

**Mutation A — une page ANGLAISE rangée dans le groupe FRANÇAIS** (`app/(en)/faq` → `app/(fr)/faq`).
C'est la mutation qui compte, parce qu'elle montre ce que D1 **ne pouvait pas** voir :

```
--- lang exporté de /faq ---
<html lang="fr"

--- D1 (tests/html-lang.test.tsx) ---
      Tests  19 passed (19)              ← VERT sur un mensonge

--- L2 (tests/locale-tree.test.tsx) ---
     × les trois pages françaises du site sortent fr, les pages anglaises sortent en 41ms
AssertionError: faq.html: expected 'fr' to be 'en'
      Tests  1 failed | 15 passed (16)
```

**Mutation B — la table déclare une URL qui n'existe pas** (`{ id: "faq", urls: { fr: "/fr/faq", en: "/faq" } }`) :

```
     × chaque URL déclarée EXISTE dans l'export 6ms
     × la locale déclarée vaut le <html lang> de la page exportée 37ms
     × rend null quand la page n'a aucune contrepartie 3ms
     × il est présent dans l'export de CHAQUE page déclarée 23ms
     × absent des pages hors table, et aucun lien mort 10ms
     × chaque page déclarée dans la table est RÉELLEMENT dans la langue qu'elle déclare 8ms
     × les trois pages françaises du site sortent fr, les pages anglaises sortent en 63ms
     × une page hors table ne déclare aucune alternative 1ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 8 ⎯⎯⎯⎯⎯⎯⎯
AssertionError: faq/fr → /fr/faq : …/out/fr/faq.html absent: expected false to be true
```

**Mutation C — le sélecteur retiré d'un accueil** (le câblage par page, oublié) :

```
     × il est présent dans l'export de CHAQUE page déclarée 15ms
AssertionError: /en: expected LoadedCheerio{ length: +0, …(3) } to have a length of 1 but got +0
      Tests  1 failed | 15 passed (16)
```

### Portes réelles du dépôt

```
$ pnpm typecheck                           → exit 0
$ pnpm vitest run tests/locale-tree.test.tsx --reporter=verbose
      Tests  16 passed (16)                  (aucun skip : l'export était présent)
$ pnpm vitest run tests/locale-tree.test.tsx tests/product-proof.test.ts \
                 tests/accueil-fr.test.ts tests/html-lang.test.tsx
 Test Files  4 passed (4)
      Tests  52 passed (52)
```

Diff d'échecs contre le SHA d'origine, après nettoyage de `.artifacts/` :

```
ÉCHECS BASELINE (6c3add64) : 34   ÉCHECS L2 : 34
NOUVEAUX (0) : aucun
DISPARUS (0) : aucun
```

**Condition (H4)** : ces 34 échecs sont la famille `a2r-*` / `insights-html-invariants`, qui attend
12 fichiers HTML d'insights publiés alors que le corpus est entièrement en brouillon. Jeu
**identique** au SHA d'origine. Ce n'est pas « la suite est rouge » : c'est « la suite nue est rouge
de la même façon qu'avant ». La porte qui compte, elle, exécute son propre `vitest run` dans un
worktree frais et gouverné (`scripts/verify-a3r.ts:83`).

**Deuxième condition, apprise à mes frais** : `verify:delivery` laisse dans `.artifacts/` des
**copies complètes des sources** en worktrees. Un `vitest run` lancé après la porte les collecte et
affiche 186 échecs, dont ceux des copies. `.artifacts/` est gitignoré et rien n'est jamais entré
dans un commit — mais le chiffre est faux si on ne nettoie pas avant de mesurer.

### Interdits de Marc — contrôle sur l'export

```
$ grep -ril "<nom de l'organisation interdite>" out/ lib/ app/ components/ tests/ content/
(aucune sortie)   # motif rédigé : dépôt public, cf. D1-html-lang.md
$ grep -riEl "neon\.tech|postgres://|DATABASE_URL" out/
(aucune sortie)
$ grep -rn "localStorage\|sessionStorage\|document.cookie" components/site/ lib/i18n/
(aucune sortie — rien n'est mémorisé chez le visiteur)
```

Le constat sur les coordonnées personnelles dans `out/legal/cgv.html` reste **ouvert et inchangé** :
préexistant, hors de mon write-set, décision de Marc. Voir `D1-html-lang.md` §7. `legal/` n'est pas
touché par ce lot — zéro fichier.

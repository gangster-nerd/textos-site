# L3 — la langue du contenu : déclarée par le document, et la famille comme relation

Branche : `chantier/i18n-d1-html-lang` · suit L2 (`ef9da2c`) et le resserrement `d7dd3d6`

```
Objectif utilisateur : la langue d'une page publiée est celle que son auteur a déclarée, jamais
                       celle du dossier où le fichier se trouve ; et deux versions linguistiques
                       d'un même document se reconnaissent l'une l'autre par une relation portée
                       sur le document, pas par un couple d'URL recopié à la main.
Responsable        : Webmaster / CTO site (session Claude), sous F1
Branche            : chantier/i18n-d1-html-lang     Base : 6c3add64 (textos-site)
Composants touchés : lib/content/content-schema.ts (un champ OPTIONNEL ajouté)
                     lib/i18n/content-families.ts (nouveau) · lib/i18n/alternates.ts (en-tête)
                     tests/content-language.test.ts (nouveau)
Données / config   : AUCUNE. Aucune migration, aucun secret, aucune destination.
                     Aucune dépendance ajoutée.
Dépendances        : D1 (racines par locale), L2 (table d'alternatives, détecteur de langue).
                     Aucune décision A1 requise. Jonction P1 à venir : voir §4.
Validations        : RELEASE lancé — verify:delivery off ET demo, verify:product-manifest.
                     Sorties brutes en §5.
Règles chargées    : identiques à L2 (tronc textos-v0 cert/textos-v1-e2e-20261023 @ b450886,
                     SHA de blob listés dans L2-arborescence-et-selecteur.md)
Autorisation       : F1, 03/12/2026 — « L3 s'ouvre. C'est ton lot courant. »
                     Exclusions respectées : rien dans legal/, rien dans textos-v0, aucune PR,
                     aucune fusion, aucun des six arbitrages, AUCUN contact avec la lane
                     Multilingue produit et aucune lecture de son code.
Prochaine action   : F1 — faire se rencontrer la forme de famille décrite en §4 avec celle de la
                     lane Multilingue (raccord P1). L4 n'est pas commencé.
```

---

## 1. Une correction, d'abord : mes deux fiches précédentes disaient faux

> « `content/` et `content-bundles/` : aucune dimension de langue. »

**C'est faux.** Je l'ai repris du relevé initial sans le mesurer, et je l'ai écrit deux fois.

```
lib/content/content-schema.ts:25    language: z.enum(["en", "fr"]),     ← OBLIGATOIRE, depuis l'origine

et sept consommateurs déjà en place :
  content-surface-engine/renderer/managed-textos-surface.tsx:125   lang={resolved.language}
  content-surface-engine/link-graph/link-graph.ts:82               refuse un lien entre deux langues
  content-surface-engine/composition/resolve-content-surface.ts:154
  content-surface-engine/authority/compile-authority.ts:147        inLanguage
  schema-org/build-article.ts:12                                   inLanguage (JSON-LD)
  commit-to-content/editorial-registrar.ts:62
  app/(en)/insights/[slug]/page.tsx:229                            inLanguage

$ grep -h '^language:' $(find content -name '*.md') | sort | uniq -c
     17 language: en
```

Le corpus **a** une dimension de langue, obligatoire, déclarée, et consommée. **Le vrai manque
était qu'elle n'était reliée à rien** : aucun contrôle ne confrontait la langue déclarée d'un
document à la locale du groupe de routes qui le sert. C'est un manque plus étroit et plus précis
que celui que j'avais annoncé, et il se corrige autrement.

---

## 2. Ce que L3 livre

### 2.1 La langue d'un document n'est plus son dossier

`documentLanguageViolations()` confronte `frontmatter.language` à `routeLocale(collection)` — la
locale lue **sur le système de fichiers** par `lib/routes/page-file`, jamais sur une table
recopiée.

Sans ce contrôle, un document français déposé dans `content/insights/` aurait été servi par le
groupe `(en)` : `<html lang="en">` pour la page entière, et `lang="fr"` posé par
`managed-textos-surface` sur son seul sous-arbre. **C'est exactement le défaut que D1 a corrigé à
l'échelle de la page — un document qui se contredit lui-même — réapparu à l'échelle du document.**

Déclaration et détection sont **complémentaires, pas redondantes** : la déclaration (L3) dit
l'intention de l'auteur avant le rendu ; la détection (`detectContentLanguage`, L2) vérifie le
texte rendu. L'une peut être juste pendant que l'autre ment, et c'est pour cela qu'il faut les
deux.

### 2.2 La famille de traductions est une RELATION

`translationFamilyId`, champ **optionnel** du frontmatter : deux documents qui le partagent sont
deux versions linguistiques du même document. Ils gardent chacun leur `slug`, leur `language` et
leur route.

- **Optionnel, et c'est l'état réel** : les 17 documents publiés sont tous `en` et aucun n'a de
  contrepartie. Un champ obligatoire forcerait à inventer une famille pour des documents qui n'en
  ont pas.
- **`relatedContentIds` ne suffisait pas** : « en rapport avec » n'est pas « est la version X de ».
- **Les URL sont DÉRIVÉES** de `collection` + `slug`, par la même fonction que partout ailleurs
  (`deriveContentPath`). Une URL recopiée en frontmatter survivrait à un renommage de slug en
  pointant vers une page disparue.
- **Le contrat CSE scellé n'est pas touché** : `contracts/content-document@1.schema.json` et
  `ContentDocumentSchema` sont inchangés. La relation vit sur la surface d'écriture (le
  frontmatter), pas sur la frontière figée. Les 38 tests de scellé et de portes restent verts.

`familyViolations()` refuse deux documents de la même famille dans la même langue — ce qui ferait
proposer au visiteur deux pages concurrentes et annoncerait aux moteurs deux variantes de la même
langue.

### 2.3 Ce que L3 ne fait PAS

**Il ne consomme pas les familles.** Le sélecteur sur une page de contenu, le `hreflang` complet et
le `sitemap` par locale sont le lot L4.

J'avais d'abord écrit dans `alternates.ts` un point d'injection avec un **état mutable de
module** (`setCorpusFamilies`). **Je l'ai retiré avant de livrer** : personne ne l'appelait, et un
état global mutable dans un build statique dépend de l'ordre d'import. Le raccord se fera en
passant les familles **en paramètre**, quand il y aura une famille à passer. Livrer un point
d'injection mort aurait été du décor.

**Il n'ajoute ni langue source ni état de synchronisation** — voir §4 : la forme qui fait autorité
là-dessus appartient à un autre chantier, et l'inventer ici créerait un contrat à défaire au
raccord.

---

## 3. Capability Impact Map

**Résultat attendu** : un document publié est servi dans la langue que son auteur a déclarée, et
deux traductions d'un même document se reconnaissent.
**Critère d'acceptation indépendant du code** : un document déclarant une langue que sa route ne
sert pas fait échouer la vérification, en nommant le document, sa langue et le groupe.

| Capacité existante / source code | Contribution attendue | Obligation / omission autorisée | Consommateurs | Preuve de validation |
|---|---|---|---|---|
| `content-schema.ts` → `language` (obligatoire, préexistant) | **Non modifié.** Devient la source de vérité confrontée à la route | **Obligatoire** : c'était déjà le contrat d'écriture, il n'était simplement pas vérifié en aval | 7 consommateurs déjà en place | `tests/content-language.test.ts` B ; 17/17 documents conformes |
| `content-schema.ts` → `translationFamilyId` (ajouté) | Porte la relation de traduction sur le document | **Optionnel** : zéro document en a besoin aujourd'hui. Rendu obligatoire, il forcerait à inventer des familles | `translationFamilies()`, puis L4 | `tests/content-gates.test.ts` + scellé Ajv : 38/38 verts |
| `lib/routes/page-file.ts` → `routeLocale` (L2) | Réutilisé tel quel : la locale servante se lit sur le disque | **Obligatoire** : une table recopiée dériverait | `documentLanguageViolations` | mutation « document fr dans collection en » → 2 rouges nommant le document |
| `deriveContentPath` (préexistant) | Réutilisé : les URL de famille en dérivent | **Obligatoire** : une URL en frontmatter survivrait à un renommage de slug | `translationFamilies` | `tests/content-language.test.ts` A |
| `contracts/content-document@1.schema.json` (contrat SCELLÉ) | **Non touché** | **Obligatoire** : la relation vit sur le frontmatter, pas sur la frontière figée | CSE | `tests/a1r-contract-seal-ajv.test.ts` vert |
| `lib/i18n/alternates.ts` (L2) | En-tête seulement : il dit ce qu'il ne connaît pas et pourquoi | **Omission explicite** : la consommation est L4 ; le point d'injection mutable a été écrit puis retiré | — | `grep setCorpusFamilies` → aucune occurrence |
| `lib/i18n/detect-content-language.ts` (L2) | **Non modifié** : il vérifie le rendu, L3 déclare l'intention | **Complémentaire, pas redondant** | `tests/locale-tree.test.tsx` C | inchangé, L2 vert |
| Corpus publié (17 documents) | **Aucun fichier de contenu modifié** | **Obligatoire** : L3 ajoute un contrôle, pas du contenu | visiteurs, moteurs | `git status content/` vide |

**Retrait de capacité : aucun.** **Capacités créées** : refuser un document servi dans une autre
langue que celle qu'il déclare ; nommer une famille de traductions.

**Limite explicite** : zéro famille existe aujourd'hui. Le mécanisme est éprouvé sur des documents
construits pour le test, l'état de production est mesuré sur le corpus réel, et le fichier de test
distingue les deux — une couverture annoncée sur une population vide serait un faux.

---

## 4. La forme de famille dont le site a besoin — pour le raccord P1

> F1 m'a demandé de **décrire** cette forme sans écrire à la lane Multilingue du produit ni lire
> son code. Rien de ce qui suit ne s'aligne sur son contrat : c'est le besoin du site, exprimé
> seul, pour que les deux puissent être confrontés.

Ce que L3 a livré couvre le **premier** des trois besoins. Les deux autres sont nommés et **non
implémentés**, parce que rien ne les exercerait et que leur forme ne m'appartient pas.

| Besoin du site | Livré ? | Pourquoi le site en a besoin |
|---|---|---|
| **1. Identité du document à travers ses langues** — `translationFamilyId` | **oui** | Sans elle, aucune page ne peut proposer sa traduction, et `hreflang` n'a rien à annoncer. C'est le minimum pour que L4 existe |
| **2. Quelle version est la SOURCE** | non | Une page traduite doit pouvoir dire de quoi elle est la traduction. Et `hreflang` demande un `x-default` : le choisir sans savoir quelle version est la source serait arbitraire |
| **3. La traduction est-elle À JOUR de sa source** | non | **C'est le besoin qui porte un risque de publication.** Publier une traduction d'une version périmée affiche au visiteur une promesse que la version source ne fait plus. Le site ne peut pas le déduire : `updatedAt` plus ancien ne veut pas dire périmé — une traduction peut n'avoir rien eu à reprendre |

**La forme minimale qui me suffirait**, si elle convient au produit : sur le document traduit, la
**version de la source dont il est la traduction**. Un identifiant de révision ou une date assumée
par la source — peu importe la forme, pourvu qu'elle soit **déclarée et comparable**, jamais
inférée. Le site en dérive alors un booléen qu'il peut porter : à jour / périmée. Si périmée, la
page reste publiée mais le site ne l'annonce pas comme équivalente.

**Ce dont le site n'a PAS besoin**, et qu'il ne faut pas lui donner : le pipeline de traduction, le
statut de relecture, l'auteur de la traduction, les segments. Le site publie ; il ne fabrique pas.

**Une contrainte du site à verser au raccord**, parce qu'elle contraint les deux côtés — et je la
corrige ici, car ma première rédaction était trop grossière.

J'avais écrit : « une langue n'entre dans `CONTENT_LOCALES` que si le produit peut tenir ce que la
page dira **dans cette langue** ». **La condition porte sur la locale de marché, pas sur la
langue.**

Le produit tient une table **fermée** de locales de marché supportées, avec deux propriétés qui
commandent la règle : une entrée y est une **décision** et non une capacité déduite d'un code ISO,
et **aucun repli géographique n'est autorisé** — une locale absente est refusée explicitement, sans
substitution par la région voisine ni par la langue seule.

> Le contenu de cette table n'est pas recopié ici. **Ce dépôt est public, le dépôt produit ne l'est
> pas**, et la composition d'un marché ouvert est une information commerciale. Elle se lit à la
> source au moment d'ajouter une locale.

Donc « telle langue est ouverte » est une phrase sans objet : ce qui est ouvert, ce sont des locales
de marché, une par une. Une entrée de
`CONTENT_LOCALES` nomme une **langue** — c'est le bon axe pour `<html lang>` et pour le texte d'une
page — mais **son admission se décide sur les locales de marché de ses lecteurs**. Ajouter `es`
sans nommer lesquelles ferait promettre au site une mesure que le produit refuse, en silence,
exactement là où le repli géographique est interdit.

Nuance qui borne la contrainte : elle s'applique aux pages qui **promettent une mesure**. Des
mentions légales dans une langue de plus ne dépassent pas le produit du seul fait d'exister.

**Le garde-fou n'est pas écrit**, et c'est délibéré : deux locales aujourd'hui, toutes deux
adossées à un marché supporté, et une table de marchés recopiée dans ce dépôt dériverait en silence
de celle du produit. Il appartient au lot qui ouvrira une troisième locale — c'est là que la table
devra être **lue**, pas devinée.

---

## 5. Sorties brutes

### État mesuré du corpus

```
17 documents · langues déclarées : {"en":17}
documents portant un translationFamilyId : 0 · familles à ≥2 langues : 0
routes de collection : faq → en · insights → en · methodology → en
```

### Vérification par mutation — un document fr dans une collection servie par (en)

```
$ sed 's/^language: en$/language: fr/' content/insights/observatory-not-cms.md \
      > content/insights/observatoire-pas-cms.md

     × chaque document déclare une langue, et c'est celle du groupe qui le sert 28ms
     × le corpus est entièrement anglais, et les trois routes de collection aussi 8ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
AssertionError: expected [ Array(1) ] to deeply equal []
+   "insights:observatoire-pas-cms : déclare « fr » mais est servi par le groupe « en » (/insights/[slug])"
AssertionError: insights:observatoire-pas-cms: expected 'fr' to be 'en'
```

Le message nomme le document, sa langue déclarée et le groupe qui le sert : il se lit sans ouvrir
le code.

### Suites

```
$ pnpm typecheck                                             exit 0
$ pnpm vitest run tests/content-language.test.ts             9 passed (9)
$ pnpm vitest run tests/content-gates.test.ts \
                 tests/a1r-contract-seal-ajv.test.ts        38 passed (38)   ← contrat scellé intact
diff d'échecs vs 6c3add64 : 34 / 34, NOUVEAUX 0
```

### Portes

Voir §5 de `L2-arborescence-et-selecteur.md` pour la condition de mesure sur `.artifacts/`, et le
commit `4c00093` qui l'a fermée.

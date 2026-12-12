# Architecture internationale — inventaire qui trie

Mesuré le 12/12/2026 sur `main` à `b17e220`. **Aucun code n'est écrit par ce lot** : le mandat
demande d'« identifier les travaux prêts, ceux qui restent incomplets et ceux qui peuvent être
finalisés indépendamment du choix des domaines ». Une mesure qui trie peut faire tomber du travail,
et c'est son seul objet.

## L'état, en trois chiffres

```
locales déclarées (CONTENT_LOCALES)              fr, en
pages par groupe de routes                       app/(fr) : 4      app/(en) : 12
documents déclarés comme la MÊME page en 2 langues   1  (l'accueil)
```

Le site est **bilingue dans son cadre** et **monolingue dans son contenu**, à une page près.
`LOCALISED_DOCUMENTS` ne déclare qu'une paire : `{ fr: "/", en: "/en" }`.

| groupe | pages |
| --- | --- |
| `app/(fr)` | `/`, `/legal`, `/legal/cgv`, `/legal/offres-et-tarifs` |
| `app/(en)` | accueil `/en`, `/faq` + `[slug]`, `/insights` + `[slug]` + `topic/[slug]`, `/methodology/[slug]`, `/privacy`, `/authors/marc-prempain`, `/request-measurement` + `/received`, `/reference-preview/[slug]` |

**Lecture** : le français porte l'accueil et tout l'arbre contractuel ; l'anglais porte le produit,
la méthode et l'éditorial. Ce n'est pas un défaut en soi — c'est un choix qui n'a jamais été
énoncé comme tel, et qui décide ce que `hreflang` peut déclarer : une seule paire.

---

## PRÊT — mesuré, dans `main`, sans question ouverte

| travail | preuve |
| --- | --- |
| deux racines documentaires, une par locale, chacune déclarant son `<html lang>` | export : 16 pages `lang=en`, 4 pages `lang=fr` |
| le libellé suit sa page, marqué dans l'autre langue | production : miroir exact sur les 5 liens du pied de page, dans les deux documents |
| table d'alternates et sélecteur de langue pour le document localisé | `lib/i18n/alternates.ts`, `components/site/LocaleSwitcher.tsx` |
| projection de l'axe de langue d'un tag BCP 47 | `contentLocaleDuTag`, `lib/i18n/negotiate.ts` |
| motifs d'overclaim interdits **par langue**, avec test de complétude | `lib/i18n/copy-guards.ts` — déclarer `es` sans ses motifs fait rougir la CI |
| réception : révisions distinctes, rejouage, refus de l'obsolète, identité du contenu | volet 4, branche `site/reception-rejouage` |

---

## INCOMPLET — chaque point mesuré, aucun supposé

### 1. « Une seule autorité d'indexabilité » n'est PAS atteinte

```
passent par decideIndexability          4 surfaces
  app/sitemap.ts · insights/[slug] · insights/topic/[slug] · reference-preview/[slug]

décident robots À LA MAIN              9 pages
  /legal · /legal/cgv · /legal/offres-et-tarifs · /privacy · /authors/marc-prempain
  /request-measurement · /request-measurement/received
  /methodology/[slug] · /faq/[slug]
```

L'autorité gouverne les **surfaces de contenu** (adossées au corpus, soumises aux quatre portes) ;
les **pages statiques** décident chacune pour elle-même. C'est explicable — une page légale n'a pas
de document de contenu, donc pas de portes à franchir — mais le résultat est que neuf directives
publiques ne sont recoupées par rien.

**Et deux d'entre elles portent le piège que j'ai désarmé ce matin sur `/insights`** :

```ts
// app/(en)/methodology/[slug]/page.tsx  et  app/(en)/faq/[slug]/page.tsx
robots:
  doc.frontmatter.indexingPolicy === "noindex"
    ? { index: false, follow: true }
    : undefined,        // ← aucune directive, donc le défaut du moteur, qui vaut « index »
```

**Mesuré** : les cinq documents concernés déclarent tous `indexingPolicy: noindex`, donc chacun
émet bien `noindex, follow` aujourd'hui. **Le piège est armé et ne tire pas** — exactement l'état
de `/insights` avant son correctif. Le jour où une page de méthode ou de FAQ est ajoutée **sans**
le drapeau, elle n'émet aucune directive, et rien dans son code ne se lit comme une décision : il
n'y a rien à lire.

**Finalisable sans aucun choix de domaine.**

### 2. Neuf URL servent une page vide sans JavaScript

```
/insights/__empty_insights__  et les 8 /insights/topic/<sujet>

JS actif   <html lang>=en · h1 « Page not found » · cadre complet · 5 liens de pied
JS COUPÉ   <html lang>=AUCUNE · texte vu : (VIDE)
```

Avec JavaScript, ces pages rendent correctement la 404 du site : la coquille d'erreur statique de
Next s'hydrate en document complet. **Sans JavaScript, elles servent une page entièrement vide, et
ne déclarent aucune langue.**

Un 404 qui ne rend rien est pire qu'un 404.

**J'avais classé ce point « non-défaut » ce matin**, après avoir constaté que ces pages portaient
`id="__next_error__"` — j'avais vérifié qu'elles étaient des pages d'erreur, pas ce qu'elles
montraient. Et en le redécouvrant cet après-midi j'ai d'abord conclu le contraire, sur la lecture
de l'export, avant que le navigateur ne me détrompe. **Trois lectures du même objet, trois
conclusions** : l'export dit « aucune langue », le navigateur avec JS dit « tout va bien », le
navigateur sans JS dit « page vide ». Les trois sont vraies de ce qu'elles mesurent.

Ce point rejoint une **question déjà posée à Marc** ce matin et non tranchée : un hub de sujet sans
article doit-il dire « rien à montrer ici », comme l'index le fait, plutôt que « page
introuvable » ? Si la réponse est oui, ces neuf pages cessent d'être des 404 et le défaut
disparaît avec elles. **Bloqué sur cette décision, pas sur un domaine.**

### 3. Le contenu est monolingue, sauf l'accueil

Douze pages anglaises, quatre françaises, **une paire déclarée**. `hreflang` ne peut donc annoncer
qu'un document. Les pages de méthode portent d'ailleurs une mention explicite sur l'accueil
français : « Les pages de méthode sont publiées en anglais. »

Ce qui manque n'est pas technique : c'est une **décision de contenu** — quelles pages existent dans
quelle langue. Le gréement est prêt à en déclarer davantage le jour où elles existent.

**Ne dépend d'aucun choix de domaine. Dépend d'une décision éditoriale.**

### 4. Une branche morte à mon nom

```
site/langue-racine-et-registre-20261201
dernier commit  1er décembre · retard 101 commits · 144 fichiers de différence
```

Son contenu — duplication par langue de `faq`, `insights`, `authors` — a été obtenu autrement
depuis, par les groupes de locales. **Reprendre coûterait plus que réécrire.** Je ne la supprime
pas de ma propre initiative ; elle est nommée ici pour qu'elle cesse de ressembler à un lot en
attente.

---

## CE QUI EXIGE LE CHOIX DES DOMAINES, et rien d'autre

La distribution multidomaine par marché. Aucun de ces points ne peut être finalisé avant de savoir
si un marché reçoit **un domaine propre** ou **un préfixe de chemin** :

- la forme des URL par marché, donc `canonicalPath` et les alternates ;
- le `hreflang` inter-domaines, qui suppose des origines connues et approuvées ;
- `sitemap.xml` par domaine, ou un sitemap qui déclare plusieurs origines ;
- `robots.txt` par domaine ;
- le sélecteur de langue, qui deviendrait un sélecteur de **marché** et changerait de nature.

**Rien dans cette liste n'est commencé, et c'est volontaire** : commencer y coûterait un travail
que le choix inverse jetterait. Le double verrou d'indexation (`isIndexableBuild &&
isPublicOriginApproved && !isProvisional`) rend d'ailleurs ce report sans risque : aucune origine
provisoire ne peut émettre un canonical ni se faire indexer.

---

## Ce que cet inventaire propose, sans le décider

Deux lots **finalisables sans choix de domaine**, par ordre de ce qu'ils ferment :

1. **désarmer le piège de `methodology/[slug]` et `faq/[slug]`** — même correctif que `/insights`,
   déjà écrit et gaté ce matin, à appliquer à deux endroits ; et poser la garde qui interdit
   qu'une page publique n'émette **aucune** directive, qui existe déjà en groupe C de
   `tests/insights-directive-explicite.test.ts` et ne demande qu'à être élargie ;
2. **les neuf pages vides sans JavaScript** — mais seulement après la décision sur les hubs de
   sujet, puisqu'une réponse « rien à montrer ici » les ferait disparaître.

Le reste attend une décision : de contenu pour la langue, de domaine pour la distribution.

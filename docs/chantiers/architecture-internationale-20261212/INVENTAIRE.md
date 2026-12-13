# Architecture internationale — inventaire qui trie

Mesuré le 12/12/2026 sur `main` à `b17e220`. **Aucun code n'est écrit par ce lot** : le mandat
demande d'« identifier les travaux prêts, ceux qui restent incomplets et ceux qui peuvent être
finalisés indépendamment du choix des domaines ». Une mesure qui trie peut faire tomber du travail,
et c'est son seul objet.

## L'état, en trois chiffres

```
locales déclarées (CONTENT_LOCALES)              fr, en
pages par groupe de routes                       app/(fr) : 5      app/(en) : 13
documents déclarés comme la MÊME page en 2 langues   2  (l'accueil, les tarifs)
```

Le site est **bilingue dans son cadre** et **monolingue dans son contenu**, à deux pages près.

> **MISE À JOUR DU 13/12/2026.** Ce tableau disait « 1 paire » et « app/(fr) : 4 ». Le lot des
> tarifs a ajouté `/tarifs` et `/pricing` — le même document en deux langues, mêmes montants, même
> donnée rendue par le même composant — et `LOCALISED_DOCUMENTS` déclare désormais **deux** paires :
> `{ fr: "/", en: "/en" }` et `{ fr: "/tarifs", en: "/pricing" }`.
>
> **Mesuré sur l'artefact avant la déclaration**, et c'est ce qui la rendait nécessaire :
>
> | page | alternates, verrou ouvert |
> |---|---|
> | `/` et `/en` | 2 chacune |
> | `/tarifs` et `/pricing` | **0** |
>
> Deux pages de prix qui sont des traductions l'une de l'autre, sans rien qui le dise : aucun
> moteur ne pouvait l'apprendre, et un lecteur arrivé sur l'une n'avait aucun chemin vers l'autre.
> Sur la surface commerciale, c'est le cas où l'annotation sert le plus — deux pages de prix sans
> lien entre elles se concurrencent au lieu de se compléter.
>
> Après déclaration, mesuré dans les deux états : **sélecteur présent sur les quatre pages dès
> maintenant**, et **2 `hreflang` absolus, réciproques et auto-listés sur chacune** le jour où le
> verrou s'ouvre.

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

### Ce que « autorité unique » couvre, et ce qu'elle ne couvre pas

**Mesuré le 12/12/2026**, en comptant les appels et en lisant les octets servis, parce qu'un nom
comme « autorité unique » invite à croire qu'elle couvre tout. Elle couvre **trois routes sur
seize**.

| | routes | lesquelles |
|---|---|---|
| passent par `decideIndexability` | **3** | `insights/[slug]`, `insights/topic/[slug]`, `reference-preview/[slug]` |
| décident leur `robots` à la main | **10** | les deux pages d'index, `privacy`, `authors/…`, `request-measurement` + `/received`, les trois pages `legal`, et `methodology/[slug]` + `faq/[slug]` |
| n'émettent aucun `robots` | **3** | `/` (fr), `/en`, `/faq` |

Les trois gouvernées sont exactement les surfaces adossées au corpus. La frontière est donc nette
et défendable — ce qui est trompeur, c'est le nom, pas le découpage.

**Le lot `site/directive-methode-faq` ne change PAS cette frontière, et il ne faut pas le lire
ainsi.** Il rend les directives de `methodology/[slug]`, `faq/[slug]` et `insights/topic/[slug]`
explicites et composées avec le verrou du site. Les deux premières **décident toujours
elles-mêmes** : elles lisent leur frontmatter, pas les quatre portes. Une porte fermée n'est pas
une porte déplacée.

**Les trois routes muettes héritent du root — vérifié à l'octet, pas supposé.** C'est le pendant
de la subtilité Next mesurée le même jour : *ne pas rendre* la clé `robots` en hérite, alors que
la rendre avec la valeur `undefined` supprime l'héritage. Elles sont donc justes aujourd'hui, et
elles le sont **par héritage, pas par décision** :

| page | verrou fermé | verrou ouvert |
|---|---|---|
| `/`, `/en`, `/faq` | `noindex, nofollow` | **`index, follow`** |
| `/privacy`, `/legal` | `noindex, nofollow` | `noindex, nofollow` |
| `methodology/*` | `noindex, follow` | `noindex, follow` |

Donc le jour où Marc ouvre le verrou, trois pages deviennent indexables **sans qu'aucune ligne de
leur code ne l'ait décidé**. Ce n'est pas un défaut — l'accueil et l'index de FAQ ont vocation à
être indexés — mais c'est une décision que personne n'a écrite, et elle ne se lit nulle part.

**Et une divergence mesurée entre deux surfaces** : verrou ouvert, `/faq` déclare `index, follow`
tandis que le sitemap ne liste que deux URL, `/` et `/en`. Les deux surfaces ne disent pas la même
chose de la même page.

**La cause, mesurée le 12/12/2026** — et ce n'est pas celle que j'ai d'abord cru, ni celle qu'on
m'a proposée. On m'a expliqué que « le sitemap est construit depuis le corpus et `/faq` est une
page statique, donc les deux ne consultent pas la même source ». C'est faux : `app/sitemap.ts:67`
**traite `/faq` explicitement**. La vraie cause est plus étroite et plus intéressante :

```ts
const faqDocs = loadCollection("faq").filter(isIndexable);   // sitemap.ts:36
…
if (faqDocs.length > 0) { entries.push({ url: `…/faq`, … }); }   // sitemap.ts:66-70
```

L'unique document de FAQ déclare `indexingPolicy: noindex`, donc `faqDocs` est **vide**, donc
l'index `/faq` est omis du sitemap. **La présence de `/faq` au sitemap dépend de l'indexabilité de
ses ENFANTS ; sa propre directive, elle, est héritée du root.** Deux critères pour la même page, et
aucun des deux ne consulte l'autre.

Ce n'est pas la frontière contenu/statique vue sous un autre angle : c'est une troisième règle,
locale au sitemap, qu'aucun des deux étages précédents ne décrit.

**Je ne la corrige pas** : un sitemap n'est pas une condition d'indexation, une page absente du
sitemap reste indexable, et je n'ai pas de mesure qui dise laquelle des deux surfaces a raison sur
le fond — un index de FAQ dont aucune réponse n'est indexable a-t-il vocation à être indexé ? C'est
une question éditoriale, pas une question de code.

**La règle à retenir pour qui lit ce document** : treize des seize routes publiques décident leur
indexabilité sans passer par l'autorité. Une règle qu'on croit tenue est plus dangereuse qu'une
règle qu'on sait partielle.

**Et trois d'entre elles portent le piège que j'ai désarmé ce matin sur `/insights`** :

```ts
// app/(en)/methodology/[slug]/page.tsx  et  app/(en)/faq/[slug]/page.tsx
robots:
  doc.frontmatter.indexingPolicy === "noindex"
    ? { index: false, follow: true }
    : undefined,        // ← aucune directive, donc le défaut du moteur, qui vaut « index »
```

**Mesuré** : les cinq documents concernés déclarent tous `indexingPolicy: noindex`, donc chacun
émet bien `noindex, follow` aujourd'hui. **Le piège est armé et ne tire pas** — exactement l'état
de `/insights` avant son correctif.

> **CORRECTION DU 12/12/2026.** La version précédente de ce paragraphe disait que le piège se
> déclencherait « le jour où une page est ajoutée **sans** le drapeau ». C'est **impossible** :
> `IndexingPolicySchema = z.enum(["index", "noindex"])` à `lib/content/content-schema.ts:16` est
> **requis**, et un document sans le champ échoue à la validation. J'avais écrit cette phrase sans
> lire le schéma.
>
> Le déclencheur réel est l'inverse, et il est plus grave. **Mesuré en mutant
> `content/methodology/authority-presence.md` en `indexingPolicy: index`** :
>
> | frontmatter | verrou | directive émise |
> |---|---|---|
> | `noindex` | fermé | `noindex, follow` |
> | `noindex` | ouvert | `noindex, follow` |
> | `index` | **fermé** | **AUCUNE** |
> | `index` | **ouvert** | **AUCUNE** |
>
> Donc un document marqué `index` n'émettait aucune balise **dans les deux états du verrou**, et
> le défaut du moteur — « index » — s'appliquait. Ce n'est pas un piège latent, c'est un
> **contournement du verrou d'indexation** : le double verrou existe précisément pour qu'aucun
> document ne s'indexe tant que Marc n'a pas ouvert le site.
>
> La cause est une subtilité de Next mesurée le même jour : rendre la clé `robots` avec la valeur
> `undefined` **supprime** l'héritage de `rootMetadata`, alors que ne pas rendre la clé du tout en
> hérite. L'omission ne retombait donc pas sur le verrou, elle le supprimait. Mon raisonnement du
> matin — « la valeur du root s'appliquera » — était faux, et c'est la mesure qui l'a dit.
>
> **Et il y a une troisième route**, que je n'avais pas vue et pas cherchée :
> `app/(en)/insights/topic/[slug]/page.tsx` porte la même faute en polarité inverse —
> `undefined` dans le cas où la page **veut** être indexée, et `follow: siteConfig.allowIndexing`,
> qui coupe le signal vers ses propres articles dès que le site se ferme. C'est la garde de source
> écrite pour les deux premières routes qui l'a nommée, sans que je la lui demande.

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

Treize pages anglaises, cinq françaises, **deux paires déclarées** depuis le 13/12/2026. Les pages
de méthode portent une mention explicite sur l'accueil français : « Les pages de méthode sont
publiées en anglais. »

Ce qui manque n'est pas technique : c'est une **décision de contenu** — quelles pages existent dans
quelle langue. Le gréement l'a prouvé : la seconde paire n'a demandé qu'une ligne de déclaration et
deux câblages, parce que les pages existaient. **Il n'attend que des pages, pas du code.**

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

1. ~~**désarmer le piège de `methodology/[slug]` et `faq/[slug]`**~~ — **FAIT le 12/12/2026**,
   branche `site/directive-methode-faq`, et élargi à `insights/topic/[slug]`, troisième route de
   la même classe trouvée par la garde elle-même.

   Deux précisions contre ce que ce point annonçait. D'abord, le groupe C de
   `tests/insights-directive-explicite.test.ts` **était déjà universel** : il parcourt toutes les
   pages exportées et exige de chacune une balise `robots`. Il n'y avait rien à élargir — j'avais
   écrit « ne demande qu'à être élargie » sans le relire. Ce qui manquait n'était pas sa portée,
   c'était un étage : une garde de **source**, parce qu'une garde d'artefact ne voit qu'une route
   dont un document existe, et qu'une branche de ternaire que nul document n'emprunte encore
   n'apparaît dans aucun artefact. C'est `tests/directive-robots-explicite.test.ts`.

   Ensuite, cette garde de source interdit trois choses, pas une : qu'une directive puisse valoir
   `undefined`, qu'un `index` s'affirme sans consulter le verrou du site, et qu'un `follow` soit
   asservi à ce verrou — `follow` porte sur le droit des **autres** pages à recevoir du signal, pas
   sur celle qui l'émet.
2. **les neuf pages vides sans JavaScript** — mais seulement après la décision sur les hubs de
   sujet, puisqu'une réponse « rien à montrer ici » les ferait disparaître.

Le reste attend une décision : de contenu pour la langue, de domaine pour la distribution.

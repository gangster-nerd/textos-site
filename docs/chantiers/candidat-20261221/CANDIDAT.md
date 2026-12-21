# Candidat consolidé privé — 21/12/2026

Mandat de Marc, §4 : *« constituer un candidat consolidé privé… actualiser les manifestes
nécessaires… déployer une Preview privée protégée »*, avec ses limites : *« ne pas fusionner dans
une branche déclenchant automatiquement une publication publique ; maintenir les protections et
l'interdiction d'indexation »*.

```
branche   candidat/consolide-20261221
base      5e25246  (origin/main, INCHANGÉ)
contenu   18 lots, LISTÉS ci-dessous plutôt que comptés
```

### Les dix-huit lots, nommés

```
catalogue-epingle              insights-promesse-exacte     nav-entree-commerciale
cgv-19-4-langue                lim-matrice                  phrase-tarifs-fr
contact-raccorde               manifeste-87510cea-20261219  request-measurement
cta-locale                     matrice-contre-87510cea      tarifs-entree-produit
fixtures-hors-export           modalites-epinglees          vocabulaire-v4
garde-un-seul-moteur           gardes-copie-une-declaration h1-accueil-fr
```

**La liste, et non le nombre.** J'ai écrit « 14 lots », puis « 15 », puis « 16 » dans cette
page au fil des ajouts, en additionnant de tête. Un nombre se périme à chaque fusion sans que
personne ne le voie ; une liste se vérifie en une commande :

```
for b in <branches origin/site/*> ; do
  [ $(git rev-list --count origin/main..$b) -gt 0 ] && git merge-base --is-ancestor $b HEAD \
    && echo $b
done
```

`manifeste-87510cea-20261219` y figure sans avoir été fusionné séparément : il arrive par
`vocabulaire-v4`. C'est une raison de plus de lister plutôt que de compter — une addition à la
main l'aurait compté en trop ou l'aurait oublié.

---

## SI VOUS NE LISEZ QU'UNE PAGE

**Ce que c'est.** Dix-huit correctifs de la vitrine, assemblés sur une branche, déployés en Preview
privée protégée. `main` n'est pas touché. Rien n'est publié. Le tout est prêt à recevoir une
décision de publication, pas à la remplacer.

**La seule chose qui a changé de nature.** Actualiser le manifeste produit — ce que le mandat
demande — **ouvre la porte produit de l'entrée commerciale**. Les trois capacités du self-serve
étaient absentes du manifeste d'août ; celui de décembre les déclare `public_marketable`. Le code
dit de cette condition : *« C'est la décision de publication de Marc, côté produit ; le site ne
peut pas la prendre à sa place »* — **le produit l'a prise.**

> Rien de nouveau n'est servi pour autant, parce qu'une deuxième condition manque
> (`PRODUCT_ENTRY_URL`, non configurée). **Mais la vitrine était protégée par la déclaration du
> produit ; elle ne l'est plus que par une variable d'environnement non posée.** Un témoin rougit
> si elle est posée. Détail au §2.

**Ce qui n'est pas vert, et pourquoi je ne l'ai pas réparé.** Deux cas de test échouent dans le
candidat. Ils ne viennent pas des correctifs : ils viennent de l'actualisation du manifeste, et les
réparer demanderait deux **actes de déclaration** qui ne m'appartiennent pas —

1. **déclarer 24 capacités au registre du site**, soit 24 décisions sur ce que la vitrine
   s'autorise à affirmer sur le produit ;
2. **réépingler la provenance de 17 documents**, ce qui affirmerait que les preuves de chacun
   résolvent contre le produit de décembre. Je ne l'ai pas vérifié document par document, **donc
   je ne l'affirme pas**.

Les deux rouges disent la vérité sur ce qui manque. Un candidat qui les cacherait serait moins
vérifiable, pas plus. Détail au §3.

**Ce qu'il faut décider.** Trois décisions éditoriales de contenu, la valeur du canal de contact du
contrat, et ce que le candidat laisse ouvert : `ACQ10-02`, les modalités d'offres, le périmètre des
gardes de copie. Détail au §4.

---

---

## 1. La Preview privée, et sa protection MESURÉE

```
déploiement Vercel `jrv886dhh`     READY · commit `829c791`
(l'URL n'est pas écrite ici : elle porte l'identifiant de compte, et ce dépôt est public)

  /            HTTP 302  →  « Protected by Vercel Authentication »
  /robots.txt  HTTP 302  →  idem
  /tarifs      HTTP 302  →  idem
  /legal/cgv   HTTP 302  →  idem
```

**Et je cesse de courir après l'URL.** Chaque poussée redéploie et en crée une nouvelle ; j'ai
corrigé celle citée une fois, et le commit de correction l'a périmée à son tour. La référence
stable n'est pas une URL, c'est **la branche** : la Preview à ouvrir est toujours **le dernier
déploiement de `candidat/consolide-20261221`**, que le tableau de bord Vercel donne en un clic.

Ce qui ne périme pas, en revanche, et qui est la seule chose qui compte ici :

> **la protection ne dépend pas du déploiement.** Le projet porte
> `ssoProtection: { deploymentType: "preview" }` — **toute** Preview l'exige, celle-ci comme les
> suivantes. Je n'ai modifié aucun réglage, et aucune poussée ne peut l'affaiblir.

**Aucun contenu n'est servi sans authentification.** La protection n'a pas été ajoutée par moi :
le projet porte `ssoProtection: { deploymentType: "preview" }`, donc **toute** Preview l'exige, et
je n'ai modifié aucun réglage. La branche de production reste `main`, que ce candidat ne touche pas.

**Et l'interdiction d'indexation tient** : `robots.txt` de l'export sert `User-Agent: * / Disallow: /`.
À noter, parce que c'est la vraie forme de la protection : 31 des 39 pages portent un `noindex` de
page ; les 8 autres sont protégées par `robots.txt` et par l'authentification, pas par leur propre
balise.

---

## 2. CE QUE L'ACTUALISATION DU MANIFESTE OUVRE — à lire avant tout le reste

C'est la conséquence la plus lourde du candidat, et elle n'est pas un effet de bord d'un import de
vocabulaire.

```
                             août (d1b8b5055)   décembre (87510cea8)
self-serve-onboarding        ABSENTE            public_marketable · homepage|faq
authenticated-product-entry  ABSENTE            public_marketable · homepage|faq
ui-measurement-launch        ABSENTE            public_marketable · homepage|faq

selfServeCtaGate.eligible    false              TRUE
```

L'en-tête de `lib/conversion/product-entry.ts` dit de cette condition :

> « C'est la décision de publication de Marc, **côté produit** ; le site ne peut pas la prendre à
> sa place. »

**Le produit l'a prise.** La première des trois conditions de l'entrée commerciale est désormais
ouverte.

### Rien de nouveau n'est servi pour autant, et c'est mesuré

Les trois conditions sont cumulatives. La deuxième — `PRODUCT_ENTRY_URL` — n'est pas configurée.
Mesuré sur l'export du candidat : **aucune** des quatre pages commerciales (`/`, `/en`, `/tarifs`,
`/pricing`) ne porte `data-product-entry` ni aucun libellé d'entrée.

**Mais la nature de ce qui protège la vitrine a changé.** Elle était protégée par la déclaration du
produit ; elle ne l'est plus que par une variable d'environnement non posée. `tests/product-entry.test.tsx`
porte désormais un témoin qui rougit si `PRODUCT_ENTRY_URL` est posée — c'est le verrou qui reste.

---

## 3. Les sept bancs hérités : cinq recalculés, deux hors de ma main

Ils épinglaient les faits du manifeste d'août. **Ils sont antérieurs à ce lot** — mesuré sur
`origin/site/vocabulaire-v4` seul : sept avant, sept après.

### Recalculés (5)

| banc | ce qu'il disait | ce qu'il dit |
|---|---|---|
| `product-entry` | la porte self-serve est fermée | elle est ouverte **côté produit**, et rien n'est servi sans `PRODUCT_ENTRY_URL` |
| `CTC-5` | les trois restent `internal_only` | `truth-check` oui ; les deux autres sont `public_beta`, et **jamais** `public_marketable` |
| `CTC-6` ×2 | — | **ils étaient mal bâtis**, voir ci-dessous |
| `CTC-7` | — | idem |

Deux lots ont rejoint le candidat après coup :

- **`site/contact-raccorde`** (`ACQ10-04`) raccorde les cinq emplois du canal de contact du contrat
  à une seule valeur commitée, **sans la choisir** — elle reste `null`, et le marqueur
  `[[CONTACT-À-DÉFINIR]]` reste donc servi.
  Dossier : `docs/chantiers/contact-contrat-20261221/DOSSIER.md`.
- **`site/modalites-epinglees`** (`MODALITES`) épingle la projection des offres produite par la lane
  Facturation : quotas, périodicités, durées et sorties des trois colonnes Découverte / Essai /
  Payant. **Aucune page, aucune copie commerciale** — l'autorité est posée avant la surface, pour
  qu'une surface écrite d'abord n'ait pas déjà choisi ses nombres.
  Provenance : `product-catalog/MODALITES-IMPORT.md`.

**CTC-6 et CTC-7 n'étaient pas périmés, ils étaient mal bâtis.** Ils éprouvaient la logique de la
porte en la lisant par accident sur l'état du manifeste : « capacités requises absentes » était une
propriété du manifeste d'août, pas une hypothèse du cas. CTC-7 ajoutait même des entités
synthétiques à une liste contenant désormais les mêmes identifiants, et `selfServeCtaGate` trouvait
les **vraies** en premier. Les deux construisent maintenant leur socle en retirant ces
identifiants : ils éprouvent un comportement, et ne se repérimeront pas au prochain épinglage.

### NON faits, et ce ne sont pas des recalculs de banc (2)

`tests/product-manifest.test.ts` porte deux invariants que l'actualisation du manifeste rompt. Les
réparer demande **deux actes de déclaration**, pas deux mises à jour de valeurs attendues.

**a. Déclarer 24 capacités au registre du site.**

```
capability_absent_from_registry   24
publication_kind_divergence        6   site plus restrictif que produit
site_more_restrictive_surfaces     6   site plus restrictif que produit
```

Les 24 : `action-proposal`, `authenticated-product-entry`, `bounded-autonomy-mandates`,
`business-approved-query-panel`, `commit-to-content`, `competitor-source`, `customer-cli`,
`editorial-quality-gate`, `governed-demand-intake`, `governed-headless-delivery`,
`mcp-distribution`, `organization-invitation`, `page-update`, `performance-checks`,
`publication-observation`, `question-performance`, `self-serve-onboarding`,
`site-derived-site-expressions`, `ui-measurement-launch`, `workspace-action-lifecycle`,
`workspace-budget-policy`, `workspace-scoped-wordpress-draft`, `workspace-system-health`,
`writer-fabric`.

Le registre du site dit **ce que le site sait du produit et ce qu'il s'autorise à en dire** :
`isMarketable` et `selfServeCtaGate` le lisent. Écrire 24 entrées, c'est prendre 24 décisions sur
ce que la vitrine peut affirmer. **Je ne les prends pas.**

Les 12 divergences, elles, vont toutes dans le sens **sûr** : le site déclare `internal_only` et
aucune surface là où le produit déclare `public_beta` avec surfaces. Elles sont de sévérité
`report`, pas bloquantes, et la conservatisme est du bon côté.

**b. Réépingler la provenance de 17 documents de contenu.**

Le contrat exige que chaque document routé porte `productSnapshotSha === manifest.snapshotCommit`.
Dix-sept documents portent encore `d1b8b5055`. **Changer ce champ n'est pas une synchronisation :
c'est affirmer que les preuves de chaque document résolvent contre le produit de décembre.** Je ne
l'ai pas vérifié document par document, donc je ne l'affirme pas. `checkProvenance` sait trancher —
mais c'est un travail à faire, pas un `sed`.

---

## 3 bis. Les cinq dossiers du périmètre V1, mesurés AU CANDIDAT

Un registre tenu ailleurs classe cinq dossiers « développé non intégré » ou « signalé ». Voici leur
état réel **dans ce candidat**, chacun avec le geste qui l'établit — l'export servi, pas le code.

> **LA PORTÉE DE CE TABLEAU, avant ses verdicts.** « Porté » veut dire *porté par le candidat*, pas
> *servi au public*. **`main` n'en sert aucun** : il est à `5e25246`, inchangé depuis le 13/12, et
> rien de ce candidat n'y est fusionné. Un dossier porté ici est **développé**, pas **livré**.
>
> La distinction n'est pas une précaution de style. Sans elle, ce tableau dirait que cinq griefs
> sont à moitié réglés en production, alors qu'ils le sont **dans une branche que personne n'a
> encore décidé de publier.** Un relevé sans sa portée en affirme un autre.

| dossier | état au candidat | ce qui l'établit |
|---|---|---|
| `NAV` | **porté** | la nav servie des deux accueils |
| `CTA` | **porté** | aucun libellé anglais sur les pages françaises servies |
| `ACQ10-11` | **partiel** | le contrat est atteignable depuis l'EN, mais en français seulement |
| `ACQ10-12` | **partiel** | le chemin EN existe ; `/pricing` mélange deux langues |
| `ACQ10-02` | **absent** | aucun marqueur d'achat dans les 39 pages |

### `NAV` — porté. Le registre le classe « signalé », et c'est faux ici.

```
out/index.html   header servi :  TextOS · Tarifs · Insights · Methodology · FAQ
                 liens        :  /  /tarifs  /insights  /methodology/…  /faq
out/en.html      header servi :  TextOS · Pricing · Insights · Methodology · FAQ
                 liens        :  /  /pricing  /insights  /methodology/…  /faq
```

L'entrée produit est dans la nav **servie**, dans les deux langues. Le grief — « la nav servie est
Insights / Methodology / FAQ, aucune entrée produit » — était vrai de `main` et ne l'est plus ici.

### `CTA` — porté.

Huit libellés anglais du parcours cherchés dans le texte servi de `out/index.html` et
`out/tarifs.html` : **aucun**. Le grief portait sur des libellés anglais servis sur le parcours
français ; le lot `cta-locale` l'a fermé, et `tarifs-entree-produit` le maintient sur `/tarifs`.

### `ACQ10-11` — partiel. Atteignable, pas traduit.

```
out/en.html → href="/legal" lang="fr">Documents légaux
            → href="/legal/offres-et-tarifs" lang="fr">Offres et tarifs
documents servis : out/legal.html · out/legal/cgv.html — FRANÇAIS uniquement
```

Le contrat **est** atteignable depuis la vitrine anglaise : le grief d'inaccessibilité est levé. Ce
qui reste est une question de langue, pas de chemin — et l'attribut `lang="fr"` sur ces liens est
correct : il annonce honnêtement qu'ils mènent à du français.

### `ACQ10-12` — partiel. Le chemin existe, la langue n'est pas continue.

```
out/en.html   → /pricing          servie
out/pricing.html, texte servi :
  « Pricing … Plan Per month Per year  Découverte free —  Essentiel 89 € 890 €
    Pro 249 € 2 490 €  Agence 690 € 6 900 €  …  Client supplémentaire 49 € per month · 490 € per year »
```

**Le chrome est anglais, les noms d'offres et d'options sont français.** Un parcours commercial
anglais existe donc de bout en bout, mais il n'est pas continu en langue. Je n'ai rien traduit :
renommer des offres sur une surface commerciale est une décision, pas une correction.

### `ACQ10-02` — absent, et c'est mesuré sur dix marqueurs.

```
cherchés dans les 39 pages : data-product-entry · checkout · Acheter · Choisir cette offre ·
  Souscrire · Subscribe · Buy · Choose this plan · Commencer · Get started
trouvés : AUCUN
```

Cohérent avec ce qui est écrit au §2 et au §4 : l'entrée produit ne rend pas (`PRODUCT_ENTRY_URL`
non configurée), et le contrat `entry-handoff@1` ne transporte de toute façon pas l'offre
(`planId 0 · offer 0 · amount 0 · price 0 · interval 0 · currency 0`). **Le candidat ne porte rien
de `ACQ10-02`, et ne le prétend pas.**

### Une faute de mesure, corrigée avant d'être rapportée

Mon premier relevé disait que l'accueil anglais **ne liait pas** `/pricing` — ce qui aurait classé
`ACQ10-12` « absent ». C'était faux : j'affichais les liens triés et coupés aux neuf premiers, et
`/pricing` arrive en dixième position alphabétique. **Un compte plafonné par la commande qui le
produit n'est pas une mesure**, et celui-là aurait inversé un verdict.

---

## 4. Ce qui reste décision, et que je n'ai pas prise

- **Les trois décisions éditoriales de `content:verify`** : `product_proof`, `faq`, `methodology`.
  « NO_CHANGE accepté » est une réponse recevable **si c'est la vraie**. Préparées, pas prises.
- **Les deux bundles périmés** (`authoritative-a0efa14`, `candidate-3cfae58`) épinglent encore
  `d1b8b5055`. Même nature que §3.b.
- **`ACQ10-02` reste ouvert.** Le candidat satisfait `ACQ10-07` — un chemin vers le produit existe
  depuis les pages de tarifs — mais `entry-handoff@1` ne transporte pas l'offre :
  `planId 0 · offer 0 · amount 0 · price 0 · interval 0 · currency 0`. Un « Choisir cette offre »
  qui perdrait l'offre en chemin serait la simulation qu'`ACQ10-05` interdit.
- **Les cinq `[[CONTACT-À-DÉFINIR]]`** servis dans les CGV, et les trois autres points du dossier de
  publication (`docs/chantiers/publication-20261220/DOSSIER.md` §4).

---

## 5. État des portes sur le candidat

```
tsc --noEmit    0
vitest run      85 / 86 fichiers · 1521 tests · 2 rouges, nommés au §3
build preview   OK
robots.txt      User-Agent: *  /  Disallow: /
Preview         READY · 302 sur toutes les routes testées sans authentification
main            5e25246 — INCHANGÉ
```

**Les deux rouges sont dans le candidat, et je ne les cache pas.** Ils ne viennent pas de ce lot ;
ils viennent de l'actualisation du manifeste que le mandat demande, et ils nomment deux actes de
déclaration qui appartiennent à Marc, pas à moi.

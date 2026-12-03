# Prose corrigée — ctc-reading-cited-sources (2026-12-03)

Les cinq corrections de la revue du 3 décembre, en **texte exact de remplacement**, prêtes pour la
chaîne. Pendant machine-lisible : `slot-corrections-2026-12-03.json`.

**Ce document n'est pas une sortie de chaîne.** Il ne porte aucun reçu, aucune empreinte régénérée,
et il ne modifie pas `content-document.json`. Voir §Blocage.

| | |
|---|---|
| Branche | `ctc/p06-paquet-preuves-reading-cited-sources-20261203` |
| Paquet de preuves | `ebc6c9e` |
| Document lu | `content-document.json` `0d20288e…`, **non modifié** |
| Vérité produit | `2faf90e6…` |

## Blocage : les artefacts ne peuvent pas être régénérés d'ici

`scripts/textos/run.ts` refuse de démarrer sans `--textos-path` pointant sur un checkout de
`gangster-nerd/textos-v0` **exactement** au pin d'écrivain de `textos/tool.json`
(`2faf90e681c1b0ccf345a80ea6e637fd89be88ab`), arbre propre. C'est
`scripts/textos/steps/write.ts` qui écrit `receipt.json` et le reste.

Aucun checkout de ce genre n'existe dans ce conteneur, et cette session n'a pas accès en lecture à
`textos-v0` (`gh api` → HTTP 403 ; `add_repo` refusé par le classificateur de permissions).

**Ce que je n'ai donc pas fait, volontairement** : éditer `content-document.json` à la main.
`receipt.json` porte `contentDocumentSha256: 0d20288e…` ; une édition manuelle laisserait cette
empreinte décrire des octets qui n'existent plus — **un dossier dont les propres empreintes
mentent**. Aucune empreinte historique n'est recyclée comme preuve de nouveaux octets.

**Ce qu'il faut** : un checkout `textos-v0` à `2faf90e6` disponible pour une session capable de
lancer la chaîne, ou une session qui en a déjà un et consomme ce fichier.

## C1 — la condition d'idempotence (bloquant, `section-1:body`)

> « The reading step has its own limits on requests and duration and sends one request at a time to a
> given origin. **It is idempotent per brief and key**: resuming one identified preparation does not
> re-send a request that preparation already sent. **It is not a promise that a page is fetched only
> once per brief.** A preparation can be resumed after an interruption, or cancelled. »

**Clause causale retirée le 2026-12-03.** J'avais écrit « *because a later preparation identified by a
different key falls outside it* ». F1 a mesuré l'inverse de ce que cette clause suggérait : un
instantané périmé est **refetché**, et un instantané frais est réutilisé **à travers les clés**, la
réutilisation étant portée par le brief. La clause aurait conduit le lecteur à conclure qu'un jour
nouveau refetche tout.

Le mécanisme lui-même n'est **pas** écrit : il faudrait une preuve qui le porte, et `section-1`
n'admet que `ev-rs-01` et `ev-rs-03`. Ajouter une preuve changerait `intake.json`, donc
`executionPlanHash` — autre lot.

Les deux phrases qui restent sont portées par « idempotente par (brief, clé) ». **Aucune raison n'est
offerte, donc aucune raison fausse ne l'est.**

*Écrit dans* `responses/section-1.json` : `s1`–`s4` **factual** sur `ev-rs-01`, `s5` **factual** sur
`ev-rs-03`, `s6` **editorial**. Les phrases sont resserrées par rapport à la première version de ce
document, pour que **chaque énoncé se type proprement** : la clause de portée est devenue sa propre
phrase factuelle au lieu d'être mêlée à une incise éditoriale, parce qu'une entrée du registre doit
correspondre mot pour mot à une phrase du slot.

Appuyé par `ev-rs-01` : « idempotente par **(brief, clé)**, reprenable, annulable ». **Une mesure
conditionnelle garde sa condition** : la condition est portée comme la **portée** de la garantie — ce
qu'elle ne couvre pas — et cela se déduit du seul extrait approuvé.

**Ce que je n'ai pas écrit, et pourquoi.** Que le service construise une clé quotidienne par
déclencheur, et qu'un instantané périmé puisse être relu. Ton instruction le décrit depuis le code à
`2988d955` ; **aucun extrait approuvé de ce dossier ne le porte**, et cette session ne peut toujours
pas lire `textos-v0`. L'écrire mettrait une affirmation produit invérifiable dans de la prose
lecteur — exactement le défaut que le constat `F1` du paquet reproche à l'article. Pour l'affirmer
positivement il faut d'abord une preuve de la bonne portée à un SHA nommé.

## C2 — la généralisation sur les autres outils (retirée)

« A tool that reads in a hurry tends to get blocked, and then reports gaps that are not real. »
**Retirée** — le remplacement de C1 contient tout le premier paragraphe sans elle, et donne à la
place la raison directe des limites, **sans attribuer de comportement à un autre outil**. Aucun
extrait du dossier n'observe le comportement d'un autre produit.

## C3 — la qualification humaine, bornée à cette préparation

Portée de `ev-rs-05` (commit `cf5b34a`, sujet : « a2 — extraits **candidats** proposés par la
préparation des sources, jamais approuvés ») : les candidats de **cette** préparation.

- `section-4:body` → « **In this cited-source preparation**, none of the candidate passages is
  approved or offered to the writer until a person qualifies it. […] **What this note describes is
  that preparation and its candidates**. » *(clôture reformulée après l'alerte de la chaîne : la
  version précédente, « not a human step bolted onto every path through the product », était lue
  comme une recommandation normative absolue — alerte non bloquante, mais qui ressortirait à chaque
  tour. La borne reste portée deux fois : par `s3` et par cette clôture, désormais descriptive.)*
- `answer-1` → « Nothing **this preparation** reads turns into a statement by itself; it becomes
  **candidate** material for a person to look at. »
- légende de la figure → « **In this cited-source preparation**, TextOS checks robots.txt… »
- frontière de la figure → `figures[0].boundary.lines` du brief passe de
  `["Nothing proposed reaches the", "writer before a person decides."]` à
  `["Nothing this preparation proposes", "reaches the writer unqualified."]`. La chaîne rend la figure
  **et en dérive le texte alternatif** depuis ces lignes : la chaîne alt n'est jamais éditée à la
  main. Largeurs : 28 et 31 caractères avant, 33 et 31 après — la première ligne gagne cinq
  caractères, et comme je n'ai jamais vu la figure rendue depuis cette session, un débordement de
  cadre apparaîtrait dans la sortie de chaîne et me reviendrait au lieu d'être deviné. `unqualified`
  reprend le vocabulaire du quatrième nœud de la figure, « Person qualifies ».

Le plafond de trois passages (`ev-rs-04`) reste une propriété **de cette préparation**, jamais un
quota général de l'offre. Le premier paragraphe de `section-4:body` se lit déjà ainsi : inchangé.

## C4 — cadre et date (`lead:body`)

Phrase ajoutée en fin de lead :

> « It is a **design note**: what follows is read from the product's own commits of
> **26 October 2026**, at a pinned build, and describes **how that reading path was built at that
> date**. »

507 caractères pour une borne de slot de 300 à 700.

**Reformulé le 2026-12-03 après le refus de la chaîne.** La version précédente **niait** la
disponibilité — « *not that the behaviour has been received end to end or that the capability is
available to buy* ». Elle a été **bloquée** comme une affirmation de disponibilité attribuée à
l'entité suivie : le filet lit le sujet et **pas la polarité**, donc une dénégation et une
affirmation lui sont le même énoncé. Consigné en `F12`.

La borne est maintenant portée par **le cadre daté seul**, et la dénégation a disparu. L'article ne
revendique nulle part une disponibilité : il n'y avait donc rien à nier. La dénégation était une
ceinture en plus des bretelles, et le cadre suffit.

**Pas corrigé par reclassement en `editorial`** : le filet scanne le texte quel que soit le `kind`
déclaré, donc ça n'aurait pas marché — et si ça avait marché, exempter de l'exigence de preuve la
phrase même qui borne la portée serait `F2` commis sur la phrase qui existe pour empêcher `F2`.

*À noter* : `section-2` contient aussi le mot « available » — « *reported as not available, never as
absent* » — et ce slot **passait** au run d'origine, parce que le sujet y est une page. Le
déclencheur est la revendication attribuée à **l'entité suivie**, pas le mot. `section-2` reste donc
intact.

Preuves datées : `retrievedAt` 2026-10-26 (`ev-rs-01..09`) et 2026-10-29 (`ev-rs-10`),
`operator_supplied`, `descriptive`. Produit épinglé `2faf90e6…`. Aucune propriété réseau du chemin
des sources citées n'a été relue (`F10`, toujours non vérifié), et le manifeste à ce même SHA ne
déclare aucune capacité couvrant la lecture des sources citées (`F8`).

**Rien n'est annoncé** comme disponibilité, date, prix ou SLA, et **aucune nouveauté du 3 décembre**
n'est annoncée : cette revue n'a produit aucune observation produit nouvelle.

## C5 — conclusion utilisable seule (`editorial-next-step:body`)

> « If you take one thing from this note, take the question it implies about any tool you let read
> the web for you: not whether it can reach a page, but what it records when it cannot, and who
> decides that what it read is worth citing. Those two answers tell you more than any feature list. »

Mesure : le brief déclare deux `relatedDocumentIds`, mais `relatedContentIds` est **vide** dans le
document adapté et dans la surface résolue, `showRelatedContent: false`, et les deux destinations
sont `draft` / `UNCERTIFIED` / `noindex` avec `humanReview: pending` — **indisponibles au lecteur**.
Les relations ne sont donc **pas** rétablies ; la conclusion tient seule.

## C6 — répétitions réduites, rien allongé

`C1` cesse une troisième redite du budget, `C4` ne le garde dans le lead que comme cadre. La réponse
courte garde les deux faits, puisque tu demandes de la conserver. **Aucune section allongée** : le
repère de profondeur est un repère, pas une cible, et `section-1:body` corrigé est un peu plus court
que l'original.

## Conservé

Réponse courte · quatre sections · cinq questions au fournisseur (`verify:decision-points`,
inchangé) · figure · bloc Sources · et la distinction entre une page non observée et une information
absente (`section-2:body`, inchangé — `ev-rs-10` : « `not_available` never converted to absence »).
Aucune génération complète : la revue ne la justifie pas.

## Verdicts historiques, non résumés par « tout est validé »

`receipt.json` et `article-review.json` portent un favorable du contrat CTC **structurel** en
`controlled_preview`, avec `substantiveQuality: not_demonstrated`. `editorial-quality.json` porte un
**échec** du profil générique de guide — périmètre et entrée différents (`F6`, `F7`). Le brief reste
`humanReview: pending` ; le document `draft` / `UNCERTIFIED` / `noindex`.

PR #25 reste ouverte en brouillon et n'est pas la voie. Cette session n'a rien fusionné.

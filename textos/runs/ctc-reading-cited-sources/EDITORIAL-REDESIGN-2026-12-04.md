# Refonte éditoriale — `ctc-reading-cited-sources`

**Session** : CTC P06 · **Date** : 2026-12-04 · **Lane** : REFERENCE
**Origine** : refus de Marc du 04/12, point 2 de sa répartition, relayé par F1.
**Jeton détenu** : `GO CODE` (écriture locale, write-set du dossier). Aucun commit,
aucun push, aucune exécution de chaîne dans ce document.

**Avertissement de portée.** Je n'ai pas lu `VERDICT-MARC-20261204.md`, ni
`PASSATION-F1-20261204.md`, ni l'étalon « Authority Intelligence » et son
`README.md` : ils sont dans `textos-v0`, hors de ma portée. Tout ce document est
établi sur les sources que je peux vérifier — le brief, l'intake certifié, les
`responses/**` et le reçu. **Rien ici n'est comparé à l'étalon**, et la cause
technique du mandat éditorial est traitée comme une consigne reçue
(« ne pas compenser par le texte »), jamais comme un fait que je reprendrais à
mon compte.

---

## 1. Les répétitions sont structurelles, pas stylistiques

Recensement sur les onze slots de prose actuels. Quatre propositions reviennent :

| Proposition | Slots qui la portent | Compte |
|---|---|---|
| lecture = étape dédiée, budget, une requête à la fois | `title`, `meta`, `lead`, `answer`, `section-1`, `cited-page-path-caption` | **6** |
| robots.txt lu d'abord | `title`, `meta`, `answer`, `caption`, `section-2` | **5** |
| rien n'est approuvé ; une personne qualifie | `meta`, `answer`, `caption`, `section-4`, + la frontière de la figure | **4 + 1** |
| la morale de clôture | `answer` (« reading the web and repeating it »), `section-4` (« two separate acts »), `editorial-next-step` (« than any feature list ») | **3 fins** |

Six slots sur onze s'ouvrent en réinstallant le même cadre, et la note se
termine trois fois.

**Le mécanisme.** Chaque slot du brief porte un `buyerIntent` qui est une
*question de fonctionnalité* — « What happens when a site says no? » — et un
`writingObjective` autosuffisant. Chaque slot est donc écrit pour tenir seul, et
un slot qui tient seul doit réinstaller son contexte. La répétition n'est pas une
faiblesse de rédaction : elle est **produite par la structure du brief**. On ne la
corrige pas en réécrivant la prose à structure constante — c'est exactement ce
qui a été tenté le 03/12.

**Et la note ne pose aucune question.** Elle énumère des garanties. C'est le même
défaut vu d'un autre angle : sans question, rien ne hiérarchise les onze slots,
et chacun devient une fiche.

---

## 2. La question vérifiable

> **Comment distinguer une page qu'on n'a pas pu lire d'une page lue qui
> n'étaye pas l'affirmation ?**

Elle est vérifiable, et elle est répondable avec les preuves **déjà certifiées
dans l'intake** — aucune preuve nouvelle n'est requise pour la poser ni pour y
répondre :

| Pièce | Ce qu'elle établit | Côté de la question |
|---|---|---|
| `ev-rs-02` | robots.txt lu d'abord ; issue d'accès **fermée et journalisée en append-only**, avec sa raison typée (`http_forbidden`, `robots_disallowed`, `robots_undetermined`, `not_found`, `redirect_off_site`, défauts réseau) | refus → **un enregistrement nommé** |
| `ev-rs-10` | `not_available` **jamais converti en absence** | refus ≠ silence de la source |
| `ev-rs-04` | chaque page lue propose **au plus 3 passages, occurrence démontrée** | lecture → **un candidat, ou aucun** |
| `ev-rs-07` | deux sources au passage identique gardent deux extraits et deux provenances | le candidat garde sa provenance |
| `ev-rs-05` | qualification par le geste humain ; rien d'approuvé ni d'offert au rédacteur | proposé ≠ accepté |

**La réponse, en une phrase** : les deux issues laissent des enregistrements de
nature différente — un refus typé dans un journal append-only d'un côté, une
lecture aboutie sans passage candidat de l'autre — et la question se tranche en
regardant **lequel des deux existe**.

Les deux faits que Marc demande de conserver sont exactement les deux moitiés de
cette réponse. Ils ne sont plus des garanties juxtaposées : ils deviennent
porteurs.

---

## 3. La colonne vertébrale proposée

Ordre, rôle argumentatif, et re-liaison des preuves. Les changements de
`allowedEvidenceIds` sont signalés.

| # | Slot | Titre | Rôle dans l'argument | Preuves | Δ |
|---|---|---|---|---|---|
| 1 | `title` | — | porte la question | `ev-rs-02`, `ev-rs-04` | = |
| 2 | `meta` | — | la question, en une phrase | `ev-rs-02`, `ev-rs-04` | −`ev-rs-01`, −`ev-rs-05` |
| 3 | `lead` | — | pose la question, date le cadre | `ev-rs-02`, `ev-rs-04` | −`ev-rs-01`, +`ev-rs-02`, +`ev-rs-04` |
| 4 | `answer` | — | **le discriminateur**, en deux enregistrements | `ev-rs-02`, `ev-rs-04` | −`ev-rs-01`, +`ev-rs-04` |
| 5 | `section-1` | Ce qu'un refus laisse derrière lui | le côté refus, jusqu'au bout | `ev-rs-02`, `ev-rs-10` | **était `section-2`** |
| 6 | `section-2` | Ce qu'une page lue laisse, et ce qu'elle ne laisse pas | le côté lecture ; proposé ≠ accepté | `ev-rs-04`, `ev-rs-05`, `ev-rs-07` | **était `section-4`** |
| 7 | **`section-case`** | Une source, lue ; une autre, refusée | **le cas réel, jusqu'à la décision** | **preuves nouvelles** + `ev-rs-02` | **slot neuf** |
| 8 | `section-3` | Suivre une source sans entrer dans les réseaux privés | la discipline réseau, démotée | `ev-rs-06`, `ev-rs-08`, `ev-rs-09` | = (déplacé) |
| 9 | `section-4` | Ce qui borne la lecture elle-même | budget, idempotence, fraîcheur — **dit une seule fois** | `ev-rs-01`, `ev-rs-03` | **était `section-1`** |
| 10 | `verify` | — | les questions que la note a réellement tranchées | — | = |
| 11 | `editorial-next-step` | — | **une seule fin**, portant la borne | — | = |
| — | `cited-page-path-caption` | — | légende de figure, ré-ancrée | `ev-rs-01`, `ev-rs-02`, `ev-rs-05` | ancre → `section-case` |

### Effet mesuré sur les répétitions

| Proposition | Avant | Après |
|---|---|---|
| étape dédiée / budget / une requête | 6 slots | **1** (`section-4`) |
| robots.txt d'abord | 5 slots | **1** (`section-1`) |
| proposé ≠ accepté | 4 slots + figure | **2** (`section-2` énonce le mécanisme ; `editorial-next-step` en tire la borne — deux travaux distincts) |
| fins | 3 | **1** |

`section-3` est le seul slot actuel sans problème de répétition ; sa prose est
conservée telle quelle, seule sa position change.

### Un choix à signaler

Le cas autorisé et le cas symétrique refusé tiennent dans **un seul slot**, pas
deux. Le propos est le *contraste entre les deux enregistrements* : les séparer
en deux sections casserait la comparaison au moment précis où elle travaille.

---

## 4. Le cas réel : spécification

Marc demande un cas réel autorisé mené jusqu'à la décision d'un lecteur, et le
cas symétrique d'accès refusé. Voici ce qu'il faut, champ par champ. **Les
champs marqués `REQUIRED_HUMAN_INPUT` ne sont pas devinables et je ne les
fabrique pas.**

### Branche autorisée

| Champ | Contrainte | Qui fournit |
|---|---|---|
| URL de la page | publiquement atteignable, robots autorise | `REQUIRED_HUMAN_INPUT` |
| date et statut de lecture | horodatage réel, code HTTP | relevé de run |
| l'affirmation en jeu | une phrase ; **pas une affirmation de disponibilité sur l'entité suivie** (voir §5) | `REQUIRED_HUMAN_INPUT` |
| passages proposés | ≤ 3, chacun avec son occurrence démontrée, texte exact | relevé de run |
| **la décision** | quel passage accepté, lequel refusé, **par qui**, **à quelle date** | **`REQUIRED_HUMAN_INPUT` — acte humain** |
| ce que l'article peut alors dire | la phrase, bornée par le passage accepté | dérivable de la décision |

### Branche refusée (symétrique)

| Champ | Contrainte | Qui fournit |
|---|---|---|
| URL de la page | **même préparation** que la branche autorisée | `REQUIRED_HUMAN_INPUT` |
| raison typée | une valeur du journal : `http_forbidden`, `robots_disallowed`, `robots_undetermined`, `not_found`, `redirect_off_site`, ou défaut réseau | relevé de run |
| ce qui reste indéterminé | ce que l'absence de preuve publiable **interdit d'affirmer** | dérivable |

La borne de Marc est le dernier champ du tableau, et elle clôt la note :

> **L'absence de preuve publiable borne ce qui peut être affirmé — elle
> n'autorise pas à affirmer plus doucement.**

---

## 5. Trois obstacles, dont un seul reste bloquant

### O1 — Le cas réel exige un `prepare` complet, pas un `write` (bloquant)

Les preuves du cas n'existent pas dans `intake.json`. Les ajouter change
`intake.json`, donc `executionPlanHash`, donc impose **`prepare` puis `write`** —
et `prepare` exige le checkout `textos-v0` au pin exact. Hors de ma portée.
La refonte des slots 1–6 et 8–11, elle, est entièrement décrite ci-dessous et
dans `editorial-redesign-2026-12-04.json`.

### O2 — Le contrat admet le cas (levé par attestation de F1, non vérifié ici)

Ce que j'ai mesuré moi-même, sur les dix entrées certifiées :

```
kind         : ['official_brand_evidence']   — une seule valeur
subject.kind : ['tracked_brand']             — une seule valeur
sourceUrl    : null sur les dix entrées      — aucune preuve ne porte d'URL
```

J'ai posé la question sans la trancher : **le contrat ou l'échantillon ?** F1,
qui peut lire le schéma, atteste que c'est **l'échantillon**, et que les trois
formes requises par le cas réel sont admises :

| Ce que le cas exige | Forme contractuelle attestée |
|---|---|
| une **URL** | `sourceUrl` est nullable, non interdit — mes dix entrées citent des commits, qui n'ont pas d'URL ; une page en a une |
| la page d'un **tiers** | `kind: "third_party_observation"`, `subject.kind: "general_domain"`, `subject.name: null` |
| une **décision humaine datée** | `approvedBy` + `approvedAt` — champs de premier rang, déjà renseignés dans l'intake actuel |

**Aucun ADR n'est nécessaire.** Deux précisions reçues avec l'attestation :

- `policy.mode: grounded_tracked_brand_authorized` *autorise* le sujet
  `tracked_brand` sans désactiver aucun contrôle de preuve ; une preuve
  `general_domain` traverse **le même gating**. Une preuve de tiers n'est pas un
  régime à part.
- `maxSupportStrength` d'une preuve de page tierce ne doit pas dépasser ce que
  l'extrait soutient : **`descriptive`** pour un constat de lecture.

**Statut épistémique de ce paragraphe** : je n'ai pas lu le schéma. Ceci est
une attestation d'une session qui l'a lu, consignée comme telle. Si un `prepare`
refuse l'une des trois formes, c'est l'attestation qui est en cause, pas la
conception — et le §4 reste valable à la virgule près.

### O3 — Le filet de claims et le lexique `availability` (connu, maîtrisé)

`section-1` dira qu'une page est rapportée `not available`. « available » est
dans le lexique `availability`, et chaque slot porte
`unsupportedClaimTypes: ["availability"]`. Le filet apparie le lexique **sans
lire la polarité** (F12, déjà consigné).

Précédent établi : la `section-2` actuelle contient « reported as not available,
never as absent » et **a passé** le reçu certifié. La construction est la même —
disponibilité *d'une page*, pas de l'entité suivie. Le risque est donc connu et
borné, pas nouveau. **Mais** si la page refusée du cas réel appartient à une
entité suivie, l'attribution peut basculer : le choix de la page doit l'éviter.

---

## 6. Un constat annexe, à arbitrer par Marc (F13)

F1 refuse de copier le verdict et la passation dans `textos-site` parce que ce
dépôt est public et que ces fichiers portent le nom du dépôt privé. Le motif est
juste. Il porte cependant sur une information **déjà publique** :

```
intake.json → sourcePublisher (dix entrées sur dix) :
  "TextOS product repository (gangster-nerd/textos-v0), V1 certification trunk"

présent sur : origin/ctc/p06-paquet-preuves-reading-cited-sources-20261203
              origin/claude/charming-goodall-rqm9nu
              origin/claude/compassionate-johnson-3kwq7g
```

Le nom du dépôt privé est donc déjà exposé sur trois branches poussées d'un
dépôt public, dans l'intake certifié. **Je ne touche à rien** : corriger
`intake.json` changerait son empreinte et invaliderait le reçu scellé. Je le
signale parce que la décision appartient à Marc, et parce qu'elle change ce que
coûte réellement l'option 3 qu'il m'a été proposé d'écarter.

Portée exacte : **nom du dépôt seulement**. Aucun chemin, aucun numéro de ligne,
aucune constante interne — l'assainissement approuvé le 03/12 tient.

---

## 7. Ce que je livre, et ce que j'attends

**Livré** (local, non commité) :

- ce document ;
- `editorial-redesign-2026-12-04.json` — les deltas de slots et les textes de
  `responses/**` neufs, applicables mécaniquement ;
- `brief-candidate-2026-12-04.json` — le brief proposé, **fichier candidat
  séparé**. Le brief scellé n'est pas muté : l'état certifié reste
  reproductible jusqu'à ce qu'une personne décide de lancer `prepare`.

**Attendu** :

1. les champs `REQUIRED_HUMAN_INPUT` du §4, dont la décision du lecteur ;
2. ~~l'arbitrage O2~~ — **répondu** : les trois formes passent, aucun ADR
   requis (attestation F1, §5 O2). Le §4 est donc mécaniquement remplissable ;
3. l'exécution `prepare` + `write` par une session qui a le checkout.

**Non livré, et pourquoi** : la prose du `section-case` (preuves inexistantes,
décision humaine manquante) ; tout jugement contre l'étalon (non lu) ; l'ordre
de rendu et la figure hors cadre (lot Webmaster) ; l'admissibilité marketing
(lot Marketing).

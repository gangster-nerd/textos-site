# Chantier — internationalisation du site public

Ouvert le 03/12/2026 sur demande de Marc : **afficher le site dans la bonne langue pour son
visiteur, et faire du site un site international.**

Le périmètre est `textos-site` seul. L'internationalisation de l'**interface du produit** est un
autre chantier, dans `textos-v0` (`docs/design/i18n-20261120/`), dont les documents sont lus ici
comme source et jamais repris : son `README.md` écrit lui-même que « le site public `textos-site`
est un autre dépôt et un autre chantier ».

## Les lots

| Lot | État | Fiche |
|---|---|---|
| **D1** — `<html lang>` devient la locale de la page, attesté sur le rendu | **livré**, `8ab982b` + `53f0d46` | [`D1-html-lang.md`](D1-html-lang.md) |
| **L2** — arborescence de locales déclarée et sélecteur visible | **livré**, `ef9da2c` | [`L2-arborescence-et-selecteur.md`](L2-arborescence-et-selecteur.md) |
| **L3** — dimension de langue du contenu | **livré** | [`L3-langue-du-contenu.md`](L3-langue-du-contenu.md) |
| **L4** — `hreflang` et `sitemap` | **clos sans ajout** : déjà livré par L2, vérifié et verrouillé | [`L4-hreflang-et-sitemap.md`](L4-hreflang-et-sitemap.md) |
| **L5** — négociation `Accept-Language` : **mesure d'abord** | non commencé | — |
| **L6** — axe PAYS, distinct de la langue (GO de Marc) | non commencé | — |

## Ce qui change pour un visiteur

Relevé avant / après entre le SHA servi en production et cette branche, lisible sans ouvrir le
code : [`RELEVE-AVANT-APRES.md`](RELEVE-AVANT-APRES.md).

## Réconciliation

Une autre branche du dépôt, `site/langue-racine-et-registre-20261201` @ `cf0618da`, a fait une
partie du même travail deux jours avant ce chantier. Ce qui en a été repris, ce qui a été écarté et
pourquoi : [`RECONCILIATION-branche-langue-racine.md`](RECONCILIATION-branche-langue-racine.md).

## Les deux faits qui commandent l'ordre des lots

**1. `next.config.mjs` porte `output: "export"`.** Un export statique n'a aucun runtime serveur,
donc aucun middleware — et c'est le middleware que toutes les bibliothèques de négociation
utilisent. La négociation n'est pas impossible ; **son point d'implémentation change**, et elle
vient **après** le sélecteur : une négociation sans destination et sans moyen de la contredire n'a
pas de sens. Un retrait de capacité serait une décision de Marc, jamais la conséquence raisonnable
d'une contrainte technique.

**2. La langue vient de ce que le navigateur DÉCLARE, jamais de la position.** La géolocalisation
exigerait une autorisation explicite du visiteur **avant** l'affichage d'une page, et la position
prédit mal la langue — un hispanophone à Paris, un anglophone à Madrid. Aucun lot de ce chantier ne
demande de permission au visiteur. **Langue et pays sont deux axes distincts** : le pays (devise,
mentions applicables, marché) peut venir d'un en-tête de pays côté plateforme, sans permission ni
GPS, et c'est le lot L6 — qui touche l'offre, donc un GO de Marc.

## Ce que ce chantier ne décide pas

Aucun prix, aucun plafond chiffré, aucune offre, aucune disponibilité. Le catalogue codé du produit
fait foi pour les prix, et aucune page publique n'annonce de plafond chiffré tant que la question
ouverte du plafond d'organisation n'est pas tranchée. **Traduire une page n'autorise pas à
reformuler ce qu'elle promet.**

#!/usr/bin/env bash
# L'AUTORITÉ UNIQUE D'INDEXABILITÉ, éprouvée AU NIVEAU DE L'EXPORT.
#
# Ce n'est pas la contre-épreuve. La contre-épreuve est écrite par une autre lane, qui n'a
# pas écrit le correctif ; celle-ci est la preuve du développeur, et elle le dit.
#
# UN TÉMOIN PAR MODE DE DÉFAILLANCE, pas un par correctif :
#   acte 1  LAISSER PASSER TROP — un document que les quatre portes refusent et que deux
#           champs acceptent. C'est le défaut mesuré : la page d'article l'annonçait
#           `index` pendant que le sitemap l'omettait, et le verrou extérieur ne tenait
#           que le `canonical`.
#   acte 2  REFUSER TROP — un document que les quatre portes ACCEPTENT. Sans lui, une
#           autorité qui refuserait tout serait verte.
#   acte 3  le corpus réel, inchangé, reste constructible.
#
# Le verrou d'indexation est ouvert DÉLIBÉRÉMENT sur une origine d'épreuve, parce que c'est
# la seule configuration où le défaut est observable : verrou fermé, tout est `noindex` et
# les deux conceptions rendent le même écran. Aucune indexation réelle n'est ouverte.
#
# Codes de sortie lus HORS PIPE : `cmd | tail` rend le code de `tail`.
#
# ET LUS HORS `set -e`, ce qui manquait — trouvé le 20/12/2026. Le banc écrivait
#     construire; CODE=$?
# et `construire` est une fonction qui rend le code de `pnpm build`. Sous `set -e`, une fonction
# qui rend non-zéro en position de commande simple TUE le script : la ligne `CODE=$?` et le garde
# `[ "$CODE" -eq 0 ] || { echo "ÉCHEC : construction impossible"; ... }` qui la suit n'ont JAMAIS
# pu s'exécuter. Le message d'échec de construction était du code mort, et le banc mourait muet.
# MESURÉ : la première construction réellement en échec de ce banc n'a affiché que l'en-tête de
# l'acte 0 et la ligne de nettoyage du trap. Écrit désormais `CODE=0; construire || CODE=$?`,
# où l'échec est en position de condition et ne déclenche pas `set -e`.
set -euo pipefail
export PATH=/opt/node24/bin:$PATH

FICHIER="content/managed-corpus/zz-epreuve-autorite.json"
MARKDOWN="content/insights/epreuve-autorite.md"
SLUG="epreuve-autorite"
PAGE="out/insights/$SLUG.html"
POLE="out/insights/topic/generation-and-publication.html"
VERROU=(PUBLIC_INDEXABLE_BUILD=true PUBLIC_ORIGIN_APPROVED=true SITE_ORIGIN=https://epreuve.invalid)

nettoyer() { rm -f "$FICHIER" "$MARKDOWN"; echo "[nettoyé : le document d'épreuve et sa source Markdown sont retirés]"; }
trap nettoyer EXIT

robots_de() { grep -oE '<meta name="robots" content="[^"]*"' "$1" | head -1 | sed 's/.*content="//;s/"$//'; }

construire() {
  env "${VERROU[@]}" pnpm build > /tmp/epreuve-autorite-build.log 2>&1
  local code=$?
  return $code
}

# La même construction, VERROU FERMÉ : aucune variable d'indexation, donc la configuration
# de production d'aujourd'hui. Marc exige « les véritables sorties du build » pour les
# quatre cas ; une mesure unitaire de l'autorisation globale n'y répond pas.
construire_verrou_ferme() {
  pnpm build > /tmp/epreuve-autorite-build.log 2>&1
  local code=$?
  return $code
}

echo "════ ACTE 0 — aucune page n'hérite du canonical de l'accueil ════"
# Le layout racine posait `alternates: { canonical: "/" }` : toute page qui ne posait pas le
# sien héritait de celui de l'accueil et se déclarait ÊTRE l'accueil. Verrou fermé, aucun
# canonical n'existe et le défaut est invisible — donc cet acte se mesure VERROU OUVERT, sur
# le corpus réel, sans rien fabriquer.
#
# Deux cas nommés, parce qu'une assertion générale seule ne distinguerait pas une correction
# d'une suppression :
#   legal.html                     ne pose jamais de canonical
#   le BROUILLON fabriqué          un document dont l'autorité REFUSE le canonical — le cas que
#                                  notre propre lot a créé : omettre rendait l'accueil, pas rien
# Et un TÉMOIN POSITIF : l'accueil, lui, doit toujours poser le sien. Sans lui, supprimer tous
# les canonical du site rendrait cet acte vert.
#
# LE CAS DISCRIMINANT EST FABRIQUÉ DEPUIS LE 20/12, et il était EMPRUNTÉ avant. Il pointait
# `reference-preview/quality-ledger-observation`, la seule page de brouillon que l'export
# public portait. Marc a décidé que les fixtures de conformité ne sont plus exportées — donc
# ce fichier n'existe plus, et `canon_de` sur un fichier absent rend la chaîne vide, c'est-à-dire
# EXACTEMENT le résultat attendu. L'assertion serait passée au vert sans rien mesurer. Le banc
# fabrique désormais son brouillon, comme il fabrique déjà les documents des actes 1 et 2 : une
# épreuve ne doit pas dépendre d'une page dont l'existence est une anomalie.
if ! npx tsx scripts/epreuve/fabriquer-document-indexable.ts --certifie --brouillon > /tmp/epreuve-fabrique.log 2>&1; then
  echo "   ÉCHEC : la fabrication du brouillon a échoué"; tail -5 /tmp/epreuve-fabrique.log; exit 1
fi
# CET ACTE SEUL CONSTRUIT EN MODE APERÇU, et c'est la découverte du 20/12 qui l'impose.
#
# UN BROUILLON N'EST JAMAIS EXPORTÉ EN MODE PRODUCTION : c'est tout l'objet de
# `lib/config/preview-visibility.ts`, un axe de visibilité POSITIF où rien n'est déduit de
# l'absence d'indexation. Mesuré : le brouillon fabriqué n'apparaît pas dans un export verrou
# ouvert sans `CONTENT_PREVIEW_MODE`, et l'acte l'a dit lui-même.
#
# POURQUOI L'ANCIEN CAS, LUI, Y APPARAISSAIT. `app/(en)/reference-preview/[slug]/page.tsx` ne
# consultait PAS cet axe — vérifié à `5e25246` : aucune mention de `previewVisibility` ni de
# `showDraftContent`, là où les trois routes d'insights le consultent. La route exportait ses
# entrées inconditionnellement. Le brouillon `quality-ledger-observation` était donc servi en
# production parce que cette route contournait l'axe, pendant que les douze brouillons du corpus
# étaient correctement cachés. Le retrait décidé par Marc supprime le contournement avec la route.
CODE=0; env CONTENT_PREVIEW_MODE=true "${VERROU[@]}" pnpm build > /tmp/epreuve-autorite-build.log 2>&1 || CODE=$?
[ "$CODE" -eq 0 ] || { echo "   ÉCHEC : construction impossible (code $CODE)"; exit 1; }
test -f "$PAGE" || { echo "   ÉCHEC : le brouillon fabriqué n'est pas exporté — l'acte 0 ne mesure rien"; exit 1; }

RACINE="https://epreuve.invalid"
# `|| true` n'est pas une politesse : `grep` rend 1 quand il ne trouve rien, et « ne rien
# trouver » est ici le RÉSULTAT ATTENDU. Sans lui, sous `set -e`, le banc meurt sur la
# condition même qu'il mesure — ce qu'il a fait à sa première exécution.
canon_de() { grep -oE 'rel="canonical" href="[^"]*"' "$1" 2>/dev/null | head -1 | sed 's/.*href="//;s/"$//' || true; }

C_ACCUEIL=$(canon_de out/index.html)
C_LEGAL=$(canon_de out/legal.html)
C_BROUILLON=$(canon_de "$PAGE")
USURPATRICES=0
for f in $(find out -name '*.html'); do
  [ "$f" = "out/index.html" ] && continue
  if [ "$(canon_de "$f")" = "$RACINE" ]; then
    echo "   usurpe l'accueil : ${f#out/}"
    USURPATRICES=$((USURPATRICES + 1))
  fi
done

echo "   accueil                    : ${C_ACCUEIL:-(aucun)}"
echo "   legal                      : ${C_LEGAL:-(aucun)}"
echo "   brouillon fabriqué         : ${C_BROUILLON:-(aucun)}"
echo "   pages usurpant l'accueil   : $USURPATRICES"
echo
echo "   ── verdict de l'acte 0 ──"
[ "$C_ACCUEIL" = "$RACINE" ] || { echo "   ÉCHEC : l'accueil ne pose plus son propre canonical — la correction a trop retiré"; exit 1; }
echo "   ✓ l'accueil pose toujours le sien"
[ -z "$C_LEGAL" ] || { echo "   ÉCHEC : legal déclare « $C_LEGAL »"; exit 1; }
[ -z "$C_BROUILLON" ] || { echo "   ÉCHEC : un brouillon dont le canonical est refusé déclare « $C_BROUILLON »"; exit 1; }
echo "   ✓ une page qui ne pose pas de canonical n'en déclare AUCUN, pas celui de l'accueil"
[ "$USURPATRICES" -eq 0 ] || { echo "   ÉCHEC : $USURPATRICES pages usurpent l'accueil"; exit 1; }
echo "   ✓ aucune page n'usurpe l'accueil"

echo
echo "════ ACTE 1 — LAISSER PASSER TROP : publié + index, provenance non certifiée ════"
npx tsx scripts/epreuve/fabriquer-document-indexable.ts --non-certifie > /dev/null 2>&1
CODE=0; construire || CODE=$?
[ "$CODE" -eq 0 ] || { echo "   ÉCHEC : construction impossible (code $CODE)"; tail -5 /tmp/epreuve-autorite-build.log; exit 1; }
test -f "$PAGE" || { echo "   ÉCHEC : la page d'épreuve n'est pas exportée"; exit 1; }

R_PAGE=$(robots_de "$PAGE")
R_POLE=$(test -f "$POLE" && robots_de "$POLE" || echo "(page absente)")
N_SITEMAP=$(grep -c "insights/$SLUG" out/sitemap.xml 2>/dev/null || true)
echo "   page d'article   robots : ${R_PAGE:-(aucune directive)}"
echo "   pôle thématique  robots : ${R_POLE:-(aucune directive)}"
echo "   entrées au sitemap      : ${N_SITEMAP:-0}"
echo "   canonical de la page    : $(grep -oE 'rel="canonical" href="[^"]*"' "$PAGE" | head -1 || echo '(aucun)')"
echo
echo "   ── verdict de l'acte 1 ──"
case "$R_PAGE" in noindex*) echo "   ✓ la page d'article refuse l'indexation" ;;
  *) echo "   ÉCHEC : la page d'article annonce « $R_PAGE » pour un document que les portes refusent"; exit 1 ;; esac
case "$R_POLE" in noindex*) echo "   ✓ le pôle thématique refuse l'indexation" ;;
  *) echo "   ÉCHEC : le pôle annonce « $R_POLE »"; exit 1 ;; esac
[ "${N_SITEMAP:-0}" -eq 0 ] || { echo "   ÉCHEC : le document entre au sitemap"; exit 1; }

echo
echo "════ ACTE 2 — REFUSER TROP : le même document, provenance CERTIFIÉE ════"
npx tsx scripts/epreuve/fabriquer-document-indexable.ts --certifie > /dev/null 2>&1
CODE=0; construire || CODE=$?
[ "$CODE" -eq 0 ] || { echo "   ÉCHEC : construction impossible (code $CODE)"; tail -5 /tmp/epreuve-autorite-build.log; exit 1; }
test -f "$PAGE" || { echo "   ÉCHEC : la page n'est pas exportée"; exit 1; }

R_PAGE=$(robots_de "$PAGE")
R_POLE=$(test -f "$POLE" && robots_de "$POLE" || echo "(aucune directive)")
N_SITEMAP=$(grep -c "insights/$SLUG" out/sitemap.xml 2>/dev/null || true)
echo "   page d'article   robots : ${R_PAGE:-(aucune directive = indexable)}"
echo "   pôle thématique  robots : ${R_POLE:-(aucune directive = indexable)}"
echo "   entrées au sitemap      : ${N_SITEMAP:-0}"
echo "   canonical de la page    : $(grep -oE 'rel="canonical" href="[^"]*"' "$PAGE" | head -1 || echo '(aucun)')"
echo
echo "   ── verdict de l'acte 2 ──"
case "$R_PAGE" in noindex*) echo "   ÉCHEC : l'autorité REFUSE un document que les quatre portes acceptent"; exit 1 ;;
  *) echo "   ✓ la page d'article accepte l'indexation" ;; esac
[ "${N_SITEMAP:-0}" -ge 1 ] || { echo "   ÉCHEC : le document n'entre pas au sitemap"; exit 1; }
grep -q 'rel="canonical"' "$PAGE" || { echo "   ÉCHEC : aucun canonical sur une page indexable"; exit 1; }
echo "   ✓ et il entre au sitemap, avec son canonical"

echo
echo "════ ACTE 2 bis — L'ARTICLE NÉ DE L'API : listé ET non indexable ════"
# LE SEUL TÉMOIN NON VIDE de la distinction liste / indexabilité. Les deux critères —
# publication et quatre portes — ne diffèrent que sur un document publié qui échoue une
# porte ; sur le corpus d'aujourd'hui ils rendent tous deux l'ensemble vide, et une égalité
# mesurée sur un ensemble vide ne montre rien. Ici le document est publié, sa provenance est
# certifiée, et il n'a PAS de source Markdown : la porte de fidélité ferme.
#
# C'est le cas du parcours réel : un article né de l'API n'a pas de jumeau Markdown sur
# disque, donc il ne peut pas être indexable — propriété préexistante, que l'autorité
# unique rend seulement uniforme. Il doit néanmoins être SERVI et LISTÉ : publier est un
# acte éditorial, et une page publiée qui disparaît de la navigation est une faute pire
# qu'une page non indexée.
npx tsx scripts/epreuve/fabriquer-document-indexable.ts --certifie --sans-markdown > /dev/null 2>&1
CODE=0; construire || CODE=$?
[ "$CODE" -eq 0 ] || { echo "   ÉCHEC : construction impossible (code $CODE)"; tail -5 /tmp/epreuve-autorite-build.log; exit 1; }

test -f "$PAGE" || { echo "   ÉCHEC : la page d'un article PUBLIÉ n'est pas exportée"; exit 1; }
PAGE_ERREUR=$(grep -c '__next_error__' "$PAGE" || true)
R_PAGE=$(robots_de "$PAGE")
LISTE=$(grep -c "insights/$SLUG" out/insights.html 2>/dev/null || true)
POLE_EXISTE=$(test -f "$POLE" && echo oui || echo non)
POLE_ERREUR=$(test -f "$POLE" && (grep -c '__next_error__' "$POLE" || true) || echo "-")
POLE_LISTE=$(test -f "$POLE" && (grep -c "insights/$SLUG" "$POLE" || true) || echo 0)
R_POLE=$(test -f "$POLE" && robots_de "$POLE" || echo "(page absente)")
N_SITEMAP=$(grep -c "insights/$SLUG" out/sitemap.xml 2>/dev/null || true)

echo "   page d'article   existe=oui erreur=$PAGE_ERREUR  robots : ${R_PAGE:-(aucune directive)}"
echo "   /insights        liens vers l'article : ${LISTE:-0}"
echo "   pôle thématique  existe=$POLE_EXISTE erreur=$POLE_ERREUR liens=${POLE_LISTE:-0}  robots : ${R_POLE:-(aucune directive)}"
echo "   entrées au sitemap : ${N_SITEMAP:-0}"
echo
echo "   ── verdict de l'acte 2 bis ──"
[ "$PAGE_ERREUR" -eq 0 ] || { echo "   ÉCHEC : la page d'un article publié rend une erreur"; exit 1; }
[ "${LISTE:-0}" -ge 1 ] || { echo "   ÉCHEC : /insights ne liste pas un article publié"; exit 1; }
[ "$POLE_EXISTE" = "oui" ] || { echo "   ÉCHEC : le pôle thématique n'est pas exporté — la page a DISPARU"; exit 1; }
[ "$POLE_ERREUR" = "0" ] || { echo "   ÉCHEC : le pôle thématique rend 404 alors qu'un article publié le peuple"; exit 1; }
[ "${POLE_LISTE:-0}" -ge 1 ] || { echo "   ÉCHEC : le pôle n'affiche pas l'article publié"; exit 1; }
echo "   ✓ listé : la page existe, /insights et le pôle l'affichent"
case "$R_PAGE" in noindex*) echo "   ✓ et non indexable : la page refuse l'indexation" ;;
  *) echo "   ÉCHEC : la page annonce « $R_PAGE » alors que la fidélité ferme"; exit 1 ;; esac
case "$R_POLE" in noindex*) echo "   ✓ et le pôle refuse l'indexation" ;;
  *) echo "   ÉCHEC : le pôle annonce « $R_POLE »"; exit 1 ;; esac
[ "${N_SITEMAP:-0}" -eq 0 ] || { echo "   ÉCHEC : le document entre au sitemap"; exit 1; }
echo "   ✓ et il n'entre pas au sitemap"

echo
echo "════ ACTE 2 ter — NOINDEX VOLONTAIRE sur un document par ailleurs éligible ════"
# Quatrième cas exigé par Marc. Il isole l'entrée « INTENTION ÉDITORIALE » de l'autorité :
# ce document est exactement celui de l'acte 2 — portes vertes, provenance certifiée, source
# Markdown présente — à UNE chose près, `indexingIntent: "noindex"`.
#
# C'est ce qui en fait un témoin : si l'autorité ignorait l'intention, cet acte rendrait le
# même écran que l'acte 2, et aucun des trois autres actes ne le verrait.
#
# Et la page reste PUBLIÉE : elle garde donc `follow` et son canonical. Un `noindex` voulu
# n'est pas un retrait du site, c'est un refus d'indexation.
npx tsx scripts/epreuve/fabriquer-document-indexable.ts --certifie --intention-noindex > /dev/null 2>&1
CODE=0; construire || CODE=$?
[ "$CODE" -eq 0 ] || { echo "   ÉCHEC : construction impossible (code $CODE)"; tail -5 /tmp/epreuve-autorite-build.log; exit 1; }
test -f "$PAGE" || { echo "   ÉCHEC : la page n'est pas exportée"; exit 1; }

R_PAGE=$(robots_de "$PAGE")
C_PAGE=$(canon_de "$PAGE")
N_SITEMAP=$(grep -c "insights/$SLUG" out/sitemap.xml 2>/dev/null || true)
LISTE=$(grep -c "insights/$SLUG" out/insights.html 2>/dev/null || true)
echo "   page d'article   robots : ${R_PAGE:-(aucune directive)}"
echo "   canonical               : ${C_PAGE:-(aucun)}"
echo "   /insights        liens  : ${LISTE:-0}"
echo "   entrées au sitemap      : ${N_SITEMAP:-0}"
echo
echo "   ── verdict de l'acte 2 ter ──"
case "$R_PAGE" in noindex*) echo "   ✓ l'intention éditoriale ferme l'indexation" ;;
  *) echo "   ÉCHEC : la page annonce « $R_PAGE » alors que l'auteur a voulu noindex"; exit 1 ;; esac
[ "${N_SITEMAP:-0}" -eq 0 ] || { echo "   ÉCHEC : le document entre au sitemap"; exit 1; }
case "$R_PAGE" in *nofollow*) echo "   ÉCHEC : un document PUBLIÉ ne doit pas perdre follow"; exit 1 ;; esac
echo "   ✓ et il reste publié : follow conservé, canonical conservé"
[ -n "$C_PAGE" ] || { echo "   ÉCHEC : un document publié perd son canonical"; exit 1; }
[ "${LISTE:-0}" -ge 1 ] || { echo "   ÉCHEC : /insights ne liste pas un article publié"; exit 1; }
echo "   ✓ et il reste listé : lister n'est pas indexer"

echo
echo "════ ACTE 2 quater — VERROU GLOBAL FERMÉ sur un document pleinement éligible ════"
# Quatrième entrée de l'autorité : l'autorisation globale d'indexation. Le document est
# celui de l'acte 2, inchangé et pleinement éligible ; seule la configuration change.
# C'est la configuration de PRODUCTION d'aujourd'hui.
npx tsx scripts/epreuve/fabriquer-document-indexable.ts --certifie > /dev/null 2>&1
CODE=0; construire_verrou_ferme || CODE=$?
[ "$CODE" -eq 0 ] || { echo "   ÉCHEC : construction impossible (code $CODE)"; tail -5 /tmp/epreuve-autorite-build.log; exit 1; }
test -f "$PAGE" || { echo "   ÉCHEC : la page d'un article publié n'est pas exportée"; exit 1; }

R_PAGE=$(robots_de "$PAGE")
C_PAGE=$(canon_de "$PAGE")
N_URLS=$(grep -c "<url>" out/sitemap.xml 2>/dev/null || true)
echo "   page d'article   robots : ${R_PAGE:-(aucune directive)}"
echo "   canonical               : ${C_PAGE:-(aucun)}"
echo "   URL dans le sitemap     : ${N_URLS:-0}  (tout le sitemap, pas seulement ce slug)"
echo
echo "   ── verdict de l'acte 2 quater ──"
case "$R_PAGE" in noindex*) echo "   ✓ le verrou global ferme l'indexation d'un document pourtant éligible" ;;
  *) echo "   ÉCHEC : la page annonce « $R_PAGE » verrou FERMÉ"; exit 1 ;; esac
[ "${N_URLS:-0}" -eq 0 ] || { echo "   ÉCHEC : le sitemap porte ${N_URLS} URL verrou fermé"; exit 1; }
[ -z "$C_PAGE" ] || { echo "   ÉCHEC : un canonical est émis verrou fermé : « $C_PAGE »"; exit 1; }
echo "   ✓ sitemap vide, aucun canonical : rien ne sort verrou fermé"

echo
echo "════ ACTE 3 — le corpus réel, inchangé ════"
nettoyer
trap - EXIT
CONTENT_PREVIEW_MODE=true pnpm build > /dev/null 2>&1
CODE=$?
[ "$CODE" -eq 0 ] || { echo "   ÉCHEC : le corpus réel ne construit plus (code $CODE)"; exit 1; }
N=$(find out/insights -maxdepth 1 -name '*.html' | wc -l)
echo "   pages d'articles exportées : $N"
[ "$N" -eq 12 ] || { echo "   ÉCHEC : 12 attendues"; exit 1; }
echo "   ✓ les douze documents historiques sont intacts et constructibles"
echo
echo "AUTORITÉ UNIQUE D'INDEXABILITÉ : ÉPREUVE RÉUSSIE"

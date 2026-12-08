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

echo "════ ACTE 1 — LAISSER PASSER TROP : publié + index, provenance non certifiée ════"
npx tsx scripts/epreuve/fabriquer-document-indexable.ts --non-certifie > /dev/null 2>&1
construire; CODE=$?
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
construire; CODE=$?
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
construire; CODE=$?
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

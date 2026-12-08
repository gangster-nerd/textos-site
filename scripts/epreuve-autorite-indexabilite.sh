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

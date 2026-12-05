#!/usr/bin/env bash
# ÉPREUVE DE RETRAIT APPLIQUÉE AUX QUATRE PORTES (non commise).
#
# MOTIF. La branche dit consulter quatre portes. Les lire dans le code ne prouve pas qu'elles
# DÉCIDENT : une porte dont le retrait ne change aucune décision et ne fait rougir aucun test est
# décorative. On retire donc chaque porte de la CONJONCTION, une à la fois, et l'on mesure deux
# conséquences : (1) la suite de tests du dépôt rougit-elle ? (2) un document inéligible du corpus
# d'épreuve devient-il éligible ?
set -uo pipefail
export PATH=/opt/node24/bin:$PATH
cd "$(dirname "$0")/../.."

CIBLE=lib/content-surface-engine/site-integration/insight-indexable.ts
SAUVE="$(mktemp -d)"
export EPREUVE_ROLES="$SAUVE/roles.json"
cp "$CIBLE" "$SAUVE/insight-indexable.ts"
cp -a content/managed-corpus "$SAUVE/managed-corpus"
cp -a content/insights "$SAUVE/insights"
trap 'cp "$SAUVE/insight-indexable.ts" "$CIBLE";
      rm -rf content/managed-corpus content/insights;
      cp -a "$SAUVE/managed-corpus" content/managed-corpus;
      cp -a "$SAUVE/insights" content/insights;
      rm -rf "$SAUVE"; echo "  — code et corpus restaurés —"' EXIT

# Neutralise UNE porte dans la conjonction : son verdict reste calculé et lisible, mais la
# décision ne le consulte plus. C'est exactement « retirer la porte ».
neutraliser() {
  cp "$SAUVE/insight-indexable.ts" "$CIBLE"
  case "$1" in
    content)     sed -i 's/^    contentPass,$/    contentPass: { ...contentPass, passed: true, issues: [] },/' "$CIBLE" ;;
    fidelity)    sed -i 's/^    fidelityPass,$/    fidelityPass: { ...fidelityPass, passed: true, issues: [] },/' "$CIBLE" ;;
    surface)     sed -i 's/^    surfacePass,$/    surfacePass: { passed: true, reasons: [] },/' "$CIBLE" ;;
    publication) sed -i 's/^    publicationPass,$/    publicationPass: { ...publicationPass, passed: true, issues: [] },/' "$CIBLE" ;;
  esac
  git diff --stat -- "$CIBLE" | tail -1 | sed 's/^/      retrait appliqué : /'
}

eligibles() { pnpm exec tsx scripts/epreuve/mesure-corpus-sitemap.ts 2>/dev/null | grep -c '^ELIGIBLE' || true; }

echo
echo "########## A. SUR LE CORPUS DU DÉPÔT (12 brouillons) — la suite de tests rougit-elle ? ##########"
pnpm exec vitest run > "$SAUVE/ref.log" 2>&1
printf '  %-28s %s\n' "référence (aucun retrait)" "$(grep -E '^ *Tests ' "$SAUVE/ref.log" | head -1 | sed 's/^ *//')"
for porte in content fidelity surface publication; do
  neutraliser "$porte"
  pnpm exec vitest run > "$SAUVE/$porte.log" 2>&1
  printf '  %-28s %s\n' "retrait de $porte" "$(grep -E '^ *Tests ' "$SAUVE/$porte.log" | head -1 | sed 's/^ *//')"
  grep -E '^ FAIL ' "$SAUVE/$porte.log" | sed 's/^/        /' | head -6
done
cp "$SAUVE/insight-indexable.ts" "$CIBLE"

echo
echo "########## B. SUR LE CORPUS D'ÉPREUVE — un inéligible devient-il éligible ? ##########"
python3 -I scripts/epreuve/construire-corpus.py > "$SAUVE/roles.txt"
BASE="$(eligibles)"
echo "  référence (aucun retrait) : $BASE page(s) éligible(s) sur 12"
for porte in content fidelity surface publication; do
  neutraliser "$porte"
  N="$(eligibles)"
  if [ "$N" -ne "$BASE" ]; then
    printf '  retrait de %-12s → %s éligible(s) : %+d page(s). LA PORTE DÉCIDE.\n' "$porte" "$N" "$((N-BASE))"
  else
    printf '  retrait de %-12s → %s éligible(s) : AUCUN CHANGEMENT sur ce corpus.\n' "$porte" "$N"
  fi
  pnpm exec tsx scripts/epreuve/mesure-corpus-sitemap.ts 2>/dev/null | grep '^ELIGIBLE' | sed 's/^/        /'
done

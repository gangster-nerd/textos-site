#!/usr/bin/env bash
# ÉPREUVE DU SITEMAP SUR UN CORPUS À DEUX SENS (non commise).
#
# MOTIF DE LA MESURE. Le sitemap de la branche n'expose aujourd'hui AUCUNE URL d'article : les
# douze documents du corpus sont des brouillons sans provenance Git certifiée. Un sitemap vide est
# conforme par VACUITÉ — il ne distingue pas une porte qui refuse d'un instrument qui ne voit rien.
# L'épreuve construit donc un corpus qui porte au moins une page qui DOIT figurer et plusieurs qui
# ne doivent PAS y figurer, chacune pour un motif NOMMÉ DEPUIS LE CODE, et mesure les deux sens sur
# l'EXPORT servi (out/sitemap.xml), pas sur la seule fonction.
set -uo pipefail
export PATH=/opt/node24/bin:$PATH
cd "$(dirname "$0")/../.."

# Verrou EXTÉRIEUR ouvert DÉLIBÉRÉMENT : sans lui le sitemap est vide quel que soit l'état du
# corpus, et l'épreuve mesurerait le verrou en croyant mesurer les portes. L'origine est une
# adresse réservée (RFC 2606), jamais une vraie.
export PUBLIC_INDEXABLE_BUILD=true
export PUBLIC_ORIGIN_APPROVED=true
export SITE_ORIGIN=https://epreuve.invalid

SAUVE="$(mktemp -d)"
export EPREUVE_ROLES="$SAUVE/roles.json"
cp -a content/managed-corpus "$SAUVE/managed-corpus"
cp -a content/insights "$SAUVE/insights"
restaurer() {
  rm -rf content/managed-corpus content/insights
  cp -a "$SAUVE/managed-corpus" content/managed-corpus
  cp -a "$SAUVE/insights" content/insights
}
trap 'restaurer; echo "  — corpus restauré depuis l'\''instantané —"; rm -rf "$SAUVE"' EXIT

locs() { python3 -I -c "
import re,io
s=io.open('out/sitemap.xml',encoding='utf-8').read()
for l in re.findall(r'<loc>([^<]*)</loc>',s): print(l)
"; }
compte() { locs | grep -c "/insights/$1\$" || true; }
ECHECS=0

echo
echo "########## 0. ÉTAT DE RÉFÉRENCE — le corpus du dépôt, verrou d'indexation OUVERT ##########"
pnpm exec next build >/dev/null 2>&1 || { echo "la construction de référence a échoué"; exit 9; }
echo "URLs au sitemap : $(locs | wc -l) · dont /insights/… : $(locs | grep -c '/insights/' || true)"
locs | sed 's/^/    /'
echo "    → zéro URL d'article. C'est la conformité par VACUITÉ que cette épreuve refuse de prendre"
echo "      pour une preuve : un motif qui ne trouve jamais rien rend « absent » pour tout."

echo
echo "########## 1. CORPUS À DEUX SENS — rôles et motifs ##########"
python3 -I scripts/epreuve/construire-corpus.py

echo
echo "########## 2. CE QUE LES QUATRE PORTES DISENT, LU ET NON SUPPOSÉ ##########"
pnpm exec tsx scripts/epreuve/mesure-corpus-sitemap.ts || { echo "mesure des portes impossible"; exit 9; }

echo
echo "########## 3. L'EXPORT — reconstruction, puis lecture de out/sitemap.xml ##########"
pnpm exec next build >/dev/null 2>&1 || { echo "la construction a échoué sur ce corpus"; exit 9; }
echo "URLs au sitemap : $(locs | wc -l)"
locs | sed 's/^/    /'

echo
echo "########## 4. LES DEUX SENS, ARTICLE PAR ARTICLE, SUR L'EXPORT ##########"
verifier() {
  local slug="$1" attendu="$2" motif="$3" n obtenu
  n="$(compte "$slug")"; [ "$n" -gt 0 ] && obtenu=present || obtenu=absent
  if [ "$obtenu" = "$attendu" ]; then printf '  OK      %-38s %-8s %s\n' "$slug" "$obtenu" "$motif"
  else printf '  ÉCHEC   %-38s %-8s (attendu %s) %s\n' "$slug" "$obtenu" "$attendu" "$motif"; ECHECS=$((ECHECS+1)); fi
}
verifier observatory-not-cms                 present "ÉLIGIBLE — les quatre portes concluent"
verifier truthcheck-unmovable-gate           absent  "publication-status-not-publishable (brouillon)"
verifier opportunity-brief-deterministic     absent  "source-authority-mismatch"
verifier observation-not-optimization        absent  "fidelity-not-measured (Markdown absent)"
verifier north-star-brief-acceptance         absent  "fidelity-pass-failed (Markdown altéré)"
verifier brief-to-decision-economics         absent  "content-pass-failed"
verifier agent-protocol-immutable-frontiers  absent  "brouillon intact"
verifier authority-intelligence-not-ai-seo   absent  "brouillon intact"
verifier no-affirmation-without-evidence     absent  "brouillon intact"
verifier three-measures-never-one-score      absent  "brouillon intact"
verifier three-dimensions-authority-presence absent  "brouillon intact"
echo "  MESURÉ  graduated-publication                 $( [ "$(compte graduated-publication)" -gt 0 ] && echo present || echo absent )  seo.indexingIntent=noindex, publiable par ailleurs"
PAGE="$(ls out/insights/graduated-publication.html out/insights/graduated-publication/index.html 2>/dev/null | head -1)"
echo "          robots de la page rendue ($PAGE) : $(grep -o 'name="robots" content="[^"]*"' "$PAGE" 2>/dev/null | head -1 || echo '(non trouvé)')"

echo
echo "########## 5. TÉMOIN NÉGATIF — rendre l'inéligible éligible change-t-il le sitemap ? ##########"
AVANT="$(compte truthcheck-unmovable-gate)"; TOTAL_AVANT="$(locs | wc -l)"
python3 -I scripts/epreuve/construire-corpus.py --temoin-negatif >/dev/null
pnpm exec next build >/dev/null 2>&1 || { echo "la construction du témoin négatif a échoué"; exit 9; }
APRES="$(compte truthcheck-unmovable-gate)"; TOTAL_APRES="$(locs | wc -l)"
echo "  /insights/truthcheck-unmovable-gate : $AVANT (brouillon) → $APRES (rendu publiable)"
echo "  URLs totales au sitemap : $TOTAL_AVANT → $TOTAL_APRES"
if [ "$AVANT" -eq 0 ] && [ "$APRES" -eq 1 ]; then
  echo "  OK — l'instrument DISTINGUE les deux cas. L'absence du §4 est une absence, pas un aveuglement."
else
  echo "  ÉCHEC — l'instrument ne distingue pas les deux cas ; la mesure du §4 ne prouve rien."; ECHECS=$((ECHECS+1))
fi

echo
echo "########## 6. LES DEUX MOTIFS DE SURFACE — mesurés à part, car ils ARRÊTENT la construction ##########"
restaurer
python3 -I scripts/epreuve/construire-corpus.py --portes-de-surface
pnpm exec tsx scripts/epreuve/mesure-corpus-sitemap.ts 2>&1 | grep -E 'three-measures|three-dimensions|motif|  - ' | sed 's/^/  /'
echo "  --- construction sur ce corpus ---"
pnpm exec next build > "$SAUVE/build6.log" 2>&1; CODE_BUILD=$?
grep -oE '(SurfaceNotAllowedError|UncertifiedProvenanceError)[^"]*' "$SAUVE/build6.log" | head -2 | sed 's/^/  REFUS : /'
echo "  code de sortie de la construction : $CODE_BUILD"
if [ "$CODE_BUILD" -ne 0 ]; then
  echo "  OK — la construction REFUSE plutôt que d'omettre silencieusement : l'échec se voit."
else
  echo "  ÉCHEC — la construction a réussi : un document hors surface serait passé sans bruit."; ECHECS=$((ECHECS+1))
fi

echo
echo "########## RÉSULTAT : $ECHECS écart(s) ##########"
exit "$ECHECS"

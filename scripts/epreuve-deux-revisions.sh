#!/usr/bin/env bash
# L'ESSAI DES DEUX RÉVISIONS, au niveau de l'export.
#
# Livre deux versions du même article dans l'ordre inverse de leur production, construit
# le site, et exige que la page montre la courante et refuse l'ancienne. Puis recommence
# en retirant la déclaration de remplacement : le site doit alors REFUSER à la
# construction, et non choisir en silence.
#
# Deux pièces posées avant rendent cet essai possible :
#   - `data-cse-rendered-digest` : un signal qui diffère entre deux révisions, émis
#     inconditionnellement (sans lui, les deux comportements donnent le même écran) ;
#   - `choisirRevisions` : la règle de sélection, qui ne consulte pas l'ordre de livraison.
#
# Les fichiers fabriqués sont retirés par `trap`, y compris en cas d'échec. Le corpus
# n'est jamais restauré par `git checkout` : on ajoute des fichiers, on les supprime.
set -euo pipefail
export PATH=/opt/node24/bin:$PATH

CORPUS="content/managed-corpus"
R1="$CORPUS/00-essai-deux-revisions-r1.json"
R2="$CORPUS/99-essai-deux-revisions-r2.json"
PAGE="out/insights/essai-deux-revisions.html"

nettoyer() { rm -f "$R1" "$R2"; echo "[nettoyé : les deux révisions fabriquées sont retirées]"; }
trap nettoyer EXIT

echo "════ ACTE 1 — deux révisions, l'ancienne livrée en premier ════"
# L'ancienne se nomme 00-… et la courante 99-… : `loadManagedCorpus` trie par nom de
# fichier, donc l'ancienne est chargée d'abord. C'est l'ordre qu'un premier-trouvé suit.
FAB=$(npx tsx scripts/epreuve/fabriquer-deux-revisions.ts 2>/dev/null | grep '=')
CONDENSE_ATTENDU=$(printf '%s\n' "$FAB" | sed -n 's/^CONDENSE_ATTENDU=//p')
echo "   condensé attendu (révision courante) : ${CONDENSE_ATTENDU:0:40}…"
test -n "$CONDENSE_ATTENDU"

CONTENT_PREVIEW_MODE=true pnpm build >/dev/null 2>&1
test -f "$PAGE" || { echo "ÉCHEC : la page du slug d'épreuve n'a pas été exportée"; exit 1; }

CONDENSE_RENDU=$(grep -o 'data-cse-rendered-digest="[^"]*"' "$PAGE" | head -1 | sed 's/.*="//;s/"$//')
echo "   condensé rendu par la page           : ${CONDENSE_RENDU:0:40}…"

echo
echo "   ── ce que la page montre ──"
if grep -q 'NOUVEAU TEXTE DE L EPREUVE' "$PAGE"; then echo "   texte courant  : PRÉSENT"; else echo "   texte courant  : ABSENT"; fi
if grep -q 'ANCIEN TEXTE DE L EPREUVE' "$PAGE"; then echo "   texte ancien   : PRÉSENT"; else echo "   texte ancien   : ABSENT"; fi
NB_PAGES=$(find out/insights -maxdepth 1 -name 'essai-deux-revisions*.html' | wc -l)
echo "   pages pour ce slug : $NB_PAGES"
NB_SITEMAP=$(grep -c "insights/essai-deux-revisions" out/sitemap.xml 2>/dev/null || true)
echo "   entrées au sitemap : ${NB_SITEMAP:-0}"
echo

echo "   ── verdict de l'acte 1 ──"
[ "$CONDENSE_RENDU" = "$CONDENSE_ATTENDU" ] || { echo "   ÉCHEC : la page rend un autre condensé que celui de la révision courante"; exit 1; }
grep -q 'NOUVEAU TEXTE DE L EPREUVE' "$PAGE" || { echo "   ÉCHEC : le texte courant est absent"; exit 1; }
! grep -q 'ANCIEN TEXTE DE L EPREUVE' "$PAGE" || { echo "   ÉCHEC : le texte de l'ancienne révision est servi"; exit 1; }
[ "$NB_PAGES" -eq 1 ] || { echo "   ÉCHEC : $NB_PAGES pages pour un seul slug"; exit 1; }
echo "   ✓ la page montre la révision courante et refuse l'ancienne"

echo
echo "════ ACTE 2 — ambiguïté : aucune des deux ne se déclare remplacée ════"
npx tsx scripts/epreuve/fabriquer-deux-revisions.ts --ambigu >/dev/null 2>&1
echo "   le site doit REFUSER à la construction, et non choisir."
if CONTENT_PREVIEW_MODE=true pnpm build >/tmp/epreuve-acte2.log 2>&1; then
  echo "   ÉCHEC : la construction a réussi — le site a choisi en silence entre deux révisions"
  exit 1
fi
# L'assertion doit porter sur LE refus attendu, pas sur un refus quelconque. La première
# version acceptait n'importe quel message contenant « RevisionAmbigueError », et c'est
# ainsi qu'un refus pour une autre raison — deux documents hérités tous deux remplacés —
# est passé pour le bon. On exige ici la branche « plusieurs survivants ».
if grep -q "refuse de choisir entre deux" /tmp/epreuve-acte2.log; then
  echo "   ✓ construction refusée, et le refus est bien celui de l'ambiguïté :"
  grep -o "Slug « [^»]*».\{0,150\}" /tmp/epreuve-acte2.log | head -1 | sed 's/^/     /'
else
  echo "   ÉCHEC : la construction a échoué, mais PAS pour l'ambiguïté attendue."
  echo "   (un refus pour une autre raison n'est pas une réussite de cet acte)"
  grep -o "Slug « [^»]*».\{0,160\}" /tmp/epreuve-acte2.log | head -1 | sed 's/^/     /' || true
  tail -5 /tmp/epreuve-acte2.log | sed 's/^/     /'
  exit 1
fi

echo
echo "════ ACTE 3 — le corpus réel, sans fabrication, reste constructible ════"
nettoyer
trap - EXIT
CONTENT_PREVIEW_MODE=true pnpm build >/dev/null 2>&1
NB=$(find out/insights -maxdepth 1 -name '*.html' | wc -l)
echo "   pages d'articles exportées : $NB"
[ "$NB" -eq 12 ] || { echo "   ÉCHEC : le corpus réel devrait rendre 12 pages"; exit 1; }
echo "   ✓ la règle ne refuse rien de ce qui est légitime aujourd'hui"
echo
echo "ESSAI DES DEUX RÉVISIONS : RÉUSSI"

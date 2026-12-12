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
# Le doublon de liste est un chemin DIFFÉRENT de la page d'article : `listInsightSlugs()`
# nourrit la liste et `generateStaticParams`, et l'un peut être corrigé sans l'autre.
# Mesuré sur `main` : la construction est verte, UNE page sort — la périmée — et la liste
# porte DEUX liens identiques vers elle. Ici on exige un seul.
NB_LIENS=$(grep -o 'href="/insights/essai-deux-revisions"' out/insights.html 2>/dev/null | wc -l)
echo "   liens dans la liste : $NB_LIENS  (sur main : 2)"
echo

echo "   ── verdict de l'acte 1 ──"
[ "$CONDENSE_RENDU" = "$CONDENSE_ATTENDU" ] || { echo "   ÉCHEC : la page rend un autre condensé que celui de la révision courante"; exit 1; }
grep -q 'NOUVEAU TEXTE DE L EPREUVE' "$PAGE" || { echo "   ÉCHEC : le texte courant est absent"; exit 1; }
! grep -q 'ANCIEN TEXTE DE L EPREUVE' "$PAGE" || { echo "   ÉCHEC : le texte de l'ancienne révision est servi"; exit 1; }
[ "$NB_PAGES" -eq 1 ] || { echo "   ÉCHEC : $NB_PAGES pages pour un seul slug"; exit 1; }
[ "$NB_LIENS" -eq 1 ] || { echo "   ÉCHEC : $NB_LIENS liens dans la liste — le doublon subsiste"; exit 1; }
echo "   ✓ la page montre la révision courante et refuse l'ancienne"
echo "   ✓ la liste ne porte qu'un seul lien : le doublon est fermé aussi"

echo
echo "════ ACTE 1 bis — NOMS DE FICHIERS ÉCHANGÉS : le renommage ne décide plus ════"
# Témoin POSITIF, et c'est lui qui prouve que la cause a changé. Sur `main`, ce seul
# geste suffit à changer l'article que le visiteur lit : la courante placée dans le
# fichier qui trie en premier devient celle qui s'affiche. Les actes qui ne montrent
# qu'une invariance ne distinguent pas une correction d'un gel.
#
# AVERTISSEMENT : cet acte ne prouve rien TOUT SEUL, et il faut le savoir avant de le
# citer. Avec les noms échangés, un site qui prend le premier fichier sert DÉJÀ la
# courante — mesuré sur `main` : cas `noms-inverses`, texte servi NOUVEAU (r2). Son sens
# vient uniquement de sa PAIRE avec l'acte 1, où les mêmes documents sous les noms
# d'origine font servir l'ancienne à un tel site. C'est la paire qui montre que la cause
# n'est plus le nom ; ni l'un ni l'autre acte ne le montre seul.
npx tsx scripts/epreuve/fabriquer-deux-revisions.ts --noms-inverses >/dev/null 2>&1
echo "   l'ancienne est maintenant dans le fichier qui trie en DERNIER."
CONTENT_PREVIEW_MODE=true pnpm build >/dev/null 2>&1
test -f "$PAGE" || { echo "   ÉCHEC : la page n'a pas été exportée"; exit 1; }
CONDENSE_INVERSE=$(grep -o 'data-cse-rendered-digest="[^"]*"' "$PAGE" | head -1 | sed 's/.*="//;s/"$//')
echo "   condensé rendu : ${CONDENSE_INVERSE:0:40}…"
[ "$CONDENSE_INVERSE" = "$CONDENSE_ATTENDU" ] || { echo "   ÉCHEC : le renommage a changé l'article servi"; exit 1; }
grep -q 'NOUVEAU TEXTE DE L EPREUVE' "$PAGE" || { echo "   ÉCHEC : le texte courant est absent"; exit 1; }
! grep -q 'ANCIEN TEXTE DE L EPREUVE' "$PAGE" || { echo "   ÉCHEC : le texte ancien est servi"; exit 1; }
echo "   ✓ même condensé, même texte : le nom de fichier ne décide plus de rien"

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

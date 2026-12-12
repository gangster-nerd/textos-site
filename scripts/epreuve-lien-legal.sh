#!/usr/bin/env bash
# ÉPREUVE DE RETRAIT — `tests/lien-legal-pied-de-page.test.tsx`.
#
# Un banc vert ne prouve rien tant qu'on n'a pas vu ROUGIR ce qu'il prétend garder. Chaque acte
# retire UNE garantie et exige que le banc le voie.
#
# DEUX RÈGLES APPRISES À MES DÉPENS, et appliquées ici :
#
#  1. On RESTAURE PAR COPIE, jamais par `git checkout` : un `checkout` sur un fichier modifié
#     emporterait le travail en cours avec la mutation.
#  2. On VÉRIFIE QUE LA MUTATION EST APPLIQUÉE avant de lire le résultat du retrait. Une mutation
#     jamais posée (ancre non unique, motif changé) rend `vitest` vert, et ce vert se lit à tort
#     comme « mon témoin ne discrimine pas ». Ici chaque mutation est posée par python qui ASSERTE
#     son unicité, et le script affiche le trait muté avant de mesurer.
#
# Le code de sortie de `vitest` est capturé SÉPARÉMENT, jamais chaîné par `&&` : `grep` et `vitest`
# rendent 1 quand ils ne trouvent rien, et un `&&` casse la chaîne avant que l'acte ne tourne —
# on lit alors un journal d'une étape précédente en croyant lire le sien.
set -uo pipefail

export PATH=/opt/node24/bin:$PATH
BANC="tests/lien-legal-pied-de-page.test.tsx"
FOOTER="components/site/SiteFooter.tsx"
HELPER="lib/i18n/layout-strings.ts"
TMP="$(mktemp -d)"
cp "$FOOTER" "$TMP/footer.orig"
cp "$HELPER" "$TMP/helper.orig"
# TÉMOIN DU CONTRAT : aucun acte ne doit toucher l'annexe. Je l'affirme dans les commentaires,
# autant le mesurer — l'acte 6 compare à l'octet.
cp legal/offres-et-tarifs.md "$TMP/annexe.temoin"

restaurer() { cp "$TMP/footer.orig" "$FOOTER"; cp "$TMP/helper.orig" "$HELPER"; }
trap 'restaurer; rm -rf "$TMP"' EXIT

ECHECS=0

muter() { # muter <fichier> <ancien> <nouveau>
  python3 - "$1" "$2" "$3" <<'PY'
import sys
f, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(f, encoding="utf-8").read()
n = s.count(old)
assert n == 1, f"ancre non unique dans {f} : {n} occurrence(s) — mutation NON posée"
open(f, "w", encoding="utf-8").write(s.replace(old, new))
PY
}

acte() { # acte <numéro> <titre> <motif-témoin> <fichier>
  local n="$1" titre="$2" temoin="$3" fichier="$4"
  echo
  echo "──────── ACTE $n — $titre"
  if ! grep -qF "$temoin" "$fichier"; then
    echo "  ✗ MUTATION NON POSÉE : le témoin « $temoin » est absent de $fichier"
    ECHECS=$((ECHECS + 1)); restaurer; return
  fi
  echo "  mutation posée, trait muté :"
  grep -nF "$temoin" "$fichier" | head -2 | sed 's/^/      /'
  npx vitest run "$BANC" > "$TMP/acte-$n.log" 2>&1
  local code=$?
  echo "  code de sortie de vitest : $code"
  grep -E "Tests +[0-9]" "$TMP/acte-$n.log" | tail -1 | sed 's/^/      /'
  if [ "$code" -eq 0 ]; then
    echo "  ✗ LE BANC N'A PAS VU LE RETRAIT — il est vert sans la garantie qu'il annonce"
    ECHECS=$((ECHECS + 1))
  else
    echo "  ✓ le banc a rougi"
    grep -E "^ +× " "$TMP/acte-$n.log" | head -5 | sed 's/^/      /'
  fi
  restaurer
}

echo "ÉPREUVE DE RETRAIT — lien du pied de page vers /legal"
echo "banc : $BANC"

# ACTE 1 — le libellé est traduit. La page reste « Documents légaux » : le lien se met à mentir
# sur sa destination, et c'est exactement la faute que le groupe D rend mesurable.
muter "$FOOTER" '<a href="/legal" lang={frLabel}>Documents légaux</a>' \
                '<a href="/legal" lang={frLabel}>Legal documents</a>'
acte 1 "le libellé est traduit en anglais" 'Legal documents' "$FOOTER"

# ACTE 2 — le lien disparaît. C'est l'état du dépôt AVANT ce lot : /legal inatteignable.
muter "$FOOTER" '          <a href="/legal" lang={frLabel}>Documents légaux</a>
' ''
acte 2 "le lien vers /legal est retiré" 'href="/privacy"' "$FOOTER"

# ACTE 3 — le marquage de langue disparaît du libellé français. Le lien reste juste, la page reste
# juste : seul le `lang` manque. C'est le retrait le plus discret, et celui qu'un banc qui se
# contenterait de `toContain("Documents légaux")` laisserait passer.
muter "$FOOTER" '<a href="/legal" lang={frLabel}>Documents légaux</a>' \
                '<a href="/legal">Documents légaux</a>'
acte 3 "le libellé français n'est plus marqué" '<a href="/legal">Documents' "$FOOTER"

# ACTE 4 — l'INSTRUMENT ne déclare plus rien. `labelLang` rend toujours `undefined` : tous les
# marquages disparaissent d'un coup, dans les deux documents. Si le banc restait vert ici, ses
# groupes B et C ne mesureraient que l'absence d'erreur de frappe.
muter "$HELPER" '  return labelLocale === documentLocale ? undefined : labelLocale;' \
                '  return undefined;'
acte 4 "l'instrument ne déclare plus aucune langue" 'return undefined;' "$HELPER"

# ACTE 5 — le groupe C (l'export) doit pouvoir rougir LUI AUSSI, et pas seulement le rendu du
# composant. Les actes 1 à 4 ne reconstruisent pas : ils rougissent sur le document rendu, tandis
# que `out/` reste celui d'avant la mutation. On le prouve donc une fois, avec reconstruction.
echo
echo "──────── ACTE 5 — le groupe C (export) rougit aussi, après reconstruction"
muter "$FOOTER" '          <a href="/legal" lang={frLabel}>Documents légaux</a>
' ''
if ! grep -qF 'href="/legal"' "$FOOTER"; then
  echo "  mutation posée : plus aucun href=\"/legal\" dans $FOOTER"
  pnpm build > "$TMP/build-5.log" 2>&1
  echo "  build : $?"
  LIENS=$(grep -c 'href="/legal"' out/index.html 2>/dev/null || true)
  echo "  liens /legal dans out/index.html après reconstruction : ${LIENS:-0}"
  npx vitest run "$BANC" > "$TMP/acte-5.log" 2>&1
  code=$?
  echo "  code de sortie de vitest : $code"
  grep -E "Tests +[0-9]" "$TMP/acte-5.log" | tail -1 | sed 's/^/      /'
  if [ "$code" -eq 0 ]; then
    echo "  ✗ LE GROUPE C N'A PAS VU L'EXPORT APPAUVRI"
    ECHECS=$((ECHECS + 1))
  else
    echo "  ✓ le banc a rougi sur l'export"
    grep -E "^ +× .*export" "$TMP/acte-5.log" | head -3 | sed 's/^/      /'
  fi
else
  echo "  ✗ MUTATION NON POSÉE"
  ECHECS=$((ECHECS + 1))
fi
restaurer

# ─────── ACTES 7 À 10 : L'ENTRÉE D'OFFRE.
#
# Ajoutée après la recette CPO du 12/12, qui avait reçu l'accès aux offres puis relevé que
# « le libellé "Documents légaux" n'annonce pas les tarifs ».
#
# LE CONTRAT N'EST MUTÉ PAR AUCUN DE CES ACTES. Pour démontrer que la dérivation du libellé depuis
# le nom de l'annexe rougit bien, l'acte 10 casse l'INCLUSION en changeant le LIBELLÉ, jamais en
# renommant `legal/offres-et-tarifs.md`. Le contrat ne se touche pas, même le temps d'un acte.

# ACTE 7 — l'entrée d'offre disparaît. C'est l'état d'avant ce lot : le chemin existait, le mot ne
# disait pas où il menait.
muter "$FOOTER" '          <a href="/legal/offres-et-tarifs" lang={frLabel}>Offres et tarifs</a>
' ''
acte 7 "l'entrée d'offre est retirée" 'href="/legal"' "$FOOTER"

# ACTE 8 — le libellé d'offre est traduit. Il promettrait une page anglaise.
muter "$FOOTER" '<a href="/legal/offres-et-tarifs" lang={frLabel}>Offres et tarifs</a>' \
                '<a href="/legal/offres-et-tarifs" lang={frLabel}>Pricing</a>'
acte 8 "le libellé d'offre est traduit en anglais" '>Pricing<' "$FOOTER"

# ACTE 9 — l'ordre est inversé. Le lien marche encore, mais le prospect venu pour un prix retombe
# sur l'index avant l'offre : c'est exactement l'écart que la recette a relevé.
muter "$FOOTER" '          <a href="/legal/offres-et-tarifs" lang={frLabel}>Offres et tarifs</a>
          <a href="/legal" lang={frLabel}>Documents légaux</a>' \
                '          <a href="/legal" lang={frLabel}>Documents légaux</a>
          <a href="/legal/offres-et-tarifs" lang={frLabel}>Offres et tarifs</a>'
acte 9 "l'index précède l'entrée d'offre" 'Documents légaux</a>' "$FOOTER"

# ACTE 10 — le libellé cesse d'être contenu dans le nom de l'annexe. Les mots y sont tous, dans
# l'autre ordre : « Tarifs et offres » n'est PAS dans « TextOS — Annexe "Offres et tarifs" ».
muter "$FOOTER" '>Offres et tarifs</a>' '>Tarifs et offres</a>'
acte 10 "le libellé ne suit plus le nom de sa page" '>Tarifs et offres<' "$FOOTER"

# ACTE 6 — le dépôt restauré est vert, et l'export reconstruit depuis la source restaurée.
echo
echo "──────── ACTE 6 — après restauration, le dépôt est intact et vert"
if grep -qF '<a href="/legal" lang={frLabel}>Documents légaux</a>' "$FOOTER" \
  && grep -qF '<a href="/legal/offres-et-tarifs" lang={frLabel}>Offres et tarifs</a>' "$FOOTER" \
  && grep -qF 'return labelLocale === documentLocale ? undefined : labelLocale;' "$HELPER"; then
  echo "  ✓ les deux fichiers sont revenus à leur état d'origine"
else
  echo "  ✗ RESTAURATION INCOMPLÈTE — ne pas committer en l'état"
  ECHECS=$((ECHECS + 1))
fi
if diff -q legal/offres-et-tarifs.md "$TMP/annexe.temoin" > /dev/null; then
  echo "  ✓ legal/offres-et-tarifs.md intact, à l'octet — aucun acte n'a touché le contrat"
else
  echo "  ✗ LE CONTRAT A ÉTÉ MODIFIÉ PAR CETTE ÉPREUVE"
  ECHECS=$((ECHECS + 1))
fi
pnpm build > "$TMP/build-6.log" 2>&1
echo "  build : $?"
npx vitest run "$BANC" > "$TMP/acte-6.log" 2>&1
code=$?
echo "  code de sortie de vitest : $code"
grep -E "Tests +[0-9]" "$TMP/acte-6.log" | tail -1 | sed 's/^/      /'
[ "$code" -eq 0 ] || { echo "  ✗ LE BANC NE PASSE PLUS SUR LE DÉPÔT RESTAURÉ"; ECHECS=$((ECHECS + 1)); }

echo
if [ "$ECHECS" -eq 0 ]; then
  echo "ÉPREUVE RÉUSSIE — 10 actes, chaque garantie annoncée a été vue rougir à son retrait."
  exit 0
fi
echo "ÉPREUVE ÉCHOUÉE — $ECHECS acte(s) en défaut."
exit 1

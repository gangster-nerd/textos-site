#!/usr/bin/env bash
# ÉPREUVE DE RETRAIT — le sitemap consulte-t-il réellement les quatre portes ?
#
# Un test unitaire prouve que la fonction refuse. Il ne prouve pas que l'EXPORT, qui est ce qui est
# servi, refuse aussi. Cette épreuve retire la protection ACCIDENTELLE du corpus — les douze
# articles sont des brouillons, donc l'ancien filtre à deux champs suffisait à n'émettre aucune
# URL — en marquant un article « publié + index demandé », reconstruit, et exige que son URL reste
# absente de `out/sitemap.xml`.
#
# Le document modifié est le JSON de `content/managed-corpus/`, parce que c'est CE document que le
# sitemap lit. Le Markdown n'est que la source qui fait foi pour la porte de fidélité.
#
# La cause du refus est LUE, pas supposée : l'épreuve affiche les raisons de la décision. Une
# absence obtenue pour une autre raison que celle qu'on teste est une épreuve qui se trompe en
# ayant l'air juste.
set -euo pipefail
export PATH=/opt/node24/bin:$PATH

# Le verrou EXTÉRIEUR est ouvert DÉLIBÉRÉMENT : `allowIndexing` exige PUBLIC_INDEXABLE_BUILD,
# PUBLIC_ORIGIN_APPROVED et une origine non provisoire. Sans les trois, le sitemap est vide et
# l'épreuve constaterait le verrou extérieur en croyant mesurer la porte intérieure. L'origine est
# une adresse réservée RFC 2606, jamais une vraie.
export PUBLIC_INDEXABLE_BUILD=true
export PUBLIC_ORIGIN_APPROVED=true
export SITE_ORIGIN=https://epreuve.invalid

SLUG="${1:-observatory-not-cms}"
DOC="content/managed-corpus/${SLUG}.json"
[ -f "$DOC" ] || { echo "corpus introuvable : $DOC" >&2; exit 2; }

SAUVE="$(mktemp)"
cp "$DOC" "$SAUVE"
# `trap` plutôt qu'une restauration finale : une interruption laisserait sinon le corpus modifié.
trap 'cp "$SAUVE" "$DOC"; rm -f "$SAUVE"; echo "  — corpus restauré —"' EXIT

echo "=== 1. sitemap de référence, corpus intact ==="
pnpm exec next build >/dev/null 2>&1
echo "    URLs: $( { grep -o '<loc>' out/sitemap.xml || true; } | wc -l ) · $SLUG : $( { grep -o "/insights/$SLUG<" out/sitemap.xml || true; } | wc -l )"

echo "=== 2. TÉMOIN POSITIF — l'instrument voit-il une URL qui EST là ? ==="
# Sans ce témoin, l'absence constatée plus bas ne vaudrait rien : un motif qui ne trouve jamais
# rien rend « absent » pour tout.
grep -o '<loc>[^<]*</loc>' out/sitemap.xml | head -1 | sed 's/^/    /' || {
  echo "    AUCUNE URL : l'épreuve ne peut rien conclure." >&2; exit 1; }

echo "=== 3. RETRAIT — l'article est marqué publié + index demandé ==="
python3 -I - "$DOC" <<'PY'
import json, io, sys
p = sys.argv[1]
d = json.load(io.open(p, encoding="utf-8"))
d["truth"]["publicationStatus"] = "published"
d["seo"]["indexingIntent"] = "index"
io.open(p, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
print("    truth.publicationStatus = published · seo.indexingIntent = index")
PY

echo "=== 4. ce que les quatre portes en disent, LU et non supposé ==="
pnpm exec tsx -e "
import { loadManagedCorpus } from '@/lib/content-surface-engine/conformance/corpus-loader';
import { evaluateInsightGates } from '@/lib/content-surface-engine/site-integration/insight-indexable';
const doc = loadManagedCorpus().find((d) => d.identity.slug === '$SLUG');
if (!doc) { console.error('document absent du corpus'); process.exit(1); }
const g = evaluateInsightGates(doc);
console.log('    indexable :', g.decision.indexable);
for (const r of g.decision.reasons) console.log('    refus :', r.code);
" 2>&1 | grep -E 'indexable|refus|Error' | sed 's/^/  /'

echo "=== 5. reconstruction, puis lecture de l'EXPORT ==="
pnpm exec next build >/dev/null 2>&1
# `|| true` : sans lui, `grep -o` sortant en 1 quand il ne trouve RIEN fait avorter le script
# sous `set -euo pipefail` — autrement dit la condition de SUCCÈS faisait planter l'épreuve.
APRES="$( { grep -o "/insights/$SLUG<" out/sitemap.xml || true; } | wc -l )"
echo "    $SLUG dans le sitemap : $APRES"
[ "$APRES" -eq 0 ] || { echo "    ÉCHEC — entré au sitemap sans verdict de porte." >&2; exit 1; }
echo "    SUCCÈS — publié + index demandé, il reste hors du sitemap : les portes décident."

# authoritative-87510ce

- **truthLevel**: AUTHORITATIVE_MAIN
- **sourceProductRef**: `87510cea86cc0a747c9c58669066003abe5d4654`
- **pinnedManifestSha**: `87510cea86cc0a747c9c58669066003abe5d4654`
- **matchesPinnedManifest**: true
- **overallStatus**: **REQUIRES_HUMAN_REVIEW**
- **overallReason**: Delta de capacités byte-identique au manifeste épinglé. Le bundle propose une refresh éditoriale dans les bornes déjà commercialisables ; revue PO requise avant merge.

## Gates
- `manifestDrift`: **green** — La ref demandée est byte-identique au manifeste épinglé.
- `declarationIntegrity`: **green** — Digest de la déclaration source conforme à l'épinglé.
- `truthLevelGate`: **green** — Source AUTHORITATIVE_MAIN.
- `selfServeCtaGate`: **green** — Capacités requises complètes — aucune activation self-serve n'est proposée dans les bundles courants.
- `maturityGate`: **green** — Évaluées: 1 (commit-to-content). Quarantaine (proposition stockée, non publiable): 8 (wordpress-publication, native-composition-gutenberg, asset-spec, geo-writer, owned-surface-design, query-intelligence, opportunity-brief, repos-intersection).

## Surfaces
- `homepage` → **REQUIRES_HUMAN_REVIEW** — Squelette candidat émis dans les bornes commercialisables actuelles. PO doit approuver la rédaction éditoriale.
- `product_proof` → **REQUIRES_HUMAN_REVIEW** — Squelette candidat émis dans les bornes commercialisables actuelles. PO doit approuver la rédaction éditoriale.
- `faq` → **REQUIRES_HUMAN_REVIEW** — Squelette candidat émis dans les bornes commercialisables actuelles. PO doit approuver la rédaction éditoriale.
- `methodology` → **REQUIRES_HUMAN_REVIEW** — Squelette candidat émis dans les bornes commercialisables actuelles. PO doit approuver la rédaction éditoriale.

## Capability delta
- added: ∅
- removed: ∅
- changed: ∅
- declarationDiverged: false

## Promotion requests
- `wordpress-publication` → **PRODUCT_MANIFEST_ENTRY_REQUIRED** (owner: T0) — Capacité absente du manifeste épinglé. Le plafond est PRIVATE, la maturité proposée (PUBLIC_BETA) est clampée.
- `native-composition-gutenberg` → **PRODUCT_MANIFEST_ENTRY_REQUIRED** (owner: T0) — Capacité absente du manifeste épinglé. Le plafond est PRIVATE, la maturité proposée (PUBLIC_EARLY_ACCESS) est clampée.
- `asset-spec` → **PRODUCT_MANIFEST_ENTRY_REQUIRED** (owner: T0) — Capacité absente du manifeste épinglé. Le plafond est PRIVATE, la maturité proposée (INTERNAL_LABS) est clampée.
- `geo-writer` → **PRODUCT_MANIFEST_ENTRY_REQUIRED** (owner: T0) — Capacité absente du manifeste épinglé. Le plafond est PRIVATE, la maturité proposée (INTERNAL_LABS) est clampée.
- `owned-surface-design` → **PRODUCT_MANIFEST_ENTRY_REQUIRED** (owner: T0) — Capacité absente du manifeste épinglé. Le plafond est PRIVATE, la maturité proposée (INTERNAL_LABS) est clampée.
- `query-intelligence` → **PRODUCT_MANIFEST_ENTRY_REQUIRED** (owner: T0) — Capacité absente du manifeste épinglé. Le plafond est PRIVATE, la maturité proposée (PUBLIC_ROADMAP) est clampée.
- `opportunity-brief` → **CPO_DISCLOSURE_APPROVAL_REQUIRED** (owner: CPO) — Manifeste = internal_only. internal_only n'est PAS une autorité de divulgation.
- `repos-intersection` → **CPO_DISCLOSURE_APPROVAL_REQUIRED** (owner: CPO) — Manifeste = internal_only. internal_only n'est PAS une autorité de divulgation.

## Opportunities
- **CAPABILITY_DELTA** `—` → — — Aucun delta GA à cette ref. Le contenu peut néanmoins bouger via d'autres signaux.
- **PRODUCT_KNOWLEDGE_DELTA** `wordpress-publication` → PRIVATE (clamped) — Aucune autorité de divulgation (disclosureAuthority=NONE). internal_only, candidate ou implémentation ne suffisent pas.
- **PRODUCT_KNOWLEDGE_DELTA** `native-composition-gutenberg` → PRIVATE (clamped) — Aucune autorité de divulgation (disclosureAuthority=NONE). internal_only, candidate ou implémentation ne suffisent pas.
- **PRODUCT_KNOWLEDGE_DELTA** `asset-spec` → PRIVATE (clamped) — Aucune autorité de divulgation (disclosureAuthority=NONE). internal_only, candidate ou implémentation ne suffisent pas.
- **PRODUCT_KNOWLEDGE_DELTA** `geo-writer` → PRIVATE (clamped) — Aucune autorité de divulgation (disclosureAuthority=NONE). internal_only, candidate ou implémentation ne suffisent pas.
- **PRODUCT_KNOWLEDGE_DELTA** `owned-surface-design` → PRIVATE (clamped) — Aucune autorité de divulgation (disclosureAuthority=NONE). internal_only, candidate ou implémentation ne suffisent pas.
- **PRODUCT_KNOWLEDGE_DELTA** `query-intelligence` → PRIVATE (clamped) — Aucune autorité de divulgation (disclosureAuthority=NONE). internal_only, candidate ou implémentation ne suffisent pas.
- **PRODUCT_KNOWLEDGE_DELTA** `opportunity-brief` → PRIVATE (clamped) — Aucune autorité de divulgation (disclosureAuthority=NONE). internal_only, candidate ou implémentation ne suffisent pas.
- **PRODUCT_KNOWLEDGE_DELTA** `repos-intersection` → PRIVATE (clamped) — Aucune autorité de divulgation (disclosureAuthority=NONE). internal_only, candidate ou implémentation ne suffisent pas.
- **LABS_MATURITY_CHANGE** `commit-to-content` → INTERNAL_LABS — COMPANY_TECHNOLOGY story approuvée CPO — non gouvernée par le manifeste produit mais TERMINALEMENT plafonnée à INTERNAL_LABS (toute promotion commerciale exige une requalification PRODUCT_CAPABILITY).
- **CONTENT_COVERAGE_GAP** `authenticated-product-entry` → PUBLIC_GA — Capacité GA "authenticated-product-entry" sans entrée maturity-declarations. Non bloquant — signale une couverture Labs/roadmap à compléter si utile.
- **CONTENT_COVERAGE_GAP** `direct-share-of-model` → PUBLIC_GA — Capacité GA "direct-share-of-model" sans entrée maturity-declarations. Non bloquant — signale une couverture Labs/roadmap à compléter si utile.
- **CONTENT_COVERAGE_GAP** `indirect-mention-share` → PUBLIC_GA — Capacité GA "indirect-mention-share" sans entrée maturity-declarations. Non bloquant — signale une couverture Labs/roadmap à compléter si utile.
- **CONTENT_COVERAGE_GAP** `observe-authority-presence` → PUBLIC_GA — Capacité GA "observe-authority-presence" sans entrée maturity-declarations. Non bloquant — signale une couverture Labs/roadmap à compléter si utile.
- **CONTENT_COVERAGE_GAP** `quality-ledger` → PUBLIC_GA — Capacité GA "quality-ledger" sans entrée maturity-declarations. Non bloquant — signale une couverture Labs/roadmap à compléter si utile.
- **CONTENT_COVERAGE_GAP** `self-serve-onboarding` → PUBLIC_GA — Capacité GA "self-serve-onboarding" sans entrée maturity-declarations. Non bloquant — signale une couverture Labs/roadmap à compléter si utile.
- **CONTENT_COVERAGE_GAP** `total-authority-presence` → PUBLIC_GA — Capacité GA "total-authority-presence" sans entrée maturity-declarations. Non bloquant — signale une couverture Labs/roadmap à compléter si utile.
- **CONTENT_COVERAGE_GAP** `ui-measurement-launch` → PUBLIC_GA — Capacité GA "ui-measurement-launch" sans entrée maturity-declarations. Non bloquant — signale une couverture Labs/roadmap à compléter si utile.


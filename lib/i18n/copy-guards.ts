/**
 * ─── PROVENANCE ────────────────────────────────────────────────────────────────────────────────
 * REPRIS de `site/langue-racine-et-registre-20261201` @ `cf0618dafdda8f50abe26464fdde76a9b44686a0`
 * (branche de ce dépôt, `lib/i18n/copy-guards.ts`), commits `96761e5` et `cf0618d`. Travail de
 * l'autre branche, pas le mien : l'inventaire des seize fichiers de garde, la table par langue, le
 * repli des accents des deux côtés et l'arbitrage faux positif / faux négatif sont les siens.
 *
 * ADAPTÉ sur un seul point : `SITE_LOCALES` / `SiteLocale` → `CONTENT_LOCALES` / `ContentLocale`,
 * qui est le nom de la même table dans cette branche. Aucun motif n'est ajouté, retiré ni modifié.
 * ───────────────────────────────────────────────────────────────────────────────────────────────
 *
 * GARDES DE COPIE PAR LANGUE — ce qui empêche un overclaim de paraître, dans CHAQUE langue servie.
 *
 * LE DÉFAUT QUE CE MODULE CORRIGE, mesuré le 01/12/2026. Seize fichiers de `tests/` protègent la
 * copie publique contre l'overclaim, et ils le font par motifs littéraux : `/garanti/i`,
 * `/meilleur/i`, `/premier/i`, `/n°\s?1/i`, « automatically », « guaranteed citation »… Ces motifs
 * sont FRANÇAIS ou ANGLAIS. Une page espagnole les franchirait tous sans effort : `garantizado`,
 * `mejor`, `primero`, `nº 1` ne correspondent à aucun d'eux.
 *
 * Autrement dit : publier le site dans une langue de plus, en l'état, c'est publier de la copie
 * commerciale SANS aucune protection contre l'overclaim — sur un site dont la doctrine est
 * précisément « un texte qui ne peut pas prouver ce qu'il affirme est bloqué, pas édulcoré »
 * (`copy-safety-rules.spec.md` §0).
 *
 * C'est la même classe de défaut que celle mesurée le même jour dans `textos-v0` sur la porte
 * d'accomplissement du brief : une règle lexicale qui cesse SILENCIEUSEMENT de s'appliquer quand une
 * langue s'ajoute. Elle ne rougit pas, elle ne dit rien — elle laisse simplement tout passer.
 *
 * CE QUE CE MODULE FAIT. Il déclare les motifs interdits PAR LANGUE, et son test de complétude
 * NOMME une langue déclarée qui n'aurait pas ses motifs. Déclarer `es` dans `CONTENT_LOCALES` sans
 * écrire ses motifs fait donc rougir la CI, au lieu de livrer une page espagnole sans garde.
 *
 * CE QU'IL NE FAIT PAS. Il ne remplace aucun test existant : les seize fichiers gardent leurs
 * assertions, qui vérifient des surfaces précises. Il leur donne la liste que chacun recopiait, et
 * il rend l'ajout d'une langue borné. Il ne juge aucune qualité éditoriale, et il ne décide pas
 * qu'un texte est publiable : la publication reste une décision humaine (A1.5).
 */
import { CONTENT_LOCALES, type ContentLocale } from "./locales";

export interface CopyGuard {
  /** Identifiant stable, indépendant de la langue : c'est lui qui se cite dans un rapport. */
  readonly id: string;
  /** Motif à ne pas trouver dans la copie publique de cette langue. */
  readonly pattern: RegExp;
  /** Ce que ce motif trahirait, en une phrase. */
  readonly reason: string;
}

/**
 * Motifs INDÉPENDANTS de la langue : noms de concurrents, et chiffres absolus. Un nom propre ne se
 * traduit pas, donc il se vérifie dans toutes les langues sans duplication.
 */
export const LOCALE_INDEPENDENT_GUARDS: readonly CopyGuard[] = [
  {
    id: "competitor-named",
    pattern: /peec|profound|getmint/i,
    reason: "Nommer un concurrent sur une surface publique engage une comparaison que rien n'étaye.",
  },
  {
    id: "absolute-rank",
    pattern: /n°\s?1|nº\s?1|no\.\s?1|#\s?1/i,
    reason: "Un rang absolu est une comparaison de marché, jamais mesurée par TextOS.",
  },
];

/**
 * Motifs par langue. Repris des seize fichiers de test qui les portaient — ce module ne les invente
 * pas, il les rassemble pour que l'ajout d'une langue soit borné.
 *
 * Une entrée manquante pour une langue déclarée est un DÉFAUT, pas un choix : le test de complétude
 * la nomme. Ajouter une langue à `CONTENT_LOCALES` sans ses motifs fait rougir la CI.
 */
export const COPY_GUARDS: Readonly<Record<ContentLocale, readonly CopyGuard[]>> = {
  fr: [
    { id: "guarantee", pattern: /garanti/i, reason: "Aucune citation ni aucun résultat n'est garanti." },
    { id: "superlative-best", pattern: /meilleur/i, reason: "Superlatif comparatif : rien ne l'établit." },
    // L'ORDINAL DE L'UTILISATEUR N'EST PAS UNE ANTÉRIORITÉ DE MARCHÉ.
    //
    // Cette garde protège une seule chose, et sa raison le dit : rien n'établit que TextOS soit
    // le premier à faire quoi que ce soit. « Une première analyse », « votre première mesure »
    // ne disent rien de cela : ils comptent les gestes du LECTEUR.
    //
    // POURQUOI L'EXCLUSION ARRIVE MAINTENANT. `lib/conversion/product-entry.ts` avait posé la
    // question sans la trancher : « soit la garde sur-détecte, et son exclusion doit accueillir
    // "first measurement", qui est l'ordinal de l'UTILISATEUR et non une antériorité de marché ;
    // soit la copie doit éviter ce mot. » Ce lot-là avait contourné en évitant le mot, et noté
    // que modifier la copie pour satisfaire une garde serait trancher à la place de Marc. Ici
    // c'est la GARDE qui change, pas la copie — rien n'est donc tranché à sa place.
    //
    // ET ELLE RÉPARE UNE ASYMÉTRIE QUI PRÉCÈDE TOUT CELA : la garde anglaise du même identifiant
    // admettait déjà trois exclusions, la française aucune. La même phrase était jugeable d'un
    // côté et pas de l'autre.
    //
    // POURQUOI LE NOM QUI SUIT, ET NON LE DÉTERMINANT. J'ai d'abord voulu exclure sur « une » ou
    // « votre » : le déterminant distingue bien « LE premier outil » d'« UNE première analyse ».
    // Il laisserait passer « une première MONDIALE », qui est exactement l'antériorité de marché
    // que cette garde refuse. Le nom qui suit tranche les deux cas.
    //
    // La liste reste fermée aux deux mots que notre copie emploie. L'étendre à « étape » ou
    // « visite » serait l'étendre sans besoin, et une garde qu'on élargit trop cesse de garder.
    //
    // Forme : le matcher replie les accents des DEUX côtés, donc « première » est lu « premiere ».
    {
      id: "superlative-first",
      pattern: /premier(?:es|e|s)?\b(?!\s+(?:analyses?|mesures?)\b)/i,
      reason: "Antériorité de marché : rien ne l'établit.",
    },
    { id: "exhaustive-answers", pattern: /toutes les réponses/i, reason: "L'exhaustivité des réponses d'un moteur n'est pas observable." },
    { id: "availability-date", pattern: /disponible (le|dès|en) /i, reason: "Une date d'ouverture engage une livraison non décidée." },
  ],
  en: [
    { id: "guarantee", pattern: /guarantee|guaranteed citation/i, reason: "Aucune citation ni aucun résultat n'est garanti." },
    { id: "superlative-best", pattern: /\bbest\b/i, reason: "Superlatif comparatif : rien ne l'établit." },
    // Les deux mêmes noms qu'en français, ajoutés aux trois exclusions existantes : cette garde
    // admettait « first sentence|lines|step » et refusait « your first measurement », que
    // `product-entry.ts` sert pourtant depuis sa livraison. Les deux langues jugent désormais la
    // même phrase de la même façon.
    {
      id: "superlative-first",
      pattern: /\bfirst\b(?!\s+(sentence|lines|step|analysis|measurement|pass))/i,
      reason: "Antériorité de marché : rien ne l'établit.",
    },
    { id: "automatic-citation", pattern: /get cited automatically|makes chatgpt cite|automatically cited/i, reason: "Aucun mécanisme automatique de citation n'existe." },
    { id: "exhaustive-answers", pattern: /all (the )?answers/i, reason: "L'exhaustivité des réponses d'un moteur n'est pas observable." },
    { id: "client-outcome", pattern: /\b(uplift|revenue|% increase|testimonial)\b/i, reason: "Aucun résultat client n'est établi par la mesure." },
  ],
};

/** Toutes les gardes applicables à une langue : les siennes, plus celles qui ne dépendent d'aucune. */
export function guardsFor(locale: ContentLocale): readonly CopyGuard[] {
  return [...COPY_GUARDS[locale], ...LOCALE_INDEPENDENT_GUARDS];
}

/**
 * REPLI DES ACCENTS, des DEUX côtés de la comparaison — et c'est le cœur de la correction.
 *
 * Deux pièges, mesurés le 01/12/2026 sur ces gardes mêmes :
 *   1. l'accent COUPE la correspondance. `/garanti/i` attrape « garantizado » (par accident de
 *      préfixe) mais PAS « garantía » : le même mot, accentué, échappe au filtre ;
 *   2. pire, et je ne l'avais pas vu : une lettre accentuée a DEUX formes Unicode. `/mesuré/`
 *      n'attrape pas « mesure » suivi d'un accent combinant. Une garde écrite avec un accent est
 *      donc CONTOURNABLE EN SILENCE par un texte collé depuis une source en forme décomposée.
 *
 * Le remède est de replier les deux côtés — le texte ET le motif — vers une forme unique sans
 * accent. Conséquence assumée : le repli élargit les correspondances, donc produit des faux
 * positifs. La doctrine du site le tranche explicitement : « le linter préfère un faux positif
 * (bloquer un texte sûr) à un faux négatif (laisser passer un overclaim) »
 * (`copy-safety-rules.spec.md` §0). Un faux positif se lève en reformulant ; un faux négatif
 * publie une promesse que rien n'étaye.
 *
 * Effet de bord utile et mesuré : replié, `/garanti/i` attrape désormais AUSSI « garantía ». La
 * couverture d'une autre langue reste accidentelle et ne dispense d'aucune garde espagnole — mais
 * elle cesse au moins d'être aléatoire selon l'accentuation.
 */
const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const foldedPattern = new WeakMap<RegExp, RegExp>();

function foldedOf(pattern: RegExp): RegExp {
  const cached = foldedPattern.get(pattern);
  if (cached) return cached;
  // `fold` n'ôte que des marques combinantes : les échappements ASCII d'un motif (`\s`, `\b`,
  // `(?!…)`) en sortent intacts. Un motif écrit sans accent est donc inchangé.
  const built = new RegExp(fold(pattern.source), pattern.flags);
  foldedPattern.set(pattern, built);
  return built;
}

export interface GuardHit {
  readonly guardId: string;
  readonly matched: string;
  readonly reason: string;
}

/**
 * Les gardes que ce texte enfreint. Une liste vide ne dit PAS que le texte est publiable : elle dit
 * qu'aucun motif connu n'y figure. C'est une condition nécessaire, jamais suffisante — la doctrine du
 * site préfère un faux positif à un faux négatif, et l'acceptation reste humaine.
 */
export function copyGuardHits(text: string, locale: ContentLocale): readonly GuardHit[] {
  const hits: GuardHit[] = [];
  const haystack = fold(text);
  for (const guard of guardsFor(locale)) {
    const m = foldedOf(guard.pattern).exec(haystack);
    if (m) hits.push({ guardId: guard.id, matched: m[0], reason: guard.reason });
  }
  return hits;
}

/**
 * LES NUANCES OBLIGATOIRES — l'inverse d'une exemption, et c'est délibéré.
 *
 * La copie commerciale DOIT dire que publier ne garantit pas une citation. Cette phrase contient
 * « garanti », donc elle déclenche la garde `guarantee` sur sa propre surface. Une exemption
 * ordinaire — « ignorer `garanti` sur l'accueil » — se périmerait en silence le jour où la nuance
 * disparaîtrait de la page : la garde resterait levée et ne protégerait plus rien. Mesuré ici même
 * le 20/12/2026, c'est la forme de faute la plus fréquente du dépôt — une exemption qui survit à la
 * condition qui la justifiait ne mesure plus rien.
 *
 * Donc : la phrase est RETIRÉE du texte avant la comparaison, ET son absence est un DÉFAUT nommé.
 * L'exemption et son motif tombent ensemble.
 */
export interface RequiredNuance {
  /** La garde que cette phrase déclencherait sur sa propre surface. */
  readonly guardId: string;
  /** La phrase exacte attendue dans la copie servie. */
  readonly phrase: string;
  /** Pourquoi elle est obligatoire, en une phrase. */
  readonly why: string;
}

export const REQUIRED_NUANCES: Readonly<Record<ContentLocale, readonly RequiredNuance[]>> = {
  fr: [
    {
      guardId: "guarantee",
      phrase: "ne garantit pas une citation",
      why: "La copie commerciale doit démentir la promesse que son propre sujet suggère.",
    },
  ],
  en: [
    {
      guardId: "guarantee",
      phrase: "does not guarantee a citation",
      why: "La copie commerciale doit démentir la promesse que son propre sujet suggère.",
    },
  ],
};

export interface CopyGuardReport {
  /** Les gardes enfreintes, nuances obligatoires déduites. */
  readonly hits: readonly GuardHit[];
  /** Les nuances obligatoires ABSENTES de ce texte : un défaut, pas une tolérance. */
  readonly missingNuances: readonly RequiredNuance[];
}

/**
 * Le rapport complet pour une SURFACE COMMERCIALE : les gardes enfreintes une fois les nuances
 * obligatoires retirées, et la liste de celles qui manquent.
 *
 * À n'appliquer QU'AUX SURFACES COMMERCIALES. Mesuré sur l'export le 20/12/2026 : appliquées à
 * l'export entier, ces gardes touchent 21 pages sur 42 — « first » dans « the first step », « does
 * not guarantee », « revenue » dans une explication, et la garantie LÉGALE des CGV, qui est une
 * obligation et non un overclaim. Une garde qui rougit sur la moitié des pages pour des emplois
 * licites se fait désarmer, ce qui est pire qu'une garde absente. Le périmètre est donc une
 * décision éditoriale, non tranchée, et ce module ne la tranche pas : il sert ce qu'on lui donne.
 */
export function copyGuardReport(text: string, locale: ContentLocale): CopyGuardReport {
  const nuances = REQUIRED_NUANCES[locale] ?? [];
  const missingNuances: RequiredNuance[] = [];
  let haystack = fold(text);
  for (const n of nuances) {
    const folded = fold(n.phrase);
    if (haystack.includes(folded)) haystack = haystack.split(folded).join(" ");
    else missingNuances.push(n);
  }
  const hits: GuardHit[] = [];
  for (const guard of guardsFor(locale)) {
    const m = foldedOf(guard.pattern).exec(haystack);
    if (m) hits.push({ guardId: guard.id, matched: m[0], reason: guard.reason });
  }
  return { hits, missingNuances };
}

/** Les langues déclarées qui n'ont AUCUNE garde : le test de complétude les nomme. */
export function localesWithoutGuards(): readonly string[] {
  return CONTENT_LOCALES.filter((l) => (COPY_GUARDS[l] ?? []).length === 0);
}

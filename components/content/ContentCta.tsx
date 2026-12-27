import { getCtaVariant, type CtaVariantId } from "@/lib/conversion/cta-registry";
import type { ContentLocale } from "@/lib/i18n/locales";

type ContentCtaProps = {
  /**
   * Variante RÉSOLUE (`doc.ctaResolution.resolvedVariant`), jamais la variante brute du
   * frontmatter. `null` = le gate a décidé qu'aucun CTA n'est autorisé.
   */
  variant: CtaVariantId | null;
  contentId: string;
  position: "inline" | "end";
  /**
   * La langue de la PAGE qui porte ce bloc — OBLIGATOIRE, et sans valeur par défaut.
   *
   * Une valeur par défaut ferait servir l'anglais à toute page qui oublierait de la passer, et
   * cet oubli ne se verrait nulle part : ni au typecheck, ni au build, ni dans un banc. C'est
   * exactement le défaut que ce lot ferme. En la rendant obligatoire, une page nouvelle ne peut
   * pas servir un bloc commercial dans une langue qui n'est pas la sienne — le compilateur le
   * refuse avant qu'un visiteur ne le lise.
   */
  locale: ContentLocale;
};

// Primitive de conversion — RENDU SEUL.
//
// Le contenu choisit une intention, le gate décide si elle est autorisée, ce composant ne fait que
// rendre la décision. Il ne rappelle donc PAS le resolver, et ne contient aucune logique de
// capacité, de contentType ou de claims : il n'existe ici aucune règle à contourner en réemployant
// le composant sur une autre route ou dans un autre template.
//
// Jamais de bouton grisé, jamais de « coming soon », jamais de lien mort : `null` ne rend rien.
/**
 * LA LANGUE DES DESTINATIONS DE CTA, par route servie.
 *
 * Le registre des variantes porte une `destination`, pas sa langue. Elle est pourtant fixée par le
 * groupe de routes : `/request-measurement` est sous `app/(en)/` et son export sert `lang="en"`.
 *
 * Une destination absente de cette table ne reçoit AUCUN marqueur : on ne devine pas la langue
 * d'une page qu'on n'a pas établie. `tests/langue-des-liens.test.ts` rougit si une destination
 * servie dans une autre langue y manque — c'est lui qui force le passage ici.
 */
const LOCALE_DES_DESTINATIONS: Readonly<Record<string, ContentLocale>> = {
  "/request-measurement": "en",
};

export function ContentCta({ variant, contentId, position, locale }: ContentCtaProps) {
  if (variant === null) return null;

  const definition = getCtaVariant(variant);
  if (!definition) return null;

  // Dernière ligne de défense du contrat du composant : il ne rend QUE ce qui a été résolu. Tant
  // que la variante n'est pas `approved`, aucun rendu — même si un appelant lui passait par erreur
  // la variante brute du frontmatter au lieu de `resolvedVariant`.
  //
  // Ce n'est pas un gate parallèle : aucune logique de capacité, de contentType ni de claims ici.
  // C'est le statut de la variante elle-même, et il est devenu nécessaire dès lors qu'un CTA porte
  // une destination réelle — l'absence de destination ne fait plus filet de sécurité.
  if (definition.status !== "approved" || definition.destination === null) return null;

  return (
    <aside
      className="content-cta"
      data-content-id={contentId}
      data-cta-position={position}
      data-cta-variant={definition.id}
      data-cta-version={definition.version}
    >
      <p className="content-cta__title">{definition.title[locale]}</p>
      <p className="content-cta__body">{definition.body[locale]}</p>
      {/* LA LANGUE DE LA DESTINATION, quand elle diffère de celle du document.
          `/request-measurement` vit dans `app/(en)/` et sert `lang="en"` ; ce bloc est rendu aussi
          sur l'accueil FRANÇAIS, sous un libellé français. Sans déclaration, le lien héritait du
          `lang="fr"` du document et menait à une page anglaise : il annonçait une langue fausse.
          `LOCALE_DES_DESTINATIONS` nomme le fait au lieu de le supposer. */}
      <a
        className="content-cta__action"
        {...(LOCALE_DES_DESTINATIONS[definition.destination] !== undefined &&
        LOCALE_DES_DESTINATIONS[definition.destination] !== locale
          ? { lang: LOCALE_DES_DESTINATIONS[definition.destination] }
          : {})}
        href={definition.destination}
      >
        {definition.primaryLabel[locale]}
      </a>
      {definition.disclaimer ? (
        <p className="content-cta__disclaimer">{definition.disclaimer[locale]}</p>
      ) : null}
    </aside>
  );
}

export default ContentCta;

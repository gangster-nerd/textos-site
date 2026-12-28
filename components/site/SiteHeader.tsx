import Link from "next/link";

import { PRODUCT_SIGN_IN_LABEL } from "@/lib/conversion/product-entry";
import { accueilDeLaLocale } from "@/lib/i18n/alternates";
import { destinationsPubliques } from "@/lib/i18n/destinations-publiques";
import { LAYOUT_STRINGS, labelLang } from "@/lib/i18n/layout-strings";
import { TARIFS_PAR_LOCALE } from "@/lib/i18n/tarifs-copy";
import type { ContentLocale } from "@/lib/i18n/locales";
import { productSignInForHeader } from "@/lib/conversion/product-entry-context";

/**
 * En-tête public. PAS un AppShell : aucun sélecteur de compte, aucune barre latérale, aucun état
 * connecté. Une marque, deux destinations, et rien d'autre.
 *
 * « Product » n'y figure pas. La page d'accueil EST la page produit — créer une entrée vers un
 * doublon, ou vers une page à écrire plus tard, gonflerait la navigation sans rien ajouter. On
 * n'ouvre un item que lorsqu'il a une destination qui existe et qui dit autre chose.
 *
 * « Sign in » n'apparaît que le jour où l'accès existe : même porte que l'entrée self-serve
 * (`productSignInForHeader`), jamais un « Log in » factice ni un « bientôt ».
 *
 * Pas de menu mobile repliable. Le motif écrit ici était un COMPTE DE LIENS — « quatre liens
 * courts tiennent sur une seule ligne à 375 px » — et ce compte change avec l'entrée Tarifs.
 * On ne s'appuie pas sur un motif chiffré sans le remesurer. MESURÉ dans un vrai navigateur,
 * sur l'export réel, le 20/12/2026 :
 *
 *   quatre liens (aujourd'hui)      375 px : UNE ligne, nav 267 px, aucun débordement
 *   cinq liens (avec « Sign in »)   375 px : DEUX lignes, nav 327 px, aucun débordement
 *                                   390 px et au-delà : une ligne
 *
 * Le cinquième lien n'existe pas encore — `productSignInForHeader()` refuse aujourd'hui par
 * `self_serve_not_published` — mais il apparaîtra le jour où le manifeste publiera le
 * libre-service, et c'est ce cas-là qu'il fallait mesurer, pas celui d'aujourd'hui. Il se replie
 * sur deux lignes par `flex-wrap`, déjà posé sur `.site-header__nav` et sur `.site-header__inner`.
 * Deux lignes lisibles valent mieux qu'un `<details>` : l'ouverture ajouterait de l'état, du
 * JavaScript et un piège de focus pour cacher ce qui tient déjà à l'écran.
 *
 * (Première rédaction de ce commentaire : « les libellés passent sur DEUX lignes », écrit AVANT
 * la mesure. Faux pour les quatre liens d'aujourd'hui. La mesure l'a corrigé avant la livraison,
 * et le chiffre est désormais celui qu'elle a rendu.)
 *
 * TARIFS — ajouté le 20/12/2026, décision de Marc : « accès produit / essai / tarifs sans URL
 * fournie manuellement par l'équipe ». Trois rapporteurs sur six avaient relevé que la seule
 * entrée vers les prix était au PIED de page. C'est la PREMIÈRE destination bilingue de
 * l'en-tête : `/tarifs` en français, `/pricing` en anglais. Son libellé est donc dans la langue
 * du document et n'est PAS marqué `lang`, contrairement à tous les autres items. Le couple
 * { route, libellé } vient de `TARIFS_PAR_LOCALE`, la même déclaration que le pied de page —
 * pas une recopie.
 *
 * LOCALE : l'en-tête suit la locale du document pour ce qu'il ÉCRIT lui-même (`aria-label`). Les
 * libellés de destination restent en anglais et sont marqués `lang="en"` hors document anglais —
 * les pages derrière eux sont anglaises, et un libellé traduit mentirait sur sa destination
 * (cf. `lib/i18n/layout-strings.ts`).
 */
export function SiteHeader({ locale }: { locale: ContentLocale }) {
  const signIn = productSignInForHeader(locale);
  // Toutes les destinations de l'en-tête sont des pages anglaises : le libellé est anglais.
  const foreign = labelLang("en", locale);
  return (
    <header className="site-header">
      <div className="site-header__inner">
        {/* LA MARQUE RENVOIE À L'ACCUEIL DE LA LANGUE LUE, et non à « / ».
            Elle liait `/` en dur : sur /en, /faq, /insights, /authors/… et /404 — toutes
            anglaises — le contrôle le plus évident de la page éjectait le lecteur vers l'accueil
            français. La paire `{ fr: "/", en: "/en" }` est déclarée depuis le 13/12 et portait
            déjà la réponse ; l'en-tête ne la lisait pas. */}
        <Link href={accueilDeLaLocale(locale)} className="site-header__mark">
          TextOS
        </Link>
        <nav className="site-header__nav" aria-label={LAYOUT_STRINGS[locale].mainNavLabel}>
          {/* Les quatre destinations viennent de `destinationsPubliques` depuis le 21/12 : elles
              étaient écrites en dur ici, et `/request-measurement` en avait besoin pour que sa
              porte sans compte mène quelque part (`ACQ10-05`). Les recopier là-bas aurait créé la
              seconde déclaration du même fait. L'en-tête rend exactement ce qu'il rendait. */}
          {destinationsPubliques(locale).map((d) => (
            <Link key={d.href} href={d.href} hrefLang={d.hrefLang}>
              {d.libelle}
            </Link>
          ))}
          {/* Le libellé de connexion est désormais dans la langue du document (`CTA`, 20/12) : il ne
              porte donc plus de `lang` étranger. La DESTINATION, elle, est le produit, dont la
              langue n'est pas celle du site — c'est `ACQ10-12`, et ce n'est pas tranché. Ce lot ne
              le préjuge pas : il met le libellé dans la langue de la page, rien de plus. */}
          {signIn.kind === "render" && (
            <a href={signIn.href} rel="noopener" data-cta-variant="product_sign_in" data-cta-position="header">
              {PRODUCT_SIGN_IN_LABEL[locale]}
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}

/**
 * COQUILLE RACINE DU SITE, paramétrée par la langue.
 *
 * POURQUOI ELLE EXISTE. `app/layout.tsx` était un layout racine UNIQUE qui déclarait
 * `<html lang="en">` en dur. En App Router, un layout racine ne reçoit PAS le chemin de la page, et
 * sans middleware — interdit par INV-1 (`output: "export"`) — il ne peut pas le deviner. Corriger
 * l'attribut `lang` exigeait donc de sortir `<html>` d'un layout unique : c'est le motif des
 * LAYOUTS RACINES MULTIPLES, un par groupe de routes de langue.
 *
 * Cette coquille porte tout ce qui est COMMUN à ces layouts, pour qu'ils ne divergent pas : les
 * polices, le lien d'évitement, l'en-tête et le pied. Seule la langue varie, et elle est explicite.
 *
 * Polices Geist : paquet npm `geist`, PAS `next/font/google` (amendement DESIGN-1, textos-v0
 * @ 2f86435). Les deux classes injectent `--font-geist-sans` / `--font-geist-mono` sur <html>, que
 * `app/globals.css` consomme via `--font-sans` / `--font-mono`. Polices AUTO-HÉBERGÉES : aucune
 * requête vers un tiers, condition de l'export statique et du refus de dépendance externe sur une
 * surface publique — contrainte à ne pas lever au premier script tiers qu'on voudra ajouter.
 */
import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { shellCopy } from "@/lib/i18n/shell";
import type { SiteLocale } from "@/lib/i18n/locales";
import { siteConfig } from "@/lib/config/site";

/**
 * Métadonnées de la racine du document, DANS la langue servie. Avant ce module, le titre, la
 * description et l'Open Graph étaient en anglais pour la page française servie à `/`.
 *
 * Origine provisoire : pas de `canonical` ni d'`og:url` absolu quand l'indexation n'est pas ouverte.
 * Une valeur inconnue se déclare ABSENTE, jamais par une valeur fausse (localhost, ou une URL qui
 * rend 404) — règle conservée telle quelle de l'ancien layout.
 */
export function rootMetadata(locale: SiteLocale): Metadata {
  const copy = shellCopy(locale);
  return {
    metadataBase: new URL(siteConfig.origin),
    robots: siteConfig.allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
    title: { default: copy.title, template: copy.titleTemplate },
    description: copy.description,
    ...(siteConfig.allowIndexing ? { alternates: { canonical: locale === "fr" ? "/" : `/${locale}` } } : {}),
    openGraph: {
      type: "website",
      siteName: "TextOS",
      locale,
      ...(siteConfig.allowIndexing ? { url: siteConfig.origin } : {}),
      title: copy.title,
      description: copy.ogDescription,
    },
  };
}

export function RootShell({
  locale,
  children,
}: {
  readonly locale: SiteLocale;
  readonly children: React.ReactNode;
}) {
  const copy = shellCopy(locale);
  return (
    <html lang={locale} className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        {/* Lien d'évitement : premier élément focusable, il permet d'atteindre le contenu sans
            traverser la navigation au clavier. Visible seulement au focus. Son texte est DANS la
            langue de la page — avant ce module, un lecteur d'écran francophone entendait « Skip to
            content » sur une page française. */}
        <a href="#content" className="skip-link">
          {copy.skipToContent}
        </a>
        <SiteHeader />
        <div id="content">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}

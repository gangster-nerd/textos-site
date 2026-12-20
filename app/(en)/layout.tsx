import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { SiteDocument } from "@/components/site/SiteDocument";
import { rootMetadata } from "@/lib/config/root-metadata";
import "../globals.css";

export const metadata: Metadata = rootMetadata("en");

/**
 * Racine documentaire ANGLAISE. Sert toutes les autres pages publiées — `/en`, `/faq`, `/insights`,
 * `/methodology`, `/privacy`, `/request-measurement`, `/authors`, et la page 404.
 *
 * `/reference-preview` figurait dans cette liste jusqu'au 20/12/2026. La route servait les trois
 * fixtures de conformité SURFACE_PASS comme pages publiques ; Marc a décidé qu'elles ne sont
 * plus exportées, et `tests/fixtures-hors-export.test.ts` le tient.
 *
 * `(en)` est un groupe de routes : il n'apparaît dans AUCUNE URL. Les pages gardent
 * exactement l'adresse qu'elles avaient au SHA 6c3add64 — ce lot ne change pas une seule URL
 * publique, donc aucune décision SEO n'y est prise.
 *
 * Deux racines documentaires imposent de retirer `app/layout.tsx` : Next.js interdit un layout
 * racine au-dessus d'une autre racine, sinon le document porterait deux `<html>` imbriqués.
 *
 * Geist — paquet npm `geist`, PAS `next/font/google` (amendement DESIGN-1 du produit, repris ici
 * comme partie du contrat visuel : textos-v0 @ 2f86435, design/principles.md).
 *
 * Les deux classes injectent `--font-geist-sans` / `--font-geist-mono` sur <html>. `app/globals.css`
 * les consomme via `--font-sans` / `--font-mono` — résolution à l'usage, indépendante de l'ordre de
 * déclaration. Polices AUTO-HÉBERGÉES : aucune requête vers un tiers, ce qui est une condition de
 * l'export statique et du refus de dépendance externe sur une surface publique.
 */
export default function EnglishRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteDocument locale="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      {children}
    </SiteDocument>
  );
}

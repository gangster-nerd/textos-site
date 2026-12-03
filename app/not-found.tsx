import Link from "next/link";
import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

import { SiteDocument } from "@/components/site/SiteDocument";
import { openGraphLocale } from "@/lib/config/root-metadata";
import { DEFAULT_CONTENT_LOCALE } from "@/lib/i18n/locales";

/**
 * La langue du 404 global : celle par défaut du site, dérivée de la mesure du corpus publié
 * (`DEFAULT_CONTENT_LOCALE`). Une seule constante pour le document rendu ET sa métadonnée.
 */
const NOT_FOUND_LOCALE = DEFAULT_CONTENT_LOCALE;
import "./globals.css";

// Page d'erreur statique — `output: "export"` (INV-1) exige que même l'état d'erreur se rende
// sans appel runtime. Pas de message inventé, une seule destination : revenir au contenu réel.
//
// POURQUOI ELLE REND SON PROPRE DOCUMENT : depuis que chaque locale a sa racine documentaire
// (`app/(fr)/layout.tsx`, `app/(en)/layout.tsx`), il n'y a plus de `app/layout.tsx` au-dessus
// d'elle — Next.js l'interdit quand il existe plusieurs racines. Le 404 global n'est donc enveloppé
// par AUCUN layout : il doit émettre `<html>` lui-même.
//
// C'est une régression mesurée, pas une précaution théorique : placée dans `app/(en)/`, cette page
// cessait d'être le 404 global et `out/404.html` retombait sur le 404 interne de Next — « 404 This
// page could not be found. », SANS attribut `lang`, donc moins bon que l'état d'origine. Le test
// `tests/html-lang.test.tsx` vérifie désormais `out/404.html` pour cette raison précise.
export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
  // Le 404 global vit HORS de tout groupe de locale : aucun layout racine ne lui donne son
  // `og:locale`, et il sortait donc sans. Il porte la locale par défaut du site — la même que
  // celle qu'il rend, et une seule source pour les deux.
  openGraph: { locale: openGraphLocale(NOT_FOUND_LOCALE) },
};

export default function NotFound() {
  return (
    <SiteDocument locale={NOT_FOUND_LOCALE} className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <main>
        <h1>Page not found</h1>
        <p>The page you requested does not exist.</p>
        <p>
          <Link href="/">Return to the homepage</Link>, browse{" "}
          <Link href="/insights">Insights</Link>, or read the{" "}
          <Link href="/faq">FAQ</Link>.
        </p>
      </main>
    </SiteDocument>
  );
}

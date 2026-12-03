import Link from "next/link";
import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

import { SiteDocument } from "@/components/site/SiteDocument";
import { rootMetadata } from "@/lib/config/root-metadata";
import { DEFAULT_CONTENT_LOCALE } from "@/lib/i18n/locales";
import "./globals.css";

/**
 * La langue du 404 global : celle par défaut du site, dérivée de la mesure du corpus publié
 * (`DEFAULT_CONTENT_LOCALE`). Une seule constante pour le document rendu ET sa métadonnée.
 */
const NOT_FOUND_LOCALE = DEFAULT_CONTENT_LOCALE;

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
// Les métadonnées de la racine sont REPRISES, puis spécialisées.
//
// Sans ce `...`, cette page perdait silencieusement ce que `app/layout.tsx` lui donnait avant la
// restructuration — mesuré en comparant l'export de production à celui de la branche :
//
//   <title>          « Page not found | TextOS »  →  « Page not found »     (suffixe perdu)
//   og:description   présente                     →  ABSENTE
//
// Le 404 global vit hors de tout groupe de locale : AUCUN layout racine ne le couvre, donc rien
// ne lui transmet ni le gabarit de titre, ni `og:description`, ni `og:locale`. C'est le même angle
// mort que celui qui lui faisait perdre son `<html lang>`, sur d'autres propriétés — et je ne l'ai
// vu qu'en comparant les deux exports, pas en relisant le fichier.
//
// `title` porte le suffixe EN TOUTES LETTRES : `title.template` ne s'applique qu'aux segments
// ENFANTS d'un layout, et cette page n'a pas de parent. Le gabarit ne peut donc pas la servir.
export const metadata: Metadata = {
  ...rootMetadata(NOT_FOUND_LOCALE),
  title: "Page not found | TextOS",
  robots: { index: false, follow: false },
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

/**
 * Page « non trouvée » GLOBALE — elle porte sa PROPRE coquille, et c'est obligatoire.
 *
 * Avec des layouts racines multiples (un par langue, cf. `app/(fr)/layout.tsx`), aucun layout
 * n'enveloppe la page non trouvée globale : l'App Router ne sait pas à quelle langue rattacher une
 * URL qui ne correspond à aucune route. Mesuré avant ce fichier : `out/404.html` et les neuf pages
 * `insights/topic/*` — qui appellent `notFound()` faute de contenu publié — sortaient avec un
 * `<html>` SANS attribut `lang`.
 *
 * C'était une régression introduite par le passage aux layouts racines multiples : ces dix pages
 * portaient `lang="en"` avant, valeur fausse pour des pages françaises, mais présente. Elles
 * portent désormais la langue par défaut, qui est celle de la racine du site.
 */
import type { Metadata } from "next";

import { NotFoundMain } from "@/components/site/NotFoundMain";
import { RootShell } from "@/components/site/RootShell";
import { DEFAULT_SITE_LOCALE } from "@/lib/i18n/locales";
import { shellCopy } from "@/lib/i18n/shell";
import "./globals.css";

export const metadata: Metadata = {
  title: shellCopy(DEFAULT_SITE_LOCALE).notFound.title,
  robots: { index: false, follow: false },
};

export default function GlobalNotFound() {
  return (
    <RootShell locale={DEFAULT_SITE_LOCALE}>
      <NotFoundMain locale={DEFAULT_SITE_LOCALE} />
    </RootShell>
  );
}

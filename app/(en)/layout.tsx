/**
 * LAYOUT RACINE ANGLAIS — préfixe `/en`, comme toute langue autre que le français.
 *
 * Même mécanisme que `(fr)` : le groupe de routes n'apparaît pas dans l'URL, et c'est lui qui
 * autorise un second layout racine, donc un `<html lang>` propre à cette langue. Avant ce
 * changement, `app/layout.tsx` déclarait `lang="en"` pour tout le site — juste ici par hasard, faux
 * partout ailleurs.
 */
import type { Metadata } from "next";

import { RootShell, rootMetadata } from "@/components/site/RootShell";
import "../globals.css";

export const metadata: Metadata = rootMetadata("en");

export default function EnglishRootLayout({ children }: { children: React.ReactNode }) {
  return <RootShell locale="en">{children}</RootShell>;
}

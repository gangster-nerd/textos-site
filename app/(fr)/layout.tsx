/**
 * LAYOUT RACINE FRANÇAIS — le français reste à la RACINE, sans préfixe de langue.
 *
 * Décision d'URL, et c'est la plus lourde de ce chantier : préfixer toutes les langues
 * (`/fr/…`, `/en/…`) changerait CHAQUE URL française déjà indexée, et `output: "export"` n'émet
 * aucune redirection 301 — il faudrait les poser chez l'hébergeur. Pour un site dont la raison
 * d'être est d'être trouvé, c'est un risque, pas un détail. Le français garde donc `/`, les autres
 * langues sont préfixées : zéro URL cassée.
 *
 * Le groupe de routes `(fr)` n'apparaît PAS dans l'URL. C'est lui qui permet un layout racine par
 * langue — l'App Router n'en autorise plusieurs qu'à cette condition, et `app/layout.tsx` a donc
 * été retiré. Conséquence assumée : passer du français à l'anglais recharge la page, ce qui est
 * sans effet sur un site statique dont le lien entre versions est déjà un lien ordinaire.
 */
import type { Metadata } from "next";

import { RootShell, rootMetadata } from "@/components/site/RootShell";
import "../globals.css";

export const metadata: Metadata = rootMetadata("fr");

export default function FrenchRootLayout({ children }: { children: React.ReactNode }) {
  return <RootShell locale="fr">{children}</RootShell>;
}

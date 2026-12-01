/**
 * Corps de la page « non trouvée », DANS la langue de la page.
 *
 * Page d'erreur STATIQUE : `output: "export"` (INV-1) exige que même l'état d'erreur se rende sans
 * appel runtime. Aucun message inventé, et une seule intention — ramener vers du contenu réel.
 */
import Link from "next/link";

import { shellCopy } from "@/lib/i18n/shell";
import type { SiteLocale } from "@/lib/i18n/locales";

export function NotFoundMain({ locale }: { readonly locale: SiteLocale }) {
  const copy = shellCopy(locale).notFound;
  const home = locale === "fr" ? "/" : `/${locale}`;
  return (
    <main>
      <h1>{copy.heading}</h1>
      <p>{copy.body}</p>
      <p>
        <Link href={home}>{copy.backHome}</Link>, <Link href="/insights">{copy.browse}</Link>{" "}
        <Link href="/faq">{copy.orRead}</Link>.
      </p>
    </main>
  );
}

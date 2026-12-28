// LA VERSION SE LIT, ELLE NE SE CHERCHE PAS DANS LE CODE SOURCE — `VERSION`, `REV`.
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SiteFooter } from "@/components/site/SiteFooter";
import { revisionDepuisSha } from "@/lib/config/version-opaque";
import { CONTENT_LOCALES } from "@/lib/i18n/locales";

const SHA = "ec5f288c373c94eac99b44f3f155f95c448b980a";
const texte = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

describe.each(CONTENT_LOCALES)("version au pied de page (%s)", (locale) => {
  afterEach(() => vi.unstubAllEnvs());
  it("est écrite en toutes lettres, identique à l'attribut, sans le SHA", () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", SHA);
    const html = renderToStaticMarkup(<SiteFooter locale={locale} />);
    const id = revisionDepuisSha(SHA);
    expect(html).toContain(`data-served-revision="${id}"`);
    expect(texte(html)).toContain(`${locale === "fr" ? "Version du site :" : "Site version:"} ${id}`);
    expect(html).not.toContain(SHA);
  });
  it("ne dit rien quand la version n'est pas connue", () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "");
    expect(renderToStaticMarkup(<SiteFooter locale={locale} />)).not.toContain("data-version-lisible");
  });
});

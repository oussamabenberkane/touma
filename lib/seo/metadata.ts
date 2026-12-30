import type { Metadata } from "next";
import { getSiteContent } from "@/lib/content";
import { format, getDictionary } from "@/lib/i18n";
import { defaultLocale, locales, type Locale } from "@/lib/i18n/config";
import { siteConfig } from "@/lib/site";

const openGraphLocale: Record<Locale, string> = { fr: "fr_FR", en: "en_GB" };

/** Title, description, hreflang and indexing for one page in one language. */
export async function pageMetadata(locale: Locale, path: "" | "/cv"): Promise<Metadata> {
  const { player, copy } = await getSiteContent(locale);
  const t = getDictionary(locale);
  const title = format(path === "/cv" ? t.meta.cvTitle : t.meta.title, { name: player.name });
  const url = `/${locale}${path}`;

  return {
    metadataBase: new URL(siteConfig.url),
    title,
    description: copy.seoDescription,
    alternates: {
      canonical: url,
      languages: {
        ...Object.fromEntries(locales.map((code) => [code, `/${code}${path}`])),
        "x-default": path === "" ? "/" : `/${defaultLocale}${path}`,
      },
    },
    openGraph: {
      type: "profile",
      siteName: player.name,
      title,
      description: copy.seoDescription,
      url,
      locale: openGraphLocale[locale],
      alternateLocale: locales.filter((code) => code !== locale).map((code) => openGraphLocale[code]),
    },
    twitter: { card: "summary_large_image", title, description: copy.seoDescription },
    robots: siteConfig.published ? undefined : { index: false, follow: false },
  };
}

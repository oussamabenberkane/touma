import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n";
import type { SiteContent } from "@/lib/content/types";
import { absoluteUrl } from "@/lib/site";

/** Structured data. A fact that is still `null` is left out, never guessed. */
export function personJsonLd(content: SiteContent, t: Dictionary, locale: Locale) {
  const { player, copy, media } = content;
  const url = absoluteUrl(`/${locale}`);
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url,
    inLanguage: locale,
    mainEntity: {
      "@type": "Person",
      "@id": `${absoluteUrl("/")}#player`,
      name: player.name,
      url,
      jobTitle: t.meta.jobTitle,
      description: copy.seoDescription,
      ...(player.heightCm === null
        ? {}
        : { height: { "@type": "QuantitativeValue", value: player.heightCm, unitCode: "CMT" } }),
      ...(player.nationalityCode === null
        ? {}
        : {
            nationality: {
              "@type": "Country",
              name: new Intl.DisplayNames(locale, { type: "region" }).of(player.nationalityCode),
            },
          }),
      ...(player.languages === null ? {} : { knowsLanguage: player.languages }),
      ...(media.hero === null ? {} : { image: absoluteUrl(media.hero.src) }),
    },
  };
}

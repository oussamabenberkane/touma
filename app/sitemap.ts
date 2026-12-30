import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n/config";
import { absoluteUrl, siteConfig } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteConfig.published) return [];
  return ["", "/cv"].flatMap((path) =>
    locales.map((locale) => ({
      url: absoluteUrl(`/${locale}${path}`),
      alternates: {
        languages: Object.fromEntries(locales.map((code) => [code, absoluteUrl(`/${code}${path}`)])),
      },
    })),
  );
}

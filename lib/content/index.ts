import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { isDatabaseConfigured } from "@/lib/db";
import type { Locale } from "@/lib/i18n/config";
import { toSiteContent } from "./sections";
import { getSeedContent } from "./seed";
import { CONTENT_TAG, readMedia, readSections } from "./store";
import type { SiteContent } from "./types";

/** Kept until the admin saves something: every save expires `CONTENT_TAG`. */
async function loadStoredContent(locale: Locale): Promise<SiteContent> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("max");
  const [sections, media] = await Promise.all([readSections(), readMedia()]);
  return toSiteContent(sections, media, locale);
}

/**
 * The only way pages read player facts, media, career, references and editable
 * copy. Without a database it answers from the seed.
 */
export const getSiteContent = cache(
  async (locale: Locale): Promise<SiteContent> =>
    isDatabaseConfigured() ? loadStoredContent(locale) : getSeedContent(locale),
);

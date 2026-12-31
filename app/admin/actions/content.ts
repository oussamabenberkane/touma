"use server";

import { updateTag } from "next/cache";
import { asAdmin } from "@/lib/admin/guard";
import { failure, type ActionResult } from "@/lib/admin/result";
import { fieldErrors, sectionSchemas } from "@/lib/content/schemas";
import type { SectionKey, StoredSections } from "@/lib/content/sections";
import { CONTENT_TAG, writeSection } from "@/lib/content/store";

/** Checks one part of the site, saves it and refreshes the public pages. */
export async function saveSection<K extends SectionKey>(
  key: K, draft: unknown, version: number,
): Promise<ActionResult<{ data: StoredSections[K]; version: number }>> {
  return asAdmin(async (admin) => {
    if (!Object.hasOwn(sectionSchemas, key) || !Number.isInteger(version) || version < 0) {
      return failure("Cette partie du site n’existe pas.");
    }
    const parsed = sectionSchemas[key].safeParse(draft);
    if (!parsed.success) {
      const errors = fieldErrors(parsed.error);
      const count = Object.keys(errors).length;
      return failure(
        count === 1 ? "Rien n’est enregistré : un champ est à corriger." : `Rien n’est enregistré : ${count} champs sont à corriger.`,
        errors,
      );
    }
    const data = parsed.data as StoredSections[K];
    if (!(await writeSection(key, data, version, admin.email))) {
      return failure("Cette page a été modifiée sur un autre appareil. Copie ton texte si besoin, puis recharge la page.");
    }
    updateTag(CONTENT_TAG);
    return { ok: true, data, version: version + 1 };
  });
}

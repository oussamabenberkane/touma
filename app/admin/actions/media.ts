"use server";

import { randomUUID } from "node:crypto";
import { updateTag } from "next/cache";
import { z } from "zod";
import { asAdmin } from "@/lib/admin/guard";
import { failure, type ActionResult } from "@/lib/admin/result";
import { altSchema, fieldErrors } from "@/lib/content/schemas";
import { CONTENT_TAG } from "@/lib/content/store";
import { query, transaction } from "@/lib/db";
import { isStorageConfigured } from "@/lib/media/config";
import { toEmbedUrl } from "@/lib/media/embed";
import { checkUploadedFile, deleteFile } from "@/lib/media/server";

const gone = "Cet élément n’existe plus. Recharge la page.";
const isId = (value: unknown): value is string => z.uuid().safeParse(value).success;
const describe = "Décris l’image ou la vidéo en français et en anglais.";

const insert = `
  insert into media (id, kind, source, url, width, height, alt_fr, alt_en, position)
  values ($1, $2, $3, $4, $5, $6, $7, $8, (select coalesce(max(position), 0) + 1 from media))
  on conflict (id) do nothing`;

/** Adds a file that the browser has just sent to our store. */
export async function addFile(url: string, alt: unknown): Promise<ActionResult> {
  return asAdmin(async () => {
    if (!isStorageConfigured()) return failure("L’espace photos n’est pas encore relié.");
    const text = altSchema.safeParse(alt);
    if (!text.success) return failure(describe, fieldErrors(text.error));
    const file = await checkUploadedFile(String(url));
    if (!file.ok) return failure(file.message);
    await query(insert, [file.id, file.kind, "file", file.url, file.width, file.height, text.data.fr, text.data.en]);
    updateTag(CONTENT_TAG);
    return { ok: true };
  });
}

export async function addVideoLink(link: string, alt: unknown): Promise<ActionResult> {
  return asAdmin(async () => {
    const text = altSchema.safeParse(alt);
    const url = toEmbedUrl(String(link));
    if (!url || !text.success) {
      return failure("Vérifie les champs indiqués.", {
        ...(url ? {} : { link: "Colle le lien d’une vidéo YouTube ou Vimeo." }),
        ...(text.success ? {} : fieldErrors(text.error)),
      });
    }
    await query(insert, [randomUUID(), "video", "embed", url, null, null, text.data.fr, text.data.en]);
    updateTag(CONTENT_TAG);
    return { ok: true };
  });
}

export async function saveAlt(id: string, alt: unknown): Promise<ActionResult> {
  return asAdmin(async () => {
    const text = altSchema.safeParse(alt);
    if (!text.success) return failure(describe, fieldErrors(text.error));
    if (!isId(id)) return failure(gone);
    const rows = await query("update media set alt_fr = $2, alt_en = $3 where id = $1 returning id", [id, text.data.fr, text.data.en]);
    if (!rows.length) return failure(gone);
    updateTag(CONTENT_TAG);
    return { ok: true };
  });
}

export async function setHidden(id: string, hidden: boolean): Promise<ActionResult> {
  return asAdmin(async () => {
    if (!isId(id) || typeof hidden !== "boolean") return failure(gone);
    const rows = await query("update media set hidden = $2 where id = $1 returning id", [id, hidden]);
    if (!rows.length) return failure(gone);
    updateTag(CONTENT_TAG);
    return { ok: true };
  });
}

/** `null` gives the opening its animation back. The old photo returns to the gallery. */
export async function setHero(id: string | null): Promise<ActionResult> {
  return asAdmin(async () => {
    if (id !== null && !isId(id)) return failure(gone);
    const done = await transaction(async (client) => {
      await client.query("update media set hero = false where hero");
      if (id === null) return true;
      const { rowCount } = await client.query(
        "update media set hero = true, hidden = false where id = $1 and kind = 'photo'", [id],
      );
      return rowCount === 1;
    });
    updateTag(CONTENT_TAG);
    return done ? { ok: true } : failure(gone);
  });
}

/** `ids` is the whole new order of one list. */
export async function reorder(ids: string[]): Promise<ActionResult> {
  return asAdmin(async () => {
    if (!Array.isArray(ids) || ids.length > 500 || !ids.every(isId)) return failure(gone);
    await query(
      `update media set position = list.place
       from unnest($1::uuid[]) with ordinality as list (id, place) where media.id = list.id`,
      [ids],
    );
    updateTag(CONTENT_TAG);
    return { ok: true };
  });
}

export async function deleteMedia(id: string): Promise<ActionResult> {
  return asAdmin(async () => {
    if (!isId(id)) return failure(gone);
    const [item] = await query<{ url: string; source: string }>("select url, source from media where id = $1", [id]);
    if (item) {
      // The file first: if that fails, the entry stays and can be deleted again.
      if (item.source === "file") await deleteFile(item.url);
      await query("delete from media where id = $1", [id]);
      updateTag(CONTENT_TAG);
    }
    return { ok: true };
  });
}

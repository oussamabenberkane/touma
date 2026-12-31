import "server-only";
import { query } from "@/lib/db";
import { seedSections, type SectionKey, type StoredMedia, type StoredSections } from "./sections";

/** Every public page depends on this one tag, so a save refreshes them all. */
export const CONTENT_TAG = "site-content";

export interface SectionRecord<K extends SectionKey> {
  data: StoredSections[K];
  /** 0 while the part still comes from the seed. */
  version: number;
}

export async function readSection<K extends SectionKey>(key: K): Promise<SectionRecord<K>> {
  const [row] = await query<SectionRecord<K>>("select data, version from content_sections where key = $1", [key]);
  return row ?? { data: seedSections()[key], version: 0 };
}

export async function readSections(): Promise<StoredSections> {
  const rows = await query<{ key: SectionKey; data: unknown }>("select key, data from content_sections");
  return { ...seedSections(), ...Object.fromEntries(rows.map((row) => [row.key, row.data])) };
}

/** False when someone else saved this part in the meantime. */
export async function writeSection<K extends SectionKey>(
  key: K, data: StoredSections[K], version: number, author: string,
): Promise<boolean> {
  const rows = await query(
    version === 0
      ? `insert into content_sections (key, data, updated_by) values ($1, $2, $3)
         on conflict (key) do nothing returning version`
      : `update content_sections set data = $2, updated_by = $3, version = version + 1, updated_at = now()
         where key = $1 and version = $4 returning version`,
    version === 0 ? [key, JSON.stringify(data), author] : [key, JSON.stringify(data), author, version],
  );
  return rows.length === 1;
}

export async function readMedia(): Promise<StoredMedia[]> {
  return query<StoredMedia>(
    `select id, kind, source, url, width, height, hero, hidden,
            json_build_object('fr', alt_fr, 'en', alt_en) as alt
     from media order by position, created_at`,
  );
}

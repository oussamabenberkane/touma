import "server-only";
import { requireAdmin } from "@/lib/auth";
import type { SectionKey } from "@/lib/content/sections";
import { readMedia, readSection, readSections } from "@/lib/content/store";
import { query } from "@/lib/db";

/** Everything the admin pages read. Each function checks the session itself. */

export async function getSection<K extends SectionKey>(key: K) {
  await requireAdmin();
  return readSection(key);
}

export async function getOverview() {
  const admin = await requireAdmin();
  const [sections, media, unread, suspects] = await Promise.all([
    readSections(), readMedia(), countUnread(), countUnread(true),
  ]);
  return { admin, sections, media, unread, suspects };
}

export async function getMedia() {
  await requireAdmin();
  return readMedia();
}

export interface ClubMessage {
  id: string;
  name: string;
  club: string | null;
  email: string;
  body: string;
  locale: string;
  status: "new" | "read" | "done";
  suspect: boolean;
  /** ISO date. */
  createdAt: string;
}

const PAGE = 200;

/** The most recent messages. `more` is true when older ones exist. */
export async function getMessages(): Promise<{ messages: ClubMessage[]; more: boolean }> {
  await requireAdmin();
  const rows = await query<Omit<ClubMessage, "createdAt"> & { createdAt: Date }>(
    `select id, name, club, email, body, locale, status, suspect, created_at as "createdAt"
     from messages order by (status = 'done'), created_at desc limit $1`,
    [PAGE + 1],
  );
  return {
    messages: rows.slice(0, PAGE).map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
    more: rows.length > PAGE,
  };
}

async function countUnread(suspect = false): Promise<number> {
  const [row] = await query<{ count: number }>(
    "select count(*)::int as count from messages where status = 'new' and suspect = $1", [suspect],
  );
  return row.count;
}

export async function getUnreadCount(): Promise<number> {
  await requireAdmin();
  return countUnread();
}

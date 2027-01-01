import "server-only";
import { requireAdmin } from "@/lib/auth";
import type { SectionKey } from "@/lib/content/sections";
import { readMedia, readSection, readSections } from "@/lib/content/store";
import { query } from "@/lib/db";
import { VISIT_TIME_ZONE } from "@/lib/visits";
import {
  messageMonths, periodBounds, summarizeVisits, today,
  type DayRow, type MessageSummary, type Period, type PlaceRow, type VisitSummary,
} from "./dashboard";

/** Everything the admin pages read. Each function checks the session itself. */

export async function getSection<K extends SectionKey>(key: K) {
  await requireAdmin();
  return readSection(key);
}

export async function getOverview(period: Period) {
  const admin = await requireAdmin();
  const [sections, media, messages, visits] = await Promise.all([
    readSections(), readMedia(), summarizeMessages(), readVisits(period),
  ]);
  return { admin, sections, media, messages, visits };
}

async function summarizeMessages(): Promise<MessageSummary> {
  const [[counts], months, waiting] = await Promise.all([
    query<Pick<MessageSummary, "unread" | "read" | "done" | "suspects">>(
      `select count(*) filter (where status = 'new' and not suspect)::int as unread,
              count(*) filter (where status = 'read' and not suspect)::int as read,
              count(*) filter (where status = 'done' and not suspect)::int as done,
              count(*) filter (where status = 'new' and suspect)::int as suspects
       from messages`,
    ),
    query<{ month: string; count: number }>(
      `select to_char(created_at at time zone $1, 'YYYY-MM') as month, count(*)::int as count
       from messages where not suspect and created_at > now() - interval '7 months' group by 1`,
      [VISIT_TIME_ZONE],
    ),
    query<{ id: string; from: string; createdAt: Date }>(
      `select id, coalesce(club, name) as "from", created_at as "createdAt"
       from messages where status <> 'done' and not suspect order by created_at limit 3`,
    ),
  ]);
  return {
    ...counts,
    months: messageMonths(today(), months),
    waiting: waiting.map(({ createdAt, ...message }) => ({ ...message, date: today(createdAt) })),
  };
}

/** Null until `npm run db:setup` has created the table. */
async function readVisits(period: Period): Promise<VisitSummary | null> {
  const now = today();
  const { from, before } = periodBounds(period, now);
  try {
    const [[first], days, places] = await Promise.all([
      query<{ since: string | null }>("select min(day)::text as since from visit_counts"),
      query<DayRow>(
        `select day::text, event, sum(count)::int as count from visit_counts
         where day between $1 and $2 group by day, event`,
        [before, now],
      ),
      query<PlaceRow>(
        `select country, locale, sum(count)::int as count from visit_counts
         where event = 'visit' and day between $1 and $2 group by country, locale`,
        [from, now],
      ),
    ]);
    return summarizeVisits(period, now, first.since, days, places);
  } catch (error) {
    if ((error as { code?: string }).code === "42P01") return null;
    throw error;
  }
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

import { getSessionCookie } from "better-auth/cookies";
import { z } from "zod";
import { isDatabaseConfigured, query } from "@/lib/db";
import { locales } from "@/lib/i18n/config";
import { VISIT_TIME_ZONE, visitEvents } from "@/lib/visits";

const schema = z.object({ events: z.array(z.enum(visitEvents)).min(1).max(visitEvents.length), locale: z.enum(locales) });
/** Cubot is a phone brand. */
const automatic = /(?<!cu)bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit/i;
/** Most a single total can reach in a day, so nobody can inflate it without end. */
const MAX_PER_DAY = 5000;

/**
 * Adds one to today's totals. Local and preview copies share the online database,
 * so only the real site counts. Devices signed in to the admin are left out.
 * The answer is always the same: the page does not wait for it.
 */
export async function POST(request: Request): Promise<Response> {
  const done = new Response(null, { status: 204 });
  if (process.env.VERCEL_ENV !== "production" || !isDatabaseConfigured()) return done;
  const { headers } = request;
  if (!isOwnPage(headers) || getSessionCookie(request) || automatic.test(headers.get("user-agent") ?? "bot")) return done;
  if (Number(headers.get("content-length") ?? 0) > 200) return done;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return done;
  // Set by Vercel from the connection. The address itself is never read.
  const country = headers.get("x-vercel-ip-country") ?? "";
  try {
    await query(
      `insert into visit_counts (day, event, locale, country, count)
       select (now() at time zone $1)::date, event, $3, $4, 1 from unnest($2::text[]) as event
       on conflict (day, event, locale, country) do update set count = visit_counts.count + 1
       where visit_counts.count < $5`,
      [VISIT_TIME_ZONE, [...new Set(parsed.data.events)], parsed.data.locale, /^[A-Z]{2}$/.test(country) ? country : "", MAX_PER_DAY],
    );
  } catch (error) {
    console.error("Visit not counted:", error instanceof Error ? error.message : "unknown error");
  }
  return done;
}

function isOwnPage(headers: Headers): boolean {
  const origin = headers.get("origin");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === headers.get("host");
}

"use server";

import { createHmac, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { isAdminConfigured } from "@/lib/auth";
import type { ContactField, ContactState } from "@/lib/contact";
import { query } from "@/lib/db";
import { isLocale } from "@/lib/i18n/config";

const PER_VISITOR_PER_HOUR = 5;
const TOTAL_PER_HOUR = 60;

const line = (max: number) => z.string().transform((value) => value.replace(/\s+/g, " ").trim()).pipe(z.string().max(max));

const schema = z.object({
  name: line(100).pipe(z.string().min(1)),
  club: line(120),
  email: line(200).pipe(z.email()),
  message: z.string().transform((value) => value.replace(/\r\n/g, "\n").trim()).pipe(z.string().min(10).max(4000)),
});

const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.slice(0, 5000) : "";
};

export async function sendMessage(_: ContactState, form: FormData): Promise<ContactState> {
  const values = {
    name: field(form, "name"), club: field(form, "club"), email: field(form, "email"), message: field(form, "message"),
  };
  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const invalid = [...new Set(parsed.error.issues.map((issue) => issue.path[0] as ContactField))];
    return { status: "invalid", invalid, values };
  }
  try {
    if (!isAdminConfigured()) return { status: "error", values };
    if (!(await underLimit())) return { status: "limited", values };
    const { name, club, email, message } = parsed.data;
    const locale = field(form, "locale");
    await query(
      `insert into messages (id, name, club, email, body, locale, suspect) values ($1, $2, $3, $4, $5, $6, $7)`,
      [randomUUID(), name, club || null, email, message, isLocale(locale) ? locale : "fr", looksAutomatic(form, message)],
    );
    return { status: "sent" };
  } catch (error) {
    console.error("Contact message failed:", error instanceof Error ? error.message : "unknown error");
    return { status: "error", values };
  }
}

/**
 * Suspicious messages are kept apart in the inbox, never dropped: a club whose
 * browser filled the hidden field must not lose its message in silence.
 */
function looksAutomatic(form: FormData, message: string): boolean {
  const elapsed = Number(field(form, "elapsed"));
  return field(form, "website") !== "" || (elapsed > 0 && elapsed < 2500) || (message.match(/https?:\/\//gi)?.length ?? 0) > 3;
}

/** Counts by hour, with a keyed hash in place of the visitor's address. */
async function underLimit(): Promise<boolean> {
  const requestHeaders = await headers();
  const address = requestHeaders.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const visitor = createHmac("sha256", process.env.BETTER_AUTH_SECRET!).update(`contact:${address}`).digest("hex");
  await query("delete from contact_limits where window_start < now() - interval '24 hours'");
  const count = async (key: string) => {
    const [row] = await query<{ count: number }>(
      `insert into contact_limits (key, window_start, count) values ($1, date_trunc('hour', now()), 1)
       on conflict (key, window_start) do update set count = contact_limits.count + 1 returning count`,
      [key],
    );
    return row.count;
  };
  // The visitor first, so one blocked visitor cannot use up everyone's share.
  return (await count(visitor)) <= PER_VISITOR_PER_HOUR && (await count("total")) <= TOTAL_PER_HOUR;
}

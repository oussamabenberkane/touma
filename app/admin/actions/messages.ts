"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { asAdmin } from "@/lib/admin/guard";
import { failure, type ActionResult } from "@/lib/admin/result";
import { query } from "@/lib/db";

const gone = "Ce message n’existe plus.";
const isId = (value: unknown) => z.uuid().safeParse(value).success;

export async function setMessageStatus(id: string, status: "read" | "done"): Promise<ActionResult> {
  return asAdmin(async () => {
    if (!isId(id) || (status !== "read" && status !== "done")) return failure(gone);
    const rows = await query("update messages set status = $2 where id = $1 returning id", [id, status]);
    if (!rows.length) return failure(gone);
    refresh();
    return { ok: true };
  });
}

/** Opening a message marks it as read, unless it was already handled. */
export async function openMessage(id: string): Promise<ActionResult> {
  return asAdmin(async () => {
    if (!isId(id)) return failure(gone);
    await query("update messages set status = 'read' where id = $1 and status = 'new'", [id]);
    refresh();
    return { ok: true };
  });
}

/** Takes a real message out of the suspicious ones. */
export async function trustMessage(id: string): Promise<ActionResult> {
  return asAdmin(async () => {
    if (!isId(id)) return failure(gone);
    const rows = await query("update messages set suspect = false where id = $1 returning id", [id]);
    if (!rows.length) return failure(gone);
    refresh();
    return { ok: true };
  });
}

export async function deleteMessage(id: string): Promise<ActionResult> {
  return asAdmin(async () => {
    if (!isId(id)) return failure(gone);
    await query("delete from messages where id = $1", [id]);
    refresh();
    return { ok: true };
  });
}

import "server-only";
import { createHash } from "node:crypto";
import { query } from "@/lib/db";
import { getAuth } from "./index";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export interface Invite {
  name: string;
  email: string;
}

const open = "token_hash = $1 and used_at is null and expires_at > now()";

export async function findInvite(token: string): Promise<Invite | null> {
  const [invite] = await query<Invite>(`select name, email from admin_invites where ${open}`, [hash(token)]);
  return invite ?? null;
}

/** Uses up the link, then creates the account or replaces its password. */
export async function acceptInvite(token: string, password: string): Promise<Invite | null> {
  // Taken first, so the same link can never be used twice at once.
  const [invite] = await query<Invite>(
    `update admin_invites set used_at = now() where ${open} returning name, email`, [hash(token)],
  );
  if (!invite) return null;
  try {
    const { internalAdapter, password: passwords } = await getAuth().$context;
    const hashed = await passwords.hash(password);
    const existing = await internalAdapter.findUserByEmail(invite.email, { includeAccounts: true });
    if (existing) {
      if (existing.accounts.some((account) => account.providerId === "credential")) {
        await internalAdapter.updatePassword(existing.user.id, hashed);
      } else {
        await internalAdapter.linkAccount({
          userId: existing.user.id, providerId: "credential", accountId: existing.user.id, password: hashed,
        });
      }
      // A new password signs every other device out.
      await query(`delete from "session" where "userId" = $1`, [existing.user.id]);
    } else {
      const user = await internalAdapter.createUser({ name: invite.name, email: invite.email, emailVerified: true }, { method: "admin" });
      await internalAdapter.linkAccount({
        userId: user.id, providerId: "credential", accountId: user.id, password: hashed,
      });
    }
    return invite;
  } catch (error) {
    await query("update admin_invites set used_at = null where token_hash = $1", [hash(token)]);
    throw error;
  }
}

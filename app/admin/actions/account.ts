"use server";

import { failure, type ActionResult } from "@/lib/admin/result";
import { isAdminConfigured } from "@/lib/auth";
import { acceptInvite, findInvite, type Invite } from "@/lib/auth/invites";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/auth/rules";

/**
 * These two run without a session: the private link is the proof. It holds 256
 * random bits, works once and expires.
 */
const isToken = (value: unknown): value is string => typeof value === "string" && /^[\w-]{43}$/.test(value);

const expired = "Ce lien n’est plus valable. Demande un nouveau lien.";

export async function checkInvite(token: string): Promise<ActionResult<{ invite: Invite }>> {
  if (!isAdminConfigured() || !isToken(token)) return failure(expired);
  try {
    const invite = await findInvite(token);
    return invite ? { ok: true, invite } : failure(expired);
  } catch (error) {
    console.error("Invite check failed:", error);
    return failure("Impossible de vérifier le lien. Vérifie ta connexion internet et recharge la page.");
  }
}

export async function choosePassword(token: string, password: string): Promise<ActionResult<{ email: string }>> {
  if (!isAdminConfigured() || !isToken(token)) return failure(expired);
  if (typeof password !== "string" || password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    return failure(`Choisis un mot de passe de ${PASSWORD_MIN} caractères au moins.`);
  }
  try {
    const invite = await acceptInvite(token, password);
    return invite ? { ok: true, email: invite.email } : failure(expired);
  } catch (error) {
    console.error("Account setup failed:", error instanceof Error ? error.message : "unknown error");
    return failure("Ça n’a pas marché. Réessaie dans un instant.");
  }
}

import "server-only";
import { betterAuth } from "better-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import { PASSWORD_MAX, PASSWORD_MIN } from "./rules";

export function isAdminConfigured(): boolean {
  return isDatabaseConfigured() && Boolean(process.env.BETTER_AUTH_SECRET);
}

function createAuth() {
  return betterAuth({
    database: getPool(),
    secret: process.env.BETTER_AUTH_SECRET,
    // Without BETTER_AUTH_URL the address comes from the request, so previews work too.
    baseURL: process.env.BETTER_AUTH_URL || undefined,
    // Accounts only come from the private links made by `npm run admin`.
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
    },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: { "/sign-in/email": { window: 60 * 10, max: 10 } },
    },
    telemetry: { enabled: false },
  });
}

let instance: ReturnType<typeof createAuth> | null = null;

export function getAuth() {
  instance ??= createAuth();
  return instance;
}

export interface Admin {
  id: string;
  name: string;
  email: string;
}

/** Reads the session from the database, never from the cookie alone. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const requestHeaders = await headers();
  if (!isAdminConfigured()) return null;
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  return session ? { id: session.user.id, name: session.user.name, email: session.user.email } : null;
});

/** For pages: a visitor without a session goes to the sign-in page. */
export async function requireAdmin(): Promise<Admin> {
  return (await getAdmin()) ?? redirect("/admin/connexion");
}

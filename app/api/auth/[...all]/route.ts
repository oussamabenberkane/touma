import { getAuth, isAdminConfigured } from "@/lib/auth";

/** Only these three are reachable. Accounts and passwords are managed elsewhere. */
const allowed = new Set(["POST /api/auth/sign-in/email", "POST /api/auth/sign-out", "GET /api/auth/get-session"]);

async function handle(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (!allowed.has(`${request.method} ${pathname}`)) return new Response(null, { status: 404 });
  if (!isAdminConfigured()) return new Response(null, { status: 503 });
  return getAuth().handler(request);
}

export { handle as GET, handle as POST };

import "server-only";
import { getAdmin, type Admin } from "@/lib/auth";
import { failure, type ActionResult } from "./result";

/**
 * Wraps every admin action: checks the session first, and turns an unexpected
 * failure into a message. It never redirects, so unsaved text stays on screen.
 */
export async function asAdmin<T extends object>(
  run: (admin: Admin) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    const admin = await getAdmin();
    if (!admin) {
      return failure("Ta session est terminée. Ouvre la page de connexion dans un autre onglet, connecte-toi, puis réessaie ici.");
    }
    return await run(admin);
  } catch (error) {
    console.error("Admin action failed:", error);
    return failure("Ça n’a pas marché. Vérifie ta connexion internet et réessaie.");
  }
}

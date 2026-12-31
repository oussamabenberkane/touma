"use client";

import { useState } from "react";
import ui from "@/components/ui/ui.module.css";
import styles from "./admin.module.css";

export function SignOut() {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  async function signOut() {
    setState("busy");
    try {
      const response = await fetch("/api/auth/sign-out", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
      });
      if (!response.ok) throw new Error();
      // A full page load, so nothing private stays in memory.
      window.location.replace("/admin/connexion");
    } catch {
      setState("failed");
    }
  }
  return (
    <div>
      <button type="button" className={`${ui.button} ${ui.quiet} ${styles.busy}`} onClick={signOut} disabled={state === "busy"}>
        Me déconnecter
      </button>
      {state === "failed" ? <p role="alert" className={styles.error}>La déconnexion n’a pas marché. Réessaie.</p> : null}
    </div>
  );
}

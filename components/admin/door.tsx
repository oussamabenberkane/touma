"use client";

import { useEffect, useState, type FormEvent } from "react";
import { checkInvite, choosePassword } from "@/app/admin/actions/account";
import ui from "@/components/ui/ui.module.css";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/auth/rules";
import styles from "./admin.module.css";

async function signIn(email: string, password: string): Promise<string | null> {
  try {
    const response = await fetch("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, rememberMe: true }),
    });
    if (response.ok) return null;
    if (response.status === 429) return "Trop d’essais. Attends dix minutes, puis réessaie.";
    if (response.status === 401 || response.status === 400) return "L’e-mail ou le mot de passe n’est pas le bon.";
    return "La connexion ne marche pas pour l’instant. Réessaie dans un moment.";
  } catch {
    return "Pas de connexion internet. Réessaie.";
  }
}

function PasswordField({ label, autoComplete, hint }: { label: string; autoComplete: string; hint?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={styles.field}>
      <label htmlFor="password" className={styles.label}>{label}</label>
      {hint ? <p id="password-aide" className={styles.hint}>{hint}</p> : null}
      <div className={styles.passwordRow}>
        <input
          id="password" name="password" type={visible ? "text" : "password"} required maxLength={PASSWORD_MAX}
          autoComplete={autoComplete} aria-describedby={hint ? "password-aide" : undefined} className={styles.input}
        />
        <button type="button" className={styles.tool} aria-pressed={visible} onClick={() => setVisible(!visible)}>
          {visible ? "Cacher" : "Voir"}
        </button>
      </div>
    </div>
  );
}

export function SignInForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const problem = await signIn(String(form.get("email")).trim(), String(form.get("password")));
    if (problem === null) return window.location.replace("/admin");
    setError(problem);
    setBusy(false);
  }
  return (
    // POST, so a click before the page is ready can never put the password in the address.
    <form method="post" className={styles.doorForm} onSubmit={submit}>
      <div className={styles.field}>
        <label htmlFor="email" className={styles.label}>E-mail</label>
        <input id="email" name="email" type="email" required autoComplete="username" className={styles.input} />
      </div>
      <PasswordField label="Mot de passe" autoComplete="current-password" />
      <div role="alert">{error ? <p className={styles.error}>{error}</p> : null}</div>
      <button type="submit" className={`${ui.button} ${ui.primary} ${styles.busy}`} disabled={busy}>
        {busy ? "Connexion…" : "Me connecter"}
      </button>
    </form>
  );
}

type Step = { name: "checking" } | { name: "refused"; message: string } | { name: "ready"; person: string; email: string };

export function WelcomeForm() {
  const [step, setStep] = useState<Step>({ name: "checking" });
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    const secret = window.location.hash.slice(1);
    checkInvite(secret)
      .catch(() => ({ ok: false as const, message: "Pas de connexion internet. Recharge la page." }))
      .then((result) => {
        if (!current) return;
        setToken(secret);
        setStep(result.ok
          ? { name: "ready", person: result.invite.name, email: result.invite.email }
          : { name: "refused", message: result.message });
      });
    return () => {
      current = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    if (password.length < PASSWORD_MIN) return setError(`Ajoute des caractères : il en faut ${PASSWORD_MIN} au moins.`);
    setBusy(true);
    const result = await choosePassword(token, password)
      .catch(() => ({ ok: false as const, message: "Pas de connexion internet. Réessaie." }));
    if (!result.ok) {
      setError(result.message);
      return setBusy(false);
    }
    window.location.replace((await signIn(result.email, password)) === null ? "/admin" : "/admin/connexion");
  }

  if (step.name === "checking") return <p className={styles.intro} role="status">Vérification du lien…</p>;
  if (step.name === "refused") return <p className={styles.notice} data-tone="alert" role="alert">{step.message}</p>;
  return (
    <>
      <p className={styles.intro}>Bonjour {step.person}. Choisis ton mot de passe pour ouvrir ton espace.</p>
      <form method="post" className={styles.doorForm} onSubmit={submit}>
        <div className={styles.field}>
          <label htmlFor="email" className={styles.label}>Ton e-mail pour te connecter</label>
          <input id="email" name="email" type="email" readOnly value={step.email} autoComplete="username" className={styles.input} />
        </div>
        <PasswordField
          label="Nouveau mot de passe"
          autoComplete="new-password"
          hint={`${PASSWORD_MIN} caractères au moins. Le plus simple : accepte celui que ton téléphone propose, il le retiendra.`}
        />
        <div role="alert">{error ? <p className={styles.error}>{error}</p> : null}</div>
        <button type="submit" className={`${ui.button} ${ui.primary} ${styles.busy}`} disabled={busy}>
          {busy ? "Un instant…" : "Ouvrir mon espace"}
        </button>
      </form>
    </>
  );
}

"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { sendMessage } from "@/app/actions/contact";
import ui from "@/components/ui/ui.module.css";
import type { ContactField, ContactState } from "@/lib/contact";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import styles from "./contact-form.module.css";

type Props = { t: Dictionary["form"]; locale: Locale; closed?: boolean };

export function ContactFields(props: Props) {
  // A new key starts a blank form after "write another message".
  const [round, setRound] = useState(0);
  return <Fields key={round} {...props} onAgain={() => setRound(round + 1)} />;
}

function Fields({ t, locale, closed = false, onAgain }: Props & { onAgain: () => void }) {
  const opened = useRef(0);
  const [state, submit, pending] = useActionState<ContactState, FormData>(
    async (previous, form) => {
      form.set("elapsed", String(Date.now() - opened.current));
      try {
        return await sendMessage(previous, form);
      } catch {
        const value = (name: ContactField) => String(form.get(name) ?? "");
        return {
          status: "error",
          values: { name: value("name"), club: value("club"), email: value("email"), message: value("message") },
        };
      }
    },
    { status: "idle" },
  );
  const result = useRef<HTMLDivElement>(null);

  useEffect(() => {
    opened.current = Date.now();
  }, []);

  useEffect(() => {
    if (state.status === "invalid") document.getElementById(`contact-${state.invalid[0]}`)?.focus();
    else if (state.status !== "idle") result.current?.focus();
  }, [state]);

  if (state.status === "sent") {
    return (
      <div ref={result} tabIndex={-1} role="status" className={styles.sent}>
        <p className={styles.sentTitle}>{t.sentTitle}</p>
        <p>{t.sentText}</p>
        <button type="button" className={`${ui.button} ${ui.quiet}`} onClick={onAgain}>{t.another}</button>
      </div>
    );
  }

  const problem = state.status === "invalid" ? t.fix : state.status === "limited" ? t.limited : state.status === "error" ? t.failed : null;
  const field = (name: ContactField) => {
    const invalid = state.status === "invalid" && state.invalid.includes(name);
    return {
      control: {
        id: `contact-${name}`,
        name,
        defaultValue: "values" in state ? state.values[name] : "",
        "aria-invalid": invalid || undefined,
        "aria-describedby": invalid ? `contact-${name}-error` : undefined,
      },
      error: invalid ? <p id={`contact-${name}-error`} className={styles.error}>{t.invalid[name]}</p> : null,
    };
  };
  const [name, club, email, message] = (["name", "club", "email", "message"] as const).map(field);

  return (
    <form action={submit} noValidate aria-labelledby="contact-form-title">
      <div ref={result} tabIndex={-1} role="alert" className={styles.result}>
        {problem ? <p className={styles.problem}>{problem}</p> : null}
      </div>
      <fieldset disabled={closed} className={styles.fields}>
        <input type="hidden" name="locale" value={locale} />
        <div className={styles.field}>
          <label htmlFor="contact-name">{t.name}</label>
          <input {...name.control} required maxLength={100} autoComplete="name" />
          {name.error}
        </div>
        <div className={styles.field}>
          <label htmlFor="contact-club">{t.club} <span className={styles.optional}>({t.optional})</span></label>
          <input {...club.control} maxLength={120} autoComplete="organization" />
          {club.error}
        </div>
        <div className={styles.field}>
          <label htmlFor="contact-email">{t.email}</label>
          <input {...email.control} type="email" required maxLength={200} autoComplete="email" />
          {email.error}
        </div>
        <div className={styles.field}>
          <label htmlFor="contact-message">{t.message}</label>
          <textarea {...message.control} required rows={3} maxLength={4000} />
          {message.error}
        </div>
        {/* People never see this field. Automatic senders fill it in. */}
        <div className={styles.trap} aria-hidden="true">
          <label htmlFor="contact-website">{t.trap}</label>
          <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <button type="submit" disabled={pending} className={`${ui.button} ${ui.primary}`}>
          {pending ? t.sending : t.submit}
        </button>
      </fieldset>
    </form>
  );
}

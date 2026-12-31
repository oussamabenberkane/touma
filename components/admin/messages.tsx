"use client";

import { useState, useTransition } from "react";
import { deleteMessage, openMessage, setMessageStatus, trustMessage } from "@/app/admin/actions/messages";
import type { ClubMessage } from "@/lib/admin/data";
import type { ActionResult } from "@/lib/admin/result";
import styles from "./admin.module.css";
import { ConfirmButton } from "./confirm-button";

const date = new Intl.DateTimeFormat("fr", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Algiers" });

export function Messages({ messages, more }: { messages: ClubMessage[]; more: boolean }) {
  const real = messages.filter((message) => !message.suspect);
  const groups = [
    ["À traiter", real.filter((message) => message.status !== "done"), "Aucun message à traiter. Quand un club t’écrit, son message arrive ici."],
    ["Traités", real.filter((message) => message.status === "done"), null],
    ["Suspects", messages.filter((message) => message.suspect), null],
  ] as const;
  return (
    <div className={styles.form}>
      {groups.map(([title, items, empty]) =>
        items.length || empty ? (
          <section key={title} className={styles.group}>
            <h2 className={styles.groupTitle}>{title}</h2>
            {title === "Suspects" ? (
              <p className={styles.hint}>Ces messages ressemblent à de la publicité. N’ouvre pas leurs liens. Si l’un d’eux vient d’un vrai club, garde-le.</p>
            ) : null}
            {items.length ? items.map((message) => <Message key={message.id} message={message} />) : <p className={styles.empty}>{empty}</p>}
          </section>
        ) : null,
      )}
      {more ? <p className={styles.notice}>Seuls les 200 messages les plus récents sont affichés. Supprime d’anciens messages pour voir les autres.</p> : null}
    </div>
  );
}

function Message({ message }: { message: ClubMessage }) {
  const [pending, start] = useTransition();
  // Kept apart from the buttons, so that they work as soon as the message opens.
  const [, startOpening] = useTransition();
  const [error, setError] = useState("");
  const isNew = message.status === "new";
  const run = (action: () => Promise<ActionResult>) =>
    start(async () => {
      const result = await action().catch(() => ({ ok: false as const, message: "Pas de connexion internet. Réessaie." }));
      setError(result.ok ? "" : result.message);
    });
  const subject = encodeURIComponent(message.locale === "en" ? "Your message on my website" : "Votre message sur mon site");
  return (
    <details
      className={styles.message}
      data-new={isNew}
      onToggle={(event) => {
        if (event.currentTarget.open && isNew) startOpening(async () => void (await openMessage(message.id).catch(() => null)));
      }}
    >
      <summary>
        <span className={styles.messageFrom}>{message.club ?? message.name}</span>
        <span className={styles.messageMeta}>
          {isNew ? <span className={styles.newMark}>Nouveau. </span> : null}
          {message.club ? `${message.name}, ` : ""}{date.format(new Date(message.createdAt))}
        </span>
      </summary>
      <div className={styles.messageBody}>
        <p className={styles.address}>{message.email}</p>
        <p className={styles.messageText}>{message.body}</p>
        <div className={styles.tools}>
          {message.suspect ? (
            <button type="button" className={styles.tool} disabled={pending} onClick={() => run(() => trustMessage(message.id))}>C’est un vrai message</button>
          ) : (
            <>
              <a className={styles.tool} href={`mailto:${encodeURIComponent(message.email)}?subject=${subject}`}>Répondre par e-mail</a>
              <button
                type="button"
                className={styles.tool}
                disabled={pending}
                onClick={() => run(() => setMessageStatus(message.id, message.status === "done" ? "read" : "done"))}
              >
                {message.status === "done" ? "Remettre à traiter" : "Marquer comme traité"}
              </button>
            </>
          )}
          <ConfirmButton
            title="Supprimer ce message ?"
            text={`Le message de ${message.name} sera effacé pour toujours, avec son adresse e-mail.`}
            confirm="Supprimer"
            disabled={pending}
            onConfirm={() => run(() => deleteMessage(message.id))}
          >
            Supprimer
          </ConfirmButton>
        </div>
        {error ? <p role="alert" className={styles.error}>{error}</p> : null}
      </div>
    </details>
  );
}

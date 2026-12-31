"use client";

import { useId, useRef, type ReactNode } from "react";
import ui from "@/components/ui/ui.module.css";
import styles from "./admin.module.css";

/** A delete button that always asks first. */
export function ConfirmButton({
  children, title, text, confirm, onConfirm, disabled,
}: {
  children: ReactNode;
  title: string;
  text: string;
  confirm: string;
  onConfirm: () => void;
  disabled?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  return (
    <>
      <button type="button" className={`${styles.tool} ${styles.danger}`} disabled={disabled} onClick={() => dialog.current?.showModal()}>
        {children}
      </button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={id}>
        <h2 id={id}>{title}</h2>
        <p>{text}</p>
        <div className={styles.dialogActions}>
          <button type="button" className={`${ui.button} ${ui.quiet}`} onClick={() => dialog.current?.close()}>Annuler</button>
          <button
            type="button"
            className={`${ui.button} ${styles.dangerFill}`}
            onClick={() => {
              dialog.current?.close();
              onConfirm();
            }}
          >
            {confirm}
          </button>
        </div>
      </dialog>
    </>
  );
}

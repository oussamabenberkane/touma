"use client";

import { useState, type ReactNode } from "react";
import { saveSection } from "@/app/admin/actions/content";
import ui from "@/components/ui/ui.module.css";
import type { FieldErrors } from "@/lib/content/schemas";
import type { SectionKey, StoredSections } from "@/lib/content/sections";
import styles from "./admin.module.css";
import { ErrorsContext, fieldId } from "./fields";
import { Icon } from "./icon";
import { useUnsaved } from "./unsaved";

/** What the fields hold while typing: a number is text until it is saved. */
export type Draft<T> = T extends number
  ? number | string
  : T extends (infer Item)[]
    ? Draft<Item>[]
    : T extends object
      ? { [Key in keyof T]: Draft<T[Key]> }
      : T;

export interface SectionRecordProps<K extends SectionKey> {
  record: { data: StoredSections[K]; version: number };
}

export function SectionForm<K extends SectionKey>({
  section, record, view, children,
}: SectionRecordProps<K> & {
  section: K;
  /** Where the result shows on the public page, for example "#profile". */
  view: string;
  children: (draft: Draft<StoredSections[K]>, change: (next: Draft<StoredSections[K]>) => void) => ReactNode;
}) {
  const [{ draft, state }, set] = useState<{
    draft: Draft<StoredSections[K]>;
    state: "clean" | "dirty" | "saving" | "saved" | "failed";
  }>({ draft: record.data as Draft<StoredSections[K]>, state: "clean" });
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [version, setVersion] = useState(record.version);
  useUnsaved(state === "dirty" || state === "failed" || state === "saving");

  const change = (next: Draft<StoredSections[K]>) =>
    set((now) => ({ draft: next, state: now.state === "saving" ? "saving" : "dirty" }));

  async function save() {
    set({ draft, state: "saving" });
    const result = await saveSection(section, draft, version).catch(() => ({
      ok: false as const,
      message: "Rien n’est enregistré : pas de connexion internet. Tes textes sont toujours là, réessaie.",
      errors: undefined,
    }));
    if (!result.ok) {
      setMessage(result.message);
      setErrors(result.errors ?? {});
      set((now) => ({ ...now, state: "failed" }));
      Object.keys(result.errors ?? {}).map((name) => document.getElementById(fieldId(name))).find(Boolean)?.focus();
      return;
    }
    setVersion(result.version);
    setErrors({});
    // Something typed while saving stays, and still has to be saved.
    set((now) => now.draft === draft
      ? { draft: result.data as Draft<StoredSections[K]>, state: "saved" }
      : { ...now, state: "dirty" });
  }

  return (
    <ErrorsContext value={errors}>
      <form
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (state !== "saving") void save();
        }}
      >
        {children(draft, change)}
        <div className={styles.saveBar} data-state={state}>
          <div className={styles.saveText} role="status">
            {state === "clean" ? "Aucune modification pour l’instant." : null}
            {state === "dirty" ? "Modifications pas encore enregistrées." : null}
            {state === "saving" ? "Enregistrement…" : null}
            {state === "failed" ? <><span className={styles.error}><Icon name="alert" /></span><span className={styles.error}>{message}</span></> : null}
            {state === "saved" ? (
              <>
                <span className={styles.saved}><Icon name="check" /></span>
                <span>
                  <strong className={styles.saved}>Enregistré, c’est en ligne.</strong>{" "}
                  Voir en <a href={`/fr${view}`} target="_blank">français</a> ou en <a href={`/en${view}`} target="_blank">anglais</a>.
                </span>
              </>
            ) : null}
          </div>
          <button type="submit" className={`${ui.button} ${ui.primary}`} disabled={state === "clean" || state === "saved" || state === "saving"}>
            Enregistrer
          </button>
        </div>
      </form>
    </ErrorsContext>
  );
}

"use client";

import { createContext, use, type ReactNode } from "react";
import type { FieldErrors } from "@/lib/content/schemas";
import type { Pair } from "@/lib/content/sections";
import styles from "./admin.module.css";

/** Messages from the last save, by field path. */
export const ErrorsContext = createContext<FieldErrors>({});

/** A field's `name` is its path in the saved data, so an error finds its field. */
export const fieldId = (name: string) => `champ-${name}`;

function useField(name: string, hint?: ReactNode) {
  const error = use(ErrorsContext)[name];
  const id = fieldId(name);
  const describedBy = [hint ? `${id}-aide` : "", error ? `${id}-erreur` : ""].filter(Boolean).join(" ") || undefined;
  return {
    id,
    control: { id, name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy } as const,
    hint: hint ? <p id={`${id}-aide`} className={styles.hint}>{hint}</p> : null,
    error: error ? <p id={`${id}-erreur`} className={styles.error}>{error}</p> : null,
  };
}

interface TextProps {
  name: string;
  label: ReactNode;
  value: string | number | null;
  onChange: (value: string) => void;
  hint?: ReactNode;
  long?: boolean;
  numeric?: boolean;
  type?: "text" | "date" | "email" | "url";
  lang?: "fr" | "en";
  autoComplete?: string;
}

export function TextField({ name, label, value, onChange, hint, long, numeric, type = "text", lang, autoComplete = "off" }: TextProps) {
  const field = useField(name, hint);
  const shared = {
    ...field.control,
    // Saved numbers come back with a point; French is written with a comma.
    value: typeof value === "number" ? String(value).replace(".", ",") : value ?? "",
    lang,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  };
  return (
    <div className={styles.field}>
      <label htmlFor={field.id} className={lang ? styles.language : styles.label}>{label}</label>
      {field.hint}
      {long ? (
        <textarea {...shared} rows={4} className={styles.input} />
      ) : (
        <input
          {...shared}
          type={type}
          autoComplete={autoComplete}
          inputMode={numeric ? "decimal" : undefined}
          className={`${styles.input} ${numeric || type === "date" ? styles.short : ""}`}
        />
      )}
      {field.error}
    </div>
  );
}

/** The same text in French and English, side by side when there is room. */
export function PairField({
  name, label, value, onChange, hint, long,
}: {
  name: string;
  label: string;
  value: { fr: string | null; en: string | null } | null;
  onChange: (value: Pair) => void;
  hint?: ReactNode;
  long?: boolean;
}) {
  const current = { fr: value?.fr ?? "", en: value?.en ?? "" };
  return (
    <fieldset className={styles.pair}>
      <legend>{label}</legend>
      {hint ? <p className={styles.hint}>{hint}</p> : null}
      <div className={styles.pairFields}>
        <TextField name={`${name}.fr`} label="Français" lang="fr" long={long} value={current.fr} onChange={(fr) => onChange({ ...current, fr })} />
        <TextField name={`${name}.en`} label="Anglais" lang="en" long={long} value={current.en} onChange={(en) => onChange({ ...current, en })} />
      </div>
    </fieldset>
  );
}

export function ChoiceField<T extends string>({
  name, label, value, options, onChange, hint,
}: {
  name: string;
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
  hint?: string;
}) {
  return (
    <fieldset className={styles.pair}>
      <legend>{label}</legend>
      {hint ? <p className={styles.hint}>{hint}</p> : null}
      <div className={styles.choices}>
        {options.map(([option, text]) => (
          <label key={option} className={styles.choice}>
            <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

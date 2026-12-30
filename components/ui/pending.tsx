import type { Fact } from "@/lib/content/facts";
import styles from "./ui.module.css";

/** One missing value. */
export function Pending({ label }: { label: string }) {
  return <span className={styles.pending}>{label}</span>;
}

/** A whole part of the page that has no content yet. */
export function PendingBlock({ title, text }: { title: string; text: string }) {
  return (
    <div className={styles.pendingBlock}>
      <p className={styles.pendingTitle}>{title}</p>
      <p>{text}</p>
    </div>
  );
}

export function FactList({
  facts, pending, className, label,
}: {
  facts: Fact[];
  pending: string;
  className: string;
  label?: string;
}) {
  return (
    <dl className={className} aria-label={label}>
      {facts.map((fact) => (
        <div key={fact.label}>
          <dt>{fact.label}</dt>
          <dd>{fact.value ?? <Pending label={pending} />}</dd>
        </div>
      ))}
    </dl>
  );
}
